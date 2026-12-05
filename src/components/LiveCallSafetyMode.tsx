import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  HelpCircle,
  Mic,
  Pause,
  PhoneCall,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Square,
  Volume2,
} from 'lucide-react';
import type {
  LiveCallAlert,
  LiveCallAnalysisResult,
  LiveCallRiskLevel,
} from '../types/scam';
import type { SharedAlertContext } from '../types/family';
import { AudioWaveform } from './AudioWaveform';
import { FamilyAlertShare } from './FamilyAlertShare';
import {
  formatDuration,
  getSupportedRecorderMimeType,
  isMicrophoneSupported,
  mapMicrophoneError,
  transcribeAudioBlob,
} from '../utils/audio';

type ListeningStatus = 'idle' | 'listening' | 'paused';

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getRiskMeta(level: LiveCallRiskLevel) {
  switch (level) {
    case 'HIGH':
      return {
        label: 'HIGH',
        boxClass: 'bg-red-50 border-red-300 text-red-950',
        textClass: 'text-red-700',
        icon: ShieldAlert,
      };
    case 'MEDIUM':
      return {
        label: 'MEDIUM',
        boxClass: 'bg-amber-50 border-amber-300 text-amber-950',
        textClass: 'text-amber-700',
        icon: AlertTriangle,
      };
    case 'LOW':
      return {
        label: 'LOW',
        boxClass: 'bg-teal-50 border-teal-300 text-teal-950',
        textClass: 'text-teal-700',
        icon: ShieldCheck,
      };
    default:
      return {
        label: 'INSUFFICIENT INFORMATION',
        boxClass: 'bg-slate-100 border-slate-300 text-slate-900',
        textClass: 'text-slate-700',
        icon: HelpCircle,
      };
  }
}

interface LiveCallSafetyModeProps {
  onAlertDetected?: (ctx: SharedAlertContext) => void;
}

export function LiveCallSafetyMode({ onAlertDetected }: LiveCallSafetyModeProps) {
  const [status, setStatus] = useState<ListeningStatus>('idle');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [riskLevel, setRiskLevel] = useState<LiveCallRiskLevel>('INSUFFICIENT INFORMATION');
  const [suspiciousPhrases, setSuspiciousPhrases] = useState<string[]>([]);
  const [manipulationTactics, setManipulationTactics] = useState<string[]>([]);
  const [recommendations, setRecommendations] = useState<string[]>([]);
  const [alerts, setAlerts] = useState<LiveCallAlert[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isAnalyzingSegment, setIsAnalyzingSegment] = useState(false);
  const [isTranscribingChunk, setIsTranscribingChunk] = useState(false);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);

  const statusRef = useRef<ListeningStatus>('idle');
  statusRef.current = status;

  const transcriptRef = useRef('');
  const lastAnalyzedLenRef = useRef(0);
  const lastAnalyzedAtRef = useRef(0);
  const isAnalyzingRef = useRef(false);
  const pendingAnalysisRef = useRef(false);
  const seenAlertKeysRef = useRef<Set<string>>(new Set());
  const alertTitlesRef = useRef<string[]>([]);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunkTimerRef = useRef<number | null>(null);
  const durationTimerRef = useRef<number | null>(null);
  const rmsPollTimerRef = useRef<number | null>(null);
  const peakRmsRef = useRef(0);
  const speechRecRef = useRef<BrowserSpeechRecognition | null>(null);
  const speechRecProducedWindowRef = useRef(false);

  const runLiveAnalysis = useCallback(async (force = false) => {
    const fullText = transcriptRef.current.trim();
    if (fullText.length < 12) return;

    const newChars = fullText.length - lastAnalyzedLenRef.current;
    const elapsedSinceLast = Date.now() - lastAnalyzedAtRef.current;

    if (!force && newChars < 24 && !(newChars > 0 && elapsedSinceLast >= 5000)) {
      return;
    }

    if (isAnalyzingRef.current) {
      pendingAnalysisRef.current = true;
      return;
    }

    isAnalyzingRef.current = true;
    setIsAnalyzingSegment(true);
    const latestSegment = fullText.slice(Math.max(0, lastAnalyzedLenRef.current)).trim() || fullText;
    const analyzedLengthSnapshot = fullText.length;

    try {
      const response = await fetch('/api/live-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: fullText,
          latestSegment,
          existingAlertTitles: alertTitlesRef.current,
        }),
      });

      if (!response.ok) {
        const errPayload = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(errPayload.error || 'Live call analysis failed.');
      }

      const data = (await response.json()) as LiveCallAnalysisResult;
      lastAnalyzedLenRef.current = analyzedLengthSnapshot;
      lastAnalyzedAtRef.current = Date.now();

      setRiskLevel(data.riskLevel);
      setSuspiciousPhrases(data.suspiciousPhrases);
      setManipulationTactics(data.manipulationTactics);
      setRecommendations(data.recommendations);

      if (Array.isArray(data.newAlerts) && data.newAlerts.length > 0) {
        const nowLabel = new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });

        const freshAlerts: LiveCallAlert[] = [];
        for (const item of data.newAlerts) {
          const dedupKey = `${item.title.toLowerCase().trim()}::${item.triggerPhrase
            .toLowerCase()
            .trim()}`;
          if (!seenAlertKeysRef.current.has(dedupKey)) {
            seenAlertKeysRef.current.add(dedupKey);
            alertTitlesRef.current = [...alertTitlesRef.current, item.title];
            freshAlerts.push({
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              severity: item.severity,
              title: item.title,
              reason: item.reason,
              triggerPhrase: item.triggerPhrase,
              action: item.action,
              timestamp: nowLabel,
            });
          }
        }

        if (freshAlerts.length > 0) {
          setAlerts((prev) => [...freshAlerts, ...prev]);
          if (onAlertDetected) {
            const top = freshAlerts[0];
            onAlertDetected({
              riskLevel: `${data.riskLevel} RISK`,
              reason: top.reason,
              recommendedAction: top.action,
              sourceLabel: 'Live Call Safety Warning',
            });
          }
        } else if (
          onAlertDetected &&
          (data.riskLevel === 'HIGH' || data.riskLevel === 'MEDIUM')
        ) {
          onAlertDetected({
            riskLevel: `${data.riskLevel} RISK`,
            reason:
              data.suspiciousPhrases[0]
                ? `Suspicious call detected: "${data.suspiciousPhrases[0]}"`
                : 'Suspicious manipulation detected during a live call.',
            recommendedAction:
              data.recommendations[0] ||
              'Disconnect the call and verify independently before sharing any details or money.',
            sourceLabel: 'Live Call Safety Warning',
          });
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Temporary issue analyzing live call audio. Listening continues.'
      );
    } finally {
      isAnalyzingRef.current = false;
      setIsAnalyzingSegment(false);
      if (pendingAnalysisRef.current) {
        pendingAnalysisRef.current = false;
        void runLiveAnalysis(true);
      }
    }
  }, []);

  const appendRecognizedSpeech = useCallback(
    (segment: string) => {
      const cleaned = segment.trim();
      if (!cleaned) return;
      const updated = transcriptRef.current
        ? `${transcriptRef.current} ${cleaned}`
        : cleaned;
      transcriptRef.current = updated;
      setTranscript(updated);
      void runLiveAnalysis(false);
    },
    [runLiveAnalysis]
  );

  const stopCaptureHardware = useCallback(() => {
    if (chunkTimerRef.current !== null) {
      window.clearTimeout(chunkTimerRef.current);
      chunkTimerRef.current = null;
    }
    if (durationTimerRef.current !== null) {
      window.clearInterval(durationTimerRef.current);
      durationTimerRef.current = null;
    }
    if (rmsPollTimerRef.current !== null) {
      window.clearInterval(rmsPollTimerRef.current);
      rmsPollTimerRef.current = null;
    }
    if (speechRecRef.current) {
      try {
        speechRecRef.current.onend = null;
        speechRecRef.current.stop();
      } catch {
        // Ignore already stopped SpeechRecognition
      }
      speechRecRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        // Ignore
      }
    }
    recorderRef.current = null;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    setAnalyserNode(null);
    setInterimText('');
  }, []);

  useEffect(() => {
    return () => {
      statusRef.current = 'idle';
      stopCaptureHardware();
    };
  }, [stopCaptureHardware]);

  const startRecorderSegmentLoop = useCallback(
    (stream: MediaStream, mimeType: string) => {
      if (statusRef.current !== 'listening' || !stream.active) return;

      const chunks: Blob[] = [];
      let recorder: MediaRecorder;
      try {
        recorder = mimeType
          ? new MediaRecorder(stream, { mimeType })
          : new MediaRecorder(stream);
      } catch {
        return;
      }

      recorderRef.current = recorder;
      peakRmsRef.current = 0;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const hadSpeechRecThisWindow = speechRecProducedWindowRef.current;
        speechRecProducedWindowRef.current = false;
        const segmentPeakRms = peakRmsRef.current;
        const stillListening = statusRef.current === 'listening';

        if (stillListening && stream.active) {
          startRecorderSegmentLoop(stream, mimeType);
        }

        const blob = new Blob(chunks, { type: recorder.mimeType || mimeType || 'audio/webm' });
        const hasAudioEnergy = !analyserRef.current || segmentPeakRms >= 0.01;
        if (!hadSpeechRecThisWindow && blob.size > 1500 && hasAudioEnergy) {
          setIsTranscribingChunk(true);
          try {
            const { transcript: segText, hasSpeech } = await transcribeAudioBlob(blob, 'live');
            if (hasSpeech && segText.trim()) {
              appendRecognizedSpeech(segText);
            }
          } catch (err) {
            if (statusRef.current === 'listening') {
              setError(
                err instanceof Error
                  ? err.message
                  : 'Unable to transcribe live audio segment.'
              );
            }
          } finally {
            setIsTranscribingChunk(false);
          }
        }
      };

      recorder.start();
      chunkTimerRef.current = window.setTimeout(() => {
        if (recorder.state === 'recording') {
          recorder.stop();
        }
      }, 5500);
    },
    [appendRecognizedSpeech]
  );

  const handleStartListening = async () => {
    setError(null);

    if (!isMicrophoneSupported()) {
      setError(
        'Live microphone capture is not supported in this browser. Please use a recent version of Chrome, Edge, or Safari, or paste the call notes into the text analyzer above.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const audioCtx = new AudioCtx();
        void audioCtx.resume().catch(() => {});
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        audioCtxRef.current = audioCtx;
        analyserRef.current = analyser;
        setAnalyserNode(analyser);

        const timeData = new Uint8Array(analyser.fftSize);
        rmsPollTimerRef.current = window.setInterval(() => {
          if (!analyserRef.current) return;
          analyserRef.current.getByteTimeDomainData(timeData);
          let sumSq = 0;
          for (let i = 0; i < timeData.length; i++) {
            const norm = (timeData[i] - 128) / 128;
            sumSq += norm * norm;
          }
          const rms = Math.sqrt(sumSq / timeData.length);
          if (rms > peakRmsRef.current) {
            peakRmsRef.current = rms;
          }
        }, 120);
      }

      statusRef.current = 'listening';
      setStatus('listening');

      durationTimerRef.current = window.setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);

      // Start optional Web Speech API for instant captions when available in browser
      const SpeechRecCtor =
        (window as unknown as { SpeechRecognition?: new () => BrowserSpeechRecognition })
          .SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: new () => BrowserSpeechRecognition })
          .webkitSpeechRecognition;

      if (SpeechRecCtor) {
        try {
          const rec = new SpeechRecCtor();
          rec.continuous = true;
          rec.interimResults = true;
          rec.lang = 'en-IN';
          rec.onresult = (event) => {
            let finalSegment = '';
            let interimSegment = '';
            for (let i = event.resultIndex; i < event.results.length; i++) {
              const res = event.results[i];
              if (res.isFinal) {
                finalSegment += ` ${res[0].transcript}`;
              } else {
                interimSegment += ` ${res[0].transcript}`;
              }
            }
            setInterimText(interimSegment.trim());
            if (finalSegment.trim()) {
              speechRecProducedWindowRef.current = true;
              appendRecognizedSpeech(finalSegment);
            }
          };
          rec.onerror = () => {
            // Fall back silently to self-contained MediaRecorder + Gemini transcription
          };
          rec.onend = () => {
            if (statusRef.current === 'listening') {
              try {
                rec.start();
              } catch {
                // Ignore restart errors; MediaRecorder fallback continues
              }
            }
          };
          rec.start();
          speechRecRef.current = rec;
        } catch {
          // Ignore SpeechRecognition init issues; MediaRecorder fallback continues
        }
      }

      const mimeType = getSupportedRecorderMimeType();
      startRecorderSegmentLoop(stream, mimeType);
    } catch (err) {
      statusRef.current = 'idle';
      setStatus('idle');
      stopCaptureHardware();
      setError(mapMicrophoneError(err));
    }
  };

  const handlePauseListening = () => {
    statusRef.current = 'paused';
    setStatus('paused');
    stopCaptureHardware();
    if (transcriptRef.current.trim().length >= 12) {
      void runLiveAnalysis(true);
    }
  };

  const handleStopListening = () => {
    statusRef.current = 'idle';
    setStatus('idle');
    stopCaptureHardware();
    if (transcriptRef.current.trim().length >= 12) {
      void runLiveAnalysis(true);
    }
  };

  const handleClearTranscript = () => {
    if (statusRef.current === 'listening') {
      statusRef.current = 'idle';
      setStatus('idle');
      stopCaptureHardware();
    }
    transcriptRef.current = '';
    lastAnalyzedLenRef.current = 0;
    lastAnalyzedAtRef.current = 0;
    seenAlertKeysRef.current.clear();
    alertTitlesRef.current = [];
    setTranscript('');
    setInterimText('');
    setElapsedSeconds(0);
    setRiskLevel('INSUFFICIENT INFORMATION');
    setSuspiciousPhrases([]);
    setManipulationTactics([]);
    setRecommendations([]);
    setAlerts([]);
    setError(null);
  };

  const riskMeta = getRiskMeta(riskLevel);
  const RiskIcon = riskMeta.icon;
  const highAlerts = alerts.filter((a) => a.severity === 'HIGH');

  return (
    <section
      id="live-call"
      aria-labelledby="live-call-heading"
      className="max-w-6xl mx-auto px-4 sm:px-6 mt-10"
    >
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        {/* Header & Speakerphone Limitation Notice */}
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 pb-6 border-b border-slate-200">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-medium text-teal-700 mb-1.5">
              <PhoneCall className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Speakerphone Real-Time Monitoring</span>
            </div>
            <h2
              id="live-call-heading"
              className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight"
            >
              Live Call Safety Mode
            </h2>
            <p className="mt-1.5 text-base text-slate-600 leading-relaxed">
              On a suspicious phone call? Put your phone on <strong className="font-semibold text-slate-900">speakerphone</strong> and tap <strong className="font-semibold text-slate-900">Start Listening</strong>. ScamSathi AI transcribes nearby audio and alerts you if the caller uses arrest threats, OTP requests, or urgent money pressure.
            </p>
            <p className="mt-2.5 text-xs text-slate-500 leading-relaxed flex items-start gap-2">
              <Volume2 className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Technical note: Web browsers cannot directly access internal cellular phone call audio. This feature listens through your device microphone to nearby speakerphone audio, subject to browser and device support.
              </span>
            </p>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {status !== 'listening' ? (
              <button
                type="button"
                onClick={() => void handleStartListening()}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
              >
                <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                <span>{status === 'paused' ? 'Resume Listening' : 'Start Listening'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handlePauseListening}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-slate-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
              >
                <Pause className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Pause Listening</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleStopListening}
              disabled={status === 'idle'}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Square className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
              <span>Stop Listening</span>
            </button>

            <button
              type="button"
              onClick={handleClearTranscript}
              disabled={!transcript && alerts.length === 0 && status === 'idle'}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Clear Transcript</span>
            </button>
          </div>
        </div>

        {/* Active Recording Indicator + Waveform */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg bg-[#0B192C] text-white">
          <div className="flex items-center gap-3">
            <Mic
              className={`w-5 h-5 shrink-0 ${
                status === 'listening' ? 'text-red-400' : 'text-slate-400'
              }`}
              aria-hidden="true"
            />
            <div>
              <div className="flex items-center gap-2.5 text-sm font-semibold">
                <span>
                  {status === 'listening'
                    ? 'Microphone Active — Listening to Speakerphone'
                    : status === 'paused'
                      ? 'Listening Paused (Microphone Off)'
                      : 'Microphone Off — Tap Start Listening'}
                </span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="font-mono tabular-nums text-teal-300">
                  {formatDuration(elapsedSeconds)}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                {isTranscribingChunk
                  ? 'Transcribing speech segment with Gemini...'
                  : isAnalyzingSegment
                    ? 'Checking latest speech for scam indicators...'
                    : 'Only active while listening. Audio is never stored permanently.'}
              </p>
            </div>
          </div>

          <AudioWaveform analyser={analyserNode} active={status === 'listening'} variant="dark" />
        </div>

        {/* Permission / Capture Errors */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 p-4 rounded-lg bg-red-50 border border-red-200 text-red-900"
          >
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-sm leading-relaxed">
              <p className="font-semibold">Live Call Safety notice</p>
              <p className="mt-0.5 text-red-800">{error}</p>
            </div>
          </div>
        )}

        {/* Immediate High-Risk Real-Time Alerts */}
        {alerts.length > 0 && (
          <div aria-live="assertive" className="space-y-3">
            {highAlerts.length > 0 && (
              <div className="p-4 sm:p-5 rounded-lg bg-red-600 text-white">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-base font-bold">
                      HIGH RISK: {highAlerts[0].title}
                    </p>
                    <p className="mt-1 text-sm text-red-50 leading-relaxed">
                      {highAlerts[0].reason} {highAlerts[0].action}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-slate-50">
              {alerts.map((alert) => (
                <div key={alert.id} className="p-4 flex items-start gap-3">
                  {alert.severity === 'HIGH' ? (
                    <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`text-sm font-bold ${
                          alert.severity === 'HIGH' ? 'text-red-800' : 'text-amber-800'
                        }`}
                      >
                        {alert.severity} ALERT: {alert.title}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-slate-500">
                        {alert.timestamp}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">{alert.reason}</p>
                    <p className="text-xs text-slate-600">
                      Detected phrase: &ldquo;{alert.triggerPhrase}&rdquo; — {alert.action}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Live Transcript + Real-Time Risk Assessment */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Live Transcript Panel */}
          <div className="lg:col-span-7 border border-slate-200 rounded-lg p-5 bg-slate-50/70 flex flex-col">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
              <h3 className="text-sm font-bold text-slate-900">Live Transcript</h3>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {transcript.trim() ? `${transcript.trim().split(/\s+/).length} words` : '0 words'}
              </span>
            </div>
            <div className="mt-3 min-h-[180px] max-h-[300px] overflow-y-auto text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
              {transcript || interimText ? (
                <>
                  <span>{transcript}</span>
                  {interimText && (
                    <span className="text-slate-500 italic"> {interimText}</span>
                  )}
                </>
              ) : (
                <p className="text-slate-500">
                  Spoken words captured from your microphone will appear here in real time. Place your phone on speakerphone so the microphone can hear the caller clearly.
                </p>
              )}
            </div>
          </div>

          {/* Live Risk & Manipulation Summary */}
          <div className="lg:col-span-5 space-y-4">
            <div className={`border rounded-lg p-4 ${riskMeta.boxClass}`}>
              <div className="text-xs font-medium text-slate-600 mb-1">
                Current Live Call Risk Level
              </div>
              <div className="flex items-center gap-2.5">
                <RiskIcon className={`w-6 h-6 shrink-0 ${riskMeta.textClass}`} aria-hidden="true" />
                <span className="text-xl font-bold tracking-tight text-slate-950">
                  {riskMeta.label}
                </span>
              </div>
            </div>

            <div className="border border-slate-200 rounded-lg p-4 bg-white space-y-4">
              <div>
                <h4 className="text-xs font-bold text-slate-900">Suspicious Phrases</h4>
                {suspiciousPhrases.length > 0 ? (
                  <ul className="mt-1.5 space-y-1 text-xs text-red-800">
                    {suspiciousPhrases.map((phrase, idx) => (
                      <li key={idx}>&ldquo;{phrase}&rdquo;</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">None detected yet.</p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-200">
                <h4 className="text-xs font-bold text-slate-900">Detected Manipulation Tactics</h4>
                {manipulationTactics.length > 0 ? (
                  <p className="mt-1 text-xs text-slate-700 leading-relaxed">
                    {manipulationTactics.join(' · ')}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">None detected yet.</p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-200">
                <h4 className="text-xs font-bold text-slate-900">
                  Immediate Safety Recommendations
                </h4>
                {recommendations.length > 0 ? (
                  <ul className="mt-1.5 space-y-1.5 text-xs text-slate-700 leading-relaxed">
                    {recommendations.map((rec, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span aria-hidden="true">→</span>
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">
                    Stay calm, never share OTPs or PINs, and end the call if anyone threatens arrest or demands urgent money.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {(alerts.length > 0 || riskLevel === 'HIGH' || riskLevel === 'MEDIUM') && (
          <FamilyAlertShare
            alertContext={{
              riskLevel: `${riskLevel} RISK`,
              reason:
                alerts[0]?.reason ||
                (suspiciousPhrases[0]
                  ? `Suspicious call detected: "${suspiciousPhrases[0]}"`
                  : 'Suspicious pressure detected on a live phone call.'),
              recommendedAction:
                alerts[0]?.action ||
                recommendations[0] ||
                'Hang up immediately and never share OTPs, PINs, or send money.',
              sourceLabel: 'Live Call Safety Warning',
            }}
            headingLevel="h3"
          />
        )}
      </div>
    </section>
  );
}

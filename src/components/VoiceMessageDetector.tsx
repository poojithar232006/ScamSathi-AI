import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  FileAudio,
  Info,
  Loader2,
  Mic,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ScamAnalysisResult } from '../types/scam';
import type { SharedAlertContext } from '../types/family';
import { AudioWaveform } from './AudioWaveform';
import { RiskDashboard } from './RiskDashboard';
import { BehindTheScam } from './BehindTheScam';
import { ActionPlan } from './ActionPlan';
import { SafeReplyGenerator } from './SafeReplyGenerator';
import { FamilyAlertShare } from './FamilyAlertShare';
import {
  extractBaseMimeType,
  formatDuration,
  getSupportedRecorderMimeType,
  isMicrophoneSupported,
  mapMicrophoneError,
  transcribeAudioBlob,
} from '../utils/audio';

const MAX_FILE_BYTES = 15 * 1024 * 1024;
const ALLOWED_AUDIO_EXTENSIONS = new Set([
  'mp3',
  'wav',
  'webm',
  'ogg',
  'm4a',
  'mp4',
  'aac',
  'flac',
]);

interface VoiceMessageDetectorProps {
  onAlertDetected?: (ctx: SharedAlertContext) => void;
}

export function VoiceMessageDetector({ onAlertDetected }: VoiceMessageDetectorProps) {
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioLabel, setAudioLabel] = useState<string>('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);

  const [stepStatus, setStepStatus] = useState<
    'idle' | 'transcribing' | 'analyzing' | 'done'
  >('idle');
  const [transcript, setTranscript] = useState<string>('');
  const [analysis, setAnalysis] = useState<ScamAnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recordingSecondsRef = useRef(0);

  const cleanupMic = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAnalyserNode(null);
    mediaRecorderRef.current = null;
  };

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      cleanupMic();
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  const clearExistingAudio = () => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioBlob(null);
    setAudioUrl(null);
    setAudioLabel('');
    setTranscript('');
    setAnalysis(null);
    setStepStatus('idle');
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleStartRecording = async () => {
    setError(null);
    if (!isMicrophoneSupported()) {
      setError(
        'Microphone recording is not supported in this browser. You can still upload a saved audio file.'
      );
      return;
    }

    clearExistingAudio();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const audioCtx = new AudioCtx();
        void audioCtx.resume().catch(() => {});
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128;
        source.connect(analyser);
        audioCtxRef.current = audioCtx;
        setAnalyserNode(analyser);
      }

      const mimeType = getSupportedRecorderMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const recordedMime = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: recordedMime });
        chunksRef.current = [];
        cleanupMic();
        setIsRecording(false);

        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          setAudioBlob(blob);
          setAudioUrl(url);
          setAudioLabel(`Microphone Recording (${formatDuration(recordingSecondsRef.current)})`);
        }
      };

      recordingSecondsRef.current = 0;
      setRecordingSeconds(0);
      recorder.start();
      setIsRecording(true);

      timerRef.current = window.setInterval(() => {
        recordingSecondsRef.current += 1;
        setRecordingSeconds(recordingSecondsRef.current);
      }, 1000);
    } catch (err) {
      cleanupMic();
      setIsRecording(false);
      setError(mapMicrophoneError(err));
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = event.target.files?.[0];
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const baseMime = extractBaseMimeType(file.type, file.name);
    const isAudioMime = baseMime.startsWith('audio/');
    if (!isAudioMime && !ALLOWED_AUDIO_EXTENSIONS.has(ext)) {
      setError(
        'Please select a supported audio file (MP3, WAV, WebM, OGG, M4A, AAC, or FLAC).'
      );
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setError('Audio file exceeds the 15 MB limit. Please upload a shorter clip.');
      return;
    }

    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }

    const url = URL.createObjectURL(file);
    setAudioBlob(file);
    setAudioUrl(url);
    setAudioLabel(`${file.name} (${(file.size / (1024 * 1024)).toFixed(2)} MB)`);
    setTranscript('');
    setAnalysis(null);
    setStepStatus('idle');
  };

  const handleAnalyzeVoice = async () => {
    if (!audioBlob) {
      setError('Please record a voice message or upload an audio file first.');
      return;
    }

    setError(null);
    setAnalysis(null);
    setTranscript('');
    setStepStatus('transcribing');

    try {
      const fileName = audioBlob instanceof File ? audioBlob.name : undefined;
      const { transcript: recognizedText, hasSpeech } = await transcribeAudioBlob(
        audioBlob,
        'voice',
        fileName
      );

      if (!hasSpeech || recognizedText.trim().length < 5) {
        setStepStatus('idle');
        setError(
          'No clear speech could be transcribed from this audio. Please try a clearer recording or check the audio volume.'
        );
        return;
      }

      const cleanedTranscript = recognizedText.trim();
      setTranscript(cleanedTranscript);
      setStepStatus('analyzing');

      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: cleanedTranscript,
          channel: 'call_transcript',
        }),
      });

      const payload = (await response.json()) as ScamAnalysisResult & { error?: string };
      if (!response.ok) {
        throw new Error(payload?.error || 'Could not complete voice scam analysis.');
      }

      setAnalysis(payload);
      setStepStatus('done');
      if (onAlertDetected) {
        onAlertDetected({
          riskLevel: payload.riskLevel,
          scamCategory: payload.scamCategory,
          reason: payload.executiveSummary,
          recommendedAction:
            payload.actionPlan.stop[0] ||
            payload.actionPlan.verify[0] ||
            'Never share OTPs, PINs, or send money under pressure.',
          sourceLabel: 'Voice Message Analysis Warning',
        });
      }
    } catch (err) {
      setStepStatus('idle');
      setError(
        err instanceof Error ? err.message : 'Failed to transcribe and analyze audio.'
      );
    }
  };

  const isBusy = stepStatus === 'transcribing' || stepStatus === 'analyzing';

  return (
    <section
      id="voice-message"
      aria-labelledby="voice-message-heading"
      className="max-w-6xl mx-auto px-4 sm:px-6 mt-10 space-y-8"
    >
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="pb-5 border-b border-slate-200">
          <div className="flex items-center gap-2 text-xs font-medium text-teal-700 mb-1.5">
            <FileAudio className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Audio Recording &amp; File Upload</span>
          </div>
          <h2
            id="voice-message-heading"
            className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight"
          >
            Analyze Voice Message
          </h2>
          <p className="mt-1.5 text-base text-slate-600 max-w-2xl">
            Record a suspicious voicemail or upload a WhatsApp voice note / call recording. ScamSathi AI transcribes the spoken words first, then runs a full Gemini safety analysis.
          </p>
        </div>

        {/* Record or Upload Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Option 1: Record Microphone Audio */}
          <div className="border border-slate-200 rounded-lg p-5 bg-slate-50/60 flex flex-col justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Option 1: Record Voice Message
              </h3>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Play the suspicious voice note near your microphone or speak what you heard.
              </p>
            </div>

            {isRecording ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-red-700">
                    Recording active
                  </span>
                  <span className="text-sm font-mono font-semibold text-slate-900 tabular-nums">
                    {formatDuration(recordingSeconds)}
                  </span>
                </div>
                <AudioWaveform analyser={analyserNode} active={isRecording} variant="light" />
                <button
                  type="button"
                  onClick={handleStopRecording}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors min-h-[44px]"
                >
                  <Square className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                  <span>Stop Recording</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleStartRecording()}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-slate-900 bg-white border border-slate-300 hover:border-teal-600 rounded-lg transition-colors min-h-[44px] disabled:opacity-50"
              >
                <Mic className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                <span>Start Microphone Recording</span>
              </button>
            )}
          </div>

          {/* Option 2: Upload Audio File */}
          <div className="border border-slate-200 rounded-lg p-5 bg-slate-50/60 flex flex-col justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Option 2: Upload Audio File
              </h3>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Supports MP3, WAV, WebM, OGG, M4A, AAC, and FLAC files up to 15 MB.
              </p>
            </div>

            <div>
              <input
                ref={fileInputRef}
                id="voice-file-upload"
                type="file"
                accept="audio/mpeg,audio/mp3,audio/wav,audio/webm,audio/ogg,audio/mp4,audio/m4a,audio/aac,audio/flac,.mp3,.wav,.webm,.ogg,.m4a,.aac,.flac"
                disabled={isRecording || isBusy}
                onChange={handleFileSelect}
                className="sr-only"
              />
              <label
                htmlFor="voice-file-upload"
                className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-slate-900 bg-white border border-slate-300 hover:border-teal-600 rounded-lg transition-colors min-h-[44px] cursor-pointer ${
                  isRecording || isBusy ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                <Upload className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                <span>Choose Audio File</span>
              </label>
            </div>
          </div>
        </div>

        {/* Audio Player + Delete + Submit */}
        {audioUrl && !isRecording && (
          <div className="border border-slate-200 rounded-lg p-5 bg-slate-50 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-slate-500">Ready for review</div>
                <div className="text-sm font-bold text-slate-900">{audioLabel}</div>
              </div>

              <button
                type="button"
                disabled={isBusy}
                onClick={clearExistingAudio}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-md transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto min-h-[38px] disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Delete Recording</span>
              </button>
            </div>

            <audio controls src={audioUrl} className="w-full" />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <p className="text-xs text-slate-600">
                Audio is only sent to Gemini AI when you click the button below and is not stored afterwards.
              </p>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleAnalyzeVoice()}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[46px] disabled:opacity-60"
              >
                {stepStatus === 'transcribing' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                    <span>Transcribing Audio...</span>
                  </>
                ) : stepStatus === 'analyzing' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                    <span>Analyzing Transcript...</span>
                  </>
                ) : (
                  <>
                    <span>Transcribe &amp; Analyze Audio</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Honest Deepfake / Voice Authenticity Limitation Notice */}
        <div className="flex items-start gap-2.5 text-xs text-slate-600 leading-relaxed pt-1">
          <Info className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            Honest technical limitation: Transcript-based analysis checks spoken words for threats, fake authority, urgent payments, OTP requests, secrecy, and manipulation tactics. It cannot detect AI-cloned voices, deepfake audio, or verify the real identity of a speaker.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 p-4 rounded-lg bg-red-50 border border-red-200 text-red-900"
          >
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-sm leading-relaxed">
              <p className="font-semibold">Voice analysis issue</p>
              <p className="mt-0.5 text-red-800">{error}</p>
            </div>
          </div>
        )}
      </div>

      {/* Transcript Shown Alongside Detailed Voice Safety Report */}
      {transcript && (
        <div className="space-y-8">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  Recognized Voice Transcript
                </h3>
                <p className="text-sm text-slate-600 mt-0.5">
                  Review the exact words transcribed from your audio alongside the AI safety report below.
                </p>
              </div>
              {stepStatus === 'analyzing' && (
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-teal-700">
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Running scam analysis...</span>
                </span>
              )}
            </div>
            <p className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-lg text-base text-slate-900 leading-relaxed whitespace-pre-wrap">
              {transcript}
            </p>
          </div>

          {analysis && (
            <div className="space-y-8">
              <RiskDashboard result={analysis} channel="call_transcript" />
              <BehindTheScam items={analysis.behindTheScam} />
              <ActionPlan plan={analysis.actionPlan} />
              <SafeReplyGenerator
                initialData={analysis.safeReplyGenerator}
                riskLevel={analysis.riskLevel}
                scamCategory={analysis.scamCategory}
                executiveSummary={analysis.executiveSummary}
                originalMessage={transcript}
                channel="call_transcript"
              />
              <FamilyAlertShare
                alertContext={{
                  riskLevel: analysis.riskLevel,
                  scamCategory: analysis.scamCategory,
                  reason: analysis.executiveSummary,
                  recommendedAction:
                    analysis.actionPlan.stop[0] ||
                    analysis.actionPlan.verify[0] ||
                    'Never share OTPs, PINs, or transfer money under pressure.',
                  sourceLabel: 'Voice Message Scam Warning',
                }}
                headingLevel="h3"
              />
            </div>
          )}
        </div>
      )}
    </section>
  );
}

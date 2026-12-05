import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Loader2,
  Mail,
  MessageSquare,
  Mic,
  Phone,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Square,
  X,
} from 'lucide-react';
import type { MessageChannel, SampleScenario } from '../types/scam';
import { SAMPLE_SCENARIOS } from '../data/scenarios';
import { AudioWaveform } from './AudioWaveform';
import {
  formatDuration,
  getSupportedRecorderMimeType,
  isMicrophoneSupported,
  mapMicrophoneError,
  transcribeAudioBlob,
} from '../utils/audio';

interface AnalyzerWorkspaceProps {
  message: string;
  channel: MessageChannel;
  isLoading: boolean;
  error: string | null;
  activeScenarioId: string | null;
  onMessageChange: (value: string) => void;
  onChannelChange: (channel: MessageChannel) => void;
  onSelectScenario: (scenario: SampleScenario, autoRun: boolean) => void;
  onAnalyze: () => void;
  onClear: () => void;
}

const CHANNEL_OPTIONS: Array<{
  id: MessageChannel;
  label: string;
  icon: typeof Smartphone;
}> = [
  { id: 'sms', label: 'SMS', icon: Smartphone },
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageSquare },
  { id: 'email', label: 'Email', icon: Mail },
  { id: 'call_transcript', label: 'Call Transcript', icon: Phone },
];

const MAX_CHARS = 6000;

export function AnalyzerWorkspace({
  message,
  channel,
  isLoading,
  error,
  activeScenarioId,
  onMessageChange,
  onChannelChange,
  onSelectScenario,
  onAnalyze,
  onClear,
}: AnalyzerWorkspaceProps) {
  const charCount = message.length;
  const isOverLimit = charCount > MAX_CHARS;
  const isEmpty = message.trim().length === 0;

  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const cancelledRef = useRef(false);
  const latestMessageRef = useRef(message);
  latestMessageRef.current = message;

  const cleanupRecordingResources = () => {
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
      cancelledRef.current = true;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      cleanupRecordingResources();
    };
  }, []);

  const handleStartVoiceInput = async () => {
    setMicError(null);

    if (!isMicrophoneSupported()) {
      setMicError(
        'Microphone voice recording is not supported in this browser. You can type or paste the message directly.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const audioCtx = new AudioCtx();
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
      cancelledRef.current = false;
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const wasCancelled = cancelledRef.current;
        const recordedMime = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: recordedMime });
        chunksRef.current = [];
        cleanupRecordingResources();
        setIsRecording(false);

        if (wasCancelled || blob.size === 0) {
          return;
        }

        setIsTranscribing(true);
        try {
          const { transcript, hasSpeech } = await transcribeAudioBlob(blob, 'voice');
          if (!hasSpeech || !transcript.trim()) {
            setMicError(
              'No clear speech was detected in your recording. Please try speaking closer to the microphone.'
            );
            return;
          }
          const current = latestMessageRef.current.trim();
          const updated = current ? `${current}\n${transcript.trim()}` : transcript.trim();
          onMessageChange(updated);
        } catch (err) {
          setMicError(
            err instanceof Error
              ? err.message
              : 'Could not convert speech to text. Please try again.'
          );
        } finally {
          setIsTranscribing(false);
        }
      };

      recorder.start();
      setRecordingSeconds(0);
      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      cleanupRecordingResources();
      setIsRecording(false);
      setMicError(mapMicrophoneError(err));
    }
  };

  const handleStopVoiceInput = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      cancelledRef.current = false;
      mediaRecorderRef.current.stop();
    }
  };

  const handleCancelVoiceInput = () => {
    cancelledRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      cleanupRecordingResources();
      setIsRecording(false);
    }
  };

  return (
    <section id="analyzer" className="max-w-6xl mx-auto px-4 sm:px-6 -mt-12 relative z-10">
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Analyze Suspicious Message
            </h2>
            <p className="mt-1.5 text-base text-slate-600 max-w-2xl">
              Choose where you received the message, paste the text or use microphone voice input below, and get a calm, evidence-based safety check in seconds.
            </p>
          </div>
          {!isEmpty && (
            <button
              type="button"
              onClick={onClear}
              disabled={isLoading || isRecording || isTranscribing}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] self-start md:self-auto disabled:opacity-50"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Clear Text</span>
            </button>
          )}
        </div>

        {/* Channel selector segmented control */}
        <div className="mt-6">
          <label className="block text-sm font-semibold text-slate-800 mb-2.5">
            1. Where did you receive this?
          </label>
          <div
            role="tablist"
            aria-label="Message channel"
            className="grid grid-cols-2 sm:inline-flex gap-1.5 p-1.5 bg-slate-100 rounded-lg"
          >
            {CHANNEL_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isSelected = channel === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onChannelChange(opt.id)}
                  disabled={isLoading}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0 text-teal-700" aria-hidden="true" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Message input textarea + Microphone Voice Input */}
        <div className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <label
              htmlFor="suspicious-message-input"
              className="block text-sm font-semibold text-slate-800"
            >
              2. Paste the suspicious message, email, or call transcript
            </label>
            <span
              className={`text-xs font-mono tabular-nums whitespace-nowrap shrink-0 ${
                isOverLimit ? 'text-red-600 font-semibold' : 'text-slate-500'
              }`}
            >
              {charCount.toLocaleString()} / {MAX_CHARS.toLocaleString()}
            </span>
          </div>

          <div className="flex items-start gap-2.5">
            <textarea
              id="suspicious-message-input"
              rows={6}
              value={message}
              onChange={(e) => onMessageChange(e.target.value)}
              disabled={isLoading || isTranscribing}
              placeholder="Example: Paste the exact SMS, WhatsApp text, email, or tap the microphone icon beside this box to dictate what the caller said..."
              className={`w-full rounded-lg border bg-slate-50/70 px-4 py-3.5 text-base text-slate-900 placeholder:text-slate-400 leading-relaxed focus:bg-white focus:outline-none focus:ring-2 transition-colors ${
                isOverLimit
                  ? 'border-red-400 focus:ring-red-500'
                  : 'border-slate-300 focus:border-teal-600 focus:ring-teal-600/20'
              }`}
            />

            <button
              type="button"
              onClick={isRecording ? handleStopVoiceInput : handleStartVoiceInput}
              disabled={isLoading || isTranscribing}
              aria-label={isRecording ? 'Stop voice recording' : 'Voice input via microphone'}
              title={isRecording ? 'Stop recording and insert text' : 'Speak to enter message'}
              className={`inline-flex flex-col items-center justify-center gap-1 px-3 py-3 rounded-lg border transition-colors shrink-0 min-w-[52px] min-h-[52px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:opacity-50 ${
                isRecording
                  ? 'bg-red-50 border-red-400 text-red-700 hover:bg-red-100'
                  : 'bg-slate-50 border-slate-300 text-slate-700 hover:border-teal-600 hover:text-teal-800'
              }`}
            >
              {isTranscribing ? (
                <Loader2 className="w-5 h-5 animate-spin text-teal-700" aria-hidden="true" />
              ) : isRecording ? (
                <Square className="w-5 h-5 fill-current" aria-hidden="true" />
              ) : (
                <Mic className="w-5 h-5" aria-hidden="true" />
              )}
              <span className="text-[11px] font-semibold whitespace-nowrap">
                {isTranscribing ? 'Wait' : isRecording ? 'Stop' : 'Voice'}
              </span>
            </button>
          </div>

          {/* Active Voice Input Recording / Transcribing Bar */}
          {(isRecording || isTranscribing) && (
            <div
              aria-live="polite"
              className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg border border-teal-200 bg-teal-50/70"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Mic className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
                <span className="text-sm font-semibold text-slate-900 whitespace-nowrap">
                  {isTranscribing
                    ? 'Converting speech to editable text...'
                    : 'Recording voice input'}
                </span>
                {isRecording && (
                  <span className="text-sm font-mono font-semibold text-slate-700 tabular-nums whitespace-nowrap">
                    {formatDuration(recordingSeconds)}
                  </span>
                )}
              </div>

              {isRecording && (
                <div className="flex flex-wrap items-center gap-3">
                  <AudioWaveform analyser={analyserNode} active={isRecording} variant="light" />
                  <button
                    type="button"
                    onClick={handleStopVoiceInput}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
                  >
                    <Square className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                    <span>Stop &amp; Insert Text</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelVoiceInput}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
                  >
                    <X className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Cancel</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {micError && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-3 p-4 rounded-lg bg-red-50 border border-red-200 text-red-900"
            >
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-sm leading-relaxed">
                <p className="font-semibold">Microphone issue</p>
                <p className="mt-0.5 text-red-800">{micError}</p>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-3 p-4 rounded-lg bg-red-50 border border-red-200 text-red-900"
            >
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-sm leading-relaxed">
                <p className="font-semibold">Unable to analyze this input</p>
                <p className="mt-0.5 text-red-800">{error}</p>
              </div>
            </div>
          )}

          <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-2.5 text-sm text-slate-600 max-w-xl">
              <ShieldCheck className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                Processed in real time by Gemini AI. Your message is not stored in any database or shared with third parties.
              </p>
            </div>

            <button
              type="button"
              onClick={onAnalyze}
              disabled={isLoading || isOverLimit || isRecording || isTranscribing}
              className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-base font-semibold text-white bg-teal-700 hover:bg-teal-600 active:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[48px] disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-teal-600"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin shrink-0" aria-hidden="true" />
                  <span>Analyzing Message...</span>
                </>
              ) : (
                <>
                  <span>Analyze Now</span>
                  <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </div>

        {/* Realistic Interactive Demonstrations */}
        <div id="scenarios" className="mt-8 pt-7 border-t border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Try a Realistic Scam Scenario
              </h3>
              <p className="text-sm text-slate-600">
                Select any real-world scam example below to load it and run a live Gemini AI analysis.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {SAMPLE_SCENARIOS.map((scenario) => {
              const isActive = activeScenarioId === scenario.id;
              return (
                <div
                  key={scenario.id}
                  className={`flex flex-col justify-between p-4 rounded-lg border transition-colors ${
                    isActive
                      ? 'bg-teal-50/70 border-teal-500'
                      : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <div className="text-xs font-medium text-slate-500 mb-1">
                      {scenario.channel === 'call_transcript'
                        ? 'Call Transcript'
                        : scenario.channel === 'sms'
                          ? 'SMS'
                          : scenario.channel === 'whatsapp'
                            ? 'WhatsApp'
                            : 'Email'}
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 leading-snug">
                      {scenario.title}
                    </h4>
                    <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                      {scenario.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => onSelectScenario(scenario, true)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-teal-800 bg-white border border-slate-300 hover:border-teal-600 hover:text-teal-900 rounded-md transition-colors whitespace-nowrap min-h-[38px] disabled:opacity-50"
                    >
                      <span>Load &amp; Analyze</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

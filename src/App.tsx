import { useRef, useState } from 'react';
import { RotateCcw, ShieldCheck } from 'lucide-react';
import { Header } from './components/Header';
import { AnalyzerWorkspace } from './components/AnalyzerWorkspace';
import { RiskDashboard } from './components/RiskDashboard';
import { BehindTheScam } from './components/BehindTheScam';
import { ActionPlan } from './components/ActionPlan';
import { SafeReplyGenerator } from './components/SafeReplyGenerator';
import { LiveCallSafetyMode } from './components/LiveCallSafetyMode';
import { VoiceMessageDetector } from './components/VoiceMessageDetector';
import { ScreenshotScanner } from './components/ScreenshotScanner';
import { LinkQrChecker } from './components/LinkQrChecker';
import { FamilyAlertShare } from './components/FamilyAlertShare';
import { FamilyProtectionMode } from './components/FamilyProtectionMode';
import { ScamSimulationTraining } from './components/ScamSimulationTraining';
import { EmergencyGuidance } from './components/EmergencyGuidance';
import type { MessageChannel, SampleScenario, ScamAnalysisResult } from './types/scam';
import type { SharedAlertContext } from './types/family';

export default function App() {
  const [message, setMessage] = useState('');
  const [channel, setChannel] = useState<MessageChannel>('sms');
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScamAnalysisResult | null>(null);
  const [analyzedChannel, setAnalyzedChannel] = useState<MessageChannel>('sms');
  const [analyzedMessage, setAnalyzedMessage] = useState<string>('');
  const [latestAlertContext, setLatestAlertContext] = useState<SharedAlertContext | null>(null);

  const resultsRef = useRef<HTMLDivElement | null>(null);

  const runAnalysis = async (textToAnalyze: string, channelToAnalyze: MessageChannel) => {
    const trimmed = textToAnalyze.trim();
    if (!trimmed) {
      setError(
        'Please paste a suspicious SMS, WhatsApp message, email, or call transcript before clicking Analyze Now.'
      );
      return;
    }
    if (trimmed.length < 10) {
      setError(
        'Please enter at least 10 characters so ScamSathi AI has enough context to evaluate the message.'
      );
      return;
    }
    if (trimmed.length > 6000) {
      setError(
        'The message exceeds the 6,000 character limit. Please shorten it or paste the most relevant part.'
      );
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          channel: channelToAnalyze,
        }),
      });

      const payload = (await response.json()) as ScamAnalysisResult & { error?: string };

      if (!response.ok) {
        throw new Error(
          payload?.error || 'Could not complete analysis. Please try again in a moment.'
        );
      }

      setAnalyzedChannel(channelToAnalyze);
      setAnalyzedMessage(trimmed);
      setResult(payload);
      setLatestAlertContext({
        riskLevel: payload.riskLevel,
        scamCategory: payload.scamCategory,
        reason: payload.executiveSummary,
        recommendedAction:
          payload.actionPlan.stop[0] ||
          payload.actionPlan.verify[0] ||
          'Never share OTPs, PINs, or transfer money under pressure.',
        sourceLabel: 'Latest Message Analysis Warning',
      });

      requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    } catch (err) {
      const fallbackMessage =
        err instanceof Error
          ? err.message
          : 'Network error while contacting ScamSathi AI. Please try again.';
      setError(fallbackMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnalyzeClick = () => {
    void runAnalysis(message, channel);
  };

  const handleSelectScenario = (scenario: SampleScenario, autoRun: boolean) => {
    setMessage(scenario.content);
    setChannel(scenario.channel);
    setActiveScenarioId(scenario.id);
    setError(null);
    if (autoRun) {
      void runAnalysis(scenario.content, scenario.channel);
    }
  };

  const handleClear = () => {
    setMessage('');
    setActiveScenarioId(null);
    setError(null);
    setResult(null);
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-[#0B192C] text-white pt-12 pb-24 sm:pt-16 sm:pb-28">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="max-w-3xl">
              <div className="flex items-center gap-2 text-sm font-medium text-teal-300 mb-3">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Real-Time Scam Intervention &amp; Protection</span>
              </div>

              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12] [text-wrap:balance]">
                Don&apos;t Just Detect Scams. Stop Them Before They Happen.
              </h1>

              <p className="mt-5 text-lg text-slate-300 leading-relaxed max-w-2xl">
                Scammers rely on fear, fake urgency, and impersonated authority to rush your judgment. Paste any suspicious SMS, WhatsApp text, email, or call notes to uncover hidden manipulation and get a clear 60-second safety plan.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-300">
                <a href="#screenshot-scanner" className="hover:text-white underline underline-offset-4">
                  Screenshot Scanner
                </a>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <a href="#link-qr-checker" className="hover:text-white underline underline-offset-4">
                  Link &amp; QR Checker
                </a>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <a href="#live-call" className="hover:text-white underline underline-offset-4">
                  Live Call Safety
                </a>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <a href="#scam-training" className="hover:text-white underline underline-offset-4">
                  Scam Training
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Analyzer & Interactive Sample Scenarios */}
        <AnalyzerWorkspace
          message={message}
          channel={channel}
          isLoading={isLoading}
          error={error}
          activeScenarioId={activeScenarioId}
          onMessageChange={(val) => {
            setMessage(val);
            setActiveScenarioId(null);
            if (error) setError(null);
          }}
          onChannelChange={setChannel}
          onSelectScenario={handleSelectScenario}
          onAnalyze={handleAnalyzeClick}
          onClear={handleClear}
        />

        {/* Loading Skeleton during live Gemini analysis */}
        {isLoading && (
          <section
            aria-live="polite"
            aria-label="Analyzing message"
            className="max-w-6xl mx-auto px-4 sm:px-6 mt-10"
          >
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5 animate-pulse">
              <div className="h-4 w-48 bg-slate-200 rounded" />
              <div className="h-8 w-72 bg-slate-200 rounded" />
              <div className="h-4 w-full max-w-2xl bg-slate-100 rounded" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
                <div className="h-28 bg-slate-100 rounded-lg" />
                <div className="h-28 bg-slate-100 rounded-lg" />
                <div className="h-28 bg-slate-100 rounded-lg" />
              </div>
            </div>
          </section>
        )}

        {/* Analysis Output Sections */}
        {result && !isLoading && (
          <div
            ref={resultsRef}
            className="max-w-6xl mx-auto px-4 sm:px-6 mt-10 space-y-8 scroll-mt-20"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm font-medium text-slate-600">
                Live analysis complete — review the evidence and follow the safety steps below.
              </p>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:border-slate-400 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto min-h-[40px]"
              >
                <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Check Another Message</span>
              </button>
            </div>

            <RiskDashboard result={result} channel={analyzedChannel} />
            <BehindTheScam items={result.behindTheScam} />
            <ActionPlan plan={result.actionPlan} />
            <SafeReplyGenerator
              initialData={result.safeReplyGenerator}
              riskLevel={result.riskLevel}
              scamCategory={result.scamCategory}
              executiveSummary={result.executiveSummary}
              originalMessage={analyzedMessage}
              channel={analyzedChannel}
            />
            <FamilyAlertShare
              alertContext={{
                riskLevel: result.riskLevel,
                scamCategory: result.scamCategory,
                reason: result.executiveSummary,
                recommendedAction:
                  result.actionPlan.stop[0] ||
                  result.actionPlan.verify[0] ||
                  'Never share OTPs, PINs, or send money under pressure.',
                sourceLabel: 'Detected Message Scam Warning',
              }}
              headingLevel="h3"
            />
          </div>
        )}

        {/* Screenshot Scam Scanner */}
        <ScreenshotScanner onAlertDetected={setLatestAlertContext} />

        {/* QR Code & Link Safety Checker */}
        <LinkQrChecker onAlertDetected={setLatestAlertContext} />

        {/* Live Call Safety Mode */}
        <LiveCallSafetyMode onAlertDetected={setLatestAlertContext} />

        {/* Voice Message Scam Detector */}
        <VoiceMessageDetector onAlertDetected={setLatestAlertContext} />

        {/* Family Protection Mode */}
        <FamilyProtectionMode latestAlertContext={latestAlertContext} />

        {/* Interactive AI Scam Simulation Training */}
        <ScamSimulationTraining />

        {/* Always-Visible Emergency Guidance & Privacy Notice */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-12 mb-16">
          <EmergencyGuidance />
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-slate-600">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-slate-900">ScamSathi AI</span>
            <span aria-hidden="true">·</span>
            <span>Real-Time Scam Intervention &amp; Protection</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#analyzer" className="hover:text-slate-900 transition-colors">
              Analyzer
            </a>
            <a href="#screenshot-scanner" className="hover:text-slate-900 transition-colors">
              Screenshots
            </a>
            <a href="#link-qr-checker" className="hover:text-slate-900 transition-colors">
              Links &amp; QR
            </a>
            <a href="#live-call" className="hover:text-slate-900 transition-colors">
              Live Call
            </a>
            <a href="#voice-message" className="hover:text-slate-900 transition-colors">
              Voice Check
            </a>
            <a href="#family-protection" className="hover:text-slate-900 transition-colors">
              Family Protection
            </a>
            <a href="#scam-training" className="hover:text-slate-900 transition-colors">
              Training
            </a>
            <a href="#emergency-guidance" className="hover:text-slate-900 transition-colors">
              Helpline 1930
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

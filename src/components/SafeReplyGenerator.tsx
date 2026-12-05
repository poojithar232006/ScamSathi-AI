import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Info,
  Loader2,
  MessageCircleReply,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import type {
  MessageChannel,
  RiskLevel,
  SafeReplyGeneratorData,
} from '../types/scam';

interface SafeReplyGeneratorProps {
  initialData: SafeReplyGeneratorData;
  riskLevel: RiskLevel;
  scamCategory: string;
  executiveSummary: string;
  originalMessage: string;
  channel: MessageChannel;
}

export function SafeReplyGenerator({
  initialData,
  riskLevel,
  scamCategory,
  executiveSummary,
  originalMessage,
  channel,
}: SafeReplyGeneratorProps) {
  const [replyData, setReplyData] = useState<SafeReplyGeneratorData>(initialData);
  const [tone, setTone] = useState<'polite' | 'minimal'>('polite');
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [regenError, setRegenError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setReplyData(initialData);
    setRegenError(null);
    setCopied(false);
  }, [initialData]);

  const isHighRisk = riskLevel === 'HIGH RISK';
  const isLowOrInsufficient =
    riskLevel === 'LOW RISK' || riskLevel === 'INSUFFICIENT INFORMATION';

  const handleCopyReply = async () => {
    if (!replyData.suggestedReply) return;
    try {
      await navigator.clipboard.writeText(replyData.suggestedReply);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be blocked in restricted frames
    }
  };

  const handleRegenerate = async (selectedTone: 'polite' | 'minimal') => {
    setTone(selectedTone);
    setIsRegenerating(true);
    setRegenError(null);
    setCopied(false);

    try {
      const response = await fetch('/api/safe-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: originalMessage,
          channel,
          riskLevel,
          scamCategory,
          executiveSummary,
          tone: selectedTone,
        }),
      });

      const payload = (await response.json()) as SafeReplyGeneratorData & { error?: string };
      if (!response.ok) {
        throw new Error(payload?.error || 'Could not generate a new reply right now.');
      }

      setReplyData(payload);
    } catch (err) {
      setRegenError(
        err instanceof Error ? err.message : 'Unable to regenerate safe reply right now.'
      );
    } finally {
      setIsRegenerating(false);
    }
  };

  return (
    <section
      aria-labelledby="safe-reply-generator-heading"
      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-teal-700 mb-1">
            <MessageCircleReply className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Context-Aware Response Guidance</span>
          </div>
          <h2
            id="safe-reply-generator-heading"
            className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight"
          >
            Safe Reply Generator
          </h2>
          <p className="mt-1.5 text-base text-slate-600 max-w-2xl">
            Generated from your message and the Gemini risk assessment — designed to protect your privacy without escalating conflict.
          </p>
        </div>

        {/* Tone / Regenerate Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Reply style"
            className="inline-flex p-1 bg-slate-100 rounded-lg"
          >
            <button
              type="button"
              disabled={isRegenerating}
              onClick={() => void handleRegenerate('polite')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                tone === 'polite'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Polite &amp; Firm
            </button>
            <button
              type="button"
              disabled={isRegenerating}
              onClick={() => void handleRegenerate('minimal')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                tone === 'minimal'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Minimal
            </button>
          </div>

          <button
            type="button"
            disabled={isRegenerating}
            onClick={() => void handleRegenerate(tone)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:border-teal-600 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] disabled:opacity-50"
          >
            {isRegenerating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                <span>Generating...</span>
              </>
            ) : (
              <>
                <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Regenerate</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Risk-appropriate Recommendation Guidance */}
      <div
        className={`border rounded-lg p-5 ${
          isHighRisk
            ? 'bg-red-50/70 border-red-200 text-red-950'
            : isLowOrInsufficient
              ? 'bg-slate-50 border-slate-200 text-slate-900'
              : 'bg-amber-50/70 border-amber-200 text-amber-950'
        }`}
      >
        <div className="flex items-start gap-3">
          {isHighRisk ? (
            <ShieldAlert className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <Info className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-slate-950">
              {replyData.recommendationHeading}
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">
              {replyData.recommendationReason}
            </p>
            {isHighRisk && (
              <p className="text-sm font-medium text-red-900 leading-relaxed">
                For high-risk scams, the safest step is not to reply at all, block the sender, and report the attempt on 1930 or cybercrime.gov.in if money or details are at risk.
              </p>
            )}
            {isLowOrInsufficient && (
              <p className="text-sm font-medium text-slate-800 leading-relaxed">
                No reply may be necessary. If you want to be sure, verify independently using a saved phone number or official website before responding.
              </p>
            )}
          </div>
        </div>
      </div>

      {regenError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
        >
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{regenError}</span>
        </div>
      )}

      {/* Optional Generated Reply Box + Copy Reply Button */}
      <div className="border border-slate-200 rounded-lg p-5 bg-slate-50/60 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600">
            <span className="font-bold text-sm text-slate-900">
              Optional Safe Reply
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {isHighRisk
                ? 'Optional only — blocking without replying is safer'
                : 'Optional if you choose to respond'}
            </span>
          </div>

          <button
            type="button"
            disabled={!replyData.suggestedReply || isRegenerating}
            onClick={handleCopyReply}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] disabled:opacity-50"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Copied Reply</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Copy Reply</span>
              </>
            )}
          </button>
        </div>

        <p className="p-4 bg-white border border-slate-200 rounded-md text-base text-slate-900 leading-relaxed">
          {replyData.suggestedReply}
        </p>

        <p className="text-xs text-slate-600 leading-relaxed">
          {replyData.safetyNote}
        </p>
      </div>
    </section>
  );
}

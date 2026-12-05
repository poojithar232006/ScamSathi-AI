import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  HelpCircle,
  Info,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { MessageChannel, RiskLevel, ScamAnalysisResult } from '../types/scam';

interface RiskDashboardProps {
  result: ScamAnalysisResult;
  channel: MessageChannel;
}

const CHANNEL_NAME: Record<MessageChannel, string> = {
  sms: 'SMS',
  whatsapp: 'WhatsApp',
  email: 'Email',
  call_transcript: 'Call Transcript',
  screenshot: 'Uploaded Screenshot',
};

function getRiskPresentation(level: RiskLevel) {
  switch (level) {
    case 'HIGH RISK':
      return {
        label: 'HIGH RISK',
        subtitle: 'Strong indicators of scam manipulation detected',
        bannerClass: 'bg-red-50 border-red-200 text-red-950',
        badgeTextClass: 'text-red-700',
        barClass: 'bg-red-600',
        icon: ShieldAlert,
      };
    case 'MEDIUM RISK':
      return {
        label: 'MEDIUM RISK',
        subtitle: 'Several cautionary signals require independent verification',
        bannerClass: 'bg-orange-50 border-orange-200 text-orange-950',
        badgeTextClass: 'text-orange-700',
        barClass: 'bg-orange-500',
        icon: AlertTriangle,
      };
    case 'LOW RISK':
      return {
        label: 'LOW RISK',
        subtitle: 'Few or no typical scam manipulation patterns found',
        bannerClass: 'bg-emerald-50 border-emerald-200 text-emerald-950',
        badgeTextClass: 'text-emerald-700',
        barClass: 'bg-emerald-600',
        icon: ShieldCheck,
      };
    default:
      return {
        label: 'INSUFFICIENT INFORMATION',
        subtitle: 'Not enough context in the text to classify safely',
        bannerClass: 'bg-slate-100 border-slate-300 text-slate-900',
        badgeTextClass: 'text-slate-700',
        barClass: 'bg-slate-500',
        icon: HelpCircle,
      };
  }
}

export function RiskDashboard({ result, channel }: RiskDashboardProps) {
  const presentation = getRiskPresentation(result.riskLevel);
  const RiskIcon = presentation.icon;

  return (
    <section aria-labelledby="risk-dashboard-heading" className="space-y-6">
      {/* Primary Risk Level Banner */}
      <div className={`border rounded-xl p-6 sm:p-8 ${presentation.bannerClass}`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600">
              <span>Risk Assessment</span>
              <span aria-hidden="true">·</span>
              <span>Channel: {CHANNEL_NAME[channel]}</span>
              <span aria-hidden="true">·</span>
              <span>Category: {result.scamCategory}</span>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <RiskIcon className={`w-8 h-8 shrink-0 ${presentation.badgeTextClass}`} aria-hidden="true" />
              <h2
                id="risk-dashboard-heading"
                className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950"
              >
                {presentation.label}
              </h2>
            </div>

            <p className="text-base font-medium text-slate-800">{presentation.subtitle}</p>
            <p className="text-base text-slate-700 leading-relaxed pt-1">
              {result.executiveSummary}
            </p>
            {result.simpleExplanation && (
              <div className="mt-3 pt-3 border-t border-slate-900/10">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
                  In Simple Words
                </p>
                <p className="mt-1 text-sm sm:text-base text-slate-800 leading-relaxed">
                  {result.simpleExplanation}
                </p>
              </div>
            )}
          </div>

          {/* Indicative AI Assessment Meter */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 lg:w-72 shrink-0">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600">
                Indicative AI Assessment
              </span>
              <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                {result.indicativeScore}
                <span className="text-sm font-normal text-slate-500"> / 100</span>
              </span>
            </div>
            <div
              className="mt-3 h-2.5 w-full bg-slate-100 rounded-full overflow-hidden"
              role="progressbar"
              aria-valuenow={result.indicativeScore}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Indicative AI assessment score"
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${presentation.barClass}`}
                style={{ width: `${result.indicativeScore}%` }}
              />
            </div>
            <p className="mt-2.5 text-xs text-slate-500 leading-relaxed">
              Indicative AI assessment only — not a statistically validated probability or legal determination.
            </p>
          </div>
        </div>
      </div>

      {/* Evidence vs Uncertainty & Limits */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex items-start gap-3 pb-5 border-b border-slate-200">
          <Info className="w-5 h-5 text-teal-700 shrink-0 mt-1" aria-hidden="true" />
          <div>
            <h3 className="text-xl font-bold text-slate-900">
              Evidence vs. Uncertainty
            </h3>
            <p className="text-sm text-slate-600 mt-0.5">
              ScamSathi AI separates suspicious clues from what is actually confirmed, and states what text analysis cannot verify.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          <div className="space-y-3 md:pr-4">
            <h4 className="text-sm font-bold text-slate-900">Suspicious Clues Observed</h4>
            {result.evidenceVsUncertainty.suspiciousSignals.length > 0 ? (
              <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
                {result.evidenceVsUncertainty.suspiciousSignals.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-amber-600 font-bold mt-0.5" aria-hidden="true">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">No strong suspicious clues identified in the text.</p>
            )}
          </div>

          <div className="space-y-3 pt-5 md:pt-0 md:px-6">
            <h4 className="text-sm font-bold text-slate-900">Strictly Observable Facts</h4>
            {result.evidenceVsUncertainty.confirmedFacts.length > 0 ? (
              <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
                {result.evidenceVsUncertainty.confirmedFacts.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-teal-700 font-bold mt-0.5" aria-hidden="true">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">Only the raw text submitted by you is observable.</p>
            )}
          </div>

          <div className="space-y-3 pt-5 md:pt-0 md:pl-6">
            <h4 className="text-sm font-bold text-slate-900">What Text Analysis Cannot Verify</h4>
            <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
              {result.evidenceVsUncertainty.uncertaintyAndLimits.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-slate-500 font-bold mt-0.5" aria-hidden="true">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Psychological Tactics + Security Indicators */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Psychological Manipulation */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7">
          <div className="flex items-center gap-2.5 pb-4 border-b border-slate-200">
            <Brain className="w-5 h-5 text-teal-700 shrink-0" aria-hidden="true" />
            <h3 className="text-lg font-bold text-slate-900">
              Psychological Manipulation Tactics
            </h3>
          </div>

          {result.psychologicalTactics.length > 0 ? (
            <div className="divide-y divide-slate-200">
              {result.psychologicalTactics.map((item, idx) => (
                <div key={idx} className="py-4 first:pt-4 last:pb-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <h4 className="text-sm font-bold text-slate-900">{item.tactic}</h4>
                    <span
                      className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                        item.severity === 'High'
                          ? 'text-red-700'
                          : item.severity === 'Moderate'
                            ? 'text-orange-700'
                            : 'text-slate-600'
                      }`}
                    >
                      {item.severity} pressure
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    {item.explanation}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="pt-4 text-sm text-slate-600">
              No clear psychological manipulation pressure tactics were detected in this text.
            </p>
          )}
        </div>

        {/* Security Indicators */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7">
          <div className="flex items-center gap-2.5 pb-4 border-b border-slate-200">
            <ShieldAlert className="w-5 h-5 text-teal-700 shrink-0" aria-hidden="true" />
            <h3 className="text-lg font-bold text-slate-900">Security Red-Flag Checks</h3>
          </div>

          <div className="divide-y divide-slate-200">
            {result.securityIndicators.map((item, idx) => (
              <div key={idx} className="py-3.5 first:pt-4 last:pb-0 flex items-start gap-3">
                {item.detected ? (
                  <AlertTriangle
                    className="w-4 h-4 text-red-600 shrink-0 mt-1"
                    aria-hidden="true"
                  />
                ) : (
                  <CheckCircle2
                    className="w-4 h-4 text-slate-400 shrink-0 mt-1"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {item.indicator}
                    </span>
                    <span
                      className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                        item.detected ? 'text-red-700' : 'text-slate-500'
                      }`}
                    >
                      {item.detected ? 'Detected' : 'Not seen'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                    {item.evidence}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

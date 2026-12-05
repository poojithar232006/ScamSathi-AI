import { Flag, Hand, SearchCheck, Shield } from 'lucide-react';
import type { SafetyActionPlan } from '../types/scam';

interface ActionPlanProps {
  plan: SafetyActionPlan;
}

export function ActionPlan({ plan }: ActionPlanProps) {
  const steps = [
    {
      num: '01',
      title: 'STOP',
      subtitle: 'What to avoid right now',
      icon: Hand,
      accent: 'text-red-700',
      items: plan.stop,
    },
    {
      num: '02',
      title: 'PROTECT',
      subtitle: 'Secure money & accounts',
      icon: Shield,
      accent: 'text-teal-700',
      items: plan.protect,
    },
    {
      num: '03',
      title: 'VERIFY',
      subtitle: 'Check independently',
      icon: SearchCheck,
      accent: 'text-slate-800',
      items: plan.verify,
    },
    {
      num: '04',
      title: 'REPORT',
      subtitle: 'Official India cyber help',
      icon: Flag,
      accent: 'text-amber-700',
      items: plan.report,
    },
  ];

  return (
    <section
      aria-labelledby="action-plan-heading"
      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-7"
    >
      <div className="pb-5 border-b border-slate-200">
        <h2
          id="action-plan-heading"
          className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight"
        >
          60-Second Safety Action Plan
        </h2>
        <p className="mt-1.5 text-base text-slate-600 max-w-2xl">
          Follow these four calm steps in order. ScamSathi AI provides guidance only — you choose and submit any official report directly.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <div
              key={step.num}
              className="border border-slate-200 rounded-lg p-5 sm:p-6 bg-slate-50/50"
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
                <div>
                  <span className="text-xs font-mono font-semibold text-slate-500 tabular-nums">
                    {step.num}
                  </span>
                  <h3 className={`text-lg font-bold tracking-tight ${step.accent}`}>
                    {step.title}
                  </h3>
                  <p className="text-xs text-slate-600">{step.subtitle}</p>
                </div>
                <Icon className={`w-5 h-5 shrink-0 mt-1 ${step.accent}`} aria-hidden="true" />
              </div>

              <ul className="mt-4 space-y-2.5 text-sm text-slate-800 leading-relaxed">
                {step.items.map((line, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="font-mono text-xs text-slate-400 mt-1 shrink-0" aria-hidden="true">
                      →
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}

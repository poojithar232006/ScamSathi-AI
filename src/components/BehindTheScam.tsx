import { Eye, Quote } from 'lucide-react';
import type { BehindTheScamItem } from '../types/scam';

interface BehindTheScamProps {
  items: BehindTheScamItem[];
}

export function BehindTheScam({ items }: BehindTheScamProps) {
  return (
    <section
      aria-labelledby="behind-the-scam-heading"
      className="bg-[#0B192C] text-white rounded-xl p-6 sm:p-8"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-700/80">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-teal-300 mb-1.5">
            <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Scam Psychology Detector</span>
          </div>
          <h2
            id="behind-the-scam-heading"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-white"
          >
            Behind the Scam
          </h2>
          <p className="mt-1.5 text-base text-slate-300 max-w-2xl leading-relaxed">
            Line-by-line evidence copied directly from the message you submitted, explaining why it sounds convincing and how it tries to steer your next move.
          </p>
        </div>
      </div>

      {items.length > 0 ? (
        <div className="mt-6 space-y-5">
          {items.map((item, idx) => (
            <article
              key={idx}
              className="bg-[#12243D] border border-slate-700/90 rounded-lg p-5 sm:p-6 space-y-5"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-teal-300">
                  <span>Evidence {String(idx + 1).padStart(2, '0')}</span>
                  <span aria-hidden="true">·</span>
                  <span>Technique: {item.manipulationTechnique}</span>
                </div>

                <blockquote className="flex items-start gap-3 bg-[#091424] border border-slate-700 rounded-lg p-4 text-base text-slate-100 leading-relaxed">
                  <Quote className="w-5 h-5 text-teal-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>&ldquo;{item.exactQuote}&rdquo;</span>
                </blockquote>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 pt-1">
                {item.whySuspicious && (
                  <div>
                    <h3 className="text-xs font-semibold text-red-300 tracking-wide">
                      Why it is suspicious
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-100 leading-relaxed">
                      {item.whySuspicious}
                    </p>
                  </div>
                )}

                <div>
                  <h3 className="text-xs font-semibold text-slate-300 tracking-wide">
                    Why a normal person believes it
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-100 leading-relaxed">
                    {item.whyBelievable}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-slate-300 tracking-wide">
                    What the scammer wants you to do
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-100 leading-relaxed">
                    {item.scammerGoal}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-amber-300 tracking-wide">
                    What happens if you follow it
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-100 leading-relaxed">
                    {item.potentialConsequence}
                  </p>
                </div>

                {item.recommendedAction && (
                  <div className="md:col-span-2">
                    <h3 className="text-xs font-semibold text-teal-300 tracking-wide">
                      Recommended safety action
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-100 leading-relaxed">
                      {item.recommendedAction}
                    </p>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-6 bg-[#12243D] border border-slate-700/90 rounded-lg p-6 text-slate-200 text-base leading-relaxed">
          No specific manipulative sentences were extracted from the submitted text. If you still feel unsure about the sender, use the verification steps below before sharing any personal details or money.
        </div>
      )}
    </section>
  );
}

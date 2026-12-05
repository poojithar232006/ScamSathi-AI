import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  GraduationCap,
  Loader2,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { SimulationDifficulty, SimulationScenario } from '../types/scam';

const TOPIC_OPTIONS = [
  'Auto-rotate all 7 scam types',
  'Fake digital arrest call',
  'Fake bank KYC update',
  'Fake job offer',
  'Fake investment opportunity',
  'AI voice impersonation of a family member',
  'Fake courier delivery message',
  'UPI payment fraud',
] as const;

interface CompletedRecord {
  topic: string;
  difficulty: SimulationDifficulty;
  manipulationTechnique: string;
  safetyTip: string;
  choseSafe: boolean;
}

export function ScamSimulationTraining() {
  const [difficulty, setDifficulty] = useState<SimulationDifficulty>('beginner');
  const [selectedTopic, setSelectedTopic] = useState<string>(TOPIC_OPTIONS[0]);
  const [scenario, setScenario] = useState<SimulationScenario | null>(null);
  const [selectedOptionIndex, setSelectedOptionIndex] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [history, setHistory] = useState<CompletedRecord[]>([]);
  const [showSummary, setShowSummary] = useState(false);

  const score = history.filter((item) => item.choseSafe).length;
  const completedCount = history.length;

  const fetchSimulation = async (resetSession = false) => {
    if (resetSession) {
      setHistory([]);
      setShowSummary(false);
    }

    setIsLoading(true);
    setError(null);
    setSelectedOptionIndex(null);

    try {
      const response = await fetch('/api/simulation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          difficulty,
          topic: selectedTopic === TOPIC_OPTIONS[0] ? undefined : selectedTopic,
          excludeTopics: history.slice(-5).map((h) => h.topic),
        }),
      });

      const payload = (await response.json()) as SimulationScenario & { error?: string };
      if (!response.ok) {
        throw new Error(payload?.error || 'Could not generate a training simulation right now.');
      }

      setScenario(payload);
      setShowSummary(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load AI scam simulation. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleChooseOption = (index: number) => {
    if (!scenario || selectedOptionIndex !== null) return;
    setSelectedOptionIndex(index);
    const chosen = scenario.options[index];
    setHistory((prev) => [
      ...prev,
      {
        topic: scenario.topic,
        difficulty: scenario.difficulty,
        manipulationTechnique: scenario.manipulationTechnique,
        safetyTip: scenario.safetyTip,
        choseSafe: Boolean(chosen?.isSafe),
      },
    ]);
  };

  const chosenOption =
    scenario && selectedOptionIndex !== null
      ? scenario.options[selectedOptionIndex]
      : null;

  return (
    <section
      id="scam-training"
      aria-labelledby="scam-training-heading"
      className="max-w-6xl mx-auto px-4 sm:px-6 mt-12 space-y-6"
    >
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        {/* Header + Session Score */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-teal-700 mb-1.5">
              <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Interactive AI Scam Simulation Training</span>
            </div>
            <h2
              id="scam-training-heading"
              className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight"
            >
              Test Your Scam Awareness
            </h2>
            <p className="mt-1.5 text-base text-slate-600 max-w-2xl">
              Practice spotting realistic fictional scam calls, fake KYC alerts, UPI tricks, and AI voice impersonation safely with instant feedback.
            </p>
          </div>

          <div className="flex items-center gap-4 bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 shrink-0">
            <div>
              <div className="text-xs text-slate-500">Session Score</div>
              <div className="text-lg font-bold font-mono tabular-nums text-slate-900">
                {score} / {completedCount}
              </div>
            </div>
            <div className="h-8 w-px bg-slate-200" aria-hidden="true" />
            <div>
              <div className="text-xs text-slate-500">Scenarios Completed</div>
              <div className="text-lg font-bold font-mono tabular-nums text-teal-700">
                {completedCount}
              </div>
            </div>
          </div>
        </div>

        {/* Difficulty & Topic Controls */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 flex-1">
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                Difficulty Level
              </span>
              <div className="inline-flex p-1 bg-white border border-slate-200 rounded-lg">
                <button
                  type="button"
                  onClick={() => setDifficulty('beginner')}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors min-h-[38px] ${
                    difficulty === 'beginner'
                      ? 'bg-[#0B192C] text-white'
                      : 'text-slate-700 hover:text-slate-950'
                  }`}
                >
                  Beginner
                </button>
                <button
                  type="button"
                  onClick={() => setDifficulty('advanced')}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors min-h-[38px] ${
                    difficulty === 'advanced'
                      ? 'bg-[#0B192C] text-white'
                      : 'text-slate-700 hover:text-slate-950'
                  }`}
                >
                  Advanced
                </button>
              </div>
            </div>

            <div className="flex-1 max-w-sm">
              <label
                htmlFor="simulation-topic-select"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Scenario Topic
              </label>
              <select
                id="simulation-topic-select"
                value={selectedTopic}
                onChange={(e) => setSelectedTopic(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 min-h-[44px]"
              >
                {TOPIC_OPTIONS.map((topic) => (
                  <option key={topic} value={topic}>
                    {topic}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {completedCount > 0 && !showSummary && (
              <button
                type="button"
                onClick={() => setShowSummary(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-900 bg-white border border-slate-300 hover:border-teal-600 rounded-lg transition-colors min-h-[44px]"
              >
                <Award className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                <span>View Learning Summary</span>
              </button>
            )}

            <button
              type="button"
              disabled={isLoading}
              onClick={() => void fetchSimulation(false)}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-lg transition-colors whitespace-nowrap min-h-[44px] disabled:opacity-60"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                  <span>Generating Scenario...</span>
                </>
              ) : (
                <>
                  <span>{scenario ? 'Generate Next Scenario' : 'Start AI Simulation'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 p-4 rounded-lg bg-red-50 border border-red-200 text-red-900"
          >
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-sm leading-relaxed">
              <p className="font-semibold">Simulation issue</p>
              <p className="mt-0.5 text-red-800">{error}</p>
            </div>
          </div>
        )}

        {/* Active Scenario View */}
        {!showSummary && scenario && !isLoading && (
          <div className="space-y-6">
            <div className="bg-[#0B192C] text-white rounded-xl p-5 sm:p-6 space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-teal-300">
                <span>Fictional Training Scenario</span>
                <span aria-hidden="true">·</span>
                <span>{scenario.topic}</span>
                <span aria-hidden="true">·</span>
                <span className="capitalize">{scenario.difficulty}</span>
                <span aria-hidden="true">·</span>
                <span>{scenario.channel}</span>
              </div>

              <div className="text-xs font-mono text-slate-300">
                Sender: {scenario.senderDisplay}
              </div>

              <p className="text-base sm:text-lg text-slate-100 leading-relaxed bg-[#12243D] border border-slate-700 rounded-lg p-4">
                &ldquo;{scenario.messageText}&rdquo;
              </p>
            </div>

            <div className="space-y-3">
              <h3 className="text-base font-bold text-slate-900">
                What would you do next?
              </h3>

              <div className="space-y-3">
                {scenario.options.map((opt, idx) => {
                  const isChosen = selectedOptionIndex === idx;
                  const isRevealed = selectedOptionIndex !== null;

                  let buttonClass =
                    'bg-white border-slate-300 text-slate-900 hover:border-teal-600';
                  if (isRevealed) {
                    if (opt.isSafe) {
                      buttonClass =
                        'bg-emerald-50 border-emerald-600 text-emerald-950 font-semibold';
                    } else if (isChosen) {
                      buttonClass = 'bg-red-50 border-red-400 text-red-950';
                    } else {
                      buttonClass = 'bg-slate-50 border-slate-200 text-slate-500';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isRevealed}
                      onClick={() => handleChooseOption(idx)}
                      className={`w-full text-left px-4 py-3.5 rounded-lg border text-sm sm:text-base transition-colors flex items-start gap-3 min-h-[52px] ${buttonClass}`}
                    >
                      <span className="font-mono text-xs font-semibold mt-1 shrink-0">
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      <span className="flex-1 leading-relaxed">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Instant Feedback Panel */}
            {chosenOption && (
              <div
                role="status"
                className={`border rounded-xl p-5 sm:p-6 space-y-4 ${
                  chosenOption.isSafe
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : 'bg-orange-50 border-orange-200 text-orange-950'
                }`}
              >
                <div className="flex items-center gap-2.5 font-bold text-lg">
                  {chosenOption.isSafe ? (
                    <>
                      <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0" aria-hidden="true" />
                      <span>Safe Response! You spotted the trap.</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-6 h-6 text-red-600 shrink-0" aria-hidden="true" />
                      <span>Risky Choice — Scammers use this exact reaction.</span>
                    </>
                  )}
                </div>

                <p className="text-sm sm:text-base text-slate-900 leading-relaxed">
                  {chosenOption.feedback}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-900/10 text-sm">
                  <div>
                    <div className="text-xs font-bold text-slate-700">
                      Manipulation Technique Used
                    </div>
                    <p className="mt-1 font-medium text-slate-900">
                      {scenario.manipulationTechnique}
                    </p>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-700">
                      Practical Safety Tip
                    </div>
                    <p className="mt-1 text-slate-900">{scenario.safetyTip}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => void fetchSimulation(false)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-lg transition-colors min-h-[44px]"
                  >
                    <span>Next Scenario</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSummary(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-900 bg-white border border-slate-300 hover:border-teal-600 rounded-lg transition-colors min-h-[44px]"
                  >
                    <span>Finish &amp; View Learning Summary</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Initial Empty State Prompt */}
        {!showSummary && !scenario && !isLoading && (
          <div className="border border-dashed border-slate-300 rounded-xl p-8 text-center space-y-3 bg-slate-50/50">
            <ShieldCheck className="w-8 h-8 text-teal-700 mx-auto" aria-hidden="true" />
            <h3 className="text-lg font-bold text-slate-900">
              Ready to practice spotting real-world scam tricks?
            </h3>
            <p className="text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
              Choose Beginner or Advanced difficulty above, then click &ldquo;Start AI Simulation&rdquo; to receive a freshly generated fictional scam scenario with instant feedback.
            </p>
          </div>
        )}

        {/* Final Learning Summary */}
        {showSummary && (
          <div className="border border-slate-200 rounded-xl p-6 bg-slate-50 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <div className="text-xs font-semibold text-teal-700">
                  Final Learning Summary
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mt-1 font-mono tabular-nums">
                  Final Score: {score} / {completedCount}
                </h3>
                <p className="mt-1 text-sm text-slate-700">
                  {completedCount > 0 && score === completedCount
                    ? 'Excellent awareness! You identified the safest response in every scenario.'
                    : 'Great practice! Review the manipulation techniques and safety tips below to sharpen your instincts.'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => void fetchSimulation(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
              >
                <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Start Fresh Training Session</span>
              </button>
            </div>

            {history.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-sm font-bold text-slate-900">
                  Scenarios Practiced in This Session
                </h4>
                <div className="divide-y divide-slate-200 bg-white border border-slate-200 rounded-lg">
                  {history.map((item, idx) => (
                    <div key={idx} className="p-4 flex items-start gap-3">
                      {item.choseSafe ? (
                        <CheckCircle2
                          className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      ) : (
                        <XCircle
                          className="w-5 h-5 text-red-600 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                          <span className="font-bold text-slate-900">{item.topic}</span>
                          <span aria-hidden="true">·</span>
                          <span className="capitalize">{item.difficulty}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.manipulationTechnique}</span>
                        </div>
                        <p className="text-sm text-slate-700">{item.safetyTip}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

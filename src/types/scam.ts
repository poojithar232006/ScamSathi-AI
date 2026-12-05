export type MessageChannel =
  | 'sms'
  | 'whatsapp'
  | 'email'
  | 'call_transcript'
  | 'screenshot';

export type RiskLevel =
  | 'HIGH RISK'
  | 'MEDIUM RISK'
  | 'LOW RISK'
  | 'INSUFFICIENT INFORMATION';

export interface PsychologicalTactic {
  tactic: string;
  severity: 'High' | 'Moderate' | 'Low';
  explanation: string;
}

export interface SecurityIndicator {
  indicator: string;
  detected: boolean;
  evidence: string;
}

export interface BehindTheScamItem {
  exactQuote: string;
  manipulationTechnique: string;
  whySuspicious: string;
  whyBelievable: string;
  scammerGoal: string;
  potentialConsequence: string;
  recommendedAction: string;
}

export interface SafeReplySuggestion {
  recommended: boolean;
  message: string;
  note: string;
}

export interface SafetyActionPlan {
  stop: string[];
  protect: string[];
  verify: string[];
  report: string[];
  safeReply: SafeReplySuggestion;
}

export interface EvidenceVsUncertainty {
  suspiciousSignals: string[];
  confirmedFacts: string[];
  uncertaintyAndLimits: string[];
}

export interface SafeReplyGeneratorData {
  shouldReply: boolean;
  recommendationHeading: string;
  recommendationReason: string;
  isOptional: boolean;
  suggestedReply: string;
  safetyNote: string;
}

export interface ScamAnalysisResult {
  riskLevel: RiskLevel;
  indicativeScore: number;
  scamCategory: string;
  executiveSummary: string;
  simpleExplanation: string;
  evidenceVsUncertainty: EvidenceVsUncertainty;
  psychologicalTactics: PsychologicalTactic[];
  securityIndicators: SecurityIndicator[];
  behindTheScam: BehindTheScamItem[];
  actionPlan: SafetyActionPlan;
  safeReplyGenerator: SafeReplyGeneratorData;
}

export interface SampleScenario {
  id: string;
  title: string;
  shortLabel: string;
  channel: MessageChannel;
  description: string;
  content: string;
}

export type LiveCallRiskLevel =
  | 'LOW'
  | 'MEDIUM'
  | 'HIGH'
  | 'INSUFFICIENT INFORMATION';

export interface LiveCallAlert {
  id: string;
  severity: 'HIGH' | 'MEDIUM';
  title: string;
  reason: string;
  triggerPhrase: string;
  action: string;
  timestamp: string;
}

export interface LiveCallAnalysisResult {
  riskLevel: LiveCallRiskLevel;
  suspiciousPhrases: string[];
  manipulationTactics: string[];
  recommendations: string[];
  newAlerts: Array<{
    severity: 'HIGH' | 'MEDIUM';
    title: string;
    reason: string;
    triggerPhrase: string;
    action: string;
  }>;
}

export interface LinkInspectionIndicator {
  label: string;
  severity: 'High' | 'Moderate' | 'Info';
  detail: string;
}

export interface LinkInspectionResult {
  destination: string;
  sourceType: 'url' | 'qr_code';
  scheme: string;
  hostname: string;
  riskLevel: RiskLevel;
  confirmedMalicious: boolean;
  threatIntelStatus: string;
  redirectChain: string[];
  suspiciousIndicators: LinkInspectionIndicator[];
  explanation: string;
  recommendedSteps: string[];
}

export type SimulationDifficulty = 'beginner' | 'advanced';

export interface SimulationOption {
  label: string;
  isSafe: boolean;
  feedback: string;
}

export interface SimulationScenario {
  id: string;
  topic: string;
  difficulty: SimulationDifficulty;
  channel: string;
  senderDisplay: string;
  messageText: string;
  manipulationTechnique: string;
  safetyTip: string;
  options: SimulationOption[];
}

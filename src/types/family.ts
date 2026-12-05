export type RelationshipType =
  | 'Father'
  | 'Mother'
  | 'Grandparent'
  | 'Brother'
  | 'Sister'
  | 'Child'
  | 'Other';

export type FamilyIconKey =
  | 'user'
  | 'parents'
  | 'elderly'
  | 'student'
  | 'smartphone'
  | 'shield';

export type SafetyPersonaKey =
  | 'parents'
  | 'grandparents'
  | 'students'
  | 'first_time_users';

export interface FamilyMember {
  id: string;
  name: string;
  relationship: RelationshipType;
  icon: FamilyIconKey;
  language: string;
  persona: SafetyPersonaKey;
}

export interface PersonaGuidance {
  key: SafetyPersonaKey;
  title: string;
  subtitle: string;
  topThreats: Array<{
    threat: string;
    whatToWatchFor: string;
    safeHabit: string;
  }>;
  familyTip: string;
}

export interface AwarenessTopic {
  id: string;
  title: string;
  shortTitle: string;
  whatItLooksLike: string;
  howScammersManipulate: string;
  realisticExample: string;
  warningSigns: string[];
  staySafeSteps: string[];
}

export interface QuizQuestion {
  id: string;
  audience: string;
  scenario: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  improvementTip: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  helperText: string;
}

export interface SharedAlertContext {
  riskLevel: string;
  scamCategory?: string;
  reason: string;
  recommendedAction: string;
  sourceLabel: string;
}

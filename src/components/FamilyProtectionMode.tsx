import { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Edit3,
  ExternalLink,
  GraduationCap,
  HeartHandshake,
  HelpCircle,
  ListChecks,
  Lock,
  PhoneCall,
  Plus,
  Shield,
  ShieldAlert,
  Smartphone,
  Square,
  Trash2,
  User,
  Users,
  XCircle,
} from 'lucide-react';
import type {
  FamilyIconKey,
  FamilyMember,
  RelationshipType,
  SafetyPersonaKey,
  SharedAlertContext,
} from '../types/family';
import {
  AWARENESS_TOPICS,
  FAMILY_CHECKLIST_ITEMS,
  LANGUAGE_OPTIONS,
  PERSONA_GUIDANCE,
  RELATIONSHIP_OPTIONS,
  SAFETY_QUIZ_QUESTIONS,
  defaultPersonaForRelationship,
} from '../data/familyData';
import { useFamilyProfiles } from '../hooks/useFamilyProfiles';
import { FamilyAlertShare } from './FamilyAlertShare';

interface FamilyProtectionModeProps {
  latestAlertContext: SharedAlertContext | null;
}

type FamilyTabId = 'dashboard' | 'share' | 'awareness' | 'quiz' | 'checklist';

const CHECKLIST_STORAGE_KEY = 'scamsathi_family_checklist_v1';

const ICON_OPTIONS: Array<{
  key: FamilyIconKey;
  label: string;
  icon: typeof User;
}> = [
  { key: 'user', label: 'Person', icon: User },
  { key: 'parents', label: 'Parents', icon: HeartHandshake },
  { key: 'elderly', label: 'Senior', icon: Shield },
  { key: 'student', label: 'Student', icon: GraduationCap },
  { key: 'smartphone', label: 'Phone User', icon: Smartphone },
];

const PERSONA_TABS: Array<{ key: SafetyPersonaKey; label: string }> = [
  { key: 'parents', label: 'Parents' },
  { key: 'grandparents', label: 'Grandparents' },
  { key: 'students', label: 'Students' },
  { key: 'first_time_users', label: 'First-Time Users' },
];

function renderMemberIcon(key: FamilyIconKey) {
  const found = ICON_OPTIONS.find((item) => item.key === key);
  const Icon = found ? found.icon : User;
  return <Icon className="w-5 h-5 text-teal-700 shrink-0" aria-hidden="true" />;
}

export function FamilyProtectionMode({
  latestAlertContext,
}: FamilyProtectionModeProps) {
  const [activeTab, setActiveTab] = useState<FamilyTabId>('dashboard');

  // Family Profiles State synced via shared hook
  const {
    members,
    storageMode: profileStorageMode,
    updateMembers,
  } = useFamilyProfiles();
  const [checklistStorageMode, setChecklistStorageMode] = useState<'local' | 'session'>('local');
  const storageMode =
    profileStorageMode === 'session' || checklistStorageMode === 'session'
      ? 'session'
      : 'local';

  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [activePersona, setActivePersona] = useState<SafetyPersonaKey>('parents');

  // Add / Edit Profile Form State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formRelationship, setFormRelationship] = useState<RelationshipType>('Mother');
  const [formIcon, setFormIcon] = useState<FamilyIconKey>('parents');
  const [formLanguage, setFormLanguage] = useState('English');
  const [formPersona, setFormPersona] = useState<SafetyPersonaKey>('parents');
  const [formError, setFormError] = useState<string | null>(null);

  // Awareness Center State
  const [selectedTopicId, setSelectedTopicId] = useState<string>(AWARENESS_TOPICS[0].id);

  // Safety Quiz State
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizFinished, setQuizFinished] = useState(false);

  // Safety Checklist State
  const [checkedIds, setCheckedIds] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as string[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Fallback to session state
    }
    return [];
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedIds));
      setChecklistStorageMode('local');
    } catch {
      setChecklistStorageMode('session');
    }
  }, [checkedIds]);

  const selectedMember =
    members.find((m) => m.id === selectedMemberId) ?? null;

  const openAddForm = () => {
    setEditingMemberId(null);
    setFormName('');
    setFormRelationship('Mother');
    setFormIcon('parents');
    setFormLanguage('English');
    setFormPersona('parents');
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditForm = (member: FamilyMember) => {
    setEditingMemberId(member.id);
    setFormName(member.name);
    setFormRelationship(member.relationship);
    setFormIcon(member.icon);
    setFormLanguage(member.language);
    setFormPersona(member.persona);
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = formName.trim();
    if (!cleanedName) {
      setFormError('Please enter a name or nickname for this family member.');
      return;
    }
    if (cleanedName.length > 40) {
      setFormError('Please keep the name or nickname under 40 characters.');
      return;
    }

    if (editingMemberId) {
      updateMembers((prev) =>
        prev.map((m) =>
          m.id === editingMemberId
            ? {
                ...m,
                name: cleanedName,
                relationship: formRelationship,
                icon: formIcon,
                language: formLanguage,
                persona: formPersona,
              }
            : m
        )
      );
      setSelectedMemberId(editingMemberId);
      setActivePersona(formPersona);
    } else {
      const newMember: FamilyMember = {
        id: `member-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanedName,
        relationship: formRelationship,
        icon: formIcon,
        language: formLanguage,
        persona: formPersona,
      };
      updateMembers((prev) => [...prev, newMember]);
      setSelectedMemberId(newMember.id);
      setActivePersona(newMember.persona);
    }

    setIsFormOpen(false);
    setEditingMemberId(null);
    setFormError(null);
  };

  const handleRemoveMember = (id: string) => {
    updateMembers((prev) => prev.filter((m) => m.id !== id));
    if (selectedMemberId === id) {
      setSelectedMemberId(null);
    }
    if (editingMemberId === id) {
      setIsFormOpen(false);
      setEditingMemberId(null);
    }
  };

  const handleSelectGuidance = (member: FamilyMember) => {
    setSelectedMemberId(member.id);
    setActivePersona(member.persona);
  };

  // Quiz handlers
  const currentQuestion = SAFETY_QUIZ_QUESTIONS[quizIndex];
  const hasAnsweredCurrent = selectedOption !== null;

  const handleSelectQuizOption = (optionIndex: number) => {
    if (hasAnsweredCurrent) return;
    setSelectedOption(optionIndex);
    setQuizAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optionIndex,
    }));
  };

  const handleNextQuizQuestion = () => {
    if (quizIndex < SAFETY_QUIZ_QUESTIONS.length - 1) {
      setQuizIndex((prev) => prev + 1);
      setSelectedOption(null);
    } else {
      setQuizFinished(true);
    }
  };

  const handleRetakeQuiz = () => {
    setQuizIndex(0);
    setSelectedOption(null);
    setQuizAnswers({});
    setQuizFinished(false);
  };

  const quizScore = SAFETY_QUIZ_QUESTIONS.reduce((acc, q) => {
    return acc + (quizAnswers[q.id] === q.correctIndex ? 1 : 0);
  }, 0);

  const missedQuestions = SAFETY_QUIZ_QUESTIONS.filter(
    (q) => quizAnswers[q.id] !== undefined && quizAnswers[q.id] !== q.correctIndex
  );

  // Checklist handlers
  const toggleChecklistItem = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const checklistPercent = Math.round(
    (checkedIds.length / FAMILY_CHECKLIST_ITEMS.length) * 100
  );

  const guidance = PERSONA_GUIDANCE[activePersona];
  const activeTopic =
    AWARENESS_TOPICS.find((t) => t.id === selectedTopicId) ?? AWARENESS_TOPICS[0];

  const moduleTabs: Array<{ id: FamilyTabId; label: string; icon: typeof Users }> = [
    { id: 'dashboard', label: 'Family Dashboard', icon: Users },
    { id: 'share', label: 'Share With Family', icon: ShieldAlert },
    { id: 'awareness', label: 'Awareness Center', icon: BookOpen },
    { id: 'quiz', label: 'Safety Quiz', icon: HelpCircle },
    { id: 'checklist', label: 'Safety Checklist', icon: ListChecks },
  ];

  return (
    <section
      id="family-protection"
      aria-labelledby="family-protection-heading"
      className="max-w-6xl mx-auto px-4 sm:px-6 mt-12 space-y-6"
    >
      {/* Module Header */}
      <div className="bg-[#0B192C] text-white rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-teal-300 mb-1.5">
              <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Family Protection Mode</span>
            </div>
            <h2
              id="family-protection-heading"
              className="text-2xl sm:text-3xl font-bold tracking-tight text-white"
            >
              One Family. One Shield. Safer Together.
            </h2>
            <p className="mt-2 text-base text-slate-300 max-w-2xl leading-relaxed">
              Create tailored safety checklists for parents, grandparents, students, and first-time smartphone users, share scam warnings in one tap, and practice spotting scams together.
            </p>
          </div>
        </div>

        {/* Sub-navigation Tabs */}
        <div
          role="tablist"
          aria-label="Family Protection sections"
          className="flex flex-wrap gap-2 pt-2 border-t border-slate-700/80"
        >
          {moduleTabs.map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px] ${
                  isSelected
                    ? 'bg-teal-600 text-white'
                    : 'bg-[#12243D] text-slate-200 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: FAMILY DASHBOARD + PERSONALIZED SAFETY ASSISTANT + EMERGENCY + PRIVACY */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          {/* Family Members Card Grid */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  Family Profiles
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Add family members using only a nickname, relationship, and language. No phone numbers, bank details, or Aadhaar are ever requested.
                </p>
              </div>
              <button
                type="button"
                onClick={openAddForm}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
              >
                <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Add Family Member</span>
              </button>
            </div>

            {/* Inline Add / Edit Profile Form */}
            {isFormOpen && (
              <form
                onSubmit={handleSaveProfile}
                className="border border-teal-200 bg-teal-50/40 rounded-lg p-5 space-y-5"
              >
                <div className="flex items-center justify-between gap-4">
                  <h4 className="text-base font-bold text-slate-900">
                    {editingMemberId ? 'Edit Family Member' : 'Add Family Member'}
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      setIsFormOpen(false);
                      setEditingMemberId(null);
                      setFormError(null);
                    }}
                    className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-2 py-1"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label
                      htmlFor="family-member-name"
                      className="block text-xs font-semibold text-slate-800 mb-1.5"
                    >
                      Name or Nickname
                    </label>
                    <input
                      id="family-member-name"
                      type="text"
                      maxLength={40}
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="e.g., Amma, Dad, Aarav"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="family-member-relationship"
                      className="block text-xs font-semibold text-slate-800 mb-1.5"
                    >
                      Relationship
                    </label>
                    <select
                      id="family-member-relationship"
                      value={formRelationship}
                      onChange={(e) => {
                        const rel = e.target.value as RelationshipType;
                        setFormRelationship(rel);
                        setFormPersona(defaultPersonaForRelationship(rel));
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 min-h-[44px]"
                    >
                      {RELATIONSHIP_OPTIONS.map((rel) => (
                        <option key={rel} value={rel}>
                          {rel}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="family-member-language"
                      className="block text-xs font-semibold text-slate-800 mb-1.5"
                    >
                      Preferred Language
                    </label>
                    <select
                      id="family-member-language"
                      value={formLanguage}
                      onChange={(e) => setFormLanguage(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 min-h-[44px]"
                    >
                      {LANGUAGE_OPTIONS.map((lang) => (
                        <option key={lang} value={lang}>
                          {lang}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="family-member-persona"
                      className="block text-xs font-semibold text-slate-800 mb-1.5"
                    >
                      Safety Guidance Focus
                    </label>
                    <select
                      id="family-member-persona"
                      value={formPersona}
                      onChange={(e) => setFormPersona(e.target.value as SafetyPersonaKey)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 min-h-[44px]"
                    >
                      <option value="parents">Parents (Banking &amp; KYC)</option>
                      <option value="grandparents">Grandparents (Calls &amp; Apps)</option>
                      <option value="students">Students (Jobs &amp; Scholarships)</option>
                      <option value="first_time_users">First-Time Smartphone User</option>
                    </select>
                  </div>
                </div>

                {/* Optional Profile Icon Selector */}
                <div>
                  <span className="block text-xs font-semibold text-slate-800 mb-2">
                    Optional Profile Icon
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {ICON_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const isSelected = formIcon === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setFormIcon(opt.key)}
                          className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border transition-colors min-h-[40px] ${
                            isSelected
                              ? 'bg-white border-teal-600 text-teal-900 shadow-sm'
                              : 'bg-white/70 border-slate-300 text-slate-700 hover:border-slate-400'
                          }`}
                        >
                          <Icon className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {formError && (
                  <p role="alert" className="text-sm font-medium text-red-700">
                    {formError}
                  </p>
                )}

                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-lg transition-colors min-h-[44px]"
                  >
                    {editingMemberId ? 'Save Changes' : 'Save Family Member'}
                  </button>
                </div>
              </form>
            )}

            {/* Members Grid or Clean Empty State */}
            {members.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {members.map((member) => {
                  const isSelected = selectedMemberId === member.id;
                  return (
                    <article
                      key={member.id}
                      className={`border rounded-lg p-5 flex flex-col justify-between gap-4 transition-colors ${
                        isSelected
                          ? 'bg-teal-50/60 border-teal-500'
                          : 'bg-slate-50/70 border-slate-200'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                          {renderMemberIcon(member.icon)}
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-base font-bold text-slate-900 truncate">
                            {member.name}
                          </h4>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
                            <span>{member.relationship}</span>
                            <span aria-hidden="true">·</span>
                            <span>{member.language}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
                        <button
                          type="button"
                          onClick={() => handleSelectGuidance(member)}
                          className="flex-1 inline-flex items-center justify-center px-3 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-md transition-colors whitespace-nowrap min-h-[38px]"
                        >
                          View Safety Guidance
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditForm(member)}
                          aria-label={`Edit ${member.name}`}
                          className="inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:border-slate-400 rounded-md transition-colors min-h-[38px]"
                        >
                          <Edit3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(member.id)}
                          aria-label={`Remove ${member.name}`}
                          className="inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-md transition-colors min-h-[38px]"
                        >
                          <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="border border-dashed border-slate-300 rounded-lg p-6 text-center space-y-2 bg-slate-50/50">
                <p className="text-base font-semibold text-slate-900">
                  No family profiles added yet
                </p>
                <p className="text-sm text-slate-600 max-w-lg mx-auto">
                  Tap &ldquo;Add Family Member&rdquo; above to create a profile for a parent, grandparent, student, or first-time smartphone user and get personalized scam protection tips.
                </p>
              </div>
            )}
          </div>

          {/* Personalized Family Safety Assistant */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200">
              <div>
                <div className="text-xs font-medium text-teal-700 mb-1">
                  {selectedMember
                    ? `Personalized for ${selectedMember.name} · ${selectedMember.relationship} · Preferred language: ${selectedMember.language}`
                    : 'Personalized Family Safety Assistant'}
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
                  {guidance.title}
                </h3>
                <p className="mt-1 text-sm sm:text-base text-slate-600">
                  {guidance.subtitle}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-lg shrink-0">
                {PERSONA_TABS.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => {
                      setActivePersona(p.key);
                      if (selectedMember && selectedMember.persona !== p.key) {
                        setSelectedMemberId(null);
                      }
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                      activePersona === p.key
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {guidance.topThreats.map((item) => (
                <div
                  key={item.threat}
                  className="border border-slate-200 rounded-lg p-5 bg-slate-50/50 space-y-2.5"
                >
                  <h4 className="text-base font-bold text-slate-900">{item.threat}</h4>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    <strong className="font-semibold text-slate-900">What to watch for: </strong>
                    {item.whatToWatchFor}
                  </p>
                  <p className="text-sm text-teal-900 leading-relaxed">
                    <strong className="font-semibold">Safe habit: </strong>
                    {item.safeHabit}
                  </p>
                </div>
              ))}
            </div>

            <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 text-sm text-slate-800 leading-relaxed">
              <strong className="font-bold text-slate-900">Family Conversation Tip: </strong>
              {guidance.familyTip}
            </div>
          </div>

          {/* Family Emergency Safety Feature */}
          <div className="bg-red-50/70 border border-red-200 rounded-xl p-6 sm:p-8 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-red-200">
              <div className="max-w-2xl">
                <div className="flex items-center gap-2 text-xs font-semibold text-red-800 mb-1">
                  <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Family Emergency Safety</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-950">
                  If money has already been transferred in a suspected cyber fraud, contact 1930 immediately and report it through the official cybercrime portal.
                </h3>
                <p className="mt-2 text-sm text-slate-700">
                  ScamSathi AI does not automatically contact authorities or block bank transactions — you or your family member must contact your bank and official authorities directly.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                <a
                  href="tel:1930"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-base font-bold text-white bg-red-700 hover:bg-red-600 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[48px] font-mono tabular-nums"
                >
                  <PhoneCall className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Call 1930</span>
                </a>
                <a
                  href="https://cybercrime.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-slate-900 bg-white border border-slate-300 hover:border-red-600 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[48px]"
                >
                  <span>cybercrime.gov.in</span>
                  <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-slate-800 leading-relaxed">
              <div>
                <h4 className="font-bold text-slate-950">1. Call Your Bank Directly</h4>
                <p className="mt-1">
                  Use only the official customer care number printed on the back of your debit/credit card or inside your official bank app to freeze cards, UPI, or NetBanking.
                </p>
              </div>
              <div>
                <h4 className="font-bold text-slate-950">2. Preserve All Evidence</h4>
                <p className="mt-1">
                  Save transaction UTR numbers, bank SMS alerts, screenshots of WhatsApp/SMS chats, caller phone numbers, and UPI IDs before deleting anything.
                </p>
              </div>
              <div>
                <h4 className="font-bold text-slate-950">3. File Official Report</h4>
                <p className="mt-1">
                  Call <strong>1930</strong> or submit details on <strong>https://cybercrime.gov.in/</strong> immediately with your transaction details.
                </p>
              </div>
            </div>
          </div>

          {/* Family Privacy & Consent */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            <div className="flex items-start gap-3.5">
              <Lock className="w-5 h-5 text-teal-700 shrink-0 mt-1" aria-hidden="true" />
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-slate-900">
                  Family Privacy &amp; Consent Guarantee
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed">
                  Adding a family profile creates a local guidance card only on this device—it does <strong>not</strong> automatically connect to, track, or monitor that person&apos;s phone.
                </p>
                <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-slate-600 pt-1">
                  <span>No secret call or message monitoring</span>
                  <span aria-hidden="true">·</span>
                  <span>No location tracking</span>
                  <span aria-hidden="true">·</span>
                  <span>No access to family devices without permission</span>
                  <span aria-hidden="true">·</span>
                  <span>No automatic sharing of messages or recordings</span>
                </div>
                <p className="text-xs text-slate-500 pt-1">
                  {storageMode === 'local'
                    ? 'Profile names and checklist progress are stored only in this browser on your device and never uploaded to any server.'
                    : 'Browser storage is unavailable, so profiles and checklist progress are kept only for your current session.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SHARE WITH FAMILY */}
      {activeTab === 'share' && (
        <FamilyAlertShare alertContext={latestAlertContext} headingLevel="h3" />
      )}

      {/* TAB 3: FAMILY CYBER AWARENESS CENTER */}
      {activeTab === 'awareness' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="pb-5 border-b border-slate-200">
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
              Family Cyber Awareness Center
            </h3>
            <p className="mt-1 text-sm sm:text-base text-slate-600">
              Choose any common scam type below to learn how it looks, how scammers manipulate victims, and how your family can stay safe.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Topic Selector List */}
            <div className="lg:col-span-4 space-y-2">
              {AWARENESS_TOPICS.map((topic) => {
                const isSelected = topic.id === activeTopic.id;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => setSelectedTopicId(topic.id)}
                    className={`w-full text-left px-4 py-3 rounded-lg border text-sm font-semibold transition-colors min-h-[44px] ${
                      isSelected
                        ? 'bg-[#0B192C] text-white border-[#0B192C]'
                        : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-teal-600'
                    }`}
                  >
                    {topic.title}
                  </button>
                );
              })}
            </div>

            {/* Topic Details */}
            <article className="lg:col-span-8 border border-slate-200 rounded-xl p-6 bg-slate-50/40 space-y-5">
              <h4 className="text-xl sm:text-2xl font-bold text-slate-900 pb-3 border-b border-slate-200">
                {activeTopic.title}
              </h4>

              <div>
                <h5 className="text-sm font-bold text-slate-900">1. What the scam looks like</h5>
                <p className="mt-1 text-sm sm:text-base text-slate-700 leading-relaxed">
                  {activeTopic.whatItLooksLike}
                </p>
              </div>

              <div>
                <h5 className="text-sm font-bold text-slate-900">
                  2. How scammers manipulate victims
                </h5>
                <p className="mt-1 text-sm sm:text-base text-slate-700 leading-relaxed">
                  {activeTopic.howScammersManipulate}
                </p>
              </div>

              <div className="p-4 bg-white border border-slate-200 rounded-lg">
                <h5 className="text-sm font-bold text-slate-900">3. Realistic example</h5>
                <p className="mt-1 text-sm text-slate-800 leading-relaxed italic">
                  {activeTopic.realisticExample}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
                <div>
                  <h5 className="text-sm font-bold text-red-800">
                    4. How to identify warning signs
                  </h5>
                  <ul className="mt-2 space-y-2 text-sm text-slate-700 leading-relaxed">
                    {activeTopic.warningSigns.map((sign, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{sign}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h5 className="text-sm font-bold text-teal-800">5. What to do to stay safe</h5>
                  <ul className="mt-2 space-y-2 text-sm text-slate-700 leading-relaxed">
                    {activeTopic.staySafeSteps.map((step, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
          </div>
        </div>
      )}

      {/* TAB 4: FAMILY SAFETY QUIZ */}
      {activeTab === 'quiz' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
            <div>
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
                Family Safety Quiz
              </h3>
              <p className="mt-1 text-sm sm:text-base text-slate-600">
                Practice 10 real-life scam scenarios together with parents, grandparents, and students.
              </p>
            </div>
            {!quizFinished && (
              <span className="text-sm font-mono font-semibold text-slate-700 tabular-nums whitespace-nowrap">
                Question {quizIndex + 1} of {SAFETY_QUIZ_QUESTIONS.length}
              </span>
            )}
          </div>

          {!quizFinished ? (
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="text-xs font-medium text-teal-700">
                  For {currentQuestion.audience}
                </div>
                <p className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-base text-slate-900 leading-relaxed">
                  {currentQuestion.scenario}
                </p>
                <h4 className="pt-2 text-lg font-bold text-slate-900">
                  {currentQuestion.question}
                </h4>
              </div>

              <div className="space-y-3">
                {currentQuestion.options.map((optionText, idx) => {
                  const isChosen = selectedOption === idx;
                  const isCorrect = idx === currentQuestion.correctIndex;
                  let btnStyle =
                    'bg-white border-slate-300 text-slate-900 hover:border-teal-600';

                  if (hasAnsweredCurrent) {
                    if (isCorrect) {
                      btnStyle = 'bg-teal-50 border-teal-600 text-teal-950 font-semibold';
                    } else if (isChosen) {
                      btnStyle = 'bg-red-50 border-red-400 text-red-950';
                    } else {
                      btnStyle = 'bg-slate-50 border-slate-200 text-slate-500';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={hasAnsweredCurrent}
                      onClick={() => handleSelectQuizOption(idx)}
                      className={`w-full text-left px-4 py-3.5 rounded-lg border text-sm sm:text-base transition-colors flex items-start gap-3 min-h-[52px] ${btnStyle}`}
                    >
                      <span className="font-mono text-xs font-semibold mt-1 shrink-0">
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      <span className="flex-1 leading-relaxed">{optionText}</span>
                    </button>
                  );
                })}
              </div>

              {hasAnsweredCurrent && (
                <div
                  role="status"
                  className={`p-5 rounded-lg border space-y-3 ${
                    selectedOption === currentQuestion.correctIndex
                      ? 'bg-teal-50 border-teal-200 text-teal-950'
                      : 'bg-amber-50 border-amber-200 text-amber-950'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-base">
                    {selectedOption === currentQuestion.correctIndex ? (
                      <>
                        <CheckCircle2 className="w-5 h-5 text-teal-700 shrink-0" aria-hidden="true" />
                        <span>Correct! Well spotted.</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-5 h-5 text-red-600 shrink-0" aria-hidden="true" />
                        <span>Not quite — here is why:</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm sm:text-base text-slate-800 leading-relaxed">
                    {currentQuestion.explanation}
                  </p>
                  <button
                    type="button"
                    onClick={handleNextQuizQuestion}
                    className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-lg transition-colors min-h-[44px]"
                  >
                    {quizIndex < SAFETY_QUIZ_QUESTIONS.length - 1
                      ? 'Next Question'
                      : 'View Final Score'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              <div className="border border-slate-200 rounded-lg p-6 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-teal-700">Quiz Complete</div>
                  <h4 className="text-2xl font-bold text-slate-900 mt-1 font-mono tabular-nums">
                    Final Score: {quizScore} / {SAFETY_QUIZ_QUESTIONS.length}
                  </h4>
                  <p className="mt-1 text-sm sm:text-base text-slate-700">
                    {quizScore >= 8
                      ? 'Great awareness! Share what you practiced with your family members.'
                      : 'Good practice! Review the improvement tips below to make your family even safer.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleRetakeQuiz}
                  className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
                >
                  Retake Quiz
                </button>
              </div>

              {missedQuestions.length > 0 && (
                <div className="border border-slate-200 rounded-lg p-5 space-y-3">
                  <h5 className="text-base font-bold text-slate-900">
                    Personalized Safety Improvement Tips
                  </h5>
                  <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
                    {missedQuestions.map((q) => (
                      <li key={q.id} className="flex items-start gap-2.5">
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{q.improvementTip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: FAMILY SAFETY CHECKLIST */}
      {activeTab === 'checklist' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
            <div>
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
                Family Safety Checklist
              </h3>
              <p className="mt-1 text-sm sm:text-base text-slate-600">
                Review these seven everyday safety habits together and tick off each rule your family agrees to follow.
              </p>
            </div>
            <div className="text-right shrink-0">
              <div className="text-lg font-bold font-mono tabular-nums text-slate-900">
                {checkedIds.length} / {FAMILY_CHECKLIST_ITEMS.length} ({checklistPercent}%)
              </div>
              <div className="text-xs text-slate-500">
                {storageMode === 'local'
                  ? 'Saved locally in this browser'
                  : 'Saved for current session'}
              </div>
            </div>
          </div>

          <div
            className="h-3 w-full bg-slate-100 rounded-full overflow-hidden"
            role="progressbar"
            aria-valuenow={checklistPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Family safety checklist progress"
          >
            <div
              className="h-full bg-teal-600 transition-all duration-300"
              style={{ width: `${checklistPercent}%` }}
            />
          </div>

          <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
            {FAMILY_CHECKLIST_ITEMS.map((item) => {
              const isChecked = checkedIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  role="checkbox"
                  aria-checked={isChecked}
                  onClick={() => toggleChecklistItem(item.id)}
                  className={`w-full text-left p-4 sm:p-5 flex items-start gap-3.5 transition-colors min-h-[64px] ${
                    isChecked ? 'bg-teal-50/50' : 'bg-white hover:bg-slate-50'
                  }`}
                >
                  {isChecked ? (
                    <CheckSquare className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <Square className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <div>
                    <div
                      className={`text-base font-semibold ${
                        isChecked ? 'text-teal-950' : 'text-slate-900'
                      }`}
                    >
                      {item.label}
                    </div>
                    <p className="mt-0.5 text-sm text-slate-600 leading-relaxed">
                      {item.helperText}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

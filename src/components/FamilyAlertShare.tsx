import { useEffect, useId, useState } from 'react';
import {
  Check,
  Copy,
  MessageSquareShare,
  Share2,
  Users,
} from 'lucide-react';
import type { FamilyMember, SharedAlertContext } from '../types/family';
import { useFamilyProfiles } from '../hooks/useFamilyProfiles';

interface FamilyAlertShareProps {
  alertContext?: SharedAlertContext | null;
  headingLevel?: 'h2' | 'h3';
}

const DEFAULT_ALERT_CONTEXT: SharedAlertContext = {
  riskLevel: 'HIGH RISK',
  scamCategory: 'Bank KYC / account blocking',
  reason: 'A suspicious message is threatening account closure and asking for an OTP.',
  recommendedAction:
    'Never share your OTP or banking PIN. Verify directly through your official bank application.',
  sourceLabel: 'Sample Family Warning',
};

function buildAlertMessage(
  ctx: SharedAlertContext,
  member: FamilyMember | null
): string {
  const normalizedRisk = ctx.riskLevel.toUpperCase();
  const category = ctx.scamCategory?.trim() || 'Suspicious Activity';
  const greeting = member
    ? `Hi ${member.name} (${member.relationship}),`
    : 'Hello Family,';

  return [
    'IMPORTANT FAMILY SAFETY ALERT!',
    greeting,
    '',
    `Scam Type: ${category}`,
    `Risk Level: ${normalizedRisk}`,
    '',
    `Why it is risky: ${ctx.reason.trim()}`,
    '',
    `Safety Instructions: ${ctx.recommendedAction.trim()}`,
    'Do NOT share OTPs, UPI PINs, passwords, or click unverified links.',
    '',
    'Checked with ScamSathi AI – Stay alert, stay safe.',
  ].join('\n');
}

export function FamilyAlertShare({
  alertContext,
  headingLevel = 'h2',
}: FamilyAlertShareProps) {
  const instanceId = useId();
  const recipientSelectId = `family-alert-recipient-${instanceId}`;
  const alertTextareaId = `family-alert-textarea-${instanceId}`;

  const { members } = useFamilyProfiles();
  const activeContext = alertContext ?? DEFAULT_ALERT_CONTEXT;
  const [selectedMemberId, setSelectedMemberId] = useState<string>('general');

  const selectedMember =
    members.find((m) => m.id === selectedMemberId) ?? null;

  const [alertText, setAlertText] = useState(() =>
    buildAlertMessage(activeContext, selectedMember)
  );
  const [copied, setCopied] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (selectedMemberId !== 'general' && !members.some((m) => m.id === selectedMemberId)) {
      setSelectedMemberId('general');
    }
  }, [members, selectedMemberId]);

  useEffect(() => {
    const memberObj = members.find((m) => m.id === selectedMemberId) ?? null;
    setAlertText(buildAlertMessage(alertContext ?? DEFAULT_ALERT_CONTEXT, memberObj));
    setCopied(false);
    setShareFeedback(null);
  }, [alertContext, selectedMemberId, members]);

  const supportsNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopyAlert = async () => {
    try {
      await navigator.clipboard.writeText(alertText);
      setCopied(true);
      setShareFeedback(null);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setShareFeedback(
        'Could not access clipboard automatically. Please select and copy the alert text.'
      );
    }
  };

  const handleNativeShare = async () => {
    if (!supportsNativeShare) {
      setShareFeedback(
        'Device native sharing is not supported in this browser. Use Copy Alert or Share on WhatsApp instead.'
      );
      return;
    }

    try {
      await navigator.share({
        title: `ScamSathi AI – ${activeContext.riskLevel}`,
        text: alertText,
      });
      setShareFeedback('Opened device share sheet. Nothing is sent unless you confirm.');
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      setShareFeedback(
        'Device sharing could not open here. You can use Copy Alert or Share on WhatsApp below.'
      );
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(alertText)}`;
  const HeadingTag = headingLevel;

  return (
    <section
      aria-label="Share With Family"
      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-teal-700 mb-1">
            <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{activeContext.sourceLabel}</span>
          </div>
          <HeadingTag className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Share With Family
          </HeadingTag>
          <p className="mt-1 text-sm sm:text-base text-slate-600">
            Select a saved family member profile to personalize this scam warning, edit the text if needed, and share manually. Nothing is ever sent automatically.
          </p>
        </div>
      </div>

      {/* Personalized Family Recipient Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-lg p-4">
        <div className="space-y-0.5">
          <label
            htmlFor={recipientSelectId}
            className="block text-sm font-semibold text-slate-900"
          >
            Personalize warning for family member
          </label>
          <p className="text-xs text-slate-600">
            {members.length > 0
              ? 'Choose a saved profile from Family Protection Mode or send a general family warning.'
              : 'Tip: Add profiles in Family Protection Mode below to address warnings by name.'}
          </p>
        </div>

        <select
          id={recipientSelectId}
          value={selectedMemberId}
          onChange={(e) => setSelectedMemberId(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 min-h-[44px] sm:w-64 shrink-0"
        >
          <option value="general">General Family Alert</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name} ({member.relationship})
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-3">
        <label
          htmlFor={alertTextareaId}
          className="block text-sm font-semibold text-slate-800"
        >
          Ready-to-share scam alert preview (editable before sharing)
        </label>
        <textarea
          id={alertTextareaId}
          rows={9}
          value={alertText}
          onChange={(e) => setAlertText(e.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-slate-50 px-4 py-3 text-sm sm:text-base text-slate-900 leading-relaxed focus:bg-white focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void handleCopyAlert()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Copied Alert</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Copy Alert</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => void handleNativeShare()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-900 bg-white border border-slate-300 hover:border-teal-600 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
        >
          <Share2 className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
          <span>Share via Device</span>
        </button>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
        >
          <MessageSquareShare className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
          <span>Share on WhatsApp</span>
        </a>
      </div>

      {shareFeedback && (
        <p className="text-xs sm:text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5">
          {shareFeedback}
        </p>
      )}
    </section>
  );
}

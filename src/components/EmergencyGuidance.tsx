import { ExternalLink, Lock, PhoneCall, ShieldAlert } from 'lucide-react';

export function EmergencyGuidance() {
  return (
    <div className="space-y-8">
      {/* Visible Emergency Safety Guidance */}
      <section
        id="emergency-guidance"
        aria-labelledby="emergency-heading"
        className="bg-[#0B192C] text-white rounded-xl p-6 sm:p-8"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-700/80">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-medium text-teal-300 mb-1.5">
              <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Immediate Financial Fraud Help (India)</span>
            </div>
            <h2
              id="emergency-heading"
              className="text-2xl sm:text-3xl font-bold tracking-tight text-white"
            >
              Already Sent Money or Shared an OTP? Act Fast.
            </h2>
            <p className="mt-2 text-base text-slate-300 leading-relaxed">
              Reporting within the first few hours improves the chance of freezing fraudulent transfers. ScamSathi AI does not submit reports on your behalf — please contact official authorities directly.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <a
              href="tel:1930"
              className="inline-flex items-center justify-center gap-2.5 px-5 py-3.5 text-base font-bold text-white bg-teal-600 hover:bg-teal-500 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[48px] font-mono tabular-nums"
            >
              <PhoneCall className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Call 1930</span>
            </a>

            <a
              href="https://cybercrime.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-white bg-[#12243D] border border-slate-600 hover:border-teal-400 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[48px]"
            >
              <span>cybercrime.gov.in</span>
              <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
          <div>
            <h3 className="text-base font-bold text-white">
              01. Freeze Bank &amp; UPI Access
            </h3>
            <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
              Call the official customer care number printed on the back of your bank card or inside your official bank app to block compromised cards, UPI, or NetBanking.
            </p>
          </div>

          <div>
            <h3 className="text-base font-bold text-white">
              02. Keep Evidence Ready
            </h3>
            <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
              Take screenshots of the chat, caller phone number, UPI ID, transaction UTR number, and bank SMS alerts before reporting on 1930 or cybercrime.gov.in.
            </p>
          </div>

          <div>
            <h3 className="text-base font-bold text-white">
              03. Never Pay to Get Money Back
            </h3>
            <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
              Police, RBI, and banks never charge a "verification fee", conduct "digital arrest" on video calls, or ask you to install screen-sharing apps.
            </p>
          </div>
        </div>
      </section>

      {/* Privacy & Technical Honesty Notice */}
      <section
        id="privacy-notice"
        aria-labelledby="privacy-heading"
        className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8"
      >
        <div className="flex items-start gap-3.5">
          <Lock className="w-5 h-5 text-teal-700 shrink-0 mt-1" aria-hidden="true" />
          <div className="space-y-2">
            <h2 id="privacy-heading" className="text-xl font-bold text-slate-900">
              Privacy &amp; How Your Text &amp; Audio Are Processed
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              ScamSathi AI never records secretly. Microphone access is requested only when you tap a microphone or Live Call button, shows a visible active indicator and Stop control, and processes submitted text or audio in real time via Gemini AI without storing recordings or transcripts in any database.
            </p>
            <p className="text-sm text-slate-500 leading-relaxed">
              Important limits: Text and transcript-based AI analysis evaluates language, urgency, and known scam patterns. It cannot detect AI-cloned voices or deepfakes, authenticate caller voices, verify real-world identities, or inspect external links. Always verify independently using official phone numbers and websites.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

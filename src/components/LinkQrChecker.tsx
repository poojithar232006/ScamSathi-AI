import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  HelpCircle,
  Info,
  Link2,
  Loader2,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import type { LinkInspectionResult, RiskLevel } from '../types/scam';
import type { SharedAlertContext } from '../types/family';
import { decodeQrCodeFromImageFile } from '../utils/urlSafety';

const MAX_QR_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_EXT = new Set(['jpg', 'jpeg', 'png', 'webp']);

interface LinkQrCheckerProps {
  onAlertDetected?: (ctx: SharedAlertContext) => void;
}

function getLinkRiskStyle(level: RiskLevel) {
  switch (level) {
    case 'HIGH RISK':
      return {
        bannerClass: 'bg-red-50 border-red-200 text-red-950',
        iconClass: 'text-red-700',
        icon: ShieldAlert,
      };
    case 'MEDIUM RISK':
      return {
        bannerClass: 'bg-orange-50 border-orange-200 text-orange-950',
        iconClass: 'text-orange-700',
        icon: AlertTriangle,
      };
    case 'LOW RISK':
      return {
        bannerClass: 'bg-emerald-50 border-emerald-200 text-emerald-950',
        iconClass: 'text-emerald-700',
        icon: ShieldCheck,
      };
    default:
      return {
        bannerClass: 'bg-slate-100 border-slate-300 text-slate-900',
        iconClass: 'text-slate-700',
        icon: HelpCircle,
      };
  }
}

export function LinkQrChecker({ onAlertDetected }: LinkQrCheckerProps) {
  const [urlInput, setUrlInput] = useState('');
  const [qrFile, setQrFile] = useState<File | null>(null);
  const [qrPreviewUrl, setQrPreviewUrl] = useState<string | null>(null);
  const [decodedQrText, setDecodedQrText] = useState<string | null>(null);
  const [activeSource, setActiveSource] = useState<'url' | 'qr_code'>('url');
  const [isInspecting, setIsInspecting] = useState(false);
  const [isDecodingQr, setIsDecodingQr] = useState(false);
  const [copiedDestination, setCopiedDestination] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LinkInspectionResult | null>(null);

  const qrInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (qrPreviewUrl) {
        URL.revokeObjectURL(qrPreviewUrl);
      }
    };
  }, [qrPreviewUrl]);

  const clearQr = () => {
    if (qrPreviewUrl) {
      URL.revokeObjectURL(qrPreviewUrl);
    }
    setQrFile(null);
    setQrPreviewUrl(null);
    setDecodedQrText(null);
    setError(null);
    if (qrInputRef.current) {
      qrInputRef.current.value = '';
    }
  };

  const inspectDestination = async (target: string, sourceType: 'url' | 'qr_code') => {
    const trimmed = target.trim();
    if (!trimmed) {
      setError('Please enter a link or upload a QR code first.');
      return;
    }

    setError(null);
    setResult(null);
    setIsInspecting(true);

    try {
      const response = await fetch('/api/inspect-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: trimmed, sourceType }),
      });

      const payload = (await response.json()) as LinkInspectionResult & { error?: string };
      if (!response.ok) {
        throw new Error(payload?.error || 'Could not inspect this destination right now.');
      }

      setResult(payload);

      if (
        onAlertDetected &&
        (payload.riskLevel === 'HIGH RISK' || payload.riskLevel === 'MEDIUM RISK')
      ) {
        onAlertDetected({
          riskLevel: payload.riskLevel,
          scamCategory:
            payload.scheme === 'upi'
              ? 'UPI QR payment request'
              : 'Phishing and suspicious links',
          reason: `${
            sourceType === 'qr_code' ? 'QR code destination' : 'Suspicious link'
          } (${payload.hostname}): ${payload.explanation}`,
          recommendedAction:
            payload.recommendedSteps[0] ||
            'Do not open the link or enter your UPI PIN, OTP, or banking password.',
          sourceLabel:
            sourceType === 'qr_code'
              ? 'QR Code Safety Warning'
              : 'Suspicious Link Safety Warning',
        });
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to inspect this destination. Please try again.'
      );
    } finally {
      setIsInspecting(false);
    }
  };

  const handleQrFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setResult(null);
    const file = event.target.files?.[0];
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const mime = file.type.split(';')[0].trim().toLowerCase();
    const isImageMime =
      mime === 'image/jpeg' ||
      mime === 'image/jpg' ||
      mime === 'image/png' ||
      mime === 'image/webp';

    if (!isImageMime && !ALLOWED_IMAGE_EXT.has(ext)) {
      setError('Unsupported file format. Please upload a JPG, JPEG, PNG, or WEBP QR code image.');
      if (qrInputRef.current) qrInputRef.current.value = '';
      return;
    }

    if (file.size > MAX_QR_BYTES) {
      setError('QR image exceeds the 10 MB limit. Please upload a smaller image.');
      if (qrInputRef.current) qrInputRef.current.value = '';
      return;
    }

    if (qrPreviewUrl) {
      URL.revokeObjectURL(qrPreviewUrl);
    }

    setQrFile(file);
    setQrPreviewUrl(URL.createObjectURL(file));
    setDecodedQrText(null);
    setActiveSource('qr_code');
    setIsDecodingQr(true);

    try {
      const decoded = await decodeQrCodeFromImageFile(file);
      setDecodedQrText(decoded);
      setIsDecodingQr(false);
      await inspectDestination(decoded, 'qr_code');
    } catch (err) {
      setIsDecodingQr(false);
      setError(
        err instanceof Error
          ? err.message
          : 'No readable QR code was found in this image.'
      );
    }
  };

  const handleCopyDestination = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedDestination(true);
      setTimeout(() => setCopiedDestination(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const riskStyle = result ? getLinkRiskStyle(result.riskLevel) : null;
  const RiskIcon = riskStyle?.icon;

  return (
    <section
      id="link-qr-checker"
      aria-labelledby="link-qr-heading"
      className="max-w-6xl mx-auto px-4 sm:px-6 mt-10 space-y-6"
    >
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="pb-5 border-b border-slate-200">
          <div className="flex items-center gap-2 text-xs font-medium text-teal-700 mb-1.5">
            <QrCode className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Safe Destination Preview (Never Auto-Opens Links)</span>
          </div>
          <h2
            id="link-qr-heading"
            className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight"
          >
            Check Suspicious Links &amp; QR Codes
          </h2>
          <p className="mt-1.5 text-base text-slate-600 max-w-2xl">
            Paste any suspicious link or upload a QR code image to inspect its destination safely as plain text before tapping it on your phone.
          </p>
        </div>

        {/* Dual Input Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Option 1: URL Paste Checker */}
          <div className="border border-slate-200 rounded-xl p-5 bg-slate-50/60 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Link2 className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                <h3 className="text-sm font-bold text-slate-900">
                  Option 1: Paste Suspicious URL or Link
                </h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Checks protocol (HTTP vs HTTPS), lookalike domains, shortened URLs, safe redirect destinations, and UPI payment links.
              </p>

              <div>
                <label htmlFor="link-checker-input" className="sr-only">
                  Suspicious URL to inspect
                </label>
                <input
                  id="link-checker-input"
                  type="text"
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    setActiveSource('url');
                    if (error) setError(null);
                  }}
                  placeholder="https://example-kyc-verify.xyz/login"
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-mono text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 min-h-[46px]"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={isInspecting || isDecodingQr}
              onClick={() => {
                setActiveSource('url');
                void inspectDestination(urlInput, 'url');
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-lg transition-colors min-h-[46px] disabled:opacity-50"
            >
              {isInspecting && activeSource === 'url' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                  <span>Inspecting Link Safely...</span>
                </>
              ) : (
                <>
                  <span>Inspect Link Safely</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </>
              )}
            </button>
          </div>

          {/* Option 2: QR Code Image Uploader */}
          <div className="border border-slate-200 rounded-xl p-5 bg-slate-50/60 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <QrCode className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                <h3 className="text-sm font-bold text-slate-900">
                  Option 2: Upload QR Code Image
                </h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Decodes the QR code locally in your browser (JPG, PNG, WEBP up to 10 MB) and displays the exact hidden destination without opening it.
              </p>

              <input
                ref={qrInputRef}
                id="qr-code-upload"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                disabled={isInspecting || isDecodingQr}
                onChange={(e) => void handleQrFileSelect(e)}
                className="sr-only"
              />
              <label
                htmlFor="qr-code-upload"
                className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-slate-900 bg-white border border-slate-300 hover:border-teal-600 rounded-lg transition-colors min-h-[46px] cursor-pointer ${
                  isInspecting || isDecodingQr ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                <Upload className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                <span>{qrFile ? 'Choose Another QR Image' : 'Upload QR Code Image'}</span>
              </label>

              {qrPreviewUrl && qrFile && (
                <div className="flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-lg">
                  <img
                    src={qrPreviewUrl}
                    alt="Uploaded QR code preview"
                    className="w-14 h-14 object-contain rounded border border-slate-200 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-900 truncate">{qrFile.name}</p>
                    <p className="text-xs text-slate-500">
                      {isDecodingQr
                        ? 'Decoding QR code locally...'
                        : decodedQrText
                          ? 'Decoded destination ready'
                          : 'Waiting for QR decode'}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isInspecting || isDecodingQr}
                    onClick={clearQr}
                    aria-label="Remove uploaded QR image"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-md transition-colors shrink-0 min-h-[36px]"
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                </div>
              )}

              {decodedQrText && (
                <div className="p-3 bg-white border border-slate-200 rounded-lg space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700">
                      Decoded QR Destination (Plain Text — Not Opened):
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyDestination(decodedQrText)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
                    >
                      {copiedDestination ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-xs font-mono text-slate-900 break-all bg-slate-50 p-2 rounded border border-slate-200">
                    {decodedQrText}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 p-4 rounded-lg bg-red-50 border border-red-200 text-red-900"
          >
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-sm leading-relaxed">
              <p className="font-semibold">Link / QR inspection notice</p>
              <p className="mt-0.5 text-red-800">{error}</p>
            </div>
          </div>
        )}

        {/* Inspection Result */}
        {result && riskStyle && RiskIcon && (
          <div className="space-y-5 pt-2">
            <div className={`border rounded-xl p-6 space-y-4 ${riskStyle.bannerClass}`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <RiskIcon className={`w-7 h-7 shrink-0 ${riskStyle.iconClass}`} aria-hidden="true" />
                  <div>
                    <div className="text-xs font-semibold text-slate-700">
                      {result.confirmedMalicious
                        ? 'Confirmed Malicious Threat Match'
                        : result.suspiciousIndicators.length > 0
                          ? 'Suspicious Structural Indicators Detected (Not Confirmed Safe)'
                          : 'No Structural Indicator Found — Still Verify Manually'}
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-slate-950">
                      {result.riskLevel}
                    </h3>
                  </div>
                </div>
                <div className="text-xs font-mono text-slate-700 bg-white/80 border border-slate-200 rounded-md px-3 py-1.5 self-start sm:self-auto">
                  Scheme: {result.scheme.toUpperCase()} · Host: {result.hostname}
                </div>
              </div>

              {/* Plain-text safe destination display */}
              <div className="bg-white/90 border border-slate-200 rounded-lg p-3.5 space-y-1">
                <div className="text-xs font-semibold text-slate-600">
                  Inspected Destination (Shown as Safe Plain Text)
                </div>
                <p className="text-sm font-mono text-slate-950 break-all">
                  {result.destination}
                </p>
                {result.redirectChain.length > 1 && (
                  <p className="text-xs font-mono text-slate-600 break-all pt-1">
                    Redirect chain: {result.redirectChain.join(' → ')}
                  </p>
                )}
              </div>

              <p className="text-sm sm:text-base text-slate-900 leading-relaxed">
                {result.explanation}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Suspicious Structural Indicators */}
              <div className="border border-slate-200 rounded-xl p-5 bg-white space-y-3">
                <h4 className="text-base font-bold text-slate-900">
                  Structural &amp; Redirect Findings
                </h4>
                {result.suspiciousIndicators.length > 0 ? (
                  <ul className="space-y-3 divide-y divide-slate-100">
                    {result.suspiciousIndicators.map((ind, idx) => (
                      <li key={idx} className="pt-3 first:pt-0">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-sm font-bold text-slate-900">{ind.label}</span>
                          <span
                            className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                              ind.severity === 'High'
                                ? 'text-red-700'
                                : ind.severity === 'Moderate'
                                  ? 'text-orange-700'
                                  : 'text-slate-600'
                            }`}
                          >
                            {ind.severity}
                          </span>
                        </div>
                        <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
                          {ind.detail}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-slate-600 leading-relaxed">
                    No obvious structural deception (like raw IP, punycode, or known lookalike terms) was detected in the URL string. However, absence of indicators never guarantees a site is safe.
                  </p>
                )}

                <div className="pt-3 border-t border-slate-200 flex items-start gap-2 text-xs text-slate-600 leading-relaxed">
                  <Info className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{result.threatIntelStatus}</span>
                </div>
              </div>

              {/* Recommended Safety Steps */}
              <div className="border border-slate-200 rounded-xl p-5 bg-white space-y-3">
                <h4 className="text-base font-bold text-slate-900">
                  Recommended Next Steps
                </h4>
                <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
                  {result.recommendedSteps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-teal-700 shrink-0 mt-1" aria-hidden="true" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

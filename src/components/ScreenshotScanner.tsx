import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Image as ImageIcon,
  Info,
  Loader2,
  ScanText,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ScamAnalysisResult } from '../types/scam';
import type { SharedAlertContext } from '../types/family';
import { RiskDashboard } from './RiskDashboard';
import { BehindTheScam } from './BehindTheScam';
import { ActionPlan } from './ActionPlan';
import { SafeReplyGenerator } from './SafeReplyGenerator';
import { FamilyAlertShare } from './FamilyAlertShare';

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);

interface ScreenshotScannerProps {
  onAlertDetected?: (ctx: SharedAlertContext) => void;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Could not read the selected image file.'));
        return;
      }
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read the screenshot file.'));
    reader.readAsDataURL(file);
  });
}

function inferImageMime(file: File): string | null {
  const mime = file.type.split(';')[0].trim().toLowerCase();
  if (ALLOWED_MIME_TYPES.has(mime)) {
    return mime === 'image/jpg' ? 'image/jpeg' : mime;
  }
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  return null;
}

export function ScreenshotScanner({ onAlertDetected }: ScreenshotScannerProps) {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [extractedText, setExtractedText] = useState('');
  const [hasExtractedOnce, setHasExtractedOnce] = useState(false);
  const [status, setStatus] = useState<'idle' | 'extracting' | 'analyzing' | 'done'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<ScamAnalysisResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleClear = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setImageFile(null);
    setPreviewUrl(null);
    setExtractedText('');
    setHasExtractedOnce(false);
    setStatus('idle');
    setError(null);
    setAnalysis(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = event.target.files?.[0];
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const validMime = inferImageMime(file);

    if (!validMime && !ALLOWED_EXTENSIONS.has(ext)) {
      setError('Unsupported file type. Please upload a JPG, JPEG, PNG, or WEBP screenshot.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setError('Screenshot exceeds the 10 MB limit. Please upload a smaller image.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setExtractedText('');
    setHasExtractedOnce(false);
    setAnalysis(null);
    setStatus('idle');
  };

  const handleExtractText = async () => {
    if (!imageFile) {
      setError('Please upload a screenshot image first.');
      return;
    }

    const mimeType = inferImageMime(imageFile);
    if (!mimeType) {
      setError('Unsupported file type. Please upload a JPG, JPEG, PNG, or WEBP screenshot.');
      return;
    }

    setError(null);
    setAnalysis(null);
    setStatus('extracting');

    try {
      const imageBase64 = await fileToBase64(imageFile);
      const response = await fetch('/api/ocr-screenshot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64, mimeType }),
      });

      const payload = (await response.json()) as {
        extractedText?: string;
        hasText?: boolean;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(payload?.error || 'Could not extract text from this screenshot.');
      }

      setHasExtractedOnce(true);
      setStatus('idle');

      if (!payload.hasText || !payload.extractedText?.trim()) {
        setExtractedText('');
        setError(
          'No clear readable text could be extracted from this image. You can type or edit the message text manually below, or upload a sharper screenshot.'
        );
        return;
      }

      setExtractedText(payload.extractedText.trim());
    } catch (err) {
      setStatus('idle');
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to read text from the screenshot. Please try again.'
      );
    }
  };

  const handleAnalyzeExtracted = async () => {
    const trimmed = extractedText.trim();
    if (trimmed.length < 10) {
      setError(
        'Please extract text or enter at least 10 characters of the screenshot message before running analysis.'
      );
      return;
    }
    if (trimmed.length > 6000) {
      setError('Extracted text exceeds the 6,000 character limit. Please trim extra lines.');
      return;
    }

    setError(null);
    setAnalysis(null);
    setStatus('analyzing');

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          channel: 'screenshot',
        }),
      });

      const payload = (await response.json()) as ScamAnalysisResult & { error?: string };
      if (!response.ok) {
        throw new Error(payload?.error || 'Could not analyze extracted screenshot text.');
      }

      setAnalysis(payload);
      setStatus('done');

      if (onAlertDetected) {
        onAlertDetected({
          riskLevel: payload.riskLevel,
          scamCategory: payload.scamCategory,
          reason: payload.executiveSummary,
          recommendedAction:
            payload.actionPlan.stop[0] ||
            payload.actionPlan.verify[0] ||
            'Never share OTPs, PINs, or transfer money under pressure.',
          sourceLabel: 'Screenshot Scam Analysis Warning',
        });
      }
    } catch (err) {
      setStatus('idle');
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to analyze screenshot text. Please try again.'
      );
    }
  };

  const isBusy = status === 'extracting' || status === 'analyzing';

  return (
    <section
      id="screenshot-scanner"
      aria-labelledby="screenshot-scanner-heading"
      className="max-w-6xl mx-auto px-4 sm:px-6 mt-10 space-y-8"
    >
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="pb-5 border-b border-slate-200">
          <div className="flex items-center gap-2 text-xs font-medium text-teal-700 mb-1.5">
            <ImageIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Screenshot OCR &amp; Scam Analysis</span>
          </div>
          <h2
            id="screenshot-scanner-heading"
            className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight"
          >
            Screenshot Scam Scanner
          </h2>
          <p className="mt-1.5 text-base text-slate-600 max-w-2xl">
            Upload a screenshot of any suspicious WhatsApp chat, SMS, email, or payment request. ScamSathi AI extracts the visible text so you can review or edit it before running a full scam analysis.
          </p>
        </div>

        {/* Upload Dropzone / Selector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="border border-dashed border-slate-300 rounded-xl p-5 bg-slate-50/70 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  1. Upload Screenshot Image
                </h3>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  Supports JPG, JPEG, PNG, and WEBP screenshots up to 10 MB.
                </p>
              </div>

              <input
                ref={fileInputRef}
                id="screenshot-file-upload"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                disabled={isBusy}
                onChange={handleFileChange}
                className="sr-only"
              />
              <label
                htmlFor="screenshot-file-upload"
                className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-slate-900 bg-white border border-slate-300 hover:border-teal-600 rounded-lg transition-colors min-h-[44px] cursor-pointer ${
                  isBusy ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                <Upload className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                <span>{imageFile ? 'Choose Different Screenshot' : 'Choose Screenshot'}</span>
              </label>

              {previewUrl && imageFile && (
                <div className="space-y-3 pt-2 border-t border-slate-200">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        {imageFile.name}
                      </p>
                      <p className="text-xs text-slate-500 font-mono tabular-nums">
                        {(imageFile.size / 1024).toFixed(0)} KB
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={handleClear}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[38px] disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                    <img
                      src={previewUrl}
                      alt="Uploaded screenshot preview"
                      className="w-full max-h-64 object-contain bg-slate-100"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleExtractText()}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-[#0B192C] hover:bg-slate-800 rounded-lg transition-colors min-h-[44px] disabled:opacity-60"
                  >
                    {status === 'extracting' ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                        <span>Extracting Text...</span>
                      </>
                    ) : (
                      <>
                        <ScanText className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Extract Text from Screenshot</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-start gap-2.5 text-xs text-slate-600 leading-relaxed">
              <Info className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                Privacy note: Your screenshot is sent only when you click Extract Text and is never stored on ScamSathi AI servers. Always crop out private personal photos if possible.
              </p>
            </div>
          </div>

          {/* Step 2: Review & Edit Extracted Text */}
          <div className="lg:col-span-7 space-y-4">
            <div className="border border-slate-200 rounded-xl p-5 bg-slate-50/50 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    2. Review &amp; Edit Extracted Text
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Verify the extracted message or fix any unclear OCR characters before running scam analysis.
                  </p>
                </div>
                {extractedText && (
                  <span className="text-xs font-mono text-slate-500 tabular-nums">
                    {extractedText.length.toLocaleString()} / 6,000 chars
                  </span>
                )}
              </div>

              <label htmlFor="screenshot-extracted-textarea" className="sr-only">
                Extracted text from screenshot
              </label>
              <textarea
                id="screenshot-extracted-textarea"
                rows={7}
                value={extractedText}
                onChange={(e) => {
                  setExtractedText(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={
                  hasExtractedOnce
                    ? 'No text was extracted — type or paste the message text here to analyze it.'
                    : 'Upload a screenshot on the left and click "Extract Text from Screenshot" to populate the message here...'
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm sm:text-base text-slate-900 leading-relaxed focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs text-slate-600">
                  Editing lets you remove personal names or fix OCR typos before checking.
                </span>
                <button
                  type="button"
                  disabled={isBusy || extractedText.trim().length < 10}
                  onClick={() => void handleAnalyzeExtracted()}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[46px] disabled:opacity-50"
                >
                  {status === 'analyzing' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                      <span>Analyzing Screenshot...</span>
                    </>
                  ) : (
                    <>
                      <span>Analyze Extracted Text</span>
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
                  <p className="font-semibold">Screenshot scan issue</p>
                  <p className="mt-0.5 text-red-800">{error}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Screenshot Scam Analysis Output */}
      {analysis && status === 'done' && (
        <div className="space-y-8">
          <RiskDashboard result={analysis} channel="screenshot" />
          <BehindTheScam items={analysis.behindTheScam} />
          <ActionPlan plan={analysis.actionPlan} />
          <SafeReplyGenerator
            initialData={analysis.safeReplyGenerator}
            riskLevel={analysis.riskLevel}
            scamCategory={analysis.scamCategory}
            executiveSummary={analysis.executiveSummary}
            originalMessage={extractedText.trim()}
            channel="screenshot"
          />
          <FamilyAlertShare
            alertContext={{
              riskLevel: analysis.riskLevel,
              scamCategory: analysis.scamCategory,
              reason: analysis.executiveSummary,
              recommendedAction:
                analysis.actionPlan.stop[0] ||
                analysis.actionPlan.verify[0] ||
                'Never share OTPs, PINs, or send money under pressure.',
              sourceLabel: 'Screenshot Scam Analysis Warning',
            }}
            headingLevel="h3"
          />
        </div>
      )}
    </section>
  );
}

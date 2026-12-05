import 'dotenv/config';
import dns from 'node:dns/promises';
import net from 'node:net';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  LinkInspectionIndicator,
  LinkInspectionResult,
  LiveCallAnalysisResult,
  MessageChannel,
  SafeReplyGeneratorData,
  ScamAnalysisResult,
  SimulationDifficulty,
  SimulationScenario,
} from './src/types/scam.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const MIN_MESSAGE_LENGTH = 10;
const MAX_MESSAGE_LENGTH = 6000;
const VALID_CHANNELS: ReadonlySet<MessageChannel> = new Set([
  'sms',
  'whatsapp',
  'email',
  'call_transcript',
  'screenshot',
]);

const CHANNEL_LABELS: Record<MessageChannel, string> = {
  sms: 'SMS Text Message',
  whatsapp: 'WhatsApp Message',
  email: 'Email Message',
  call_transcript: 'Phone / Video Call Transcript',
  screenshot: 'Uploaded Screenshot Text',
};

const SYSTEM_INSTRUCTION = `You are ScamSathi AI, an intelligent, calm, and trustworthy digital safety companion protecting people in India and globally from financial and psychological scams.

Your core purpose is to analyze a user-submitted message (SMS, WhatsApp, email, or call transcript) and explain clearly:
1. What is suspicious (or why it appears benign or ambiguous).
2. Why it is suspicious, distinguishing suspicious evidence from confirmed facts.
3. What psychological manipulation tactics are being used.
4. What could happen if the user follows the instructions.
5. Exact, practical steps the user should take in the next 60 seconds.

CRITICAL HONESTY & ACCURACY RULES:
- Do NOT assume every suspicious-looking message is a scam. If a message looks like a normal legitimate notification, personal message, or lacks enough context to tell, assign LOW RISK or INSUFFICIENT INFORMATION and explain why.
- Distinguish suspicious evidence from confirmed facts. Never present an unverified inference as a confirmed fact.
- Explicitly note uncertainty and technical limits: text analysis CANNOT authenticate voices, verify real-world caller/sender identities, or inspect/fetch live links. Never claim you checked or verified a URL or identity.
- NEVER fabricate quotes in "behindTheScam". Every "exactQuote" MUST be copied verbatim from the user's submitted text. If no specific suspicious sentence exists (for example, in a benign message or very short unclear text), return an empty array for "behindTheScam".
- Use plain, clear, respectful English accessible to elderly users, students, and first-time smartphone users. Avoid technical jargon.
- For suspected financial or cyber fraud in India, include guidance in "report" to call the official National Cyber Crime Helpline 1930 or report at cybercrime.gov.in. NEVER claim a report has been submitted automatically.
- Select the closest scamCategory from:
  "Digital arrest / fake police", "Bank KYC / account blocking", "UPI payment fraud", "OTP / PIN theft", "Fake courier / parcel", "Job and investment fraud", "Impersonation of relatives", "Phishing and suspicious links", "Other suspicious activity", or "No scam indicators detected / Insufficient context".
- Select psychologicalTactics from these manipulation and pressure patterns whenever observed:
  "Authority impersonation", "Fear and threats", "Urgency and time pressure", "Secrecy and isolation", "Emotional manipulation", "Fake rewards and lottery offers", "Financial pressure", "OTP, PIN, or password requests", "Remote-access application requests", "Suspicious payment instructions", "Trust exploitation".
- Evaluate securityIndicators covering these 6 areas (mark detected true/false with brief evidence from the text):
  1. Requests for OTP, PIN, password, or bank details
  2. Requests to transfer money or pay fees
  3. Suspicious or unverified links
  4. Threats of arrest, legal action, or account closure
  5. Requests to install unknown applications
  6. Requests to share screens or grant remote access
- In "simpleExplanation", write 2 clear, reassuring sentences in everyday plain English explaining what is happening and what to do, suitable for elderly or first-time smartphone users with zero technical jargon.
- For "indicativeScore", provide an integer 0 to 100 representing an indicative AI risk assessment (higher = stronger scam manipulation signals), keeping it consistent with riskLevel:
  - HIGH RISK: 70-98
  - MEDIUM RISK: 40-69
  - LOW RISK: 0-35
  - INSUFFICIENT INFORMATION: 15-45
- For "safeReplyGenerator", generate a context-aware safe response guidance based on the specific message, channel, and riskLevel:
  - For HIGH RISK messages: set "shouldReply" to false, "isOptional" to true, recommend NOT replying and blocking/reporting the sender when appropriate in "recommendationHeading" and "recommendationReason", and still craft an optional short, polite, firm boundary reply in "suggestedReply" that never reveals personal details, OTPs, passwords, bank info, never agrees to payments, never argues, and never reveals that the user suspects a scam or is investigating them.
  - For MEDIUM RISK / suspected scams: generate a short, polite, firm reply in "suggestedReply" that refuses sensitive info/payments and states independent verification through official channels, with "isOptional" set to true.
  - For LOW RISK or INSUFFICIENT INFORMATION: set "shouldReply" to false and "isOptional" to true, explain clearly in "recommendationHeading" and "recommendationReason" that no reply may be necessary and suggest independent verification, and provide a brief, polite neutral verification reply in "suggestedReply" if the user chooses to respond.`;

const ANALYSIS_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    riskLevel: {
      type: Type.STRING,
      description:
        'Must be exactly one of: "HIGH RISK", "MEDIUM RISK", "LOW RISK", "INSUFFICIENT INFORMATION".',
    },
    indicativeScore: {
      type: Type.INTEGER,
      description: 'Indicative AI assessment score from 0 to 100.',
    },
    scamCategory: {
      type: Type.STRING,
      description: 'Primary scam category or benign/insufficient context classification.',
    },
    executiveSummary: {
      type: Type.STRING,
      description:
        'A calm, 2-3 sentence plain-English summary explaining what this message appears to be and why.',
    },
    simpleExplanation: {
      type: Type.STRING,
      description:
        'A very simple, non-technical 1-2 sentence explanation easy for elderly or first-time smartphone users to understand immediately.',
    },
    evidenceVsUncertainty: {
      type: Type.OBJECT,
      properties: {
        suspiciousSignals: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Specific suspicious clues observed in the submitted text.',
        },
        confirmedFacts: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description:
            'Only what is strictly observable in the text itself (never unverified claims).',
        },
        uncertaintyAndLimits: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description:
            'What cannot be confirmed from text alone (e.g., sender identity, voice authenticity, live link destination).',
        },
      },
      required: ['suspiciousSignals', 'confirmedFacts', 'uncertaintyAndLimits'],
    },
    psychologicalTactics: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          tactic: { type: Type.STRING },
          severity: { type: Type.STRING },
          explanation: { type: Type.STRING },
        },
        required: ['tactic', 'severity', 'explanation'],
      },
    },
    securityIndicators: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          indicator: { type: Type.STRING },
          detected: { type: Type.BOOLEAN },
          evidence: { type: Type.STRING },
        },
        required: ['indicator', 'detected', 'evidence'],
      },
    },
    behindTheScam: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          exactQuote: {
            type: Type.STRING,
            description: 'Verbatim sentence or phrase copied directly from the user text.',
          },
          manipulationTechnique: { type: Type.STRING },
          whySuspicious: {
            type: Type.STRING,
            description: 'Clear explanation of why this specific sentence or phrase is suspicious.',
          },
          whyBelievable: {
            type: Type.STRING,
            description: 'Why a normal, careful person might believe this claim.',
          },
          scammerGoal: {
            type: Type.STRING,
            description: 'What the scammer wants the victim to do next.',
          },
          potentialConsequence: {
            type: Type.STRING,
            description: 'What could happen if the recipient follows this instruction.',
          },
          recommendedAction: {
            type: Type.STRING,
            description: 'Exact safe action to counter this specific tactic.',
          },
        },
        required: [
          'exactQuote',
          'manipulationTechnique',
          'whySuspicious',
          'whyBelievable',
          'scammerGoal',
          'potentialConsequence',
          'recommendedAction',
        ],
      },
    },
    actionPlan: {
      type: Type.OBJECT,
      properties: {
        stop: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'What the user must immediately avoid doing.',
        },
        protect: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'How to protect money, bank accounts, UPI, and personal information.',
        },
        verify: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'How to independently verify the claim using official channels.',
        },
        report: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description:
            'Where and how to report suspected fraud in India (1930 / cybercrime.gov.in) without claiming automatic filing.',
        },
        safeReply: {
          type: Type.OBJECT,
          properties: {
            recommended: { type: Type.BOOLEAN },
            message: { type: Type.STRING },
            note: { type: Type.STRING },
          },
          required: ['recommended', 'message', 'note'],
        },
      },
      required: ['stop', 'protect', 'verify', 'report', 'safeReply'],
    },
    safeReplyGenerator: {
      type: Type.OBJECT,
      properties: {
        shouldReply: {
          type: Type.BOOLEAN,
          description: 'Whether sending a reply is generally needed (false for high-risk scams or when no reply is needed).',
        },
        recommendationHeading: {
          type: Type.STRING,
          description: 'Short clear heading such as "Do Not Reply — Block and Report Sender" or "No Reply Necessary — Verify Independently".',
        },
        recommendationReason: {
          type: Type.STRING,
          description: 'Plain-English guidance explaining whether to reply, block/report, or verify independently.',
        },
        isOptional: {
          type: Type.BOOLEAN,
          description: 'True when the suggested reply is strictly optional.',
        },
        suggestedReply: {
          type: Type.STRING,
          description: 'A short, polite, firm, context-aware reply tailored to the message that avoids arguing, avoids revealing investigation, and shares zero personal/financial/OTP details.',
        },
        safetyNote: {
          type: Type.STRING,
          description: 'Concise safety reminder relevant to replying or blocking on this channel.',
        },
      },
      required: [
        'shouldReply',
        'recommendationHeading',
        'recommendationReason',
        'isOptional',
        'suggestedReply',
        'safetyNote',
      ],
    },
  },
  required: [
    'riskLevel',
    'indicativeScore',
    'scamCategory',
    'executiveSummary',
    'simpleExplanation',
    'evidenceVsUncertainty',
    'psychologicalTactics',
    'securityIndicators',
    'behindTheScam',
    'actionPlan',
    'safeReplyGenerator',
  ],
};

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim().toLowerCase();
}

function sanitizeAnalysisResult(
  raw: ScamAnalysisResult,
  submittedText: string
): ScamAnalysisResult {
  const validLevels = new Set([
    'HIGH RISK',
    'MEDIUM RISK',
    'LOW RISK',
    'INSUFFICIENT INFORMATION',
  ]);

  const riskLevel = validLevels.has(raw.riskLevel)
    ? raw.riskLevel
    : 'INSUFFICIENT INFORMATION';

  const score =
    typeof raw.indicativeScore === 'number' && Number.isFinite(raw.indicativeScore)
      ? Math.max(0, Math.min(100, Math.round(raw.indicativeScore)))
      : 50;

  const normalizedSource = normalizeWhitespace(submittedText);

  const groundedQuotes = Array.isArray(raw.behindTheScam)
    ? raw.behindTheScam.filter((item) => {
        if (!item || typeof item.exactQuote !== 'string') return false;
        const cleanQuote = item.exactQuote.replace(/^["'“”]+|["'“”]+$/g, '').trim();
        if (cleanQuote.length < 4) return false;
        return normalizedSource.includes(normalizeWhitespace(cleanQuote));
      })
    : [];

  return {
    ...raw,
    riskLevel,
    indicativeScore: score,
    simpleExplanation:
      typeof raw.simpleExplanation === 'string' && raw.simpleExplanation.trim()
        ? raw.simpleExplanation.trim()
        : raw.executiveSummary,
    behindTheScam: groundedQuotes.map((item) => ({
      ...item,
      exactQuote: item.exactQuote.replace(/^["'“”]+|["'“”]+$/g, '').trim(),
      whySuspicious:
        typeof item.whySuspicious === 'string' && item.whySuspicious.trim()
          ? item.whySuspicious.trim()
          : item.scammerGoal,
      recommendedAction:
        typeof item.recommendedAction === 'string' && item.recommendedAction.trim()
          ? item.recommendedAction.trim()
          : 'Pause, do not click or share sensitive details, and verify through an official channel.',
    })),
  };
}

function extractGeminiError(err: unknown): { status: number; message: string } {
  const errObj = err as { status?: number; code?: number; message?: string };
  const rawMessage = errObj?.message || 'Unable to complete AI analysis right now.';
  const statusCode = errObj?.status || errObj?.code || 500;

  if (
    rawMessage.includes('API_KEY_INVALID') ||
    rawMessage.includes('PERMISSION_DENIED') ||
    statusCode === 403 ||
    statusCode === 401
  ) {
    return {
      status: 503,
      message:
        'Gemini AI service credentials are missing or invalid. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }

  if (rawMessage.includes('RESOURCE_EXHAUSTED') || statusCode === 429) {
    return {
      status: 429,
      message:
        'The AI analysis service is temporarily busy due to rate limits. Please wait a few seconds and try again.',
    };
  }

  if (rawMessage.includes('UNAVAILABLE') || statusCode === 503) {
    return {
      status: 503,
      message:
        'The Gemini AI service is temporarily experiencing high demand. Please wait a few seconds and click Analyze Now again.',
    };
  }

  if (rawMessage.includes('NOT_FOUND') || statusCode === 404) {
    return {
      status: 502,
      message: 'The configured Gemini model could not be reached. Please try again shortly.',
    };
  }

  return {
    status: 502,
    message:
      'We could not complete the AI analysis due to a temporary service issue. Please try again in a moment.',
  };
}

async function analyzeWithRetry(
  ai: GoogleGenAI,
  message: string,
  channel: MessageChannel
): Promise<ScamAnalysisResult> {
  const prompt = `Communication Channel: ${CHANNEL_LABELS[channel]}

Submitted Message / Transcript to Analyze:
"""
${message}
"""

Analyze the text above thoroughly and return the structured JSON assessment. Remember: copy any "exactQuote" verbatim from inside the triple quotes above, never invent quotes, and clearly separate suspicious clues from unverified uncertainty.`;

  let lastError: unknown;
  const attempts: Array<{ model: string; thinkingLevel?: ThinkingLevel }> = [
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
    { model: 'gemini-3.1-flash-lite' },
  ];

  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i];
    try {
      const response = await ai.models.generateContent({
        model: attempt.model,
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: ANALYSIS_RESPONSE_SCHEMA,
          ...(attempt.thinkingLevel
            ? { thinkingConfig: { thinkingLevel: attempt.thinkingLevel } }
            : {}),
        },
      });

      const responseText = (response.text ?? '').trim();
      if (!responseText) {
        throw new Error('Empty response received from Gemini model.');
      }

      const parsed = JSON.parse(responseText) as ScamAnalysisResult;
      return sanitizeAnalysisResult(parsed, message);
    } catch (error) {
      lastError = error;
      const errObj = error as { status?: number; code?: number; message?: string };
      const errMsg = errObj?.message || '';
      const status = errObj?.status || errObj?.code;
      const isTransient =
        status === 429 ||
        status === 503 ||
        status === 500 ||
        errMsg.includes('RESOURCE_EXHAUSTED') ||
        errMsg.includes('503') ||
        errMsg.includes('500') ||
        errMsg.includes('UNAVAILABLE') ||
        errMsg.includes('ETIMEDOUT') ||
        errMsg.includes('ECONNRESET');
      if (i < attempts.length - 1 && isTransient) {
        await new Promise((resolve) => setTimeout(resolve, 750 * (i + 1)));
        continue;
      }
      break;
    }
  }

  throw lastError;
}

const MAX_AUDIO_BASE64_LENGTH = 21_000_000; // ~15MB binary audio
const AUDIO_MIME_MAP: Record<string, string> = {
  'audio/webm': 'audio/webm',
  'audio/wav': 'audio/wav',
  'audio/wave': 'audio/wav',
  'audio/x-wav': 'audio/wav',
  'audio/mp3': 'audio/mpeg',
  'audio/mpeg': 'audio/mpeg',
  'audio/ogg': 'audio/ogg',
  'audio/mp4': 'audio/mp4',
  'audio/m4a': 'audio/mp4',
  'audio/x-m4a': 'audio/mp4',
  'audio/aac': 'audio/aac',
  'audio/flac': 'audio/flac',
};

const LIVE_CALL_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    riskLevel: {
      type: Type.STRING,
      description: 'Must be exactly one of: "LOW", "MEDIUM", "HIGH", "INSUFFICIENT INFORMATION".',
    },
    suspiciousPhrases: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Verbatim suspicious phrases copied from the live transcript.',
    },
    manipulationTactics: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Psychological manipulation tactics observed so far.',
    },
    recommendations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Immediate, short safety recommendations for the listener.',
    },
    newAlerts: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          severity: {
            type: Type.STRING,
            description: 'Must be "HIGH" or "MEDIUM".',
          },
          title: { type: Type.STRING },
          reason: { type: Type.STRING },
          triggerPhrase: {
            type: Type.STRING,
            description: 'Exact phrase from transcript that triggered this warning.',
          },
          action: { type: Type.STRING },
        },
        required: ['severity', 'title', 'reason', 'triggerPhrase', 'action'],
      },
    },
  },
  required: [
    'riskLevel',
    'suspiciousPhrases',
    'manipulationTactics',
    'recommendations',
    'newAlerts',
  ],
};

function normalizeAudioMimeType(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const base = raw.split(';')[0].trim().toLowerCase();
  return AUDIO_MIME_MAP[base] ?? null;
}

const MAX_IMAGE_BASE64_LENGTH = 14_000_000; // ~10MB binary image
const IMAGE_MIME_MAP: Record<string, string> = {
  'image/jpeg': 'image/jpeg',
  'image/jpg': 'image/jpeg',
  'image/png': 'image/png',
  'image/webp': 'image/webp',
};

function normalizeImageMimeType(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const base = raw.split(';')[0].trim().toLowerCase();
  return IMAGE_MIME_MAP[base] ?? null;
}

const SHORTENER_DOMAINS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'cutt.ly',
  'rb.gy',
  'is.gd',
  'goo.gl',
  'shorturl.at',
  'tiny.cc',
  'ow.ly',
  'rebrand.ly',
  'bl.ink',
]);

const SUSPICIOUS_TLDS = new Set([
  'xyz',
  'top',
  'click',
  'tk',
  'ml',
  'ga',
  'cf',
  'gq',
  'buzz',
  'work',
  'support',
  'shop',
  'rest',
  'loan',
]);

const BRAND_LOOKALIKE_KEYWORDS = [
  { keyword: 'sbi', officialDomains: ['sbi.co.in', 'onlinesbi.sbi', 'sbicard.com'] },
  { keyword: 'hdfc', officialDomains: ['hdfcbank.com', 'hdfc.com'] },
  { keyword: 'icici', officialDomains: ['icicibank.com'] },
  { keyword: 'axis', officialDomains: ['axisbank.com'] },
  { keyword: 'paytm', officialDomains: ['paytm.com', 'paytmbank.com'] },
  { keyword: 'phonepe', officialDomains: ['phonepe.com'] },
  { keyword: 'rbi', officialDomains: ['rbi.org.in'] },
  { keyword: 'uidai', officialDomains: ['uidai.gov.in'] },
  { keyword: 'aadhaar', officialDomains: ['uidai.gov.in'] },
  { keyword: 'incometax', officialDomains: ['incometax.gov.in', 'incometaxindia.gov.in'] },
  { keyword: 'epfo', officialDomains: ['epfindia.gov.in'] },
  { keyword: 'fedex', officialDomains: ['fedex.com'] },
  { keyword: 'indiapost', officialDomains: ['indiapost.gov.in'] },
];

const OFFICIAL_SAFE_HOST_SUFFIXES = [
  'sbi.co.in',
  'onlinesbi.sbi',
  'sbicard.com',
  'hdfcbank.com',
  'icicibank.com',
  'axisbank.com',
  'paytm.com',
  'phonepe.com',
  'rbi.org.in',
  'gov.in',
  'nic.in',
  'fedex.com',
];

function hostMatchesDomain(hostname: string, domain: string): boolean {
  const cleanHost = hostname.toLowerCase().replace(/\.$/, '');
  const cleanDomain = domain.toLowerCase();
  return cleanHost === cleanDomain || cleanHost.endsWith(`.${cleanDomain}`);
}

function isPrivateOrReservedIp(ip: string): boolean {
  const clean = ip.replace(/^\[|\]$/g, '').split('%')[0].toLowerCase();
  if (clean.startsWith('::ffff:')) {
    const v4Part = clean.slice(7);
    if (net.isIPv4(v4Part)) return isPrivateOrReservedIp(v4Part);
  }

  if (net.isIPv4(clean)) {
    const parts = clean.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }

  if (net.isIPv6(clean)) {
    if (clean === '::' || clean === '::1') return true;
    if (clean.startsWith('fc') || clean.startsWith('fd')) return true;
    if (
      clean.startsWith('fe8') ||
      clean.startsWith('fe9') ||
      clean.startsWith('fea') ||
      clean.startsWith('feb')
    ) {
      return true;
    }
    return false;
  }

  return true;
}

async function assertPublicHttpTarget(
  urlObj: URL
): Promise<{ allowed: boolean; reason?: string }> {
  const host = urlObj.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) {
    return { allowed: false, reason: 'No hostname was found in this URL.' };
  }
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return {
      allowed: false,
      reason: 'Internal, loopback, or private network addresses cannot be inspected.',
    };
  }
  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      return {
        allowed: false,
        reason: 'Internal, loopback, or private IP addresses cannot be inspected.',
      };
    }
    return { allowed: true };
  }

  try {
    const records = await dns.lookup(host, { all: true });
    if (!records || records.length === 0) {
      return { allowed: true };
    }
    for (const rec of records) {
      if (isPrivateOrReservedIp(rec.address)) {
        return {
          allowed: false,
          reason: 'This domain resolves to a private or internal IP address and cannot be fetched.',
        };
      }
    }
  } catch {
    // Non-resolving or offline domain still undergoes structural & AI inspection safely
  }
  return { allowed: true };
}

function inspectUrlStructure(parsedUrl: URL): {
  indicators: LinkInspectionIndicator[];
  hostname: string;
} {
  const indicators: LinkInspectionIndicator[] = [];
  const scheme = parsedUrl.protocol.replace(':', '').toLowerCase();
  const hostname = parsedUrl.hostname.toLowerCase();
  const fullLower = parsedUrl.href.toLowerCase();

  if (scheme === 'upi') {
    const payeeName = parsedUrl.searchParams.get('pn') || 'Unknown payee';
    const pa = parsedUrl.searchParams.get('pa') || 'Unknown UPI ID';
    const amount = parsedUrl.searchParams.get('am');
    indicators.push({
      label: 'UPI Payment Request URI',
      severity: 'High',
      detail: `This QR code/link opens a UPI payment request to "${pa}" (${payeeName})${
        amount ? ` for amount ₹${amount}` : ''
      }. Remember: scanning a UPI QR code sends money out — you never scan a QR or enter your UPI PIN to receive money.`,
    });
    return { indicators, hostname: pa };
  }

  if (scheme === 'http') {
    indicators.push({
      label: 'Unencrypted HTTP Connection',
      severity: 'Moderate',
      detail:
        'This link uses http:// instead of encrypted https://. Legitimate banks and government portals require HTTPS.',
    });
  }

  if (parsedUrl.username || parsedUrl.password || parsedUrl.href.includes('@')) {
    indicators.push({
      label: 'Deceptive "@" Symbol in URL',
      severity: 'High',
      detail:
        'The "@" symbol in a web address can hide the real destination website after the "@" sign.',
    });
  }

  if (net.isIP(hostname.replace(/^\[|\]$/g, ''))) {
    indicators.push({
      label: 'Raw IP Address Hostname',
      severity: 'High',
      detail: `The link points directly to a numeric IP address (${hostname}) instead of an official domain name.`,
    });
  }

  if (hostname.includes('xn--')) {
    indicators.push({
      label: 'Punycode / Lookalike Domain Encoding',
      severity: 'High',
      detail:
        'The hostname uses "xn--" internationalized encoding, which scammers sometimes use to mimic trusted letters.',
    });
  }

  if (SHORTENER_DOMAINS.has(hostname)) {
    indicators.push({
      label: 'Shortened Link Hiding Final Destination',
      severity: 'Moderate',
      detail: `"${hostname}" masks where the link actually leads. Always verify the expanded destination before visiting.`,
    });
  }

  const labels = hostname.split('.').filter(Boolean);
  const tld = labels[labels.length - 1] || '';
  if (SUSPICIOUS_TLDS.has(tld)) {
    indicators.push({
      label: `High-Risk or Unusual Top-Level Domain (.${tld})`,
      severity: 'Moderate',
      detail: `Official Indian banks and government portals rarely operate primary login or KYC pages on .${tld} domains.`,
    });
  }

  if (labels.length >= 4) {
    indicators.push({
      label: 'Deeply Nested Subdomains',
      severity: 'Moderate',
      detail: `The hostname contains ${labels.length} dot-separated parts (${hostname}), a common trick to put a trusted brand name on the left while hosting elsewhere.`,
    });
  }

  const isKnownOfficial = OFFICIAL_SAFE_HOST_SUFFIXES.some((d) =>
    hostMatchesDomain(hostname, d)
  );
  if (!isKnownOfficial) {
    for (const brand of BRAND_LOOKALIKE_KEYWORDS) {
      if (
        hostname.includes(brand.keyword) &&
        !brand.officialDomains.some((d) => hostMatchesDomain(hostname, d))
      ) {
        indicators.push({
          label: `Possible Brand Impersonation ("${brand.keyword}")`,
          severity: 'High',
          detail: `The web address mentions "${brand.keyword}" but does not belong to an official domain (${brand.officialDomains.join(', ')}).`,
        });
        break;
      }
    }
  }

  const baitWords = ['kyc', 'verify', 'update', 'reactivate', 'reward', 'lottery', 'claim', 'refund', 'urgent'];
  const matchedBait = baitWords.filter((w) => fullLower.includes(w));
  if (matchedBait.length >= 2 || (!isKnownOfficial && matchedBait.length >= 1 && (matchedBait.includes('kyc') || matchedBait.includes('lottery')))) {
    indicators.push({
      label: 'High-Risk Action Keywords in URL',
      severity: 'Moderate',
      detail: `The URL contains scam-associated keywords (${matchedBait.join(', ')}) outside an official portal.`,
    });
  }

  return { indicators, hostname };
}

async function safelyInspectRedirects(initialUrl: URL): Promise<string[]> {
  const chain: string[] = [initialUrl.href];
  let current = initialUrl;

  for (let hop = 0; hop < 3; hop++) {
    const check = await assertPublicHttpTarget(current);
    if (!check.allowed) break;

    try {
      const response = await fetch(current.href, {
        method: 'HEAD',
        redirect: 'manual',
        signal: AbortSignal.timeout(3500),
        headers: { 'User-Agent': 'ScamSathi-SafeLinkInspector/1.0' },
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) break;
        const nextUrl = new URL(location, current);
        if (nextUrl.protocol !== 'http:' && nextUrl.protocol !== 'https:') break;
        const nextPublicCheck = await assertPublicHttpTarget(nextUrl);
        if (!nextPublicCheck.allowed) break;
        if (!chain.includes(nextUrl.href)) {
          chain.push(nextUrl.href);
        }
        current = nextUrl;
      } else {
        break;
      }
    } catch {
      break;
    }
  }

  return chain;
}

const SIMULATION_TOPICS = [
  'Fake digital arrest call',
  'Fake bank KYC update',
  'Fake job offer',
  'Fake investment opportunity',
  'AI voice impersonation of a family member',
  'Fake courier delivery message',
  'UPI payment fraud',
] as const;

async function startServer() {
  const app = express();
  app.use('/api/transcribe', express.json({ limit: '25mb' }));
  app.use('/api/ocr-screenshot', express.json({ limit: '16mb' }));
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'scamsathi-ai' });
  });

  app.post('/api/analyze', async (req, res) => {
    const body = req.body as { message?: unknown; channel?: unknown };

    if (!body || typeof body.message !== 'string') {
      res.status(400).json({
        error: 'Please enter the suspicious message, email, or call transcript to analyze.',
      });
      return;
    }

    const trimmedMessage = body.message.trim();
    if (trimmedMessage.length === 0) {
      res.status(400).json({
        error: 'The message box is empty. Paste a suspicious SMS, WhatsApp text, email, or call transcript first.',
      });
      return;
    }

    if (trimmedMessage.length < MIN_MESSAGE_LENGTH) {
      res.status(400).json({
        error: `Please enter at least ${MIN_MESSAGE_LENGTH} characters so ScamSathi AI has enough context to evaluate the message.`,
      });
      return;
    }

    if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
      res.status(400).json({
        error: `Message is too long (${trimmedMessage.length.toLocaleString()} characters). Please keep submissions under ${MAX_MESSAGE_LENGTH.toLocaleString()} characters.`,
      });
      return;
    }

    const rawChannel = typeof body.channel === 'string' ? body.channel : 'sms';
    const channel: MessageChannel = VALID_CHANNELS.has(rawChannel as MessageChannel)
      ? (rawChannel as MessageChannel)
      : 'sms';

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'Gemini AI key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    try {
      const analysis = await analyzeWithRetry(ai, trimmedMessage, channel);
      res.json(analysis);
    } catch (error) {
      const mapped = extractGeminiError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/safe-reply', async (req, res) => {
    const body = req.body as {
      message?: unknown;
      channel?: unknown;
      riskLevel?: unknown;
      scamCategory?: unknown;
      executiveSummary?: unknown;
      tone?: unknown;
    };

    if (!body || typeof body.message !== 'string' || body.message.trim().length < MIN_MESSAGE_LENGTH) {
      res.status(400).json({ error: 'Original message context is required to generate a safe reply.' });
      return;
    }

    const trimmedMessage = body.message.trim().slice(0, MAX_MESSAGE_LENGTH);
    const rawChannel = typeof body.channel === 'string' ? body.channel : 'sms';
    const channel: MessageChannel = VALID_CHANNELS.has(rawChannel as MessageChannel)
      ? (rawChannel as MessageChannel)
      : 'sms';

    const riskLevel = typeof body.riskLevel === 'string' ? body.riskLevel : 'INSUFFICIENT INFORMATION';
    const scamCategory = typeof body.scamCategory === 'string' ? body.scamCategory : 'Unknown';
    const executiveSummary = typeof body.executiveSummary === 'string' ? body.executiveSummary : '';
    const tone = body.tone === 'minimal' ? 'minimal disengagement' : 'polite but firm';

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'Gemini AI key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const prompt = `Channel: ${CHANNEL_LABELS[channel]}
Risk Assessment: ${riskLevel}
Category: ${scamCategory}
Analysis Summary: ${executiveSummary}
Requested Style: ${tone}

Original User Message:
"""
${trimmedMessage}
"""

Generate a fresh, context-aware Safe Reply Generator response JSON grounded in the analysis and original message above. Follow all safety rules:
- Short, polite, firm wording tailored to the exact situation.
- Never reveal personal info, OTPs, passwords, bank details, or agree to payments.
- Never encourage arguing or revealing that the user is investigating or suspects a scam.
- For HIGH RISK, recommend not replying and blocking/reporting when appropriate, and mark isOptional: true.
- For LOW RISK or INSUFFICIENT INFORMATION, explain that no reply may be necessary and recommend independent verification.`;

    try {
      const attempts: Array<{ model: string; thinkingLevel?: ThinkingLevel }> = [
        { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
        { model: 'gemini-3.1-flash-lite' },
      ];
      let lastErr: unknown;
      for (let i = 0; i < attempts.length; i++) {
        const attempt = attempts[i];
        try {
          const response = await ai.models.generateContent({
            model: attempt.model,
            contents: prompt,
            config: {
              systemInstruction: SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: ANALYSIS_RESPONSE_SCHEMA.properties.safeReplyGenerator,
              ...(attempt.thinkingLevel
                ? { thinkingConfig: { thinkingLevel: attempt.thinkingLevel } }
                : {}),
            },
          });

          const responseText = (response.text ?? '').trim();
          if (!responseText) {
            throw new Error('Empty response received from Gemini model.');
          }
          const parsed = JSON.parse(responseText) as SafeReplyGeneratorData;
          res.json(parsed);
          return;
        } catch (err) {
          lastErr = err;
          const errObj = err as { status?: number; code?: number; message?: string };
          const status = errObj?.status || errObj?.code;
          const msg = errObj?.message || '';
          const isTransient =
            status === 429 ||
            status === 503 ||
            status === 500 ||
            msg.includes('RESOURCE_EXHAUSTED') ||
            msg.includes('503') ||
            msg.includes('UNAVAILABLE');
          if (i < attempts.length - 1 && isTransient) {
            await new Promise((resolve) => setTimeout(resolve, 750));
            continue;
          }
          throw err;
        }
      }
      throw lastErr;
    } catch (error) {
      const mapped = extractGeminiError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/transcribe', async (req, res) => {
    const body = req.body as { audioBase64?: unknown; mimeType?: unknown; mode?: unknown };

    if (!body || typeof body.audioBase64 !== 'string' || body.audioBase64.trim().length < 32) {
      res.status(400).json({ error: 'No audio data was provided for transcription.' });
      return;
    }

    const cleanBase64 = body.audioBase64.replace(/^data:[^;]+;base64,/, '').trim();
    if (cleanBase64.length > MAX_AUDIO_BASE64_LENGTH) {
      res.status(400).json({
        error: 'Audio file is too large. Please use an audio recording or file under 15 MB.',
      });
      return;
    }

    const mimeType = normalizeAudioMimeType(body.mimeType);
    if (!mimeType) {
      res.status(400).json({
        error:
          'Unsupported audio format. Please use MP3, WAV, WebM, OGG, M4A, MP4, AAC, or FLAC audio.',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'Gemini AI key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const transcribeAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const isLive = body.mode === 'live';
    const transcribePrompt = isLive
      ? 'Transcribe only the clearly spoken words in this short phone speakerphone audio segment. Preserve Hindi/English words cleanly in readable Latin or original script. If there is only silence, static, or background noise with no clear spoken words, respond with exactly [NO_SPEECH]. Do not add commentary.'
      : 'Transcribe all spoken words in this audio message accurately. Preserve Hindi/English words cleanly in readable script. If there is no intelligible speech, respond with exactly [NO_SPEECH]. Do not add commentary or analysis.';

    try {
      let transcriptText = '';
      const modelsToTry = ['gemini-3.5-transcribe', 'gemini-4-hydrogen'];
      let lastErr: unknown;

      for (let i = 0; i < modelsToTry.length; i++) {
        const modelName = modelsToTry[i];
        try {
          const response = await transcribeAi.models.generateContent({
            model: modelName,
            contents: {
              parts: [
                {
                  inlineData: {
                    mimeType,
                    data: cleanBase64,
                  },
                },
                { text: transcribePrompt },
              ],
            },
          });
          transcriptText = (response.text ?? '').trim();
          lastErr = null;
          break;
        } catch (err) {
          lastErr = err;
          const errObj = err as { status?: number; code?: number; message?: string };
          const status = errObj?.status || errObj?.code;
          const msg = errObj?.message || '';
          const shouldFallback =
            status === 404 ||
            status === 429 ||
            status === 503 ||
            status === 500 ||
            msg.includes('NOT_FOUND') ||
            msg.includes('RESOURCE_EXHAUSTED') ||
            msg.includes('503') ||
            msg.includes('UNAVAILABLE');
          if (i < modelsToTry.length - 1 && shouldFallback) {
            await new Promise((resolve) => setTimeout(resolve, 600));
            continue;
          }
          throw err;
        }
      }
      if (lastErr) throw lastErr;

      const noSpeech =
        !transcriptText ||
        transcriptText === '[NO_SPEECH]' ||
        transcriptText.toUpperCase().includes('[NO_SPEECH]');

      res.json({
        transcript: noSpeech ? '' : transcriptText,
        hasSpeech: !noSpeech,
      });
    } catch (error) {
      const mapped = extractGeminiError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/live-analyze', async (req, res) => {
    const body = req.body as {
      transcript?: unknown;
      latestSegment?: unknown;
      existingAlertTitles?: unknown;
    };

    if (!body || typeof body.transcript !== 'string' || body.transcript.trim().length < 8) {
      res.status(400).json({ error: 'Live transcript is too short to analyze yet.' });
      return;
    }

    const transcript = body.transcript.trim().slice(-8000);
    const latestSegment =
      typeof body.latestSegment === 'string' ? body.latestSegment.trim().slice(0, 1500) : transcript;
    const existingAlertTitles = Array.isArray(body.existingAlertTitles)
      ? body.existingAlertTitles.filter((t): t is string => typeof t === 'string').slice(0, 20)
      : [];

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'Gemini AI key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const liveSystemInstruction = `You are ScamSathi AI Live Call Safety Mode, evaluating real-time speakerphone call transcripts for immediate scam risks.

Evaluate the call transcript for:
- Fake police, CBI, ED, RBI, TRAI, or government officer impersonation
- Digital arrest threats or keeping the victim on continuous video/voice call
- Bank account blocking and KYC threats
- Requests for OTP, UPI PIN, ATM PIN, passwords, or bank/personal details
- Requests to transfer money or pay verification/clearance fees
- Urgency, intimidation, and secrecy ("don't tell family", "don't disconnect")
- Remote-access application installation requests (AnyDesk, TeamViewer, QuickSupport, RustDesk)
- Emotional manipulation and family emergency fraud

Rules:
- riskLevel MUST be exactly one of: "LOW", "MEDIUM", "HIGH", "INSUFFICIENT INFORMATION".
- NEVER delay a HIGH risk warning when an urgent threat, arrest claim, OTP/PIN ask, remote-access request, or money transfer demand appears.
- Copy "suspiciousPhrases" and "triggerPhrase" verbatim from the transcript. Never invent phrases.
- Do NOT emit duplicate alerts in "newAlerts" if the same warning is already listed in Existing Alerts.
- Keep "reason" and "action" short, calm, and actionable (1-2 plain sentences).`;

    const prompt = `Full Live Call Transcript So Far:
"""
${transcript}
"""

Most Recent Speech Segment:
"""
${latestSegment}
"""

Existing Alerts Already Shown (do not duplicate these):
${existingAlertTitles.length > 0 ? existingAlertTitles.map((t) => `- ${t}`).join('\n') : 'None yet'}

Return the live risk JSON assessment.`;

    try {
      const attempts: Array<{ model: string; thinkingLevel?: ThinkingLevel }> = [
        { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
        { model: 'gemini-3.1-flash-lite' },
      ];

      let parsed: LiveCallAnalysisResult | null = null;
      let lastErr: unknown;

      for (let i = 0; i < attempts.length; i++) {
        const attempt = attempts[i];
        try {
          const response = await ai.models.generateContent({
            model: attempt.model,
            contents: prompt,
            config: {
              systemInstruction: liveSystemInstruction,
              responseMimeType: 'application/json',
              responseSchema: LIVE_CALL_RESPONSE_SCHEMA,
              ...(attempt.thinkingLevel
                ? { thinkingConfig: { thinkingLevel: attempt.thinkingLevel } }
                : {}),
            },
          });

          const responseText = (response.text ?? '').trim();
          if (!responseText) {
            throw new Error('Empty response received from Gemini model.');
          }
          parsed = JSON.parse(responseText) as LiveCallAnalysisResult;
          break;
        } catch (err) {
          lastErr = err;
          const errObj = err as { status?: number; code?: number; message?: string };
          const status = errObj?.status || errObj?.code;
          const msg = errObj?.message || '';
          const isTransient =
            status === 429 ||
            status === 503 ||
            status === 500 ||
            msg.includes('RESOURCE_EXHAUSTED') ||
            msg.includes('503') ||
            msg.includes('UNAVAILABLE');
          if (i < attempts.length - 1 && isTransient) {
            await new Promise((resolve) => setTimeout(resolve, 750));
            continue;
          }
          throw err;
        }
      }

      if (!parsed) throw lastErr;

      const validLiveLevels = new Set(['LOW', 'MEDIUM', 'HIGH', 'INSUFFICIENT INFORMATION']);
      const normalizedTranscript = normalizeWhitespace(transcript);

      const groundedPhrases = Array.isArray(parsed.suspiciousPhrases)
        ? parsed.suspiciousPhrases.filter((p) => {
            if (typeof p !== 'string' || p.trim().length < 3) return false;
            return normalizedTranscript.includes(normalizeWhitespace(p));
          })
        : [];

      const safeAlerts = Array.isArray(parsed.newAlerts)
        ? parsed.newAlerts.filter((a) => {
            if (!a || typeof a.title !== 'string' || typeof a.triggerPhrase !== 'string') return false;
            return (
              a.triggerPhrase.trim().length >= 3 &&
              normalizedTranscript.includes(normalizeWhitespace(a.triggerPhrase))
            );
          })
        : [];

      res.json({
        riskLevel: validLiveLevels.has(parsed.riskLevel)
          ? parsed.riskLevel
          : 'INSUFFICIENT INFORMATION',
        suspiciousPhrases: groundedPhrases,
        manipulationTactics: Array.isArray(parsed.manipulationTactics)
          ? parsed.manipulationTactics
          : [],
        recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
        newAlerts: safeAlerts.map((a) => ({
          ...a,
          severity: a.severity === 'HIGH' ? 'HIGH' : 'MEDIUM',
        })),
      } satisfies LiveCallAnalysisResult);
    } catch (error) {
      const mapped = extractGeminiError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/ocr-screenshot', async (req, res) => {
    const body = req.body as { imageBase64?: unknown; mimeType?: unknown };

    if (!body || typeof body.imageBase64 !== 'string' || body.imageBase64.trim().length < 32) {
      res.status(400).json({ error: 'Please upload a valid screenshot image first.' });
      return;
    }

    const cleanBase64 = body.imageBase64.replace(/^data:[^;]+;base64,/, '').trim();
    if (cleanBase64.length > MAX_IMAGE_BASE64_LENGTH) {
      res.status(400).json({
        error: 'Screenshot file is too large. Please upload an image under 10 MB.',
      });
      return;
    }

    const mimeType = normalizeImageMimeType(body.mimeType);
    if (!mimeType) {
      res.status(400).json({
        error: 'Unsupported image format. Please upload a JPG, JPEG, PNG, or WEBP screenshot.',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'Gemini AI key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });

    const ocrPrompt =
      'Extract all readable text visible in this screenshot accurately (including sender names, headers, chat bubbles, SMS text, email text, UPI IDs, amounts, links, and warning banners). Output ONLY the extracted readable text verbatim in clean reading order without adding commentary, translation, or scam analysis. If no readable text exists in the image, respond with exactly [NO_TEXT_FOUND].';

    try {
      const attempts: Array<{ model: string; thinkingLevel?: ThinkingLevel }> = [
        { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
        { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
        { model: 'gemini-3.1-flash-lite' },
      ];

      let extractedRaw = '';
      let lastErr: unknown;

      for (let i = 0; i < attempts.length; i++) {
        const attempt = attempts[i];
        try {
          const response = await ai.models.generateContent({
            model: attempt.model,
            contents: {
              parts: [
                {
                  inlineData: {
                    mimeType,
                    data: cleanBase64,
                  },
                },
                { text: ocrPrompt },
              ],
            },
            config: attempt.thinkingLevel
              ? { thinkingConfig: { thinkingLevel: attempt.thinkingLevel } }
              : undefined,
          });
          extractedRaw = (response.text ?? '').trim();
          lastErr = null;
          break;
        } catch (err) {
          lastErr = err;
          const errObj = err as { status?: number; code?: number; message?: string };
          const status = errObj?.status || errObj?.code;
          const msg = errObj?.message || '';
          const isTransient =
            status === 429 ||
            status === 503 ||
            status === 500 ||
            msg.includes('RESOURCE_EXHAUSTED') ||
            msg.includes('503') ||
            msg.includes('UNAVAILABLE');
          if (i < attempts.length - 1 && isTransient) {
            await new Promise((resolve) => setTimeout(resolve, 750 * (i + 1)));
            continue;
          }
          throw err;
        }
      }

      if (lastErr) throw lastErr;

      const noText =
        !extractedRaw ||
        extractedRaw === '[NO_TEXT_FOUND]' ||
        extractedRaw.toUpperCase().includes('[NO_TEXT_FOUND]');

      res.json({
        extractedText: noText ? '' : extractedRaw,
        hasText: !noText,
      });
    } catch (error) {
      const mapped = extractGeminiError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/inspect-link', async (req, res) => {
    const body = req.body as { input?: unknown; sourceType?: unknown };
    if (!body || typeof body.input !== 'string' || !body.input.trim()) {
      res.status(400).json({ error: 'Please paste a URL or upload a QR code first.' });
      return;
    }

    const rawInput = body.input.trim();
    if (rawInput.length > 2048) {
      res.status(400).json({ error: 'Link is too long to inspect (maximum 2,048 characters).' });
      return;
    }

    const lowerInput = rawInput.toLowerCase();
    if (
      lowerInput.startsWith('javascript:') ||
      lowerInput.startsWith('data:') ||
      lowerInput.startsWith('vbscript:') ||
      lowerInput.startsWith('file:')
    ) {
      res.status(400).json({
        error: 'Dangerous script or local file URI schemes are blocked and cannot be opened or inspected as websites.',
      });
      return;
    }

    let normalizedInput = rawInput;
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(rawInput)) {
      if (!rawInput.includes('.') || /\s/.test(rawInput)) {
        res.status(400).json({
          error: 'Please enter a valid web link (for example, https://example.com) or a UPI QR payload.',
        });
        return;
      }
      normalizedInput = `https://${rawInput}`;
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(normalizedInput);
    } catch {
      res.status(400).json({
        error: 'Could not parse this link. Please check the URL formatting and try again.',
      });
      return;
    }

    const scheme = parsedUrl.protocol.replace(':', '').toLowerCase();
    if (scheme !== 'http' && scheme !== 'https' && scheme !== 'upi') {
      res.status(400).json({
        error: `Unsupported URI scheme "${scheme}:". Only http://, https://, and upi:// destinations are supported.`,
      });
      return;
    }

    const sourceType: 'url' | 'qr_code' = body.sourceType === 'qr_code' ? 'qr_code' : 'url';

    if (scheme === 'http' || scheme === 'https') {
      const publicCheck = await assertPublicHttpTarget(parsedUrl);
      if (!publicCheck.allowed) {
        res.status(400).json({
          error:
            publicCheck.reason ||
            'Internal, loopback, or private network addresses cannot be inspected.',
        });
        return;
      }
    }

    const { indicators: structuralIndicators, hostname } = inspectUrlStructure(parsedUrl);
    const redirectChain =
      scheme === 'http' || scheme === 'https'
        ? await safelyInspectRedirects(parsedUrl)
        : [parsedUrl.href];

    if (redirectChain.length > 1) {
      const finalUrlObj = new URL(redirectChain[redirectChain.length - 1]);
      if (finalUrlObj.hostname.toLowerCase() !== parsedUrl.hostname.toLowerCase()) {
        structuralIndicators.push({
          label: 'Cross-Domain Redirect Detected',
          severity: 'Moderate',
          detail: `This link redirects from "${parsedUrl.hostname}" to "${finalUrlObj.hostname}".`,
        });
        const finalStructure = inspectUrlStructure(finalUrlObj);
        for (const extraInd of finalStructure.indicators) {
          if (!structuralIndicators.some((existing) => existing.label === extraInd.label)) {
            structuralIndicators.push(extraInd);
          }
        }
      }
    }

    // Optional Google Safe Browsing lookup ONLY if configured
    const safeBrowsingKey = process.env.GOOGLE_SAFE_BROWSING_API_KEY?.trim();
    let confirmedMalicious = false;
    let threatIntelStatus =
      'External threat-intelligence lookup is not configured (optional GOOGLE_SAFE_BROWSING_API_KEY not set). Result is based on URL structure, redirect inspection, and AI analysis.';

    if (safeBrowsingKey && (scheme === 'http' || scheme === 'https')) {
      try {
        const sbRes = await fetch(
          `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(safeBrowsingKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout(4000),
            body: JSON.stringify({
              client: { clientId: 'scamsathi-ai', clientVersion: '1.0.0' },
              threatInfo: {
                threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'],
                platformTypes: ['ANY_PLATFORM'],
                threatEntryTypes: ['URL'],
                threatEntries: redirectChain.map((url) => ({ url })),
              },
            }),
          }
        );
        if (sbRes.ok) {
          const sbJson = (await sbRes.json()) as { matches?: Array<{ threatType?: string }> };
          if (Array.isArray(sbJson.matches) && sbJson.matches.length > 0) {
            confirmedMalicious = true;
            const threatTypes = Array.from(
              new Set(sbJson.matches.map((m) => m.threatType || 'THREAT'))
            ).join(', ');
            threatIntelStatus = `Confirmed threat match returned by Google Safe Browsing (${threatTypes}).`;
            structuralIndicators.unshift({
              label: 'Confirmed Malicious Threat Database Match',
              severity: 'High',
              detail: `Google Safe Browsing flagged this destination under: ${threatTypes}.`,
            });
          } else {
            threatIntelStatus =
              'Checked via Google Safe Browsing API: no listed threat match found. Absence of a listing does not guarantee the destination is safe.';
          }
        } else {
          threatIntelStatus =
            'Google Safe Browsing lookup could not be completed right now; assessment relies on structural, redirect, and AI checks.';
        }
      } catch {
        threatIntelStatus =
          'Google Safe Browsing lookup timed out; assessment relies on structural, redirect, and AI checks.';
      }
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'Gemini AI key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const linkSchema = {
      type: Type.OBJECT,
      properties: {
        riskLevel: {
          type: Type.STRING,
          description:
            'Must be one of: "HIGH RISK", "MEDIUM RISK", "LOW RISK", "INSUFFICIENT INFORMATION".',
        },
        explanation: {
          type: Type.STRING,
          description:
            '2-3 calm, simple-English sentences explaining what was found, distinguishing suspicious structural indicators from confirmed malicious threats, and never guaranteeing a website is safe just because no indicator was detected.',
        },
        recommendedSteps: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '3-4 clear, practical safety steps for the user.',
        },
      },
      required: ['riskLevel', 'explanation', 'recommendedSteps'],
    };

    const linkPrompt = `Inspect this ${sourceType === 'qr_code' ? 'QR code decoded destination' : 'submitted link'}:
Destination: ${parsedUrl.href}
Protocol Scheme: ${scheme}
Hostname / Payee: ${hostname}
Observed Redirect Chain: ${redirectChain.join(' -> ')}
Threat Intelligence Status: ${threatIntelStatus}
Confirmed Malicious Flag: ${confirmedMalicious}
Structural Indicators Detected:
${
  structuralIndicators.length > 0
    ? structuralIndicators.map((ind) => `- [${ind.severity}] ${ind.label}: ${ind.detail}`).join('\n')
    : '- None detected from URL structure alone.'
}

Rules:
- Clearly distinguish suspicious structural indicators from confirmed malicious URLs.
- NEVER state or guarantee that a website is completely safe just because no structural indicator or Safe Browsing match was found.
- If scheme is "upi", emphasize that scanning a QR or clicking a UPI collect/pay link sends money — you never scan a QR to receive money — and assign at least MEDIUM RISK (or HIGH RISK if suspicious).
- Use simple, non-technical English.`;

    try {
      const attempts: Array<{ model: string; thinkingLevel?: ThinkingLevel }> = [
        { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
        { model: 'gemini-3.1-flash-lite' },
      ];

      let aiVerdict: {
        riskLevel: LinkInspectionResult['riskLevel'];
        explanation: string;
        recommendedSteps: string[];
      } | null = null;
      let lastErr: unknown;

      for (let i = 0; i < attempts.length; i++) {
        const attempt = attempts[i];
        try {
          const response = await ai.models.generateContent({
            model: attempt.model,
            contents: linkPrompt,
            config: {
              responseMimeType: 'application/json',
              responseSchema: linkSchema,
              ...(attempt.thinkingLevel
                ? { thinkingConfig: { thinkingLevel: attempt.thinkingLevel } }
                : {}),
            },
          });
          const text = (response.text ?? '').trim();
          if (!text) throw new Error('Empty response received from Gemini model.');
          aiVerdict = JSON.parse(text);
          break;
        } catch (err) {
          lastErr = err;
          const errObj = err as { status?: number; code?: number; message?: string };
          const status = errObj?.status || errObj?.code;
          const msg = errObj?.message || '';
          const isTransient =
            status === 429 ||
            status === 503 ||
            status === 500 ||
            msg.includes('RESOURCE_EXHAUSTED') ||
            msg.includes('503') ||
            msg.includes('UNAVAILABLE');
          if (i < attempts.length - 1 && isTransient) {
            await new Promise((resolve) => setTimeout(resolve, 750));
            continue;
          }
          throw err;
        }
      }

      if (!aiVerdict) throw lastErr;

      const validRiskLevels = new Set([
        'HIGH RISK',
        'MEDIUM RISK',
        'LOW RISK',
        'INSUFFICIENT INFORMATION',
      ]);

      let finalRiskLevel = validRiskLevels.has(aiVerdict.riskLevel)
        ? aiVerdict.riskLevel
        : 'INSUFFICIENT INFORMATION';
      if (confirmedMalicious) {
        finalRiskLevel = 'HIGH RISK';
      }

      const payload: LinkInspectionResult = {
        destination: parsedUrl.href,
        sourceType,
        scheme,
        hostname,
        riskLevel: finalRiskLevel,
        confirmedMalicious,
        threatIntelStatus,
        redirectChain,
        suspiciousIndicators: structuralIndicators,
        explanation: aiVerdict.explanation,
        recommendedSteps: Array.isArray(aiVerdict.recommendedSteps)
          ? aiVerdict.recommendedSteps
          : [
              'Do not enter passwords, OTPs, or UPI PINs from unexpected links or QR codes.',
              'Type official bank or government website addresses manually in your browser.',
            ],
      };

      res.json(payload);
    } catch (error) {
      const mapped = extractGeminiError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/simulation', async (req, res) => {
    const body = req.body as {
      difficulty?: unknown;
      topic?: unknown;
      excludeTopics?: unknown;
    };

    const difficulty: SimulationDifficulty =
      body?.difficulty === 'advanced' ? 'advanced' : 'beginner';

    const requestedTopic =
      typeof body?.topic === 'string' && body.topic.trim() ? body.topic.trim() : null;
    const excludeSet = new Set(
      Array.isArray(body?.excludeTopics)
        ? body.excludeTopics.filter((t): t is string => typeof t === 'string')
        : []
    );

    const remainingTopics = SIMULATION_TOPICS.filter((t) => !excludeSet.has(t));
    const pool = remainingTopics.length > 0 ? remainingTopics : [...SIMULATION_TOPICS];
    const chosenTopic =
      requestedTopic || pool[Math.floor(Math.random() * pool.length)];

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'Gemini AI key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const simulationSchema = {
      type: Type.OBJECT,
      properties: {
        topic: { type: Type.STRING },
        channel: {
          type: Type.STRING,
          description: 'e.g., Phone Call, WhatsApp Message, SMS, Email, or Video Call',
        },
        senderDisplay: {
          type: Type.STRING,
          description: 'Fictional sender label such as "+91-9XXXX-XXXXX (Claiming: Bank KYC Desk)" — never real personal numbers.',
        },
        messageText: {
          type: Type.STRING,
          description: 'Realistic 2-4 sentence fictional scam scenario presented to the trainee.',
        },
        manipulationTechnique: {
          type: Type.STRING,
          description: 'Primary psychological manipulation technique being tested.',
        },
        safetyTip: {
          type: Type.STRING,
          description: 'One practical, memorable safety rule to share with family members.',
        },
        options: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              label: { type: Type.STRING },
              isSafe: { type: Type.BOOLEAN },
              feedback: {
                type: Type.STRING,
                description: 'Immediate 1-2 sentence explanation of why this choice is safe or risky.',
              },
            },
            required: ['label', 'isSafe', 'feedback'],
          },
        },
      },
      required: [
        'topic',
        'channel',
        'senderDisplay',
        'messageText',
        'manipulationTechnique',
        'safetyTip',
        'options',
      ],
    };

    const simPrompt = `Generate an interactive fictional Scam Awareness Training scenario for ScamSathi AI.
Topic: ${chosenTopic}
Difficulty Level: ${difficulty.toUpperCase()} (${
      difficulty === 'beginner'
        ? 'clear warning signs suitable for first-time learners and elderly family members'
        : 'more subtle, realistic social engineering with fewer obvious typos or mixed plausible details'
    })

Requirements:
- Keep ALL names, IDs, phone numbers (use masked placeholders like +91-9XXXX-00123), and links strictly fictional (e.g., fake-example-portal.invalid).
- Provide exactly 4 distinct response options: 1 clearly safest best-practice response (isSafe: true) and 3 realistic risky/unsafe responses (isSafe: false) that people commonly fall for.
- Explain clearly in simple English why each choice is safe or unsafe.
- Never repeat real user personal data.`;

    try {
      const attempts: Array<{ model: string; thinkingLevel?: ThinkingLevel }> = [
        { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
        { model: 'gemini-3.1-flash-lite' },
      ];

      let parsed: Omit<SimulationScenario, 'id' | 'difficulty'> | null = null;
      let lastErr: unknown;

      for (let i = 0; i < attempts.length; i++) {
        const attempt = attempts[i];
        try {
          const response = await ai.models.generateContent({
            model: attempt.model,
            contents: simPrompt,
            config: {
              responseMimeType: 'application/json',
              responseSchema: simulationSchema,
              ...(attempt.thinkingLevel
                ? { thinkingConfig: { thinkingLevel: attempt.thinkingLevel } }
                : {}),
            },
          });
          const text = (response.text ?? '').trim();
          if (!text) throw new Error('Empty response received from Gemini model.');
          parsed = JSON.parse(text);
          break;
        } catch (err) {
          lastErr = err;
          const errObj = err as { status?: number; code?: number; message?: string };
          const status = errObj?.status || errObj?.code;
          const msg = errObj?.message || '';
          const isTransient =
            status === 429 ||
            status === 503 ||
            status === 500 ||
            msg.includes('RESOURCE_EXHAUSTED') ||
            msg.includes('503') ||
            msg.includes('UNAVAILABLE');
          if (i < attempts.length - 1 && isTransient) {
            await new Promise((resolve) => setTimeout(resolve, 750));
            continue;
          }
          throw err;
        }
      }

      if (!parsed) throw lastErr;

      const options = Array.isArray(parsed.options) ? [...parsed.options].slice(0, 4) : [];
      for (let i = options.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [options[i], options[j]] = [options[j], options[i]];
      }

      const scenario: SimulationScenario = {
        id: `sim-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        topic: parsed.topic || chosenTopic,
        difficulty,
        channel: parsed.channel || 'WhatsApp Message',
        senderDisplay: parsed.senderDisplay || 'Unknown Sender',
        messageText: parsed.messageText,
        manipulationTechnique: parsed.manipulationTechnique,
        safetyTip: parsed.safetyTip,
        options,
      };

      res.json(scenario);
    } catch (error) {
      const mapped = extractGeminiError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ScamSathi AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ScamSathi AI server:', err instanceof Error ? err.message : err);
  process.exit(1);
});

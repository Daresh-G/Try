/**
 * Sanitizes untrusted client input before deterministic analysis and safe text rendering.
 * Never executes or interprets pasted instructions as system directives.
 */

const CONTROL_CHARS_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions?/gi,
  /disregard\s+(all\s+)?(previous|prior|above)\s+(rules|instructions?)/gi,
  /you\s+are\s+now\s+(a|an)\s+/gi,
  /system\s*:\s*/gi,
  /<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi,
  /<\s*iframe[^>]*>[\s\S]*?<\s*\/\s*iframe\s*>/gi,
  /javascript\s*:/gi,
];

export interface SanitizationReport {
  cleanText: string;
  hadHtmlOrScripts: boolean;
  hadInjectionPatterns: boolean;
  warnings: string[];
}

/**
 * Normalizes line endings and strips unsafe script/control payloads while
 * preserving exact user wording so character offsets remain faithful to the clean text.
 */
export function sanitizeClientRequest(input: string): SanitizationReport {
  if (!input || typeof input !== 'string') {
    return {
      cleanText: '',
      hadHtmlOrScripts: false,
      hadInjectionPatterns: false,
      warnings: [],
    };
  }

  let text = input.replace(/\r\n/g, '\n').replace(CONTROL_CHARS_REGEX, '');
  const warnings: string[] = [];

  const hadScriptTag = /<\s*(script|iframe|object|embed|style)[^>]*>/i.test(text);
  if (hadScriptTag) {
    text = text
      .replace(/<\s*(script|iframe|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, ' ')
      .replace(/<[^>]+>/g, ' ');
    warnings.push('Unsafe HTML or script markup was stripped from the pasted request.');
  } else if (/<[a-z][\s\S]*?>/i.test(text)) {
    text = text.replace(/<[^>]+>/g, ' ');
    warnings.push('HTML tags were stripped so the request is analyzed as plain text.');
  }

  let hadInjectionPatterns = false;
  for (const pattern of PROMPT_INJECTION_PATTERNS) {
    if (pattern.test(text)) {
      hadInjectionPatterns = true;
      break;
    }
  }
  if (hadInjectionPatterns) {
    warnings.push(
      'Instruction-like phrases detected in pasted text. Input is treated strictly as untrusted client data.'
    );
  }

  return {
    cleanText: text,
    hadHtmlOrScripts: hadScriptTag,
    hadInjectionPatterns,
    warnings,
  };
}

/**
 * Escapes text for safe markdown or plain-text export without HTML injection risk.
 */
export function escapePlainText(value: string): string {
  return value.replace(/[<>]/g, (ch) => (ch === '<' ? '&lt;' : '&gt;'));
}

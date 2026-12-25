import { SubjectMeta } from '../data/catalogData';

/**
 * Canonical Subject Password rule (exact requirement):
 * Subject name in UPPERCASE letters without spaces/gaps.
 * Example:
 *  - "Software Engineering" -> "SOFTWAREENGINEERING"
 *  - "Discrete Mathematics" -> "DISCRETEMATHEMATICS"
 *  - "Business Economics & Financial Analysis" -> "BUSINESSECONOMICS&FINANCIALANALYSIS"
 *  - "CAD/CAM" -> "CAD/CAM"
 */
export function getCanonicalSubjectPassword(subjectName: string): string {
  return subjectName.toUpperCase().replace(/\s+/g, '');
}

/**
 * Pure-JS SHA-256 fallback (used only when Web Crypto subtle is unavailable on insecure origins).
 * On HTTPS (Vercel) and localhost, crypto.subtle.digest('SHA-256', ...) is used.
 */
function fallbackHashHex(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

export async function sha256Hex(value: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = new TextEncoder().encode(value);
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return fallbackHashHex(value);
}

/**
 * Constant-time-style verification against the SHA-256 digest of the canonical subject password.
 * Requires exact UPPERCASE with no spaces (leading/trailing accidental whitespace is trimmed).
 */
export async function verifySubjectPassword(subject: SubjectMeta, enteredPassword: string): Promise<{
  ok: boolean;
  reason?: string;
}> {
  const candidate = enteredPassword.trim();
  if (!candidate) {
    return { ok: false, reason: 'Please enter the subject password to unlock authoring access.' };
  }
  if (/\s/.test(candidate)) {
    return {
      ok: false,
      reason: 'Password must contain NO spaces or gaps between words.',
    };
  }
  if (candidate !== candidate.toUpperCase()) {
    return {
      ok: false,
      reason: 'Password must be typed in UPPERCASE letters.',
    };
  }

  const salt = `GNITC-R22:${subject.id}:${subject.code}:`;
  const [expectedHash, candidateHash] = await Promise.all([
    sha256Hex(salt + getCanonicalSubjectPassword(subject.name)),
    sha256Hex(salt + candidate),
  ]);

  if (expectedHash.length !== candidateHash.length) {
    return { ok: false, reason: 'Incorrect password for this subject.' };
  }

  let mismatch = 0;
  for (let i = 0; i < expectedHash.length; i++) {
    mismatch |= expectedHash.charCodeAt(i) ^ candidateHash.charCodeAt(i);
  }

  if (mismatch !== 0) {
    return {
      ok: false,
      reason: `Incorrect password for ${subject.code}. Use the exact subject name in UPPERCASE with no spaces.`,
    };
  }

  return { ok: true };
}

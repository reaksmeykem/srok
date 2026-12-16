const KHMER_RANGE = /[ក-៿]/;

export function hasKhmerScript(text: string): boolean {
  return KHMER_RANGE.test(text);
}

export function khmerRatio(text: string): number {
  const letters = text.replace(/[^\p{L}]/gu, "");
  if (!letters) return 0;
  const khmer = letters.match(/[ក-៿]/gu)?.length ?? 0;
  return khmer / letters.length;
}

const KHMER_DIGITS: Record<string, string> = {
  "0": "០", "1": "១", "2": "២", "3": "៣", "4": "៤",
  "5": "៥", "6": "៦", "7": "៧", "8": "៨", "9": "៩",
};

export function toKhmerDigits(text: string): string {
  return text.replace(/[0-9]/g, (d) => KHMER_DIGITS[d] ?? d);
}

export const ZWSP = "\u200B";

const KHMER_LETTERS = /[ក-៿]/gu;

export function khmerLetterCount(text: string): number {
  return text.match(KHMER_LETTERS)?.length ?? 0;
}

// Literal whitespace between two Khmer characters renders as a visible gap;
// Khmer breaks phrases with ZWSP instead.
export function hasSpaceInsideKhmer(text: string): boolean {
  return /[ក-៿]\s+[ក-៿]/u.test(text);
}

export function hasZwsp(text: string): boolean {
  return text.includes(ZWSP);
}

export function hasMixedDigits(text: string): boolean {
  return /[0-9]/.test(text) && /[០-៩]/.test(text);
}

// Visual width: Khmer combining marks and coeng vowels sit on the base
// consonant, so they take no horizontal space.
export function visualLength(text: string): number {
  return text.replace(/\p{M}/gu, "").length;
}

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

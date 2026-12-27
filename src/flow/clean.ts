/** Tidies whatever the visitor typed. Returns null when nothing usable is left. */
export function clean(raw: string): string | null {
  const words = raw.normalize('NFC').replace(/[^\p{L}\p{M}\p{N}\s'-]/gu, ' ').split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word));
  if (!words.length) return null;
  return words.map((word) => word.charAt(0).toLocaleUpperCase() + word.slice(1).toLocaleLowerCase()).join(' ');
}

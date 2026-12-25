/** Tidies a pasted key: drops spaces, line breaks, invisible characters and quotes around it. */
export const tidyKey = (raw: string) => raw.replace(/[\s\u200b-\u200d\u2060\ufeff"'\u2018\u2019\u201c\u201d]/g, '');

/** Says what is wrong with a key without showing any of it, or null if it looks right. */
export function keyProblem(key: string) {
  const odd = [...new Set([...key].filter((c) => !/[A-Za-z0-9_-]/.test(c)))];
  if (key.startsWith('sk-ant-') && key.length >= 40 && !odd.length) return null;
  const codes = odd.map((c) => 'U+' + c.codePointAt(0)!.toString(16).padStart(4, '0')).slice(0, 5);
  return `length ${key.length}, starts with sk-ant-: ${key.startsWith('sk-ant-')}, characters that don't belong: ${codes.join(' ') || 'none'}`;
}

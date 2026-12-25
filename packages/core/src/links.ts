type Part = { text: string; href?: string };

const link =
  /https:\/\/[^\s<>"“”]*[^\s<>"“”.,;:!?)\]’']|(?:\+\d{3}|0)[ -]?[789]\d(?:[ -]?\d){8}(?!\d)/g;

/** Splits plain text at its web addresses and Nigerian mobile numbers, so guests can tap them. */
export function linkParts(text: string): Part[] {
  const parts: Part[] = [];
  let end = 0;
  for (const { 0: found, index } of text.matchAll(link)) {
    if (index > end) parts.push({ text: text.slice(end, index) });
    parts.push({
      text: found,
      href: found.startsWith('https') ? found : `tel:${found.replace(/[ -]/g, '')}`,
    });
    end = index + found.length;
  }
  if (end < text.length) parts.push({ text: text.slice(end) });
  return parts;
}

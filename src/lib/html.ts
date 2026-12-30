const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeEntities(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body: string) => {
    if (body[0] !== "#") return NAMED[body.toLowerCase()] ?? match;
    const code = body[1]?.toLowerCase() === "x" ? parseInt(body.slice(2), 16) : Number(body.slice(1));
    return code <= 0x10ffff ? String.fromCodePoint(code) : match;
  });
}

export const stripHtml = (value: string): string => decodeEntities(value.replace(/<[^>]*>/g, " "));

export const collapseWhitespace = (value: string): string => value.replace(/\s+/g, " ").trim();

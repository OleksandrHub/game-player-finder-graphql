export type ListEntry = { title: string; interest: number | null };

export const DEFAULT_INTEREST = 4;

const LINE = /^(.*?)\s*(?:[;,\t|:]|\s[-–—]\s)\s*(\d+)\s*$/;

function fromText(content: string): ListEntry[] {
  return content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '' && !/^game\s*[,;]\s*interest/i.test(line))
    .map((line) => {
      const match = LINE.exec(line);
      return match
        ? { title: match[1]!.trim(), interest: Number(match[2]) }
        : { title: line.replace(/\s*[;,\t|:]\s*$/, ''), interest: DEFAULT_INTEREST };
    });
}

function fromJson(content: string): ListEntry[] {
  const parsed: unknown = JSON.parse(content);
  if (!Array.isArray(parsed)) {
    throw new Error('array');
  }
  return parsed.map((item) => {
    if (typeof item === 'string') {
      return { title: item.trim(), interest: DEFAULT_INTEREST };
    }
    const record = (item ?? {}) as Record<string, unknown>;
    const title = String(record['game'] ?? record['title'] ?? '').trim();
    const raw = record['interestLevel'] ?? record['interest'];
    return { title, interest: raw === undefined ? DEFAULT_INTEREST : Number(raw) };
  });
}

export function parseList(content: string): ListEntry[] {
  return /^\s*\[/.test(content) ? fromJson(content) : fromText(content);
}

function distance(left: string, right: string): number {
  const row = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 1; i <= left.length; i += 1) {
    let previous = row[0]!;
    row[0] = i;
    for (let j = 1; j <= right.length; j += 1) {
      const current = row[j]!;
      row[j] = Math.min(
        row[j]! + 1,
        row[j - 1]! + 1,
        previous + (left[i - 1] === right[j - 1] ? 0 : 1),
      );
      previous = current;
    }
  }
  return row[right.length]!;
}

export function suggestTitle(input: string, titles: ReadonlyArray<string>): string | null {
  const needle = input.toLowerCase();
  if (needle.length < 3) {
    return null;
  }
  let best: { title: string; score: number } | null = null;
  for (const title of titles) {
    const candidate = title.toLowerCase();
    const score =
      candidate.includes(needle) || needle.includes(candidate) ? 0 : distance(needle, candidate);
    if (score <= Math.max(2, Math.floor(needle.length / 4)) && (!best || score < best.score)) {
      best = { title, score };
    }
  }
  return best?.title ?? null;
}

export type InterestVector = ReadonlyMap<string, number>;

export function cosineSimilarity(a: InterestVector, b: InterestVector): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const [key, value] of a) {
    normA += value * value;
    const other = b.get(key);
    if (other !== undefined) {
      dot += value * other;
    }
  }
  for (const value of b.values()) {
    normB += value * value;
  }
  if (normA === 0 || normB === 0) {
    return 0;
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function sharedKeys(a: InterestVector, b: InterestVector): string[] {
  return [...a.keys()].filter((key) => b.has(key));
}

export function jaccardSimilarity(a: InterestVector, b: InterestVector): number {
  const shared = sharedKeys(a, b).length;
  const union = a.size + b.size - shared;
  return union === 0 ? 0 : shared / union;
}

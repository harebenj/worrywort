export function formatIntensitySummary(
  initialIntensity: number | null,
  reviewIntensity: number | null
): string | null {
  if (initialIntensity !== null && reviewIntensity !== null) {
    return `Intensity ${initialIntensity}/10 → ${reviewIntensity}/10`;
  }
  if (reviewIntensity !== null) {
    return `Intensity ${reviewIntensity}/10`;
  }
  if (initialIntensity !== null) {
    return `Captured at ${initialIntensity}/10`;
  }
  return null;
}

/**
 * Normalizes a thread title for the Redis key thread:title:{slug}.
 * Example: "TEST 2" → "test-2"
 */
export function normalizeThreadTitleKey(title) {
  const slug = String(title ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "untitled";
}

export function threadTitleIndexRedisKey(title) {
  return `thread:title:${normalizeThreadTitleKey(title)}`;
}

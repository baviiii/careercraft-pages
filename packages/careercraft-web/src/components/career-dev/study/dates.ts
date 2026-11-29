/**
 * The year something was published, or nothing. Search providers don't all
 * send a date ("07:30", "unknown"), so only a real, sensible date shows.
 * Study's videos and the Resources kit both use it.
 */
export function publishedYear(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const t = Date.parse(raw);
  if (Number.isNaN(t)) return null;
  const year = new Date(t).getFullYear();
  return year >= 1995 && year <= new Date().getFullYear() + 1 ? String(year) : null;
}

/** Browser-only helper: reads the double-submit CSRF cookie. */
export function csrfToken(): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(/(?:^|;\s*)sd_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]!) : "";
}

export const csrfHeaders = (): Record<string, string> => ({
  "x-csrf-token": csrfToken(),
});

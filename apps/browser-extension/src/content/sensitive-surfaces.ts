const PRIVATE_PATH_SEGMENTS = new Set([
  "account",
  "auth",
  "bank",
  "billing",
  "checkout",
  "login",
  "messages",
  "oauth",
  "password",
  "payment",
  "payments",
  "settings",
  "signin",
  "wallet",
]);

const PRIVATE_HOST_KEYWORDS = ["bank", "billing", "checkout", "pay", "stripe"];

export function isSensitiveSurface(url: URL): boolean {
  const host = url.hostname.toLowerCase();
  const pathSegments = url.pathname
    .toLowerCase()
    .split("/")
    .map((segment) => segment.trim())
    .filter(Boolean);

  if (
    host === "x.com" ||
    host.endsWith(".x.com") ||
    host === "twitter.com" ||
    host.endsWith(".twitter.com")
  ) {
    return pathSegments.some((segment) => ["i", "messages", "settings"].includes(segment));
  }

  if (host === "accounts.google.com" || host === "login.microsoftonline.com") {
    return true;
  }

  return (
    pathSegments.some((segment) => PRIVATE_PATH_SEGMENTS.has(segment)) ||
    PRIVATE_HOST_KEYWORDS.some((keyword) => host.includes(keyword))
  );
}

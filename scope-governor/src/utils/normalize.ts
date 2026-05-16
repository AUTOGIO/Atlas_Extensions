export function stripHashAndNormalize(url: string): string {
  try {
    const u = new URL(url);
    u.hash = "";
    let out = u.toString();
    if (out.endsWith("/") && u.pathname.length > 1) {
      out = out.slice(0, -1);
    }
    return out;
  } catch {
    return url.split("#")[0] ?? url;
  }
}

export function hostnameKey(rawUrl: string): string {
  try {
    const h = new URL(rawUrl).hostname.toLowerCase();
    return h.startsWith("www.") ? h.slice(4) : h;
  } catch {
    return "";
  }
}

export function domainKeyFromUrl(rawUrl: string): string {
  const host = hostnameKey(rawUrl);
  if (!host) return "";
  const parts = host.split(".").filter(Boolean);
  if (parts.length <= 2) return parts.join(".");
  const last2 = parts.slice(-2).join(".");
  const multi = new Set([
    "co.uk",
    "com.au",
    "com.br",
    "co.jp",
    "com.mx",
    "co.nz",
    "com.ar",
  ]);
  if (multi.has(last2)) {
    return parts.slice(-3).join(".");
  }
  return last2;
}

export function tokenize(text: string): string[] {
  const lowered = text
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[^\p{L}\p{N}\s-]+/gu, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
  return [...new Set(lowered)].slice(0, 48);
}

const STOPWORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "from",
  "your",
  "this",
  "that",
  "http",
  "https",
  "www",
  "com",
  "org",
  "net",
  "html",
  "page",
  "home",
  "site",
]);

export function pathTokensFromUrl(rawUrl: string): string[] {
  try {
    const u = new URL(rawUrl);
    return tokenize(decodeURIComponent(u.pathname.replace(/\//g, " ")));
  } catch {
    return [];
  }
}

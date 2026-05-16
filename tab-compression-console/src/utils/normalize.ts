export function domainKeyFromUrl(rawUrl: string): string {
  let host = "";
  try {
    host = new URL(rawUrl).hostname.toLowerCase();
  } catch {
    return "unknown";
  }
  if (host.startsWith("www.")) host = host.slice(4);
  const parts = host.split(".").filter(Boolean);
  if (parts.length <= 2) return parts.join(".") || "unknown";
  return parts.slice(-2).join(".");
}

export function pathHead(rawUrl: string): string {
  try {
    const segs = new URL(rawUrl).pathname.split("/").filter(Boolean);
    return segs[0] ?? "/";
  } catch {
    return "/";
  }
}

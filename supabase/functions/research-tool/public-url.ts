// Validation for URLs a customer explicitly asks us to research.
// Only plain public http(s) websites pass: no credentials, no IP addresses,
// no local or internal host names, no unusual ports.

export type UrlCheck = { ok: true; url: URL } | { ok: false; error: string };

const BLOCKED_SUFFIXES = [
  "localhost",
  "local",
  "localdomain",
  "internal",
  "intranet",
  "lan",
  "home",
  "corp",
  "test",
  "example",
  "invalid",
  "onion",
  "home.arpa",
  "in-addr.arpa",
  "ip6.arpa",
];

export function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split(".").map((p) => Number(p));
  if (
    parts.length !== 4 ||
    parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)
  ) return true;
  const [a, b, c] = parts;
  return (
    a === 0 || a === 10 || a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0 && (c === 0 || c === 2)) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113) ||
    a >= 224
  );
}

export function isPrivateIPv6(ip: string): boolean {
  const v = ip.toLowerCase().replace(/^\[|\]$/g, "").split("%")[0];
  if (v === "::" || v === "::1") return true;
  const mapped = v.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isPrivateIPv4(mapped[1]);
  if (v.startsWith("::ffff:") || v.startsWith("64:ff9b:")) return true;
  const first = parseInt(v.split(":")[0] || "0", 16);
  return (
    (first & 0xfe00) === 0xfc00 || // unique local
    (first & 0xffc0) === 0xfe80 || // link local
    (first & 0xff00) === 0xff00 || // multicast
    v.startsWith("2001:db8:") || // documentation
    first === 0
  );
}

export function checkPublicProductUrl(input: string): UrlCheck {
  const raw = input.trim();
  if (!/^https?:\/\//i.test(raw)) {
    return {
      ok: false,
      error:
        "Enter the full product page address, starting with http:// or https://.",
    };
  }
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { ok: false, error: "That does not look like a valid web address." };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { ok: false, error: "Only http and https addresses are supported." };
  }
  if (url.username || url.password) {
    return {
      ok: false,
      error: "Addresses that contain a username or password are not supported.",
    };
  }
  if (url.port && url.port !== "80" && url.port !== "443") {
    return {
      ok: false,
      error: "Addresses with a custom port are not supported.",
    };
  }
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  const notPublic: UrlCheck = {
    ok: false,
    error: "That address is not a public website.",
  };
  // IP addresses (URL parsing already normalises decimal/hex IPv4 forms to dotted form)
  if (
    host.startsWith("[") || host.includes(":") || /^\d+(\.\d+){3}$/.test(host)
  ) return notPublic;
  if (
    !host.includes(".") || !/^[a-z0-9.-]+$/.test(host) || /^[\d.]+$/.test(host)
  ) return notPublic;
  if (BLOCKED_SUFFIXES.some((s) => host === s || host.endsWith(`.${s}`))) {
    return notPublic;
  }
  return { ok: true, url };
}

// Best effort: a public-looking name that points at a private address is rejected too.
export async function resolvesToPrivateAddress(
  hostname: string,
): Promise<boolean> {
  const lookups: Array<["A" | "AAAA", (ip: string) => boolean]> = [[
    "A",
    isPrivateIPv4,
  ], ["AAAA", isPrivateIPv6]];
  for (const [type, isPrivate] of lookups) {
    try {
      const records = await Deno.resolveDns(hostname, type);
      if (records.some((ip) => isPrivate(ip))) return true;
    } catch {
      // No record of this type, or DNS lookups unavailable in this runtime.
    }
  }
  return false;
}

export function productDomain(landing?: string | null, url?: string): string {
  const value = landing?.trim() || url?.trim() || "";
  try {
    const parsed = new URL(
      /^(?:https?:)?\/\//i.test(value)
        ? value.startsWith("//")
          ? `https:${value}`
          : value
        : `https://${value}`,
    );
    if (!/^https?:$/.test(parsed.protocol)) return "";
    return parsed.hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function safeProductImage(logo?: string | null): string | undefined {
  if (!logo) return undefined;
  if (
    /^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/]+={0,2}$/i.test(logo)
  )
    return logo;
  try {
    const parsed = new URL(logo);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password)
      return undefined;
    // Stored query/hash values can contain private tokens; never emit them to image requests.
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return undefined;
  }
}

export function productLogo(
  landing?: string | null,
  url?: string,
  logo?: string | null,
  name = "",
) {
  const direct = productDomain(landing, url);
  const label = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  const legacy = logo
    ?.match(/^https:\/\/logo\.clearbit\.com\/([a-z0-9.-]+)(?:[/?#]|$)/i)?.[1]
    ?.toLowerCase();
  // Never forward a referral URL to the icon service. A matching product host
  // is more reliable than a domain guessed from the name by older imports.
  const known =
    label.length >= 4 &&
    direct
      .split(".")
      .some(
        (part) =>
          part.replace(/-/g, "") === label ||
          (!legacy && label.length >= 6 && part.startsWith(label)),
      );
  const domain = landing?.trim() || known ? direct : legacy || direct;

  const saved = safeProductImage(logo);
  const website =
    (landing?.trim() || known || legacy) &&
    domain.includes(".") &&
    /^[a-z0-9.-]+$/.test(domain)
      ? "https://www.google.com/s2/favicons?sz=64&domain=" +
        encodeURIComponent(domain)
      : undefined;
  return {
    source:
      saved && !/logo\.clearbit\.com|ui-avatars\.com/.test(saved)
        ? saved
        : website || saved,
    fallback: website,
  };
}

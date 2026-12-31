import React, { useState } from "react";
import { productLogo } from "@/lib/product-logo";

export function ProductLogo({
  name,
  landing,
  url,
  logo,
  size = 36,
}: {
  name: string;
  landing?: string | null;
  url?: string;
  logo?: string | null;
  size?: number;
}) {
  const [failed, setFailed] = useState("");
  const { source: candidate, fallback } = productLogo(landing, url, logo, name);
  const source =
    candidate !== failed && failed !== "done"
      ? candidate
      : failed !== "done" && fallback !== failed
        ? fallback
        : undefined;
  const px = Math.round(size * 0.63);
  return (
    <span
      aria-hidden="true"
      style={{
        display: "inline-grid",
        placeItems: "center",
        overflow: "hidden",
        boxSizing: "border-box",
        gridTemplateColumns: "minmax(0, 1fr)",
        gridTemplateRows: "minmax(0, 1fr)",
        width: size,
        height: size,
        background: "white",
        color: "#5744d9",
        border: "1px solid #e5e6ed",
        borderRadius: Math.round(size * 0.25),
        flexShrink: 0,
        fontWeight: 650,
      }}
    >
      {source ? (
        <img
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          width={px}
          height={px}
          style={{
            display: "block",
            width: px,
            height: px,
            objectFit: "contain",
          }}
          src={source}
          onError={() => setFailed(source === fallback ? "done" : source)}
        />
      ) : (
        Array.from(name.trim())[0]?.toUpperCase()
      )}
    </span>
  );
}

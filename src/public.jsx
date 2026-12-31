import React, { useEffect, useState } from "react";
import { Wall } from "./directory/widgets";
import { ProductLogo } from "./components/ProductLogo";
import { parseLink } from "./directory/model.mjs";
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
// Always anonymous, even on the dashboard's domain.
async function call(name, body) {
  const result = await fetch(url + "/rest/v1/rpc/" + name, {
    method: "POST",
    credentials: "omit",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true,
  });
  if (!result.ok) throw Error("Widget unavailable");
  return result.status === 204 ? null : result.json();
}
function Mark({ r }) {
  return <ProductLogo name={r.name} landing={r.domain} url={r.url} />;
}
export function PublicWidget({ wid }) {
  const [data, set] = useState();
  useEffect(() => {
    call("read_widget", { wid })
      .then(set)
      .catch(() => set(null));
  }, [wid]);
  if (!data)
    return (
      <p>
        {data === undefined ? "Loading directory…" : "Directory unavailable."}
      </p>
    );
  const rows = data.rows.flatMap((r) => {
    const link = parseLink(r.url);
    return link ? [{ ...r, url: link.url }] : [];
  });
  return (
    <div className="aad-directory" style={{ minHeight: 0 }}>
      <Wall
        w={data}
        rows={rows}
        Mark={Mark}
        track={(tid) =>
          call("record_widget_click", { wid, tid }).catch(() => {})
        }
      />
    </div>
  );
}

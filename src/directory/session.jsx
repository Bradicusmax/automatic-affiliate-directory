import { productDomain } from "../lib/product-logo";
import { supabase } from "@/integrations/supabase/client";
import { FunctionsHttpError } from "@supabase/supabase-js";

const reply = (body, status = 200) =>
  new Response(JSON.stringify(body ?? {}), {
    status: status >= 200 && status <= 599 ? status : 500,
    headers: { "Content-Type": "application/json" },
  });

// Only the fields the server stores; editor-only keys never leave the browser.
const product = (r) => ({
  id: r.id,
  name: r.name,
  url: r.url,
  landing: r.landing || "",
  domain: productDomain(r.landing),
  live: !!r.live,
  bio: r.bio || "",
  benefit: r.benefit || "",
  features: r.features || "",
  note: r.note || "",
  cat: r.cat || "",
  tags: r.tags || [],
  spaces: r.spaces || [],
});
const widget = (w) => ({
  id: w.id,
  name: w.name,
  title: w.title || "",
  disclosure: w.disclosure || "",
  height: w.height,
  background_color: w.background_color,
  category_ids: w.category_ids || [],
  tag_ids: w.tag_ids || [],
  product_order: w.product_order || [],
  manual_only: !!w.manual_only,
  pinned_tool_ids: w.pinned_tool_ids || [],
  excluded_tool_ids: w.excluded_tool_ids || [],
  space: w.space || "",
});

export async function getState() {
  const { data, error, status } = await supabase.rpc("get_directory_state_v2");
  return error ? reply({ error: error.message }, status || 500) : reply(data);
}

export async function post(path, body) {
  if (path === "/state") {
    const { color, height, disclosure, name } = body.prefs;
    const { data, error, status } = await supabase.rpc("save_directory_state", {
      payload: {
        id: body.id,
        revision: body.revision,
        rows: body.rows.map(product),
        widgets: body.widgets.map(widget),
        spaces: body.spaces.map(({ id, name }) => ({ id, name })),
        prefs: { color, height, disclosure, name },
      },
    });
    return error ? reply({ error: error.message }, status || 500) : reply(data);
  }
  if (path === "/logout") {
    await supabase.auth.signOut();
    return reply({});
  }
  if (path === "/research") {
    const { data, error } = await supabase.functions.invoke("research-tool", {
      body: {
        action: "suggest",
        toolName: body.name,
        researchUrl: /^https?:\/\//i.test(body.landing)
          ? body.landing
          : "https://" + body.landing,
      },
    });
    if (!error) return reply(data);
    if (error instanceof FunctionsHttpError) {
      const text = await error.context.text();
      try {
        return reply(JSON.parse(text), error.context.status);
      } catch {
        return reply({ error: text }, error.context.status);
      }
    }
    return reply({ error: error.message }, 500);
  }
  return reply({ error: "Unknown request" }, 404);
}

// Suggestions only: nothing is written, and only the research URL is read.
export async function research(r) {
  const landing = (r.landing || "").trim();
  if (!landing)
    return {
      error:
        "Add a research URL first: the product's public website. The affiliate link is never visited.",
    };
  const result = await post("/research", { name: r.name, landing, url: r.url });
  const body = await result.json().catch(() => ({}));
  if (!result.ok)
    return { error: body.error || "Research is unavailable right now." };
  const found = body.research || {};
  return {
    suggestion: {
      source: body.source,
      bio: found.description || "",
      benefit: found.top_benefit || "",
      features: (found.features || []).join("\n"),
    },
  };
}

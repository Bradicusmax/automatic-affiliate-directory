import { handler } from "./index.ts";
Deno.test("authorization, model-only drafting, and optional website extraction", async () => {
  const oldFetch = globalThis.fetch;
  const settings = {
    SUPABASE_URL: "https://db.invalid",
    SUPABASE_ANON_KEY: "test",
    AI_API_KEY: "fixture",
    AI_MODEL: "fixture",
    AI_BASE_URL: "https://ai.invalid/v1",
    RESEARCH_USERS: "",
    FIRECRAWL_API_KEY: "",
  };
  const before = Object.keys(settings).map((k) => [k, Deno.env.get(k)]);
  const result = {
    description: "Fixture description",
    top_benefit: "Sample benefit",
    features: ["One"],
  };
  const calls: string[] = [];
  try {
    for (const [key, value] of Object.entries(settings)) {
      Deno.env.set(key, value);
    }
    globalThis.fetch = (input, opts) => {
      const url = String(input);
      calls.push(url);
      if (url === "https://db.invalid/auth/v1/user") {
        return Promise.resolve(Response.json({ id: "owner" }));
      }
      if (url === "https://api.firecrawl.dev/v2/scrape") {
        return Promise.resolve(
          Response.json({ data: { markdown: "Sample page" } }),
        );
      }
      if (
        url !== "https://ai.invalid/v1/chat/completions" ||
        String(opts?.body).includes("private-query")
      ) throw Error("Unexpected request");
      return Promise.resolve(
        Response.json({
          choices: [{ message: { content: JSON.stringify(result) } }],
        }),
      );
    };
    const run = (auth = true) =>
      handler(
        new Request("https://unit.invalid", {
          method: "POST",
          headers: auth ? { Authorization: "Bearer fixture" } : {},
          body: JSON.stringify({
            toolName: "Test",
            researchUrl: "https://example-product.com/?private-query",
          }),
        }),
      );
    if ((await run(false)).status !== 401 || (await run()).status !== 403) {
      throw Error("Authorization failed");
    }
    Deno.env.set("RESEARCH_USERS", "owner");
    if ((await (await run()).json()).source !== "model") {
      throw Error("No draft");
    }
    Deno.env.set("FIRECRAWL_API_KEY", "fixture");
    const response = await (await run()).json();
    if (
      response.source !== "website" ||
      response.research.description !== result.description || calls.length !== 6
    ) throw Error("Website extraction failed");
  } finally {
    globalThis.fetch = oldFetch;
    for (const [key, value] of before) {
      if (key) {
        value === undefined ? Deno.env.delete(key) : Deno.env.set(key, value);
      }
    }
  }
});

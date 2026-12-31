import { defineConfig, loadEnv } from "vite";
import { fileURLToPath } from "node:url";
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const url = env.VITE_SUPABASE_URL,
    key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (url || key) {
    if (!url || !key?.startsWith("sb_publishable_"))
      throw Error(
        "Use a Supabase project URL and sb_publishable_ key. Never use server credentials.",
      );
    const site = new URL(url);
    if (
      site.origin !== url ||
      (site.protocol !== "https:" &&
        !["localhost", "127.0.0.1"].includes(site.hostname))
    )
      throw Error("Use your HTTPS project origin without a trailing slash.");
  }
  return {
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
  };
});

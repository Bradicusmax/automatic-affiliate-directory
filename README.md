# Automatic Affiliate Directory · Community Edition

Build a directory from affiliate links you already have. Publish different selections on different pages, edit them in one dashboard and compare clicks. This private distribution is intended for a small, trusted installation. There is no hosted account, payment service, subscription limit or shared customer database.

**You supply** a dedicated Supabase project (Postgres, Auth and Data API), an HTTPS static host and your own links. AI and page extraction are optional. Providers may charge for usage. This edition includes manual and CSV entry, workspaces, tags, categories, saved widgets, click reports, dashboard help, JavaScript and iframe embeds. Paste existing short URLs directly. Hosted shortener connections, commercial support, billing, global administration, automated account provisioning and agent integrations are excluded.

## First install

1. Use a fresh Supabase project. Keep the Data API enabled for the public schema. Do not expose the aad_private schema. Disable new signups in Authentication. Under Users create a confirmed email/password user for yourself. Use the dashboard to provision or recover trusted accounts. Each account has a separate library.
2. In the new project's SQL editor run [the migration](supabase/migrations/20261231000100_directory.sql) once as the project owner. It creates new tables and functions. Alternatively, point the Supabase CLI at that same new project and run the following from the repository root. Check the project reference before applying.

   ```sh
   supabase login
   supabase link --project-ref YOUR_NEW_PROJECT_REF
   supabase db push
   ```
3. Use Node 24 LTS or newer and npm. From the root run:

   ```sh
   npm ci
   cp .env.example .env.local
   ```
4. Edit .env.local. Set VITE_SUPABASE_URL to the new project HTTPS origin without a trailing slash and VITE_SUPABASE_PUBLISHABLE_KEY to its public sb_publishable_ key. Leave VITE_ENABLE_RESEARCH=false. All VITE_ settings are visible to visitors. Never enter admin, service role, provider keys or passwords there.
5. Run `npm run dev`, open the printed local address and sign in. No public registration screen is included. The first login initializes a blank workspace. Use `npm run build` followed by `npm run preview` to test both the app and the compiled embed script.

## Hosting options

- **Vercel** — import your repository as a Vite app, add the same public environment settings, use `npm run build` and serve `dist`. The included vercel.json rewrites public widget routes.
- **Netlify** — use the same command, environment and output. The redirect rule is included in public/_redirects.
- **Your web server** — serve dist at the domain root via HTTPS. Serve /widget.js as JavaScript, assets as files and /w/* through /index.html. Avoid long caching for widget.js and index.html. Allow framing of public widget routes on the sites you use. Restrict framing of the login and dashboard pages.

Changing public environment settings requires a new build. Use the final public domain before copying code. Embedded sites load JavaScript from that domain, so keep control of its hosting. Use the iframe option on sites where script isolation is preferred.

## First widget

1. Add a product name and destination URL. A short URL is fine. Use the official website separately for logo lookup and optional research. For CSV, start with the columns `name,affiliate_link` or export a template. Review imported drafts and publish the ones you want public.
2. In Widgets, create and name a widget. Choose a workspace and filters. An unrestricted widget includes all published products. Individual inclusion can override category and tag filters within the workspace. Recommendations, tags and destination links are public. Add your disclosure and save.
3. Open Preview in a signed-out window and check the products. Copy code into a custom HTML area of your site. JavaScript uses a shadow root and anonymous database requests. The iframe loads the public page. Both reflect changes on reload.
4. Use separate widgets to compare placements. Refresh Performance to see recent clicks. Public click counts are estimates and can include bots or repeats. They do not determine commissions.

## Optional AI

Skip this entire section to avoid AI costs. The function uses an OpenAI-compatible Chat Completions endpoint. Model-only drafting sends the product name and domain to that provider. For actual website research, configure Firecrawl as well. It receives the full research URL and the model receives extracted text. Only enter public, clean URLs you have permission to process. Never use private links or tracking parameters as research input. Review drafts for accuracy.

1. Set spending limits with your providers. Add the following **server-side secrets** in the new Supabase project's Edge Function settings. Never put these in the frontend.

   | Setting | Value |
   |---|---|
   | RESEARCH_USERS | Comma-separated Auth user UUIDs allowed to use your credits. Empty denies all. |
   | AI_API_KEY | Your model provider key |
   | AI_MODEL | A chat model available on your account |
   | AI_BASE_URL | Optional HTTPS API base, defaults to https://api.openai.com/v1. For another compatible provider use its base ending before /chat/completions. |
   | FIRECRAWL_API_KEY | Optional. Enables website extraction. |

2. Link the CLI to the new project as described above. Run `supabase functions deploy research-tool`. The handler validates bearer tokens through Supabase Auth and checks the UUID allowlist itself. It expects the runtime to supply SUPABASE_URL and SUPABASE_ANON_KEY.
3. Set VITE_ENABLE_RESEARCH=true and rebuild. Add the public website separately from the affiliate URL. Choose Research & review. If the function fails, enter copy manually. To disable provider access, also clear the allowlist or remove the function. The UI switch alone only hides the controls.

## Maintenance and limits

- Back up the project before upgrading. Keep the same project and public domain to preserve widget URLs. Apply only new migrations. A product CSV is not a full backup.
- Dashboard changes save the library as one versioned document. A stale tab cannot overwrite newer changes. Copy unsaved work before reloading after a conflict. Product removal is permanent in this edition.
- Reports return the latest 50,000 events per account. Events are retained until the operator cleans them up or deletes the account. Review retention and add request limits before exposing a high-volume deployment. Avoid offering unrestricted signup. Manage access through Supabase.
- Logo lookup can send the product domain to Google’s favicon service. Failed icons fall back to initials. Widgets are public to anyone with their ID. Keep sensitive data out of published listings.
- An unavailable widget usually means a missing rewrite, invalid configuration, or missing migration. Check the signed-out /w/ URL first. Check that /widget.js returns JavaScript. If setup instructions still appear, verify both frontend variables and rebuild.

## Isolated checks

```sh
npm ci
npm test
npx playwright install chromium
npm run test:browser
deno test --allow-env supabase/functions/research-tool
npm run build
```

The browser test uses POSIX shell syntax, local Chromium, simulated Auth and an in-memory PostgreSQL database. It builds a fixture in dist, so always rebuild with your own settings before deployment. The database tests emulate Supabase roles and auth.uid(). Deno tests mock provider responses. These checks do not cover a hosted install or real provider billing. Before distribution, validate a new hosted project, recovery flow, cross-origin embeds and provider responses. Review abuse controls, licenses and third-party notices before public release.

This repository is private. No public redistribution license has been selected.

# Automatic Affiliate Directory

**For your own recommendations.** This self-hosted edition has no public registration, checkout, sales site or support desk. Keep signups disabled. Existing installations should apply the [widget migration](supabase/migrations/20270101000100_widget_selection.sql) before upgrading.

**Turn the traffic you already get into opportunities to earn affiliate commissions.** Put your recommendations on thank-you pages, popular articles and resource pages. Choose what each audience sees and update it all from one dashboard.

[Self-host the Community Edition](docs/setup.md) · [Explore Hosted Pro](https://autoaffiliatedirectory.com/)

![Community Edition product dashboard showing published links, a draft and clicks by product](docs/dashboard.png)

> **Want us to handle setup and AI research?**
>
> With **Hosted Pro**, we handle hosting, the database and updates. AI researches products and drafts sales copy for you to review. You can get started without setting up a server or opening an AI provider account.
>
> **[See what Hosted Pro includes →](https://autoaffiliatedirectory.com/)**

## One link changes. How many pages do you have to edit?

Imagine a partner gives you a new affiliate URL. You’ve recommended that product on a thank-you page, in six articles and inside a course. With hard-coded links, you have eight pages to find and fix.

With Automatic Affiliate Directory, you embed a widget on each page once. **Change the product URL in your dashboard and every widget that uses it picks up the change on the next page load.** Stop recommending a product? Move it back to draft.

## What your visitors see

![Example widget with an affiliate disclosure, search, filters and three recommendations](docs/widget.png)

*Both screenshots use sample data. The widget shows three of the four published products above. The draft stays private.*

You supply the affiliate links you already have. The directory helps you display them and track clicks. It doesn’t enroll you in programs or generate affiliate links.

## Build your first placement

1. **Add your products.** Paste a name and affiliate link, add several at once or import a CSV. Keep your short link as the destination and use the official product site for logo lookup and optional research.
2. **Choose what belongs on each page.** Create a widget for your thank-you page with the tools a new customer might need next. Create another for your resources page with your full library. Pick published links and drag to reorder them. Use automatic rules to add future matches.
3. **Preview and embed.** Add an affiliate disclosure, check the selection and paste the JavaScript or iframe into your site’s HTML block.
4. **Compare clicks.** Open Performance and choose a date range. Compare products, widgets and workspaces. Give each placement its own widget to see which page drives clicks. Check your affiliate program for actual sales and commissions.

## Choose how to run it

| | Community Edition | Hosted Pro |
|---|---|---|
| Setup | Connect Supabase and deploy the app | Create a hosted account |
| Hosting and maintenance | You manage the site, database, backups and upgrades | We manage the service and updates |
| Product copy | Write it yourself or connect your own AI provider | Built-in AI research and drafting |
| Get started | [Open the setup guide](docs/setup.md) | **[Explore Hosted Pro →](https://autoaffiliatedirectory.com/)** |

## For self-hosters

This edition is designed for a small group of trusted users. Each account starts with an empty workspace. You control account creation through Supabase. Billing, public signup, platform administration, hosted shortener integrations and commercial support are outside this edition.

- [Install the database and run locally](docs/setup.md#first-install)
- [Deploy to Vercel, Netlify or your server](docs/setup.md#hosting-options)
- [Publish and test a widget](docs/setup.md#first-widget)
- [Configure optional AI and website extraction](docs/setup.md#optional-ai)
- [Backups, privacy, troubleshooting and limits](docs/setup.md#maintenance-and-limits)
- [Run the test suite](docs/setup.md#isolated-checks)

## License

The [Automatic Affiliate Directory Community License](LICENSE.md) allows self-hosting, modification, affiliate earnings and redistribution under its terms. Operating a competing commercial hosted service using this code requires separate written permission.

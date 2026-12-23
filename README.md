# bakertilly.bh website

Static site, built to the Baker Tilly website style guide (August 2024). No dependencies; needs Node 20.11 or later.

| Command | What it does |
| --- | --- |
| `npm run dev` | Builds and serves the site at http://localhost:4173 |
| `npm run build` | Builds to `dist/`, ready to upload to any static host |
| `npm run build:preview` | Builds to `preview/`, which opens directly from disk (`preview/index.html`) |
| `npm run check:release` | Lists everything still unconfirmed and fails until the list is empty |

## Editing content

- `content/partners.json`: people, in display order. Put photos in `assets/people/`.
- `content/services.json`: the four service lines and who to contact for each.
- `content/site.json`: legal name, address, phone, email, contact form and approvals.
- `content/text.json`: all other wording, in both languages.

The site is published in English only. The Arabic text is drafted but not reviewed. To add the Arabic site, set `languages` to `["en", "ar"]` in `site.json`.

`null` means "not confirmed" and shows a green marker on the page. While `draft` is `true` in `site.json`, every page carries a draft bar and search engines are told not to index it.

The contact form appears only when `contactFormEndpoint` is set to a service that receives the enquiries.

## Carnac font

The style guide requires Carnac for headings. It needs a licence (MyFonts). Roboto stands in until then. To switch, add the font file to `assets/fonts/` and uncomment the `@font-face` rule near the top of `src/styles.css`.

## Hosting on GitHub Pages

The site is published by `.github/workflows/pages.yml`. It runs only when someone starts it, so merging a change never publishes by accident.

1. Settings > Pages > Source: choose **GitHub Actions**. This works because the repository is public; a private one would need GitHub Pro or higher.
2. Actions > Publish website > Run workflow. Tick "Publish as draft" while items are still unconfirmed; otherwise the run stops if `npm run check:release` finds any.

A published site is public even when the repository is private.

### Connecting bakertilly.bh (DNS is in Cloudflare)

Do this only when the site is ready to launch.

1. In Settings > Pages, set the custom domain to `www.bakertilly.bh`, then run the workflow again.
2. In Cloudflare DNS, add these records with the proxy off ("DNS only") so GitHub can issue the HTTPS certificate. Replace any existing website records for the same two names:
   - `CNAME` `www` to `baderkamal-dev.github.io`
   - `A` `@` to `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`
3. Back in Settings > Pages, tick "Enforce HTTPS".

The firm's email uses the same domain. Do not change or delete the MX or TXT records.

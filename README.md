# bakertilly.bh website

English and Arabic static site, built to the Baker Tilly website style guide (August 2024). No dependencies; needs Node 20.11 or later.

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

`null` means "not confirmed" and shows a green marker on the page. While `draft` is `true` in `site.json`, every page carries a draft bar and search engines are told not to index it.

The contact form appears only when `contactFormEndpoint` is set to a service that receives the enquiries.

## Carnac font

The style guide requires Carnac for headings. It needs a licence (MyFonts). Roboto stands in until then. To switch, add the font file to `assets/fonts/` and uncomment the `@font-face` rule near the top of `src/styles.css`.

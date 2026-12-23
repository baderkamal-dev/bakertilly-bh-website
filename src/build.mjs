// Static site generator, no dependencies.
//   node src/build.mjs            -> dist/     (for hosting)
//   node src/build.mjs --preview  -> preview/  (relative links, opens straight from disk)
//   node src/build.mjs --release  -> fails if anything is unconfirmed, otherwise builds dist/
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const json = f => JSON.parse(readFileSync(join(root, 'content', f), 'utf8'));
const site = json('site.json'), partners = json('partners.json'), services = json('services.json'), text = json('text.json');
const preview = process.argv.includes('--preview'), release = process.argv.includes('--release');
const out = join(root, preview ? 'preview' : 'dist');

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const langs = site.languages; // ["en"] or ["en", "ar"]

// ---------- what is still unconfirmed ----------
function outstanding() {
  const list = [];
  for (const k of ['legalName', 'tradingName', 'address']) for (const l of langs) if (!site[k][l]) list.push(`site.json: ${k}.${l}`);
  for (const k of ['phone', 'email']) if (!site[k]) list.push(`site.json: ${k}`);
  for (const [k, v] of Object.entries(site.approvals)) if (!v && !(k === 'arabicReviewed' && !langs.includes('ar'))) list.push(`site.json: approvals.${k}`);
  for (const p of partners) {
    for (const k of ['title', 'credentials', 'bio']) for (const l of langs) if (!p[k][l]) list.push(`partners.json: ${p.slug} ${k}.${l}`);
    if (!p.photo) list.push(`partners.json: ${p.slug} photo`);
  }
  if (site.draft) list.push('site.json: draft is still true');
  return list;
}
const todo = outstanding();
if (release && todo.length) {
  console.error(`Not ready to publish. ${todo.length} items outstanding:\n- ${todo.join('\n- ')}`);
  process.exit(1);
}

// ---------- helpers bound to one page ----------
function ctx(lang, path) {
  const t = text[lang], other = lang === 'en' ? 'ar' : 'en';
  const full = (l, p) => (l === 'ar' ? 'ar/' : '') + p;           // 'ar/about/'
  const depth = full(lang, path).split('/').length - 1;
  const base = preview ? '../'.repeat(depth) || './' : (process.env.BASE_PATH || '') + '/'; // BASE_PATH: set by GitHub Pages until the custom domain is on
  const url = (p, l = lang) => base + full(l, p) + (preview ? 'index.html' : '');
  const asset = p => base + 'assets/' + p;
  const tbc = what => `<mark class="tbc">${esc(t.tbc)}: ${esc(what)}</mark>`;
  return { lang, other, t, path, full, url, asset, tbc };
}
const icon = {
  chevron: '<svg class="i" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4"/></svg>',
  back: '<svg class="i flip" viewBox="0 0 12 12" aria-hidden="true"><path d="M8 2L4 6l4 4"/></svg>',
  globe: '<svg class="i lg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5 9.5h3V19H5zM6.500 5a1.700 1.700 0 110 3.400 1.700 1.700 0 010-3.400zM10 9.500h2.900v1.300c.5-.8 1.500-1.500 3-1.500 2.800 0 3.600 1.700 3.600 4.300V19h-3v-4.900c0-1.200-.3-2.200-1.600-2.200s-1.900.9-1.900 2.200V19h-3z"/></svg>'
};
const paras = a => a.map(p => `<p>${esc(p)}</p>`).join('');

// ---------- shared pieces ----------
function header(c) {
  const { t, url, path } = c;
  const cur = p => path === p ? ' aria-current="page"' : path.startsWith(p) && p ? ' data-in' : '';
  return `<a class="skip" href="#main">${t.skip}</a>
<header class="top"><div class="wrap top-in">
<a class="logo" href="${url('')}"><img src="${c.asset('img/logo-white.svg')}" width="190" height="50" alt="${esc(t.site)}"></a>
<button class="burger" type="button" aria-expanded="false" aria-controls="nav"><span>${t.menu}</span><i aria-hidden="true"></i></button>
<nav id="nav" aria-label="${t.menu}"><ul>
<li><a href="${url('about/')}"${cur('about/')}>${t.about}</a></li>
<li class="has-sub"><button type="button" class="sub-btn" aria-expanded="false" aria-controls="sub"${cur('services/')}>${t.services}${icon.chevron}</button>
<ul id="sub" class="sub"><li><a href="${url('services/')}">${t.allServices}</a></li>${services.map(s => `<li><a href="${url(`services/${s.slug}/`)}"${cur(`services/${s.slug}/`)}>${esc(s.name[c.lang])}</a></li>`).join('')}</ul></li>
<li><a href="${url('industries/')}"${cur('industries/')}>${t.industries}</a></li>
<li><a href="${url('people/')}"${cur('people/')}>${t.people}</a></li>
<li><a class="btn green" href="${url('contact/')}"${cur('contact/')}>${t.contact}</a></li>
</ul>
<div class="tools">${langs.length < 2 ? '' : `<a class="lang" lang="${c.other}" hreflang="${c.other}" href="${url(path === '404' ? '' : path, c.other)}">${t.otherLang}</a>`}
<a class="world" href="${site.networkDirectoryUrl}" aria-label="${t.directory}" title="${t.directory}">${icon.globe}</a></div>
</nav></div></header>
${site.draft ? `<div class="alert">${t.draftBar}</div>` : ''}`;
}
function disclaimer(c) {
  const v = (k, label) => site[k][c.lang] ? esc(site[k][c.lang]) : c.tbc(label);
  const [L, T] = c.lang === 'en' ? ['full legal name', 'trading name'] : ['الاسم القانوني الكامل', 'الاسم التجاري'];
  return c.t.disclaimer.replace('{legal}', v('legalName', L)).replace('{trading}', v('tradingName', T));
}
function footer(c) {
  const { t, url } = c;
  return `<footer class="foot"><div class="wrap foot-in">
<ul>${services.map(s => `<li><a href="${url(`services/${s.slug}/`)}">${esc(s.name[c.lang])}</a></li>`).join('')}</ul>
<ul><li><a href="${url('about/')}">${t.about}</a></li><li><a href="${url('people/')}">${t.people}</a></li><li><a href="${url('industries/')}">${t.industries}</a></li></ul>
<ul><li><a href="${url('contact/')}">${t.contact}</a></li><li><a href="${url('legal/')}">${t.legal}</a></li><li><a href="${site.networkDirectoryUrl}">${t.directory}</a></li></ul>
<div class="foot-tag">${site.linkedin ? `<a class="social" href="${esc(site.linkedin)}" aria-label="LinkedIn">${icon.linkedin}</a>` : ''}<strong>${t.tagline}</strong></div>
</div><div class="wrap small">${disclaimer(c)}</div></footer>`;
}
const banner = (c, title, { sub = '', back, cls = '', extra = '' } = {}) => `<section class="banner ${cls}"><img class="symbol" src="${c.asset('img/symbol-white.svg')}" alt="" width="71" height="79"><div class="wrap">
${back ? `<a class="crumb" href="${c.url(back[0])}" aria-label="${esc(c.t.back)} ${esc(back[1])}">${icon.back}<span>${esc(back[1])}</span></a>` : ''}
<h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}${extra}</div></section>`;

const photo = (c, p, size) => p.photo
  ? `<img class="photo" src="${c.asset('people/' + p.photo)}" alt="${esc(p.name[c.lang])}" width="${size}" height="${size}">`
  : `<span class="photo empty">${c.tbc(c.lang === 'en' ? 'photo' : 'الصورة')}</span>`;
const jobTitle = (c, p) => p.title[c.lang] ? esc(p.title[c.lang]) : c.tbc(c.lang === 'en' ? 'job title' : 'المسمى الوظيفي');
const linkedin = p => p.linkedin ? `<a class="social" href="${esc(p.linkedin)}" aria-label="LinkedIn: ${esc(p.name.en)}">${icon.linkedin}</a>` : '';
const personCard = (c, p, h = 'h2') => `<li class="person">${photo(c, p, 160)}<div><${h}><a href="${c.url(`people/${p.slug}/`)}">${esc(p.name[c.lang])}</a></${h}><p>${jobTitle(c, p)}</p>${linkedin(p)}</div></li>`;
const serviceCard = (c, s, h = 'h3') => `<li class="service"><span class="word" aria-hidden="true">${c.lang === 'en' ? esc(s.word) : `<img src="${c.asset('img/symbol-white.svg')}" alt="">`}</span><div><${h}><a href="${c.url(`services/${s.slug}/`)}">${esc(s.name[c.lang])}</a></${h}><p>${esc(s.summary[c.lang])}</p></div></li>`;
const callout = c => `<section class="call"><div class="wrap"><div><h2>${c.t.ctaTitle}</h2><p>${c.t.ctaText}</p></div><a class="btn green" href="${c.url('contact/')}">${c.t.contactTeam}</a></div></section>`;

// ---------- pages ----------
const pages = {
  '': c => ({ title: c.t.tagline, desc: c.t.heroSub, body:
    banner(c, c.t.tagline, { sub: c.t.heroSub, cls: 'hero', extra: `<a class="btn line" href="${c.url('about/')}">${c.t.heroCta}</a>` }) +
    `<section class="band"><div class="wrap"><h2>${c.t.services}</h2><p class="lead">${c.t.servicesIntro}</p><ul class="services">${services.map(s => serviceCard(c, s)).join('')}</ul></div></section>
<section class="band aqua"><div class="wrap"><h2>${c.t.homePeople}</h2><p class="lead">${c.t.peopleIntro}</p><ul class="people">${partners.map(p => personCard(c, p, 'h3')).join('')}</ul><a class="btn dark" href="${c.url('people/')}">${c.t.homePeopleCta}</a></div></section>
<section class="band"><div class="wrap narrow"><h2>${c.t.globalTitle}</h2>${paras(c.t.globalText)}</div></section>` + callout(c) }),

  'about/': c => ({ title: c.t.about, desc: c.t.aboutText[0], body: banner(c, c.t.about) +
    `<section class="band"><div class="wrap narrow"><h2>${c.t.aboutTitle}</h2>${paras(c.t.aboutText)}<a class="btn dark" href="${c.url('people/')}">${c.t.homePeopleCta}</a></div></section>
<section class="band aqua"><div class="wrap narrow"><h2>${c.t.globalTitle}</h2>${paras(c.t.globalText)}</div></section>` + callout(c) }),

  'services/': c => ({ title: c.t.services, desc: c.t.servicesIntro, body: banner(c, c.t.services, { sub: c.t.servicesIntro }) +
    `<section class="band"><div class="wrap"><ul class="services">${services.map(s => serviceCard(c, s, 'h2')).join('')}</ul></div></section>` + callout(c) }),

  'industries/': c => ({ title: c.t.industries, desc: c.t.industriesIntro, body: banner(c, c.t.industries, { sub: c.t.industriesIntro }) +
    `<section class="band"><div class="wrap"><ul class="inds">${c.t.industryList.map(([n, d]) => `<li><h2>${esc(n)}</h2><p>${esc(d)}</p></li>`).join('')}</ul></div></section>` + callout(c) }),

  'people/': c => ({ title: c.t.people, desc: c.t.peopleIntro, body: banner(c, c.t.people, { sub: c.t.peopleIntro }) +
    `<section class="band aqua"><div class="wrap"><ul class="people">${partners.map(p => personCard(c, p)).join('')}</ul></div></section>` + callout(c) }),

  'contact/': c => {
    const { t, lang } = c, row = (label, v, html) => `<dt>${label}</dt><dd>${v ? html : c.tbc(label)}</dd>`;
    const f = (id, label, type = 'text', req = true) => `<label for="${id}">${label}${req ? ` <span class="req" aria-hidden="true">*</span>` : ''}</label>` +
      (type === 'area' ? `<textarea id="${id}" name="${id}" rows="5" required></textarea>` : `<input id="${id}" name="${id}" type="${type}"${req ? ' required' : ''}>`);
    // The form only appears once there is somewhere for it to send enquiries.
    const form = site.contactFormEndpoint ? `<form method="post" action="${esc(site.contactFormEndpoint)}">${f('name', t.fName)}${f('email', t.fEmail, 'email')}${f('company', t.fCompany, 'text', false)}${f('message', t.fMessage, 'area')}<label class="check"><input type="checkbox" name="consent" required> <span>${t.fConsent} <a href="${c.url('legal/')}">${t.legal}</a></span></label><button class="btn dark" type="submit">${t.submit}</button></form>` : '';
    return { title: t.contact, desc: t.ctaText, body: banner(c, t.contact) + `<section class="band"><div class="wrap split"><div><h2>${t.ctaTitle}</h2><p>${t.ctaText}</p>${form}
<h2>${t.office}</h2><dl>${row(t.address, site.address[lang], esc(site.address[lang] ?? ''))}${row(t.phone, site.phone, `<a dir="ltr" href="tel:${esc(site.phone ?? '').replace(/\s/g, '')}">${esc(site.phone ?? '')}</a>`)}${row(t.email, site.email, `<a href="mailto:${esc(site.email ?? '')}">${esc(site.email ?? '')}</a>`)}</dl></div>
<aside class="box"><h2>${t.network}</h2><p>${t.networkText}</p><a class="btn green" href="${site.networkDirectoryUrl}">${t.networkCta}</a></aside></div></section>` };
  },

  'legal/': c => ({ title: c.t.legal, desc: c.t.disclaimerText[0], body: banner(c, c.t.legal) +
    `<section class="band"><div class="wrap narrow">${site.approvals.legalAndPrivacyReviewed ? '' : `<p><mark class="tbc">${c.t.legalPending}</mark></p>`}<h2>${c.t.disclaimerTitle}</h2><p>${disclaimer(c)}</p>${paras(c.t.disclaimerText)}<h2>${c.t.privacyTitle}</h2>${paras(c.t.privacyText)}</div></section>` })
};
for (const s of services) pages[`services/${s.slug}/`] = c => ({ title: s.name[c.lang], desc: s.summary[c.lang], body:
  banner(c, s.name[c.lang], { sub: s.summary[c.lang], back: ['services/', c.t.services] }) +
  `<section class="band"><div class="wrap split"><div><p class="intro">${esc(s.intro[c.lang])}</p><h2>${c.t.helpWith}</h2><ul class="ticks">${s.offerings[c.lang].map(o => `<li>${esc(o)}</li>`).join('')}</ul></div>
<aside class="box light"><h2>${c.t.yourContact}</h2><ul class="people one">${s.contacts.map(id => personCard(c, partners.find(p => p.slug === id), 'h3')).join('')}</ul></aside></div></section>` + callout(c) });
for (const p of partners) pages[`people/${p.slug}/`] = c => ({ title: p.name[c.lang], desc: p.title[c.lang] ? `${p.name[c.lang]}, ${p.title[c.lang]}` : p.name[c.lang], body:
  `<section class="banner profile"><img class="symbol" src="${c.asset('img/symbol-white.svg')}" alt="" width="71" height="79"><div class="wrap"><div>
<a class="crumb" href="${c.url('people/')}" aria-label="${esc(c.t.back)} ${esc(c.t.people)}">${icon.back}<span>${c.t.people}</span></a>
<h1>${esc(p.name[c.lang])}</h1><p class="job">${jobTitle(c, p)}</p><p>${c.t.site}</p>${linkedin(p)}<a class="btn green" href="${c.url('contact/')}">${c.t.contact}</a></div>${photo(c, p, 280)}</div></section>
<section class="band"><div class="wrap narrow">${p.bio[c.lang] ? paras(p.bio[c.lang]) : `<p><mark class="tbc">${c.t.bioPending}</mark></p>`}<h2>${c.t.qualifications}</h2><p>${p.credentials[c.lang] ? esc(p.credentials[c.lang]) : c.tbc(c.t.qualifications)}</p>${p.email || p.mobile ? `<h2>${c.t.contact}</h2><dl>${p.email ? `<dt>${c.t.email}</dt><dd><a dir="ltr" href="mailto:${esc(p.email)}">${esc(p.email)}</a></dd>` : ''}${p.mobile ? `<dt>${c.t.mobile}</dt><dd><a dir="ltr" href="tel:${esc(p.mobile).replace(/\s/g, '')}">${esc(p.mobile)}</a></dd>` : ''}</dl>` : ''}</div></section>` });

// ---------- write ----------
function layout(c, page) {
  const { lang, t } = c, abs = l => `${site.url}/${c.full(l, c.path)}`;
  const is404 = c.path === '404';
  return `<!DOCTYPE html>
<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(page.title)} | ${esc(t.site)}</title><meta name="description" content="${esc(page.desc)}">
${site.draft || is404 ? '<meta name="robots" content="noindex, nofollow">' : ''}
${is404 ? '' : `<link rel="canonical" href="${abs(lang)}">${langs.length < 2 ? '' : langs.map(l => `<link rel="alternate" hreflang="${l}" href="${abs(l)}">`).join('')}`}
<meta property="og:title" content="${esc(page.title)}"><meta property="og:description" content="${esc(page.desc)}"><meta property="og:type" content="website">
<link rel="icon" href="${c.asset('img/favicon.svg')}" type="image/svg+xml"><link rel="stylesheet" href="${c.asset('styles.css')}"><script defer src="${c.asset('nav.js')}"></script></head>
<body>${header(c)}<main id="main">${page.body}</main>${footer(c)}</body></html>`.replace(/\n+/g, '\n');
}
rmSync(out, { recursive: true, force: true });
cpSync(join(root, 'assets'), join(out, 'assets'), { recursive: true });
for (const f of ['styles.css', 'nav.js']) cpSync(join(root, 'src', f), join(out, 'assets', f));
let n = 0;
for (const lang of langs) for (const [path, make] of Object.entries(pages)) {
  const c = ctx(lang, path), dir = join(out, c.full(lang, path));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), layout(c, make(c))); n++;
}
const nf = ctx('en', '404');
writeFileSync(join(out, '404.html'), layout(nf, { title: nf.t.nfTitle, desc: nf.t.nfText, body: banner(nf, nf.t.nfTitle, { sub: nf.t.nfText, extra: `<a class="btn green" href="${nf.url('')}">${nf.t.home}</a>` }) }));
if (site.draft) writeFileSync(join(out, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
else {
  writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
  writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${langs.map(l => l === 'ar' ? 'ar/' : '').flatMap(l => Object.keys(pages).map(p => `<url><loc>${site.url}/${l}${p}</loc></url>`)).join('\n')}\n</urlset>\n`);
}
console.log(`Built ${n} pages to ${out}. Outstanding items: ${todo.length}${todo.length ? ' (npm run check:release lists them)' : ''}`);

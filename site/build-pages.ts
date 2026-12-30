// Turns page.html and gallery.html into one HTML file per language, plus the sitemap.
// Pure: returns strings. vite.config.ts writes them; tests/pages.test.ts checks them.
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { siClaude, siGithub, siGoogle, siNpm, siPerplexity } from 'simple-icons';
import { LANGS, PAGE, SITE, t, ui } from './i18n';

export const here = dirname(fileURLToPath(import.meta.url));
const VERSION: string = JSON.parse(readFileSync(resolve(here, '../package.json'), 'utf8')).version;

export interface Template {
  id: string;
  src: string;
  /** Path under each language root, '' or 'gallery/'. */
  sub: string;
  title: string;
  desc: string;
}

export const TEMPLATES: Template[] = [
  { id: 'home', src: 'page.html', sub: '', title: 'meta.title', desc: 'meta.desc' },
  { id: 'gallery', src: 'gallery.html', sub: 'gallery/', title: 'gal.meta.title', desc: 'gal.meta.desc' },
];

const esc = (s: string) => s.replace(/&(?!nbsp;)/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const strip = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ');

// Brand marks from Simple Icons (CC0). OpenAI and Grok aren't there, so those get plain shapes, not copied logos.
const svg = (d: string, extra = '') => `<svg viewBox="0 0 24 24" aria-hidden="true"${extra}><path d="${d}"/></svg>`;
export const ICONS: Record<string, string> = {
  github: svg(siGithub.path),
  npm: svg(siNpm.path),
  claude: svg(siClaude.path),
  perplexity: svg(siPerplexity.path),
  google: svg(siGoogle.path),
  chat: svg('M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm0 2v10h2v2l2.3-2H20V6H4Z'),
  grok: svg('M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm4.6 2 1.4 1.4L7.4 18 6 16.6 16.6 6Z'),
  sun: svg('M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0-6 1 3h-2l1-3Zm0 22-1-3h2l-1 3ZM1 12l3-1v2l-3-1Zm22 0-3 1v-2l3 1ZM4.2 4.2l2.8 1.4L5.6 7 4.2 4.2Zm15.6 15.6L17 18.4l1.4-1.4 1.4 2.8Zm0-15.6L18.4 7 17 5.6l2.8-1.4ZM4.2 19.8 5.6 17 7 18.4l-2.8 1.4Z', ' class="sun"'),
  check: svg('M9.5 16.6 4.9 12l-1.4 1.4 6 6L21 7.9l-1.4-1.4L9.5 16.6Z'),
  soundoff: '<svg viewBox="0 0 24 24" aria-hidden="true" class="snd-off"><path d="M3 9h4l5-4v14l-5-4H3V9Z"/><path d="m16 9.5 5 5m0-5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  soundon: '<svg viewBox="0 0 24 24" aria-hidden="true" class="snd-on"><path d="M3 9h4l5-4v14l-5-4H3V9Z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  menu: svg('M3 6.5h18v2H3v-2Zm0 4.5h18v2H3v-2Zm0 4.5h18v2H3v-2Z'),
  moon: svg('M14.5 2.5A9.5 9.5 0 1 0 21.5 15a7.5 7.5 0 0 1-7-12.5Z', ' class="moon"'),
};

const ASK = [
  ['ChatGPT', 'https://chatgpt.com/?q=', 'chat'],
  ['Claude', 'https://claude.ai/new?q=', 'claude'],
  ['Perplexity', 'https://www.perplexity.ai/search?q=', 'perplexity'],
  ['Google AI Mode', 'https://www.google.com/search?udm=50&q=', 'google'],
  ['Grok', 'https://grok.com/?q=', 'grok'],
];

function seo(code: string, tpl: Template): string {
  const lang = LANGS.find((l) => l.code === code)!;
  const url = `${SITE}${lang.path}${tpl.sub}`;
  const alternates = LANGS.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${SITE}${l.path}${tpl.sub}" />`).join('\n  ');
  const others = LANGS.filter((l) => l.code !== code).map((l) => `<meta property="og:locale:alternate" content="${l.og}" />`).join('\n  ');
  const app = {
    '@type': 'SoftwareApplication', '@id': `${SITE}/#app`, name: 'Chirpling', url: `${SITE}${lang.path}`,
    description: t(code, 'meta.desc'), inLanguage: code,
    applicationCategory: 'DeveloperApplication', operatingSystem: 'Any (runs in web browsers)',
    softwareVersion: VERSION, license: 'https://opensource.org/licenses/MIT', image: `${SITE}/og.png`,
    downloadUrl: 'https://www.npmjs.com/package/chirpling', installUrl: 'https://www.npmjs.com/package/chirpling',
    screenshot: `${SITE}/og.png`, isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    author: { '@type': 'Person', name: 'Ahad Ali', url: 'https://ahadali.netlify.app', sameAs: ['https://github.com/ahadalireach'] },
    sameAs: ['https://github.com/ahadalireach/chirpling', 'https://www.npmjs.com/package/chirpling'],
  };
  const graph: unknown[] = [
    { '@type': 'WebSite', '@id': `${SITE}/#site`, url: `${SITE}/`, name: 'Chirpling', inLanguage: LANGS.map((l) => l.code) },
    app,
  ];
  if (tpl.id === 'home') {
    graph.push(
      {
        '@type': 'SoftwareSourceCode', name: 'chirpling', codeRepository: 'https://github.com/ahadalireach/chirpling',
        programmingLanguage: 'TypeScript', runtimePlatform: 'Web browsers', license: 'https://opensource.org/licenses/MIT',
        targetProduct: { '@id': `${SITE}/#app` },
      },
      {
        '@type': 'FAQPage', inLanguage: code,
        mainEntity: [1, 2, 3, 4, 5].map((n) => ({
          '@type': 'Question', name: strip(t(code, `faq.q${n}`)),
          acceptedAnswer: { '@type': 'Answer', text: strip(t(code, `faq.a${n}`)) },
        })),
      },
    );
  } else {
    graph.push({
      '@type': 'CollectionPage', name: strip(t(code, tpl.title)), description: strip(t(code, tpl.desc)), url,
      inLanguage: code, isPartOf: { '@id': `${SITE}/#site` }, about: { '@id': `${SITE}/#app` },
    }, {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Chirpling', item: `${SITE}${lang.path}` },
        { '@type': 'ListItem', position: 2, name: strip(t(code, 'nav.gallery')), item: url },
      ],
    });
  }
  return [
    `<link rel="canonical" href="${url}" />`,
    alternates,
    `<link rel="alternate" hreflang="x-default" href="${SITE}/${tpl.sub}" />`,
    // For agents: the Markdown version of the page (written in English only) and the catalog of what the site offers them.
    ...(code === 'en' ? [`<link rel="alternate" type="text/markdown" href="${SITE}/${tpl.sub}index.md" />`] : []),
    `<link rel="ai-catalog" href="/.well-known/ai-catalog.json" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:locale" content="${lang.og}" />`,
    others,
    `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`,
  ].join('\n  ');
}

function read(file: string): string {
  return readFileSync(resolve(here, file), 'utf8').replace(/\r\n/g, '\n');
}

export interface Page {
  /** Path relative to site/, e.g. 'index.html' or 'de/gallery/index.html'. */
  file: string;
  /** Rollup input name. */
  name: string;
  html: string;
}

/** Links that leave the site open in a new tab. */
const newTab = (html: string) =>
  html.replace(/<a href="(https?:\/\/[^"]+)"(?![^>]*\btarget=)/g, '<a href="$1" target="_blank" rel="noopener"');

function partials(): Record<string, string> {
  return {
    head: read('partials/head.html'),
    header: read('partials/header.html'),
    footer: read('partials/footer.html'),
  };
}

/** Fills one template for one language. `seoHtml` goes where the head partial has {{SEO}}. */
function fill(source: string, tpl: Template, code: string, path: string, parts: Record<string, string>, seoHtml: string, extra: Record<string, string> = {}): string {
  const prompt = encodeURIComponent(strip(t(code, 'ask.prompt'))).replace(/'/g, '%27');
  const ask = ASK.map(([name, url, icon]) => `<a href="${url}${prompt}" target="_blank" rel="noopener">${ICONS[icon]}${name}</a>`).join('\n      ');
  const langs = LANGS.map((l) =>
    `<a href="${l.path}${tpl.sub}" hreflang="${l.code}" lang="${l.code}"${l.code === code ? ' aria-current="page"' : ''}>${l.name}</a>`,
  ).join('\n      ');
  let html = source.replace(/\{\{> (\w+)\}\}/g, (_, k) => {
    if (!(k in parts)) throw new Error(`${tpl.src}: unknown partial ${k}`);
    return parts[k].trimEnd();
  });
  for (const [k, v] of Object.entries(extra)) html = html.replace(`{{${k}}}`, v);
  html = html
    .replace(/\{\{(a:)?PAGE\.(title|desc)\}\}/g, (_, a, w: 'title' | 'desc') => `{{${a ?? ''}${tpl[w]}}}`)
    .replace('{{SEO}}', seoHtml)
    .replace('{{ASK}}', ask)
    .replace('{{LANGS}}', langs)
    .replace('{{SOUND_OFF}}', ui(code).soundOff)
    .replace(/\{\{VERSION\}\}/g, VERSION)
    .replace(/\{\{ICON:(\w+)\}\}/g, (_, k) => {
      if (!(k in ICONS)) throw new Error(`${tpl.src}: unknown icon ${k}`);
      return ICONS[k];
    })
    .replace(/\{\{lang\}\}/g, code)
    .replace(/\{\{home\}\}/g, path)
    .replace(/\{\{a:([\w.]+)\}\}/g, (_, k) => {
      if (!(k in PAGE.en)) throw new Error(`${tpl.src}: unknown key ${k}`);
      return esc(strip(t(code, k)));
    })
    .replace(/\{\{([\w.]+)\}\}/g, (_, k) => {
      if (!(k in PAGE.en)) throw new Error(`${tpl.src}: unknown key ${k}`);
      return t(code, k);
    });
  if (tpl.id === 'gallery') html = html.replace('data-nf="nav.gallery"', 'aria-current="page" data-nf="nav.gallery"');
  if (html.includes('{{')) throw new Error(`${tpl.src} (${code}): unfilled placeholder near "${html.slice(html.indexOf('{{'), html.indexOf('{{') + 40)}"`);
  return newTab(html);
}

export function renderPages(): Page[] {
  const parts = partials();
  const pages: Page[] = [];
  for (const tpl of TEMPLATES) {
    const source = read(tpl.src).replace(/<!--[^\n]*-->\n/, '');
    for (const { code, path } of LANGS) {
      const html = fill(source, tpl, code, path, parts, seo(code, tpl));
      pages.push({ file: `${path.slice(1)}${tpl.sub}index.html`, name: `${code}-${tpl.id}`, html });
    }
  }
  return pages;
}

/** Strings the not-found page swaps in for the language in the URL (/de/..., /ja/...). */
export const NOT_FOUND_KEYS = ['nf.title', 'nf.h1', 'nf.p', 'nf.say', 'nav.build', 'nav.gallery', 'nav.docs', 'nav.main', 'nav.menu', 'theme.label', 'ask.label', 'foot.source', 'foot.issue', 'foot.tm'];
/** Strings that carry their own markup (a link); they come from i18n.ts, never from the visitor. */
export const NOT_FOUND_HTML_KEYS = ['foot.made'];
export const NOT_FOUND: Template = { id: '404', src: 'not-found.html', sub: '', title: 'nf.title', desc: 'nf.desc' };

/** One 404.html for the whole site (the host serves it for any missing path), in English with every language inside. */
export function renderNotFound(): Page {
  const text: Record<string, Record<string, string>> = {};
  for (const l of LANGS) {
    const entry: Record<string, string> = { code: l.code, path: l.path };
    for (const k of NOT_FOUND_KEYS) entry[k] = strip(t(l.code, k));
    for (const k of NOT_FOUND_HTML_KEYS) entry[k] = newTab(t(l.code, k));
    text[l.path.replace(/\//g, '')] = entry;
  }
  const json = JSON.stringify(text).replace(/</g, '\\u003c');
  const source = read(NOT_FOUND.src).replace(/<!--[^\n]*-->\n/, '');
  const html = fill(source, NOT_FOUND, 'en', '/', partials(), '<meta name="robots" content="noindex" />', { NF_TEXT: json });
  return { file: '404.html', name: 'not-found', html };
}

export function sitemap(date = new Date().toISOString().slice(0, 10)): string {
  const urls = TEMPLATES.flatMap((tpl) => {
    const links = LANGS.map((l) => `    <xhtml:link rel="alternate" hreflang="${l.code}" href="${SITE}${l.path}${tpl.sub}"/>`).join('\n');
    return LANGS.map((l) =>
      `  <url>\n    <loc>${SITE}${l.path}${tpl.sub}</loc>\n    <lastmod>${date}</lastmod>\n${links}\n    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/${tpl.sub}"/>\n  </url>`,
    );
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
}

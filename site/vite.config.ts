import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { LANGS, PAGE, SITE, t, ui } from './i18n';

const here = dirname(fileURLToPath(import.meta.url));

const esc = (s: string) => s.replace(/&(?!nbsp;)/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const strip = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ');

const ASK = [
  ['ChatGPT', 'https://chatgpt.com/?q='],
  ['Claude', 'https://claude.ai/new?q='],
  ['Perplexity', 'https://www.perplexity.ai/search?q='],
  ['Google AI Mode', 'https://www.google.com/search?udm=50&q='],
  ['Grok', 'https://grok.com/?q='],
];

function seo(code: string, path: string): string {
  const alternates = LANGS.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${SITE}${l.path}" />`).join('\n  ');
  const lang = LANGS.find((l) => l.code === code)!;
  const others = LANGS.filter((l) => l.code !== code).map((l) => `<meta property="og:locale:alternate" content="${l.og}" />`).join('\n  ');
  const faq = [1, 2, 3, 4, 5].map((n) => ({
    '@type': 'Question',
    name: strip(t(code, `faq.q${n}`)),
    acceptedAnswer: { '@type': 'Answer', text: strip(t(code, `faq.a${n}`)) },
  }));
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite', '@id': `${SITE}/#site`, url: `${SITE}/`, name: 'Chirpling',
        inLanguage: LANGS.map((l) => l.code),
      },
      {
        '@type': 'SoftwareApplication', '@id': `${SITE}/#app`, name: 'Chirpling', url: `${SITE}${path}`,
        description: t(code, 'meta.desc'), inLanguage: code,
        applicationCategory: 'DeveloperApplication', operatingSystem: 'Any (runs in web browsers)',
        softwareVersion: '0.1.0', license: 'https://opensource.org/licenses/MIT',
        image: `${SITE}/og.png`,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        author: { '@type': 'Person', name: 'Ahad Ali', url: 'https://github.com/ahadalireach' },
        sameAs: ['https://github.com/ahadalireach/chirpling', 'https://www.npmjs.com/package/chirpling'],
      },
      {
        '@type': 'SoftwareSourceCode', name: 'chirpling', codeRepository: 'https://github.com/ahadalireach/chirpling',
        programmingLanguage: 'TypeScript', runtimePlatform: 'Web browsers', license: 'https://opensource.org/licenses/MIT',
        targetProduct: { '@id': `${SITE}/#app` },
      },
      { '@type': 'FAQPage', inLanguage: code, mainEntity: faq },
    ],
  };
  return [
    `<link rel="canonical" href="${SITE}${path}" />`,
    alternates,
    `<link rel="alternate" hreflang="x-default" href="${SITE}/" />`,
    `<meta property="og:url" content="${SITE}${path}" />`,
    `<meta property="og:locale" content="${lang.og}" />`,
    others,
    `<script type="application/ld+json">${JSON.stringify(graph).replace(/</g, '\\u003c')}</script>`,
  ].join('\n  ');
}

/** Writes index.html for every language from page.html, plus sitemap.xml and llms.txt. */
function writePages(): Record<string, string> {
  const template = readFileSync(resolve(here, 'page.html'), 'utf8').replace(/<!-- Source for every language.*?-->\n/, '');
  const inputs: Record<string, string> = {};
  for (const { code, path } of LANGS) {
    const prompt = encodeURIComponent(strip(t(code, 'ask.prompt')));
    const ask = ASK.map(([name, url]) => `<a href="${url}${prompt}" rel="noopener" target="_blank">${name}</a>`).join('\n      ');
    const langs = LANGS.map((l) =>
      l.code === code
        ? `<a href="${l.path}" hreflang="${l.code}" lang="${l.code}" aria-current="page">${l.name}</a>`
        : `<a href="${l.path}" hreflang="${l.code}" lang="${l.code}">${l.name}</a>`,
    ).join('\n      ');
    const html = template
      .replace('{{SEO}}', seo(code, path))
      .replace('{{ASK}}', ask)
      .replace('{{LANGS}}', langs)
      .replace('{{SOUND_OFF}}', ui(code).soundOff)
      .replace(/\{\{lang\}\}/g, code)
      .replace(/\{\{home\}\}/g, path)
      .replace(/\{\{a:([\w.]+)\}\}/g, (_, k) => esc(strip(t(code, k))))
      .replace(/\{\{([\w.]+)\}\}/g, (_, k) => {
        if (!(k in PAGE.en)) throw new Error(`page.html: unknown key ${k}`);
        return t(code, k);
      });
    const file = resolve(here, `.${path}index.html`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, html);
    inputs[code] = file;
  }

  const today = new Date().toISOString().slice(0, 10);
  const links = LANGS.map((l) => `    <xhtml:link rel="alternate" hreflang="${l.code}" href="${SITE}${l.path}"/>`).join('\n');
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${LANGS.map((l) => `  <url>\n    <loc>${SITE}${l.path}</loc>\n    <lastmod>${today}</lastmod>\n${links}\n    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/"/>\n  </url>`).join('\n')}
</urlset>
`;
  writeFileSync(resolve(here, 'public/sitemap.xml'), sitemap);
  return inputs;
}

export default defineConfig(() => ({
  publicDir: 'public',
  build: { outDir: 'dist', emptyOutDir: true, target: 'es2020', rollupOptions: { input: writePages() } },
  plugins: [
    {
      name: 'chirpling-pages',
      configureServer(server) {
        server.watcher.add([resolve(here, 'page.html'), resolve(here, 'i18n.ts')]);
        server.watcher.on('change', (f) => {
          if (f.endsWith('page.html')) writePages();
        });
      },
    },
  ],
}));

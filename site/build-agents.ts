// Files for AI agents and search engines, made from the README, llms.txt and the option lists in src/draw.ts,
// so they can't drift from the code. Pure: returns path -> text (paths under site/public). vite.config.ts writes them.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ACCESSORIES, FACES, MOODS, SHAPES } from '../src/draw';
import { here } from './build-pages';
import { SITE } from './i18n';

const read = (p: string) => readFileSync(resolve(here, p), 'utf8');
const VERSION: string = JSON.parse(read('../package.json')).version;

/** The skill an agent reads to add a mascot to a project. Served as-is; its digest goes into the index. */
export const SKILL_PATH = '.well-known/agent-skills/chirpling/SKILL.md';

const list = (xs: readonly string[]) => xs.join(', ');

function galleryMarkdown(): string {
  return `# Chirpling gallery

> Every Chirpling design in one place: ${SHAPES.length} bodies, ${FACES.length} pairs of eyes, ${ACCESSORIES.length} extras and ${MOODS.length} moods: ${(SHAPES.length * FACES.length * ACCESSORIES.length * MOODS.length).toLocaleString('en-US')} designs, in twelve colour sets. Free to use under the MIT licence.

Page for people: ${SITE}/gallery/ (filters, copy the code, download SVG or PNG).

## Options

- shape: ${list(SHAPES)}
- face: ${list(FACES)}
- accessory: ${list(ACCESSORIES)}
- mood: ${list(MOODS)}
- color, accent, ink: any CSS colour

## Use a design

- HTML: \`<script src="https://cdn.jsdelivr.net/npm/chirpling"></script>\` then \`<chirp-ling shape="ghost" accessory="halo" mood="happy"></chirp-ling>\`
- React: \`import { Chirpling } from 'chirpling/react'\` then \`<Chirpling shape="ghost" accessory="halo" mood="happy" />\`
- Image (README, Notion, docs): \`${SITE}/api/svg?shape=ghost&accessory=halo&mood=happy\` (add \`animate=0\` for a still image)
- From a name or user ID: \`seed="ada"\` on the element, or \`${SITE}/api/svg?seed=ada\` for the image

More: ${SITE}/llms.txt
`;
}

function openapi(): string {
  const enumParam = (name: string, values: readonly string[], description: string) =>
    ({ name, in: 'query', required: false, description, schema: { type: 'string', enum: [...values] } });
  const textParam = (name: string, description: string, extra: Record<string, unknown> = {}) =>
    ({ name, in: 'query', required: false, description, schema: { type: 'string', ...extra } });
  const flagParam = (name: string, description: string) =>
    ({ name, in: 'query', required: false, description, schema: { type: 'string', enum: ['1', '0', 'true', 'false', 'yes', 'no', 'on', 'off'], default: '1' } });
  return JSON.stringify({
    openapi: '3.1.0',
    info: {
      title: 'Chirpling image API',
      version: VERSION,
      description: 'Draws a Chirpling mascot as an SVG image, animated by default. Free, no key, no sign-up. For places where scripts cannot run: README files, Notion, docs, emails that allow SVG.',
      license: { name: 'MIT', identifier: 'MIT' },
      contact: { name: 'Ahad Ali', url: 'https://ahadali.netlify.app' },
    },
    externalDocs: { description: 'Docs', url: `${SITE}/#docs` },
    servers: [{ url: SITE }],
    paths: {
      '/api/svg': {
        get: {
          operationId: 'drawMascot',
          summary: 'Draw a mascot as an SVG image',
          description: 'Every parameter is optional. A seed picks a whole look from any text (a name, username or user ID); the other parameters override parts of it.',
          parameters: [
            textParam('seed', 'Any text; the same text always gives the same mascot (up to 100 characters).', { maxLength: 100 }),
            enumParam('shape', SHAPES, 'Body.'),
            enumParam('face', FACES, 'Eyes.'),
            enumParam('mood', MOODS, 'Expression and motion.'),
            enumParam('accessory', ACCESSORIES, 'Extra on the head or face.'),
            textParam('color', 'Body colour: a hex value without #, like ffb627, or a CSS colour name.'),
            textParam('accent', 'Accent colour (cheeks, feet, extras), same format as color.'),
            textParam('ink', 'Colour of the eyes and mouth, same format as color.'),
            flagParam('arms', 'Draw the arms.'),
            flagParam('feet', 'Draw the feet.'),
            flagParam('animate', 'Animate the SVG; 0 gives a still image.'),
            { name: 'size', in: 'query', required: false, description: 'Width in pixels (8 to 2048).', schema: { type: 'integer', minimum: 8, maximum: 2048, default: 160 } },
            textParam('label', 'Accessible name of the image.', { default: 'Chirpling mascot' }),
          ],
          responses: { 200: { description: 'The mascot', content: { 'image/svg+xml': { schema: { type: 'string' } } } } },
        },
      },
    },
  }, null, 2) + '\n';
}

export function agentFiles(): Record<string, string> {
  const llms = read('public/llms.txt');
  const readme = read('../README.md');
  const skill = read(`public/${SKILL_PATH}`);
  return {
    // Markdown versions of the two main pages, served when an agent asks for text/markdown (see vercel.json).
    'index.md': llms,
    'gallery/index.md': galleryMarkdown(),
    'llms-full.txt': `${llms.trimEnd()}\n\n---\n\n# Full documentation (README, version ${VERSION})\n\n${readme}`,
    'openapi.json': openapi(),
    '.well-known/agent-skills/index.json': JSON.stringify({
      $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json',
      skills: [{
        name: 'chirpling',
        type: 'skill-md',
        description: 'Add an animated Chirpling mascot to a web page or README: install, attributes, moods, speech bubble, React, and the image API.',
        url: `${SITE}/${SKILL_PATH}`,
        digest: `sha256:${createHash('sha256').update(skill).digest('hex')}`,
      }],
    }, null, 2) + '\n',
  };
}

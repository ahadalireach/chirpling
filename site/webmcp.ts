// Lets AI agents in the browser make a mascot through WebMCP. Feature-detected: browsers without it skip this.
import { ACCESSORIES, DEFAULT_LOOK, FACES, lookFromSeed, MOODS, SHAPES } from '../src/index.js';
import { imageUrl, snippet, svgText, type Design } from './snippets';

const description =
  'Make a Chirpling mascot (a small animated character for web pages) and get its SVG, the HTML and React code, and an image link. ' +
  'Pass a seed (a name or username) for a repeatable avatar; other options override parts of it.';

const inputSchema = {
  type: 'object',
  properties: {
    seed: { type: 'string', description: 'Any text; the same text always gives the same mascot.', maxLength: 100 },
    shape: { type: 'string', enum: [...SHAPES] },
    face: { type: 'string', enum: [...FACES] },
    mood: { type: 'string', enum: [...MOODS] },
    accessory: { type: 'string', enum: [...ACCESSORIES] },
    color: { type: 'string', description: 'Body colour, any CSS colour such as #ffc145.' },
    accent: { type: 'string', description: 'Accent colour for cheeks, feet and extras.' },
  },
} as const;

const outputSchema = {
  type: 'object',
  properties: { svg: { type: 'string' }, html: { type: 'string' }, react: { type: 'string' }, imageUrl: { type: 'string' } },
} as const;

type Input = Partial<Record<keyof typeof inputSchema.properties, string>>;

const pick = <T extends string>(list: readonly T[], v: string | undefined, fallback: T): T =>
  list.includes(v as T) ? (v as T) : fallback;

function make(input: Input) {
  const base = { ...DEFAULT_LOOK, accessory: 'none', mood: 'idle', ...(input.seed ? lookFromSeed(input.seed.slice(0, 100)) : {}) };
  const d: Design = {
    shape: pick(SHAPES, input.shape, base.shape),
    face: pick(FACES, input.face, base.face),
    accessory: pick(ACCESSORIES, input.accessory, base.accessory as (typeof ACCESSORIES)[number]),
    mood: pick(MOODS, input.mood, base.mood as (typeof MOODS)[number]),
    color: input.color || base.color, accent: input.accent || base.accent, ink: base.ink,
    arms: true, feet: true, still: false,
  };
  const result = { svg: svgText(d, 160), html: snippet('html', d), react: snippet('react', d), imageUrl: imageUrl(d, 160) };
  return { content: [{ type: 'text', text: JSON.stringify(result) }], structuredContent: result };
}

interface ToolHost { registerTool(tool: unknown, options?: unknown): unknown }

export function registerAgentTools(): void {
  const w = window as unknown as { toolManager?: ToolHost };
  const doc = document as unknown as { modelContext?: ToolHost };
  const name = 'make_mascot';
  const title = 'Make a mascot';
  const execute = async (input: Input) => make(input ?? {});
  const annotations = { readOnlyHint: true };
  try {
    if (w.toolManager?.registerTool) {
      Promise.resolve(w.toolManager.registerTool({ name, naturalLanguageProperties: { title, description, inputSchema, outputSchema, annotations }, execute })).catch(() => {});
    } else if (doc.modelContext?.registerTool) {
      Promise.resolve(doc.modelContext.registerTool({ name, title, description, inputSchema, annotations, execute })).catch(() => {});
    }
  } catch {
    // An older or different WebMCP build: the page works the same without it.
  }
}

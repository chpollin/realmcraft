// The game as an MCP server over stdio, for harnesses that connect tools
// directly. It adds nothing to the rules; every tool is one command of session.js.
import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod';
import { FLAGS, VERBS, WHENS } from './core/game.js';
import { MAX_MOVES } from './core/state.js';
import { TRAITS } from './core/traits.js';
import { guide, run } from './session.js';

const trait = z.enum(Object.keys(TRAITS));
const game = z.string().optional().describe('Kennung des Spiels, ohne Angabe das zuletzt gespielte');
const moves = z.array(z.looseObject({ do: z.enum(Object.keys(VERBS)) })).max(MAX_MOVES)
  .describe(`Null bis ${MAX_MOVES} Züge. Angaben je Zug: ${Object.entries(VERBS).map(([k, v]) => (v ? `${k}: ${v}` : k)).join('; ')}`);
const override = z.boolean().optional().describe('sich über eine verlorene Abstimmung hinwegsetzen');
const effects = z.record(z.string(), z.number().int());

const TOOLS = {
  worlds: ['Welten und laufende Spiele. Mit world die Szene vor dem ersten Zug, mit template: true der Bauplan für eine eigene Welt.', { template: z.boolean().optional(), world: z.string().optional() }],
  found: ['Beginnt ein Spiel in einer vorhandenen oder eigenen Welt.', {
    world: z.union([z.string(), z.looseObject({})]).describe('id einer Welt oder ein ganzes Weltobjekt'),
    creed: z.string().optional().describe('was für eine Gemeinschaft es werden soll, in den Worten der spielenden Person'),
    creedTraits: z.array(trait).max(3).optional().describe('die Haltungen, die diesem Satz entsprechen'),
    rounds: z.number().int().min(3).max(12).optional().describe('Runden bis zur Prüfung, ohne Angabe zehn'),
    role: z.string().optional(), seed: z.number().int().optional() }],
  look: ['Was die spielende Person jetzt wissen kann.', { game }],
  talk: ['Spricht mit einer Person, mit denen vor der Tür (visitors) oder mit Gefangenen (captives). Begrenzt je Runde.', { game, who: z.string() }],
  weigh: ['Zeigt die absehbaren Folgen einer Tat und was ungewiss bleibt. Ändert nichts am Spiel.', { game, moves, override }],
  act: ['Führt eine abgewogene Tat aus. Endgültig.', { game, moves, override, said: z.string().describe('die Tat in den eigenen Worten der spielenden Person') }],
  propose: ['Fügt einer offenen Deutung eine eigene hinzu, die aus dieser Geschichte kommt.', { game, reading: z.object({
    trait, person: z.string().optional(), eye: z.enum(['gain', 'pay', 'use', 'say']), name: z.string(), law: z.string(), line: z.string(),
    signs: z.array(z.enum(FLAGS)).min(1).max(2), when: z.enum(WHENS.filter((w) => !['any', 'promise'].includes(w))),
    demand: z.union([z.object({ any: z.array(trait) }), z.object({ not: z.array(trait) })]), gift: effects, burden: effects }) }],
  trace: ['Woher ein Brauch kommt: die Taten dahinter in den Worten der spielenden Person.', { game, custom: z.string() }],
  record: ['Hält deine Erzählung einer gespielten Runde für die Chronik fest.', { game, round: z.number().int().describe('0 für die Eröffnung'), text: z.string() }],
  chronicle: ['Die ganze bisherige Geschichte.', { game }],
};

serveStdio(() => {
  const server = new McpServer({ name: 'realmcraft', version: '1' }, { instructions: guide() });
  for (const [name, [description, shape]] of Object.entries(TOOLS)) {
    const readOnly = ['worlds', 'look', 'weigh', 'trace', 'chronicle'].includes(name);
    server.registerTool(name, { description, inputSchema: z.object(shape), annotations: { readOnlyHint: readOnly, openWorldHint: false } }, (args) => {
      const out = run(name, args);
      return { content: [{ type: 'text', text: JSON.stringify(out) }], ...(out.refused ? { isError: true } : {}) };
    });
  }
  return server;
});

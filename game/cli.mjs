// The game for any harness with a shell.
//   node game/cli.mjs guide
//   node game/cli.mjs <command> ['<json>' | -]     (- reads the JSON from stdin)
import { readFileSync } from 'node:fs';
import { guide, run } from './session.js';

const [name, raw] = process.argv.slice(2);
if (!name || name === 'guide') {
  console.log(guide());
} else {
  if (raw === undefined && !['worlds', 'look', 'chronicle'].includes(name)) {
    console.error(`Angaben fehlen: node game/cli.mjs ${name} '<json>', oder node game/cli.mjs ${name} - mit dem JSON auf der Standardeingabe.`);
    process.exit(2);
  }
  let args;
  try {
    args = raw === undefined ? {} : JSON.parse(raw === '-' ? readFileSync(0, 'utf8') : raw);
  } catch (err) {
    console.error(`Die Angaben sind kein gültiges JSON: ${err.message}`);
    process.exit(2);
  }
  const out = run(name, args);
  console.log(JSON.stringify(out, null, 1));
  if (out.refused) process.exitCode = 1;
}

// One number names one state, so every place that names the version names the same one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const found = (path, pattern) => read(path).match(pattern)?.slice(1).join(', ');

test('the published version is the same everywhere, and a state after it is marked as such', () => {
  const [version, state] = (found('CHANGELOG.md', /^## (\d+\.\d+\.\d+), \d{4}-\d\d-\d\d, (built|reviewed|validated)$/m) ?? '').split(', ');
  assert.ok(version && state, 'the changelog names number, date and review state');
  assert.equal(found('README.md', /version (\d+\.\d+\.\d+), (built|reviewed|validated)/i), `${version}, ${state}`);
  assert.equal(found('CITATION.cff', /^version: "?([\d.]+)"?\s*$/m), version);
  assert.equal(JSON.parse(read('codemeta.json')).version, version);
  const here = JSON.parse(read('package.json')).version, lock = JSON.parse(read('package-lock.json'));
  assert.deepEqual([lock.version, lock.packages[''].version], [here, here]);
  if (here !== version) assert.match(here, /-dev$/, 'after a release the next number carries -dev');
});

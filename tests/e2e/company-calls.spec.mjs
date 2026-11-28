import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { publishWorkshop } from '../../engine/harness/workshop.js';
import { startServer } from '../lib/server.mjs';
import { Campaign, expectExit } from '../acceptance/lib/harness.js';

test('the theatre call book follows both preparations across a named restore', async ({ page }) => {
  const root = mkdtempSync(join(tmpdir(), 'rc-company-calls-'));
  mkdirSync(join(root, '_input'));
  const service = await startServer(root);
  const base = 'http://127.0.0.1:' + service.port;
  try {
    const post = async (path, data) => {
      const response = await page.request.post(base + '/api/realms/' + path, {data});
      expect(response.ok(), await response.text()).toBeTruthy();
      return response.json();
    };
    await page.goto(base + '/spielbrett/portale/#dragon');
    const book = page.getByRole('region', { name: 'Company call book' });
    await expect(book).toHaveCount(0);
    const created = page.waitForResponse(r => r.url().endsWith('/api/realms/workshops') && r.request().method() === 'POST');
    await page.getByRole('button', {name:'Copy prompt for AI harness'}).click();
    const { workshop } = await (await created).json();
    const { draft } = await post('draft', {world:'A travelling theatre visits Salt Hall.',
      people:'The troupe shares one afternoon before the next performance.',language:'en',seed:8293});
    const published = publishWorkshop(root, workshop.id, { draft, questions:[], ruleIdeas:[] },
      { expectRev:workshop.rev, generation:workshop.generation });
    const binding = {id:workshop.id,rev:published.rev};
    const { fingerprint } = await post('preview', {draft, workshop:binding});
    const { id } = await post('start', {draft, fingerprint, startKey:randomUUID(), workshop:binding});
    const campaign = new Campaign(root,id);
    const scene = (op, packet, rev) => expectExit(campaign.run('scene',op,campaign.input(op,packet),
      '--expect-rev',String(rev)),[0]).json.scene;
    scene('start', { title: 'The Dragon Has Your Voice', situation: 'The last page is missing.' }, 0);
    scene('activate', { kind: 'theatre', id: 'travelling-theatre', version: 1 }, 1);
    await page.reload();
    const current = book.locator('[aria-current="step"]');
    await expect(current).toHaveText('Opening night');

    const turn = (type, intention, outcome, rev) =>
      scene('turn', { type, intention, outcome, observations: [] }, rev);
    turn('theatre-opening', 'Leave room for the dragon.', 'The dragon waits for his cue.', 2);
    const save = expectExit(campaign.run('save', '--name', 'One company call'), [0]).json.save.slot;
    await page.reload();
    await expect(current).toHaveText('Company call');
    await expect(book).toContainText('One afternoon remains');

    turn('theatre-rehearse', 'Practise the cue.', 'The performers share a cue.', 3);
    await page.reload();
    await expect(current).toHaveText('Salt Hall');
    await expect(book).toContainText('Cue rehearsed');
    await expect(book).toContainText('can improvise together');

    expectExit(campaign.run('load', '--slot', save), [0]);
    await page.reload();
    await expect(current).toHaveText('Company call');
    await expect(book).not.toContainText('Cue rehearsed');

    turn('theatre-repair', 'Test the lift.', 'The lift is ready.', 3);
    await page.reload();
    await expect(current).toHaveText('Salt Hall');
    await expect(book).toContainText('Lift repaired');
    await expect(book).toContainText('can stage an entrance through the floor');
    turn('theatre-lift', 'Raise the dragon.', 'The dragon rises through the floor.', 4);
    await page.reload();
    await expect(current).toHaveCount(0);
    await expect(book).toContainText('The guest show has ended');
  } finally {
    await service.stop();
    rmSync(root, { recursive: true, force: true });
  }
});

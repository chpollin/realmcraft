import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHochland } from '../fixtures/spielbrett/build.mjs';
import { startServer } from '../lib/server.mjs';
import { Campaign, dice, expectExit } from '../acceptance/lib/harness.js';
import { regionName } from '../../engine/world/regions.js';

test('a local campaign companion follows the actual Alder Pass pasture and scene without writing', async ({ page }) => {
  const root = mkdtempSync(join(tmpdir(), 'rc-companion-'));
  mkdirSync(join(root, '_input'));
  const service = await startServer(root);
  const base = 'http://127.0.0.1:' + service.port;
  try {
    const post = async (path, data) => {
      const result = await page.request.post(base + '/api/realms/' + path, {data});
      expect(result.ok(), await result.text()).toBeTruthy();
      return result.json();
    };
    const { draft } = await post('draft', {world:'Snowmelt opens the high pastures. Two villages share the valley.',
      people:'The Ridge Herders take their animals to the pass.', seed:8293, language:'en'});
    draft.world.name = 'Alder Pass';
    draft.world.pastureEcology = 1;
    draft.people.name = 'The Ridge Herders';
    draft.people.way = 'nomadic';
    const { fingerprint } = await post('preview', {draft});
    const { id } = await post('start', {draft, fingerprint, startKey:randomUUID()});
    const campaign = new Campaign(root,id);
    const view = campaign.view();
    const world = await (await page.request.get(base + '/welten/' + view.campaign.world.id + '/welt.json')).json();
    const region = view.map.settlements.find(s => s.people === view.people).regionId;
    const place = regionName(view.map.seed, world, region);
    const writes = [];
    page.on('request', r => { if (r.method() !== 'GET') writes.push(r.method() + ' ' + r.url()); });
    await page.goto(base + '/spielbrett/portale/?campaign=' + id + '#play');
    const article = page.locator('article.campaign-scene');
    await expect(article.getByRole('heading', { name:'Alder Pass' })).toBeVisible();
    await expect(article).toHaveAttribute('data-kind', 'pasture');
    await expect(article).toHaveAttribute('data-wear', '0');
    await expect(article).toContainText(place);
    await expect(article).toContainText(String(view.peoples[view.people].resources.herden));

    const turn = campaign.playTurn({next:dice(31), makeDraft: state => ({
      ...campaign.emptyDraft(state), assign:{hueten:1,nahrung:state.peoples[state.campaign.player].population.core - 1},
    })});
    expect(turn.after.modules.lebensweise.wear[region]).toBe(1);
    await expect(article).toHaveAttribute('data-wear', '1', {timeout:15000});
    const start = campaign.input('scene', {title:'At the ford',situation:'The gatekeeper waits at the ford.'});
    expectExit(campaign.run('scene','start', start,'--expect-rev','0'), [0]);
    await expect(article).toContainText('The gatekeeper waits at the ford.', {timeout:15000});
    expect(writes).toEqual([]);
  } finally {
    await service.stop();
    rmSync(root, {recursive:true,force:true});
  }
});

test('a campaign without pasture shows its own scene and restores the previous passage', async ({ page }) => {
  const root = mkdtempSync(join(tmpdir(), 'rc-companion-scene-'));
  mkdirSync(join(root, '_input'));
  const id = 'archive-return';
  createHochland(root, id);
  const service = await startServer(root);
  const c = new Campaign(root, id);
  try {
    await page.goto('http://127.0.0.1:' + service.port + '/spielbrett/portale/?campaign=' + id + '#play');
    const article = page.locator('.campaign-scene');
    await expect(article).toHaveAttribute('data-kind', 'realm');
    await expect(article).toContainText(c.view().peoples[c.player].name);
    const scene = (op, packet, revision) => expectExit(c.run('scene', op, c.input(op, packet),
      '--expect-rev', String(revision)), [0]);
    scene('start', {title:'At the archive', situation:'The clay archive is opening.'}, 0);
    await expect(article).toHaveAttribute('data-kind','scene',{timeout:15000});
    const slot = expectExit(c.run('save','--name','Opening the archive'),[0]).json.save.slot;
    scene('turn',{type:'listen',intention:'Listen outside the kiln.',outcome:'The potter calls the families inside.',observations:[]},1);
    await expect(article).toContainText('The potter calls the families inside.',{timeout:15000});
    expectExit(c.run('load','--slot',slot),[0]);
    await expect(article).not.toContainText('The potter calls the families inside.',{timeout:15000});
    await expect(article).toContainText('The clay archive is opening.');
    await expect(article).not.toHaveAttribute('data-wear', /.+/);
  } finally {
    await service.stop();
    rmSync(root, {recursive:true,force:true});
  }
});

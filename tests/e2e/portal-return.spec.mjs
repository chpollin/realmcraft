import { test, expect } from '@playwright/test';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { REPO, startServer } from '../lib/server.mjs';

for (const portal of ['rootwitness','orchard']) test(portal + ' follows kernel instruments across tabs, outages and save restores', async ({ page, context }) => {
  const root = mkdtempSync(join(tmpdir(), 'rc-portal-return-'));
  const server = await startServer(root);
  const base = 'http://127.0.0.1:' + server.port;
  const fromRepo = { cwd: REPO, env: { ...process.env, REALMCRAFT_ROOT: root }, encoding: 'utf8' };
  const file = join(root, 'packet.json');
  try {
    await context.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
    await page.goto(base + '/spielbrett/portale/#' + portal);
    const workshopResponse = page.waitForResponse(r => r.url().endsWith('/api/realms/workshops') && r.request().method() === 'POST');
    await page.getByRole('button', { name: 'Copy prompt for AI harness' }).click();
    const { workshop } = await (await workshopResponse).json();
    const draftReply = await page.request.post(base + '/api/realms/draft', { data: {
      world: 'A tidal valley keeps its agreements beneath the roots of an ancient alder.',
      people: 'Three villages meet on the river bank to examine a knot in the causeway.', language: 'en', seed: 8293
    } });
    const { draft } = await draftReply.json();
    writeFileSync(file, JSON.stringify({draft, questions:[], ruleIdeas:[]}));
    execFileSync(process.execPath, ['tools/harness/realm-workshop.mjs', 'publish', '--id', workshop.id, '--root', root, '--file', file,
      '--expect-rev', String(workshop.rev), '--generation', workshop.generation ?? 'legacy'], fromRepo);
    const board = await context.newPage();
    await page.reload();
    const workshopLink = page.getByRole('link', {name:'Open the companion board'});
    await expect(workshopLink).toHaveAttribute('href', '../?workshop=' + workshop.id + '&returnRealm=' + portal);
    const reviewUrl = new URL(await workshopLink.getAttribute('href'), page.url()).href;
    await board.goto(reviewUrl);
    await board.reload();
    await board.locator('#realm-workshop-preview').click();
    const start = board.waitForResponse(r => r.url().endsWith('/api/realms/start'));
    await board.locator('#realm-start').click();
    const { id } = await (await start).json();
    const returned = base + '/spielbrett/portale/?workshop=' + workshop.id + '#' + portal;
    await expect(board).toHaveURL(returned);
    await board.goto(reviewUrl);
    await expect(board).toHaveURL(returned);
    if (portal === 'rootwitness') {
      await board.goto(base + '/spielbrett/?workshop=' + workshop.id + '&returnRealm=orchard');
      await expect(board.locator('#realm-workshop-retry')).toBeVisible();
      await board.goto(base + '/spielbrett/?workshop=' + workshop.id);
      await board.locator('#realm-workshop-retry').click();
      await expect(board).toHaveURL(base + '/spielbrett/?campaign=' + id);
    }
    await board.close();
    const cli = (...args) => JSON.parse(execFileSync(process.execPath, ['engine/cli.mjs',...args,'--campaign',id,'--json'], fromRepo));
    function scene(op, packet, revision) {
      writeFileSync(file, JSON.stringify(packet));
      return cli('scene', op, file, '--expect-rev', String(revision)).scene;
    }
    const situation = 'Three families stand on the bank.';
    const outcome = 'The miller shows the mark left by the previous flood.';
    scene('start', { title:'The Root Witness', situation }, 0);
    const slot = cli('save', '--name','Before the testimony').save.slot;
    scene('activate', {id:'witness', version:1, actionType:'report-flood', requiresFact:'witness-offer',
      examples:{open:[],proven:['witness-offer']}}, 1);
    scene('activate', {id:'witness', version:2, actionType:'report-flood', requiresFact:'miller-agreed',
      examples:{open:[],proven:['miller-agreed']}}, 2);
    scene('activate', {id:'sounding', version:1, actionType:'sound-channel', maxUses:2,
      examples:{available:0,exhausted:2}}, 3);
    const recorded = scene('turn', { type:'ask-miller', intention:'Whose mark is this?', outcome, observations:[] }, 4);
    const tab = await context.newPage();
    await tab.goto(base + '/spielbrett/portale/');
    await expect(tab.locator('#detail-' + portal)).toHaveText(outcome);
    await expect(tab.locator('#detail-schwarm')).not.toContainText(outcome);
    await tab.locator('#portal-' + portal).click();
    await expect(tab.locator('#scene')).toHaveText(outcome);
    const rules = tab.locator('.scene-mechanics');
    const meter = rules.getByRole('meter',{name:'Sound channel uses remaining'});
    await expect(rules).toContainText('Awaiting evidence: miller agreed');
    await expect(rules).not.toContainText('witness offer');
    await expect(meter).toHaveJSProperty('value', 2);
    if (portal === 'orchard') await expect(tab.getByRole('heading',{name:'Bridge survey'})).toHaveCount(0);
    await tab.getByRole('button', {name:'Copy prompt for AI harness'}).click();
    const prompt = await tab.getByRole('textbox', {name:'Game prompt for your AI harness'}).inputValue();
    expect(prompt).toContain('Resume from the last recorded position');
    expect(prompt).toContain(outcome);
    expect(prompt).not.toContain('"storyThreads"');
    expect(prompt).not.toContain('"premise"');
    await expect(tab.getByRole('heading', {name:'The Root Witness',exact:true})).toBeVisible();
    const download = tab.waitForEvent('download');
    await tab.getByRole('button',{name:'Download Realm Document'}).click();
    expect(readFileSync(await (await download).path(),'utf8')).toContain('# The Root Witness\n');
    expect(prompt).toContain(workshop.id);
    expect(cli('scene','read').scene).toEqual(recorded);
    const nextOutcome = 'The miller confirms the flood mark at the sounding site.';
    scene('turn', {type:'sound-channel', intention:'Take one sounding with the miller.', outcome:nextOutcome,
      observations:[{id:'miller-agreed',witness:'Miller',description:'The flood mark is confirmed.'}]}, recorded.revision);
    await tab.reload();
    await expect(rules).toContainText('Established: miller agreed');
    await expect(meter).toHaveJSProperty('value', 1);
    await expect(rules).toContainText('1 of 2 uses remaining');
    await tab.route('**/workshops/*/scene', route => route.abort());
    await tab.reload();
    await expect(tab.getByText('Live scene unavailable.',{ exact:false })).toBeVisible();
    await expect(tab.locator('#scene')).toHaveText(nextOutcome);
    await tab.unroute('**/workshops/*/scene');
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    let hold;
    const held = new Promise(resolve => { hold = resolve; });
    await tab.route('**/workshops/*/scene', async route => {
      const beforeRestore = await route.fetch();
      hold();
      await gate;
      await route.fulfill({response:beforeRestore});
    });
    // An older reply is in flight when another tab observes a named restore.
    await tab.reload({waitUntil:'domcontentloaded'});
    await held;
    try {
      cli('load', '--slot',slot);
      await page.bringToFront();
      await page.reload();
      await expect(page.locator('#scene')).toHaveText(situation);
      await expect(rules).toBeHidden();
      await expect(tab.locator('#scene')).toHaveText(situation);
    } finally { release(); }
    await tab.unrouteAll({behavior:'wait'});
    await expect(tab.locator('#scene')).toHaveText(situation);
    await tab.getByRole('link',{name:'← Realms'}).click();
    await expect(tab.locator('#detail-' + portal)).toHaveText(situation);
  } finally {
    await server.stop();
    rmSync(root, {recursive:true, force:true});
  }
});

test('a portable portal document returns to its own realm and exports unchanged', async ({ page }) => {
  const requests = [];
  await page.route('https://realmcraft.test/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.startsWith('/api/')) { requests.push(path); return route.abort(); }
    return route.fulfill({ path: fileURLToPath(new URL('../..' + (path.endsWith('/') ? path + 'index.html' : path), import.meta.url)) });
  });
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await page.goto('https://realmcraft.test/spielbrett/portale/#schwarm');
  await page.getByRole('button', {name:'Copy prompt for AI harness'}).click();
  const packet = await page.getByRole('textbox',{name:'Game prompt for your AI harness'}).inputValue();
  expect(packet).toContain('<!-- RealmCraft portal: schwarm -->');
  expect(packet).toContain('## Latest consequence');
  expect(packet).toContain('"storyThreads"');
  expect(packet).toContain('Under the old code two flags');
  const newEditionTitle = await page.locator('h1').textContent();
  const doc = '<!-- RealmCraft portal: schwarm -->\n\n# People of the Swarm\n\n## Turn 1\n\nAsk the keeper.\n\n## Latest consequence\n\nThe western flag answers.\n';
  await page.getByRole('button', {name:'Game menu'}).click();
  await page.locator('#document-file').setInputFiles({name:'swarm.md',mimeType:'text/markdown',buffer:Buffer.from(doc)});
  await expect(page).toHaveURL(/#schwarm$/);
  await expect(page.locator('h1')).toHaveText('People of the Swarm');
  await expect(page).toHaveTitle('People of the Swarm | RealmCraft');
  await page.getByRole('button', {name:'Copy prompt for AI harness'}).click();
  const resumed = await page.getByRole('textbox',{name:'Game prompt for your AI harness'}).inputValue();
  expect(resumed).toContain('People of the Swarm');
  expect(resumed).not.toContain(newEditionTitle);
  expect(resumed).not.toContain('"storyThreads"');
  expect(resumed).not.toContain('"premise"');
  expect(resumed).not.toContain('Under the old code two flags');
  await expect(page.locator('#scene')).toHaveText('The western flag answers.');
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button',{name:'Download Realm Document'}).click();
  expect(readFileSync(await (await downloaded).path(),'utf8')).toBe(doc);
  await page.reload();
  await page.getByRole('link',{name:'← Realms'}).click();
  await expect(page.locator('#detail-schwarm')).toHaveText('The western flag answers.');
  await expect(page.locator('#detail-rootwitness')).not.toContainText('flag answers');
  // A full storage area may still return its older value successfully.
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key.startsWith('realmcraft.portal.visit.')) throw new DOMException('Full', 'QuotaExceededError');
      return write.call(this,key,value);
    };
  });
  const newer = doc.replace('The western flag answers.', 'A third flag rises.');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', {name:'Game menu'}).click();
  await page.locator('#document-file').setInputFiles({name:'updated.md',mimeType:'text/markdown',buffer:Buffer.from(newer)});
  await expect(page.locator('#archive-status')).toContainText('The document could not be saved');
  await page.reload();
  await expect(page.locator('#detail-schwarm')).toHaveText('The western flag answers.');
  expect(requests).toEqual([]);
});

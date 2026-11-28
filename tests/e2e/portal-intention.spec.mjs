import { test, expect } from '@playwright/test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { realms } from '../../spielbrett/portale/stories.js';
import { startServer } from '../lib/server.mjs';

test('a free portal intention reaches the matching workshop without resolving a turn', async ({ page }) => {
  const root = await mkdtemp(join(tmpdir(), 'rc-portal-workshop-'));
  const server = await startServer(root);
  try {
    const base = 'http://localhost:' + server.port;
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
      localStorage.setItem('realmcraft.probeszene.rootwitness', '1');
    });
    await page.goto(base + '/spielbrett/portale/#rootwitness');
    const intent = 'I ask the river to name the families who moved uphill.';
    const text = page.getByRole('textbox', { name: 'Your first move (optional)' });
    await text.fill(intent);
    await page.reload();
    await expect(text).toHaveValue(intent);
    await expect(page.getByText('Replay this encounter')).toHaveCount(0);
    const copy = page.getByRole('button', { name: 'Copy prompt for AI harness' });
    await copy.click();
    const prompt = page.getByRole('textbox', { name: 'Game prompt for your AI harness' });
    await expect(prompt).toHaveValue(new RegExp(intent.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    const board = page.getByRole('link', { name: 'Open the companion board' });
    const href = await board.getAttribute('href');
    const id = new URL(href, base).searchParams.get('workshop');
    expect(await prompt.inputValue()).toContain(id);
    await copy.click();
    await expect(board).toHaveAttribute('href', href);
    const response = page.waitForResponse(r => r.url().endsWith('/api/realms/workshops/' + id) && new URL(r.frame().url()).searchParams.get('workshop') === id);
    await board.click();
    expect((await (await response).json()).workshop.id).toBe(id);
    expect(await (await page.request.get(base + '/api/campaigns')).json()).toEqual([]);
  } finally {
    await server.stop();
    await rm(root, { recursive: true, force: true });
  }
});

test('a cached gallery title and passage agree while the workshop is loading', async ({ page }) => {
  const realm = realms.find(item => item.id === 'mond');
  const title = 'Second shift on Ferry Nine';
  const outcome = 'The operator heard the reply.';
  await page.addInitScript(({ title, outcome }) => {
    localStorage.setItem('realmcraft.portal.visit.mond', JSON.stringify({
      workshop: 'test-workshop', scene: { title, turns: [{ outcome }] }
    }));
  }, { title, outcome });
  await page.route('http://localhost:9876/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.startsWith('/api/')) return;
    const asset = path.endsWith('/') ? path + 'index.html' : path;
    return route.fulfill({ path: fileURLToPath(new URL('../..' + asset, import.meta.url)) });
  });
  await page.goto('http://localhost:9876/spielbrett/portale/#realms');
  const card = page.locator('#portal-mond');
  await expect(card).toHaveAccessibleDescription(outcome);
  await expect(card).toHaveAccessibleName(title);
  await page.getByRole('button', { name: /^Signal \(/ }).click();
  await expect(card).toHaveAccessibleDescription(realm.playstyles.Signal);
  await expect(card).toHaveAccessibleName(title);
  await page.getByRole('button', { name: 'All realms', exact: true }).click();
  await expect(card).toHaveAccessibleDescription(outcome);
});

test('the static portal copies an opening before or after the player writes a first move', async ({ page }) => {
  const apiRequests = [];
  await page.route('https://realmcraft.test/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.startsWith('/api/')) {
      apiRequests.push(path);
      return route.abort();
    }
    const asset = path.endsWith('/') ? path + 'index.html' : path;
    return route.fulfill({ path: fileURLToPath(new URL('../..' + asset, import.meta.url)) });
  });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
  });
  await page.goto('https://realmcraft.test/spielbrett/portale/');
  await expect(page.locator('.portal:visible')).toHaveCount(realms.length);
  await expect(page.getByRole('combobox', { name: 'Explore by' })).toHaveValue('playstyle');
  await page.getByRole('button', { name: /^Investigate \(/ }).click();
  await expect(page.locator('#portal-mond')).toHaveClass(/related/);
  await expect(page.locator('#detail-mond')).toContainText('handover book');
  await page.getByRole('button', { name: /^Signal \(/ }).click();
  await expect(page.locator('#detail-mond')).toContainText('microphone');
  await expect(page.locator('#portal-schwarm')).toHaveClass(/related/);
  await expect(page.locator('.portal:visible')).toHaveCount(realms.length);
  await page.getByRole('button', { name: 'All realms', exact: true }).click();
  await page.getByRole('button', { name: 'My Brother on Side B' }).click();
  await expect(page.getByRole('heading', { name: 'Mixing desk' })).toBeVisible();
  await expect(page.getByText('Headphones', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Copy prompt for AI harness' }).click();
  const inspected = await page.getByRole('textbox', { name: 'Game prompt for your AI harness' }).inputValue();
  expect(inspected).toContain('The headphone level has its own dial.');
  expect(inspected).toContain('Its handwritten label is facing the desk.');
  await page.getByRole('link', { name: '← Realms' }).click();
  const lens = page.getByRole('combobox', { name: 'Explore by' });
  const swarm = realms.find(realm => realm.id === 'schwarm');
  const signals = realms.filter(realm => realm.affinities.mechanic === swarm.affinities.mechanic);
  await page.getByRole('button', { name: /Next dimension/ }).press('Enter');
  await expect(lens).toHaveValue('setting');
  await lens.selectOption('mechanic');
  await expect(page.locator('#detail-schwarm')).toHaveText(swarm.profile.mechanic);
  await page.getByRole('button', { name: swarm.affinities.mechanic + ' (' + signals.length + ')' }).click();
  await expect(page.locator('.portal').first()).toHaveAccessibleName(signals[0].name);
  await expect(page.locator('.portal.related')).toHaveCount(signals.length);
  await expect(page.locator('.portal:visible')).toHaveCount(realms.length);
  await page.locator('.portal').first().click();
  await page.getByRole('link', { name: '← Realms' }).click();
  await expect(page.locator('.portal').first()).toBeFocused();
  await page.getByRole('button', { name: 'All realms', exact: true }).click();
  await expect(page.locator('.portal').first()).toHaveAccessibleName('The Hayfield Oath');
  await lens.selectOption('time');
  await expect(page.locator('#detail-mond')).toHaveText(realms.find(realm => realm.id === 'mond').profile.time);
  await page.getByRole('link', { name: 'Create a realm' }).click();
  const downloadButton = page.getByRole('button', { name: 'Download Realm Document' });
  await expect(downloadButton).toBeHidden();
  const answer = page.locator('#founding-answer');
  await answer.fill('I keep lost letters on an orbital station.');
  await expect(downloadButton).toBeHidden();
  await answer.press('Enter');
  const book = page.getByRole('article', { name: 'Realm Document' });
  const harness = page.getByRole('button', { name: 'Continue in my AI harness' });
  const handoff = page.getByRole('textbox', { name: 'Prompt to copy into your AI harness' });
  await harness.click();
  const firstPrompt = await handoff.inputValue();
  const common = firstPrompt.split('\n\nKeep my first sentence verbatim.')[0];
  expect(common).toContain('https://github.com/chpollin/realmcraft');
  expect(common).toContain('knowledge/INDEX.md');
  expect(common).toContain('kernel-activated rules');
  expect(firstPrompt).toContain('Keep my first sentence verbatim.');
  await expect(book).toHaveText('I keep lost letters on an orbital station.');
  await page.getByText('Add a world note', { exact: true }).click();
  await answer.fill('The next letter arrived yesterday.');
  await answer.press('Enter');
  const revised = 'I keep lost letters on an orbital station.\n\nThe next letter arrived yesterday.';
  await page.reload();
  expect(await book.locator('p').allTextContents()).toEqual(revised.split('\n\n'));
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download Realm Document' }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe('realm-document.md');
  expect(await readFile(await download.path(), 'utf8')).toBe(revised);
  await page.getByRole('button', {name:'Game menu'}).click();
  page.once('dialog', dialog => dialog.accept());
  const savedRecord = 'Two dispatch windows remain. Signal 7 has no reply.';
  await page.locator('#document-file').setInputFiles({name:'saved.md', mimeType:'text/markdown',buffer:Buffer.from(savedRecord)});
  await harness.click();
  const resumed = await handoff.inputValue();
  expect(resumed.startsWith(common + '\n\nResume from the last recorded position.')).toBe(true);
  expect(resumed).toContain(savedRecord);
  await page.getByRole('link', { name: '← Realms' }).click();
  await expect(page.getByRole('link', { name: 'Create a realm' })).toBeFocused();
  await page.getByRole('button', { name: 'Dead Letters of the Eastern Current' }).click();
  await expect(page.getByRole('heading', { name: 'Dead Letters of the Eastern Current' })).toBeVisible();
  await page.getByRole('link', { name: '← Realms' }).click();
  await expect(page.getByRole('button', { name: 'Dead Letters of the Eastern Current' })).toBeFocused();
  await page.getByRole('button', { name: 'The Hayfield Oath' }).click();
  const copy = page.getByRole('button', { name: 'Copy prompt for AI harness' });
  const packet = page.getByRole('textbox', { name: 'Game prompt for your AI harness' });
  await copy.click();
  const blank = await packet.inputValue();
  expect(blank).toContain(await page.locator('#scene').innerText());
  expect(blank.startsWith(common + '\n\nEnter the selected portal')).toBe(true);
  expect(blank).toContain('Ask what I do');
  expect(blank).not.toContain('playerIntention');
  const intention = '  I ask twice.\nWho remembers?  ';
  await page.getByRole('textbox', { name: 'Your first move (optional)' }).fill(intention);
  await copy.click();
  expect(await packet.inputValue()).toContain(JSON.stringify(intention));
  await expect(page.getByRole('link', { name: 'Open the companion board' })).toHaveCount(0);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => {
    location.hash = 'realms';
    location.hash = 'dragon';
  });
  await expect(page.getByRole('heading', { name: 'The Dragon Has Your Voice' })).toBeVisible();
  expect(errors).toEqual([]);
  expect(apiRequests).toEqual([]);
});

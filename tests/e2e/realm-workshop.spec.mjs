import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { REPO, startServer } from '../lib/server.mjs';

const WORLD = 'Im Fluss bleiben messbare Erinnerungsspuren. Die Werkstätten vergleichen sie mit Beobachtungen und veröffentlichen ihre Unsicherheit.';
const PEOPLE = 'Die Pegelhüter unterhalten gemeinsam mobile Messwerkstätten. Niemand besitzt die Erinnerungen anderer; Entscheidungen fallen im Rat.';
let root, server, base;

test.beforeEach(async ({ page }) => {
  root = mkdtempSync(join(tmpdir(), 'rc-workshop-ui-'));
  mkdirSync(join(root, 'campaigns'), { recursive: true });
  server = await startServer(root);
  base = `http://127.0.0.1:${server.port}`;
  page.on('pageerror', (error) => { throw error; });
  await page.addInitScript(() => {
    localStorage.setItem('realmcraft.settings', JSON.stringify({ language: 'de', reduced: true }));
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async () => { throw new Error('Clipboard denied for this test'); },
    } });
  });
});
test.afterEach(async () => {
  await server?.stop();
  if (root) rmSync(root, { recursive: true, force: true });
});

async function enter(page) {
  await page.goto(`${base}/spielbrett/?inspector=1`);
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  await page.locator('#start-new').click();
  await expect(page.locator('#realm-flow')).toHaveAttribute('data-step', 'chat');
}
async function session(page) {
  const response = page.waitForResponse((res) => res.request().method() === 'POST' && new URL(res.url()).pathname === '/api/realms/workshops');
  await page.locator('#realm-copy-prompt').click();
  const res = await response;
  expect(res.status()).toBe(200);
  const result = await res.json();
  await expect(page.locator('#realm-prompt-text')).toBeVisible();
  await expect(page.locator('#realm-prompt-text')).toHaveText(result.prompt);
  return result.workshop;
}
async function creation(page) {
  const response = await page.request.post(`${base}/api/realms/draft`, { data: { world: WORLD, people: PEOPLE, language: 'de', seed: 8293 } });
  expect(response.ok()).toBe(true);
  const { draft } = await response.json();
  draft.world.name = 'Die Ströme von Orin';
  draft.world.landscape = 'riverlands';
  draft.people.name = 'Gemeinschaft der Pegelhüter';
  return draft;
}
function publish(workshop, packet) {
  const path = join(root, randomUUID() + '.json');
  writeFileSync(path, JSON.stringify(packet));
  return JSON.parse(execFileSync(process.execPath, ['tools/harness/realm-workshop.mjs', 'publish', '--id', workshop.id, '--root', root, '--file', path,
    '--expect-rev', String(workshop.rev), '--generation', workshop.generation ?? 'legacy'], { cwd: REPO, encoding: 'utf8' })).workshop;
}
async function review(page) {
  const response = page.waitForResponse((res) => res.request().method() === 'POST' && new URL(res.url()).pathname === '/api/realms/preview');
  await page.locator('#realm-workshop-preview').click();
  const res = await response;
  expect(res.status()).toBe(200);
  await expect(page.locator('#realm-map-preview')).toBeVisible();
  return res.json();
}

test('the harness publishes a shared draft, unresolved rules block review and explicit start uses the real preview', async ({ page }) => {
  await enter(page);
  await expect(page.locator('#realm-flow textarea')).toHaveCount(0);
  await expect(page.locator('.realm-studio')).toHaveCount(0);
  await expect(page.locator('.realm-relief')).toHaveCount(0);
  await expect(page.locator('.realm-chat-route')).toBeVisible();
  await expect(page.locator('#realm-chat-notice')).toHaveText('Noch kein gemeinsamer Entwurf.');
  await expect(page.locator('#realm-workshop-preview')).toHaveCount(0);
  let workshop = await session(page);
  await expect(page.locator('.realm-studio')).toHaveCount(0);
  const draft = await creation(page);
  workshop = publish(workshop, { draft: null, questions: ['Welche Gemeinschaft wollen wir spielen?'], ruleIdeas: [] });
  await expect(page.locator('[data-workshop-items="questions"]')).toContainText('Welche Gemeinschaft wollen wir spielen?');
  await expect(page.locator('#realm-shared-draft')).toHaveCount(0);
  await expect(page.locator('.realm-studio')).toHaveCount(0);
  await expect(page.locator('#realm-chat-notice')).toContainText('Kläre offene Fragen');
  await page.reload();
  await expect(page.locator('[data-workshop-items="questions"]')).toContainText('Welche Gemeinschaft wollen wir spielen?');
  await expect(page.locator('.realm-studio')).toHaveCount(0);
  await expect(page.locator('#realm-workshop-preview')).toHaveCount(0);
  workshop = publish(workshop, { draft, questions: ['Wer darf Erinnerungsspuren vergleichen?'], ruleIdeas: ['Erinnerungen als neue handelbare Ressource.'] });
  await expect(page.locator('#realm-shared-draft')).toContainText(draft.world.name);
  await expect(page.locator('.realm-relief')).toBeVisible();
  await expect(page.locator('.realm-chat-route')).toHaveCount(0);
  await expect(page.locator('[data-workshop-items="questions"]')).toContainText('Wer darf Erinnerungsspuren vergleichen?');
  await expect(page.locator('[data-workshop-items="ruleIdeas"]')).toContainText('Erinnerungen als neue handelbare Ressource.');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('#realm-copy-prompt').click();
  await expect(page.locator('#realm-prompt-text')).toBeFocused();
  const fallback = await page.locator('#realm-prompt-text').boundingBox();
  expect(fallback.y).toBeLessThan(844);
  expect(fallback.y + fallback.height).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.locator('#realm-workshop-preview')).toHaveCount(0);
  expect(await (await page.request.get(`${base}/api/campaigns`)).json()).toEqual([]);
  workshop = publish(workshop, { draft, questions: [], ruleIdeas: [] });
  await expect(page.locator('#realm-workshop-preview')).toBeVisible();
  const preview = await review(page);
  expect(preview.draft).toEqual(draft);
  await expect(page.locator('#realm-preview-revision')).toContainText(String(workshop.rev));
  const response = page.waitForResponse((res) => res.request().method() === 'POST' && new URL(res.url()).pathname === '/api/realms/start');
  await page.locator('#realm-start').click();
  const created = await (await response).json();
  expect(created.ok).toBe(true);
  await page.waitForURL(`**/spielbrett/?campaign=${created.id}`);
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  const actual = await page.evaluate(() => window.spielbrett.game.pack.welt.creation);
  expect(actual).toEqual(draft);
});

test('shared updates and reload preserve an independent manually edited draft', async ({ page }) => {
  await enter(page);
  let workshop = await session(page);
  const draft = await creation(page);
  workshop = publish(workshop, { draft, questions: [], ruleIdeas: [] });
  await expect(page.locator('#realm-shared-draft')).toContainText(draft.people.name);
  let reads = 0;
  page.on('request', (request) => { if (request.method() === 'GET' && new URL(request.url()).pathname.startsWith('/api/realms/workshops/')) reads++; });
  await page.locator('#realm-open-manual').click();
  const manualReads = reads;
  await page.locator('#realm-world-brief').fill('Eine eigene Welt nur für den unabhängigen Formularentwurf.');
  await page.locator('#realm-people-brief').fill('Eine Gemeinschaft mit einem eigenständigen Arbeitsauftrag.');
  await page.locator('#realm-draft').click();
  await page.locator('#realm-world-name').fill('Mein unabhängiger Entwurf');
  const newer = structuredClone(draft); newer.world.name = 'Der überarbeitete gemeinsame Realm';
  workshop = publish(workshop, { draft: newer, questions: [], ruleIdeas: [] });
  await page.waitForTimeout(1700);
  expect(reads).toBe(manualReads);
  await expect(page.locator('#realm-world-name')).toHaveValue('Mein unabhängiger Entwurf');
  await page.locator('#realm-return-chat').click();
  await expect(page.locator('#realm-shared-draft')).toContainText(newer.world.name);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('#realm-shared-draft')).toContainText(newer.world.name);
  await page.locator('#realm-open-manual').click();
  await expect(page.locator('#realm-world-name')).toHaveValue('Mein unabhängiger Entwurf');
});

test('a shared revision arriving during a held preview prevents publication of the stale preview', async ({ page }) => {
  await enter(page);
  let workshop = await session(page);
  const draft = await creation(page);
  workshop = publish(workshop, { draft, questions: [], ruleIdeas: [] });
  await expect(page.locator('#realm-workshop-preview')).toBeVisible();
  let release, captured;
  const pending = new Promise((resolve) => { release = resolve; });
  const received = new Promise((resolve) => { captured = resolve; });
  await page.route('**/api/realms/preview', async (route) => {
    const response = await route.fetch();
    captured(); await pending;
    await route.fulfill({ response });
  });
  await page.locator('#realm-workshop-preview').click();
  await received;
  const newer = structuredClone(draft); newer.world.name = 'Die korrigierte Welt';
  workshop = publish(workshop, { draft: newer, questions: [], ruleIdeas: [] });
  await expect(page.locator('#realm-shared-draft')).toContainText(newer.world.name);
  release();
  await expect(page.locator('#realm-flow')).toHaveAttribute('aria-busy', 'false');
  await expect(page.locator('#realm-map-preview')).toHaveCount(0);
  await expect(page.locator('#realm-start')).toHaveCount(0);
  await page.unroute('**/api/realms/preview');
  const preview = await review(page);
  expect(preview.draft.world.name).toBe(newer.world.name);
});

test('a changed shared draft invalidates a visible preview and requires another review', async ({ page }) => {
  await enter(page);
  let workshop = await session(page);
  const draft = await creation(page);
  workshop = publish(workshop, { draft, questions: [], ruleIdeas: [] });
  await expect(page.locator('#realm-workshop-preview')).toBeVisible();
  await review(page);
  const newer = structuredClone(draft); newer.people.name = 'Die neu benannte Gemeinschaft';
  workshop = publish(workshop, { draft: newer, questions: [], ruleIdeas: [] });
  await expect(page.locator('#realm-flow')).toHaveAttribute('data-step', 'chat');
  await expect(page.locator('#realm-shared-draft')).toContainText(newer.people.name);
  await expect(page.locator('#realm-start')).toHaveCount(0);
  await review(page);
  await expect(page.locator('#realm-review')).toContainText(newer.people.name);
});

test('a lost start response and reload recover the same workshop receipt without a second campaign', async ({ page }) => {
  await enter(page);
  let workshop = await session(page);
  const draft = await creation(page);
  workshop = publish(workshop, { draft, questions: [], ruleIdeas: [] });
  await expect(page.locator('#realm-workshop-preview')).toBeVisible();
  await review(page);
  let first = null;
  await page.route('**/api/realms/start', async (route) => {
    first = route.request().postDataJSON();
    await route.fetch();
    await route.abort('failed');
  });
  await page.locator('#realm-start').click();
  await expect(page.locator('#realm-error')).toContainText('Start');
  await page.unroute('**/api/realms/start');
  const before = await (await page.request.get(`${base}/api/campaigns`)).json();
  expect(before).toHaveLength(1);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  await page.locator('#start-new').click();
  await expect(page.locator('#realm-workshop-retry')).toBeVisible();
  const response = page.waitForResponse((res) => res.request().method() === 'POST' && new URL(res.url()).pathname === '/api/realms/start');
  await page.locator('#realm-workshop-retry').click();
  const res = await response;
  expect(res.request().postDataJSON().startKey).toBe(first.startKey);
  const result = await res.json();
  expect(result.id).toBe(before[0].id);
  await page.waitForURL(`**/spielbrett/?campaign=${result.id}`);
  expect((await (await page.request.get(`${base}/api/campaigns`)).json()).map((c) => c.id)).toEqual([result.id]);
});

test('an attempt lost before reservation survives reload with the original key', async ({ page }) => {
  await enter(page);
  let workshop = await session(page);
  const draft = await creation(page);
  workshop = publish(workshop, { draft, questions: [], ruleIdeas: [] });
  await expect(page.locator('#realm-workshop-preview')).toBeVisible();
  await review(page);
  let first;
  await page.route('**/api/realms/start', async (route) => {
    first = route.request().postDataJSON();
    await route.abort('failed');
  });
  await page.locator('#realm-start').click();
  await expect(page.locator('#realm-error')).toBeVisible();
  expect(await (await page.request.get(`${base}/api/campaigns`)).json()).toEqual([]);
  await page.unroute('**/api/realms/start');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('#realm-workshop-retry')).toBeVisible();
  const response = page.waitForResponse((res) => res.request().method() === 'POST' && new URL(res.url()).pathname === '/api/realms/start');
  await page.locator('#realm-workshop-retry').click();
  const res = await response;
  expect(res.request().postDataJSON().startKey).toBe(first.startKey);
  expect((await res.json()).ok).toBe(true);
});

test('a newer unfrozen revision makes an old held start ineligible and permits review without reload', async ({ page }) => {
  await enter(page);
  let workshop = await session(page);
  const draft = await creation(page);
  workshop = publish(workshop, { draft, questions: [], ruleIdeas: [] });
  await expect(page.locator('#realm-workshop-preview')).toBeVisible();
  await review(page);
  let release, captured;
  const pending = new Promise((resolve) => { release = resolve; });
  const received = new Promise((resolve) => { captured = resolve; });
  await page.route('**/api/realms/start', async (route) => {
    captured(); await pending;
    const response = await route.fetch();
    await route.fulfill({ response });
  });
  await page.locator('#realm-start').click();
  await received;
  const newer = structuredClone(draft); newer.world.name = 'Der neue bestätigte Entwurf';
  workshop = publish(workshop, { draft: newer, questions: [], ruleIdeas: [] });
  await expect(page.locator('#realm-shared-draft')).toContainText(newer.world.name);
  const refused = page.waitForResponse((res) => res.request().method() === 'POST' && new URL(res.url()).pathname === '/api/realms/start');
  release();
  expect((await refused).status()).toBe(409);
  await expect(page.locator('#realm-workshop-preview')).toBeEnabled();
  await expect(page.locator('#realm-workshop-retry')).toHaveCount(0);
  expect(await (await page.request.get(`${base}/api/campaigns`)).json()).toEqual([]);
  const preview = await review(page);
  expect(preview.draft.world.name).toBe(newer.world.name);
});

test('hidden tabs pause shared reads and cannot publish a pending preview', async ({ page }) => {
  await enter(page);
  let workshop = await session(page);
  const draft = await creation(page);
  workshop = publish(workshop, { draft, questions: [], ruleIdeas: [] });
  await expect(page.locator('#realm-workshop-preview')).toBeVisible();
  let reads = 0, release, captured;
  page.on('request', (request) => { if (request.method() === 'GET' && new URL(request.url()).pathname.startsWith('/api/realms/workshops/')) reads++; });
  const pending = new Promise((resolve) => { release = resolve; });
  const received = new Promise((resolve) => { captured = resolve; });
  await page.route('**/api/realms/preview', async (route) => {
    const response = await route.fetch(); captured(); await pending;
    await route.fulfill({ response });
  });
  await page.locator('#realm-workshop-preview').click();
  await received;
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const hiddenReads = reads;
  const newer = structuredClone(draft); newer.world.name = 'Der Entwurf nach der Rückkehr';
  workshop = publish(workshop, { draft: newer, questions: [], ruleIdeas: [] });
  release();
  await expect(page.locator('#realm-flow')).toHaveAttribute('aria-busy', 'false');
  await expect(page.locator('#realm-map-preview')).toHaveCount(0);
  await page.waitForTimeout(1700);
  expect(reads).toBe(hiddenReads);
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.locator('#realm-shared-draft')).toContainText(newer.world.name);
  await page.unroute('**/api/realms/preview');
  const preview = await review(page);
  expect(preview.draft.world.name).toBe(newer.world.name);
});

test('copy succeeds by keyboard on a narrow screen and the selectable fallback never overflows', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
    writeText: async (value) => { window.__copiedRealmPrompt = value; },
  } }));
  await enter(page);
  const action = await page.locator('#realm-copy-prompt').boundingBox();
  expect(action.y + action.height).toBeLessThan(844);
  await page.locator('#realm-copy-prompt').focus();
  const response = page.waitForResponse((res) => res.request().method() === 'POST' && new URL(res.url()).pathname === '/api/realms/workshops');
  await page.keyboard.press('Enter');
  const result = await (await response).json();
  await expect(page.locator('#realm-chat-notice')).toHaveText('Kopiert. Jetzt im Chat einfügen.');
  expect(await page.evaluate(() => window.__copiedRealmPrompt)).toBe(result.prompt);
  await expect(page.getByText('Noch kein gemeinsamer Entwurf.', { exact: true })).toHaveCount(0);
  await expect(page.locator('#realm-chat-notice')).toHaveCount(1);
  await expect(page.locator('.realm-studio')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('#realm-chat-notice')).toHaveText('Noch kein gemeinsamer Entwurf.');
  await expect(page.locator('.realm-studio')).toHaveCount(0);
  await page.locator('#realm-chat-prompt summary').click();
  await expect(page.locator('#realm-prompt-text')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.locator('#realm-copy-prompt')).toBeEnabled();
});

for (const width of [1440, 390]) {
  test(`authored realm roundtrip preserves the reviewed world, planned roll and recoverable backup at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await enter(page);
    let workshop = await session(page);
    const draft = await creation(page);
    workshop = publish(workshop, { draft, questions: [], ruleIdeas: [] });
    await expect(page.locator('#realm-workshop-preview')).toBeVisible();
    await review(page);
    expect(await (await page.request.get(`${base}/api/campaigns`)).json()).toEqual([]);
    draft.people.name = 'Die gemeinsam bestätigten Pegelhüter';
    workshop = publish(workshop, { draft, questions: [], ruleIdeas: [] });
    await expect(page.locator('#realm-shared-draft')).toContainText(draft.people.name);
    const preview = await review(page);
    expect(preview.draft).toEqual(draft);
    await page.screenshot({ path: testInfo.outputPath(`roundtrip-preview-${width}.png`) });
    const started = page.waitForResponse((res) => res.request().method() === 'POST' && new URL(res.url()).pathname === '/api/realms/start');
    await page.locator('#realm-start').focus();
    await page.keyboard.press('Enter');
    const created = await (await started).json();
    expect(created.ok).toBe(true);
    await page.waitForURL(`**/spielbrett/?campaign=${created.id}`);
    await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
    await expect(page.locator('#menu-knopf')).toBeVisible();
    expect(await page.evaluate(() => window.spielbrett.game.pack.welt.creation)).toEqual(draft);
    expect((await (await page.request.get(`${base}/api/campaigns`)).json()).map((entry) => entry.id)).toEqual([created.id]);

    const minor = page.locator('#budget [data-plan-slot="neben"][data-slot-index="0"]');
    await minor.focus();
    await page.keyboard.press('Enter');
    await page.locator('#dlg-planen [data-plan-type="explore"]').click();
    await page.locator('#plan-option .befehl-option[data-order="explore"]').click();
    await page.locator('#dlg-probe [data-wuerfeln]').click();
    await page.locator('#dlg-probe').getByRole('button', { name: 'In die Befehle', exact: true }).click();
    await expect(page.locator('#befehle .befehl[data-order-id]:not([data-order-id="event"])')).toHaveCount(1);

    async function snapshots(mode) {
      const dialog = page.locator('#dlg-spielstaende');
      if (await dialog.isVisible()) {
        await dialog.locator('.overlay-kopf .icon-btn').click();
        await expect(page.locator('#dlg-menu')).toBeVisible();
      }
      if (!await page.locator('#dlg-menu').isVisible()) await page.locator('#menu-knopf').click();
      await page.locator(`#dlg-menu [data-menu="${mode}"]`).click();
      await expect(dialog).toBeVisible();
      return dialog;
    }
    const readDraft = async () => (await (await page.request.get(`${base}/api/campaigns/${created.id}/draft`)).json()).draft;
    const dialog = await snapshots('save');
    await dialog.locator('#save-label').fill('Vor dem Aufbruch der Pegelhüter');
    const saved = page.waitForResponse((res) => res.request().method() === 'POST' && new URL(res.url()).pathname === `/api/campaigns/${created.id}/saves`);
    await dialog.locator('#save-create').click();
    const savedResponse = await saved;
    expect(savedResponse.status()).toBe(201);
    const { save } = await savedResponse.json();
    await expect(dialog.locator(`[data-save-slot="${save.slot}"]`)).toContainText('Vor dem Aufbruch der Pegelhüter');
    const planned = await readDraft();
    expect(planned.orders).toHaveLength(1);
    expect(planned.orders[0].type).toBe('explore');
    expect(Object.keys(planned.rolls).length).toBeGreaterThan(0);
    await page.screenshot({ path: testInfo.outputPath(`roundtrip-saved-${width}.png`) });
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.locator('#dlg-menu')).toBeVisible();
    await page.locator('#dlg-menu [data-menu="resume"]').click();
    await expect(page.locator('#dlg-menu')).toBeHidden();
    await page.locator('#befehle').getByRole('button', { name: /zurücknehmen$/ }).click();
    await expect.poll(async () => (await readDraft()).orders).toEqual([]);
    const displaced = await readDraft();
    expect(displaced).not.toEqual(planned);

    async function restore(slot) {
      const list = await snapshots('load');
      await list.locator(`[data-load-slot="${slot}"]`).click();
      await expect(list.locator('#save-load-confirm')).toBeVisible();
      const restored = page.waitForResponse((res) => res.request().method() === 'POST' && new URL(res.url()).pathname === `/api/campaigns/${created.id}/load`);
      const navigation = page.waitForEvent('framenavigated', { predicate: (frame) => frame === page.mainFrame() });
      await list.locator('#save-load-confirm').click();
      const response = await restored;
      expect(response.status()).toBe(200);
      const result = await response.json();
      await navigation;
      await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
      await expect(page.locator('#menu-knopf')).toBeVisible();
      return result;
    }
    const restored = await restore(save.slot);
    expect(await readDraft()).toEqual(planned);
    expect(await page.evaluate(() => window.spielbrett.game.draft)).toEqual(planned);
    await expect(page.locator('#befehle .befehl[data-order-id]:not([data-order-id="event"])')).toHaveCount(1);
    await page.screenshot({ path: testInfo.outputPath(`roundtrip-restored-${width}.png`) });
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
    await expect(page.locator('#menu-knopf')).toBeVisible();
    expect(await page.evaluate(() => window.spielbrett.game.draft)).toEqual(planned);
    expect(await page.evaluate(() => window.spielbrett.game.pack.welt.creation)).toEqual(draft);
    expect((await (await page.request.get(`${base}/api/campaigns/${created.id}/saves`)).json()).saves.find((entry) => entry.slot === restored.autosave).auto).toEqual({ reason: 'load', slot: save.slot });
    await restore(restored.autosave);
    expect(await readDraft()).toEqual(displaced);
    expect(await page.evaluate(() => window.spielbrett.game.draft)).toEqual(displaced);
  });
}

test('a sentence grows into a portable document as the bound campaign plays', async ({ page }) => {
  await page.goto(base + '/spielbrett/portale/#create');
  const first = 'The river remembers every letter it carries.';
  await page.getByRole('textbox', { name: 'Your first sentence' }).fill(first);
  await page.getByRole('button', { name: 'Begin', exact: true }).click();
  const creating = page.waitForResponse(res => res.request().method() === 'POST' && res.url().endsWith('/api/realms/workshops'));
  await page.getByRole('button', { name: 'Continue in my AI harness' }).click();
  const { workshop } = await (await creating).json();
  publish(workshop, { draft: await creation(page), questions: [], ruleIdeas: [] });
  const board = await page.context().newPage();
  const workshopLink = page.getByRole('link', { name:'Open companion workshop' });
  await expect(workshopLink).toHaveAttribute('href', '../?workshop=' + workshop.id + '&returnRealm=create');
  const reviewUrl = new URL(await workshopLink.getAttribute('href'), page.url()).href;
  await board.goto(reviewUrl);
  await review(board);
  const starting = board.waitForResponse(res => res.url().endsWith('/api/realms/start'));
  await board.locator('#realm-start').click();
  const { id } = await (await starting).json();
  const manuscriptUrl = base + '/spielbrett/portale/?workshop=' + workshop.id + '#create';
  await expect(board).toHaveURL(manuscriptUrl);
  await expect(board.getByRole('article', { name:'Realm Document' })).toHaveText(first);
  await board.reload();
  await expect(board.getByRole('article', { name:'Realm Document' })).toHaveText(first);
  await board.goto(reviewUrl);
  await expect(board).toHaveURL(manuscriptUrl);
  await board.close();
  await page.bringToFront();
  function scene(op, packet, rev) {
    const path = join(root, 'turn-packet.json');
    writeFileSync(path, JSON.stringify(packet));
    execFileSync(process.execPath, ['engine/cli.mjs','scene',op,path,'--campaign',id,'--expect-rev',String(rev),'--json'],
      { cwd: REPO, env: { ...process.env, REALMCRAFT_ROOT: root } });
  }
  scene('start', {title:'Letter river', situation:first}, 0);
  scene('turn', { type:'listen', intention:'I listen beneath the bridge.', outcome:'A voice reads the lost address.', observations:[] }, 1);
  const book = page.getByRole('article', { name: 'Realm Document' });
  await expect(book).toContainText('A voice reads the lost address.', {timeout:15000});
  await expect(book.getByRole('heading', { name: 'Turn 1' })).toBeVisible();
  expect(await book.locator('p').allTextContents()).toEqual([first, 'I listen beneath the bridge.', 'A voice reads the lost address.']);
  const saved = page.waitForEvent('download');
  await page.getByRole('button', {name:'Download Realm Document'}).click();
  const downloaded = await saved;
  expect(readFileSync(await downloaded.path(), 'utf8')).toBe(first + '\n\n## Turn 1\n\nI listen beneath the bridge.\n\nA voice reads the lost address.');
});

test('a pastoral workshop previews the chosen mechanic and offers herding at the camp', async ({ page }) => {
  await enter(page);
  const workshop = await session(page);
  const draft = await creation(page);
  draft.world.landscape = 'highlands';
  draft.world.pastureEcology = 1;
  draft.people.way = 'nomadic';
  publish(workshop, { draft, questions: [], ruleIdeas: [] });
  await expect(page.locator('#realm-shared-draft')).toContainText('Lagerweide');
  const preview = await review(page);
  expect(preview.draft.world.pastureEcology).toBe(1);
  const start = page.waitForResponse(res => res.url().endsWith('/api/realms/start'));
  await page.locator('#realm-start').click();
  const campaign = await (await start).json();
  await page.waitForURL('**/spielbrett/?campaign=' + campaign.id);
  await page.locator('[data-modul="lebensweise"]').click();
  await expect(page.locator('#pasture-h')).toHaveText('Lagerweide');
  await expect(page.locator('#kontext')).toContainText('Beanspruchung 0/2');
  await page.getByRole('button', { name: 'Hirten einteilen' }).click();
  const row = page.locator('#dlg-saison [data-arbeit="hueten"]');
  await expect(row).toContainText('Hüten');
  const add = row.getByRole('button').last();
  if (await add.getAttribute('aria-disabled') === 'true') {
    await page.locator('#dlg-saison [data-fk="labour:nahrung:-1"]').click();
  }
  await add.click();
  await expect(row.locator('.arbeit-zahl')).toHaveText('1');
  await expect.poll(async () => {
    const reply = await page.request.get(base + '/api/campaigns/' + campaign.id + '/draft');
    return (await reply.json()).draft?.assign?.hueten;
  }).toBe(1);
});


test('the workshop reads the published prose in the draft language and stops on revision or exit', async ({ page }) => {
  await page.addInitScript(() => {
    const state = window.narratorTest = { local: false, lines: [], stops: 0 };
    const service = new EventTarget();
    service.getVoices = () => [
      { lang: 'de-DE', localService: false },
      { lang: 'en-GB', localService: true },
      ...(state.local ? [{ lang: 'de-AT', localService: true }] : [])
    ];
    service.speak = ({ text, lang, voice }) => state.lines.push({ text, lang, local: voice.localService });
    service.cancel = () => { state.stops++; };
    Object.defineProperty(window, 'speechSynthesis', { value: service });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: class {
      constructor(text) { this.text = text; }
    } });
  });
  await enter(page);
  let workshop = await session(page);
  const reader = page.getByRole('button', { name: 'Weltbeschreibung vorlesen' });
  await expect(reader).toBeHidden();
  const draft = await creation(page);
  workshop = publish(workshop, { draft, questions: [], ruleIdeas: [] });
  await expect(page.locator('.realm-studio-world .realm-prose')).toHaveText(WORLD);
  await expect(reader).toBeHidden();
  await page.evaluate(() => {
    window.narratorTest.local = true;
    speechSynthesis.dispatchEvent(new Event('voiceschanged'));
  });
  await reader.click();
  expect(await page.evaluate(() => window.narratorTest.lines)).toEqual([{ text: WORLD, lang: 'de-AT', local: true }]);
  draft.world.description = 'The river has risen above both gauge marks in the north.';
  draft.language = 'en';
  publish(workshop, { draft, questions: [], ruleIdeas: [] });
  await expect(page.locator('.realm-studio-world .realm-prose')).toHaveText(draft.world.description);
  expect(await page.evaluate(() => window.narratorTest.stops)).toBe(1);
  await reader.click();
  expect(await page.evaluate(() => window.narratorTest.lines.at(-1))).toEqual({ text: draft.world.description, lang: 'en-GB', local: true });
  await review(page);
  expect(await page.evaluate(() => window.narratorTest.stops)).toBe(2);
});

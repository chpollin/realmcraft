import { test, expect } from '@playwright/test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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
    const response = page.waitForResponse(r => r.url().endsWith('/api/realms/workshops/' + id));
    await board.click();
    expect((await (await response).json()).workshop.id).toBe(id);
    expect(await (await page.request.get(base + '/api/campaigns')).json()).toEqual([]);
  } finally {
    await server.stop();
    await rm(root, { recursive: true, force: true });
  }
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
  await expect(page.locator('.portal:visible')).toHaveCount(12);
  const lens = page.getByRole('combobox', { name: 'Explore by' });
  await page.getByRole('button', { name: /Next dimension/ }).press('Enter');
  await expect(lens).toHaveValue('setting');
  await lens.selectOption('mechanic');
  await expect(page.locator('#detail-schwarm')).toContainText('Relay a warning');
  await page.getByRole('button', { name: 'Send a signal (4)' }).click();
  await expect(page.locator('.portal').first()).toHaveAccessibleName('People of the Swarm');
  await expect(page.locator('.portal.related')).toHaveCount(4);
  await expect(page.locator('.portal:visible')).toHaveCount(12);
  await page.locator('.portal').first().click();
  await page.getByRole('link', { name: '← Realms' }).click();
  await expect(page.locator('.portal').first()).toBeFocused();
  await page.getByRole('button', { name: 'All realms', exact: true }).click();
  await expect(page.locator('.portal').first()).toHaveAccessibleName('The Root Witness');
  await lens.selectOption('time');
  await expect(page.locator('#detail-mond')).toContainText('Five minutes');
  await page.getByRole('link', { name: 'Create a realm' }).click();
  await expect(page.getByRole('button', { name: 'Continue' })).toBeDisabled();
  const answer = page.locator('#founding-answer');
  await answer.fill('I keep lost letters on an orbital station.');
  await page.getByRole('button', { name: 'Develop in my AI harness' }).click();
  await expect(page.getByRole('textbox', { name: 'Prompt to copy into your AI harness' })).toHaveValue(/one question at a time.*lost letters/s);
  await page.getByRole('button', { name: 'Continue' }).click();
  await answer.fill('Postal clerk');
  await page.reload();
  await expect(answer).toHaveValue('Postal clerk');
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Review document' }).click();
  await expect(answer).toHaveValue(/Turn: 0.*lost letters.*Postal clerk/s);
  const revised = (await answer.inputValue()) + '\nThe next letter arrived yesterday.';
  await answer.fill(revised);
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download Realm Document' }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe('realm-document.md');
  expect(await readFile(await download.path(), 'utf8')).toBe(revised);
  await page.getByRole('link', { name: '← Realms' }).click();
  await expect(page.getByRole('link', { name: 'Create a realm' })).toBeFocused();
  await page.getByRole('button', { name: 'Pilot of the Cloud Post' }).click();
  await expect(page.getByRole('heading', { name: 'Pilot of the Cloud Post' })).toBeVisible();
  await page.getByRole('link', { name: '← Realms' }).click();
  await expect(page.getByRole('button', { name: 'Pilot of the Cloud Post' })).toBeFocused();
  await page.getByRole('button', { name: 'The Root Witness' }).click();
  const copy = page.getByRole('button', { name: 'Copy prompt for AI harness' });
  const packet = page.getByRole('textbox', { name: 'Game prompt for your AI harness' });
  await copy.click();
  const blank = await packet.inputValue();
  expect(blank).toContain(await page.locator('#scene').innerText());
  expect(blank).toContain('Ask what I do');
  expect(blank).not.toContain('playerIntention');
  const intention = '  I ask twice.\nWho remembers?  ';
  await page.getByRole('textbox', { name: 'Your first move (optional)' }).fill(intention);
  await copy.click();
  expect(await packet.inputValue()).toContain(JSON.stringify(intention));
  await expect(page.getByRole('link', { name: 'Open the companion board' })).toHaveCount(0);
  expect(apiRequests).toEqual([]);
});

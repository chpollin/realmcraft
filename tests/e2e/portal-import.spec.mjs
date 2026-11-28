import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const gallery = 'https://realmcraft.test/spielbrett/portale/';
const fixture = readFileSync(new URL('../../research-artefacts/handoffs/three-copies-lab-lead.md', import.meta.url), 'utf8');
const marker = /<!-- RealmCraft game: ([a-f\d-]{36}) -->/;

async function openPages(page) {
  await page.route('https://realmcraft.test/**', route => {
    const path = new URL(route.request().url()).pathname;
    const asset = path.endsWith('/') ? path + 'index.html' : path;
    return route.fulfill({ path: fileURLToPath(new URL('../..' + asset, import.meta.url)) });
  });
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await page.goto(gallery);
}

async function importFile(page, content) {
  await page.getByRole('button', { name: 'Game menu' }).click();
  await page.locator('#document-file').setInputFiles({
    name: 'research.md', mimeType: 'text/markdown', buffer: Buffer.from(content)
  });
}

async function promptIdentity(page) {
  await page.getByRole('button', { name: 'Copy prompt for AI harness' }).click();
  const text = await page.getByRole('textbox', { name: 'Game prompt for your AI harness' }).inputValue();
  expect(text).toMatch(marker);
  return marker.exec(text)[1];
}

async function exported(page) {
  const event = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download Realm Document' }).click();
  return readFileSync(await (await event).path(), 'utf8');
}

for (const legacyStorage of [false, true]) {
  test('an unidentified manuscript keeps its own continuation, legacy storage ' + legacyStorage, async ({ page }) => {
    await openPages(page);
    if (legacyStorage) {
      await page.evaluate(text => localStorage.setItem('realmcraft.portal.visit.lab2027', JSON.stringify({ portable: text })), fixture);
      await page.goto(gallery + '#lab2027');
    } else await importFile(page, fixture);
    await expect(page.locator('h1')).toHaveText('Three Copies of Tuesday');
    expect(await exported(page)).toBe(fixture);
    const id = await promptIdentity(page);
    const withIdentity = fixture.replace('-->', '-->\n<!-- RealmCraft game: ' + id + ' -->');
    const updated = withIdentity + '\n\n## Latest consequence\n\nThe review is blinded.\n';
    page.once('dialog', dialog => dialog.accept());
    await importFile(page, updated);
    await expect(page.locator('#scene')).toHaveText('The review is blinded.');
    await expect(page.getByRole('combobox', { name: 'Game in this portal' })).toHaveCount(0);
    await page.reload();
    expect(await exported(page)).toBe(updated);
    expect(await promptIdentity(page)).toBe(id);

    await page.evaluate(() => {
      const write = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) {
        if (key.startsWith('realmcraft.portal.visit.')) throw new DOMException('Full', 'QuotaExceededError');
        return write.call(this, key, value);
      };
    });
    page.once('dialog', dialog => dialog.accept());
    await importFile(page, updated.replace('The review is blinded.', 'A third audit is pending.'));
    await expect(page.locator('#archive-status')).toContainText('The document could not be saved');
    await page.reload();
    expect(await exported(page)).toBe(updated);
  });
}

test('two older local campaigns get independent persistent export identities', async ({ browser }) => {
  const ids = [];
  for (const title of ['Team lead', 'Test bench']) {
    const page = await browser.newPage();
    try {
      await openPages(page);
      await page.evaluate(title => {
        const scene = { format: 'realmcraft-free-scene', title, situation: 'Site B is sealed.', turns: [] };
        localStorage.setItem('realmcraft.portal.visit.lab2027', JSON.stringify({ scene }));
      }, title);
      await page.goto(gallery + '#lab2027');
      await expect(page.locator('h1')).toHaveText(title);
      const id = await promptIdentity(page);
      expect(await exported(page)).toContain('<!-- RealmCraft game: ' + id + ' -->');
      await page.reload();
      expect(await promptIdentity(page)).toBe(id);
      ids.push(id);
    } finally { await page.close(); }
  }
  expect(ids[0]).not.toBe(ids[1]);
});

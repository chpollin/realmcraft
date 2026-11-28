import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

test('the lab portal accepts different perspectives on Pages and restores a portable note', async ({ page }) => {
  await page.route('https://realmcraft.test/**', async route => {
    const path = new URL(route.request().url()).pathname;
    const asset = path.endsWith('/') ? path + 'index.html' : path;
    await route.fulfill({ path: fileURLToPath(new URL('../..' + asset, import.meta.url)) });
  });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
  });
  await page.goto('https://realmcraft.test/spielbrett/portale/#lab2027');
  const note = page.locator('.composer textarea');
  const copy = page.getByRole('button', { name: 'Copy prompt for AI harness' });
  const download = page.getByRole('button', { name: 'Download Realm Document' });
  const packet = page.getByRole('textbox', { name: 'Game prompt for your AI harness' });
  const envelope = page.getByText('Read the envelope label', { exact: true });
  await expect(download).toBeHidden();
  await envelope.press('Enter');
  await expect(page.locator('#realm-instrument .instrument-report')).toContainText('still meet at the seam');
  await expect(download).toBeHidden();
  await copy.click();
  await expect(packet).toHaveValue(/Ask the template’s role question and wait/);
  const freshPrompt = await packet.inputValue();
  const opening = JSON.parse(freshPrompt.slice(freshPrompt.indexOf('\n{') + 1));
  expect(opening.inspectedDetails).toHaveLength(1);
  expect(opening.inspectedDetails[0]).toContain('still meet at the seam');
  expect(opening.playerIntention).toBeUndefined();
  for (const intention of ['I ask each team to design a test.', 'I will repeat the calibration myself.']) {
    await note.fill(intention);
    await copy.click();
    const prompt = await packet.inputValue();
    expect(prompt).toContain('begin there without an extra role question');
    expect(prompt).toContain(JSON.stringify(intention));
  }
  const event = page.waitForEvent('download');
  await download.click();
  const content = await readFile(await (await event).path(), 'utf8');
  expect(content).toContain('## Opening note (unresolved)\n\nI will repeat the calibration myself.');
  await page.getByRole('button', { name: 'Game menu' }).click();
  await page.locator('#document-file').setInputFiles({ name: 'lab2027.md', mimeType: 'text/markdown', buffer: Buffer.from(content) });
  await expect(note).toHaveAccessibleName('Your next move (optional)');
  await expect(envelope).toHaveCount(0);
  await expect(note).toHaveValue('');
  await copy.click();
  await expect(packet).toHaveValue(/Resume from the last recorded position/);
  expect(await packet.inputValue()).not.toContain('Ask the template’s role question');
  expect(await packet.inputValue()).not.toContain('inspectedDetails');
});


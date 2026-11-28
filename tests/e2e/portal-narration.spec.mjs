import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

test('opening narration requires a local English voice and stops when the reader leaves', async ({ page }) => {
  await page.route('https://realmcraft.test/**', async route => {
    let path = new URL(route.request().url()).pathname;
    if (path.endsWith('/')) path += 'index.html';
    await route.fulfill({ path: fileURLToPath(new URL('../..' + path, import.meta.url)) });
  });
  await page.addInitScript(() => {
    const service = new EventTarget();
    const state = window.voiceTest = { local: false, lines: [], cancelled: 0 };
    service.getVoices = () => [
      { lang: 'en-US', localService: false },
      { lang: 'de-DE', localService: true },
      ...(state.local ? [{ lang: 'en-GB', localService: true }] : [])
    ];
    service.speak = line => state.lines.push(line);
    service.cancel = () => { state.cancelled++; };
    Object.defineProperty(window, 'speechSynthesis', { value: service });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: class {
      constructor(text) { this.text = text; }
    } });
  });
  await page.goto('https://realmcraft.test/spielbrett/portale/#dragon');
  const play = page.getByRole('button', { name: 'Read opening aloud' });
  await expect(page.locator('#scene')).toContainText('Salt Hall');
  await expect(play).toBeHidden();
  await page.evaluate(() => {
    window.voiceTest.local = true;
    speechSynthesis.dispatchEvent(new Event('voiceschanged'));
  });
  await expect(play).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.voiceTest.lines.length)).toBe(0);
  await page.getByRole('slider', { name: 'Voice volume' }).fill('0.55');
  await play.click();
  const line = await page.evaluate(() => {
    const { text, lang, volume, voice } = window.voiceTest.lines[0];
    return { text, lang, volume, local: voice.localService };
  });
  expect(line).toEqual({ text: await page.locator('#scene').innerText(), lang: 'en-GB', volume: 0.55, local: true });
  await page.getByRole('button', { name: 'Stop reading' }).click();
  await play.click();
  await page.evaluate(() => window.voiceTest.lines[0].onend(new Event('end')));
  await expect(page.getByRole('button', { name: 'Stop reading' })).toBeVisible();
  await page.evaluate(() => location.hash = 'create');
  await expect.poll(() => page.evaluate(() => window.voiceTest.cancelled)).toBe(2);
  await expect(play).toBeHidden();
  await expect(page.getByRole('button', { name: 'Stop reading' })).toBeHidden();
});

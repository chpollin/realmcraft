import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Campaign, expectExit } from '../acceptance/lib/harness.js';
import { startServer } from '../lib/server.mjs';
import { creationDraft } from '../../engine/creation/realm.js';
import { publishWorkshop } from '../../engine/harness/workshop.js';
import { realms } from '../../spielbrett/portale/stories.js';

const lab = realms.find(realm => realm.id === 'lab2027');
const lead = {
  role: 'Research lead',
  first: 'I lead the team. Tell me what the curves count before I assign the next week.',
  answer: 'The analyst points to the notebook columns. Both curves count entries, including repeat reports of one outage.',
  next: 'Give the reviewers anonymised claims from both runs and equal time to judge them.',
  result: 'The panel receives the two masked packets and reserves the same review time for each.'
};
const bench = {
  role: 'Bench researcher',
  first: 'I work at the bench. I trace the three printouts back to their acquisition record.',
  answer: 'The technician lays the header strips together. All three traces start at the same acquisition.',
  next: 'Keep Site B sealed while I write what the trace should show if power loss caused the gap.',
  result: 'The technician countersigns the prediction. Site B is still sealed and ready for the comparison.'
};

async function startRole(page, root, base, role) {
  await page.getByRole('textbox', { name: lab.template.roleQuestion }).fill(role.first);
  const created = page.waitForResponse(reply => reply.url().endsWith('/api/realms/workshops') && reply.request().method() === 'POST');
  await page.getByRole('button', { name: 'Copy prompt for AI harness' }).click();
  const { workshop } = await (await created).json();
  const prompt = page.getByRole('textbox', { name: 'Game prompt for your AI harness' });
  await expect(prompt).toBeVisible();
  expect(await prompt.inputValue()).toContain(role.first);
  const draft = creationDraft({ world: lab.scene, people: 'A small sensor lab comparing two runs with its review panel.', language: 'en', seed: 2027 });
  const current = publishWorkshop(root, workshop.id, { draft, questions: [], ruleIdeas: [] }, { expectRev: workshop.rev, generation: workshop.generation });
  const reviewed = { draft: current.draft, workshop: { id: current.id, rev: current.rev } };
  const preview = await page.request.post(base + '/api/realms/preview', { data: reviewed });
  expect(preview.ok()).toBe(true);
  const reply = await page.request.post(base + '/api/realms/start', { data: {
    ...reviewed, fingerprint: (await preview.json()).fingerprint, startKey: randomUUID()
  } });
  expect(reply.ok()).toBe(true);
  const campaign = new Campaign(root, (await reply.json()).id);
  const open = { title: lab.name, situation: lab.scene, dimensions: { role: role.role } };
  expectExit(campaign.run('scene', 'start', campaign.input('open', open), '--expect-rev', '0'), [0]);
  return campaign;
}

function turn(campaign, type, intention, outcome) {
  const { scene } = expectExit(campaign.run('scene', 'read'), [0]).json;
  const packet = { type, intention, outcome, observations: [] };
  expectExit(campaign.run('scene', 'turn', campaign.input('turn', packet), '--expect-rev', String(scene.revision)), [0]);
}

async function downloadDocument(page) {
  const event = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download Realm Document' }).click();
  return readFileSync(await (await event).path(), 'utf8');
}

test('two sessions of the research portal restore, export and continue independently', async ({ page, context }) => {
  test.setTimeout(90000);
  const root = mkdtempSync(join(tmpdir(), 'rc-lab-roles-'));
  mkdirSync(join(root, '_input'));
  const server = await startServer(root);
  const base = 'http://127.0.0.1:' + server.port;
  const picker = page.getByRole('combobox', { name: 'Game in this portal' });
  const passage = page.locator('#scene');
  try {
    await context.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
    await page.goto(base + '/spielbrett/portale/#lab2027');
    const director = await startRole(page, root, base, lead);
    turn(director, 'ask-team', lead.first, lead.answer);
    await expect(passage).toHaveText(lead.answer);
    const directorSave = expectExit(director.run('save', '--name', 'Before blind review'), [0]).json.save.slot;
    const exported = await downloadDocument(page);
    expect(exported).toContain(lead.role);
    expect(exported).toContain(lead.first);
    expect(exported).not.toContain(bench.first);
    await page.getByRole('button', { name: 'New game here' }).click();

    const researcher = await startRole(page, root, base, bench);
    turn(researcher, 'trace-source', bench.first, bench.answer);
    await expect(passage).toHaveText(bench.answer);
    const benchSave = expectExit(researcher.run('save', '--name', 'Before prediction'), [0]).json.save.slot;
    const benchId = await picker.inputValue();
    const directorId = await picker.locator('option').evaluateAll((options, current) => options.find(option => option.value !== current)?.value, benchId);
    expect(directorId).toBeTruthy();
    await page.reload();
    await expect(passage).toHaveText(bench.answer);
    await picker.selectOption(directorId);
    await expect(passage).toHaveText(lead.answer);
    expectExit(director.run('load', '--slot', directorSave), [0]);
    expectExit(researcher.run('load', '--slot', benchSave), [0]);
    turn(director, 'commission-review', lead.next, lead.result);
    await expect(passage).toHaveText(lead.result);
    await picker.selectOption(benchId);
    await expect(passage).toHaveText(bench.answer);
    turn(researcher, 'register-prediction', bench.next, bench.result);
    await expect(passage).toHaveText(bench.result);
    const benchDocument = await downloadDocument(page);
    expect(benchDocument).toContain(bench.next);
    expect(benchDocument).not.toContain(lead.first);
    await picker.selectOption(directorId);
    await expect(passage).toHaveText(lead.result);
    const leadDocument = await downloadDocument(page);
    expect(leadDocument).toContain(lead.next);
    expect(leadDocument).not.toContain(bench.first);

    await page.getByRole('button', { name: 'Game menu' }).click();
    await page.locator('#document-file').setInputFiles({ name: 'research-lead.md', mimeType: 'text/markdown', buffer: Buffer.from(exported) });
    await expect(passage).toHaveText(lead.answer);
    await expect(picker.locator('option')).toHaveCount(3);
    await page.reload();
    await page.getByRole('button', { name: 'Copy prompt for AI harness' }).click();
    const resumed = await page.getByRole('textbox', { name: 'Game prompt for your AI harness' }).inputValue();
    expect(resumed).toContain('Resume from the last recorded position');
    expect(resumed).toContain(lead.first);
    expect(resumed).not.toContain(bench.next);
    const copyId = await picker.inputValue();
    const updatedFinding = 'The portable review records the acquisition IDs before either team sees the labels.';
    const continued = exported + '\n\n## Turn 2\n\nCollect the original identifiers.\n\n' + updatedFinding +
      '\n\n## Latest consequence\n\n' + updatedFinding;
    page.once('dialog', dialog => dialog.accept());
    await page.getByRole('button', { name: 'Game menu' }).click();
    await page.locator('#document-file').setInputFiles({ name: 'updated-lead.md', mimeType: 'text/markdown', buffer: Buffer.from(continued) });
    await expect(passage).toHaveText(updatedFinding);
    await expect(picker).toHaveValue(copyId);
    await expect(picker.locator('option')).toHaveCount(3);
    const otherTab = await context.newPage();
    await otherTab.goto(base + '/spielbrett/portale/#lab2027');
    await otherTab.getByRole('combobox', { name: 'Game in this portal' }).selectOption(benchId);
    await expect(otherTab.locator('#scene')).toHaveText(bench.result);
    await expect(picker).toHaveValue(copyId);
    await expect(passage).toHaveText(updatedFinding);
    await otherTab.close();
    const staleLink = await context.newPage();
    await staleLink.goto(base + '/spielbrett/portale/?workshop=00000000-0000-4000-8000-000000000000#lab2027');
    await expect(staleLink.getByText('This workshop is not linked to a game in this browser.')).toBeVisible();
    await expect(staleLink.getByRole('button', { name: 'Copy prompt for AI harness' })).toHaveCount(0);
    await staleLink.getByRole('link', { name: '← Realms' }).click();
    await staleLink.locator('#portal-rootwitness').click();
    await expect(staleLink.getByRole('button', { name: 'Copy prompt for AI harness' })).toBeVisible();
    await staleLink.close();
    await picker.selectOption(directorId);
    await expect(passage).toHaveText(lead.result);
    await picker.selectOption(benchId);
    await expect(passage).toHaveText(bench.result);
  } finally {
    await server.stop();
    rmSync(root, { recursive: true, force: true });
  }
});

test('a legacy visit without a game ID survives opening another game in the portal', async ({ page }) => {
  const root = mkdtempSync(join(tmpdir(), 'rc-lab-legacy-'));
  const server = await startServer(root);
  try {
    const entrance = 'http://127.0.0.1:' + server.port + '/spielbrett/portale/';
    await page.goto(entrance + '#realms');
    const document = '<!-- RealmCraft portal: lab2027 -->\n\n# Calibration shift\n\n## Latest consequence\n\nThe control log is signed.';
    await page.evaluate(portable => localStorage.setItem('realmcraft.portal.visit.lab2027', JSON.stringify({ portable })), document);
    await page.locator('#portal-lab2027').click();
    await expect(page.locator('#scene')).toHaveText('The control log is signed.');
    await page.getByRole('button', { name: 'New game here' }).click();
    await expect(page.getByRole('textbox', { name: lab.template.roleQuestion })).toBeVisible();
    const select = page.getByRole('combobox', { name: 'Game in this portal' });
    await select.selectOption({ label: await select.locator('option').filter({ hasText: 'Calibration shift' }).innerText() });
    await page.reload();
    expect(await downloadDocument(page)).toBe(document);
    await expect(select.locator('option')).toHaveCount(2);
  } finally {
    await server.stop();
    rmSync(root, { recursive: true, force: true });
  }
});

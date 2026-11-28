import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { publishWorkshop } from '../../engine/harness/workshop.js';
import { startServer } from '../lib/server.mjs';
import { Campaign, expectExit } from '../acceptance/lib/harness.js';

test('the ferry book follows reservations, water, delivery and a named restore', async ({ page }) => {
  const root = mkdtempSync(join(tmpdir(), 'rc-ferry-book-'));
  mkdirSync(join(root, '_input'));
  const service = await startServer(root);
  const base = 'http://127.0.0.1:' + service.port;
  try {
    const post = async (path, data) => {
      const response = await page.request.post(base + '/api/realms/' + path, {data});
      expect(response.ok(), await response.text()).toBeTruthy();
      return response.json();
    };
    await page.goto(base + '/spielbrett/portale/#riverferry');
    await expect(page.getByRole('region',{name:'Ferry book'})).toHaveCount(0);
    await expect(page.locator('#realm-instrument')).toContainText('two sacks per crossing');
    const created = page.waitForResponse(r => r.url().endsWith('/api/realms/workshops') && r.request().method() === 'POST');
    await page.getByRole('button', {name:'Copy prompt for AI harness'}).click();
    const { workshop } = await (await created).json();
    const { draft } = await post('draft', {world:'The ferry carries grain from Reed Steps to the mill.',
      people:'Two farms share the cable ferry and supply grain to the mill.',language:'en',seed:8293});
    const published = publishWorkshop(root, workshop.id, { draft, questions:[], ruleIdeas:[] },
      { expectRev:workshop.rev, generation:workshop.generation });
    const binding = {id:workshop.id,rev:published.rev};
    const { fingerprint } = await post('preview', {draft, workshop:binding});
    const { id } = await post('start', {draft, fingerprint, startKey:randomUUID(), workshop:binding});
    const campaign = new Campaign(root,id);
    const scene = (op, packet, rev) => expectExit(campaign.run('scene',op,campaign.input(op,packet),
      '--expect-rev',String(rev)),[0]).json.scene;
    scene('start',{title:'Reed Steps',situation:'The ferry is at the landing and the gauge is at its normal mark.'},0);
    const rule = {kind:'ferry',id:'reed-steps',version:1,water:'normal',capacity:{normal:4,low:2},
      lots:[{id:'elm-farm',label:'Elm Farm grain',units:3},{id:'ash-farm',label:'Ash Farm grain',units:3}]};
    scene('activate',rule,1);
    await page.reload();
    const ledger = page.getByRole('region',{name:'Ferry book'});
    await expect(ledger).toContainText('Normal water allows 4 units per crossing. 0 booked, 4 free.');
    const turn = (action, intention, outcome, rev) => scene('turn',{...action,intention,outcome,observations:[]},rev);
    turn({type:'ferry-book',lot:'elm-farm',units:2},'Hold two places for Elm Farm.','Elm Farm reserves two places.',2);
    turn({type:'ferry-book',lot:'ash-farm',units:1},'Hold one for Ash Farm.','Ash Farm reserves one place.',3);
    turn({type:'ferry-water',water:'low'},'Check the gauge at noon.','The noon tide exposes the chalk stripe.',4);
    const slot = expectExit(campaign.run('save','--name','Noon tide'),[0]).json.save.slot;
    await page.reload();
    await expect(ledger).toContainText('Low water allows 2 units per crossing. 3 booked, 0 free.');
    await expect(ledger).toContainText('Release 1 unit or wait');
    turn({type:'ferry-release',lot:'elm-farm',units:1},'Leave one Elm sack ashore.','The ferryman corrects his book.',5);
    turn({type:'ferry-cross'},'Take the agreed load across.','One sack from each farm reaches the mill.',6);
    await page.goto(base + '/spielbrett/portale/?campaign=' + id + '#play');
    await expect(ledger.getByRole('row',{name:/Elm Farm grain/}).getByRole('cell').last()).toHaveText('1');
    expectExit(campaign.run('load','--slot',slot),[0]);
    await page.reload();
    await expect(ledger).toContainText('3 booked, 0 free.');
    await expect(ledger.getByRole('row',{name:/Elm Farm grain/}).getByRole('cell').last()).toHaveText('0');
  } finally {
    await service.stop();
    rmSync(root,{recursive:true,force:true});
  }
});

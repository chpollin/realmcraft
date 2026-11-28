import test from 'node:test';
import assert from 'node:assert/strict';
import { createCampaign, expectExit, removeRoot } from './lib/harness.js';

test('a ferry rule creates no order; a low-water crossing honours booked lots across restore', t => {
  const c = createCampaign({ label:'ferry-capacity', id:'lower-reach' });
  t.after(() => removeRoot(c.root));
  c.toPlanning();
  function scene(op, packet, revision, code = 0) {
    const args = ['scene', op];
    if (packet) args.push(c.input(op, packet));
    if (revision !== undefined) args.push('--expect-rev', String(revision));
    return expectExit(c.run(...args), [code], op);
  }
  const read = () => scene('read').json.scene;
  const preview = action => scene('preview', action).json.preview;
  const turn = (action, revision, code = 0) => scene('turn', {
    ...action, intention:'The ferrier reads the manifest.', outcome:'The manifest was updated.', observations:[],
  }, revision, code);
  const rule = { kind:'ferry', id:'mill-crossing',version:1,water:'normal',capacity:{normal:4,low:2},
    lots:[{id:'elm-farm',label:'Elm Farm grain',units:3},{id:'ash-farm',label:'Ash Farm sacks',units:2}] };
  const elm = {type:'ferry-book',lot:'elm-farm',units:2};
  const ash = {type:'ferry-book',lot:'ash-farm',units:1};
  const cross = {type:'ferry-cross'};

  scene('start', {title:'Lower reach',situation:'Two farms wait on the quay.'}, 0);
  assert.equal(preview(elm).allowed,false);
  const enabled = scene('activate', rule, 1).json.scene;
  assert.equal(enabled.turns.length, 0);
  assert.deepEqual(enabled.ferry.lots.map(lot => [lot.booked,lot.delivered]), [[0,0],[0,0]]);
  assert.equal(preview(elm).ferry.remaining, 2);
  assert.deepEqual(read(),enabled);
  turn(elm, 2);
  turn(elm, 2, 2);
  assert.match(preview(elm).ferryIssue,/unbooked units/);
  turn(ash, 3);
  const low = turn({type:'ferry-water',water:'low'}, 4).json.scene;
  const blocked = preview(cross);
  assert.equal(blocked.allowed,false);
  assert.equal(blocked.ferry.overbooked,1);
  assert.match(turn(cross,5,2).issues[0].message,/exceeds capacity/);
  assert.deepEqual(read(), low);

  const slot = expectExit(c.run('save','--name','Both farms promised passage'), [0], 'save').json.save.slot;
  turn({type:'ferry-release',lot:'elm-farm',units:1}, 5);
  const simulation = preview(cross);
  assert.deepEqual(simulation.ferry.lots.map(lot => lot.delivered), [1,1]);
  const after = turn(cross,6).json.scene;
  assert.equal(after.ferry.crossings,1);
  assert.deepEqual(after.ferry.lots.map(lot => [lot.booked,lot.delivered]), [[0,1],[0,1]]);
  assert.equal(preview(cross).allowed,false);
  assert.deepEqual(scene('activate',rule,7).json.scene,after);
  assert.equal(after.turns.at(-1).action.type,'ferry-cross');
  assert.deepEqual(after.turns.at(-1).ruleVersions,[{id:rule.id,version:1}]);
  expectExit(c.run('load','--slot',slot), [0], 'load ferry');
  assert.deepEqual(read(),low);
  assert.deepEqual(preview(cross),blocked);
});

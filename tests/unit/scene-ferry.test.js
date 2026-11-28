import test from 'node:test';
import assert from 'node:assert/strict';
import { activateFerry, ferryAction } from '../../engine/harness/ferry.js';

test('ferry activation validates finite cargo, distinct lots and meaningful water levels', () => {
  const scene = {rules:[],revision:1};
  const lot = {id:'barge',label:'Flour',units:3};
  const rule = {kind:'ferry',id:'ford',version:1,capacity:{normal:3,low:1},water:'low',lots:[lot]};
  assert.equal(activateFerry(scene,rule).ferry.water,'low');
  for (const change of [{lots:[lot,lot]}, {lots:[{...lot,units:0.5}]}, {water:'missing'},
    {capacity:{normal:2,low:2}}, {kind:'not-ferry'}, {version:2}, {invented:true}]) {
    assert.throws(() => activateFerry(scene,{...rule,...change}));
  }
  assert.throws(() => activateFerry({ ...scene,rules:[{id:'ford'}] },rule));
  assert.throws(() => ferryAction({type:'ferry-book',lot:'barge',units:-1}));
  assert.throws(() => ferryAction({type:'ferry-release',lot:'constructor',units:1}));
  assert.throws(() => ferryAction({type:'ferry-water',water:2}));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { allJobs, fusionJobs, getJob, isUnlocked, unlockRequirementText } from '../js/data/jobsPhase8.js';

test('the retired 75 auto-generated Fusion pairs stay available for save/id compatibility only',()=>{
  assert.equal(fusionJobs().length,105);
  assert.equal(allJobs().filter(j=>j.tier==='basic').length,6);
  assert.equal(new Set(allJobs().map(j=>j.id)).size,allJobs().length);
});

test('legacy advanced IDs survive unified registry',()=>{
  assert.equal(getJob('paladin').name,'聖騎士');
  assert.equal(getJob('spellblade').name,'魔法剣士');
});

test('retired pairs cannot unlock from their historical recipe',()=>{
  const id='fusion_warrior_merchant';
  assert.equal(isUnlocked(id,new Set(['warrior'])),false);
  assert.equal(isUnlocked(id,new Set(['warrior','merchant'])),false);
  assert.deepEqual(getJob(id).requires,['warrior','merchant']);
  assert.match(unlockRequirementText(id),/旧セーブ/);
});

test('new fusion runtime job carries metadata and advanced tier',()=>{
  const j=getJob('fusion_thief_scholar');
  assert.equal(j.tier,'advanced');
  assert.deepEqual(j.requires,['thief','scholar']);
  assert.ok(j.fusion.fusionTrait);
  assert.ok(j.fusion.constellation);
});

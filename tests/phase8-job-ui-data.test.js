import test from 'node:test';
import assert from 'node:assert/strict';
import { jobsByTier, allJobs, getJob, CAREERS, isUnlocked, masteredPaths } from '../js/data/jobsPhase8.js';

test('job browser exposes six paths, twelve promotions and hero',()=>{
  assert.equal(jobsByTier('basic').length,6);
  assert.equal(jobsByTier('advanced').length,12);
  assert.equal(jobsByTier('special').length,0);
  assert.equal(jobsByTier('hero').length,1);
  assert.equal(allJobs().length,19);
  assert.equal(getJob('armsknight').name,'アームズナイト');
  assert.ok(getJob('battlemaster').c1Combat, 'c1_vanguard\'s Pressure loop should graft onto battlemaster');
});

test('generated Fusion jobs expose searchable parent metadata',()=>{
  const job=getJob('fusion_warrior_merchant');
  assert.ok(job);
  assert.deepEqual(job.requires,['warrior','merchant']);
  assert.ok(job.fusion?.fusionTrait);
  assert.ok(job.fusion?.resourceInteraction);
});

test('promotions require their own root and Hero counts different paths once',()=>{
  const ids=CAREERS.flat();
  assert.equal(new Set(ids).size,18);
  assert.deepEqual(new Set([...ids,'hero']),new Set(allJobs().map(j=>j.id)));
  for(const [base,a,b] of CAREERS){
    assert.ok(isUnlocked(base,new Set()));
    for(const id of [a,b]){
      assert.deepEqual(getJob(id).requires,[base]);
      assert.equal(isUnlocked(id,new Set()),false);
      assert.equal(isUnlocked(id,new Set([base])),true);
      assert.equal(isUnlocked(id,new Set(CAREERS.map(c=>c[0]).filter(x=>x!==base))),false);
    }
  }
  const mastered=new Set(['battlemaster','paladin','sage']);
  assert.equal(masteredPaths(mastered),2);
  assert.equal(isUnlocked('hero',mastered),false);
  mastered.add('ninja');
  assert.ok(isUnlocked('hero',mastered));
  assert.ok(!isUnlocked('merchant',mastered));
  assert.equal(getJob('merchant').name,'商人');
});

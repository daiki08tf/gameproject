import test from 'node:test';
import assert from 'node:assert/strict';
import {CHAPTERS, finalStageOf, isChapterUnlocked, findStage} from '../js/data/stages.js';
import {nextStageAfter} from '../js/data/resultNextStage.js';
import {recoveryStep} from '../js/screens/autoRecovery.js';

test('story links cover each main stage once and all chapter finals in unlock order',()=>{
  const seen=new Set();
  let next=CHAPTERS[0].stages[0];
  for (const [idx,ch] of CHAPTERS.entries()) {
    if (!/^ch\d+$/.test(ch.id)) continue;
    assert.ok(isChapterUnlocked(idx,id=>seen.has(id)),ch.id);
    for (const stage of ch.stages.filter(s=>!s.branch)) {
      assert.equal(next?.id,stage.id);
      assert.ok(!seen.has(stage.id));
      seen.add(stage.id);
      next=nextStageAfter(stage);
    }
    assert.ok(seen.has(finalStageOf(ch).id));
  }
  assert.equal(next,null);
  const ids=CHAPTERS.flatMap(c=>c.stages.map(s=>s.id));
  assert.equal(new Set(ids).size,ids.length);
  for (const id of ids) assert.equal(findStage(id)?.stage.id,id);
});

const {chapter,stage}=findStage('2-4');
const step=(prev,s,win)=>recoveryStep(prev,s,chapter,{cleared:win},3,id=>id==='2-3');
test('three victories per retry; three retries per goal',()=>{
  let plan=null;
  for(let n=1;n<=3;n++){
    plan=step(plan,stage,false);
    assert.equal(plan.attempt,n);
    assert.equal(plan.farm.id,'2-3');
    assert.equal(plan.action,'train');
    for(const action of ['repeat','repeat','return']){
      plan=step(plan,plan.farm,true);
      assert.equal(plan.action,action);
    }
  }
  assert.match(step(plan,stage,false).halt,/3回/);
  assert.equal(step(plan,stage,true),null);
});
test('no retreat, event, special stage, unearned or cross-chapter training',()=>{
  const plan=step(null,stage,false);
  assert.ok(step(plan,plan.farm,false).halt);
  for(const flag of ['isRift','hunt','isAbyss','branch','secretRealm','cursed','arenaTraining','settlementDefenseIncidentId'])
    assert.equal(step(null,{...stage,[flag]:true},false),null);
  for(const r of [{cleared:false,retreated:true},{cleared:false,world2:{event:{}}}])
    assert.equal(recoveryStep(null,stage,chapter,r,3,()=>true),null);
  assert.ok(step(null,chapter.stages[0],false).halt);
  assert.ok(recoveryStep(null,stage,chapter,{cleared:false},3,()=>false).halt);
  assert.equal(recoveryStep(null,stage,chapter,{cleared:false},0,()=>true),null);
});

test('a failed checkpoint farm backs up once, then re-clears the checkpoint before the boss',()=>{
  const goal=findStage('3-5'), wall=findStage('3-4').stage, safe=findStage('3-3').stage;
  const advance=(prev,s,cleared,owns=()=>true)=>recoveryStep(prev,s,goal.chapter,{cleared},3,owns);
  const train=advance(null,goal.stage,false);
  assert.equal(train.farm.id,wall.id);
  assert.ok(advance(train,wall,false,id=>id!==safe.id).halt);
  const backup=advance(train,wall,false);
  assert.equal(backup.farm.id,safe.id);
  assert.ok(advance(backup,safe,false).halt);
  let step=backup;
  for(let i=0;i<3;i++) step=advance(step,safe,true);
  assert.equal(step.action,'train');
  assert.equal(step.farm.id,wall.id);
  assert.equal(step.left,1);
  assert.ok(advance(step,wall,false).halt);
  const back=advance(step,wall,true);
  assert.equal(back.action,'return');
  assert.equal(back.goal,goal.stage.id);
  assert.equal(advance(back,goal.stage,false).attempt,2);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { profile, remember, editRules } from '../js/screens/autoTactics.js';
import { chooseCommand } from '../js/screens/autoPlay.js';
import { state } from '../js/state.js';
import { BattleEngine } from '../js/battleEngine.js';

function fixture(){
  return {
    player:{hp:30,maxHp:100,mp:20,maxMp:100,atk:10,mag:20},
    aliveEnemies:[{id:1,type:'boss',boss:true,pendingSpecial:'strike',hp:99}],
    availableSkills:()=>[{id:'hit',type:'damage',power:3,hits:2},
      {id:'cost',type:'damage',power:500,goldCostFlat:1}],
    availableSpells:()=>[{id:'cure',type:'heal',healPct:.2},{id:'restore',type:'heal',healPct:.6},
      {id:'ice',type:'damage',magic:true,element:'ice',power:1},
      {id:'all',type:'damage',target:'allEnemies',power:1}],
    _probeTechnique:()=>({ok:true}),
  };
}
test('old saves, independent job plans and invalid values',()=>{
  const s={data:{},currentJobId:'one',save(){}};
  const a=profile(s);
  assert.equal(a.plan,'balanced');
  a.rules[0][1]=45;
  remember(s,'custom',a.rules);
  s.data=JSON.parse(JSON.stringify(s.data));
  s.currentJobId='two';
  assert.equal(profile(s).rules[0][1],30);
  remember(s,'other',[['hp',145,'attack'],['bad',0,'guard']]);
  assert.equal(profile(s).rules[0][1],100);
  assert.equal(profile(s).plan,'balanced');
  assert.equal(profile(s).rules[1][0],'danger');
  s.currentJobId='one';
  assert.equal(profile(s).rules[0][1],45);
  assert.equal(profile(s).plan,'custom');
});

test('healing, danger, area, discovered weakness, low MP, damage score and fallback',t=>{
  state.resetAll();
  let knowledge={};
  t.after(()=>{delete state.enemyElementKnowledge;});
  state.enemyElementKnowledge=()=>knowledge;
  const e=fixture(), rules=profile(state).rules;
  const pick=()=>chooseCommand(e,1,'custom',rules);
  assert.equal(pick().techId,'restore');
  [rules[0],rules[1]]=[rules[1],rules[0]];
  assert.equal(pick().type,'guard');
  e.aliveEnemies[0].pendingSpecial=null;
  e.player.hp=31;
  e.aliveEnemies.push({id:2},{id:3});
  assert.equal(pick().techId,'all');
  e.aliveEnemies.pop();
  assert.equal(pick().type,'attack');
  knowledge={ice:1.5};
  assert.equal(pick().techId,'ice');
  e.player.mp=21;
  e._probeTechnique=(_,id)=>({ok:id!=='ice'});
  assert.equal(pick().techId,'hit');
  e._probeTechnique=()=>({ok:false});
  assert.equal(pick().type,'attack');
});

test('saved custom plan clears a real 1-1 encounter',t=>{
  state.resetAll();
  t.mock.method(Math,'random',()=>.5);
  remember(state,'custom',profile(state).rules);
  const engine=new BattleEngine('1-1');
  engine.player.atk=engine.player.mag=9999;
  for(let i=0;i<100&&!engine.over;i++){
    if(!engine.aliveEnemies.length) engine.beginNextEncounter();
    engine.advanceTurn(chooseCommand(engine,null,profile(state).plan));
  }
  assert.ok(engine.finalResult?.cleared);
});

test('editor moves the entire rule, changes values, disables and resets',t=>{
  class El {
    constructor(){this.children=[];this.style={};}
    replaceChildren(){this.children=[];}
    append(...els){this.children.push(...els);}
    add(){} setAttribute(){}
  }
  globalThis.document={createElement:()=>new El()};
  globalThis.Option=El;
  t.after(()=>{delete globalThis.document;delete globalThis.Option;});
  const root=new El(),rows=profile({data:{}}).rules;
  editRules(root,rows,'テスト');
  const number=root.children[1].children[2];
  number.value='55';number.onchange();
  root.children[1].children[0].children[2].onclick();
  assert.deepEqual(rows[1],['hp',55,'heal']);
  const select=root.children[2].children[1];
  select.value='off';select.onchange();
  assert.equal(rows[1][0],'off');
  root.children.at(-1).onclick();
  assert.deepEqual(rows[0],['hp',30,'heal']);
});

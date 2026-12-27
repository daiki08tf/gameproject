import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseCommand, destination } from '../js/screens/autoPlay.js';
import { findStage } from '../js/data/stages.js';
import { BattleEngine } from '../js/battleEngine.js';
import { state } from '../js/state.js';

test('heals at low HP, otherwise prioritizes group damage, skips gold and blocked techniques', () => {
  const engine = {
    player: {hp:40, maxHp:100}, aliveEnemies:[{id:1,hp:8},{id:2,hp:3}],
    availableSkills:()=>[{id:'pay',type:'damage',goldCostPct:0.2},{id:'hit',type:'damage'}],
    availableSpells:()=>[{id:'heal',type:'heal'},{id:'wave',type:'damage',target:'allEnemies'}],
    _probeTechnique:()=>({ok:true}),
  };
  assert.equal(chooseCommand(engine).techId, 'heal');
  engine.player.hp++;
  assert.equal(chooseCommand(engine).techId, 'wave');
  engine.aliveEnemies.pop();
  assert.equal(chooseCommand(engine).techId, 'hit');
  engine._probeTechnique=()=>({ok:false});
  assert.deepEqual(chooseCommand(engine), {type:'attack',targetId:1});
  engine.over=true;
  assert.equal(chooseCommand(engine), null);
});

test('continuation is limited to ordinary victories within one chapter', () => {
  const {stage,chapter} = findStage('1-1');
  const next = findStage('1-2').stage;
  const go = (mode,s=stage,r={},n=next,cleared=true) =>
    destination(mode,s,{cleared:true,...r},n,chapter,cleared);
  assert.equal(go('forward'), 'resultNextBtn');
  assert.equal(go('repeat'), 'resultRetryBtn');
  assert.equal(go('repeat',stage,{},next,false), null);
  assert.equal(go('battle'), null);
  assert.equal(go('forward',stage,{},findStage('2-1').stage), null);
  for (const mode of ['forward','repeat']) {
    for (const flag of ['branch','isAbyss','isRift','secretRealm','arenaTraining','settlementDefenseIncidentId','cursed'])
      assert.equal(go(mode,{...stage,[flag]:true}), null);
    for (const result of [{cleared:false},{retreated:true},{world2:{event:{}}}])
      assert.equal(go(mode,stage,result), null);
  }
});

test('real 1-1 encounter resolves through advanceTurn and records the clear', t => {
  t.mock.method(Math, 'random', () => 0.5);
  state.resetAll();
  const engine = new BattleEngine('1-1');
  engine.player.atk = engine.player.mag = 99999;
  for (let i=0; i<100 && !engine.over; i++) {
    if (!engine.aliveEnemies.length) engine.beginNextEncounter();
    engine.advanceTurn(chooseCommand(engine));
  }
  assert.ok(engine.finalResult?.cleared);
  assert.ok(state.isStageCleared('1-1'));
});

test('screen timer advances once, repeats, and cancels on manual input and backgrounding', async t => {
  t.mock.method(Math, 'random', () => 0.5);
  const { TextBattleScreen } = await import('../js/screens/textBattle.js');
  const { Audio_ } = await import('../js/audio.js');
  t.mock.method(Audio_, 'tap', () => {});
  t.mock.timers.enable({apis:['setTimeout']});
  const nodes = new Map();
  const settings = {pace:{value:'1'},plan:{value:'balanced'},limit:{value:'0'},sell:{checked:false},equip:{checked:false}};
  class Element extends EventTarget {
    querySelector() { return {elements:settings}; }
    querySelectorAll() { return []; }
    style = {};
    classList = {toggle(){},contains: key => key === 'active' && this.active};
    isConnected = true;
    add() {}
    setAttribute() {}
    appendChild() {}
    before(el) { nodes.set(el.id,el); }
    after(el) { nodes.set(el.id,el); }
    scrollIntoView() {}
    contains(el) { return this === el; }
    getClientRects() { return [{}]; }
  }
  const get = id => {
    if (!nodes.has(id)) nodes.set(id,new Element());
    return nodes.get(id);
  };
  const doc = Object.assign(new EventTarget(), {
    body:new Element(),getElementById:get, createElement:()=>new Element(), querySelector:()=>null,
  });
  for (const [key,value] of Object.entries({document:doc,window:new EventTarget(),Option:Element})) {
    const original = Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{configurable:true,value});
    t.after(()=>original ? Object.defineProperty(globalThis,key,original) : delete globalThis[key]);
  }
  state.resetAll();
  const battle = new TextBattleScreen();
  const starts = [];
  function start(id) {
    starts.push(id);
    get('textBattleScreen').active=true;
    get('resultScreen').active=false;
    battle.start(id,()=>{
      get('textBattleScreen').active=false;
      get('resultScreen').active=true;
    });
    battle.engine.player.atk = battle.engine.player.mag = 99999;
  }
  get('resultNextBtn').click=()=>start('1-2');
  get('resultRetryBtn').click=()=>start('1-2');
  start('1-1');
  function setMode(value) {
    get('tbAutoMode').value=value;
    get('tbAutoMode').dispatchEvent(new Event('change'));
  }
  function win() {
    for (let i=0; i<100 && !battle.engine.over; i++) t.mock.timers.tick(550);
    assert.ok(battle.engine.finalResult?.cleared);
    t.mock.timers.tick(550);
    assert.equal(get('resultAutoStop').style.display,'block');
  }
  settings.pace.value = '10';
  setMode('forward');
  const logLength = battle.logLines.length;
  t.mock.timers.tick(54);
  assert.equal(battle.logLines.length,logLength);
  t.mock.timers.tick(1);
  assert.ok(battle.logLines.length>logLength);
  settings.pace.value = '1';
  win();
  assert.match(get('resultAutoReport').textContent,/1戦 1勝/);
  t.mock.timers.tick(2999);
  assert.deepEqual(starts,['1-1']);
  t.mock.timers.tick(1);
  assert.deepEqual(starts,['1-1','1-2']);
  setMode('repeat');
  win();
  t.mock.timers.tick(3000);
  assert.deepEqual(starts,['1-1','1-2','1-2']);
  get('textBattleScreen').dispatchEvent(new Event('pointerdown'));
  assert.equal(get('tbAutoMode').value,'off');
  setMode('repeat');
  doc.hidden=true;
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(get('tbAutoMode').value,'off');
  doc.hidden=false;
  setMode('repeat');
  win();
  get('resultScreen').dispatchEvent(new Event('click'));
  t.mock.timers.tick(3000);
  assert.equal(starts.length,3);
  start('1-2');
  settings.limit.value='1';
  setMode('repeat');
  for (let i=0;i<100 && !battle.engine.over;i++) t.mock.timers.tick(550);
  t.mock.timers.tick(4000);
  assert.equal(starts.length,4);
  assert.equal(get('tbAutoMode').value,'off');
  assert.match(get('resultAutoReport').textContent,/1戦 1勝/);
  get('resultCamp').dispatchEvent(new Event('click'));
  assert.equal(state.data.autoCamp.id,'1-2');
  get('resultCamp').dispatchEvent(new Event('click'));
  assert.equal(state.data.autoCamp,undefined);

  // Let the real turn handler end in defeat, then train three times and return.
  settings.limit.value='0';
  settings.training={value:'3'};
  battle.startTraining=s=>start(s.id);
  get('resultRetryBtn').click=()=>start('1-1');
  start('1-2');
  setMode('forward');
  battle.engine.player.hp=1;
  battle.engine.player.def=0;
  battle.engine.player.atk=battle.engine.player.mag=0;
  for(const enemy of battle.engine.aliveEnemies){enemy.atk=99999;enemy.hp=99999;}
  for(let i=0;i<100&&!battle.engine.over;i++) t.mock.timers.tick(550);
  assert.equal(battle.engine.finalResult?.cleared,false);
  t.mock.timers.tick(550);
  assert.match(get('resultAutoReport').textContent,/あと3勝/);
  t.mock.timers.tick(3000);
  for(let i=0;i<3;i++){win();t.mock.timers.tick(3000);}
  assert.deepEqual(starts.slice(-5),['1-2','1-1','1-1','1-1','1-2']);
  assert.equal(get('tbAutoMode').value,'forward');

  // A final boss has no forward button. Respect equip, but do not auto-sell.
  if(!state.equipmentInstance){
    state.equipmentInstance=id=>state.data.weaponInstances[id];
    t.after(()=>{delete state.equipmentInstance;});
  }
  const equip=t.mock.method(state,'autoEquipBest',()=>{});
  const sell=t.mock.method(state,'sellItem',()=>false);
  settings.sell.checked=true;
  for(const enabled of [false,true]){
    settings.equip.checked=enabled;
    start('1-5');
    setMode('forward');
    state.recordStageResult('1-5',true);
    state.addItem('wp_sword_n',2);
    get('textBattleScreen').active=false;
    get('resultScreen').active=true;
    battle.autoPlay.finish(battle.engine.stage,{cleared:true,items:['wp_sword_n']});
    assert.equal(get('tbAutoMode').value,'off');
    assert.equal(equip.mock.callCount(),Number(enabled));
    assert.equal(sell.mock.callCount(),0);
  }
});

test('tactics use different healing thresholds and conserve MP',()=>{
  const engine={player:{hp:60,maxHp:100},aliveEnemies:[{id:1,hp:10}],
    availableSkills:()=>[],availableSpells:()=>[{id:'cure',type:'heal',mpCost:4},{id:'fire',type:'damage',mpCost:3}],
    _probeTechnique:()=>({ok:true})};
  assert.equal(chooseCommand(engine,null,'safe').techId,'cure');
  assert.equal(chooseCommand(engine,null,'balanced').techId,'fire');
  assert.equal(chooseCommand(engine,null,'save').type,'attack');
  engine.player.hp=10;
  assert.equal(chooseCommand(engine,null,'rush').techId,'fire');
  assert.equal(chooseCommand(engine,null,'save').techId,'cure');
});

test('auto weighs hits and target bonuses, avoids overspending on low HP and keeps paid skills manual',()=>{
  const target={id:1,hp:1000};
  const e={player:{hp:100,maxHp:100,atk:10},aliveEnemies:[target],
    availableSkills:()=>[
      {id:'basic',type:'damage',power:3,mpCost:2},
      {id:'multi',type:'damage',power:2,hits:2,mpCost:8},
      {id:'finisher',type:'damage',power:2,mpCost:10,targetBonus:{when:'bossOrElite',power:6}},
      {id:'gold',type:'damage',power:50,goldCostPct:.01}],
    availableSpells:()=>[],_probeTechnique:()=>({ok:true}),
    _targetBonusPower:BattleEngine.prototype._targetBonusPower};
  assert.equal(chooseCommand(e,null,'rush').techId,'multi');
  target.boss=true;
  assert.equal(chooseCommand(e).techId,'finisher');
  target.hp=5;
  assert.equal(chooseCommand(e).techId,'basic');
});

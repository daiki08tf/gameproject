// Node only: isolated storage and minimal DOM for main.js. No browser layout assertions.
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  _m: new Map(),
  getItem(k) { return this._m.has(k) ? this._m.get(k) : null; },
  setItem(k, v) { this._m.set(k, String(v)); },
  removeItem(k) { this._m.delete(k); },
}});
const fakeEl = () => ({ appendChild(){}, insertBefore(){}, addEventListener(){}, removeEventListener(){}, classList:{add(){},remove(){},toggle(){},contains:()=>false}, style:{}, dataset:{}, setAttribute(){}, removeAttribute(){}, innerHTML:'', textContent:'', querySelector:()=>null, querySelectorAll:()=>[], remove(){}, closest:()=>null, append(){}, prepend(){} });
globalThis.document = { getElementById:()=>null, querySelector:()=>null, querySelectorAll:()=>[], createElement:fakeEl, createTextNode:()=>({}), addEventListener(){}, body:fakeEl(), head:fakeEl(), documentElement:fakeEl() };
globalThis.window = { addEventListener(){}, dispatchEvent(){}, location:{href:''} };
globalThis.MutationObserver = class { observe(){} disconnect(){} takeRecords(){return[]} };
globalThis.requestAnimationFrame = () => 0;

const els=new Map();
const html=(await import("node:fs")).readFileSync(new URL('../index.html',import.meta.url),"utf8");document.getElementById=id=>{if(!id.endsWith("Btn")&&!html.includes('id="'+id+'"'))return null;if(!els.has(id))els.set(id,{...fakeEl(),id,querySelector(q){return q===".subbar"?fakeEl():null},cloneNode(){return this},replaceWith(){},after(){},before(){},replaceChildren(){},children:[],childNodes:[],getAttribute(){return null},getBoundingClientRect(){return {width:375,height:667}}});return els.get(id)};
window.localStorage=localStorage;
window.document=document;
window.requestAnimationFrame=requestAnimationFrame;
globalThis.CustomEvent ??= class {};
await import('../js/main.js');
const {state}=await import('../js/state.js');
const {CHAPTERS}=await import('../js/data/stages.js');
const {BattleEngine}=await import('../js/battleEngine.js');
const {chooseCommand}=await import('../js/screens/autoPlay.js');
const {session,handleGear}=await import('../js/screens/autoRewards.js');
const {recoveryStep}=await import('../js/screens/autoRecovery.js');
const initial=JSON.stringify(state.data);
const {default:assert}=await import('node:assert/strict');


if(process.argv.includes('--regional-sagas')){
  const {REGIONAL_SAGAS:S,regionalSagaEpisode,regionalSagasForChapter}=await import('../js/data/regionalSagas.js');
  const {regionalRumorsForChapter}=await import('../js/data/regionalRumors.js');
  const {regionalCompanionRegion}=await import('../js/data/regionalCompanions.js');
  const {regionalChallengesForChapter}=await import('../js/data/regionalChallenges.js');
  const {renderRegionalSagaBoard}=await import('../js/screens/regionalSagaBoard.js');
  assert.equal(S.length,36);assert.equal(new Set(S.map(s=>s.id)).size,36);
  assert.equal(new Set(S.map(s=>s.memoir.name)).size,36);
  assert.equal(S.filter(s=>s.chapters[3]-s.chapters[0]>3).length,12);
  for(let n=1;n<=48;n++)assert.equal(regionalSagasForChapter(n).length,3);
  const episodes=S.flatMap(s=>[s.opening,s.second,s.third,s.epilogue,...s.forks.flatMap(f=>f.choices.map(b=>b.episode)),...s.conclusions.map(c=>c.episode)]);
  assert.equal(episodes.length,432);assert.equal(new Set(episodes.map(e=>e.text)).size,432);
  assert.ok(S.every(s=>new Set(s.chapters).size===4&&s.chapters.every((n,i)=>i===0||n>s.chapters[i-1])&&s.forks.length===2&&s.forks.every(f=>f.choices.length===2&&f.choices[0].goal.chapter!==f.choices[1].goal.chapter)&&s.conclusions.length===4&&!JSON.stringify(s).includes('undefined')));
  const normal=n=>CHAPTERS.find(x=>x.id==='ch'+n).stages.filter(x=>/^\d+-\d+$/.test(x.id));
  // Historical real progress authorities, not preseeded saga flags.
  function fixture(n){
    const cid='ch'+n;
    for(const stage of normal(n))state.data.stageProgress[stage.id]={cleared:true};
    (state.data.trailJournal||={})[cid]={clues:3,marks:7,seen:63,last:0,lootMask:63,forgeMask:7,rewardMask:15};
    state.data.companionCodex||={};
    for(const f of [...regionalCompanionRegion(n).wild,...regionalCompanionRegion(n).hybrids])state.data.companionCodex[f.id]={seen:true};
    state.data.regionalChallengeRecords||={};
    for(const d of regionalChallengesForChapter(n))state.data.regionalChallengeRecords[d.id]={clears:1};
    (state.data.regionalCommissions||={})[cid]={claims:{survey:true}};
    const meta=state.data.settlementBuildings.__settlement3||={};
    (((meta.regionalExpeditions||={}).regions)||={})[cid]={completed:{gather:1},secured:true};
    ((((meta.production||={}).regionalIndustry||={}).regions)||={})[cid]={levels:{refinery:1},delivered:{supply:1}};
    (((meta.regionalDevelopment||={}).regions)||={})[cid]={projects:{camp:true}};
  }
  function hear(lead){
    if(!state.isRumorEntryHeard(lead.recordId,'opening'))assert.ok(state.hearRegionalRumorEntry(lead.chapter,lead.rumorId,'opening').ok,lead.label);
  }
  function solve(lead){
    const n=lead.chapter,id=lead.rumorId,r=state.regionalRumorStatus(n).find(x=>x.id===id);
    if(r.reported)return;
    for(const e of r.entries)if(!e.heard)assert.ok(state.hearRegionalRumorEntry(n,id,e.id).ok);
    assert.ok(state.selectRegionalRumorBranch(n,id,'a').ok);
    for(const e of state.regionalRumorStatus(n).find(x=>x.id===id).entries)if(!e.heard)assert.ok(state.hearRegionalRumorEntry(n,id,e.id).ok);
    assert.ok(state.reportRegionalRumor(n,id).ok);
  }
  const row=id=>state.regionalSagaStatus(id);
  const funds=()=>[state.data.gold||0,state.data.weaponEssence||0,state.data.manastone||0,...['wood','ore','hide','veilstone'].map(k=>state.data.settlementMaterials?.[k]||0)];
  let routes=0,memoirs=0,readCount=0;
  for(const s of S)for(const ending of s.conclusions){
    state.data=JSON.parse(initial);
    assert.equal(row(s.id).progress,0);assert.ok(!row(s.id).canRead);
    assert.ok(!state.readRegionalSagaEpisode(s.id,'episode0').ok);
    assert.ok(!state.selectRegionalSagaChoice(s.id,'first','a').ok);
    for(const n of s.chapters)fixture(n);
    const legacy=new Set(state.rumorNotebook().filter(r=>!r.regionalSaga).map(r=>r.id));
    assert.ok(!row(s.id).canRead);assert.ok(!state.data.world2.discoveries[s.recordId]);
    for(let i=0;i<6;i++){
      let r=row(s.id);
      assert.equal(r.progress,i);
      const branch=i===2?ending.id[0]:i===4?ending.id[1]:null;
      if(branch){
        const key=i===2?'first':'second';assert.equal(r.nextChoice.key,key);
        assert.ok(!r.canRead);assert.ok(!state.readRegionalSagaEpisode(s.id,'episode'+i+'_'+branch).ok);
        assert.ok(!state.selectRegionalSagaChoice(s.id,key,'invalid').ok);
        assert.ok(state.selectRegionalSagaChoice(s.id,key,branch).ok);
        assert.ok(!state.selectRegionalSagaChoice(s.id,key,branch==='a'?'b':'a').ok);
        state.save();state.data=state._load();r=row(s.id);
        assert.equal(r.choices[key],branch);
      }
      const expected=regionalSagaEpisode(s,i,{first:ending.id[0],second:ending.id[1]});
      assert.equal(r.next.id,expected.id);assert.ok(!JSON.stringify(r).includes(expected.text),'unread leak '+s.id+' '+i);
      if(r.next.requirement.type==='lead'){
        assert.ok(!r.canRead);assert.ok(!state.readRegionalSagaEpisode(s.id,r.next.id).ok);
        hear(r.next.requirement);r=row(s.id);
      }
      assert.ok(r.canRead,JSON.stringify({story:s.id,i,req:r.next.requirement}));
      const before=funds(),read=state.readRegionalSagaEpisode(s.id,expected.id);
      assert.ok(read.ok);assert.equal(read.entry.text,expected.text);readCount++;
      const after=funds(),delta=after.map((v,k)=>v-before[k]);
      if(i===5){
        const reward=ending.reward;assert.deepEqual(read.reward,reward);
        assert.deepEqual(delta,[reward.gold,reward.essence,reward.manastone,...['wood','ore','hide','veilstone'].map(k=>reward.materials[k]||0)]);
      }else{assert.deepEqual(delta,[0,0,0,0,0,0,0]);assert.equal(read.reward,null);}
      assert.ok(!state.readRegionalSagaEpisode(s.id,expected.id).ok);assert.deepEqual(funds(),after);
      assert.ok(state.isRumorEntryHeard(s.recordId,expected.id));
      assert.equal(row(s.id).progress,i+1);
    }
    routes++;
    let r=row(s.id);assert.ok(r.complete);assert.equal(r.outcome.id,ending.id);assert.equal(r.entries.at(-1).text,ending.episode.text);
    assert.ok(!r.canRead);assert.equal(r.next.id,'epilogue');assert.ok(!state.readRegionalSagaEpisode(s.id,'epilogue').ok);
    assert.equal(state.regionalSagaLoreCollection().length,0);
    for(const n of s.chapters){assert.equal(state.regionalSagaResolvedCount(n),1);assert.equal(state.regionalDevelopmentStatus(n).categories.find(x=>x.id==='saga').points,2);}
    solve(s.leads[0]);assert.ok(row(s.id).canRead);
    const before=funds(),ep=state.readRegionalSagaEpisode(s.id,'epilogue');
    assert.ok(ep.ok);assert.equal(ep.memoir.name,s.memoir.name);assert.equal(ep.entry.text,s.epilogue.text);
    assert.deepEqual(funds(),before);assert.ok(!state.readRegionalSagaEpisode(s.id,'epilogue').ok);memoirs++;readCount++;
    state.save();state.data=state._load();r=row(s.id);assert.equal(r.progress,7);assert.ok(r.collected);assert.equal(r.outcome.id,ending.id);
    assert.equal(state.regionalSagaLoreCollection().length,1);assert.equal(state.regionalSagaLoreCollection()[0].ending,ending.id);
    assert.ok(!r.next);assert.ok(!state.selectRegionalSagaChoice(s.id,'second','a').ok);
    const note=state.rumorNotebook(),ids=new Set(note.map(x=>x.id));assert.ok([...legacy].every(id=>ids.has(id)));
    assert.equal(note.find(x=>x.id===s.recordId).rumorState,'resolved');
    assert.ok(!state.unheardRumorLines().some(e=>e.recordId===s.recordId));
    assert.ok(state.regionalSagaLinks(s.leads[0].chapter,s.leads[0].rumorId).some(x=>x.id===s.id&&x.complete));
  }
  // All 36 can coexist in a single save without collisions and legacy progress persists.
  state.data=JSON.parse(initial);for(let n=1;n<=48;n++)fixture(n);
  const oldSave=JSON.stringify({inventory:state.data.inventory,stageProgress:state.data.stageProgress,trailJournal:state.data.trailJournal});
  for(const s of S){
    for(let i=0;i<6;i++){
      if(i===2||i===4)assert.ok(state.selectRegionalSagaChoice(s.id,i===2?'first':'second','b').ok);
      const r=row(s.id);if(r.next.requirement.type==='lead')hear(r.next.requirement);
      assert.ok(state.readRegionalSagaEpisode(s.id,r.next.id).ok);
    }
    solve(s.leads[0]);assert.ok(state.readRegionalSagaEpisode(s.id,'epilogue').ok);
  }
  assert.equal(state.regionalSagaLoreCollection().length,36);
  assert.ok(state.regionalSagaOverview().every(x=>x.status==='collected'&&x.episodes===7));
  for(let n=1;n<=48;n++)assert.equal(state.regionalSagaResolvedCount(n),3);
  assert.equal(JSON.stringify({inventory:state.data.inventory,stageProgress:state.data.stageProgress,trailJournal:state.data.trailJournal}),oldSave);
  state.save();state.data=state._load();assert.equal(state.regionalSagaLoreCollection().length,36);
  // UI: no text reveal before reading; progression and stale click gates.
  state.data=JSON.parse(initial);
  const s=S[0];state.data.stageProgress[normal(1)[0].id]={cleared:true};
  function node(tag='div'){
    const e={tag,children:[],style:{},dataset:{},value:'',textContent:'',listeners:{},appendChild(x){this.children.push(x);return x;},setAttribute(){},addEventListener(k,fn){this.listeners[k]=fn;}};
    Object.defineProperty(e,'innerHTML',{set(){e.children=[];}});return e;
  }
  const orig=document.createElement;document.createElement=node;
  const flatten=n=>[n,...n.children.flatMap(flatten)],board=renderRegionalSagaBoard(node(),1),all=()=>flatten(board);
  board.open=true;board.listeners.toggle();
  assert.ok(!all().some(e=>e.textContent===s.opening.text));
  all().find(e=>e.textContent==='関連する噂を聞く').listeners.click();
  assert.ok(!all().some(e=>e.textContent===s.opening.text));
  all().find(e=>e.textContent==='証言・調査記録を読む').listeners.click();
  assert.ok(all().some(e=>e.textContent===s.opening.text));assert.ok(!row(s.id).canRead);
  assert.ok(all().find(e=>e.textContent==='証言・調査記録を読む').disabled);
  for(const stage of normal(2).slice(0,2))state.data.stageProgress[stage.id]={cleared:true};
  board.listeners.toggle();all().find(e=>e.textContent==='関連する噂を聞く').listeners.click();
  all().find(e=>e.textContent==='証言・調査記録を読む').listeners.click();
  all().find(e=>e.textContent===s.forks[0].choices[0].name+'を選ぶ').listeners.click();
  assert.equal(row(s.id).choices.first,'a');assert.ok(!row(s.id).canRead);
  assert.ok(!all().some(e=>e.textContent===s.forks[0].choices[0].episode.text));
  fixture(2);board.listeners.toggle();
  assert.ok(row(s.id).canRead);all().find(e=>e.textContent==='証言・調査記録を読む').listeners.click();
  assert.ok(all().some(e=>e.textContent===s.forks[0].choices[0].episode.text));
  assert.ok(!all().some(e=>e.textContent===s.forks[0].choices[1].episode.text));
  document.createElement=orig;
  console.log('Regional saga checks passed: 36 stories, 432 unique episode texts, '+routes+' endings, '+readCount+' episode reads, '+memoirs+' memoirs; cross-region gates, independent choices, UI, one-time rewards, coexistence and reload');
  process.exit();
}

if(process.argv.includes('--regional-rumors')){
  const {REGIONAL_RUMORS:R,regionalRumorsForChapter,regionalRumorSmalltalk}=await import('../js/data/regionalRumors.js');
  const {regionalCompanionRegion}=await import('../js/data/regionalCompanions.js');
  const {regionalChallengesForChapter}=await import('../js/data/regionalChallenges.js');
  const {renderRegionalRumorBoard}=await import('../js/screens/regionalRumorBoard.js');
  assert.equal(R.length,384);assert.equal(new Set(R.map(x=>x.recordId)).size,384);
  const chatter=Array.from({length:48},(_,i)=>['guide','merchant','artisan'].flatMap(role=>regionalRumorSmalltalk(i+1,role))).flat();
  assert.equal(chatter.length,432);assert.ok(chatter.every(x=>typeof x==='string'&&x.length>10));
  assert.equal(R.flatMap(x=>[...x.shared,...x.branches.flatMap(b=>b.entries)]).length,3456);
  assert.ok(R.every(d=>d.shared.length===3&&d.branches.length===2&&d.branches.every(b=>b.entries.length===3)&&d.branches[0].goal.key!==d.branches[1].goal.key));
  assert.ok(R.every(d=>!JSON.stringify(d).includes('undefined')));
  const row=(n,id)=>state.regionalRumorStatus(n).find(r=>r.id===id);
  function fixture(n){
    const ch=CHAPTERS.find(x=>x.id==='ch'+n),cid=ch.id;
    for(const stage of ch.stages.filter(x=>/^\d+-\d+$/.test(x.id)))state.recordStageResult(stage.id,true);
    state.data.trailJournal={...state.data.trailJournal,[cid]:{clues:3,marks:7,seen:63,last:0,lootMask:63,forgeMask:7,rewardMask:15}};
    state.data.companionCodex||={};
    for(const f of [...regionalCompanionRegion(n).wild,...regionalCompanionRegion(n).hybrids])state.data.companionCodex[f.id]={seen:true};
    state.data.regionalChallengeRecords||={};
    for(const d of regionalChallengesForChapter(n))state.data.regionalChallengeRecords[d.id]={clears:1};
    state.data.regionalCommissions={...state.data.regionalCommissions,[cid]:{claims:{survey:true}}};
    const meta=state.data.settlementBuildings.__settlement3||={};
    meta.regionalExpeditions={regions:{[cid]:{completed:{gather:1},secured:true}}};
    (meta.production||={}).regionalIndustry={regions:{[cid]:{levels:{refinery:1},delivered:{supply:1}}}};
    meta.regionalDevelopment={regions:{[cid]:{projects:{camp:true}}}};
  }
  let routes=0;
  for(let n=1;n<=48;n++)for(const branch of ['a','b']){
    state.data=JSON.parse(initial);
    assert.equal(state.regionalRumorStatus(n).filter(x=>x.unlocked).length,0);
    assert.ok(!state.selectRegionalRumorBranch(n,'ecology',branch).ok);
    fixture(n);
    const old=state.rumorNotebook().filter(r=>!r.regionalRumor).map(r=>r.id);
    const standardQueue=state.unheardRumorLines();
    assert.ok(standardQueue.every(l=>!l.recordId.startsWith('rumor:regional_')));
    assert.equal(state.unheardRumorLines({regionalChapter:n}).length,24);
    for(const d of regionalRumorsForChapter(n)){
      let r=row(n,d.id);assert.ok(r.unlocked);assert.equal(r.entries.length,3);
      assert.ok(r.entries.every(e=>!e.heard));assert.ok(!state.selectRegionalRumorBranch(n,d.id,branch).ok);
      assert.ok(!d.shared.some(e=>e.text===state.data.world2.discoveries[d.recordId].hint));
      assert.ok(!state.hearRegionalRumorEntry(n,d.id,branch+'_finding').ok);
      for(const e of d.shared)assert.ok(state.hearRegionalRumorEntry(n,d.id,e.id).ok);
      r=row(n,d.id);assert.ok(r.canChoose);assert.ok(state.selectRegionalRumorBranch(n,d.id,branch).ok);
      assert.ok(!state.selectRegionalRumorBranch(n,d.id,branch==='a'?'b':'a').ok);
      r=row(n,d.id);assert.equal(r.chosen,branch);assert.ok(r.branches.find(b=>b.id===branch).met,JSON.stringify({n,id:d.id,branch,goals:r.branches}));
      assert.ok(!r.entries.some(e=>e.id.startsWith(branch==='a'?'b_':'a_')));
      assert.ok(!state.reportRegionalRumor(n,d.id).ok);
      state.save();state.data=state._load();
      assert.equal(row(n,d.id).chosen,branch);
      assert.ok(state.hearRegionalRumorEntry(n,d.id,branch+'_lead').ok);
      assert.ok(state.hearRegionalRumorEntry(n,d.id,branch+'_finding').ok);
      assert.ok(row(n,d.id).canReport);
      const b=r.branches.find(x=>x.id===branch),before=[state.data.gold,state.data.weaponEssence,...Object.keys(b.reward.materials).map(k=>state.data.settlementMaterials?.[k]||0)];
      const result=state.reportRegionalRumor(n,d.id);assert.ok(result.ok);
      const after=[state.data.gold,state.data.weaponEssence,...Object.keys(b.reward.materials).map(k=>state.data.settlementMaterials[k])];
      assert.deepEqual(after.map((v,i)=>v-before[i]),[b.reward.gold,b.reward.essence,...Object.values(b.reward.materials)]);
      assert.ok(!state.reportRegionalRumor(n,d.id).ok);
      r=row(n,d.id);assert.equal(r.state,'resolved');assert.equal(r.entries.length,6);assert.ok(r.entries.every(e=>e.heard));
      assert.equal(result.ending,d.branches.find(x=>x.id===branch).entries[2].text);routes++;
    }
    assert.equal(state.regionalRumorResolvedCount(n),8);
    const notebookIds=new Set(state.rumorNotebook().map(r=>r.id));assert.ok(old.every(id=>notebookIds.has(id)));
    assert.equal(state.regionalDevelopmentStatus(n).categories.find(x=>x.id==='rumor').points,16);
    state.save();state.data=state._load();assert.equal(state.regionalRumorResolvedCount(n),8);
  }
  // Fresh progressive unlock, branch objective incomplete, and real UI controls.
  state.data=JSON.parse(initial);
  const ch=CHAPTERS.find(x=>x.id==='ch1');
  state.recordStageResult(ch.stages[0].id,true);
  assert.equal(state.regionalRumorStatus(1).filter(x=>x.unlocked).length,2);
  assert.equal(row(1,'ecology').entries.length,2);
  state.recordStageResult(ch.stages[1].id,true);
  assert.equal(row(1,'ecology').entries.length,3);
  function node(tag='div'){
    const e={tag,children:[],style:{},dataset:{},value:'',textContent:'',listeners:{},
      appendChild(x){this.children.push(x);return x;},setAttribute(){},addEventListener(k,fn){this.listeners[k]=fn;}};
    Object.defineProperty(e,'innerHTML',{set(){e.children=[];}});return e;
  }
  const orig=document.createElement;document.createElement=node;
  const flatten=n=>[n,...n.children.flatMap(flatten)],board=renderRegionalRumorBoard(node(),1),all=()=>flatten(board);
  board.open=true;board.listeners.toggle();
  const first=R[0];assert.ok(!all().some(e=>e.textContent===first.shared[0].text));
  for(let i=0;i<3;i++)all().find(e=>e.textContent==='話を聞く').listeners.click();
  assert.ok(all().some(e=>e.textContent===first.shared[0].text));
  all().find(e=>e.textContent===first.branches[0].name+'を選ぶ').listeners.click();
  assert.equal(row(1,'ecology').chosen,'a');
  assert.ok(!row(1,'ecology').entries.some(e=>e.id==='a_finding'));
  assert.ok(!state.reportRegionalRumor(1,'ecology').ok);
  state.data.companionCodex||={};state.data.companionCodex[regionalCompanionRegion(1).wild[0].id]={seen:true};
  board.listeners.toggle();
  assert.ok(row(1,'ecology').entries.some(e=>e.id==='a_finding'));assert.ok(!row(1,'ecology').canReport);
  document.createElement=orig;
  console.log('Regional rumor checks passed: 384 threads, 3456 dialogue slots, '+routes+' branch resolutions; hearing, gates, UI, rewards, reputation and reload');
  process.exit();
}

if(process.argv.includes('--trails')){
  const {trailView, trailOutcome, finalStageOf}=await import('../js/data/stages.js');
  const {ENEMY_TYPES}=await import('../js/data/enemies.js');
  const chapters=CHAPTERS.filter(ch=>/^ch\d+$/.test(ch.id));
  const names=new Set();
  const areas=new Set();
  const sanctumNames=new Set(), sanctumAreas=new Set(), kinds=new Set();
  let n=92;
  Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
  function finish(e){
    e.player.hp=e.player.maxHp=e.player.atk=e.player.mag=1e10;
    for(let i=0;i<400&&!e.over;i++){
      if(!e.aliveEnemies.length)e.beginNextEncounter();
      e.advanceTurn(chooseCommand(e,null,'custom'));
    }
    assert.ok(e.finalResult?.cleared,e.stage.id);
    assert.ok(e.finalResult.trailMessage,e.stage.id);
  }
  for(const chapter of chapters){
    state.data=JSON.parse(initial);
    const stage=chapter.stages[0];
    const view=()=>trailView(chapter,stage,state.data);
    const run=id=>new BattleEngine(stage.id,null,{hunt:true,trailChoice:id});
    const size=run('').totalToDefeat;
    assert.equal(run('ridge').totalToDefeat,size);
    assert.equal(view().open,false);
    for(let i=0;i<3;i++){
      const old=view().last;
      finish(new BattleEngine(stage.id));
      assert.notEqual(old,view().last);
    }
    assert.equal(view().open,true);
    areas.add(view().name);
    assert.ok(view().entries.filter(Boolean).length >= 2);
    const journal=JSON.stringify(view().entries);
    for(const s of chapter.stages.filter(s=>trailView(chapter,s,state.data))){
      assert.ok(s.waves.some(w=>ENEMY_TYPES[w.type]&&!ENEMY_TYPES[w.type].boss),s.id);
    }
    assert.equal(run('invalid').totalToDefeat,size);
    for(const args of [[false,false],[false,true]]){
      const failed=run('brook');
      failed._finishBattle(...args);
      assert.equal(view().marks,0);
      assert.ok(!failed.finalResult.trailMessage);
    }
    assert.equal(JSON.stringify(view().entries),journal);
    for(const [id,marks,stones] of [['brook',1,1],['ridge',3,5],['ridge',3,2]]){
      const e=run(id);
      assert.equal(e.totalToDefeat,size+1);
      e.beginNextEncounter();
      const foe=e.aliveEnemies[0];
      assert.ok(foe.name.includes(e.trailPath.foe),foe.name);
      assert.equal(foe.rank,'rare');
      names.add(e.trailPath.foe);
      const before=state.data.manastone;
      finish(e);
      assert.ok(state.data.manastone>=before+stones);
      const paid=state.data.manastone;
      e._finishBattle(true,false);
      assert.equal(state.data.manastone,paid);
      assert.ok(e.finalResult.trailMessage.includes('魔石 +'+stones));
      assert.equal(view().marks,marks);
      state.data=state._load();
      assert.equal(view().marks,marks);
    }
    assert.equal(run('').totalToDefeat,size);
    const final=finalStageOf(chapter);
    const bossView=()=>trailView(chapter,final,state.data);
    const bossRun=(id,hunt=true)=>new BattleEngine(final.id,null,{hunt,trailChoice:id});
    const bossSize=bossRun('').totalToDefeat;
    // Both v6.1 marks alone do not unlock the final encounter.
    assert.equal(bossView().sanctumUnlocked,false);
    assert.equal(bossRun('sanctum').totalToDefeat,bossSize);
    state.recordStageResult(final.id,true);
    assert.equal(bossView().sanctumUnlocked,true);
    // Old saves containing exactly the v6.1 two-route mask are accepted.
    assert.equal(bossView().marks,3);
    assert.ok(!view().paths.some(p=>p.id==='sanctum'));
    assert.equal(run('sanctum').totalToDefeat,size);
    assert.equal(bossRun('sanctum',false).totalToDefeat,bossSize);
    const site=bossView().paths.find(p=>p.id==='sanctum');
    assert.ok(site); sanctumNames.add(site.foe); sanctumAreas.add(site.label); kinds.add(site.style);
    for(const args of [[false,false],[false,true]]){
      const failed=bossRun('sanctum');
      failed.beginNextEncounter();
      failed._finishBattle(...args);
      assert.equal(bossView().marks,3);
      assert.ok(!failed.finalResult.trailMessage);
    }
    for(const first of [true,false]){
      const e=bossRun('sanctum');
      assert.equal(e.totalToDefeat,bossSize+1);
      e.beginNextEncounter();
      assert.ok(e.aliveEnemies[0].name.includes(site.foe));
      assert.equal(e.aliveEnemies[0].rank,'rare');
      const before=state.data.manastone;
      const beforeMaterials=state.data.settlementMaterials[site.material];
      const beforeSeen=bossView().seen;
      finish(e);
      assert.ok(state.data.manastone>=before+(first?9:3));
      assert.equal(bossView().marks,7);
      assert.equal(Boolean(e.finalResult.trailMessage.includes('秘境の回収物：')),first);
      if(first)assert.ok(state.data.settlementMaterials[site.material]>=beforeMaterials+site.materialCount);
      if(beforeSeen!==63)assert.notEqual(bossView().seen,beforeSeen);
      assert.ok(e.finalResult.trailMessage.includes(first?'秘境初制覇 +6':'魔石 +3'));
      state.data=state._load();
      assert.equal(bossView().marks,7);
    }
    assert.equal(bossView().seen,63);
    assert.equal(run('').totalToDefeat,size);
    delete state.data.trailJournal;
    for(const s of chapter.stages.slice(0,3))state.recordStageResult(s.id,true);
    assert.equal(view().open,true);
    const variants=new Set(Array.from({length:6},(_,i)=>trailOutcome(view(),null,()=>i/6).record.last));
    assert.equal(variants.size,6);
  }
  assert.equal(names.size,12);
  assert.equal(areas.size,6);
  assert.equal(sanctumNames.size,48);
  assert.equal(sanctumAreas.size,48);
  assert.equal(kinds.size,3);
  // Completing the last missing observation grants the journal bonus once.
  const old={clues:3,marks:3,last:0,seen:31,name:'test'};
  const path={id:'ridge',bit:2,foe:'test',stones:2};
  const completion=trailOutcome(old,path,()=>0);
  assert.equal(completion.record.seen,63);
  assert.equal(completion.stones,5);
  assert.equal(trailOutcome({...old,...completion.record},path,()=>0).stones,2);
  // Exercise the real confirmation renderer and its change handler against the
  // isolated DOM harness. This is a functional UI test, not a viewport test.
  const {renderStageConfirm,renderStageSelect}=await import('../js/screens/stageSelect.js');
  const built=[];
  document.createElement=tag=>{
    const el={...fakeEl(),tag,children:[],options:[],value:'',listeners:{},
      append(...nodes){this.children.push(...nodes)},appendChild(node){this.children.push(node)},
      add(option){this.options.push(option)},addEventListener(type,fn){this.listeners[type]=fn},
    };
    built.push(el);
    return el;
  };
  globalThis.Option=class {constructor(text,value){this.text=text;this.value=value}};
  state.data=JSON.parse(initial);
  const first=chapters[0], boss=finalStageOf(first);
  for(const stage of first.stages.filter(s=>!s.branch))state.recordStageResult(stage.id,true);
  const pick={...boss,hunt:true};
  state.data.trailJournal={ch1:{clues:3,marks:1,seen:31,last:4}};
  renderStageConfirm(pick);
  assert.deepEqual(built.findLast(el=>el.tag==='select').options.map(o=>o.value),['','brook','ridge']);
  state.data.trailJournal.ch1.marks=3;
  built.length=0;
  renderStageConfirm(pick);
  const select=built.findLast(el=>el.tag==='select');
  assert.deepEqual(select.options.map(o=>o.value),['','brook','ridge','sanctum']);
  select.value='sanctum';select.listeners.change();
  assert.equal(pick.trailChoice,'sanctum');
  assert.ok(built.some(el=>el.textContent.includes('暁角の番獣')&&el.textContent.includes('初制覇')));
  assert.ok(built.some(el=>el.textContent.includes('今回の追加報酬')&&el.textContent.includes('初入手確定')&&el.textContent.includes('8%')));
  assert.ok(built.some(el=>el.textContent.includes('地域装備記録 0/6')));
  assert.ok(new BattleEngine(pick.id,null,{hunt:true,trailChoice:pick.trailChoice}).trailPath);
  built.length=0;
  renderStageSelect(0,()=>{});
  assert.ok(built.some(el=>el.id==='chapterTrailSummary'));
  assert.ok(built.some(el=>el.textContent.includes('朝露の石輪')));
  console.log('Trail checks passed:',chapters.length,'chapters, 6 areas, 12 rare variants, 48 sanctums, 3 profiles, UI selection');
  process.exit();
}
if(process.argv.includes('--regional-loot')){
  const {trailView,finalStageOf}=await import('../js/data/stages.js');
  const {allItems,getItem,baseItemId}=await import('../js/data/equipment.js');
  const {regionalLootSources,regionalFieldTarget,regionalClearCandidates,rollRegionalClearLoot,regionalLootCount}=await import('../js/data/regionalLoot.js');
  const chapters=CHAPTERS.filter(ch=>/^ch\d+$/.test(ch.id));
  const regional=allItems().filter(item=>item.regionalLoot);
  assert.equal(regional.length,288);
  assert.equal(new Set(regional.map(item=>item.name)).size,288);
  assert.equal(regional.filter(item=>item.unique).length,48);
  let seed=630;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const finish=(e,rng=()=>0)=>{
    const grant=e._grantRegionalClearLoot.bind(e);
    e._grantRegionalClearLoot=trail=>grant(trail,rng);
    e.player.hp=e.player.maxHp=e.player.atk=e.player.mag=1e10;
    for(let i=0;i<400&&!e.over;i++){
      if(!e.aliveEnemies.length)e.beginNextEncounter();
      e.advanceTurn(chooseCommand(e,null,'custom'));
    }
    assert.ok(e.finalResult?.cleared,e.stage.id);
    const drops=e.finalResult.items.filter(id=>getItem(id)?.regionalLoot);
    for(const id of drops){
      assert.ok(state.data.inventory[id]>0,id);
      const inst=state.equipmentInstance(id);
      assert.ok(inst,id);
      assert.ok(inst.itemPower>0,id);
      assert.ok(inst.affixes.length<=3,id);
      assert.equal(inst.itemId,baseItemId(id),id);
    }
    return drops;
  };
  const seen=new Set();
  for(const chapter of chapters){
    state.data=JSON.parse(initial);
    const rows=regionalLootSources(chapter.num), items=rows.map(r=>getItem(r.id));
    assert.equal(new Set(items.filter(i=>i.slot!=='weapon').map(i=>i.slot)).size,4);
    assert.notEqual(items[0].weaponType,items[5].weaponType);
    for(const item of items) assert.ok(Object.values(item.stats).every(v=>Number.isFinite(v)&&v>=0),item.id);
    const early=chapter.stages[0],late=finalStageOf(chapter);
    assert.equal(regionalFieldTarget(chapter,early).id,rows[0].id);
    assert.equal(regionalFieldTarget(chapter,late).id,rows[1].id);
    for(const s of chapter.stages.filter(s=>s.branch||s.bounty)) assert.equal(regionalFieldTarget(chapter,s),null);
    const view=(stage=late)=>trailView(chapter,stage,state.data);
    // First story win uses exactly the original pipeline; no extra rolls.
    assert.deepEqual(finish(new BattleEngine(early.id)),[]);
    for(const stage of chapter.stages.filter(s=>/^\d+-\d+$/.test(s.id)))state.recordStageResult(stage.id,true);
    // Legacy v6.2 save: sanctum already cleared but no new collection bits.
    state.data.trailJournal={[chapter.id]:{clues:3,marks:7,seen:63,last:0}};
    state.save();state.data=state._load();
    assert.equal(view().lootMask,0);
    const run=(stage,id)=>new BattleEngine(stage.id,null,{hunt:true,trailChoice:id});
    assert.deepEqual(regionalClearCandidates(chapter,early,view(early),{pathId:'sanctum'}).map(r=>r.key),['field_weapon']);
    const secret=regionalClearCandidates(chapter,late,view(),{pathId:'sanctum'});
    assert.equal(secret.find(r=>r.key==='sanctum_gear').chance,1);
    assert.deepEqual(rollRegionalClearLoot(secret,()=>.999).map(r=>r.key),['sanctum_gear']);
    const natural=regionalClearCandidates(chapter,early,view(early),{rare:true,elite:true});
    assert.equal(natural[1].chance,.12);
    assert.equal(regionalClearCandidates(chapter,early,view(early),{elite:true})[1].chance,.06);
    assert.equal(rollRegionalClearLoot(natural,()=>.999).length,0);
    assert.equal(rollRegionalClearLoot(natural,()=>0).length,2);
    for(const args of [[false,true],[false,false]]){
      const e=run(late,'sanctum');
      e.beginNextEncounter();
      e._finishBattle(...args);
      assert.equal(view().lootMask,0);
      assert.equal(e.finalResult.items.filter(id=>getItem(id)?.regionalLoot).length,0);
    }
    const check=(stage,path,required)=>{
      const e=run(stage,path),drops=finish(e);
      for(const r of required) assert.ok(drops.some(id=>baseItemId(id)===r.id),r.id);
      for(const id of drops)seen.add(baseItemId(id));
      return drops;
    };
    const brook=check(early,'brook',[rows[0],rows[2]]);
    const ridge=check(early,'ridge',[rows[0],rows[3]]);
    assert.notEqual(brook.find(id=>baseItemId(id)===rows[0].id),ridge.find(id=>baseItemId(id)===rows[0].id));
    const sanctum=check(late,'sanctum',[rows[1],rows[4],rows[5]]);
    assert.equal(view().lootMask,63);
    assert.equal(regionalLootCount(view().lootMask),6);
    assert.equal(regionalClearCandidates(chapter,late,view(),{pathId:'sanctum'}).find(r=>r.key==='sanctum_gear').chance,.28);
    const before=Object.fromEntries([...brook,...ridge,...sanctum].map(id=>[id,JSON.stringify(state.equipmentInstance(id))]));
    state.data=state._load();
    assert.equal(view().lootMask,63);
    for(const [id,inst] of Object.entries(before))assert.equal(JSON.stringify(state.equipmentInstance(id)),inst,id);
    // Verify the fixed signature reaches the existing combat effect authority.
    const secretId=sanctum.find(id=>baseItemId(id)===rows[5].id),effect=items[5].effects[0];
    state.data.equipped.weapon=secretId; // equip permission depends on job; inspect engine effects independent of job.
    assert.ok(state.getEquippedEffects().some(e=>e.name===effect.name&&e.kind===effect.kind),secretId);
    const again=run(late,'sanctum');
    assert.deepEqual(finish(again,()=>.999).filter(id=>baseItemId(id)===rows[4].id||baseItemId(id)===rows[5].id),[]);
    assert.equal(view().lootMask,63);
    if(chapter.num===1){
      // Simulate an actual naturally classified rare kill on a normal replay.
      const e=run(early,'');e.beginNextEncounter();
      const foe=e.aliveEnemies[0];foe.rank='rare';foe.rareIdentity=true;
      const drops=finish(e);
      assert.equal(e._regionalRare,true);
      assert.ok(drops.some(id=>[rows[2].id,rows[3].id].includes(baseItemId(id))));
    }
  }
  assert.equal(seen.size,288);
  console.log('Regional loot checks passed: 48 chapters, 288 real drops, 48 signatures, one-time discoveries, reload and defeat guards');
  process.exit();
}
if(process.argv.includes('--regional-forge')){
  const {allItems,getItem}=await import('../js/data/equipment.js');
  const {REGIONAL_FORGE_REGIONS,REGIONAL_SET_EQUIPMENT}=await import('../js/data/regionalForge.js');
  const {EQUIPMENT3_SETS,SET_EQUIPMENT,setDropsForDepth}=await import('../js/data/equipment3Sets.js');
  const {trailView,trailOutcome,finalStageOf}=await import('../js/data/stages.js');
  const {WEAPON_CODEX_LAYER}=await import('../js/data/balance.js');
  const {renderRegionalForgeTab}=await import('../js/screens/regionalForge.js');
  const {renderStageConfirm}=await import('../js/screens/stageSelect.js');
  assert.equal(REGIONAL_FORGE_REGIONS.length,48);
  assert.equal(REGIONAL_SET_EQUIPMENT.length,144);
  assert.equal(new Set(REGIONAL_SET_EQUIPMENT.map(i=>i.name)).size,144);
  assert.equal(Object.keys(EQUIPMENT3_SETS).length,54);
  assert.equal(SET_EQUIPMENT.length,162);
  assert.equal(allItems().filter(i=>i.regionalLoot).length,288);
  assert.ok(setDropsForDepth(10000,true).every(row=>!getItem(row.itemId).regionalForge));
  assert.equal(setDropsForDepth(10000,true).length,18);
  const chapters=CHAPTERS.filter(ch=>/^ch\d+$/.test(ch.id));
  const resources=()=>({gold:state.data.gold,essence:state.data.weaponEssence,manastone:state.data.manastone,
    materials:{...state.data.settlementMaterials}});
  const delta=(before,bundle,sign)=>{
    const after=resources();
    for(const key of ['gold','essence','manastone'])assert.equal(after[key],before[key]+sign*(bundle[key]||0),key);
    for(const key of ['wood','ore','hide','veilstone'])assert.equal(after.materials[key],before.materials[key]+sign*(bundle.materials?.[key]||0),key);
  };
  let forged=0,claimed=0;
  for(const region of REGIONAL_FORGE_REGIONS){
    const n=region.chapter,cid='ch'+n,chapter=chapters.find(ch=>ch.num===n),stage=finalStageOf(chapter);
    state.data=JSON.parse(initial);
    // Discoveries come from the v6.3 save, not possession of gear.
    state.data.trailJournal={[cid]:{clues:3,marks:7,seen:63,last:0,lootMask:0}};
    state.data.gold=100000;state.data.weaponEssence=1000;state.data.manastone=1000;
    state.data.settlementMaterials={wood:1000,ore:1000,hide:1000,veilstone:1000};
    const record=()=>state.data.trailJournal[cid];
    const status=()=>state.regionalForgeStatus(n);
    assert.equal(status().recipes.filter(r=>r.unlocked).length,0);
    assert.equal(state.forgeRegionalEquipment(n,region.recipes[0].id).ok,false);
    assert.equal(state.claimRegionalReward(n,'loot2').ok,false);
    assert.equal(state.forgeRegionalEquipment(n,'set_blood_head').ok,false);
    assert.equal(state.claimRegionalReward(n,'set3').ok,false);
    const slots=new Set();
    const originalInventory=JSON.stringify(state.data.inventory);
    const originalSeq=state.data.nextInstanceSeq;
    for(let i=0;i<3;i++){
      const recipe=region.recipes[i],reward=region.rewards[i],item=getItem(recipe.id);
      assert.equal(item.fixedSet,true);
      assert.equal(item.setId,region.setId);
      assert.equal(item.regionalForge.chapter,n);
      assert.ok(Object.values(item.stats).every(x=>Number.isFinite(x)&&x>0));
      assert.ok(recipe.cost.gold>(WEAPON_CODEX_LAYER.SELL_GOLD[item.rarity]||0));
      assert.ok(recipe.cost.essence>(WEAPON_CODEX_LAYER.DISMANTLE_ESSENCE[item.rarity]||0));
      slots.add(item.slot);
      record().lootMask=(1<<(2*i+2))-1;
      assert.equal(status().recipes.filter(r=>r.unlocked).length,i+1);
      assert.equal(status().rewards.filter(r=>r.canClaim).length,1);
      const beforeReward=resources();
      assert.equal(state.claimRegionalReward(n,reward.id).ok,true);
      delta(beforeReward,reward.grant,1);claimed++;
      const afterReward=resources();
      assert.equal(state.claimRegionalReward(n,reward.id).ok,false);
      assert.deepEqual(resources(),afterReward);
      // Every currency and material must be present, with no partial spend.
      const originalGold=state.data.gold;state.data.gold=recipe.cost.gold-1;
      const short=resources(),mask=record().forgeMask;
      assert.equal(state.forgeRegionalEquipment(n,recipe.id).ok,false);
      assert.deepEqual(resources(),short);assert.equal(record().forgeMask,mask);
      state.data.gold=originalGold;
      const beforeForge=resources();
      assert.equal(state.forgeRegionalEquipment(n,recipe.id).ok,true);
      delta(beforeForge,recipe.cost,-1);forged++;
      assert.equal(state.data.inventory[recipe.id],1);
      assert.equal(state.data.gearInstances?.[recipe.id],undefined);
      assert.equal(state.data.nextInstanceSeq,originalSeq);
      const afterForge=resources();
      assert.equal(state.forgeRegionalEquipment(n,recipe.id).ok,false);
      assert.deepEqual(resources(),afterForge);
      const slot=item.slot==='accessory'?'accessory1':item.slot;
      assert.equal(state.equipItem(slot,recipe.id),true);
      assert.equal(state.forgeRegionalEquipment(n,recipe.id).ok,false);
      assert.equal(status().equipped,i+1);
      assert.deepEqual(state.activeEquipmentSetBonuses().filter(b=>b.setId===region.setId).map(b=>b.threshold),i===0?[]:i===1?[2]:[2,3]);
      if(i===1){
        const original=state.activeEquipmentSetBonuses;
        const withSet=state.getStats();
        state.activeEquipmentSetBonuses=()=>original.call(state).filter(b=>b.setId!==region.setId);
        const without=state.getStats();
        state.activeEquipmentSetBonuses=original;
        const bonus=region.set.bonuses[2];
        assert.ok(Object.keys(bonus.statMult||{}).some(k=>withSet[k]>without[k])||Object.keys(bonus.statAdd||{}).some(k=>withSet[k]>=without[k]));
      }
    }
    assert.equal(slots.size,3);
    assert.equal(JSON.stringify(state.data.inventory),originalInventory);
    assert.equal(status().crafted,3);
    const effect=region.set.bonuses[3].effects[0];
    assert.ok(state.getEquippedEffects().some(e=>e.__equipment3Set===region.setId&&e.kind===effect.kind&&e.__setThreshold===3));
    const engine=new BattleEngine(stage.id);
    assert.ok(engine.effects.some(e=>e.__equipment3Set===region.setId&&e.kind===effect.kind));
    const before=resources();assert.equal(state.claimRegionalReward(n,'set3').ok,true);claimed++;
    delta(before,region.rewards[3].grant,1);
    state.data=state._load();
    assert.equal(status().crafted,3);assert.equal(status().equipped,3);
    assert.ok(status().rewards.every(r=>r.claimed));
    // The regular trail result must preserve both v6.4 fields.
    const next=trailOutcome(trailView(chapter,stage,state.data),null,()=>0).record;
    assert.equal(next.lootMask,63);assert.equal(next.forgeMask,7);assert.equal(next.rewardMask,15);
    // Selling a set piece does not erase collection history; reforge costs again.
    const row=region.recipes[0],slot=row.item.slot==='accessory'?'accessory1':row.item.slot;
    assert.equal(state.equipItem(slot,null),true);
    if(state.isItemLocked(row.id))state.toggleItemLocked(row.id);
    assert.ok(state.sellItem(row.id,1));
    assert.equal(status().crafted,3);assert.equal(status().recipes[0].owned,false);
    const paid=resources();assert.ok(state.forgeRegionalEquipment(n,row.id).ok);delta(paid,row.cost,-1);
    assert.equal(state.claimRegionalReward(n,'set3').ok,false);
  }
  assert.equal(forged,144);assert.equal(claimed,192);
  // Real regional forge renderer, including selection and click callbacks.
  const built=[];
  document.createElement=tag=>{
    const el={...fakeEl(),tag,children:[],value:'',listeners:{},
      append(...nodes){this.children.push(...nodes)},appendChild(node){this.children.push(node)},
      addEventListener(type,fn){this.listeners[type]=fn}
    };built.push(el);return el;
  };
  state.data=JSON.parse(initial);
  const host=fakeEl();
  renderRegionalForgeTab(host,()=>{});
  assert.ok(built.some(el=>el.textContent.includes('本編を1つクリア')));
  state.data.trailJournal={ch1:{clues:3,marks:7,seen:63,last:0,lootMask:63}};
  state.data.gold=10000;state.data.weaponEssence=100;state.data.manastone=100;
  state.data.settlementMaterials={wood:100,ore:100,hide:100,veilstone:100};
  const draw=()=>{built.length=0;renderRegionalForgeTab(host,draw);};draw();
  assert.equal(built.filter(el=>el.tag==='option').length,1);
  assert.equal(built.filter(el=>el.tag==='button'&&el.textContent==='製作する').length,3);
  built.find(el=>el.tag==='button'&&el.textContent==='製作する').listeners.click();
  assert.equal(state.regionalForgeStatus(1).crafted,1);
  built.find(el=>el.tag==='button'&&el.textContent==='報酬を受け取る').listeners.click();
  assert.equal(state.regionalForgeStatus(1).rewards[0].claimed,true);
  assert.ok(built.some(el=>el.textContent.includes('所持済み')));
  console.log('Regional forge checks passed: 48 sets, 144 recipes, 192 one-time rewards, safe costs, combat effects, reload and UI');
  process.exit();
}
if(process.argv.includes('--regional-companions')){
  const {REGIONAL_COMPANION_REGIONS,REGIONAL_VARIANT}=await import('../js/data/regionalCompanions.js');
  const {COMPANION_SPECIES,COMPANION_RARITY,companionTraitEffect}=await import('../js/data/companions.js');
  const {BREEDING_RECIPES,breedingSpecies,breedingCostFor}=await import('../js/data/companionBreeding.js');
  const {rollRegionalRecruitCandidate,resolveBattleRecruitments}=await import('../js/patches/companionRecruitment.js');
  const {knownCodexEnemyIds}=await import('../js/patches/codexFoundation.js');
  const {finalStageOf}=await import('../js/data/stages.js');
  const {getCompanionSkill}=await import('../js/data/companionSkills.js');
  assert.equal(REGIONAL_COMPANION_REGIONS.length,48);
  assert.equal(BREEDING_RECIPES.length,120);
  assert.equal(Object.values(COMPANION_SPECIES).filter(s=>s.regionalTrail||s.regionalHybrid).length,240);
  assert.equal(new Set(REGIONAL_COMPANION_REGIONS.flatMap(r=>[...r.wild,...r.hybrids].map(s=>s.name))).size,240);
  assert.deepEqual(breedingCostFor('goblin','bat'),{gold:12000,manastone:18});
  assert.equal(companionTraitEffect(REGIONAL_VARIANT.trait).kind,'physicalMitigation');
  const codexIds=new Set(knownCodexEnemyIds()),captured=new Set(),bred=new Set();
  let seed=65,lastCandidate;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const fresh=()=>{
    state.data=JSON.parse(initial);
    state.data.gold=1000000;state.data.manastone=5000;
    state.data.settlementBuildings.ranch=20;
    state.data.ranchFacilities.incubator=1;
    state.data.ranchFacilities.training=1;
  };
  function finish(e){
    e.player.hp=e.player.maxHp=e.player.atk=e.player.mag=1e10;
    for(let i=0;i<400&&!e.over;i++){
      if(!e.aliveEnemies.length)e.beginNextEncounter();
      e.advanceTurn(chooseCommand(e,null,'custom'));
    }
    assert.ok(e.finalResult?.cleared,e.stage.id);
    return e.finalResult;
  }
  for(const region of REGIONAL_COMPANION_REGIONS){
    fresh();
    const n=region.chapter,cid='ch'+n,chapter=CHAPTERS.find(ch=>ch.id===cid);
    const early=chapter.stages[0],late=finalStageOf(chapter);
    state.recordStageResult(early.id,true);state.recordStageResult(late.id,true);
    state.data.trailJournal={[cid]:{clues:3,marks:7,seen:63,last:0,lootMask:63,forgeMask:7,rewardMask:15}};
    assert.equal(state.ranchCapacity(),500);
    const ids=new Map();
    for(const [i,species] of region.wild.entries()){
      assert.ok(!codexIds.has(species.enemyType));
      assert.ok(species.skills.every(s=>getCompanionSkill(s.id)),species.id);
      assert.ok(species.traits.every(companionTraitEffect),species.id);
      const route=species.regionalTrail.pathId,silver=i===2;
      const e=new BattleEngine((silver?late:early).id,null,{hunt:true,trailChoice:route});
      const spawn=e._spawnTrailEnemy;
      e._spawnTrailEnemy=function(type){return spawn.call(this,type,()=>silver?0:.999);};
      e._rollRegionalRecruitCandidate=function(){return rollRegionalRecruitCandidate(this,()=>0);};
      e.beginNextEncounter();
      const foe=e.aliveEnemies[0];
      assert.equal(foe.regionalTrailSpeciesId,species.id);
      assert.equal(foe.regionalVariant||null,silver?REGIONAL_VARIANT.id:null);
      assert.ok(foe.name.includes(e.trailPath.foe));
      assert.notEqual(foe.type,species.enemyType);
      assert.ok(state.data.monsterCodex[species.enemyType].seen);
      assert.equal(!!state.data.monsterCodex[species.enemyType].regionalVariantSeen,silver);
      const result=finish(e);
      assert.equal(result.regionalRecruitAttempt.speciesId,species.id);
      assert.equal(result.regionalRecruitCandidate.speciesId,species.id);
      assert.equal(rollRegionalRecruitCandidate(e,()=>.999).candidate,null);
      assert.ok(result.regionalRecruitAttempt.chance>=species.recruit.baseChance+(silver?REGIONAL_VARIANT.captureBonus:0)-1e-9);
      const rec=state.data.monsterCodex[species.enemyType];
      assert.equal(rec.kills,1);
      assert.ok(state.data.monsterCodex[foe.type].kills>=1);
      resolveBattleRecruitments(result,false);
      assert.ok(result.regionalRecruitResult.accepted);
      const id=result.regionalRecruitResult.instanceId,c=state.getCompanion(id);
      assert.equal(c.instance.provenance.regionalChapter,n);
      assert.equal(c.instance.provenance.regionalPath,route);
      assert.equal(c.instance.provenance.regionalVariant,silver?REGIONAL_VARIANT.id:null);
      assert.ok(COMPANION_RARITY.indexOf(c.instance.rarity)>=COMPANION_RARITY.indexOf(silver?'legendary':species.regionalTrail.minRarity));
      if(silver)assert.ok(c.instance.inheritedTraits.includes(REGIONAL_VARIANT.trait));
      assert.ok(rec.recruited);
      assert.equal(!!rec.regionalVariantRecruited,silver);
      assert.ok(state.speciesMasteryEntry(species.id).kills>=1,species.id);
      assert.ok(state.speciesMasteryEntry(species.id).recruits>=1,species.id);
      assert.ok(state.ranchResearch(species.id).recruited>=1);
      const count=state.companionList().length;
      resolveBattleRecruitments(result,false);
      assert.equal(state.companionList().length,count);
      ids.set(species.id,id);captured.add(species.id);lastCandidate=result.regionalRecruitCandidate;
    }
    for(const [i,recipe] of region.recipes.entries()){
      const a=ids.get(recipe.parents[0]),b=ids.get(recipe.parents[1]),child=recipe.child.id;
      assert.equal(breedingSpecies(...recipe.parents),child);
      assert.equal(breedingSpecies(...[...recipe.parents].reverse()),child);
      assert.deepEqual(state.companionBreedingCost(a,b),recipe.cost);
      assert.deepEqual(state.previewCross(a,b).children,[child]);
      assert.ok(recipe.child.skills.every(s=>getCompanionSkill(s.id)));
      const gold=state.data.gold,stone=state.data.manastone;
      const made=i===0?state.breedCompanions(a,b,()=>.25):state.createBreedingEgg(a,b,()=>.25);
      assert.ok(made.ok,JSON.stringify(made));
      assert.equal(made.speciesId,child);
      const born=i===0?made:state.hatchRanchEgg(made.eggId);
      assert.ok(born.ok);
      assert.equal(born.child.instance.generation,i+1);
      assert.deepEqual(born.child.instance.parents,[a,b]);
      assert.equal(state.data.gold,gold-recipe.cost.gold);
      assert.equal(state.data.manastone,stone-recipe.cost.manastone);
      assert.ok(state.getCompanion(a)&&state.getCompanion(b));
      ids.set(child,born.childId);bred.add(child);
    }
    state.data=state._load();
    assert.equal(state.data.trailJournal[cid].rewardMask,15);
    assert.equal(state.data.trailJournal[cid].forgeMask,7);
    assert.equal(state.data.trailJournal[cid].lootMask,63);
    for(const [species,id] of ids){assert.ok(state.getCompanion(id),id);assert.ok(state.data.companionCodex[species],species);}
    assert.ok(state.data.monsterCodex[region.wild[2].enemyType].regionalVariantRecruited);
    if(n===1){
      // No captures on an aborted route, even if the guardian was defeated.
      const retreat=new BattleEngine(early.id,null,{hunt:true,trailChoice:'brook'});
      retreat.beginNextEncounter();
      retreat.player.hp=retreat.player.maxHp=retreat.player.atk=retreat.player.mag=1e10;
      for(let i=0;i<10&&retreat.aliveEnemies.length;i++)retreat.advanceTurn(chooseCommand(retreat,null,'custom'));
      assert.ok(retreat._regionalRecruitDefeat);
      retreat._finishBattle(false,true);
      assert.ok(!retreat.finalResult.regionalRecruitCandidate&&!retreat.finalResult.regionalRecruitAttempt);
      const regular=new BattleEngine(early.id,null,{hunt:true});
      assert.ok(!finish(regular).regionalRecruitAttempt);
    }
  }
  assert.equal(captured.size,144);assert.equal(bred.size,96);
  fresh();state.data.settlementBuildings.ranch=0;
  const cap=state.ranchCapacity();
  while(state.companionList().length<cap-1)state.createCompanion('goblin');
  const both={cleared:true,recruitCandidate:{speciesId:'goblin',enemyType:'grunt',name:'Goblin'},regionalRecruitCandidate:lastCandidate};
  resolveBattleRecruitments(both,false);
  assert.ok(both.recruitResult.accepted);
  assert.equal(both.regionalRecruitResult.reason,'full');
  assert.equal(state.companionList().length,cap);
  resolveBattleRecruitments(both,false);
  assert.equal(state.companionList().length,cap);
  console.log('Regional companion checks passed: 48 chapters, 144 captures, 96 crosses, silver traits, retreat/capacity, legacy recruitment and reload');
  process.exit();
}
if(process.argv.includes('--regional-commissions')){
  const {REGIONAL_COMMISSION_REGIONS}=await import('../js/data/regionalCommissions.js');
  const {regionalCompanionRegion}=await import('../js/data/regionalCompanions.js');
  const {finalStageOf}=await import('../js/data/stages.js');
  const {renderRegionalCommissionBoard,regionalCommissionHint}=await import('../js/screens/regionalCommissionBoard.js');
  assert.equal(REGIONAL_COMMISSION_REGIONS.length,48);
  const all=REGIONAL_COMMISSION_REGIONS.flatMap(r=>[...r.quests,...r.contracts,...r.events]);
  assert.equal(all.length,624);
  assert.equal(new Set(all.map(x=>x.title)).size,624);
  const resources=()=>({gold:state.data.gold,manastone:state.data.manastone,essence:state.data.weaponEssence,materials:{...state.data.settlementMaterials}});
  function delta(before,reward){
    const after=resources();
    for(const k of ['gold','manastone','essence'])assert.equal(after[k],before[k]+(reward[k]||0),k);
    for(const k of ['wood','ore','hide','veilstone'])assert.equal(after.materials[k],before.materials[k]+(reward.materials?.[k]||0),k);
  }
  let seed=66,quests=0,contracts=0,events=0,battles=0;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const fresh=()=>{
    state.data=JSON.parse(initial);
    state.data.gold=1000000;state.data.manastone=2000;state.data.weaponEssence=1000;
    state.data.settlementMaterials={wood:1000,ore:1000,hide:1000,veilstone:1000};
  };
  function finish(e){
    e.player.hp=e.player.maxHp=e.player.atk=e.player.mag=1e10;
    for(let i=0;i<400&&!e.over;i++){
      if(!e.aliveEnemies.length)e.beginNextEncounter();
      e.advanceTurn(chooseCommand(e,null,'custom'));
    }
    assert.ok(e.finalResult?.cleared,e.stage.id);
    battles++;return e.finalResult;
  }
  for(const region of REGIONAL_COMMISSION_REGIONS){
    fresh();
    const n=region.chapter,cid='ch'+n,ch=CHAPTERS.find(c=>c.id===cid),early=ch.stages[0],late=finalStageOf(ch);
    const status=()=>state.regionalCommissionStatus(n);
    const contract=id=>status().contracts.find(c=>c.id===id);
    const event=id=>status().events.find(e=>e.id===id);
    const before=JSON.stringify(state.data);
    assert.equal(status().available,false);
    assert.equal(state.regionalCommissionStatus(49),null);
    assert.equal(state.acceptRegionalContract(n,'brook').ok,false);
    assert.equal(state.claimRegionalQuest(n,'survey').ok,false);
    assert.equal(state.resolveRegionalEvent(n,'brook','record').ok,false);
    assert.equal(JSON.stringify(state.data),before,'status and invalid actions are read-only');
    state.recordStageResult(early.id,true);
    assert.equal(status().available,true);
    assert.equal(contract('brook').unlocked,false);
    // A v6.1–v6.5 region, with no new save root, becomes immediately eligible.
    state.data.trailJournal={[cid]:{clues:3,marks:0,seen:0,last:0,lootMask:0,forgeMask:0,rewardMask:0}};
    assert.equal(contract('brook').unlocked,true);
    assert.equal(contract('sanctum').unlocked,false);
    const run=(id,silver=false,stage=id==='sanctum'?late:early)=>{
      const e=new BattleEngine(stage.id,null,{hunt:true,trailChoice:id});
      const spawn=e._spawnTrailEnemy;
      e._spawnTrailEnemy=function(type){return spawn.call(this,type,()=>silver?0:.999);};
      return e;
    };
    if(n===1){
      // A battle launched before acceptance cannot count even if it ends later.
      const pre=run('brook');
      assert.ok(state.acceptRegionalContract(n,'brook').ok);
      const r=finish(pre);assert.equal(contract('brook').progress,0);
      assert.ok(r.regionalCommissionMessages.some(x=>x.includes('探索イベント発見')));
      assert.ok(!r.regionalCommissionMessages.some(x=>x.includes('討伐依頼')));
      // An open contract is not advanced by defeat/retreat, even after the target was killed.
      const abort=run('brook');abort.beginNextEncounter();abort.player.hp=abort.player.maxHp=abort.player.atk=abort.player.mag=1e10;
      for(let i=0;i<10&&abort.aliveEnemies.length;i++)abort.advanceTurn(chooseCommand(abort,null,'custom'));
      assert.equal(abort._regionalTrailDefeated,'brook');
      abort._finishBattle(false,true);
      assert.ok(!abort.finalResult.regionalCommissionMessages);
      assert.equal(contract('brook').progress,0);
      const stale=run('brook');
      assert.ok(state.cancelRegionalContract(n,'brook').ok);
      assert.ok(state.acceptRegionalContract(n,'brook').ok);
      finish(stale);assert.equal(contract('brook').progress,0);
      finish(run(''));assert.equal(contract('brook').progress,0);
      finish(run('ridge'));assert.equal(contract('brook').progress,0);
      const denied=new BattleEngine('2-1',null,{hunt:true,trailChoice:'brook'});
      assert.ok(!denied.trailPath);
      assert.ok(state.cancelRegionalContract(n,'brook').ok);
    }
    for(const id of ['brook','ridge','sanctum','silver']){
      if(id==='sanctum'){
        assert.equal(contract(id).unlocked,false);
        state.recordStageResult(late.id,true);
        assert.ok(contract(id).unlocked);
      }
      assert.ok(state.acceptRegionalContract(n,id).ok);
      assert.equal(state.acceptRegionalContract(n,id).ok,false);
      assert.equal(state.claimRegionalContract(n,id).ok,false);
      const def=contract(id);
      if(id==='silver'&&n===1){
        finish(run('brook',false));assert.equal(contract(id).progress,0);
      }
      for(let i=1;i<=def.target;i++){
        const route=id==='silver'?'brook':id;
        const wasOpen=event(route).unlocked;
        const e=run(route,id==='silver'),result=finish(e);
        assert.ok(result.regionalCommissionMessages.some(x=>x.includes('討伐依頼')),id);
        if(!wasOpen)assert.ok(result.regionalCommissionMessages.some(x=>x.includes('探索イベント発見')),id);
        assert.equal(contract(id).progress,i,id);
        assert.equal(contract(id).canClaim,i===def.target);
        // Engine completion is idempotent; no second increment.
        e._finishBattle(true,false);
        assert.equal(contract(id).progress,i);
        state.data=state._load();
        assert.equal(contract(id).progress,i);
        if(id!=='silver'&&!event(id).choice){
          const e=event(id),choice=e.choices[(n+(id==='ridge'?1:0))%2];
          assert.ok(e.unlocked);
          assert.equal(state.resolveRegionalEvent(n,id,'bogus').ok,false);
          const money=resources();
          assert.ok(state.resolveRegionalEvent(n,id,choice.id).ok);delta(money,choice.reward);events++;
          const paid=resources();
          for(const c of e.choices)assert.equal(state.resolveRegionalEvent(n,id,c.id).ok,false);
          assert.deepEqual(resources(),paid);
          state.data=state._load();assert.equal(event(id).choice.id,choice.id);
        }
      }
      assert.equal(state.cancelRegionalContract(n,id).ok,false,'earned reward must not be discarded');
      let money=resources();
      assert.ok(state.claimRegionalContract(n,id).ok);delta(money,def.reward);contracts++;
      money=resources();
      assert.equal(state.claimRegionalContract(n,id).ok,false);
      assert.deepEqual(resources(),money);
      assert.equal(contract(id).completed,1);
      if(n===1&&id==='brook'){
        assert.ok(state.acceptRegionalContract(n,id).ok);
        for(let j=0;j<def.target;j++)finish(run(id));
        money=resources();assert.ok(state.claimRegionalContract(n,id).ok);delta(money,def.reward);
        assert.equal(contract(id).completed,2);
      }
    }
    // Simulate historical collection records retained by an older version;
    // no new capture/forge is needed to report a completed milestone.
    const journal=state.data.trailJournal[cid];journal.lootMask=63;journal.forgeMask=7;journal.rewardMask=15;
    const fauna=regionalCompanionRegion(n);
    for(const species of [...fauna.wild,...fauna.hybrids])state.createCompanion(species.id);
    assert.equal(status().quests.filter(q=>q.canClaim).length,6);
    for(const q of status().quests){
      const money=resources();
      assert.ok(state.claimRegionalQuest(n,q.id).ok);delta(money,q.reward);quests++;
      const paid=resources();
      assert.equal(state.claimRegionalQuest(n,q.id).ok,false);assert.deepEqual(resources(),paid);
    }
    state.data=state._load();
    assert.ok(status().quests.every(q=>q.claimed));assert.equal(status().values.events,3);
    assert.ok(status().events.every(e=>e.choice));assert.equal(status().active,null);
    assert.equal(state.data.trailJournal[cid].lootMask,63);
    assert.equal(state.data.trailJournal[cid].forgeMask,7);
    assert.equal(state.data.trailJournal[cid].rewardMask,15);
    assert.equal(state.data.trailJournal[cid].marks,7);
  }
  assert.equal(quests,288);assert.equal(contracts,192);assert.equal(events,144);
  // Exercise actual UI controls: legacy save with known routes, no new root.
  fresh();state.recordStageResult('1-1',true);
  state.data.trailJournal={ch1:{clues:3,marks:3,seen:7,last:0,lootMask:0,forgeMask:0,rewardMask:0}};
  const built=[];
  document.createElement=tag=>{
    const el={...fakeEl(),tag,children:[],listeners:{},
      append(...nodes){this.children.push(...nodes)},appendChild(node){this.children.push(node)},
      replaceChildren(){this.children=[]},addEventListener(type,fn){this.listeners[type]=fn}};
    built.push(el);return el;
  };
  const host=document.createElement('section');renderRegionalCommissionBoard(host,1);
  const findButton=text=>built.filter(e=>e.tag==='button'&&e.textContent===text).at(-1);
  const openTab=text=>built.filter(e=>e.tag==='button'&&e.textContent.startsWith(text)).at(-1).listeners.click();
  const claim=findButton('報酬を受け取る');
  const ready=built.find(e=>e.tag==='button'&&e.textContent==='報酬を受け取る'&&!e.disabled);
  assert.ok(ready);ready.listeners.click();
  assert.ok(state.regionalCommissionStatus(1).quests[0].claimed);
  openTab('討伐依頼');
  const accepts=built.filter(e=>e.tag==='button'&&e.textContent==='受注する'&&!e.disabled);
  assert.ok(accepts.length>=2);accepts.at(-3)?.listeners.click();
  if(!state.regionalCommissionStatus(1).active)accepts[0].listeners.click();
  assert.ok(state.regionalCommissionStatus(1).active);
  assert.match(regionalCommissionHint(1,state.regionalCommissionStatus(1).active.id),/今回の巡回で進行|銀紋個体|対象の隠し道/);
  openTab('探索イベント');
  const choice=findButton('痕跡を写して元の場所へ戻す');assert.ok(choice);choice.listeners.click();
  assert.equal(state.regionalCommissionStatus(1).events[0].choice.id,'record');
  assert.ok(built.some(e=>e.textContent.includes('選択済み：')));
  assert.ok(claim);
  console.log('Regional commission checks passed: 48 chapters, 288 quests, 192 contracts, 144 events, '+battles+' real clears, repeat/cancel/reload and UI');
  process.exit();
}
if(process.argv.includes('--regional-development')){
  const {REGIONAL_DEVELOPMENT_REGIONS:R,REGIONAL_DEVELOPMENT_EQUIPMENT:E}=await import('../js/data/regionalDevelopment.js');
  const {regionalCompanionRegion}=await import('../js/data/regionalCompanions.js');
  const {regionalChallengesForChapter}=await import('../js/data/regionalChallenges.js');
  const {getItem,allItems}=await import('../js/data/equipment.js');
  const {renderRegionalDevelopmentBoard}=await import('../js/screens/regionalDevelopmentBoard.js');
  assert.equal(R.length,48);assert.equal(E.length,96);
  assert.equal(allItems().filter(i=>i.regionalDevelopmentLoot).length,96);
  assert.ok(E.every(e=>getItem(e.id)===e&&e.unique));
  assert.ok(CHAPTERS.every(c=>c.stages.every(s=>(s.dropTable||[]).every(r=>!getItem(r.itemId)?.regionalDevelopmentLoot))));
  for(const [k,expected,name] of [['projects',240,'name'],['residents',144,'fullName'],['services',240,'name']]){
    assert.equal(R.flatMap(r=>r[k]).length,expected);
    assert.equal(new Set(R.flatMap(r=>r[k].map(x=>x[name]))).size,expected);
  }
  assert.equal(R.flatMap(r=>r.rewards).length,240);
  assert.equal(new Set(E.map(e=>e.name)).size,96);
  function setup(){
    state.data=JSON.parse(initial);
    state.data.gold=10000000;state.data.manastone=100000;state.data.weaponEssence=100000;
    state.data.settlementMaterials={wood:10000,ore:10000,hide:10000,veilstone:10000};
    Object.assign(state.data.settlementBuildings,{hall:15,ranch:10,market:10,watch:10,inn:10});
    state.data.ranchFacilities={...state.data.ranchFacilities,research:4,training:5,incubator:2};
  }
  const funds=()=>({gold:state.data.gold,manastone:state.data.manastone,essence:state.data.weaponEssence,materials:{...state.data.settlementMaterials},goods:{...state.data.settlementBuildings.__settlement3?.production?.goods}});
  function delta(before,cost={},reward={}){
    const after=funds();
    for(const k of ['gold','manastone','essence'])assert.equal(after[k],before[k]-(cost[k]||0)+(reward[k]||0),k);
    for(const k of ['materials','goods']){
      const keys=new Set([...Object.keys(before[k]),...Object.keys(after[k]),...Object.keys(cost[k]||{}),...Object.keys(reward[k]||{})]);
      for(const id of keys)assert.equal(after[k][id]||0,(before[k][id]||0)-(cost[k]?.[id]||0)+(reward[k]?.[id]||0),k+' '+id);
    }
  }
  const status=n=>state.regionalDevelopmentStatus(n);
  function reload(){state.save();state.data=state._load();}
  function step(n){for(let i=0;i<n;i++)state.advanceSettlementCycle();}
  function expedition(n,mission,members){
    const r=state.dispatchRegionalExpedition(n,mission,members);assert.ok(r.ok,JSON.stringify(r));
    step(r.run.targetCycle-r.run.startCycle);assert.ok(state.claimRegionalExpedition(r.run.id).ok);
  }
  let projects=0,claims=0,items=0,services=0,residents=0,wardens=0;
  function build(n,id){
    const p=status(n).projects.find(p=>p.id===id);
    assert.ok(p.canComplete,JSON.stringify({chapter:n,rank:p.rank,rep:status(n).reputation,necessary:p.reputation,conditions:p.requirements}));
    const before=funds(),out=state.completeRegionalDevelopmentProject(n,id);assert.ok(out.ok);delta(before,p.cost);
    assert.equal(status(n).rank,p.rank);projects++;
    assert.ok(!state.completeRegionalDevelopmentProject(n,id).ok);
    const reward=status(n).rewards.find(r=>r.rank===p.rank),b=funds();
    assert.ok(reward.canClaim);
    const result=state.claimRegionalDevelopmentReward(n,reward.id);assert.ok(result.ok);delta(b,{},reward.grant);claims++;
    if(reward.itemId){
      assert.equal(state.data.inventory[reward.itemId],1);
      assert.equal(result.itemId,reward.itemId);items++;
      const def=getItem(reward.itemId),slot=def.slot==='accessory'?'accessory1':def.slot;
      assert.ok(state.equipItem(slot,def.id));assert.equal(state.data.equipped[slot],def.id);
      if(def.effects?.length)assert.ok(state.getEquippedEffects().some(e=>e.name===def.effects[0].name));
    }
    assert.ok(!state.claimRegionalDevelopmentReward(n,reward.id).ok);reload();
    assert.equal(status(n).rank,p.rank);
    assert.ok(status(n).rewards.find(r=>r.id===reward.id).claimed);
  }
  function service(n,id){
    const p=status(n).services.find(x=>x.id===id);assert.ok(p.canUse,JSON.stringify({n,id,p}));
    const before=funds(),r=state.useRegionalDevelopmentService(n,id);assert.ok(r.ok);delta(before,p.cost,p.reward);
    assert.equal(status(n).services.find(x=>x.id===id).credits,p.credits-1);services++;
  }
  function upgrade(n,id){assert.ok(state.upgradeRegionalIndustry(n,id).ok);}
  function craft(n,id,batch){const q=state.craftRegionalIndustry(n,id,batch);assert.ok(q.ok,JSON.stringify(q));}
  function challenge(n){
    const def=regionalChallengesForChapter(n)[0],engine=new BattleEngine(def.id);
    engine.player.hp=engine.player.maxHp=engine.player.atk=engine.player.mag=1e11;
    for(let i=0;i<500&&!engine.over;i++){
      if(!engine.aliveEnemies.length)engine.beginNextEncounter();
      engine.advanceTurn(chooseCommand(engine,null,'custom'));
    }
    assert.ok(engine.finalResult?.cleared,def.id);assert.ok(state.data.regionalChallengeRecords[def.id].clears>0);wardens++;
  }
  let seed=70;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let a=1;a<=48;a+=2){
    setup();
    for(const n of [a,a+1]){
      const ch=CHAPTERS.find(ch=>ch.id==='ch'+n),normal=ch.stages.filter(s=>/^\d+-\d+$/.test(s.id));
      assert.equal(status(n).rank,0);assert.equal(status(n).reputation,0);
      assert.ok(!state.completeRegionalDevelopmentProject(n,'camp').ok);
      assert.ok(!state.claimRegionalDevelopmentReward(n,'rank1').ok);
      assert.ok(!state.useRegionalDevelopmentService(n,'provisions').ok);
      const newRegion=state.data.settlementBuildings.__settlement3?.regionalDevelopment?.regions?.['ch'+n];
      assert.equal(newRegion,undefined);
      state.recordStageResult(normal[0].id,true);assert.ok(status(n).reputation>=2);
      const rep=status(n).reputation;state.recordStageResult(normal[0].id,true);assert.equal(status(n).reputation,rep);
      const oldGold=state.data.gold;state.data.gold=0;
      assert.ok(!state.completeRegionalDevelopmentProject(n,'camp').ok);assert.equal(status(n).rank,0);
      state.data.gold=oldGold;
      build(n,'camp');assert.equal(status(n).residents.filter(r=>r.joined).length,1);
      service(n,'provisions');assert.ok(!state.useRegionalDevelopmentService(n,'provisions').ok);
      assert.ok(!state.completeRegionalDevelopmentProject(n,'survey').ok);
      for(const st of normal)state.recordStageResult(st.id,true);
      state.data.trailJournal ||= {};
      state.data.trailJournal[ch.id]={clues:3,marks:3,seen:63,lootMask:63,forgeMask:7,rewardMask:15};
      // Historical discovery/forge bits count immediately, not via a new duplicated counter.
      assert.ok(status(n).categories.find(r=>r.id==='collection').points>=21);
      assert.ok(state.claimRegionalQuest(n,'survey').ok);
      assert.ok(state.claimRegionalQuest(n,'paths').ok);
      assert.ok(state.resolveRegionalEvent(n,'brook','record').ok);
      build(n,'survey');service(n,'archive');
      assert.ok(!state.completeRegionalDevelopmentProject(n,'market').ok);
      const c=regionalCompanionRegion(n).wild.map(x=>state.createCompanion(x.id));
      expedition(n,'gather',[c[0]]);expedition(n,'survey',[c[1]]);
      assert.ok(state.secureRegionalTradeRoute(n).ok);assert.ok(state.buyRegionalTradeOffer(n,'gather').ok);
      build(n,'market');assert.equal(status(n).residents.filter(r=>r.joined).length,2);
      assert.ok(!state.completeRegionalDevelopmentProject(n,'guild').ok);
      upgrade(n,'refinery');craft(n,'refinery_standard',10);craft(n,'refinery_standard',10);
      service(n,'market');
      upgrade(n,'workshop');craft(n,'workshop_standard',10);craft(n,'workshop_standard',3);
      build(n,'guild');assert.equal(status(n).residents.filter(r=>r.joined).length,3);residents+=3;
      assert.ok(state.deliverRegionalIndustry(n,'works').ok);service(n,'guild');
      assert.ok(!state.completeRegionalDevelopmentProject(n,'council').ok);
      state.data.trailJournal[ch.id].marks=7;
      expedition(n,'sanctum',[c[0],c[2]]);assert.ok(state.buyRegionalTradeOffer(n,'sanctum').ok);
      upgrade(n,'atelier');craft(n,'atelier_standard',5);
      assert.ok(state.deliverRegionalIndustry(n,'specialty').ok);
      assert.ok(!status(n).projects[4].requirements.find(c=>c.id==='challenge').met);
      assert.ok(!state.completeRegionalDevelopmentProject(n,'council').ok);
      const before=status(n).categories.find(r=>r.id==='challenge').points;challenge(n);
      assert.equal(status(n).categories.find(r=>r.id==='challenge').points,before+6);
      build(n,'council');assert.equal(status(n).rank,5);
      assert.ok(!state.useRegionalDevelopmentService(n,'council').ok);
    }
    for(const n of [a,a+1]){
      assert.ok(state.deliverRegionalIndustry(n,'network').ok);
      service(n,'council');assert.ok(!state.useRegionalDevelopmentService(n,'council').ok);
    }
    reload();
    assert.equal(state.regionalDevelopmentSummary().completed,2);assert.equal(state.regionalDevelopmentSummary().totalProjects,10);
    for(const n of [a,a+1]){
      assert.equal(status(n).rank,5);
      assert.ok(status(n).rewards.every(r=>r.claimed));
      assert.ok(status(n).reputation<=status(n).maxReputation);
      assert.equal(status(n).services.find(x=>x.id==='council').purchased,1);
    }
  }
  // Existing UI event bindings and old save with prior milestones, no direct new progress flags.
  setup();state.recordStageResult(CHAPTERS[0].stages[0].id,true);
  function node(tag='div'){
    const e={tag,children:[],style:{},dataset:{},value:'',textContent:'',listeners:{},
      appendChild(x){this.children.push(x);return x;},setAttribute(){},addEventListener(k,fn){this.listeners[k]=fn;}};
    Object.defineProperty(e,'innerHTML',{set(){e.children=[];}});return e;
  }
  const orig=document.createElement;document.createElement=node;
  const flatten=n=>[n,...n.children.flatMap(flatten)],board=renderRegionalDevelopmentBoard(node(),1);
  const all=()=>flatten(board);
  const project=all().find(e=>e.textContent==='開拓計画を実行');assert.equal(project.disabled,false);project.listeners.click();
  assert.equal(status(1).rank,1);
  const claim=all().find(e=>e.textContent==='到達報酬を受取');assert.equal(claim.disabled,false);claim.listeners.click();
  const use=all().find(e=>e.textContent==='施設サービスを利用');assert.equal(use.disabled,false);use.listeners.click();
  assert.equal(status(1).services[0].purchased,1);
  const home=renderRegionalDevelopmentBoard(node());
  const select=flatten(home).find(e=>e.tag==='select');select.value='2';select.listeners.change();
  assert.ok(flatten(home).some(e=>e.textContent.includes('未開拓 Lv.0/5')));
  document.createElement=orig;
  console.log('Regional development checks passed: 48 chapters, '+projects+' projects, '+claims+' rank rewards, '+items+' fixed civic gear, '+residents+' residents, '+services+' services, '+wardens+' real boss clears, historical reputation, reload and UI');
  process.exit();
}
if(process.argv.includes('--regional-industry')){
  const {REGIONAL_INDUSTRY_REGIONS:R,REGIONAL_INDUSTRY_GOODS:G}=await import('../js/data/regionalIndustry.js');
  const {regionalCompanionRegion}=await import('../js/data/regionalCompanions.js');
  const {finalStageOf}=await import('../js/data/stages.js');
  const {renderRegionalIndustryBoard,renderRegionalIndustryMarket}=await import('../js/patches/regionalIndustryUi.js');
  const {PRODUCTION_GOODS,PRODUCTION_RECIPES,PRODUCTION_FACILITIES}=await import('../js/data/settlementProduction.js');
  assert.equal(R.length,48);assert.equal(Object.keys(G).length,144);
  for(const [k,expected] of [['products',144],['facilities',144],['recipes',288],['contracts',192]]){
    assert.equal(R.flatMap(r=>r[k]).length,expected);
    assert.equal(new Set(R.flatMap(r=>r[k].map(x=>x.name))).size,expected);
  }
  assert.equal(Object.keys(PRODUCTION_GOODS).length,4);assert.equal(PRODUCTION_RECIPES.length,6);assert.equal(PRODUCTION_FACILITIES.length,4);
  function setup(){
    state.data=JSON.parse(initial);
    state.data.gold=10000000;state.data.manastone=100000;state.data.weaponEssence=100000;
    state.data.settlementMaterials={wood:10000,ore:10000,hide:10000,veilstone:10000};
    Object.assign(state.data.settlementBuildings,{hall:15,ranch:10,market:10,watch:10,inn:10});
    state.data.ranchFacilities={...state.data.ranchFacilities,research:4,training:5,incubator:2};
  }
  const funds=()=>({gold:state.data.gold,manastone:state.data.manastone,essence:state.data.weaponEssence,materials:{...state.data.settlementMaterials},goods:{...state.data.settlementBuildings.__settlement3?.production?.goods}});
  function delta(before,cost={},reward={}){
    const after=funds();
    for(const k of ['gold','manastone','essence'])assert.equal(after[k],before[k]-(cost[k]||0)+(reward[k]||0),k);
    for(const k of ['materials','goods']){
      const keys=new Set([...Object.keys(before[k]),...Object.keys(after[k]),...Object.keys(cost[k]||{}),...Object.keys(reward[k]||{})]);
      for(const id of keys)assert.equal(after[k][id]||0,(before[k][id]||0)-(cost[k]?.[id]||0)+(reward[k]?.[id]||0),k+' '+id);
    }
  }
  function reload(){state.save();state.data=state._load();}
  function open(n,marks=7){
    const ch=CHAPTERS.find(c=>c.id==='ch'+n);
    state.recordStageResult(finalStageOf(ch).id,true);
    state.data.trailJournal ||= {};state.data.trailJournal[ch.id]={clues:3,marks};
  }
  function step(n){for(let i=0;i<n;i++)state.advanceSettlementCycle();}
  function expedition(n,mission,members){
    const r=state.dispatchRegionalExpedition(n,mission,members);assert.ok(r.ok,JSON.stringify(r));
    step(r.run.targetCycle-r.run.startCycle);assert.ok(state.claimRegionalExpedition(r.run.id).ok);
  }
  let facilities=0,upgrades=0,recipes=0,contracts=0,networks=0;
  const region=(n)=>R[n-1];
  function upgrade(n,f){
    const status=state.regionalIndustryStatus(n).facilities.find(x=>x.id===f);
    assert.ok(status.canUpgrade,JSON.stringify(status));
    const before=funds(),res=state.upgradeRegionalIndustry(n,f);assert.ok(res.ok);delta(before,status.nextCost);
    assert.equal(res.level,status.level+1);upgrades++;if(res.level===1)facilities++;
  }
  function craft(n,rec,batches){
    const q=state.quoteRegionalIndustry(n,rec,batches);assert.ok(q.ok,JSON.stringify(q));
    const before=funds(),res=state.craftRegionalIndustry(n,rec,batches);assert.ok(res.ok);delta(before,q.cost,q.reward);
    assert.equal(res.amount,q.amount);return res;
  }
  function deliver(n,id){
    const order=state.regionalIndustryContracts(n).find(o=>o.id===id);
    assert.equal(order.credits,1);assert.ok(order.canDeliver,JSON.stringify(order));
    const before=funds(),res=state.deliverRegionalIndustry(n,id);assert.ok(res.ok);delta(before,order.cost,order.reward);
    const again=funds();assert.ok(!state.deliverRegionalIndustry(n,id).ok);delta(again);
    contracts++;if(id==='network')networks++;
  }
  // Actual v6.8 missions/credits and both chapter production chains for every paired route.
  for(let a=1;a<=48;a+=2){
    setup();
    assert.ok(state.craftSettlementProduction('trail_ration').ok);
    assert.equal(state.settlementProductionGoods().find(g=>g.id==='ration').amount,1);
    for(const n of [a,a+1]){
      const workers=regionalCompanionRegion(n).wild.map(c=>state.createCompanion(c.id));
      assert.equal(workers.filter(Boolean).length,3);
      assert.ok(state.regionalIndustryStatus(n).facilities.every(f=>!f.unlocked));
      assert.ok(!state.upgradeRegionalIndustry(n,'refinery').ok);
      open(n,0);assert.ok(state.regionalIndustryStatus(n).facilities[0].unlocked);
      state.data.gold=0;assert.ok(!state.upgradeRegionalIndustry(n,'refinery').ok);
      state.data.gold=1000000;
      upgrade(n,'refinery');
      assert.ok(!state.upgradeRegionalIndustry(n,'workshop').ok);
      assert.ok(!state.craftRegionalIndustry(n,'refinery_bulk').ok);
      state.data.trailJournal['ch'+n].marks=7;
      assert.ok(!state.upgradeRegionalIndustry(n,'atelier').ok);
      expedition(n,'gather',[workers[0]]);
      expedition(n,'survey',[workers[1]]);
      expedition(n,'sanctum',[workers[0],workers[2]]);
      assert.ok(state.secureRegionalTradeRoute(n).ok);
      for(const id of ['gather','sanctum'])assert.ok(state.buyRegionalTradeOffer(n,id).ok);
      for(const [i,f] of region(n).facilities.entries()){
        if(i>0)upgrade(n,f.id);
        assert.ok(state.setRegionalIndustryWorker(n,f.id,workers[i]).ok);
        assert.ok(state.regionalIndustryStatus(n).facilities[i].bonus>=1);
        if(i>0)assert.ok(!state.setRegionalIndustryWorker(n,f.id,workers[0]).ok);
        const normal=f.id+'_standard',bulk=f.id+'_bulk';
        const oldCrafts=state.regionalIndustryStatus(n).recipes.find(r=>r.id===normal).crafted;
        for(const invalid of [0,-1,1.5,11,Infinity,'2'])assert.ok(!state.craftRegionalIndustry(n,normal,invalid).ok);
        craft(n,normal,i===0?10:5);recipes++;
        assert.equal(state.regionalIndustryStatus(n).recipes.find(r=>r.id===normal).crafted,oldCrafts+(i===0?10:5));
        upgrade(n,f.id);
        craft(n,bulk,i===0?10:5);recipes++;
        upgrade(n,f.id);
        const current=state.regionalIndustryStatus(n).facilities.find(x=>x.id===f.id);
        assert.equal(current.level,3);assert.ok(!state.upgradeRegionalIndustry(n,f.id).ok);
        assert.ok(state.regionalIndustryStatus(n).recipes.find(r=>r.id===normal).bonus>=2);
        reload();assert.equal(state.regionalIndustryStatus(n).facilities[i].worker.id,workers[i]);
      }
      if(n===a)assert.ok(!state.regionalIndustryContracts(n).find(o=>o.id==='network').unlocked);
      for(const id of ['supply','works','specialty'])deliver(n,id);
      const legacy=region(n).contracts.find(o=>o.id==='works').reward.goods;
      for(const [id,amount] of Object.entries(legacy))assert.ok(state.settlementProductionGoods().find(g=>g.id===id).amount>=amount);
      assert.equal(state.settlementProductionGoods().length,4);
      const before=funds();step(20);delta(before); // no passive material/goods/currency output
      reload();assert.ok(!state.regionalIndustryContracts(n).find(o=>o.id==='supply').credits);
    }
    deliver(a,'network');deliver(a+1,'network');
    reload();
    for(const n of [a,a+1])assert.equal(state.regionalIndustryContracts(n).find(o=>o.id==='network').sold,1);
  }
  // Verify additive worker assignments and suspended bonuses, with no new restrictions on old gameplay.
  setup();open(1);const c=regionalCompanionRegion(1).wild.map(x=>state.createCompanion(x.id));
  assert.ok(state.upgradeRegionalIndustry(1,'refinery').ok);
  assert.ok(state.setRegionalIndustryWorker(1,'refinery',c[0]).ok);
  const status=()=>state.regionalIndustryStatus(1).facilities[0];
  assert.ok(status().bonus>0);
  const base=state.quoteRegionalIndustry(1,'refinery_standard',1);
  assert.ok(state.setCompanionSlot(0,c[0]));assert.equal(status().bonus,0);
  assert.ok(state.quoteRegionalIndustry(1,'refinery_standard',1).amount<base.amount);
  state.setCompanionSlot(0,null);assert.ok(status().bonus>0);
  assert.ok(state.setRanchTrainee(0,c[0]));assert.equal(status().bonus,0);state.setRanchTrainee(0,null);
  const run=state.dispatchRegionalExpedition(1,'gather',[c[0]]);assert.ok(run.ok);assert.equal(status().bonus,0);
  step(2);assert.ok(state.claimRegionalExpedition(run.run.id).ok);assert.ok(status().bonus>0);
  assert.ok(state.secureRegionalTradeRoute(1).ok);
  craft(1,'refinery_standard',5);deliver(1,'supply');contracts--; // extra repeat proof, not catalog count
  expedition(1,'gather',[c[0]]);assert.equal(state.regionalIndustryContracts(1).find(o=>o.id==='supply').credits,1);
  const before=funds();state.data.gold=0;
  assert.equal(state.craftRegionalIndustry(1,'refinery_standard',1).reason,'cost');
  assert.deepEqual(funds().goods,before.goods);state.data.gold=before.gold;
  assert.ok(state.releaseCompanion(c[0]));assert.equal(status().bonus,0);
  assert.ok(state.setRegionalIndustryWorker(1,'refinery',null).ok);
  assert.ok(state.setRegionalIndustryWorker(1,'refinery',c[1]).ok);
  state.save();reload();assert.equal(status().worker.id,c[1]);

  // Real event handlers: construct, staff, batch process, then deliver through the UI.
  setup();open(1);const member=state.createCompanion(regionalCompanionRegion(1).wild[0].id);
  expedition(1,'gather',[member]);assert.ok(state.secureRegionalTradeRoute(1).ok);
  function node(tag='div'){
    const e={tag,children:[],style:{},dataset:{},value:'',textContent:'',listeners:{},
      appendChild(x){this.children.push(x);return x;},setAttribute(){},addEventListener(k,fn){this.listeners[k]=fn;}};
    Object.defineProperty(e,'innerHTML',{set(){e.children=[];}});return e;
  }
  const orig=document.createElement;document.createElement=node;
  const flatten=n=>[n,...n.children.flatMap(flatten)];
  const board=renderRegionalIndustryBoard(node()),all=()=>flatten(board);
  const build=all().find(x=>x.textContent==='施設を建設');assert.equal(build.disabled,false);build.listeners.click();
  const staff=all().filter(x=>x.tag==='select')[1];staff.value=member;
  all().find(x=>x.textContent==='担当を更新').listeners.click();
  assert.equal(status().worker.id,member);
  const batch=all().filter(x=>x.tag==='select')[2];batch.value='5';batch.listeners.change();
  const go=all().find(x=>x.textContent==='加工する');assert.equal(go.disabled,false);go.listeners.click();
  assert.ok(state.regionalIndustryGoods(1)[0].amount>=10);
  const market=renderRegionalIndustryMarket(node()),send=flatten(market).find(x=>x.textContent==='納品する');
  assert.equal(send.disabled,false);send.listeners.click();
  assert.equal(state.regionalIndustryContracts(1)[0].sold,1);
  document.createElement=orig;
  console.log('Regional industry checks passed: 48 chapters, '+facilities+' facilities, '+upgrades+' upgrades, '+recipes+' recipes, '+contracts+' contracts, '+networks+' network deliveries, staffing, exact costs, legacy goods, reload and UI');
  process.exit();
}
if(process.argv.includes('--regional-expeditions')){
  const {REGIONAL_EXPEDITION_REGIONS:R}=await import('../js/data/regionalExpeditions.js');
  const {regionalCompanionRegion}=await import('../js/data/regionalCompanions.js');
  const {finalStageOf}=await import('../js/data/stages.js');
  const {renderRegionalExpeditionBoard,renderRegionalTradeBoard}=await import('../js/patches/regionalExpeditionUi.js');
  assert.equal(R.length,48);
  assert.equal(new Set(R.flatMap(r=>r.missions.map(m=>m.name))).size,144);
  assert.equal(new Set(R.flatMap(r=>r.offers.map(m=>m.name))).size,144);
  assert.equal(new Set(R.map(r=>r.route.name)).size,48);
  const fields={gold:'gold',essence:'weaponEssence',manastone:'manastone'};
  const funds=()=>({gold:state.data.gold,essence:state.data.weaponEssence,manastone:state.data.manastone,materials:{...state.data.settlementMaterials}});
  function delta(before,cost={},reward={}){
    const after=funds();
    for(const k of Object.keys(fields))assert.equal(after[k],before[k]-(cost[k]||0)+(reward[k]||0),k);
    for(const k of Object.keys(before.materials))assert.equal(after.materials[k],before.materials[k]-(cost.materials?.[k]||0)+(reward.materials?.[k]||0),k);
  }
  function setup(){
    state.data=JSON.parse(initial);
    state.data.gold=10000000;state.data.manastone=100000;state.data.weaponEssence=100000;
    state.data.settlementMaterials={wood:10000,ore:10000,hide:10000,veilstone:10000};
    Object.assign(state.data.settlementBuildings,{hall:15,ranch:10,market:10});
    state.data.ranchFacilities={...state.data.ranchFacilities,research:4,training:5,incubator:2};
  }
  function open(n,marks=7){
    const ch=CHAPTERS.find(c=>c.id==='ch'+n);
    state.recordStageResult(finalStageOf(ch).id,true);
    state.data.trailJournal ||= {};state.data.trailJournal[ch.id]={clues:3,marks};
  }
  function reload(){state.save();state.data=state._load();}
  function step(n){for(let i=0;i<n;i++)state.advanceSettlementCycle();}
  let missions=0,trades=0,routes=0;
  for(const r of R){
    setup();const n=r.chapter;
    const local=regionalCompanionRegion(n).wild.map(c=>state.createCompanion(c.id));
    assert.equal(local.filter(Boolean).length,3);
    assert.equal(state.regionalExpeditionStatus(n).missions.filter(m=>m.unlocked).length,0);
    assert.equal(state.data.settlementBuildings.__settlement3?.regionalExpeditions,undefined);
    open(n,0);
    assert.deepEqual(state.regionalExpeditionStatus(n).missions.map(m=>m.unlocked),[true,false,false]);
    state.data.trailJournal['ch'+n].marks=3;
    assert.deepEqual(state.regionalExpeditionStatus(n).missions.map(m=>m.unlocked),[true,true,false]);
    state.data.trailJournal['ch'+n].marks=7;
    assert.ok(state.regionalExpeditionStatus(n).missions.every(m=>m.unlocked));
    assert.ok(!state.secureRegionalTradeRoute(n).ok);
    for(const m of r.missions){
      const members=local.slice(0,m.min===2?2:1);
      const q=state.quoteRegionalExpedition(n,m.id,members);
      assert.ok(q.ok,JSON.stringify(q));assert.ok(q.bonus>=2);
      assert.ok(!state.quoteRegionalExpedition(n,m.id,[local[0],local[0]]).ok);
      assert.ok(!state.quoteRegionalExpedition(n,m.id,['missing']).ok);
      const before=funds(),startCycle=state.settlementSeasonState().cycle;
      const d=state.dispatchRegionalExpedition(n,m.id,members);assert.ok(d.ok);
      delta(before,q.cost);
      assert.equal(d.run.targetCycle,startCycle+m.cycles);
      assert.deepEqual(d.run.reward,q.reward);
      assert.ok(!state.dispatchRegionalExpedition(n,m.id,members).ok);
      assert.ok(!state.claimRegionalExpedition(d.run.id).ok);
      for(const id of members){
        assert.ok(state.isRegionalExpeditionMember(id));
        assert.ok(!state.setCompanionSlot(0,id));
        assert.ok(!state.releaseCompanion(id));
        assert.ok(!state.canBreedCompanions(id,local[2]).ok);
        assert.ok(!state.canCreateBreedingEgg(id,local[2]).ok);
        assert.ok(!state.startRanchExpedition([id],'meadow').ok);
        assert.ok(!state.setRanchTrainee(0,id));
        assert.ok(!state.settlementExpeditionAgents().some(a=>a.refId===id));
      }
      reload();assert.deepEqual(state.regionalExpeditionRuns()[0].reward,q.reward);
      step(m.cycles-1);assert.equal(state.regionalExpeditionRuns()[0].remaining,1);
      assert.ok(!state.claimRegionalExpedition(d.run.id).ok);step(1);
      assert.ok(!state.cancelRegionalExpedition(d.run.id).ok);
      const exp=members.map(id=>({lv:state.getCompanion(id).instance.level,exp:state.getCompanion(id).instance.exp}));
      const beforeClaim=funds(),claim=state.claimRegionalExpedition(d.run.id);assert.ok(claim.ok);delta(beforeClaim,{},q.reward);
      members.forEach((id,i)=>{
        const c=state.getCompanion(id).instance;
        assert.ok(c.level>exp[i].lv||c.exp>exp[i].exp);
        assert.ok(c.memories.some(t=>t.includes(m.name)));
        assert.ok(!state.isRegionalExpeditionMember(id));
      });
      assert.ok(!state.claimRegionalExpedition(d.run.id).ok);missions++;
      let status=state.regionalExpeditionStatus(n);
      assert.ok(status.discovered);assert.equal(status.offers.find(x=>x.id===m.id).credits,1);
      if(!status.secured){const b=funds();assert.ok(state.secureRegionalTradeRoute(n).ok);delta(b,r.route.cost);assert.ok(!state.secureRegionalTradeRoute(n).ok);routes++;}
      const o=r.offers.find(x=>x.id===m.id),b=funds();
      assert.ok(state.buyRegionalTradeOffer(n,o.id).ok);delta(b,o.cost,o.reward);
      assert.ok(!state.buyRegionalTradeOffer(n,o.id).ok);trades++;
      reload();status=state.regionalExpeditionStatus(n);
      assert.equal(status.offers.find(x=>x.id===m.id).credits,0);
      assert.equal(status.offers.find(x=>x.id===m.id).purchased,1);
      assert.ok(!state.claimRegionalExpedition(d.run.id).ok);
    }
  }
  setup();for(let n=1;n<=4;n++)open(n);
  const c=Array.from({length:9},()=>state.createCompanion('slime'));
  state.setCompanionSlot(0,c[0]);state.toggleCompanionFavorite(c[1]);state.setRanchTrainee(0,c[2]);
  assert.ok(state.dispatchSettlementExpedition('nearSurvey',['companion:'+c[3]]).ok);
  assert.ok(state.startRanchExpedition([c[4]],'meadow').ok);
  for(let i=0;i<5;i++)assert.ok(!state.quoteRegionalExpedition(1,'gather',[c[i]]).ok);
  for(const [i,lv,max] of [[1,1,1],[2,5,2],[3,10,3]]){
    state.data.settlementBuildings.ranch=lv;
    assert.equal(state.regionalExpeditionCapacity(),max);
    assert.ok(state.dispatchRegionalExpedition(i,'gather',[c[4+i]]).ok);
    assert.equal(state.regionalExpeditionRuns().length,max);
  }
  assert.equal(state.dispatchRegionalExpedition(4,'gather',[c[8]]).reason,'capacity');
  const run=state.regionalExpeditionRuns()[0],cash=funds();
  assert.ok(state.cancelRegionalExpedition(run.id).ok);delta(cash);
  assert.ok(!state.cancelRegionalExpedition(run.id).ok);
  assert.ok(!state.isRegionalExpeditionMember(c[5]));
  assert.ok(state.dispatchRegionalExpedition(1,'gather',[c[5]]).ok);
  step(2);assert.ok(state.resolveSettlementExpedition().ok);
  for(const r of state.regionalExpeditionRuns())assert.ok(state.claimRegionalExpedition(r.id).ok);
  assert.ok(state.dispatchRegionalExpedition(1,'gather',[c[5]]).ok);step(2);
  assert.ok(state.claimRegionalExpedition(state.regionalExpeditionRuns()[0].id).ok);
  assert.equal(state.regionalExpeditionStatus(1).offers[0].credits,2);
  assert.ok(state.secureRegionalTradeRoute(1).ok);
  assert.ok(state.buyRegionalTradeOffer(1,'gather').ok);assert.ok(state.buyRegionalTradeOffer(1,'gather').ok);
  assert.ok(!state.buyRegionalTradeOffer(1,'gather').ok);
  state.data.gold=0;const snapshot=JSON.stringify(state.data.settlementBuildings.__settlement3?.regionalExpeditions);
  assert.ok(!state.dispatchRegionalExpedition(1,'gather',[c[5]]).ok);
  assert.equal(JSON.stringify(state.data.settlementBuildings.__settlement3?.regionalExpeditions),snapshot);

  // Exercise actual UI event listeners, not a parallel implementation.
  setup();open(1);const member=state.createCompanion(regionalCompanionRegion(1).wild[0].id);
  function node(tag='div'){
    const e={tag,children:[],style:{},dataset:{},value:'',textContent:'',listeners:{},
      appendChild(x){this.children.push(x);return x;},setAttribute(){},addEventListener(k,fn){this.listeners[k]=fn;},
      remove(){}};
    Object.defineProperty(e,'innerHTML',{set(){e.children=[];}});
    return e;
  }
  const orig=document.createElement;document.createElement=node;
  const flatten=node=>[node,...node.children.flatMap(flatten)];
  const board=renderRegionalExpeditionBoard(node()),all=()=>flatten(board);
  const pick=all().filter(x=>x.tag==='select')[1];
  pick.value=member;pick.listeners.change();
  const dispatch=all().find(x=>x.textContent==='派遣する');assert.equal(dispatch.disabled,false);dispatch.listeners.click();
  const start=state.settlementSeasonState().cycle;
  const engine=new BattleEngine(CHAPTERS[0].stages[0].id);
  engine.player.hp=engine.player.maxHp=engine.player.atk=engine.player.mag=1e11;
  for(let i=0;i<200&&!engine.over;i++){
    if(!engine.aliveEnemies.length)engine.beginNextEncounter();
    engine.advanceTurn(chooseCommand(engine,null,'custom'));
  }
  assert.ok(engine.finalResult?.cleared);
  state.rollWorld2ClearRewards(engine.stage,{rng:()=>.99}); // TextBattleScreen's existing post-clear step.
  assert.ok(state.settlementSeasonState().cycle>start);
  while(!state.regionalExpeditionRuns()[0].ready)step(1); // A fresh render mirrors reopening the settlement.
  const returning=renderRegionalExpeditionBoard(node());
  flatten(returning).find(x=>x.textContent==='帰還・報酬受取').listeners.click();
  const trade=renderRegionalTradeBoard(node());
  flatten(trade).find(x=>x.textContent==='交易路を安全化').listeners.click();
  const buy=flatten(trade).find(x=>x.textContent==='取引する');assert.equal(buy.disabled,false);buy.listeners.click();
  assert.equal(state.regionalExpeditionStatus(1).offers[0].credits,0);
  document.createElement=orig;
  console.log('Regional expedition checks passed: 48 chapters, '+missions+' dispatches, '+routes+' routes, '+trades+' trades, affinity, concurrency, legacy isolation, reload and UI');
  process.exit();
}
if(process.argv.includes('--regional-challenges')){
  const {REGIONAL_CHALLENGES,REGIONAL_CHALLENGE_EQUIPMENT,regionalChallengesForChapter,regionalChallengeUnlocked}=await import('../js/data/regionalChallenges.js');
  const {findStage,finalStageOf}=await import('../js/data/stages.js');
  const {ENEMY_TYPES}=await import('../js/data/enemies.js');
  const {allItems,getItem,baseItemId}=await import('../js/data/equipment.js');
  const {bossEncounterProfile}=await import('../js/data/bossEncounters.js');
  const {knownCodexEnemyIds}=await import('../js/patches/codexFoundation.js');
  const {renderRegionalChallengeBoard}=await import('../js/screens/regionalChallengeBoard.js');
  const {nextStageAfter}=await import('../js/data/resultNextStage.js');
  assert.equal(REGIONAL_CHALLENGES.length,144);
  assert.equal(REGIONAL_CHALLENGE_EQUIPMENT.length,144);
  assert.equal(new Set(REGIONAL_CHALLENGES.map(d=>d.bossName)).size,144);
  assert.equal(new Set(REGIONAL_CHALLENGE_EQUIPMENT.map(d=>d.name)).size,144);
  assert.equal(allItems().filter(x=>x.regionalChallengeLoot).length,144);
  assert.equal(Object.values(ENEMY_TYPES).filter(x=>x.regionalChallengeBoss).length,144);
  const oldIds=new Set(knownCodexEnemyIds()),maxPoints=state.codexSummary().maxPoints;
  assert.ok(CHAPTERS.every(c=>c.stages.every(s=>!s.regionalChallenge&&(s.dropTable||[]).every(r=>!getItem(r.itemId)?.regionalChallengeLoot))));
  let seed=67,clears=0,phases=0,items=new Set();
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const fresh=()=>{
    state.data=JSON.parse(initial);
    state.data.gold=1000000;state.data.manastone=1000;state.data.weaponEssence=1000;
    state.data.settlementMaterials={wood:1000,ore:1000,hide:1000,veilstone:1000};
  };
  const boost=e=>{e.player.hp=e.player.maxHp=e.player.atk=e.player.mag=1e11;};
  function advance(e,limit=500){
    boost(e);
    for(let i=0;i<limit&&!e.over;i++){
      if(!e.aliveEnemies.length)e.beginNextEncounter();
      e.advanceTurn(chooseCommand(e,null,'custom'));
    }
    assert.ok(e.finalResult?.cleared,e.stage.id);
    return e.finalResult;
  }
  function encounterBoss(e){
    boost(e);
    for(let i=0;i<200&&!e.over;i++){
      if(!e.aliveEnemies.length)e.beginNextEncounter();
      const boss=e.aliveEnemies.find(x=>x.type===e.stage.regionalChallenge.enemyType);
      if(boss)return boss;
      e.advanceTurn(chooseCommand(e,null,'custom'));
    }
    assert.fail('boss encounter not reached '+e.stage.id);
  }
  const record=id=>state.data.regionalChallengeRecords?.[id];
  const locked=id=>assert.throws(()=>new BattleEngine(id),{code:'REGIONAL_CHALLENGE_LOCKED'});
  for(let n=1;n<=48;n++){
    fresh();
    const cid='ch'+n,ch=CHAPTERS.find(c=>c.id===cid),final=finalStageOf(ch),defs=regionalChallengesForChapter(n);
    const [warden,vault,sovereign]=defs;
    for(const d of defs)locked(d.id);
    assert.equal(state.data.regionalChallengeRecords,undefined);
    state.recordStageResult(final.id,true);
    state.data.trailJournal={[cid]:{clues:3,marks:1,seen:63,last:0,lootMask:63,forgeMask:7,rewardMask:15}};
    locked(warden.id);
    state.data.trailJournal[cid].marks=3;
    assert.ok(regionalChallengeUnlocked(warden,ch,state.data));
    locked(vault.id);locked(sovereign.id);
    for(const [i,d] of defs.entries()){
      if(i===1){locked(d.id);state.data.trailJournal[cid].marks=7;}
      if(i===2){
        locked(d.id);
        state.data.regionalCommissions={[cid]:{events:{brook:'record',ridge:'map',sanctum:'preserve'}}};
      }
      const found=findStage(d.id),stage=found.stage;
      assert.equal(found.chapter.id,cid);
      assert.equal(stage.branch,true);assert.equal(nextStageAfter(stage),null);
      assert.ok(stage.waves.every(w=>ENEMY_TYPES[w.type]),d.id);
      assert.equal(stage.waves.at(-1).type,d.enemyType);
      assert.ok(stage.recLevel>=final.recLevel);
      const old=ENEMY_TYPES[n===1?'boss_orcking':cid+'_boss'],newEnemy=ENEMY_TYPES[d.enemyType];
      assert.ok(newEnemy.hp>old.hp&&newEnemy.atk>old.atk,d.id+" "+JSON.stringify([old.hp,old.atk,newEnemy.hp,newEnemy.atk]));
      assert.ok(Object.values(getItem(d.item.id).stats).every(v=>Number.isFinite(v)&&v>=0));
      assert.ok(!oldIds.has(d.enemyType));
      assert.equal(bossEncounterProfile(d.enemyType).id,d.profile.id);
      if(i===1)assert.ok(stage.waves.length>=5);
      if(n===1){
        const fail=new BattleEngine(d.id);
        fail._finishBattle(true,false);assert.equal(fail.finalResult.cleared,false);
        assert.equal(state.isStageCleared(d.id),false);assert.equal(record(d.id),undefined);
        assert.ok(!fail.finalResult.regionalChallengeResult);
        const retreat=new BattleEngine(d.id);
        encounterBoss(retreat);retreat.forceRetreat();
        assert.equal(state.isStageCleared(d.id),false);assert.equal(record(d.id),undefined);
        assert.ok(!retreat.finalResult.regionalChallengeResult);
      }
      const e=new BattleEngine(d.id,null,{hunt:true,trailChoice:'sanctum'});
      assert.ok(!e.stage.hunt&&!e.trailPath);
      const boss=encounterBoss(e);
      assert.equal(boss.type,d.enemyType);assert.equal(boss.name,d.bossName);
      assert.equal(boss.combat3Encounter.profile.id,d.profile.id);
      assert.ok(e.aliveEnemies.some(x=>x.combat3EncounterMinion));
      // Exercise the actual boss AI at every HP threshold, not only its data.
      for(const p of d.profile.phases){
        boss.hp=Math.max(1,Math.floor(boss.maxHp*(p.ratio-.015)));
        const prev=boss.combat3Encounter.nextPhase;
        e.performEnemyTurn(boss);
        assert.equal(boss.combat3Encounter.nextPhase,prev+1,d.id);phases++;
      }
      const before=state.data.manastone;
      const result=advance(e),r=result.regionalChallengeResult;
      assert.ok(r?.first,d.id);assert.equal(r.id,d.id);assert.equal(r.stones,d.firstStones);
      assert.ok(state.data.manastone>=before+d.firstStones);
      assert.equal(baseItemId(r.itemId),d.item.id,d.id);
      assert.ok(result.items.includes(r.itemId));
      assert.ok(state.data.inventory[r.itemId]>0);
      assert.ok(state.equipmentInstance(r.itemId),r.itemId);
      assert.equal(record(d.id).clears,1);assert.equal(record(d.id).itemFound,true);
      assert.ok(state.isStageCleared(d.id));assert.ok(state.data.monsterCodex[d.enemyType]?.kills>=1);
      assert.equal(state.codexSummary().maxPoints,maxPoints);
      const paid=state.data.manastone;e._finishBattle(true,false);
      assert.equal(state.data.manastone,paid);assert.equal(record(d.id).clears,1);
      state.data=state._load();
      assert.ok(state.isStageCleared(d.id));assert.ok(record(d.id).itemFound);
      assert.ok(state.data.inventory[r.itemId]>0);items.add(d.item.id);clears++;
      // Test both the no-drop and repeat-drop outcomes through actual clear.
      if(i===0||n===1){
        const retry=new BattleEngine(d.id),grant=retry._grantRegionalChallengeClear;
        retry._grantRegionalChallengeClear=function(){return grant.call(this,()=>.999);};
        const again=advance(retry).regionalChallengeResult;
        assert.equal(again.first,false);assert.equal(again.itemId,null);assert.equal(again.stones,d.repeatStones);
        assert.equal(record(d.id).clears,2);
        if(n===1){
          const second=new BattleEngine(d.id);
          second._grantRegionalChallengeClear=function(){return grant.call(this,()=>0);};
          const repeat=advance(second).regionalChallengeResult;
          assert.equal(baseItemId(repeat.itemId),d.item.id);assert.equal(record(d.id).clears,3);
        }
      }
    }
    const trail=state.data.trailJournal[cid];
    assert.equal(trail.lootMask,63);assert.equal(trail.forgeMask,7);assert.equal(trail.rewardMask,15);assert.equal(trail.marks,7);
  }
  assert.equal(clears,144);assert.equal(items.size,144);assert.equal(phases,288);
  // Functional UI check: locked final names hidden; first available button
  // routes through the same existing stage confirmation callback.
  fresh();
  const ch=CHAPTERS.find(c=>c.id==='ch1');
  state.recordStageResult(finalStageOf(ch).id,true);
  state.data.trailJournal={ch1:{clues:3,marks:3,seen:63,last:0}};
  const built=[];
  document.createElement=tag=>{
    const el={...fakeEl(),tag,children:[],listeners:{},appendChild(child){this.children.push(child)},addEventListener(type,fn){this.listeners[type]=fn}};
    built.push(el);return el;
  };
  const host=document.createElement('section');let selected=null;
  renderRegionalChallengeBoard(host,ch,s=>{selected=s;});
  assert.ok(built.some(el=>el.id==='regionalChallengeBoard'));
  const buttons=built.filter(el=>el.tag==='button');
  assert.equal(buttons.length,1);
  buttons[0].listeners.click();
  assert.equal(selected.id,'regional-challenge-1-warden');
  assert.ok(!built.some(el=>el.textContent.includes(regionalChallengesForChapter(1)[2].name)));
  console.log('Regional challenge checks passed: 48 chapters, 144 boss clears, 144 equipment rewards, 288 phase transitions, replay/locks/reload and UI');
  process.exit();
}
if(process.argv.includes('--projects')){
  const {bindProjectPanel}=await import('../js/patches/settlementUi.js');
  const {renderResult}=await import('../js/screens/result.js');
  const keys=['wood','ore','hide','veilstone'];
  const options=state.constructionOptions();
  assert.equal(options.length,9);
  assert.equal(state.pinnedConstruction(),null);
  for(const b of options){
    state.data=JSON.parse(initial);
    assert.equal(state.pinConstruction(b.id,b.max+1),false);
    assert.ok(state.pinConstruction(b.id,b.max));
    const plan=state.pinnedConstruction();
    assert.equal(plan.next.id,'hall');
    assert.equal(plan.steps,b.max*(b.facility?3:b.id==='hall'?1:2));
    state.data.settlementMaterials={...plan.cost};
    for(let i=0;i<plan.steps;i++){
      const {next,ready}=state.pinnedConstruction();
      assert.ok(ready,b.id+' '+i);
      const done=next.facility?state.upgradeRanchFacility(next.id):state.upgradeSettlement(next.id);
      assert.ok(done.ok,next.id+' '+next.level);
    }
    assert.equal(state.pinnedConstruction().next,null);
    for(const k of keys)assert.equal(state.data.settlementMaterials[k],0,k);
    assert.deepEqual(state.projectTrades(),[]);
  }
  state.data=JSON.parse(initial);
  Object.assign(state.data.settlementBuildings,{hall:13,market:4,ranch:12});
  const cost=state.constructionPlan('ranch',13).cost;
  const stock=state.data.settlementMaterials={...cost,veilstone:cost.veilstone-32,hide:cost.hide+120*32+1};
  assert.ok(state.pinConstruction('ranch',13));
  assert.deepEqual(state.projectTrades(),[]);
  state.data.settlementBuildings.market=5;
  const [quote]=state.projectTrades();
  assert.equal(quote.max,32);assert.equal(quote.rate,120);
  for(const qty of [0,-1,1.5,Infinity,NaN,33,'1']){
    assert.equal(state.exchangeForProject(quote,qty),false);
  }
  assert.equal(state.exchangeForProject({...quote,rate:1},1),false);
  stock.hide-=2;
  assert.equal(state.exchangeForProject(quote,32),false);
  stock.hide+=2;
  assert.equal(stock.veilstone,cost.veilstone-32);
  // Check visible quantities and preview without launching a browser.
  const fields=new Map();
  function field(id){
    const el={...fakeEl(),value:'',events:{},replaceChildren(){this.value='';},appendChild(o){if(!this.value)this.value=o.value;},
      insertAdjacentHTML(_,html){this.innerHTML+=html;},addEventListener(k,f){this.events[k]=f;}};
    fields.set(id,el);return el;
  }
  bindProjectPanel({querySelector:id=>fields.get(id)||field(id)});
  assert.equal(fields.get('#projectQty').max,'32');
  fields.get('#projectMax').events.click();
  assert.match(fields.get('#projectExchange').textContent,/魔獣皮 3840 を 境界石 32/);
  renderResult({cleared:true,items:[],goldGained:0,expGained:0});
  assert.match(document.getElementById('resultStats').textContent,/牧舎 Lv.13.*境界石 32/);
  assert.ok(state.exchangeForProject(quote,32));
  assert.equal(state.exchangeForProject(quote,1),false);
  assert.equal(stock.hide,cost.hide+1);
  assert.equal(stock.veilstone,cost.veilstone);
  state.save();state.data=state._load();
  assert.equal(state.pinnedConstruction().ready,true);
  assert.equal(state.pinnedConstruction().delta.hide,-3840);
  assert.ok(state.upgradeSettlement('ranch').ok);
  assert.equal(state.pinnedConstruction().next,null);
  assert.ok(state.pinConstruction(null));
  assert.equal(state.pinnedConstruction(),null);
  state.data=JSON.parse(initial);
  Object.assign(state.data.settlementBuildings,{hall:2,market:1});
  state.data.settlementMaterials.wood=1000;
  state.pinConstruction('inn',1);
  const offer=state.projectTrades().find(x=>x.from==='wood'&&x.to==='ore');
  assert.ok(state.exchangeForProject(offer,1));
  assert.equal(state.data.settlementMaterials.wood,997);
  assert.equal(state.data.settlementMaterials.ore,1);
  state.pinConstruction('ranch',1);
  assert.equal(state.exchangeForProject(offer,1),false);
  console.log('Projects: 9 facilities, exact costs, trades, preview, stale quotes and saves passed');
  process.exit();
}
if(process.argv.includes('--ranch')){
  const {COMPANION_SPECIES,companionTraitEffect}=await import('../js/data/companions.js');
  const {VALE_CROSSES,breedingSpecies}=await import('../js/data/companionBreeding.js');
  const {unlockedCompanionSkills}=await import('../js/data/companionSkills.js');
  const fresh=()=>{
    state.data=JSON.parse(initial);
    state.data.gold=1000000;state.data.manastone=5000;
    state.data.settlementBuildings.ranch=10;
    state.data.ranchFacilities.incubator=1;
    state.data.ranchFacilities.training=5;
  };
  fresh();
  assert.equal(state.ranchCapacity(),150);
  assert.equal(Object.keys(VALE_CROSSES).length,12);
  assert.equal(state.crossGuide().filter(r=>!r.regionalChapter).length,24);
  assert.equal(state.crossGuide().length,120);
  const parents=new Map();
  for(const {parents:pair,child} of state.crossGuide()){
    if(Object.values(VALE_CROSSES).some(def=>def.id===child))continue;
    for(const id of [...pair,child])assert.ok(COMPANION_SPECIES[id],id);
    assert.equal(breedingSpecies(...pair),child);
  }
  function obtain(id){
    if(!parents.has(id))parents.set(id,state.createCompanion(id,{rarity:'rare',nature:'balanced'}));
    return parents.get(id);
  }
  for(const [key,def] of Object.entries(VALE_CROSSES)){
    const [x,y]=key.split('+');
    const a=obtain(x),b=obtain(y);
    assert.equal(breedingSpecies(y,x),def.id);
    assert.ok(def.traits.every(companionTraitEffect));
    assert.equal(unlockedCompanionSkills(def,100).length,2);
    const before=JSON.stringify(state.data);
    const plan=state.previewCross(b,a);
    assert.deepEqual(plan.children,[def.id]);
    assert.equal(JSON.stringify(state.data),before);
    const gold=state.data.gold,stone=state.data.manastone;
    const direct=state.breedCompanions(a,b,()=>.25);
    assert.equal(direct.speciesId,def.id);
    assert.equal(direct.generation,plan.generation);
    assert.deepEqual(direct.child.instance.parents,[a,b]);
    assert.ok(state.getCompanion(a)&&state.getCompanion(b));
    assert.equal(state.data.gold,gold-12000);
    assert.equal(state.data.manastone,stone-18);
    parents.set(def.id,direct.childId);
    const egg=state.createBreedingEgg(b,a,()=>.25);
    assert.equal(egg.speciesId,def.id);
    const hatched=state.hatchRanchEgg(egg.eggId);
    assert.equal(hatched.child.species.id,def.id);
    assert.equal(hatched.child.instance.generation,direct.generation);
    assert.deepEqual(hatched.child.instance.inheritedTraits,egg.inheritedTraits);
    assert.ok(egg.inheritedTraits.every(t=>plan.traits.includes(t)));
    assert.equal(state.ranchResearch(def.id).recruited,2);
    assert.equal(state.hatchRanchEgg(egg.eggId).ok,false);
    const inst=state.data.companionInstances[hatched.childId];
    inst.level=35;
    state.setCompanionSlot(0,hatched.childId);
    const fight=new BattleEngine('1-1');
    if(!fight.aliveEnemies.length)fight.beginNextEncounter();
    for(const enemy of fight.aliveEnemies)enemy.hp=enemy.maxHp=1e8;
    const turn=fight.advanceTurn({type:'attack',targetId:fight.aliveEnemies[0].id});
    assert.ok(turn.events.some(e=>e.result?.companion),def.id);
  }
  for(const id of ['lunar_kirin','dawn_drake'])assert.equal(state.getCompanion(parents.get(id)).instance.generation,3);
  assert.equal(state.ranchMentorSlots(),3);
  // Exercise the guide controls with an isolated DOM double.
  const {installBreedingPanel}=await import('../js/patches/companion3Breeding.js');
  const lookup=document.getElementById,make=document.createElement;
  function node(){
    const events={};
    return {...fakeEl(),children:[],value:'',
      appendChild(child){this.children.push(child);},
      replaceChildren(){this.children=[];},
      addEventListener(key,fn){events[key]=fn;},
      fire(key){events[key]();}};
  }
  const root=node(),nodes=new Map();
  const byKey=k=>{if(!nodes.has(k))nodes.set(k,node());return nodes.get(k);};
  document.getElementById=id=>id==='companionContent'?root:id==='companion3BreedingPanel'?null:lookup(id);
  document.createElement=()=>({...node(),querySelector:byKey});
  installBreedingPanel();
  const rows=byKey('#crossRows');
  assert.equal(rows.children.length,120);
  byKey('#crossFilter').value='regional';byKey('#crossFilter').fire('change');
  assert.equal(rows.children.length,96);
  byKey('#crossFilter').value='legacy';byKey('#crossFilter').fire('change');
  assert.equal(rows.children.length,24);
  byKey('#crossFilter').value='ready';byKey('#crossFilter').fire('change');
  const lunar=rows.children.find(r=>r.textContent.includes('月白の麒麟'));
  lunar.children[0].fire('click');
  assert.match(byKey('#crossPreview').textContent,/月白の麒麟（確定）/);
  assert.equal(byKey('#companionBreedBtn').disabled,false);
  byKey('#companionBreedA').value=byKey('#companionBreedB').value;
  byKey('#companionBreedA').fire('change');
  assert.ok(byKey('#companionBreedBtn').disabled && byKey('#crossEgg').disabled);
  document.getElementById=lookup;document.createElement=make;
  const trainee=parents.get('dew_wing');
  assert.ok(state.setRanchTrainee(0,trainee));
  assert.equal(state.setRanchTrainee(1,trainee),false);
  assert.equal(state.setRanchTrainee(1,state.activeCompanionId()),false);
  // Individual EXP traits are applied after distributing the common award.
  const gain=state.gainCompanionExp;
  const base=new Map();
  state.gainCompanionExp=function(amount,id){
    base.set(id,amount);
    return gain.call(this,amount,id);
  };
  try{
    for(const bonusOnReserve of [false,true]){
      const active=state.activeCompanionId();
      state.data.companionInstances[active].rareTrait=bonusOnReserve?null:'learner';
      state.data.companionInstances[trainee].rareTrait=bonusOnReserve?'learner':null;
      base.clear();
      const awards=state.gainPartyCompanionExp(400);
      const share=Math.floor(base.get(active)*.25);
      assert.ok(share>0);
      assert.equal(base.get(trainee),share);
      assert.equal(awards.find(a=>a.id===trainee).gained,Math.round(share*(bonusOnReserve?1.08:1)));
      assert.equal(awards.find(a=>a.id===active).gained,Math.round(base.get(active)*(bonusOnReserve?1:1.08)));
    }
  }finally{state.gainCompanionExp=gain;}
  state.save();state.data=state._load();
  assert.equal(state.ranchTrainees()[0],trainee);
  assert.equal(state.getCompanion(parents.get('lunar_kirin')).instance.generation,3);
  assert.equal(state.crossGuide().filter(r=>r.seen&&parents.has(r.child)).length,14);
  state.setCompanionSlot(1,trainee);
  assert.equal(state.gainPartyCompanionExp(400).filter(a=>a.id===trainee).length,1);
  fresh();
  state.data.settlementBuildings.ranch=0;
  const other=state.createCompanion('goblin');
  while(state.ranchHasSpace())state.createCompanion('slime');
  const gold=state.data.gold;
  assert.equal(state.breedCompanions(state.activeCompanionId(),other).reason,'full');
  assert.equal(state.data.gold,gold);
  const egg=state.createBreedingEgg(state.activeCompanionId(),other);
  assert.ok(egg.ok);
  assert.equal(state.hatchRanchEgg(egg.eggId).reason,'full');
  assert.ok(state.ranchEggList().some(e=>e.id===egg.eggId));
  console.log('Ranch: 12 new crosses, 2 lineages, eggs, combat, capacity, training and reload passed');
  process.exit();
}
if(process.argv.includes('--gear')){
  const {recentEquipmentIds,renderGearReview}=await import('../js/screens/equipment.js');
  const {focusEnhancement,renderBlacksmith}=await import('../js/screens/blacksmith.js');
  const {weaponSources}=await import('../js/screens/weaponCodex.js');
  const {weaponDropPoolForStage,bossWeaponForChapter}=await import('../js/data/weapons.js');
  const first=CHAPTERS[0].stages[0];
  for(const c of CHAPTERS){
    const w=bossWeaponForChapter(c.id);
    if(w)assert.ok(weaponSources(w.id).some(x=>c.stages.some(s=>s.id===x.stage&&s.boss)));
  }
  for(const d of weaponDropPoolForStage(first)){
    const list=weaponSources(d.itemId,id=>id===first.id);
    assert.deepEqual(list.map(x=>x.stage),[first.id]);
  }
  state.data.gold=100000;state.data.weaponEssence=10000;
  const base='wp_sword_n',start=state.data.nextInstanceSeq;
  state.addItem(base,6);
  const [target,a,b,c,locked,fav]=Array.from({length:6},(_,i)=>base+'#'+(start+i));
  assert.deepEqual(recentEquipmentIds(2),[fav,locked]);
  state.toggleItemLocked(locked);state.toggleItemFavorite(fav);
  assert.deepEqual(state.enhanceMaterialCandidates(target).sort(),[a,b,c].sort());
  const q=state.enhanceQuote(target,2);
  assert.equal(q.copies,3);
  assert.equal(q.gold,state.enhanceCost(0)+state.enhanceCost(1));
  assert.equal(state.enhanceQuote(target,11),null);
  assert.equal(state.enhanceQuote(base+'#999999',1),null);
  for(const ids of [[a,a,c],[a,b,locked],[a,b,fav],[target,b,c],[a,b]]){
    const before=JSON.stringify(state.data);
    assert.equal(state.applyEnhancement(target,0,2,ids),false);
    assert.equal(JSON.stringify(state.data),before);
  }
  const gold=state.data.gold;
  state.data.gold=q.gold-1;
  assert.equal(state.applyEnhancement(target,0,2,[a,b,c]),false);
  state.data.gold=gold;
  const oldEssence=state.data.weaponEssence;
  state.data.weaponEssence=q.essence-1;
  assert.equal(state.applyEnhancement(target,0,2),false);
  assert.equal(state.data.gold,gold);
  state.data.weaponEssence=oldEssence;
  state.toggleItemLocked(b);
  assert.equal(state.applyEnhancement(target,0,2,[a,b,c]),false);
  assert.equal(state.data.gold,gold);
  state.toggleItemLocked(b);
  assert.ok(state.applyEnhancement(target,0,2,[a,b,c]));
  assert.equal(state.data.gold,gold-q.gold);
  for(const id of [a,b,c])assert.ok(!state.data.inventory[id]&&!state.data.weaponInstances[id]);
  for(const id of [target,locked,fav])assert.equal(state.data.inventory[id],1);
  assert.equal(state.applyEnhancement(target,0,2),false);
  // Minimal select/checkbox behaviour for the linked UI, without browser layout.
  function element(tag){
    const children=[],listeners={};
    return {...fakeEl(),tag,children,options:children,
      append(...nodes){children.push(...nodes);},appendChild(node){children.push(node);},
      replaceChildren(...nodes){children.splice(0,children.length,...nodes);},
      addEventListener(type,fn){listeners[type]=fn;},fire(type){listeners[type]();},
      get value(){return tag==='select'?(children.find(x=>x.selected)||children[0])?.value||'':this._value||'';},
      set value(v){this._value=v;},
    };
  }
  const walk=n=>[n,...(n.children||[]).flatMap(walk)];
  document.createElement=element;
  const host=element('div');
  renderGearReview(host,[target,fav]);
  const button=label=>walk(host).find(n=>n.tag==='button'&&n.textContent===label);
  button('ロック').fire('click');assert.ok(state.isItemLocked(target));
  button('武器に装備').fire('click');
  assert.equal(state.data.equipped.weapon,target);
  const content=element('div');
  els.set('blacksmithContent',content);
  focusEnhancement(target);renderBlacksmith();
  const selectors=walk(content).filter(n=>n.tag==='select');
  assert.equal(selectors[0].value,target);
  assert.equal(selectors[1].options.length,8);
  selectors[1].options[2].selected=true;selectors[1].fire('change');
  const batch=state.enhanceQuote(target,3),essence=state.data.weaponEssence;
  const pay=walk(content).find(n=>n.tag==='button'&&n.textContent.startsWith('欠片 '));
  assert.ok(!pay.disabled);
  pay.fire('click');
  assert.equal(state.weaponEnhanceLevel(target),5);
  assert.equal(state.data.weaponEssence,essence-batch.essence);
  assert.equal(state.data.gold,gold-q.gold-batch.gold);
  state.save();state.data=state._load();
  assert.equal(state.weaponEnhanceLevel(target),5);
  assert.ok(state.isItemLocked(target));
  state.data=JSON.parse(initial);
  state.data.gold=1000;state.data.equipped.weapon=null;state.data.inventory={[base]:3};
  assert.equal(state.enhanceMaterialCandidates(base).length,2);
  assert.ok(state.enhanceWeapon(base));
  assert.equal(state.data.inventory[base],2);
  assert.equal(state.enhanceWeapon(base),false);
  console.log('Gear review, drop guide, material selection, batch forge and reload passed');
  process.exit();
}
if(process.argv.includes('--careers')){
  const {CAREERS,allJobs,getJob}=await import('../js/data/jobsPhase8.js');
  const {renderJobs}=await import('../js/screens/jobs.js');
  const roster=allJobs();
  const reset=()=>{state.data=JSON.parse(initial);};
  const master=id=>{
    assert.ok(state.changeJob(id).ok,id);
    for(let i=0;i<80&&!state.isMastered(id);i++)state.gainExp(20000);
    assert.ok(state.isMastered(id),id);
  };
  assert.equal(roster.length,19);
  assert.equal(roster.filter(j=>state.canSwitchTo(j.id)).length,6);
  renderJobs();
  const panel=document.getElementById('jobTiers');
  assert.equal(panel.innerHTML.match(/data-job-switch=/g).length,19);
  assert.ok(!panel.innerHTML.includes('旧職の記録'));
  assert.equal(state.changeJob('merchant').ok,false);
  assert.equal(state.changeJob('fusion_warrior_merchant').ok,false);
  assert.equal(state.changeJob('hero').ok,false);
  for(const [base,a,b] of CAREERS){
    reset();
    assert.ok(!state.canSwitchTo(a)&&!state.canSwitchTo(b));
    master(base);
    for(const id of [a,b]){
      assert.ok(state.canSwitchTo(id),id);
      master(id);
      const routes=state.job3SpecializationStatus(id);
      assert.equal(routes.length,2);
      assert.ok(state.setJob3Specialization(id,routes[1].id));
      assert.equal(state.job3ActiveNodes().length,3);
      state.save();state.data=state._load();
      assert.equal(state.currentJob.name,getJob(id).name);
      assert.equal(state.job3SelectedRoute(id),routes[1].id);
    }
    assert.ok(!state.canSwitchTo('hero'));
  }
  reset();
  for(const [base,a] of CAREERS.slice(0,3)){master(base);master(a);}
  assert.ok(state.changeJob('hero').ok);
  reset();
  for(const j of roster){
    state.data.mastered=CAREERS.flat();
    assert.ok(state.changeJob(j.id).ok);
    const e=new BattleEngine('1-1');
    assert.equal(e.job.name,j.name);
    assert.ok(Number.isFinite(e.player.hp)&&e.player.hp>0);
    for(const w of j.weapons||[j.weapon]){
      assert.ok(state.canUseWeaponType(w)&&state.hasWeaponAffinity(w),j.id+' '+w);
    }
    if(j.id==='priest'){
      if(!e.aliveEnemies.length)e.beginNextEncounter();
      assert.ok(e.availableSpells().some(t=>t.id==='priest_light'));
      e.player.atk=100;e.player.mag=10;e.weaponType='rod';
      assert.equal(e.techniqueStat({magic:true}),37);
      e.weaponType='sword';
      assert.equal(e.techniqueStat({magic:true}),10);
      const previous=state.data.equipped.weapon;state.data.equipped.weapon=null;
      e.weaponType=null;e.player.atk=e.player.mag;
      assert.equal(chooseCommand(e).techId,'priest_light');
      state.data.equipped.weapon=previous;
    }
    if(j.id==='treasurehunter'){
      if(!e.aliveEnemies.length)e.beginNextEncounter();
      e.player.mp=e.player.maxMp=100;
      assert.equal(chooseCommand(e).techId,'thief_dark_slash');
    }
    if(j.id==='battlemaster'){
      const normal=e._effectiveAtk();
      e.player.hp=1;
      assert.ok(e._effectiveAtk()>normal);
    }
    if(j.id==='spiritking'){
      e.round=3;
      if(!e.aliveEnemies.length)e.beginNextEncounter();
      for(const enemy of e.aliveEnemies)enemy.maxHp=enemy.hp=1e9;
      const out=e.advanceTurn({type:'attack',targetId:e.aliveEnemies[0].id});
      assert.equal(out.events.filter(x=>x.result?.name==='精霊召喚・星の矢').length,1);
      assert.ok(e.aliveEnemies.some(x=>x.vulnerable?.turnsLeft===3));
    }
  }
  reset();
  state.data.jobs.merchant={level:57,exp:31};
  state.data.mastered.push('merchant');
  state.data.currentJobId='merchant';
  state.save();state.data=state._load();
  renderJobs();
  assert.ok(panel.innerHTML.includes('旧職の記録'));
  assert.ok(state.changeJob('warrior').ok&&state.changeJob('merchant').ok);
  assert.equal(state.currentLevel,57);assert.equal(state.currentExp,31);
  reset();
  assert.equal(state.chooseLifeSkill('merchant'),false);
  state.data.settlementBuildings.hall=10;
  state.data.settlementBuildings.market=5;
  const base=state.settlementEffect('goldMult');
  assert.ok(state.chooseLifeSkill('merchant'));
  assert.equal(state.settlementEffect('goldMult'),base+0.04);
  state.save();state.data=state._load();
  assert.equal(state.settlementEffect('goldMult'),base+0.04);
  assert.ok(state.chooseLifeSkill('craftsman'));
  assert.equal(state.settlementEffect('goldMult'),base);
  assert.equal(state.lifeSkills().filter(t=>t.active).length,1);
  assert.ok(state.chooseLifeSkill(null));
  console.log('Careers: 19 playable, 12 promotions, Hero, legacy switching, trade and save checks passed');
  process.exit();
}
if(process.argv.includes('--smoke')){
  const {TextBattleScreen}=await import('../js/screens/textBattle.js');
  const {stageFromCard}=await import('../js/patches/finalIntegrationUi.js');
  const {HUNT_LAYER}=await import('../js/data/balance.js');
  Math.random=()=>.5;
  const screen=new TextBattleScreen();
  screen._render=()=>{};
  screen.start('1-1',()=>{},null,{hunt:true,dropMult:2,huntEliteChance:.3,cursed:true});
  assert.equal(screen.engine.stage.hunt,true);
  assert.equal(screen.engine.stage.cursed,true);
  assert.equal(screen.engine.stage.dropMult,2*HUNT_LAYER.CURSED_DROP_BONUS);
  const normal=new BattleEngine('1-1');
  assert.ok(!normal.stage.hunt);
  for(let i=0;i<100&&!normal.over;i++){
    if (!normal.aliveEnemies.length) normal.beginNextEncounter();
    normal.advanceTurn(chooseCommand(normal));
  }
  assert.ok(normal.finalResult?.cleared);
  const replay=new BattleEngine('1-1')._spawnEnemy('grunt');
  assert.ok(replay.maxHp>normal.enemies[0].maxHp);
  for(const chapter of CHAPTERS.filter(ch=>/^ch\d+$/.test(ch.id))){
    for (const stage of chapter.stages) {
      const card={dataset:{stageId:stage.id},querySelector:()=>({textContent:stage.name})};
      assert.equal(stageFromCard(card)?.id,stage.id);
      card.dataset.stageState='locked';
      assert.equal(stageFromCard(card),null);
    }
  }
  for(const id of ['39-7','39-8','39-B','43-1']){
    const stage=CHAPTERS.flatMap(c=>c.stages).find(s=>s.id===id);
    assert.equal(stageFromCard({querySelector:()=>({textContent:stage.name})})?.id,id);
  }
  state.addSettlementMaterials({wood:200,hide:200,ore:200,veilstone:100});
  assert.ok(state.upgradeSettlement('hall').ok);
  assert.ok(state.upgradeSettlement('ranch').ok);
  const capacity=state.ranchCapacity();
  state.save();
  state.data=state._load();
  assert.equal(state.settlementLevel('ranch'),1);
  assert.equal(state.ranchCapacity(),capacity);
  assert.ok(state.isStageCleared('1-1'));
  const {storyHealing}=await import('../js/data/enemyStoryHealing.js');
  const target={hp:10,maxHp:100};
  const story={stage:{id:'10-4'},chapter:{id:'ch10'}};
  assert.equal(storyHealing(story,target,60),60);
  assert.equal(storyHealing(story,target,60),15);
  assert.equal(storyHealing(story,target,60),0);
  assert.equal(storyHealing({...story,worldTier:{rank:1}},target,60),60);
  assert.equal(storyHealing({...story,stage:{...story.stage,hunt:true}},target,60),60);
  const {allItems}=await import('../js/data/equipment.js');
  const named=allItems().filter(i=>/^ch3[345]_named/.test(i.id));
  assert.ok(named.length>=5 && named.every(i=>i.effects?.every(e=>e?.kind)));
  assert.equal(state.progression3OuterStory.max,24800);
  for(const chapter of CHAPTERS.filter(c=>c.num>=37 && /^ch\d+$/.test(c.id))){
    assert.ok(chapter.stages[0].rewards.exp>1000000,chapter.id);
  }
  const stones=[];
  for(let run=0;run<2;run++){
    const before=state.data.settlementMaterials.veilstone;
    const e=new BattleEngine('48-8');
    e.player.hp=e.player.maxHp=e.player.atk=e.player.mag=1e12;
    for(let i=0;i<400&&!e.over;i++){
      if(!e.aliveEnemies.length)e.beginNextEncounter();
      e.advanceTurn(chooseCommand(e));
    }
    assert.ok(e.finalResult?.cleared);
    const delta=state.data.settlementMaterials.veilstone-before;
    assert.equal(delta,e.finalResult.settlementMaterials.veilstone);
    stones.push(delta-(e.finalResult.killMaterials?.veilstone||0));
  }
  assert.deepEqual(stones,[Math.round(17*state.settlementEffect('materialMult')),Math.round(3*state.settlementEffect('materialMult'))]);
  assert.equal(state.bossOrders().find(o=>o.stage==='48-8').left,1);
  assert.equal(state.fulfillBossOrder('48-8'),false); // locked
  state.data.settlementBuildings.hall=10;
  state.data.settlementMaterials={wood:300,ore:150,hide:599,veilstone:7};
  assert.equal(state.fulfillBossOrder('48-8'),false);
  assert.equal(state.fulfillBossOrder('missing'),false);
  state.data.settlementMaterials.hide++;
  state.save();
  state.data=state._load();
  const {renderMarket}=await import('../js/patches/settlementMarketUi.js');
  const lookup=document.getElementById;
  let submit;
  const panel={...fakeEl(),innerHTML:'',querySelectorAll:sel=>sel==='[data-boss-order]'?
    [{dataset:{bossOrder:'48-8'},addEventListener:(ev,fn)=>{submit=fn;}}]:[]};
  document.getElementById=id=>id==='settlementMarketContent'?panel:lookup(id);
  renderMarket();
  assert.equal((panel.innerHTML.match(/data-boss-order=/g)||[]).length,3);
  assert.ok(panel.innerHTML.includes('境界石 +12'));
  submit();
  document.getElementById=lookup;
  assert.deepEqual(state.data.settlementMaterials,{wood:0,ore:0,hide:0,veilstone:19});
  state.save();
  state.data=state._load();
  assert.equal(state.bossOrders().find(o=>o.stage==='48-8').left,0);
  assert.equal(state.fulfillBossOrder('48-8'),false);
  assert.equal(state.creditBossOrder('10-5'),false);
  const {gearStatMult}=await import('../js/data/chapters.js');
  assert.ok(Math.abs(gearStatMult('atk',31)/gearStatMult('atk',30)-1.245)<1e-8);
  const caster={player:{hp:100,maxHp:100,atk:100,mag:5},round:1,aliveEnemies:[{id:1}],
    availableSkills:()=>[{id:'cannon',magic:true,type:'damage',target:'enemy',power:6,selfBuff:{}}],
    availableSpells:()=>[],_probeTechnique:()=>({ok:true})};
  assert.equal(chooseCommand(caster).type,'attack');
  caster.round=3;
  assert.equal(chooseCommand(caster).techId,'cannon');
  const {storyCompanionPower,companionDamage}=await import('../js/patches/companionBattle.js');
  const finale={stage:{id:'48-8',recLevel:24800},chapter:{id:'ch48'}};
  const trained={atk:1000,level:20000,nature:'balanced',traits:[]};
  const child={...trained,generation:1};
  assert.equal(storyCompanionPower({...child,level:1},finale),1);
  assert.equal(storyCompanionPower(trained,finale),7);
  assert.equal(storyCompanionPower(child,finale),16);
  assert.equal(storyCompanionPower({...child,generation:100},finale),16);
  assert.equal(storyCompanionPower(child,{stage:{id:'20-8'},chapter:{id:'ch20'}}),1);
  assert.equal(storyCompanionPower(child,{...finale,worldTier:{rank:1}}),1);
  for(const flag of ['hunt','cursed','branch','isAbyss','isRift','sideLocation','arenaTraining','bounty','settlementDefenseIncidentId']){
    assert.equal(storyCompanionPower(child,{...finale,stage:{...finale.stage,[flag]:true}}),1);
  }
  assert.ok(companionDamage(child,{def:100},null,finale)>companionDamage(trained,{def:100},null,finale));
  console.log('Runtime checks passed');
  process.exit(0);
}
if(process.argv.includes('--sweep')){
  let passed=0;
  for(const chapter of CHAPTERS.filter(c=>/^(ch\d+$|gaiden_|side8?_)/.test(c.id))){
    for(const stage of chapter.stages){
      state.data=JSON.parse(initial);
      let n=733;
      Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
      const e=new BattleEngine(stage.id);
      e.player.hp=e.player.maxHp=e.player.atk=e.player.mag=1e10;
      for(let i=0;i<400&&!e.over;i++){
        if(!e.aliveEnemies.length)e.beginNextEncounter();
        e.advanceTurn(chooseCommand(e,null,'custom'));
      }
      assert.ok(e.finalResult?.cleared&&state.isStageCleared(stage.id),stage.id);
      passed++;
    }
  }
  console.log('Boosted story, side and bounty checks',passed);
  const machine=CHAPTERS.find(c=>c.id==='machine_world').stages.map(s=>s.id);
  const extra=[...machine,'abyss-1','abyss-10','abyss-100','raid-archeon',
    'secret-convergence-observatory','observedbranch-tree-sovereign-2',
    'observedbranch-tree-sovereign-boss','rift'];
  for (const id of extra) {
    state.data=JSON.parse(initial);
    const key=id==='rift'?state.addRiftKey(800):null;
    const e=new BattleEngine(key?'rift-'+key.id:id);
    e.player.hp=e.player.maxHp=e.player.atk=e.player.mag=1e12;
    for(let i=0;i<400&&!e.over;i++){
      if(!e.aliveEnemies.length)e.beginNextEncounter();
      e.advanceTurn(chooseCommand(e,null,'custom'));
    }
    assert.ok(e.finalResult?.cleared,id);
    if(key)assert.ok(!state.riftKeys().some(k=>k.id===key.id));
  }
  console.log('Boosted machine and generated stage checks',extra.length);
  process.exit(0);
}
for(const rounds of (process.env.ROUNDS||'0,3').split(',').map(Number)){
let stops={},runs=0;
for(let seed=1;seed<=Number(process.env.N||20);seed++){
  let n=seed;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
  state.data=JSON.parse(initial);
  let end='clear';
  story:for(const chapter of CHAPTERS.slice(0,Number(process.env.CH||3))){
    for(const goal of chapter.stages.filter(s=>!s.branch)){
      let plan=null,stage=goal;
      while(true){
        const seq=state.data.nextInstanceSeq;
        const e=new BattleEngine(stage.id);
        for(let i=0;i<400&&!e.over;i++){
          if(!e.aliveEnemies.length)e.beginNextEncounter();
          e.advanceTurn(chooseCommand(e,null,process.env.PLAN||'balanced'));
        }
        const r=e.finalResult;
        if(!r)throw Error('timeout '+stage.id);
        runs++;
        if(process.env.LOG)console.log(seed,stage.id,r.cleared,state.currentLevel,e.player.hp,e.player.maxHp,r.expGained,r.items?.length);
        if(process.env.EQUIP!=='0')handleGear(session(),r,seq,true,false);
        if(r.cleared&&stage===goal)break;
        plan=recoveryStep(plan,stage,chapter,r,rounds,id=>state.isStageCleared(id));
        if(!plan||plan.halt){end=stage===goal?goal.id:'farm-'+stage.id;break story;}
        stage=plan.action==='return'?goal:plan.farm;
      }
    }
  }
  stops[end]=(stops[end]||0)+1;
}
console.log({rounds,runs,stops});
}
process.exit();

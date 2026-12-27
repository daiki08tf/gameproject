import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SETTLEMENT_BUILDINGS, SETTLEMENT_ERAS} from '../js/data/settlement.js';
import {settlementVillageModel, VILLAGE_PLOTS, mountSettlementVillage} from '../js/patches/settlementVillageUi.js';
import {drawSettlementVillage, VILLAGE_WIDTH, VILLAGE_HEIGHT} from '../js/ui/settlementVillageArt.js';

function sourceState(levels={},gates={}){
  return {
    settlementLevel: id=>levels[id]??0,
    settlementResidentSummary:()=>({joined:3}),
    ranchCount:()=>2,
    settlementTavernUnlocked:()=>!!gates.tavern,
    settlementProductionUnlocked:()=>!!gates.production,
    settlementResearchUnlocked:()=>!!gates.research,
    save:()=>assert.fail('a presentation must never save'),
    upgradeSettlement:()=>assert.fail('a map tap must never upgrade'),
  };
}
test('Village growth follows all five canonical eras without moving the plots',()=>{
  const base=settlementVillageModel(sourceState());
  for(let i=0;i<SETTLEMENT_ERAS.length;i++){
    const level=SETTLEMENT_ERAS[i].minLevel;
    const live=settlementVillageModel(sourceState({hall:level,inn:0,market:Math.min(level,5),watch:Math.min(level,10),ranch:Math.min(level,15)}));
    assert.equal(live.era.id,SETTLEMENT_ERAS[i].id);
    assert.equal(live.eraIndex,i);
    assert.deepEqual(live.plots.map(p=>[p.id,p.x,p.y]),base.plots.map(p=>[p.id,p.x,p.y]));
    assert.equal(live.plots.find(p=>p.id==='inn').built,false);
    assert.equal(live.plots.find(p=>p.id==='inn').rank,0);
    assert.equal(live.plots.find(p=>p.id==='hall').rank,i===0?0:i+1);
  }
  assert.deepEqual(VILLAGE_PLOTS.filter(p=>p.core).map(p=>p.id).sort(),SETTLEMENT_BUILDINGS.map(p=>p.id).sort());
  assert.equal(new Set(VILLAGE_PLOTS.map(p=>p.id)).size,VILLAGE_PLOTS.length);
  for(const p of VILLAGE_PLOTS){
    assert.ok(p.x>20&&p.x<VILLAGE_WIDTH-20&&p.y>20&&p.y<VILLAGE_HEIGHT-18);
  }
});
test('Individual facility rank and unlock artwork derive from actual existing reads, not hall alone',()=>{
  const model=settlementVillageModel(sourceState({hall:20,inn:1,ranch:10,market:15,watch:5},{production:false,research:true,tavern:true}));
  const get=id=>model.plots.find(p=>p.id===id);
  assert.deepEqual(['hall','inn','ranch','market','watch'].map(id=>get(id).rank),[5,1,3,4,2]);
  assert.equal(get('production').built,false);
  assert.equal(get('research').built,true);
  assert.equal(get('tavern').built,true);
});
test('Pixel drawing is deterministic and changes with the real settlement state',()=>{
  const draw=model=>{const calls=[];const ctx={fillStyle:'',fillRect(x,y,w,h){calls.push([x,y,w,h,this.fillStyle]);}};
    drawSettlementVillage(ctx,model);assert.ok(calls.length>100);assert.ok(calls.every(c=>c.slice(0,4).every(Number.isInteger)));return calls;};
  const a=settlementVillageModel(sourceState()),b=settlementVillageModel(sourceState({hall:20,inn:20,market:20,ranch:20,watch:20},{tavern:true,production:true,research:true}));
  assert.deepEqual(draw(a),draw(a));
  assert.notDeepEqual(draw(a),draw(b));
});

// Exercise the actual event handlers using a minimal in-process DOM contract.
test('Every map entry delegates to the existing card or screen, never consumes resources',()=>{
  const calls=[],targets=new Map();
  class Element {
    constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.style={};this.attrs={};this.listeners={};this.classList={contains:x=>this.className?.split(' ').includes(x),add:x=>{this.className+=' '+x;}};this.isConnected=true;}
    setAttribute(k,v){this.attrs[k]=v;} addEventListener(k,f){this.listeners[k]=f;}
    append(...kids){this.children.push(...kids);} insertBefore(k){this.children.unshift(k);}
    get firstChild(){return this.children[0];} get firstElementChild(){return this.children[0];}
    click(){this.listeners.click?.();} focus(){calls.push(['focus',this]);} scrollIntoView(){calls.push(['scroll',this]);}
    closest(){return this.card;} getContext(){return null;}
    querySelector(sel){if(sel==='[data-settlement-village]')return this.children.find(x=>x.attrs['data-settlement-village']!==undefined)||null;return targets.get(sel)||null;}
  }
  const root=new Element('div'),buttons=new Map();
  root.ownerDocument={createElement:tag=>new Element(tag),getElementById:id=>buttons.get(id)};
  for(const id of ['base','life','expedition','defense'])targets.set('[data-settlement-tab="'+id+'"]',{click:()=>calls.push(['tab',id])});
  for(const b of SETTLEMENT_BUILDINGS){const button=new Element('button');button.className='settlement-upgrade';button.card=new Element('div');targets.set('.settlement-upgrade[data-building="'+b.id+'"]',button);}
  for(const p of VILLAGE_PLOTS.filter(p=>p.selector)){const card=new Element('details');targets.set(p.selector,card);}
  for(const p of VILLAGE_PLOTS.filter(p=>p.button))buttons.set(p.button,{click:()=>calls.push(['button',p.button])});
  for(const sel of ['[data-settlement-area]','[data-settlement-ranch3]','[data-regional-development]','[data-settlement-defense]'])targets.set(sel,new Element('details'));
  mountSettlementVillage(root,sourceState({hall:10,ranch:2}));
  mountSettlementVillage(root,sourceState({hall:10,ranch:2}));
  assert.equal(root.children.length,1);
  const map=root.firstChild,scene=map.children[1];
  assert.equal(scene.children.filter(c=>c.tagName==='BUTTON').length,VILLAGE_PLOTS.length);
  for(const p of VILLAGE_PLOTS){
    calls.length=0;scene.children.find(b=>b.dataset.villagePlot===p.id).click();
    if(p.button)assert.deepEqual(calls,[['button',p.button]]);
    else{assert.deepEqual(calls[0],['tab',p.tab||'base']);assert.equal(calls.at(-1)[0],'scroll');}
  }
  for(const b of map.children[2].children){calls.length=0;b.click();assert.equal(calls.at(-1)[0],'scroll');}
  assert.equal(targets.get('[data-settlement-tavern]').open,true);
});
test('The existing settlement renderer mounts the additive map, all tabs remain available, and no observer is installed by it',()=>{
  const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
  const ui=read('js/patches/settlementUi.js'),source=read('js/patches/settlementVillageUi.js'),compact=read('js/patches/settlementCompactUi.js');
  assert.match(ui,/content\.innerHTML=top\+projectPanel\(\)\+tavernPanel\(\)\+residentRoster\(\)\+areas;mountSettlementVillage\(content,state,hall\)/);
  assert.match(compact,/\['\[data-settlement-village\]', 'base'\]/);
  assert.doesNotMatch(source,/new MutationObserver|localStorage|\.save\(/);
});

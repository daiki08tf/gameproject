/* ============================================================
   Companion 3.0 — Breeding runtime / inherited traits / UI
   ============================================================ */
import { state } from '../state.js';
import {
  BREEDING_COST, BREEDING_RECIPES, breedingCostFor,
  breedingSpecies,
  inheritTalent,
  inheritNature,
  inheritRarity,
  inheritTraits,
} from '../data/companionBreeding.js';
import { getCompanionSpecies, COMPANION_NATURES, COMPANION_RARITY_LABEL } from '../data/companions.js';
import './companionFoundation.js';
import { renderMonsterRanch } from './monsterRanchUi.js';
import { getCompanionSkill } from '../data/companionSkills.js';

function ensureBreedingShape(){
  if(!Number.isFinite(state.data.companionBreedingCount)) state.data.companionBreedingCount=0;
}
ensureBreedingShape();

const previousGetCompanion=state.getCompanion.bind(state);
state.getCompanion=function companion3GetCompanion(instanceId){
  const c=previousGetCompanion(instanceId);
  if(!c)return c;
  const inherited=Array.isArray(c.instance.inheritedTraits)?c.instance.inheritedTraits.filter(Boolean):[];
  if(!inherited.length)return c;
  return {...c,species:{...c.species,traits:[...new Set([...(c.species.traits||[]),...inherited])]}};
};

state.companionBreedingCost=function companionBreedingCost(aId,bId){
  const a=this.data.companionInstances?.[aId],b=this.data.companionInstances?.[bId];
  return a&&b?breedingCostFor(a.baseSpeciesId||a.speciesId,b.baseSpeciesId||b.speciesId):{...BREEDING_COST};
};
state.canBreedCompanions=function canBreedCompanions(parentAId,parentBId){
  ensureBreedingShape();
  if(this.isRegionalExpeditionMember?.(parentAId)||this.isRegionalExpeditionMember?.(parentBId))return{ok:false,reason:"busy"};
  if(!parentAId||!parentBId||parentAId===parentBId)return{ok:false,reason:'parents'};
  const a=this.getCompanion(parentAId),b=this.getCompanion(parentBId);
  if(!a||!b)return{ok:false,reason:'missing'};
  if(this.ranchHasSpace?.()===false)return{ok:false,reason:'full'};
  const cost=this.companionBreedingCost(parentAId,parentBId);
  if(this.data.gold<cost.gold||this.data.manastone<cost.manastone)return{ok:false,reason:'cost',cost};
  return{ok:true,a,b,cost};
};
state.breedCompanions=function breedCompanions(parentAId,parentBId,rng=Math.random){
  const probe=this.canBreedCompanions(parentAId,parentBId);
  if(!probe.ok)return{ok:false,reason:probe.reason};
  const {a,b}=probe;
  const speciesId=breedingSpecies(a.instance.baseSpeciesId||a.instance.speciesId,b.instance.baseSpeciesId||b.instance.speciesId,rng);
  const generation=Math.max(Number(a.instance.generation)||0,Number(b.instance.generation)||0)+1;
  const talent=inheritTalent(a.instance.talent,b.instance.talent,rng);
  const nature=inheritNature(a.instance.nature,b.instance.nature,rng);
  const rarity=inheritRarity(a.instance.rarity,b.instance.rarity,rng);
  const inheritedTraits=inheritTraits(a,b,speciesId,rng);
  this.data.gold-=probe.cost.gold;
  this.data.manastone-=probe.cost.manastone;
  const childId=this.createCompanion(speciesId,{rarity,nature,talent,origin:'breeding'});
  const child=this.data.companionInstances[childId];
  child.generation=generation;
  child.parents=[parentAId,parentBId];
  child.inheritedTraits=inheritedTraits;
  child.bredAt=Date.now();
  if(getCompanionSpecies(speciesId)?.hybrid)this.recordRanchRecruit?.(speciesId);
  this.data.companionBreedingCount=(this.data.companionBreedingCount||0)+1;
  this.save();
  return{ok:true,childId,child:this.getCompanion(childId),speciesId,generation,inheritedTraits};
};

function esc(v){return String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');}
function optionHtml(c){
  const name=c.instance.nickname||c.species.name;
  return `<option value="${esc(c.id)}">${esc(name)} #${esc(c.id.split('#').pop())} Lv.${c.instance.level} / ${esc(COMPANION_RARITY_LABEL[c.instance.rarity]||c.instance.rarity)} / ${esc((COMPANION_NATURES[c.instance.nature]||{}).name||c.instance.nature)}</option>`;
}
const speciesOf=c=>c.instance.baseSpeciesId||c.instance.speciesId;
function recipes(){return [...BREEDING_RECIPES,...(state.unlockedStoryCrosses?.()||[])];}

state.crossGuide=function(){
  const owned=new Map();
  for(const c of this.companionList()){
    const key=speciesOf(c);
    if(!owned.has(key))owned.set(key,c.id);
  }
  return recipes().map(({parents,child})=>({
    parents,child,seen:!!this.data.companionCodex?.[child],regionalChapter:getCompanionSpecies(child)?.regionalHybrid?.chapter||null,
    ids:parents.map(id=>owned.get(id)||null),
    missing:parents.filter(id=>!owned.has(id))
  })).sort((a,b)=>a.missing.length-b.missing.length||Number(a.seen)-Number(b.seen));
};

state.previewCross=function(aId,bId){
  const a=this.data.companionInstances[aId],b=this.data.companionInstances[bId];
  if(!a||!b||aId===bId)return null;
  const p=a.baseSpeciesId||a.speciesId,q=b.baseSpeciesId||b.speciesId;
  const traits=inst=>[...(getCompanionSpecies(inst.speciesId)?.traits||[]),...(inst.inheritedTraits||[])];
  const match=recipes().find(r=>r.parents.includes(p)&&r.parents.includes(q)&&p!==q);
  const children=match?[match.child]:[...new Set([p,q])];
  return {children,generation:Math.max(a.generation||0,b.generation||0)+1,
    traits:[...new Set([...traits(a),...traits(b)])]
      .filter(t=>children.some(id=>!getCompanionSpecies(id)?.traits?.includes(t)))};
};

let notice='';
const speciesName=id=>getCompanionSpecies(id)?.name||id;
function installBreedingPanel(){
  const content=document.getElementById('companionContent');
  if(!content||document.getElementById('companion3BreedingPanel'))return;
  const list=state.companionList(),options=list.map(optionHtml).join('');
  const panel=document.createElement('div');
  panel.id='companion3BreedingPanel';panel.className='forge-card';
  const guide=state.crossGuide();
  const ready=guide.filter(r=>!r.missing.length);
  const style='display:block;width:100%;min-height:44px;font-size:16px;margin:6px 0';
  panel.innerHTML=`<div class="forge-card-name">配合</div>
    <div class="forge-card-sub">親は残ります。才能・性格・レアリティ・特性を継承。第21章以降の通常本編では配合した仲間に威力補正があります。世代を重ねても補正は同じです。</div>
    <div id="companionBreedMsg" role="status" class="forge-card-sub"></div>
    <details style="padding:10px 0"><summary style="cursor:pointer;padding:8px 0">配合図鑑　発見 ${guide.filter(r=>r.seen).length} / ${guide.length}　親が揃った組み合わせ ${ready.length}</summary>
      <select id="crossFilter" aria-label="配合図鑑の絞り込み" style="${style}"><option value="all">すべて</option><option value="ready">親が揃っている</option><option value="new">未発見</option><option value="one">あと1種</option><option value="regional">地域配合</option><option value="legacy">従来配合</option></select>
      <div id="crossRows" style="max-height:40vh;overflow:auto"></div>
    </details>
    <label>親A<select id="companionBreedA" style="${style}">${options}</select></label>
    <label>親B<select id="companionBreedB" style="${style}">${options}</select></label>
    <div id="crossPreview" class="forge-card-sub" style="white-space:pre-line;line-height:1.7"></div>
    <div id="crossCost" class="forge-card-sub"></div>
    <button id="companionBreedBtn" class="btn-highlight">配合する</button>
    <button id="crossEgg" class="btn-highlight">配合卵にする</button>`;
  content.appendChild(panel);
  const get=id=>panel.querySelector('#'+id);
  const a=get('companionBreedA'),b=get('companionBreedB'),btn=get('companionBreedBtn'),egg=get('crossEgg');
  const msg=get('companionBreedMsg'),preview=get('crossPreview'),filter=get('crossFilter'),rows=get('crossRows');
  msg.textContent=notice;notice='';
  if(list.length>1)b.selectedIndex=1;
  function update(){
    const plan=state.previewCross(a.value,b.value);
    btn.disabled=!plan||!state.canBreedCompanions(a.value,b.value).ok;
    egg.disabled=!plan||!state.canCreateBreedingEgg?.(a.value,b.value)?.ok;
    const lines=[];
    if(!plan)lines.push('異なる個体を2体選んでください。');
    else{
      lines.push('第'+plan.generation+'世代　'+plan.children.map(speciesName).join(' または ')+(plan.children.length===1?'（確定）':'（各50%）'));
      if(plan.children.length===1){
        const child=getCompanionSpecies(plan.children[0]);
        lines.push([child.roleName,...child.skills.map(t=>'Lv.'+t.level+' '+getCompanionSkill(t.id)?.name)].filter(Boolean).join(' ・ '));
        const signature=getCompanionSkill(child.skills.at(-1)?.id);
        if(signature?.desc)lines.push(signature.name+'　'+signature.desc);
      }
      if(plan.traits.length)lines.push('継承候補（最大2つ）　'+plan.traits.join('・'));
    }
    const cost=state.companionBreedingCost(a.value,b.value);
    get('crossCost').textContent='費用　'+cost.gold.toLocaleString()+' Gold ／ 魔石 '+cost.manastone;
    const gold=cost.gold-state.data.gold,stone=cost.manastone-state.data.manastone;
    if(gold>0||stone>0)lines.push('不足　'+[gold>0?gold+' Gold':'',stone>0?'魔石 '+stone:''].filter(Boolean).join(' ／ '));
    if(state.ranchHasSpace?.()===false)lines.push('牧場が満員です。空きを作るか、配合卵で保管できます。');
    if(!state.ranchFacilityLevel?.('incubator'))lines.push('配合卵は孵化場Lv.1で解放します。');
    preview.textContent=lines.join('\n');
  }
  function draw(){
    rows.replaceChildren();
    for(const r of guide){
      if((filter.value==='ready'&&r.missing.length)||(filter.value==='new'&&r.seen)||(filter.value==='one'&&r.missing.length!==1)||(filter.value==='regional'&&!r.regionalChapter)||(filter.value==='legacy'&&r.regionalChapter))continue;
      const row=document.createElement('div');
      row.style.cssText='border-top:1px solid #ffffff26;padding:10px 0;white-space:pre-line;font-size:13px;line-height:1.7';
      row.textContent=(r.seen?'発見済み　':'未発見　')+speciesName(r.child)+'\n'+r.parents.map(speciesName).join(' × ');
      if(r.missing.length){
        row.textContent+='\n必要　'+r.missing.map(id=>{
          const s=getCompanionSpecies(id);
          return speciesName(id)+(s?.hybrid?'（配合）':s?.regionName?'（'+s.regionName+'）':'');
        }).join('・');
      }else{
        const use=document.createElement('button');
        use.className='btn-highlight';use.textContent='親をセット';use.style.display='block';
        use.addEventListener('click',()=>{
          [a.value,b.value]=r.ids;panel.querySelector('details').open=false;update();
          a.scrollIntoView?.({block:'center'});
        });
        row.appendChild(use);
      }
      rows.appendChild(row);
    }
    if(!rows.children.length)rows.textContent='該当する組み合わせはありません。';
  }
  function breed(asEgg){
    const r=asEgg?state.createBreedingEgg(a.value,b.value):state.breedCompanions(a.value,b.value);
    if(!r.ok){msg.textContent='配合条件を確認してください。';update();return;}
    notice=speciesName(r.speciesId)+(asEgg?'の卵を預けました。':' が誕生！')+' 第'+r.generation+'世代'+
      (r.inheritedTraits?.length?' ／ 継承特性 '+r.inheritedTraits.join('・'):'');
    renderMonsterRanch();
  }
  a.addEventListener('change',update);b.addEventListener('change',update);
  filter.addEventListener('change',draw);btn.addEventListener('click',()=>breed(false));
  egg.addEventListener('click',()=>breed(true));draw();update();
}

if(typeof MutationObserver!=='undefined'){
  const observer=new MutationObserver(()=>installBreedingPanel());
  const root=document.getElementById('companionContent');if(root)observer.observe(root,{childList:true});
  installBreedingPanel();
}

export { installBreedingPanel };

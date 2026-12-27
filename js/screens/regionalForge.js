import { state } from '../state.js';
import { CHAPTERS } from '../data/stages.js';
import { RARITY } from '../data/equipment.js';
import { regionalCostText } from '../data/regionalForge.js';
import { SETTLEMENT_MATERIALS } from '../data/settlement.js';
import { Audio_ } from '../audio.js';
import { showToast } from '../patches/toastFeedback.js';

const costText=bundle=>regionalCostText(bundle,SETTLEMENT_MATERIALS);
let selectedChapter=null;
function line(host,text,tag='p'){
  const el=document.createElement(tag);
  el.className=tag==='strong'?'forge-card-name':'forge-card-sub';
  el.textContent=text;
  host.appendChild(el);
  return el;
}
function card(host){
  const el=document.createElement('div');
  el.className='forge-card';
  host.appendChild(el);
  return el;
}
function button(host,text,disabled,action){
  const btn=document.createElement('button');
  btn.className='forge-card-btn';
  btn.textContent=text;
  btn.disabled=disabled;
  btn.style.minHeight='40px';
  btn.addEventListener('click',()=>{
    if(btn.disabled)return;
    Audio_.tap();action();
  });
  host.appendChild(btn);
  return btn;
}
function reachedChapters(){
  return CHAPTERS.filter(ch=>/^ch\d+$/.test(ch.id)&&(state.data.trailJournal?.[ch.id]||
    ch.stages.some(s=>!s.branch&&!s.bounty&&/^\d+-\d+$/.test(s.id)&&state.isStageCleared(s.id))));
}

export function renderRegionalRewardRows(host,n,refresh){
  const status=state.regionalForgeStatus?.(n);
  if(!status)return;
  for(const reward of status.rewards){
    const row=document.createElement('div');
    row.style.cssText='padding:6px 0;border-top:1px solid rgba(255,255,255,.12)';
    line(row,reward.label+'　'+(reward.claimed?'受取済':reward.canClaim?'受取可能':'未達成'),'strong');
    line(row,costText(reward.grant));
    if(!reward.claimed)button(row,reward.canClaim?'報酬を受け取る':'未達成',!reward.canClaim,()=>{
      const result=state.claimRegionalReward(n,reward.id);
      showToast(result.ok?'収集報酬：'+costText(result.grant):'まだ受け取れません');
      refresh();
    });
    host.appendChild(row);
  }
}
export function renderRegionalForgeTab(content,refresh){
  const visible=reachedChapters();
  const intro=card(content);
  line(intro,'地域鍛造','strong');
  line(intro,'収集済みの装備の記録でレシピが開放されます。元の装備は消費しません。');
  const materials=state.data.settlementMaterials||{};
  line(intro,costText({gold:state.data.gold,essence:state.data.weaponEssence,manastone:state.data.manastone,materials}));
  if(!visible.length){line(intro,'本編を1つクリアすると、その地域のレシピを確認できます。');return;}
  const statuses=visible.map(ch=>state.regionalForgeStatus(ch.num));
  line(intro,'全章の収集 '+statuses.reduce((sum,s)=>sum+s.collected,0)+'/288　セット製作 '+
    statuses.reduce((sum,s)=>sum+s.crafted,0)+'/144　報酬 '+statuses.reduce((sum,s)=>sum+s.rewards.filter(r=>r.claimed).length,0)+'/192');
  if(!visible.some(ch=>ch.num===selectedChapter))selectedChapter=visible.at(-1).num;
  const select=document.createElement('select');
  select.style.cssText='display:block;width:100%;margin-top:8px;padding:10px;border-radius:8px;font-size:16px;background:#19222d;color:#fff;border:1px solid #66717e';
  select.setAttribute('aria-label','地域鍛造の章');
  for(const ch of visible){
    const s=state.regionalForgeStatus(ch.num);
    const opt=document.createElement('option');
    opt.value=String(ch.num);opt.textContent=ch.name+'　'+s.collected+'/6・'+s.crafted+'/3'+(s.rewards.some(r=>r.canClaim)?'　報酬あり':'');
    select.appendChild(opt);
  }
  select.value=String(selectedChapter);
  select.addEventListener('change',()=>{selectedChapter=Number(select.value);refresh();});
  intro.appendChild(select);
  const status=state.regionalForgeStatus(selectedChapter);
  const {region}=status;
  const setCard=card(content);
  line(setCard,region.name+'セット（'+region.set.style+'型）','strong');
  line(setCard,'収集 '+status.collected+'/6 ／ 製作 '+status.crafted+'/3 ／ 装備中 '+status.equipped+'/3');
  for(const threshold of [2,3]){
    line(setCard,threshold+'部位 '+region.set.bonuses[threshold].desc+(status.equipped>=threshold?'（発動中）':''));
  }
  for(const recipe of status.recipes){
    const recipeCard=card(content);
    const item=recipe.item;
    const title=line(recipeCard,item.name+'（'+RARITY[item.rarity].label+'）','strong');
    title.style.color=RARITY[item.rarity].color;
    line(recipeCard,recipe.required+'種類収集で開放 ／ '+(recipe.owned?'所持・装備中':recipe.crafted?'製作済み・再製作可':recipe.unlocked?'開放済み':'未開放'));
    line(recipeCard,Object.entries(item.stats).map(([key,value])=>key.toUpperCase()+' +'+value.toLocaleString()).join(' ／ '));
    line(recipeCard,'必要素材：'+costText(recipe.cost));
    if(recipe.unlocked&&!recipe.owned&&Object.keys(recipe.missing).length)line(recipeCard,'不足：'+costText(recipe.missing));
    button(recipeCard,recipe.owned?'所持済み':!recipe.unlocked?'収集で開放':recipe.canForge?'製作する':'素材不足',!recipe.canForge,()=>{
      const result=state.forgeRegionalEquipment(selectedChapter,recipe.id);
      showToast(result.ok?item.name+' を製作しました':'製作できませんでした');
      refresh();
    });
  }
  const rewards=card(content);
  line(rewards,'地域収集・製作報酬','strong');
  renderRegionalRewardRows(rewards,selectedChapter,refresh);
}

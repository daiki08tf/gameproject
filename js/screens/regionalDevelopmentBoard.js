/* v7.0 — one compact project board per selected chapter, or the settlement
   overview. User-facing state is rendered from the runtime, never DOM counters. */
import {state} from '../state.js';
import {regionalRumorSmalltalk} from '../data/regionalRumors.js';
import {getItem} from '../data/equipment.js';
import {REGIONAL_DEVELOPMENT_RANKS} from '../data/regionalDevelopment.js';
import {REGIONAL_INDUSTRY_GOODS} from '../data/regionalIndustry.js';
import {PRODUCTION_GOODS} from '../data/settlementProduction.js';
const materials={wood:'古木',ore:'鉱石',hide:'魔獣皮',veilstone:'境界石'};
const creditLabels={stages:'通常ステージ初制覇数',observations:'探索記録発見数',gatherTrade:'採集資材便利用回数',works:'拠点部材納品回数',network:'広域産業便納品回数'};
const format=b=>[
  b.gold?'Gold '+b.gold:'',b.essence?'武器精髄 '+b.essence:'',b.manastone?'魔石 '+b.manastone:'',
  ...Object.entries(b.materials||{}).filter(([,v])=>v).map(([k,v])=>(materials[k]||k)+' '+v),
  ...Object.entries(b.goods||{}).filter(([,v])=>v).map(([k,v])=>(REGIONAL_INDUSTRY_GOODS[k]?.name||PRODUCTION_GOODS[k]?.name||k)+' ×'+v),
].filter(Boolean).join(' ／ ')||'なし';
function add(root,tag,txt='',cls=''){const e=document.createElement(tag);if(txt)e.textContent=txt;if(cls)e.className=cls;root.appendChild(e);return e;}
function line(root,txt){return add(root,'div',txt,'forge-card-sub');}
function card(root,txt){const c=add(root,'div','','forge-card');c.style.padding='10px 12px';c.style.marginTop='8px';add(c,'div',txt,'forge-card-name');return c;}
function btn(root,txt,enabled,fn){const b=add(root,'button',txt,'forge-card-btn');b.type='button';b.disabled=!enabled;b.addEventListener('click',fn);return b;}
let selectedChapter=1,centralOpen=false,centralNotice='';
export function renderRegionalDevelopmentBoard(root,chapter=null,{onChange}={}){
  const central=chapter===null;
  const details=add(root,'details','','forge-card');details.dataset.regionalDevelopment='true';details.style.marginTop='10px';
  if(central){details.open=centralOpen;details.addEventListener('toggle',()=>{centralOpen=details.open;});}
  const summary=add(details,'summary','地域開拓・名声'),content=add(details,'div');
  function changed(message){
    if(central&&onChange){centralOpen=true;centralNotice=message;onChange();}else refresh(message);
  }
  function refresh(message=''){
    content.innerHTML='';
    const overview=state.regionalDevelopmentSummary();
    if(central){
      summary.textContent='地域開拓・名声 '+overview.developed+'/48地域';
      line(content,'開拓済み '+overview.developed+'/48 ／ 自治都市 '+overview.completed+'/48 ／ 計画達成 '+overview.totalProjects+'/240');
      const select=add(content,'select');select.setAttribute('aria-label','開拓する地域');select.style.maxWidth='100%';
      for(const r of overview.regions){
        const o=add(select,'option','第'+r.chapter+'章 '+r.theme+' ／ '+REGIONAL_DEVELOPMENT_RANKS[r.rank]);o.value=String(r.chapter);
      }
      select.value=String(selectedChapter);select.addEventListener('change',()=>{selectedChapter=Number(select.value);refresh();});
    }
    const n=central?selectedChapter:chapter,s=state.regionalDevelopmentStatus(n);if(!s)return;
    if(!central)summary.textContent='地域開拓・名声 '+s.rankName+' ／ 名声 '+s.reputation;
    line(content,s.region.theme+' ／ '+s.rankName+' Lv.'+s.rank+'/5 ／ 名声 '+s.reputation+'/'+s.maxReputation);
    line(content,'名声は本編・探索・依頼・装備収集・仲間・強敵・遠征・交易・地域産業・噂・広域伝承の実績から算出します。名声は消費せず、過去の実績も反映されます。');
    const reputation=add(content,'details');add(reputation,'summary','名声の内訳');
    for(const r of s.categories)line(reputation,r.label+' '+r.points+'/'+r.max);
    if(message)line(content,message);
    for(const p of s.projects){
      const c=card(content,'Lv.'+p.rank+' '+p.name+' ／ '+(p.completed?'完成':p.unlocked?'建設可能':'条件未達'));
      line(c,'解禁施設：'+p.facility+' ／ 集会所Lv.'+p.hall+' ／ 名声 '+p.reputation);
      for(const cond of p.requirements)line(c,(cond.met?'達成：':'未達：')+cond.label);
      if(!p.completed){
        line(c,'必要資材：'+format(p.cost));
        if(!p.affordable)line(c,'資材不足');
        btn(c,'開拓計画を実行',p.canComplete,()=>{
          const r=state.completeRegionalDevelopmentProject(n,p.id);
          changed(r.ok?'完成：'+r.facility+' ／ Lv.'+r.rank:'条件・資材をご確認ください。');
        });
      }
      const rw=s.rewards.find(x=>x.rank===p.rank);
      line(c,'到達報酬：'+format(rw.grant)+(rw.itemId?' ／ 限定装備「'+getItem(rw.itemId).name+'」':''));
      btn(c,rw.claimed?'受取済み':'到達報酬を受取',rw.canClaim,()=>{
        const r=state.claimRegionalDevelopmentReward(n,rw.id);
        changed(r.ok?'受取：'+format(r.grant)+(r.itemId?' ／ '+getItem(r.itemId).name:''):'報酬を受け取れません。');
      });
    }
    const residents=card(content,'地域住民・施設サービス');
    for(const person of s.residents){
      const c=card(residents,person.joined?person.fullName:person.role+'（Lv.'+person.rank+'で来訪）');
      if(!person.joined)continue;
      line(c,person.dialogue);
      btn(c,'地域の噂を聞く',true,()=>state.openHearingDialog?.({regionalChapter:n,speakerName:person.fullName}));
      const chatter=regionalRumorSmalltalk(n,person.id),chat=line(c,'');let chatIndex=0;chat.setAttribute('aria-live','polite');
      btn(c,'雑談する',chatter.length>0,()=>{chat.textContent=chatter[chatIndex++%chatter.length];});
      for(const service of s.services.filter(x=>x.resident===person.id)){
        const sc=card(c,service.name+' ／ 利用権 '+service.credits+'回');
        line(sc,'解禁：地域Lv.'+service.rank+' ／ 利用権：'+creditLabels[service.credit]+' ／ 利用済 '+service.purchased+'回');
        line(sc,'費用：'+format(service.cost)+' ／ 受取：'+format(service.reward));
        btn(sc,'施設サービスを利用',service.canUse,()=>{
          const r=state.useRegionalDevelopmentService(n,service.id);
          changed(r.ok?'受取：'+format(r.reward):'利用権または資材が不足しています。');
        });
      }
    }
    line(content,'各施設の利用権は既存の遠征・交易利用権と独立しており、従来の取引や報酬を消費しません。');
  }
  refresh(central?centralNotice:'');if(central)centralNotice='';return details;
}

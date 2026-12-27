/* v6.9 — regional industry inside the existing Production and Market screens.
   Existing legacy panels stay intact. Text nodes keep player names safe. */
import {state} from '../state.js';
import {PRODUCTION_GOODS} from '../data/settlementProduction.js';
import {REGIONAL_INDUSTRY_REGIONS,REGIONAL_INDUSTRY_GOODS} from '../data/regionalIndustry.js';
import {COMPANION_ROLES} from '../data/phase12CompanionPack.js';
const labels={wood:'古木',ore:'鉱石',hide:'魔獣皮',veilstone:'境界石',market:'市場',watch:'見張り塔'};
const goodName=id=>REGIONAL_INDUSTRY_GOODS[id]?.name||PRODUCTION_GOODS[id]?.name||id;
const format=b=>[
  b.gold?'Gold '+b.gold:'',b.essence?'武器精髄 '+b.essence:'',b.manastone?'魔石 '+b.manastone:'',
  ...Object.entries(b.materials||{}).filter(([,v])=>v).map(([k,v])=>(labels[k]||k)+' '+v),
  ...Object.entries(b.goods||{}).filter(([,v])=>v).map(([k,v])=>goodName(k)+' ×'+v),
].filter(Boolean).join(' ／ ')||'なし';
function add(p,tag,txt='',cls=''){
  const e=document.createElement(tag);if(txt)e.textContent=txt;if(cls)e.className=cls;p.appendChild(e);return e;
}
function line(p,txt){return add(p,'div',txt,'forge-card-sub');}
function button(p,txt,enabled,fn){const b=add(p,'button',txt,'forge-card-btn');b.type='button';b.disabled=!enabled;b.addEventListener('click',fn);return b;}
function option(s,v,txt){const o=add(s,'option',txt);o.value=String(v);return o;}
function select(p,label){const s=add(p,'select');s.setAttribute('aria-label',label);s.style.maxWidth='100%';return s;}
function card(p,txt){const c=add(p,'div','','forge-card');c.style.padding='10px 12px';c.style.marginTop='8px';add(c,'div',txt,'forge-card-name');return c;}
function regionSelect(p,n,change){
  const s=select(p,'産業地域');
  for(const r of REGIONAL_INDUSTRY_REGIONS)option(s,r.chapter,'第'+r.chapter+'章 '+r.theme);
  s.value=String(n);s.addEventListener('change',()=>change(Number(s.value)));
}
let productionChapter=1,marketChapter=1,marketNotice='',marketOpen=false;
export function renderRegionalIndustryBoard(root){
  const details=add(root,'details','','forge-card');details.dataset.regionalIndustry='true';details.style.marginTop='10px';
  add(details,'summary','地域産業・特産品生産');const content=add(details,'div');
  function refresh(message=''){
    content.innerHTML='';
    line(content,'精製所 → 部材加工房 → 特産品工房。建設・施設Lv.3までの強化・一括加工が可能。素材は実際の所持分から消費し、自動収入はありません。');
    line(content,'担当の仲間は任意です。地元種 +2、適性役割・探索能力 各+1。生産担当でも従来の戦闘・配合・遠征が可能で、戦闘編成や派遣中は生産ボーナスのみ休止します。');
    if(message)line(content,message);
    regionSelect(content,productionChapter,n=>{productionChapter=n;refresh();});
    const s=state.regionalIndustryStatus(productionChapter);if(!s)return;
    line(content,'地域加工品在庫：'+s.goods.map(g=>g.name+' ×'+g.amount).join(' ／ '));
    for(const f of s.facilities){
      const c=card(content,f.name+' ／ Lv.'+f.level+'/'+f.maxLevel);
      line(c,'解禁：章内通常勝利・集会所Lv.'+f.hall+'・'+labels[f.building]+'Lv.'+f.buildingLevel+(f.marks===3?'・浅瀬と険路制覇':f.marks===7?'・章ボスと秘境制覇・地域交易路開通':'')+(f.prerequisite?'・前工程施設建設':''));
      if(f.nextCost){
        line(c,'次の建設・強化費用：'+format(f.nextCost));
        button(c,f.level?'施設を強化':'施設を建設',f.canUpgrade,()=>{
          const r=state.upgradeRegionalIndustry(productionChapter,f.id);
          refresh(r.ok?f.name+' Lv.'+r.level+' になりました。':'施設を強化できません。');
        });
      }else line(c,'最大Lv.：すべての加工に追加生産 +1／回');
      if(!f.level)continue;
      line(c,'適性：'+f.roles.map(r=>COMPANION_ROLES[r]?.name||r).join('・')+(f.fields.length?'・飛行':''));
      line(c,f.worker?'担当：'+f.worker.name+(f.worker.blocked?'（休止：'+f.worker.blocked+'）':' ／ 適性+'+f.worker.points+' ／ 追加生産 +'+f.bonus):'担当なし');
      const staff=select(c,f.name+'の担当者');option(staff,'','担当なし');
      for(const w of state.regionalIndustryWorkers(productionChapter,f.id).filter(w=>!w.blocked||w.id===f.worker?.id)){
        const o=option(staff,w.id,w.name+' Lv.'+w.level+' ／ 適性+'+w.points+(w.blocked?'（'+w.blocked+'）':''));
        if(w.blocked&&w.id!==f.worker?.id)o.disabled=true;
      }
      if(f.worker&&!state.getCompanion?.(f.worker.id))option(staff,f.worker.id,'不在の仲間（解除可能）');
      staff.value=f.worker?.id||'';
      button(c,'担当を更新',true,()=>{
        const r=state.setRegionalIndustryWorker(productionChapter,f.id,staff.value||null);
        refresh(r.ok?'担当を更新しました。':'担当を変更できません。他施設・編成・遠征状況をご確認ください。');
      });
      for(const rec of s.recipes.filter(r=>r.facility===f.id)){
        const rc=card(c,rec.name);
        line(rc,'基本出力：'+goodName(rec.output.id)+' ×'+rec.output.amount+' ／ 加工実績 '+rec.crafted+'回');
        if(!rec.unlocked){line(rc,'施設Lv.'+rec.level+'で解禁。');continue;}
        const batch=select(rc,'加工回数');for(const b of [1,2,3,5,10])option(batch,b,b+'回');batch.value='1';
        const quote=line(rc,'');
        const craft=button(rc,'加工する',false,()=>{
          const r=state.craftRegionalIndustry(productionChapter,rec.id,Number(batch.value));
          refresh(r.ok?'生産：'+format(r.reward):'加工できません。素材不足または解禁条件を確認してください。');
        });
        function update(){
          const q=state.quoteRegionalIndustry(productionChapter,rec.id,Number(batch.value));
          quote.textContent=q.reward?'費用：'+format(q.cost)+' → '+format(q.reward)+' ／ 追加 +'+q.bonus+(q.ok?'':' ／ 費用不足'):'加工条件を満たしていません。';
          craft.disabled=!q.ok;
        }
        batch.addEventListener('change',update);update();
      }
    }
    line(content,'加工品の納品・地域間交易は交易市場の「地域産業・出荷契約」へ。');
  }
  refresh();return details;
}
export function renderRegionalIndustryMarket(root,{onChange}={}){
  const details=add(root,'details','','forge-card');details.dataset.regionalIndustryMarket='true';details.style.marginTop='10px';details.open=marketOpen;
  details.addEventListener('toggle',()=>{marketOpen=details.open;});
  add(details,'summary','地域産業・出荷契約');const content=add(details,'div');
  function refresh(message=''){
    content.innerHTML='';
    line(content,'地域遠征と交易路の開通で出荷契約を解禁。完了した遠征1回ごとに該当契約1回分の納品権を獲得します。');
    line(content,'広域産業便は両地域の交易路、当該地域の秘境資材便・相手地域の採集資材便の利用実績が必要です。既存の交易便利用権は消費しません。');
    if(message)line(content,message);
    regionSelect(content,marketChapter,n=>{marketChapter=n;refresh();});
    const s=state.regionalIndustryStatus(marketChapter);if(!s)return;
    line(content,s.goods.map(g=>g.name+' ×'+g.amount).join(' ／ '));
    for(const o of state.regionalIndustryContracts(marketChapter)){
      const c=card(content,o.name+' ／ 納品権 '+o.credits+'回');
      const facility=s.facilities.find(f=>f.id===o.facility);
      line(c,'解禁：地域交易路・'+facility.name+(o.hall?'・集会所Lv.'+o.hall:'')+(o.partner?'・第'+o.partner+'章の交易路と精製所・双方の交易実績':'・対応遠征'));
      line(c,'納品：'+format(o.cost)+' ／ 報酬：'+format(o.reward)+' ／ 累計出荷 '+o.sold+'回');
      button(c,'納品する',o.canDeliver,()=>{
        const r=state.deliverRegionalIndustry(marketChapter,o.id);
        const notice=r.ok?'出荷報酬：'+format(r.reward):'納品できません。';
        if(r.ok&&onChange){marketNotice=notice;marketOpen=true;onChange();}else refresh(notice);
      });
    }
  }
  refresh(marketNotice);marketNotice='';return details;
}

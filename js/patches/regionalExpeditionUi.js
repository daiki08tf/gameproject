/* v6.8 — compact, independently refreshed cards inside existing settlement screens.
   Text nodes protect player-provided nicknames. No additional observer or timer. */
import {state} from '../state.js';
import {COMPANION_ROLES} from '../data/phase12CompanionPack.js';
import {REGIONAL_EXPEDITION_REGIONS} from '../data/regionalExpeditions.js';
const labels={wood:'古木',ore:'鉱石',hide:'魔獣皮',veilstone:'境界石'};
const format=b=>[
  b.gold?'Gold '+b.gold:'',b.essence?'武器精髄 '+b.essence:'',b.manastone?'魔石 '+b.manastone:'',
  ...Object.entries(b.materials||{}).filter(([,v])=>v).map(([k,v])=> (labels[k]||k)+' '+v),
].filter(Boolean).join(' ／ ')||'なし';
function el(tag,txt='',cls=''){
  const e=document.createElement(tag);if(txt)e.textContent=txt;if(cls)e.className=cls;return e;
}
function add(root,tag,txt,cls){const e=el(tag,txt,cls);root.appendChild(e);return e;}
function line(root,txt){return add(root,'div',txt,'forge-card-sub');}
function btn(root,txt,enabled,fn){const e=add(root,'button',txt,'forge-card-btn');e.type='button';e.disabled=!enabled;e.addEventListener('click',fn);return e;}
function option(select,value,txt){const e=el('option',txt);e.value=String(value);select.appendChild(e);}
function card(root,name){const e=add(root,'div','','forge-card');e.style.padding='10px 12px';e.style.marginTop='8px';add(e,'div',name,'forge-card-name');return e;}
function chapterSelect(root,n,callback){
  const select=add(root,'select');select.setAttribute('aria-label','地域を選択');
  for(const r of REGIONAL_EXPEDITION_REGIONS)option(select,r.chapter,'第'+r.chapter+'章 '+r.theme);
  select.value=String(n);
  select.addEventListener('change',()=>callback(Number(select.value)));return select;
}
let expeditionChapter=1,tradeChapter=1;
export function renderRegionalExpeditionBoard(root,{onChange}={}){
  const details=add(root,'details','','forge-card');details.dataset.regionalExpeditions='true';details.style.marginTop='10px';
  const summary=add(details,'summary','地域遠征・仲間派遣');
  const content=add(details,'div');let message='';
  function refresh(notice=''){
    message=notice;content.innerHTML='';
    const runs=state.regionalExpeditionRuns(),cap=state.regionalExpeditionCapacity();
    summary.textContent='地域遠征・仲間派遣 '+runs.length+'/'+cap;
    line(content,'拠点サイクルで進行。牧舎Lv.1／5／10で派遣枠1／2／3。戦闘・訓練・お気に入り・他遠征中の仲間は対象外。');
    line(content,'派遣中は編成・配合・他の遠征・放流ができません。帰還後は通常どおり利用できます。');
    if(message)line(content,message);
    for(const run of runs){
      const m=REGIONAL_EXPEDITION_REGIONS[run.chapter-1].missions.find(m=>m.id===run.mission);
      const c=card(content,m.name);
      line(c,(run.memberNames||run.members).join(' / ')+' ／ '+(run.ready?'帰還可能':'残り '+run.remaining+' サイクル'));
      line(c,'帰還報酬：'+format(run.reward)+' ／ 各仲間 基礎EXP '+run.exp);
      if(run.ready)btn(c,'帰還・報酬受取',true,()=>{
        const r=state.claimRegionalExpedition(run.id);if(r.ok){onChange?.();refresh('帰還：'+format(r.reward)+' ／ 交易便の利用権 +1');}else refresh('帰還できません。');
      });
      else btn(c,'派遣を中止（費用返却なし）',true,()=>{
        const confirmCard=add(c,'div');line(confirmCard,'遠征を中止しますか？報酬はなく、費用は戻りません。');
        btn(confirmCard,'中止を確定',true,()=>{const r=state.cancelRegionalExpedition(run.id);if(r.ok)onChange?.();refresh(r.ok?'仲間が帰還しました。':'中止できません。');});
        btn(confirmCard,'続ける',true,()=>confirmCard.remove());
      });
    }
    chapterSelect(content,expeditionChapter,n=>{expeditionChapter=n;refresh();});
    const status=state.regionalExpeditionStatus(expeditionChapter);if(!status)return;
    line(content,status.discovered?'交易路発見済み：'+status.region.route.name:'未発見の交易路：最初の遠征完了で発見');
    for(const m of status.missions){
      const c=card(content,m.name);
      line(c,m.description+' ／ '+m.cycles+'サイクル ／ '+m.min+'〜'+m.max+'体 ／ 完了 '+m.completed+'回');
      line(c,'費用：'+format(m.cost)+' ／ 基本報酬：'+format(m.reward));
      line(c,'適性：'+m.roles.map(r=>COMPANION_ROLES[r]?.name||r).join('・')+(m.fields.length?'・飛行':''));
      if(!m.unlocked){line(c,'解禁：章内通常ステージ勝利・集会所Lv.'+m.hall+'・牧舎Lv.'+m.ranch+(m.marks===3?'・浅瀬と険路制覇':m.marks===7?'・章ボスと秘境制覇':''));continue;}
      if(status.busy||runs.length>=cap){line(c,'派遣枠または地域が使用中。');continue;}
      const members=state.regionalExpeditionMembers(expeditionChapter,m.id),selects=[];
      for(let i=0;i<m.max;i++){
        const s=add(c,'select');s.setAttribute('aria-label','派遣仲間 '+(i+1));option(s,'',i<m.min?'必須の仲間を選択':'追加の仲間（任意）');
        for(const a of members.filter(a=>!a.blocked))option(s,a.id,a.name+' Lv.'+a.level+' '+a.role+' ／ 適性+'+a.points+(a.local?'（地元）':''));
        selects.push(s);
      }
      const info=line(c,'出身地域 +2、適性役割・探索能力 各+1。素材追加は最大6個。');
      const selected=()=>selects.map(s=>s.value).filter(Boolean);
      const go=btn(c,'派遣する',false,()=>{
        const r=state.dispatchRegionalExpedition(expeditionChapter,m.id,selected());
        if(r.ok){onChange?.();refresh('派遣しました。');}else refresh('派遣できません。費用・編成・空き枠を確認してください。');
      });
      function quote(){
        const q=state.quoteRegionalExpedition(expeditionChapter,m.id,selected());
        go.disabled=!q.ok;
        info.textContent=q.reward?'確定報酬：'+format(q.reward)+' ／ 適性素材 +'+q.bonus+' ／ 各仲間 基礎EXP '+q.exp+(q.ok?'':' ／ 費用不足'):'必要数の異なる仲間を選択してください（適性で素材最大+6）。';
      }
      selects.forEach(s=>s.addEventListener('change',quote));
    }
  }
  refresh();return details;
}
export function renderRegionalTradeBoard(root){
  const details=add(root,'details','','forge-card');details.dataset.regionalTrade='true';details.style.marginTop='10px';
  add(details,'summary','地域交易・資材便');
  const content=add(details,'div');
  function refresh(message=''){
    content.innerHTML='';line(content,'遠征完了1回につき対応する資材便を1回利用できます。利用権は蓄積されます。限定装備や秘境ドロップは既存の入手先のまま。');
    if(message)line(content,message);
    chapterSelect(content,tradeChapter,n=>{tradeChapter=n;refresh();});
    const s=state.regionalExpeditionStatus(tradeChapter);if(!s)return;
    const route=card(content,s.region.route.name+' ／ '+(s.secured?'開通済み':s.discovered?'発見済み':'未発見'));
    line(route,'集会所Lv.3・市場Lv.1・地域遠征完了で安全化可能。');
    if(!s.secured){line(route,'安全化費用：'+format(s.region.route.cost));btn(route,'交易路を安全化',s.canSecure,()=>{const r=state.secureRegionalTradeRoute(tradeChapter);refresh(r.ok?'交易路を開通しました。':'交易路を開通できません。');});}
    for(const o of s.offers){
      const c=card(content,o.name+' ／ 利用権 '+o.credits+'回');
      line(c,'費用：'+format(o.cost)+' ／ 受取：'+format(o.reward)+' ／ 取引 '+o.purchased+'回');
      btn(c,'取引する',o.canBuy,()=>{const r=state.buyRegionalTradeOffer(tradeChapter,o.id);refresh(r.ok?'受取：'+format(r.reward):'取引できません。');});
    }
  }
  refresh();return details;
}

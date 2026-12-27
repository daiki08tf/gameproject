/* v7.2 — regional link and central story journal; only the active chapter
   of the selected narrative is expanded. Read stories are replayable as text. */
import {state} from '../state.js';
import '../patches/regionalSagaRuntime.js';
import {regionalSagaRegionLabel} from '../data/regionalSagas.js';
const statusNames={locked:'発端未聞',available:'開始可能',tracking:'追跡中',completed:'完結・後日談あり',collected:'伝承収集済み'};
const materialNames={wood:'古木',ore:'鉱石',hide:'魔獣皮',veilstone:'境界石'};
function add(root,tag,text='',cls=''){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;root.appendChild(e);return e;}
function line(root,text){const e=add(root,'div',text,'forge-card-sub');e.style.lineHeight='1.7';return e;}
function button(root,label,enabled,fn){const e=add(root,'button',label,'forge-card-btn');e.type='button';e.disabled=!enabled;e.addEventListener('click',fn);return e;}
const format=r=>['Gold '+r.gold,'武器精髄 '+r.essence,'魔石 '+r.manastone,...Object.entries(r.materials).map(([k,v])=>materialNames[k]+' '+v)].join(' ／ ');
let centralSelection=null;
const selections=new Map();
export function renderRegionalSagaBoard(root,chapter=null){
 const central=chapter===null,box=add(root,'details','','forge-card');box.dataset.regionalSagaBoard='1';box.style.marginTop='10px';
 const heading=add(box,'summary','広域伝承・長編物語'),content=add(box,'div');let selected=central?centralSelection:selections.get(chapter),historyOpen=false,loreOpen=false;
 function hint(){
   const list=state.regionalSagaOverview(chapter),resolved=list.filter(s=>s.complete).length,collected=list.filter(s=>s.collected).length;
   heading.textContent='広域伝承・長編物語 '+resolved+'/'+list.length+' ／ 伝承録 '+collected+'/'+list.length;
 }
 function refresh(message=''){
   content.innerHTML='';hint();
   const list=state.regionalSagaOverview(chapter);if(!list.length)return;
   const visited=new Set(state.regionalRumorOverview().filter(x=>x.available).map(x=>x.chapter));
   const viewable=s=>s.status!=='locked'||visited.has(s.chapters[0]);
   if(!list.some(s=>s.id===selected))selected=(list.find(s=>s.status==='tracking')||list.find(s=>s.status==='available')||list.find(s=>viewable(s))||list[0]).id;
   if(central)centralSelection=selected;else selections.set(chapter,selected);
   line(content,'複数地域の噂を結び、二度の選択で結末が変わる長編。過去の攻略実績も条件に反映されます。選択は確定しますが本編や元の噂は制限されません。');
   const select=add(content,'select');select.setAttribute('aria-label','調べる長編伝承');select.style.maxWidth='100%';
   for(const s of list){
     const opt=add(select,'option',(viewable(s)?s.title:'未踏地域の伝承（第'+s.chapters[0]+'章起点）')+' ／ '+statusNames[s.status]+' '+Math.min(s.episodes,6)+'/6');opt.value=s.id;
   }
   select.value=selected;select.addEventListener('change',()=>{selected=select.value;historyOpen=false;refresh();});
   const overview=list.find(s=>s.id===selected),s=state.regionalSagaStatus(selected);
   const card=add(content,'div','','forge-card');card.style.marginTop='8px';
   add(card,'div',viewable(overview)?s.title:'まだ知らない長編伝承','forge-card-name');
   if(viewable(overview))line(card,s.genre+' ／ '+statusNames[overview.status]);
   line(card,'訪問地域：'+s.chapters.map(n=>visited.has(n)?regionalSagaRegionLabel(n):'第'+n+'章・未踏').join(' → '));
   line(card,'本編 '+Math.min(s.progress,6)+'/6 ／ 後日談 '+(s.collected?'1/1':'0/1'));
   if(message)line(card,message).setAttribute('aria-live','polite');
   if(s.entries.length){
     const last=s.entries.at(-1);add(card,'div',last.title+' ／ '+last.source,'forge-card-name');line(card,last.text);
     const history=add(card,'details');history.open=historyOpen;history.addEventListener('toggle',()=>historyOpen=history.open);
     add(history,'summary','読んだ物語を振り返る '+s.entries.length+'話');
     for(const e of s.entries){add(history,'div',e.order+'話 '+e.title+' ／ '+e.source,'forge-card-name');line(history,e.text);}
   }
   if(s.nextChoice){
     add(card,'div',s.nextChoice.question,'forge-card-name');
     for(const b of s.nextChoice.choices){
       line(card,b.name+' ／ '+b.goal.label);
       button(card,b.name+'を選ぶ',true,()=>{const out=state.selectRegionalSagaChoice(s.id,s.nextChoice.key,b.id);refresh(out.ok?'調査方法を確定しました。':'選択できません。');});
     }
   }
   if(s.next){
     const q=s.next.requirement,unvisited=!visited.has(s.next.chapter);
     add(card,'div',(s.next.index===6?'後日談':'次の話・第'+(s.next.index+1)+'話')+' ／ '+(unvisited?'第'+s.next.chapter+'章':s.next.source),'forge-card-name');
     line(card,(q.met?'達成：':'未達：')+(unvisited?'この地域へ到達し、関連する噂・調査を進める':q.label)+(q.type==='goal'&&!unvisited?' （'+q.current+'/'+q.target+'）':''));
     if(q.type==='lead'&&q.canHear){
       button(card,'関連する噂を聞く',true,()=>{
         const local=state.regionalRumorStatus(q.chapter).find(r=>r.id===q.rumorId),entry=local?.entries.find(e=>e.id==='opening');
         const result=state.hearRegionalRumorEntry(q.chapter,q.rumorId,'opening');
         refresh(result.ok&&entry?entry.source+'：'+entry.text:'地域の噂を確認してください。');
       });
     }
     if(q.type==='lead'&&q.resolved&&!q.met)line(card,'起点地域の「地域の噂・聞き込み」で元の噂を解決すると、帰還後の伝承録を収集できます。');
     button(card,s.next.index===5?'結末を読み、解決報酬を受取':s.next.index===6?'後日談を読み、伝承録を収集':'証言・調査記録を読む',s.canRead,()=>{
       const result=state.readRegionalSagaEpisode(s.id,s.next.id);
       refresh(result.ok?(result.reward?'解決報酬：'+format(result.reward):result.memoir?'伝承録「'+result.memoir.name+'」を収集しました。':'物語を記録しました。'):'進行条件を確認してください。');
     });
   }
   if(s.outcome){line(card,'到達した結末：'+s.outcome.name+' ／ 報酬受取済み');}
   if(s.memoir){add(card,'div','伝承録：'+s.memoir.name,'forge-card-name');}
   if(central){
     const collection=state.regionalSagaLoreCollection(),details=add(content,'details','','forge-card');details.open=loreOpen;details.addEventListener('toggle',()=>loreOpen=details.open);
     add(details,'summary','伝承録コレクション '+collection.length+'/36');
     if(!collection.length)line(details,'長編を完結させ、後日談まで読むと土地に伝わる記録がここに残ります。');
     for(const m of collection){add(details,'div',m.name+' ／ '+m.story,'forge-card-name');line(details,m.text);}
   }
 }
 hint();box.addEventListener('toggle',()=>{if(box.open)refresh();else hint();});
 return box;
}

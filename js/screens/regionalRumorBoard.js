/* v7.1 — compact local notebook with hearing, choice, tracking and reporting. */
import {state} from '../state.js';
import {regionalLootTheme} from '../data/regionalLoot.js';
import '../patches/regionalRumorRuntime.js';
import '../patches/rumorHearing.js';
const names={wood:'古木',ore:'鉱石',hide:'魔獣皮',veilstone:'境界石'};
function add(root,tag,text='',cls=''){const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;root.appendChild(el);return el;}
function line(root,text){return add(root,'div',text,'forge-card-sub');}
function btn(root,text,enabled,onClick){const b=add(root,'button',text,'forge-card-btn');b.type='button';b.disabled=!enabled;b.addEventListener('click',onClick);return b;}
const format=r=>['Gold '+r.gold,'武器精髄 '+r.essence,...Object.entries(r.materials).map(([k,v])=>names[k]+' '+v)].join(' ／ ');
const labels={locked:'未発生',unresolved:'未聞',tracking:'追跡中',resolved:'解決'};
let selectedChapter=1;
export function renderRegionalRumorBoard(root,chapter=null){
 const central=chapter===null,box=add(root,'details','','forge-card');
 box.dataset.regionalRumorBoard='1';box.style.marginTop='10px';
 const heading=add(box,'summary','地域の噂・聞き込み'),content=add(box,'div');
 let opened=new Set();
 function refresh(message=''){
   content.innerHTML='';
   const overview=state.regionalRumorOverview(),total=overview.reduce((a,x)=>a+x.resolved,0);
   if(central){
     const available=overview.filter(x=>x.available);
     if(!overview.find(x=>x.chapter===selectedChapter)?.available&&available.length)selectedChapter=available.at(-1).chapter;
     heading.textContent='地域の噂・聞き込み '+total+'/384';
     const select=add(content,'select');select.setAttribute('aria-label','噂を調べる地域');select.style.maxWidth='100%';
     for(const r of overview){const o=add(select,'option','第'+r.chapter+'章 '+regionalLootTheme(r.chapter)+' ／ '+r.resolved+'/8'+(r.available?'':' 未到達'));o.value=String(r.chapter);}
     select.value=String(selectedChapter);select.addEventListener('change',()=>{selectedChapter=Number(select.value);opened.clear();refresh();});
   }
   const n=central?selectedChapter:chapter,list=state.regionalRumorStatus(n);
   const found=list.filter(r=>r.unlocked),resolved=list.filter(r=>r.reported).length,unheard=found.reduce((a,r)=>a+r.entries.filter(e=>!e.heard).length,0);
   if(!central)heading.textContent='地域の噂・聞き込み '+resolved+'/8'+(unheard?' ／ 未聞 '+unheard:'');
   line(content,regionalLootTheme(n)+' ／ 発生 '+found.length+'/8 ／ 解決 '+resolved+'/8 ／ 未聞 '+unheard);
   line(content,'証言を聞き、食い違う話を比較して調査方法を選ぶ。選択は確定し、別の結末はこの記録には現れません。既存の冒険や報酬はそのまま利用できます。');
   if(message)line(content,message);
   for(const r of list){
     const c=add(content,'details','','forge-card');c.style.marginTop='8px';c.open=opened.has(r.id);c.addEventListener('toggle',()=>{if(c.open)opened.add(r.id);else opened.delete(r.id);});
     add(c,'summary',r.category+' ／ '+(r.unlocked?r.name.replace(/^噂：/,''):'まだ知らない話')+' ／ '+labels[r.state]);
     if(!r.unlocked){line(c,'地域の通常ステージを'+r.stage+'つ初制覇すると発生');continue;}
     line(c,'証言：'+r.reliability);
     if(r.entries.some(e=>e.id==='opening'&&e.heard)){
       const related=state.regionalSagaLinks?.(n,r.id)||[];
       for(const saga of related)line(c,'広域伝承につながる噂：「'+saga.title+'」'+(saga.complete?'（完結済み）':'（第'+saga.origin+'章起点・長編物語帳から追跡）'));
     }
     for(const e of r.entries){
       const row=add(c,'div','','forge-card-sub');row.style.margin='8px 0';row.style.lineHeight='1.65';
       add(row,'div',e.source);
       if(e.heard)line(row,e.text);
       else btn(row,e.type==='finding'?'調査記録を読む':'話を聞く',true,()=>{state.hearRegionalRumorEntry(n,r.id,e.id);opened.add(r.id);refresh();});
     }
     if(!r.chosen){
       if(!r.canChoose){line(c,'三つの証言を聞くと調査方法を選べます。次の証言は本編の進行・探索で解放されます。');continue;}
       line(c,'どちらの説を確かめる？');
       for(const b of r.branches){
         line(c,b.name+' ／ '+b.goal.label+(b.met?'（達成済み）':''));
         line(c,'調査報酬：'+format(b.reward));
         btn(c,b.name+'を選ぶ',true,()=>{const result=state.selectRegionalRumorBranch(n,r.id,b.id);opened.add(r.id);refresh(result.ok?'調査方法を確定しました。':'選択できません。');});
       }
     }else{
       const b=r.branches.find(x=>x.id===r.chosen);
       line(c,'調査方法：'+b.name+' ／ '+b.goal.label+' ／ '+(b.met?'達成':'未達'));
       line(c,'報酬：'+format(b.reward));
       btn(c,r.reported?'報告済み':'真相を報告する',r.canReport,()=>{const result=state.reportRegionalRumor(n,r.id);opened.add(r.id);refresh(result.ok?'解決報酬を受け取りました。':'調査記録をお確かめください。');});
     }
   }
 }
 // Delay work until open on settlement and notebook; chapter header uses cheap overview.
 const hint=()=>{if(central){heading.textContent='地域の噂・聞き込み '+state.regionalRumorOverview().reduce((a,r)=>a+r.resolved,0)+'/384';}
 else{const x=state.regionalRumorOverview().find(r=>r.chapter===chapter);if(x)heading.textContent='地域の噂・聞き込み '+x.resolved+'/8 ／ 発生 '+x.unlocked+'/8';}};
 hint();box.addEventListener('toggle',()=>{if(box.open)refresh();else hint();});
 return box;
}

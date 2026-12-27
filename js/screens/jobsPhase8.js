import '../patches/phase8JobUiStyles.js';
import { CAREERS, allJobs, getJob, isCareer, masteredPaths, unlockRequirementText, TIERS } from '../data/jobsPhase8.js';
import { WEAPON_TYPES } from '../data/equipment.js';
import { state } from '../state.js';
import { Audio_ } from '../audio.js';
import { renderWayfarerTree } from './wayfarerTree.js';

let jobView='list', expanded=null;
const views=[['list','職業一覧'],['wayfarer','旅人星盤']];
const tabs=()=>`<div class="job-view-tabs">${views.map(([id,label])=>
  `<button class="job-view-tab ${jobView===id?'active':''}" data-job-view="${id}">${label}</button>`).join('')}</div>`;

function routes(job) {
  const choices=state.job3SpecializationStatus?.(job.id)||[];
  if(!choices.length)return '';
  return `<div class="career-routes">${choices.map(r=>`<section>
    <button class="inline-btn" data-route="${r.id}" data-owner="${job.id}" aria-pressed="${r.selected}" ${r.selected?'disabled':''}>${r.selected?'選択中　':''}${r.name}</button>
    <p>${r.desc}</p>
    ${r.nodes.map(n=>`<div class="${n.active&&r.selected?'career-on':''}">${n.level==='master'?'習得完了':'Lv.'+n.level}　${n.desc}</div>`).join('')}
  </section>`).join('')}</div>`;
}

function card(job,legacy=false) {
  const id=job.id, active=state.currentJobId===id&&!state.data.activeSecretJobId;
  const unlocked=state.canSwitchTo(id), mastered=state.isMastered(id);
  const level=state.jobProgress(id).level, max=TIERS[job.tier]?.masteryLv;
  const disabled=active||!unlocked||!state.canChangeAwayFromCurrent();
  const techniques=[...(job.skills||[]),...(job.spells||[])].map(t=>t.name||t.id).join('・');
  const opened=expanded===id;
  return `<article class="phase8-job-row ${active?'current':''} ${unlocked?'':'locked'}">
    <button class="career-info" data-job-detail="${id}" aria-expanded="${opened}">
      <strong>${job.name}</strong> ${mastered?'★':''}
      <small>${unlocked?'Lv.'+level+(mastered?'　マスター':max?' / '+max:''):unlockRequirementText(id)}　${opened?'▴':'▾'}</small>
    </button>
    <button class="job-card-btn" data-job-switch="${id}" ${disabled?'disabled':''}>${active?'使用中':!unlocked?'未解放':'転職'}</button>
    ${!opened?'':`<div class="phase8-job-detail">
      <p>${job.desc||''}</p><p>得意武器　${(job.weapons||[job.weapon]).map(w=>WEAPON_TYPES[w]?.name||w||'—').join('・')}</p>
      ${['mage','archmage','priest','sage'].includes(id)?'<p>杖・錫杖での攻撃呪文は、攻撃力が魔力を上回ると差の30%を魔力に加算。</p>':''}
      <p>${techniques}</p>${unlocked&&!legacy?routes(job):''}
    </div>`}
  </article>`;
}

function list() {
  const mastered=state.masteredSet(), total=allJobs(), current=state.displayJob?.()||state.currentJob;
  const old=[...new Set([state.currentJobId,...Object.keys(state.data.jobs),...mastered])]
    .filter(id=>!isCareer(id)&&getJob(id)&&state.canSwitchTo(id));
  const groups=CAREERS.map(([root,a,b])=>`<section class="career-group">
    <div class="career-heading">${getJob(root).name}系　${mastered.has(root)?'上級職を選べます':'基本職 Lv.'+TIERS.basic.masteryLv+' で分岐'}</div>
    ${card(getJob(root))}<div class="career-branches">${card(getJob(a))}${card(getJob(b))}</div>
  </section>`).join('');
  return `<div class="phase8-job-toolbar">
    <div class="phase8-job-stats"><strong>${current.name} Lv.${state.currentLevel}</strong><span>解放 ${total.filter(j=>state.canSwitchTo(j.id)).length} / ${total.length}</span></div>
    <small>職名をタップして技と育成方針を確認。方針は無料で変更できます。</small>
  </div>
  <div class="phase8-job-list">${groups}
    <section class="career-group"><div class="career-heading">勇者への道　${Math.min(3,masteredPaths(mastered))} / 3 系統</div>${card(getJob('hero'))}</section>
    ${old.length?`<details class="career-group" ${old.includes(state.currentJobId)||old.includes(expanded)?'open':''}><summary>旧職の記録（${old.length}）</summary><p>以前の育成内容はそのまま使えます。</p>${old.map(id=>card(getJob(id),true)).join('')}</details>`:''}
  </div>`;
}

export function renderJobs(){
  const container=document.getElementById('jobTiers');
  if(!container)return;
  container.innerHTML=tabs()+(jobView==='list'?list():'');
  if(jobView==='wayfarer'){
    const sub=document.createElement('div');
    container.appendChild(sub);
    renderWayfarerTree(sub,{refresh:renderJobs});
  }
  const bind=(selector,fn)=>container.querySelectorAll(selector).forEach(b=>b.addEventListener('click',()=>{
    Audio_.tap();
    fn(b.dataset);
    renderJobs();
  }));
  bind('[data-job-view]',d=>{jobView=d.jobView;});
  bind('[data-job-detail]',d=>{expanded=expanded===d.jobDetail?null:d.jobDetail;});
  bind('[data-job-switch]:not([disabled])',d=>{state.changeJob(d.jobSwitch);});
  bind('[data-route]:not([disabled])',d=>{
    if(isCareer(d.owner)&&state.canSwitchTo(d.owner))state.setJob3Specialization(d.owner,d.route);
  });
}

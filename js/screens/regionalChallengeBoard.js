/* A separate chapter challenge panel; story, bounty and commission lists are untouched. */
import { state } from '../state.js';
import { regionalChallengesForChapter, regionalChallengeUnlocked, regionalChallengeRequirements, buildRegionalChallengeStage } from '../data/regionalChallenges.js';
import { SETTLEMENT_MATERIALS } from '../data/settlement.js';

function node(tag,text,cls){const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el;}
export function regionalChallengeRewardHint(def){
  const record=state.data.regionalChallengeRecords?.[def.id]||{};
  return def.item.name+'：'+(record.itemFound?Math.round(def.repeatChance*100)+'%（再挑戦）':'初入手確定')+
    ' ／ 魔石 '+(record.clears?def.repeatStones:def.firstStones)+(!record.clears?' ／ '+(SETTLEMENT_MATERIALS[def.material]?.name||def.material)+' '+def.firstMaterial:'');
}
export function renderRegionalChallengeBoard(host,chapter,onPick){
  const defs=regionalChallengesForChapter(chapter.num);
  if(!/^ch\d+$/.test(chapter.id)||!defs.length)return;
  const root=node('details','','forge-card');root.id='regionalChallengeBoard';
  const cleared=defs.filter(d=>state.isStageCleared(d.id)).length;
  const records=state.data.regionalChallengeRecords||{};
  const overall=Object.keys(records).filter(id=>/^regional-challenge-\d+-(warden|vault|sovereign)$/.test(id)&&records[id]?.clears>0).length;
  root.appendChild(node('summary','地域挑戦　'+cleared+'/3　全章 '+overall+'/144'));
  root.appendChild(node('p','章ボスを越える三段階の挑戦。挑戦は任意・消費鍵なし。専用装備は最終ボスを倒してクリアした時だけ入手できます。','forge-card-sub'));
  for(const def of defs){
    const unlocked=regionalChallengeUnlocked(def,chapter,state.data),r=records[def.id]||{};
    const card=node('div','','forge-card');
    card.appendChild(node('strong',def.label+'：'+(unlocked?def.name:'？？？'),'forge-card-name'));
    card.appendChild(node('p',unlocked?def.lore:'解放条件：'+regionalChallengeRequirements(def),'forge-card-sub'));
    if(unlocked){
      const stage=buildRegionalChallengeStage(def,chapter);
      card.appendChild(node('p','推奨Lv '+stage.recLevel+' ／ '+def.profile.counterHint,'forge-card-sub'));
      card.appendChild(node('p','報酬：'+regionalChallengeRewardHint(def),'forge-card-sub'));
      if(r.clears)card.appendChild(node('p','制覇 '+r.clears+'回 ／ 最短 '+r.bestRounds+'ラウンド ／ 専用装備 '+(r.itemFound?'発見済み':'未発見'),'forge-card-sub'));
      const btn=node('button',r.clears?'再挑戦する':'挑戦する','forge-card-btn');btn.type='button';
      btn.addEventListener('click',()=>{if(regionalChallengeUnlocked(def,chapter,state.data))onPick(buildRegionalChallengeStage(def,chapter));});card.appendChild(btn);
    }
    root.appendChild(card);
  }
  host.appendChild(root);
}

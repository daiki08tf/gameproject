/* A compact chapter-local board, independent of the existing bounty UI. */
import { state } from '../state.js';
import { SETTLEMENT_MATERIALS } from '../data/settlement.js';

function element(tag,text,cls){
  const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el;
}
function rewardText(reward){
  return [
    reward.gold&&reward.gold.toLocaleString()+'G',
    reward.manastone&&'魔石 '+reward.manastone,
    reward.essence&&'武器の欠片 '+reward.essence,
    ...Object.entries(reward.materials||{}).filter(([,v])=>v).map(([k,v])=>(SETTLEMENT_MATERIALS[k]?.name||k)+' '+v),
  ].filter(Boolean).join(' ／ ');
}
const line=text=>element('p',text,'forge-card-sub');
const clear=el=>{if(el.replaceChildren)el.replaceChildren();else el.innerHTML='';};
function button(text,disabled,run){
  const el=element('button',text,'forge-card-btn');el.type='button';el.disabled=disabled;
  el.addEventListener('click',run);return el;
}
function row(title,text){
  const box=element('div','','forge-card');
  box.append(element('strong',title,'forge-card-name'),line(text));return box;
}
export function regionalCommissionHint(n,path){
  const status=state.regionalCommissionStatus?.(n);
  if(!status?.available)return '地域依頼所は本編の初回クリアで開放。';
  const active=status.contracts.find(c=>c.accepted);
  if(!active)return '地域依頼所：章のステージ一覧で討伐依頼を受注できます。';
  if(active.canClaim)return '地域依頼：'+active.title+'（報告可能）';
  const eligible=active.silver?['brook','ridge','sanctum'].includes(path):path===active.route;
  return '地域依頼：'+active.title+' '+active.progress+'/'+active.target+
    (eligible?(active.silver?' ／ 銀紋個体を撃破して勝利すると進行':' ／ 今回の巡回で進行'):' ／ 対象の隠し道を選択');
}
export function renderRegionalCommissionBoard(host,n){
  if(!state.regionalCommissionStatus?.(n))return;
  const root=element('details','','forge-card');
  root.id='regionalCommissionBoard';
  const title=element('summary','地域依頼所');
  const nav=element('div'),body=element('div'),message=element('p','','forge-card-sub');
  nav.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:10px 0';
  message.setAttribute('role','status');
  root.append(title,nav,message,body);host.appendChild(root);
  let tab='quests',notice='',cancelId=null;
  function act(action,okText){
    const result=action();notice=result.ok?okText:'条件を満たしていません。';
    cancelId=null;draw();
  }
  function draw(){
    const s=state.regionalCommissionStatus(n);
    const active=s.contracts.find(c=>c.accepted);
    const ready=s.quests.filter(q=>q.canClaim).length;
    const pending=s.events.filter(e=>e.unlocked&&!e.choice).length;
    title.textContent='地域依頼所　クエスト '+s.quests.filter(q=>q.claimed).length+'/6　探索 '+s.values.events+'/3'+
      (active?'　討伐 '+active.progress+'/'+active.target:'')+
      (ready||pending||active?.canClaim?'　報告・選択あり':'');
    clear(nav);clear(body);
    message.textContent=notice;
    if(!s.available){body.appendChild(line('この章の本編を1つクリアすると開放されます。'));return;}
    const tabs=[['quests','固有クエスト'+(ready?' ('+ready+')':'')],['contracts','討伐依頼'+(active?.canClaim?' (報告)':'')],['events','探索イベント'+(pending?' ('+pending+')':'')]];
    for(const [id,label] of tabs){
      const b=button(label,false,()=>{tab=id;cancelId=null;notice='';draw();});
      b.setAttribute('aria-pressed',String(id===tab));if(id===tab)b.className+=' btn-highlight';
      nav.appendChild(b);
    }
    if(tab==='quests'){
      body.appendChild(line('既に達成した探索・収集・製作・仲間の記録も報告できます。各報酬は一度限りです。'));
      for(const q of s.quests){
        const box=row(q.title,q.brief);
        box.append(line(q.goals.map(g=>g.label+' '+g.value+'/'+g.target).join(' ／ ')),
          line('報酬：'+rewardText(q.reward)),
          button(q.claimed?'報告済み':'報酬を受け取る',!q.canClaim,()=>act(()=>state.claimRegionalQuest(n,q.id),'クエスト報告完了：'+q.title)));
        body.appendChild(box);
      }
    }else if(tab==='contracts'){
      body.appendChild(line('1章につき1件受注可能。受注後に対象を撃破し、ステージを完了すると進行します。報告後は何度でも再受注できます。'));
      for(const c of s.contracts){
        const sealed=c.route==='sanctum'&&!c.unlocked;
        const box=row(sealed?'秘境討伐依頼（未開放）':c.title,sealed?'両道制覇と章ボス撃破が必要です。':c.objective);
        box.append(line((c.accepted?'受注中 '+c.progress+'/'+c.target:c.unlocked?'受注可能':'手がかり3/3で開放')+' ／ 完了 '+c.completed+'回'),
          line('報酬：'+rewardText(c.reward)));
        if(c.accepted){
          if(c.canClaim)box.appendChild(button('討伐を報告',false,()=>act(()=>state.claimRegionalContract(n,c.id),'討伐報告完了：'+c.title)));
          else box.appendChild(button(cancelId===c.id?'確認：受注を取り消す（進捗リセット）':'受注を取り消す',false,()=>{
            if(cancelId!==c.id){cancelId=c.id;draw();return;}
            act(()=>state.cancelRegionalContract(n,c.id),'受注を取り消しました。');
          }));
        }else box.appendChild(button('受注する',!c.unlocked||!!active,()=>act(()=>state.acceptRegionalContract(n,c.id),'受注：'+c.title)));
        body.appendChild(box);
      }
    }else{
      body.appendChild(line('隠し道・秘境を踏破すると出来事が解放されます。各イベントで一つの対応を選び、結果と報酬を記録します。'));
      for(const e of s.events){
        const box=row(e.unlocked?e.title:e.label+'の探索イベント',e.unlocked?e.text:'未発見 — '+e.label+'の守護者を倒して巡回を完了する。');
        if(e.choice)box.append(line('選択済み：'+e.choice.label),line(e.choice.outcome),line('受領済み：'+rewardText(e.choice.reward)));
        else if(e.unlocked)for(const c of e.choices){
          box.append(button(c.label,false,()=>act(()=>state.resolveRegionalEvent(n,e.id,c.id),c.outcome)),line('報酬：'+rewardText(c.reward)));
        }
        body.appendChild(box);
      }
    }
  }
  draw();
}

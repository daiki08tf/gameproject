const conditions = {
  hp:'HP 以下 (%)', mp:'MP 以下 (%)', danger:'ボスの大技予告',
  group:'敵の数 以上', weak:'判明した弱点あり', always:'常に', off:'無効',
};
const actions = {
  heal:'最大回復技', guard:'防御', area:'全体攻撃', weak:'弱点攻撃',
  attack:'通常攻撃', power:'高威力技',
};
const preset = [
  ['hp',30,'heal'], ['danger',0,'guard'], ['group',3,'area'],
  ['weak',0,'weak'], ['mp',20,'attack'], ['always',0,'power'],
];
const plans = ['balanced','safe','save','rush','custom'];
function normalize(rows) {
  return preset.map((base,i)=>{
    const row = rows?.[i];
    if (!Array.isArray(row) || !Object.hasOwn(conditions,row[0]) ||
        !Object.hasOwn(actions,row[2]) || !Number.isFinite(row[1])) return [...base];
    const [when,value,what] = row;
    const count = when === 'group';
    return [when,Math.max(count?1:0,Math.min(count?99:100,Math.round(value))),what];
  });
}
export function profile(state) {
  const p = state.data.autoTactics?.[state.currentJobId];
  return {plan:plans.includes(p?.plan)?p.plan:'balanced',rules:normalize(p?.rules)};
}
export function remember(state,plan,rules) {
  const all = state.data.autoTactics;
  state.data.autoTactics = {...(all && typeof all==='object'?all:{}),
    [state.currentJobId]:{plan:plans.includes(plan)?plan:'balanced',rules:normalize(rules)}};
  state.save();
}

// Rank usable moves without sampling damage rolls or inspecting unknown affinities.
export function decide(engine,target,options,rules,state) {
  const p = engine.player;
  const atk = engine._effectiveAtk?.() ?? p.atk ?? 1;
  const mag = engine._effectiveMag?.() ?? p.mag ?? 1;
  const known = state.enemyElementKnowledge?.(target.type || target.enemyType || target.typeId) || {};
  const weak = Object.values(known).some(n=>n>1.05);
  const matches = {
    hp:n=>p.hp*100<=p.maxHp*n, mp:n=>p.mp*100<=p.maxMp*n,
    group:n=>engine.aliveEnemies.length>=n,
    danger:()=>engine.aliveEnemies.some(e=>e.boss && e.pendingSpecial),
    weak:()=>weak, always:()=>true, off:()=>false,
  };
  const attack = {type:'attack',targetId:target.id};
  for (const [when,n,what] of rules) {
    if (!matches[when](n)) continue;
    if (what==='attack') return attack;
    if (what==='guard') {
      if (engine.aliveEnemies.some(e=>e.pendingSpecial || e.combat3WillUseSkill)) return {type:'guard'};
      continue;
    }
    let best, score=-Infinity;
    for (const {tech:t,command} of options) {
      let value;
      if (what==='heal') {
        if (t.type!=='heal' || p.hp>=p.maxHp) continue;
        value=p.maxHp*(t.healPct||0)+mag*(t.healMagRatio||0);
      } else {
        if (t.type!=='damage' || (what==='area' && t.target!=='allEnemies')) continue;
        const mult = t.element && t.element!=='random' ? known[t.element] ?? 1 : 1;
        if (what==='weak' && !(mult>1.05)) continue;
        value=(t.hybrid?(atk+mag)/2:t.magic?mag:atk)*(t.power??1)*(t.hits||1)*mult;
      }
      if (value>score) { score=value; best=command; }
    }
    if (best) return best;
  }
  return attack;
}

export function editRules(root,rows,jobName) {
  root.replaceChildren();
  const help=document.createElement('small');
  help.textContent=jobName+' ｜ 上から判定。使えない技は次へ。弱点は選択中の敵の判明分のみ。防御は予告時のみ。該当なしなら通常攻撃。';
  root.append(help);
  function button(label,fn,disabled=false) {
    const el=document.createElement('button');
    el.type='button'; el.textContent=label; el.disabled=disabled;
    el.className='btn-sub';
    el.style.cssText='min-height:40px;min-width:42px;padding:4px';
    el.onclick=fn;
    return el;
  }
  function redraw(){ editRules(root,rows,jobName); }
  rows.forEach((row,i)=>{
    const box=document.createElement('div');
    box.style.cssText='display:grid;grid-template-columns:minmax(0,1fr) 74px;gap:6px;border-top:1px solid #554933;padding:9px 0';
    function menu(labels,k,title) {
      const el=document.createElement('select');
      el.style.cssText='background:#252c36;color:#f2d398;font-size:16px;min-width:0;min-height:40px';
      el.setAttribute('aria-label',(i+1)+'番 '+title);
      for (const [key,name] of Object.entries(labels)) el.add(new Option(name,key));
      el.value=row[k];
      el.onchange=()=>{
        row[k]=el.value;
        if (k===0) {
          row[1]=({hp:30,mp:20,group:3})[el.value]??0;
          redraw();
        }
      };
      return el;
    }
    const order=document.createElement('div');
    order.style.cssText='grid-column:1/-1;display:flex;gap:8px;align-items:center;color:#e7cc96';
    const move=d=>{ [rows[i],rows[i+d]]=[rows[i+d],rows[i]]; redraw(); };
    order.append('優先 '+(i+1),button('↑',()=>move(-1),i===0),button('↓',()=>move(1),i===rows.length-1));
    box.append(order,menu(conditions,0,'条件'));
    const val=document.createElement('input');
    val.type='number'; val.inputMode='numeric'; val.value=row[1];
    val.setAttribute('aria-label',(i+1)+'番 しきい値');
    val.style.cssText='min-width:0;font-size:16px;background:#151c24;color:white;text-align:center';
    val.min=row[0]==='group'?1:0; val.max=row[0]==='group'?99:100;
    val.hidden=!['hp','mp','group'].includes(row[0]);
    val.onchange=()=>{row[1]=Math.min(+val.max,Math.max(+val.min,Math.round(+val.value)));val.value=row[1];};
    const action=menu(actions,2,'行動');
    action.style.gridColumn='1/-1';
    box.append(val,action);
    root.append(box);
  });
  root.append(button('初期の6ルールに戻す',()=>{ rows.splice(0,rows.length,...normalize()); redraw(); }));
}

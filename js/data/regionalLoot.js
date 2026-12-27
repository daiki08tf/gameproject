/* v6.3 — chapter target-farm definitions, using the existing equipment model.
   The new rolls happen on a won rematch, independently of existing kill loot.
   Definition IDs and the six collection bits are stable save identities. */
import { EQUIPMENT_LAYER } from './balance.js';
import { gearStatMult } from './chapters.js';
import { WEAPON_TYPES } from './weaponTypes.js';
import { trailSanctum } from './trailSanctums.js';

const THEMES = [
  '暁露','深緑','石印','白霜','熾核','沼灯','風鐸','闇燭',
  '鏡背','錆冠','灰冠','雷羽','蒼晶','腐葉','燐鉄','潮紋',
  '白鐘','星砂','蝕月','黒脈','炭灰','反照','雷墓','虚種',
  '境紋','零外','遠信','監査','逆照','応答','反復','裏鍵',
  '空白','参照','双焦','余枝','棄却','片影','脈枝','薄層',
  '未耕','白点','黙印','外縁','端紋','返声','谷音','源泉',
];
const ARMOR_SLOTS = ['shield','head','body','accessory'];
const ARMOR_NAMES = {shield:'盾',head:'冠',body:'外套',accessory:'護符'};
const ARMOR_STATS = {
  shield:{def:1,hp:1.5},head:{def:.6,mag:.5,mp:1},body:{def:1,hp:2},
};
const TRINKETS = [
  {def:.9,hp:1.15},{spd:.95,crit:.75},{mag:.95,mp:.65},{atk:.95,crit:.65},
];
const FAMILIES = Object.keys(WEAPON_TYPES);
const SOURCE_ROWS = Object.freeze([
  {key:'field_weapon',bit:1,label:'前半の本編再戦',chance:.20},
  {key:'field_gear',bit:2,label:'後半・章ボスの本編再戦',chance:.24},
  {key:'brook',bit:4,label:'浅瀬の制覇',chance:.30},
  {key:'ridge',bit:8,label:'険路の制覇',chance:.35},
  {key:'sanctum_gear',bit:16,label:'秘境の制覇',chance:.28},
  {key:'sanctum_weapon',bit:32,label:'秘境の制覇',chance:.08},
].map(Object.freeze));
export const REGION_LOOT_ALL_BITS = 63;
export const REGION_RARE_CLEAR_CHANCE = Object.freeze({rare:.12,elite:.06});

// Fixed weapon identity: modest, family-specific alternatives, not a new
// effect system. The existing combat engine owns all trigger/effect behavior.
const SIGNATURES = {
  sword:{name:'返刃',trigger:'onGuard',kind:'guardCounter',power:.28,desc:'防御時、次の被弾にATKの28%で反撃'},
  axe:{name:'追断',trigger:'passive',kind:'executioner',power:.12,hpThreshold:.25,desc:'HP25%以下のBoss・Eliteへのダメージ+12%'},
  staff:{name:'還響',trigger:'onSkill',kind:'spellMpRefund',chance:.25,power:.20,spellOnly:true,desc:'呪文使用時25%で消費MPの20%を還元'},
  bow:{name:'穿環',trigger:'passive',kind:'bossDmg',power:.10,desc:'Boss・Eliteへのダメージ+10%'},
  dagger:{name:'先影',trigger:'passive',kind:'firstStrikeBonus',power:.10,desc:'先攻時のダメージ+10%'},
  knuckle:{name:'吸息',trigger:'onHit',kind:'lifesteal',chance:1,power:.025,desc:'命中ダメージの2.5%をHP回復'},
  instrument:{name:'残律',trigger:'passive',kind:'mpCostReduce',power:.08,desc:'呪文消費MPを8%軽減'},
  rod:{name:'微光',trigger:'passive',kind:'regen',power:.004,desc:'毎秒最大HPの0.4%を回復'},
};
const round = n => Math.round(n*10)/10;
export const regionalGearBudget = (slot,chapter,ratios,scale) => Object.fromEntries(Object.entries(ratios)
  .map(([stat,ratio])=>[stat,round(EQUIPMENT_LAYER.BASE_POWER[slot] * EQUIPMENT_LAYER.RARITY_MULT.epic *
    ratio * gearStatMult(stat,chapter) * scale)]));

export function regionalLootTheme(chapterNum) {
  return Number.isInteger(chapterNum) ? THEMES[chapterNum-1] || null : null;
}

export function regionalLootSources(chapterNum) {
  if (!Number.isInteger(chapterNum) || !THEMES[chapterNum-1]) return [];
  return SOURCE_ROWS.map(row=>({...row,id:'ch'+chapterNum+'_region_'+row.key}));
}

// Called once by equipment.js, with the existing chapter specifications.
// All four non-weapon slots appear once per chapter; both weapons use
// existing families and the same stat scaling as story gear.
export function buildRegionalLootItems(chapterSpecs) {
  const items=[];
  for (const ch of chapterSpecs) {
    const n=ch.num,theme=THEMES[n-1],site=trailSanctum(n),rows=regionalLootSources(n);
    if (!theme || !site || !WEAPON_TYPES[ch.weaponType]) continue;
    const family=ch.weaponType;
    let alternate=FAMILIES[(n-1)%FAMILIES.length];
    if (alternate===family) alternate=FAMILIES[n%FAMILIES.length];
    const armor=ARMOR_SLOTS.map((_,i)=>ARMOR_SLOTS[(n-1+i)%ARMOR_SLOTS.length]);
    const role=site.material==='ore'?0:site.material==='hide'?1:2;
    const rareRarity=n<=8?'epic':'legendary';
    const sanctumRarity=n<=15?'legendary':'mythic';
    const gearNames=['旅装','浅瀬','険路','封蔵'];
    const meta=(row,rarity)=>({
      id:row.id,rarity,regionalLoot:{chapter:n,key:row.key,bit:row.bit,source:row.label},
      lore:row.key.startsWith('sanctum') ? site.label+'で見つかる、'+site.foe+'ゆかりの装備。'
        : theme+'の地で繰り返し探索する者に伝わる装備。',
    });
    const weapon=(row,type,rarity,scale,unique=false)=>{
      const wt=WEAPON_TYPES[type];
      const ratios=Object.fromEntries(['atk','mag','spd','crit'].map(k=>[k,wt[k]]));
      // A field weapon favors speed or defense-oriented utility; the named
      // weapon trades a little raw offense for its fixed identity.
      if(unique){ratios.atk*=.96;ratios.mag*=.96;}
      else {ratios.spd*=1.10;ratios.crit*=.95;}
      const signature=SIGNATURES[type];
      return {...meta(row,rarity),name:unique?theme+'の秘装・'+signature.name+wt.name:theme+'の巡行'+wt.name,
        slot:'weapon',weaponType:type,stats:regionalGearBudget('weapon',n,ratios,scale),
        ...(unique?{unique:true,effects:[{...signature,name:theme+'・'+signature.name}]}:{})};
    };
    const gear=(row,slot,label,rarity,scale,offset)=>{
      const ratios=slot==='accessory'?TRINKETS[(role+offset)%TRINKETS.length]:ARMOR_STATS[slot];
      return {...meta(row,rarity),name:theme+'の'+label+ARMOR_NAMES[slot],slot,
        stats:regionalGearBudget(slot,n,ratios,scale)};
    };
    items.push(weapon(rows[0],family,'epic',.84));
    items.push(gear(rows[1],armor[0],gearNames[0],'epic',.85,0));
    items.push(gear(rows[2],armor[1],gearNames[1],rareRarity,.93,1));
    items.push(gear(rows[3],armor[2],gearNames[2],rareRarity,1.02,2));
    items.push(gear(rows[4],armor[3],gearNames[3],sanctumRarity,1.08,3));
    items.push(weapon(rows[5],alternate,sanctumRarity,1.03,true));
  }
  return items;
}

function mainStages(chapter) {
  return (chapter?.stages||[]).filter(s=>/^\d+-\d+$/.test(s.id) && !s.branch && !s.bounty);
}
export function regionalFieldTarget(chapter,stage) {
  const rows=regionalLootSources(chapter?.num),main=mainStages(chapter);
  const index=main.findIndex(s=>s.id===stage?.id);
  if (!rows.length || !/^ch\d+$/.test(chapter?.id||'') || index<0 ||
      stage.branch || stage.bounty || stage.isAbyss || stage.isRift || stage.arenaTraining ||
      stage.settlementDefenseIncidentId || stage.secretRealm || stage.keyDungeon) return null;
  return rows[stage.boss || index>=Math.ceil(main.length/2) ? 1:0];
}

// Source eligibility and roll chances are fixed per won rematch, not per kill.
// Natural Rare/Elite defeats qualify at most one additional roll.
// The first discovery of the sanctum armor is certain even on a pre-v6.3 save.
export function regionalClearCandidates(chapter,stage,trail,{pathId=null,rare=false,elite=false}={}) {
  const field=regionalFieldTarget(chapter,stage);
  if (!field || !trail) return [];
  const rows=regionalLootSources(chapter.num),out=[field];
  const path=trail.open && trail.paths?.some(p=>p.id===pathId) ? pathId:null;
  if (path==='brook'||path==='ridge') out.push(rows[path==='brook'?2:3]);
  else if (rare||elite) out.push({key:'natural',chance:rare?REGION_RARE_CLEAR_CHANCE.rare:REGION_RARE_CLEAR_CHANCE.elite,pool:rows.slice(2,4)});
  if (path==='sanctum' && trail.sanctumUnlocked && stage.id===trail.finalStageId) {
    out.push({...rows[4],chance:trail.lootMask & rows[4].bit ? rows[4].chance:1},rows[5]);
  }
  return out;
}

export function rollRegionalClearLoot(candidates,rng=Math.random) {
  const drops=[];
  for (const row of candidates) {
    if (row.chance<1 && rng()>=row.chance) continue;
    drops.push(row.pool ? row.pool[Math.min(row.pool.length-1,Math.floor(rng()*row.pool.length))]:row);
  }
  return drops;
}

export function regionalLootCount(mask) {
  return SOURCE_ROWS.filter(row => (mask|0) & row.bit).length;
}

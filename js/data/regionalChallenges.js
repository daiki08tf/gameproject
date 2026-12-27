/* v6.7 – optional horizontal chapter challenges, NOT story stages.
   Three original boss encounters and three clear-only reward items per chapter.
   The IDs remain separate from both the old chapter and v6.1–6.6 systems. */
import { regionalLootTheme, regionalGearBudget } from './regionalLoot.js';
import { trailSanctum } from './trailSanctums.js';
import { WEAPON_TYPES } from './weaponTypes.js';

const NAMES=[
 ['晨牙の門衛','根渡りの封庫','暁を喰む金角'],
 ['深森の枝騎士','年輪の迷庭','根脈の古王'],
 ['刻印の石巨兵','封蝋の墓廊','千印の封帝'],
 ['白霜の角騎士','凍鏡の氷宮','冬至の氷冠'],
 ['熾核の焼鎧将','黒熔岩の炉殿','熔星の炎竜'],
 ['沼灯の甲兵','浮島の水牢','淀みの深海后'],
 ['風鐸の飛槍士','雲間の鐘殿','天縫いの羽冠'],
 ['闇燭の夜衛','無灯の祭廊','灯滅の冥王'],
 ['鏡背の影剣士','逆影の迷宮','鏡界の双面主'],
 ['錆冠の古闘士','挑戦者の控殿','敗血の闘王'],
 ['灰冠の廃城将','水門の地下廊','灰城の葬君'],
 ['雷羽の嵐衛','雷雲の空殿','鳴雷の天主'],
 ['蒼晶の晶甲将','共鳴の晶洞','蒼響の晶帝'],
 ['腐葉の蔓衛','毒花の根迷宮','根滅の花冠'],
 ['燐鉄の廃機将','冷却炉の奥殿','無灯炉の統括機'],
 ['潮紋の海槍士','退潮の石殿','深潮の海皇'],
 ['白鐘の巡礼将','白夜の鐘廊','無夜の聖冠'],
 ['星砂の砂騎士','落星の砂窟','星屑の夜皇'],
 ['蝕月の月影将','影泉の月廊','月蝕の双冠'],
 ['黒脈の溝守','始原の脈迷宮','深脈の眠王'],
 ['炭灰の残火将','炭焼きの灰廊','残燠の焔帝'],
 ['反照の氷槍士','玻璃の裏窟','氷像の反転王'],
 ['雷墓の古墳将','雷痕の石棺廊','空棺の雷冠'],
 ['虚種の枯庭将','落種の無花庭','枯種の虚妃'],
 ['境紋の門塞将','王座の基礎殿','境界の古冠'],
 ['零外の接続衛','保留槽の閉塞廊','零外の遮断主'],
 ['遠信の巡回衛','反響の信号迷宮','遠響の受信主'],
 ['監査の照合兵','点検孔の監査殿','未照合の審判機'],
 ['逆照の追光衛','反転窓の裏廊','逆焦点の光主'],
 ['応答の残響将','余白の再応答室','無応答の核王'],
 ['反復の伝令衛','再送の折返廊','非反復の文法主'],
 ['裏鍵の封鎖将','八鍵の沈黙殿','対向端の鍵王'],
 ['空白の時標衛','欠刻の保管棚','無時の記録者'],
 ['参照の窓番','座標の隣接廊','無記名の参照主'],
 ['双焦の走査衛','重影の照合殿','盲点の観測王'],
 ['余枝の巡回者','分岐の綴じ迷宮','未閉鎖の記録主'],
 ['棄却の重装衛','淘汰の底面殿','残印の裁定主'],
 ['片影の追光将','暗角の光路','照明外の影王'],
 ['脈枝の核守','分岐核の外環廊','共鳴枝の深王'],
 ['薄層の装殻将','層間の透過殿','積層の空隙主'],
 ['未耕の畦槍衛','分流圃の根廊','混じらぬ土の王'],
 ['白点の迷走衛','無座標の石径','位置なき白冠'],
 ['黙印の封箱衛','黙録棚の封廊','無声の記録王'],
 ['外縁の突風衛','風孔の荒廊','囲い外の嵐皇'],
 ['端紋の支柱衛','接続端の旧畦廊','断端の境王'],
 ['返声の残火衛','応答畦の残響廊','返礼なき火王'],
 ['谷音の共鳴将','伏流の響迷宮','水音の集声王'],
 ['源泉の静衛','囁き水源の石環宮','源泉の無音皇'],
];
const TYPES=['warden','vault','sovereign'];
const LABELS=['地域強敵','封蔵迷宮','隠しボス'];
const STATS=[
 {hp:1.28,atk:1.28,def:1.08,speed:1.03,xp:1.20,gold:1.20},
 {hp:1.50,atk:1.35,def:1.13,speed:1.06,xp:1.38,gold:1.38},
 {hp:1.85,atk:1.44,def:1.18,speed:1.10,xp:1.60,gold:1.60},
];
const FAMILIES=Object.keys(WEAPON_TYPES);
const weaponEffects=[
 {name:'封印返し',trigger:'onGuard',kind:'guardCounter',power:.35,desc:'防御後、次の被弾にATKの35%で反撃'},
 {name:'終局の刃',trigger:'passive',kind:'bossDmg',power:.12,desc:'Boss・Eliteへのダメージ+12%'},
 {name:'還流',trigger:'passive',kind:'mpCostReduce',power:.09,desc:'呪文消費MP-9%'},
 {name:'初動穿ち',trigger:'passive',kind:'firstStrikeBonus',power:.10,desc:'先攻時のダメージ+10%'},
];
const profileFor=(n,i,theme)=>{
  const normal=n===1?'grunt':'ch'+n+'_normal',fast=n===1?'fast':'ch'+n+'_fast',tank=n===1?'tank':'ch'+n+'_tank';
  const style=(n+i)%3;
  const names=['封鎖','追襲','反響'];
  const hints=[
    '守護役を先に排除して防御補正を解除。形態変化後の強化に備えて防御を固めよう。',
    '俊敏な取り巻きを優先し、攻撃予兆を防御で受けよう。終盤の加速前に削り切る。',
    '増援を処理しながらMPを管理。形態変化のたびに使える行動が増える。',
  ];
  const escort=style===0?{type:tank,count:1,guard:true}:style===1?{type:fast,count:1}:{type:normal,count:1};
  const startEscorts=[escort,...(i===2?[{type:tank,count:1,guard:true}]:[])];
  const phases=[
    {ratio:i===0?.60:.72,name:theme+'・'+names[style]+'開始',...(style===0?{defMult:1.12}:style===1?{spdMult:1.12}:{atkMult:1.10}),spawn:[{...escort}]},
    ...(i>=1?[{ratio:.40,name:theme+'・第二相',atkMult:1.15,spdMult:1.06,spawn:[{type:fast,count:1}],accelerateBossAI:.78}]:[]),
    ...(i===2?[{ratio:.16,name:theme+'・最終解放',atkMult:1.20,spdMult:1.08,defMult:.92,accelerateBossAI:.65}]:[]),
  ];
  return {id:'regional-'+n+'-'+TYPES[i],dangerTags:style===0?['guard','phase']:style===1?['haste','burst']:['adds','phase'],
    counterHint:hints[style],startEscorts,guardDefMult:1.35+i*.12,phases,
    ai:{slam:true,charge:style!==0,projectile:style===2||i===2,summon:false}};
};
function build(n){
  const theme=regionalLootTheme(n),site=trailSanctum(n),tier=Math.floor((n-1)/12);
  return TYPES.map((kind,i)=>{
    const id='regional-challenge-'+n+'-'+kind,enemyType='regional_trial_'+n+'_'+kind;
    const localName=NAMES[n-1][i],name=localName.startsWith(theme)?localName:theme+'・'+localName,bossName=i===1?name+'の封守':name,profile=profileFor(n,i,theme);
    const slot=i===0?'accessory':i===1?['head','body','shield'][(n-1)%3]:'weapon',family=FAMILIES[(n-1)%FAMILIES.length];
    const wt=WEAPON_TYPES[family];
    const ratios=slot==='accessory'?{hp:1.2,def:.65,spd:.4}:slot==='head'?{def:.8,mag:.5,mp:1}:slot==='body'?{def:1,hp:2}:slot==='shield'?{def:1.15,hp:1.5}:{atk:wt.atk,mag:wt.mag,spd:wt.spd,crit:wt.crit};
    const suffix={accessory:'討伐証輪',head:'封蔵冠',body:'封蔵鎧',shield:'封蔵盾',weapon:'王装'+wt.name}[slot];
    const rarity=i===2?(n<=8?'legendary':'mythic'):n<=8?'epic':n<=24?'legendary':'mythic';
    const effect=weaponEffects[(n-1)%weaponEffects.length];
    const item={id:'ch'+n+'_challenge_'+kind,name:theme+'の'+suffix,slot,rarity,stats:regionalGearBudget(slot,n,ratios,[1.03,1.11,1.14][i]),
      regionalChallengeLoot:{chapter:n,kind,stageId:id},lore:bossName+'を制した者に授けられる装備。',
      ...(slot==='weapon'?{weaponType:family,unique:true,effects:[{...effect,name:theme+'・'+effect.name}]}:{})};
    return {id,chapter:n,kind,label:LABELS[i],name,bossName,enemyType,profile,stats:STATS[i],item,
      firstStones:[3,5,8][i],repeatStones:[1,2,3][i],repeatChance:[.20,.25,.16][i],material:site.material,firstMaterial:[3,5,8][i]+tier,
      lore:i===0?'両方の隠し道の守護者が退いた後、古い門の番人が姿を現す。':i===1?site.label+'の奥に残る封蔵。連戦を越え、最後の番人を退けよ。':'封蔵を突破し、探索の記録を完成させた者だけが見つける最奥の主。'};
  });
}
export const REGIONAL_CHALLENGES=Object.freeze(Array.from({length:48},(_,i)=>build(i+1)).flat());
export const REGIONAL_CHALLENGE_EQUIPMENT=Object.freeze(REGIONAL_CHALLENGES.map(d=>d.item));
const byId=new Map(REGIONAL_CHALLENGES.map(d=>[d.id,d])),byEnemy=new Map(REGIONAL_CHALLENGES.map(d=>[d.enemyType,d]));
export const regionalChallengeDef=id=>byId.get(id)||null;
export const regionalChallengeForEnemy=type=>byEnemy.get(type)||null;
export const regionalChallengesForChapter=n=>Number.isInteger(n)&&n>=1&&n<=48?REGIONAL_CHALLENGES.slice((n-1)*3,n*3):[];
export function regionalChallengeUnlocked(def,chapter,data){
  if(!def||chapter?.id!=='ch'+def.chapter)return false;
  const marks=Number(data.trailJournal?.[chapter.id]?.marks)||0;
  const final=chapter.stages.find(s=>s.boss),cleared=id=>!!data.stageProgress?.[id]?.cleared;
  if(!final||!cleared(final.id)||(marks&3)!==3)return false;
  if(def.kind==='warden')return true;
  if(!(marks&4)||!cleared('regional-challenge-'+def.chapter+'-warden'))return false;
  if(def.kind==='vault')return true;
  const events=data.regionalCommissions?.[chapter.id]?.events;
  const complete=['record','salvage'].includes(events?.brook)&&['map','repair'].includes(events?.ridge)&&['preserve','restore'].includes(events?.sanctum);
  return cleared('regional-challenge-'+def.chapter+'-vault')&&complete;
}
export const regionalChallengeRequirements=def=>def.kind==='warden'?'章ボス撃破と両隠し道制覇':def.kind==='vault'?'地域強敵撃破と秘境制覇':'封蔵迷宮制覇と地域探索イベント3件解決';
export function buildRegionalChallengeStage(def,chapter){
  if(!def||chapter?.id!=='ch'+def.chapter)return null;
  const final=chapter.stages.find(s=>s.boss);if(!final)return null;
  const n=def.chapter,i=TYPES.indexOf(def.kind),normal=n===1?'grunt':'ch'+n+'_normal',fast=n===1?'fast':'ch'+n+'_fast',tank=n===1?'tank':'ch'+n+'_tank';
  const wave=(type,count)=>({type,count,interval:1});
  const waves=i===0?[]:i===1?[wave(normal,3),wave(fast,2),wave(tank,2),wave(normal,2)]:[wave(tank,1),wave(fast,2)];
  waves.push(wave(def.enemyType,1));
  return {id:def.id,name:def.name,boss:true,branch:true,regionalChallenge:def,recLevel:Math.min(99999,Math.max(final.recLevel+1,Math.round(final.recLevel*[1.10,1.20,1.32][i]))),
    waves,rewards:{gold:Math.round(final.rewards.gold*[1.1,1.45,1.65][i]),exp:Math.round(final.rewards.exp*[1.1,1.45,1.65][i])},
    dropTable:(final.dropTable||[]).map(row=>({...row})),dropRegionTags:[...(final.dropRegionTags||[])],
    ...(Number.isFinite(final.itemPowerTarget)?{itemPowerTarget:Math.min(10000,Math.round(final.itemPowerTarget*[1.05,1.10,1.15][i]))}:{}),
  };
}

// The full historical catalog stays readable for saves, technique IDs and fusion metadata.
// Only the six paths below participate in normal career progression.
import { allJobs as legacyAllJobs, getJob as legacyGetJob, computeStats as legacyComputeStats, TIER_INFO } from './jobs.js';
import { SPELLS } from './spells.js';
import { fusionRuntimeJobs } from './fusionRuntime.js';
import { computeC1JobStats, getC1RuntimeJob, C1_TO_LEGACY_HOST } from './jobIdentityMigration.js';

const LEGACY = legacyAllJobs();
const BASIC = LEGACY.filter(j => j.tier === 'basic');
const SPECIAL = LEGACY.filter(j => j.tier === 'special');
const HERO = LEGACY.filter(j => j.tier === 'hero');
const FUSIONS = fusionRuntimeJobs(LEGACY);

// Of the 105 auto-generated Fusion pairs, only the 30 with hand-authored
// legacy content (source==='legacy') stay in the active roster; the 75 pure
// auto-generated pairs are excluded (kept in FUSIONS below only for save-id
// compatibility / getJob() fallback). Sourcing the 30 from FUSIONS rather
// than straight from LEGACY keeps their multi-weapon-affinity metadata
// (.weapons, merged from both parents) that fusionRuntimeJobs() adds.
const LEGACY_ADVANCED_IDS = new Set(LEGACY.filter(j => j.tier === 'advanced').map(j => j.id));
const ADVANCED = FUSIONS.filter(f => LEGACY_ADVANCED_IDS.has(f.id));

// Graft each surviving C1 identity's unique combat loop onto the tiered
// advanced job it was originally drawn from (e.g. c1_vanguard's Pressure
// loop -> battlemaster, the warrior+fighter fusion its own `sources` name).
// Everything else about that job (name, tier, requires, skills, spells,
// weapon affinities) stays exactly what it was.
const GRAFTED_ADVANCED = ADVANCED.map((job) => {
  const c1Id = Object.entries(C1_TO_LEGACY_HOST).find(([, hostId]) => hostId === job.id)?.[0];
  const c1Combat = c1Id ? getC1RuntimeJob(c1Id)?.c1Combat : null;
  return c1Combat ? Object.freeze({ ...job, c1Combat }) : job;
});
const ARCHIVE = new Map([...BASIC,...GRAFTED_ADVANCED,...SPECIAL,...HERO].map(j=>[j.id,j]));
export const CAREERS = Object.freeze([
  ['warrior','paladin','battlemaster'],
  ['fighter','fistsaint','ninja'],
  ['mage','archmage','spellblade'],
  ['priest','pope','sage'],
  ['thief','assassinfist','treasurehunter'],
  ['hunter','beasttamer','spiritking'],
].map(row=>Object.freeze(row)));
const titles={
  paladin:'聖騎士',battlemaster:'狂戦士',assassinfist:'暗殺者',pope:'大神官',
  hunter:'魔物使い',beasttamer:'魔獣使い',spiritking:'召喚士',
};
const descriptions={
  priest:'光弾で攻撃し、傷ついたら回復呪文で立て直す。',
  paladin:'聖盾で守りを固め、回復と反撃を両立する。',
  fistsaint:'連続攻撃を重ねて連環拳の威力を引き出す。',
  archmage:'炎・氷・雷の上位呪文で敵を一掃する。',
  spellblade:'攻撃と魔力の高い方を重視して属性剣を放つ。',
  sage:'攻撃と回復の呪文を使い分け、魔法障壁で身を守る。',
  assassinfist:'急所を狙う会心攻撃と、瀕死からの一撃に特化する。',
  treasurehunter:'発掘と目利きで戦利品を集める。くらやみ斬りで弱らせ、影狩りで追撃する。',
  hunter:'弓で敵を足止めし、仲間の攻撃威力を10%上げる。',
  beasttamer:'獣化と咆哮で前線を支え、仲間の攻撃威力を25%上げる。',
  spiritking:'精霊の矢と号令を使う。4ターンごとに精霊が追撃し、敵に印を付けて乱れ矢を強化する。',
  battlemaster:'破甲撃で防御を崩し、HP半分以下で攻撃力が20%上がる。',
  pope:'祈りと聖域で守りを固め、神罰で反撃する。',
  hero:'異なる3系統を極めた者。光の剣はボスと強敵に追加ダメージを与える。',
};
function career(id,tier,parent){
  const base=ARCHIVE.get(id);
  if(!base)throw Error('Missing career '+id);
  // Give auto battle a turn to follow the debuff with Shadow Hunt.
  const skills=id==='treasurehunter'
    ? Object.freeze([...base.skills,
        {...ARCHIVE.get('thief').skills.find(s=>s.id==='thief_dark_slash'),cooldownTurns:1},
        {...ARCHIVE.get('scoutmaster').skills.find(s=>s.id==='scoutmaster_shadowhunt'),learnLevel:20}])
    : base.skills;
  const spells=id==='priest'
    ? Object.freeze([...base.spells,{...SPELLS.priest_light,learnLevel:1}])
    : base.spells;
  return Object.freeze({...base,skills,spells,tier,name:titles[id]||base.name,desc:descriptions[id]||base.desc,
    requires:Object.freeze(parent?[parent]:[]),requiresCount:undefined});
}
const ALL=Object.freeze([
  ...CAREERS.map(([id])=>career(id,'basic')),
  ...CAREERS.flatMap(([parent,...ids])=>ids.map(id=>career(id,'advanced',parent))),
  career('hero','hero'),
]);
const BY_ID = new Map(ALL.map(j => [j.id, j]));

export function getJob(id) { return BY_ID.get(id) || ARCHIVE.get(id) || FUSIONS.find((job) => job.id === id) || legacyGetJob(id); }
export function allJobs() { return [...ALL]; }
export function jobsByTier(tier) { return ALL.filter(j => j.tier === tier); }
export function fusionJobs() { return [...FUSIONS]; }
export function computeStats(jobId, level) {
  const c1 = computeC1JobStats(jobId, level); if (c1) return c1;
  const legacy = legacyGetJob(jobId);
  if (legacy) return legacyComputeStats(jobId, level);
  const job = getJob(jobId), tier = TIER_INFO.advanced, L = Math.max(1, level), base = {hp:40,mp:15,atk:8,def:7,mag:7,spd:5,crit:1};
  const growth = {hp:8,mp:3,atk:2,def:2,mag:2,spd:0.3,crit:0.15};
  const out = {};
  for (const k of Object.keys(base)) out[k] = base[k] * job.profile[k] * tier.baseMult + growth[k] * job.profile[k] * tier.growthMult * (L - 1);
  for (const k of ['hp','mp','atk','def','mag']) out[k] = Math.round(out[k]);
  out.spd = Math.round(out.spd * 10) / 10; out.critPct = Math.min(100, Math.round((5 + out.crit * .8) * 10) / 10); return out;
}
export function masteredPaths(mastered) {
  return CAREERS.filter(([,a,b])=>mastered.has(a)||mastered.has(b)).length;
}
export function isCareer(id){return BY_ID.has(id);}
export function isUnlocked(id,mastered) {
  const job=BY_ID.get(id);
  if(!job)return false;
  if(job.tier==='basic'||mastered.has(id))return true;
  if(id==='hero')return masteredPaths(mastered)>=3 || SPECIAL.filter(j=>mastered.has(j.id)).length>=3;
  return mastered.has(job.requires[0]);
}
export function unlockRequirementText(id) {
  const job=BY_ID.get(id);
  if(!job)return '旧セーブ専用';
  if(job.tier==='basic')return '最初から選択可能';
  if(id==='hero')return '異なる3系統で上級職を1つずつマスター';
  return getJob(job.requires[0]).name+'をマスター';
}
export const TIERS = TIER_INFO;

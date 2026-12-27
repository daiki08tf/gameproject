/* v6.8 — regional logistics. No new currency or drop-table changes. */
import {chapterMult} from './chapters.js';
import {regionalLootTheme} from './regionalLoot.js';
import {trailSanctum} from './trailSanctums.js';

const profiles=[
  {id:'gather',label:'採集隊',cycles:2,hall:1,ranch:1,min:1,max:2,marks:0,roles:['speed','support'],fields:['soar'],offer:'採集資材便'},
  {id:'survey',label:'険路調査隊',cycles:3,hall:3,ranch:2,min:1,max:3,marks:3,roles:['guardian','breaker','attacker'],fields:[],offer:'街道交換便'},
  {id:'sanctum',label:'秘境保全隊',cycles:4,hall:5,ranch:3,min:2,max:3,marks:7,roles:['support','debuffer','guardian'],fields:[],offer:'秘境保全資材便'},
];
const gold=(n,base)=>Math.round(chapterMult(n)*base);
const mats=['wood','ore','hide'];
function build(n){
  const theme=regionalLootTheme(n),site=trailSanctum(n),tier=Math.floor((n-1)/12),material=site.material;
  const supply=mats[(mats.indexOf(material)+1)%3];
  const terrain={ore:['breaker','guardian'],hide:['speed','specialist'],wood:['sustain','support']}[material];
  const missions=profiles.map((p,i)=>({
    ...p,roles:[...new Set([...p.roles,terrain[i===1?0:1]])],fields:i===0||material==='hide'?['soar']:[],chapter:n,name:theme+'・'+(i===2?site.label+' '+p.label:p.label),
    description:i===0?'安全な外縁で資材を採集する。':i===1?'両方の隠し道を巡り、交易街道の足場を調査する。':'守護者を退けた秘境の保全と資材回収を行う。',
    cost:{gold:gold(n,45+35*i),materials:{[supply]:1+i}},
    reward:{materials:{[material]:5+2*i+tier,...(i===2?{veilstone:1+Math.floor(tier/2)}:{})},essence:i?1+tier+i:0,manastone:i===2?1+tier:0},
    exp:30+10*tier+25*i,
  }));
  const offers=profiles.map((p,i)=>({
    id:p.id,name:theme+'・'+p.offer,chapter:n,
    cost:{gold:gold(n,80+55*i),materials:i?{[supply]:3+i+tier}:{}},
    reward:{materials:{[material]:7+2*i+tier,...(i===2?{veilstone:2+Math.floor(tier/2)}:{})},essence:i?2+i+tier:0,manastone:i===2?2+tier:0},
  }));
  return {chapter:n,theme,site:site.label,material,missions,offers,
    route:{name:theme+'資材街道',cost:{gold:gold(n,180),materials:{[supply]:5+tier,[material]:3+tier}}}};
}
export const REGIONAL_EXPEDITION_REGIONS=Object.freeze(Array.from({length:48},(_,i)=>build(i+1)));
export function regionalExpeditionRegion(n){return Number.isInteger(n)?REGIONAL_EXPEDITION_REGIONS[n-1]||null:null;}

/* v7.0 — regional civic progression, independent of the original settlement hall.
   Rank is derived from completed projects, reputation from canonical achievements. */
import {chapterMult} from './chapters.js';
import {regionalGearBudget,regionalLootTheme} from './regionalLoot.js';
import {regionalIndustryRegion} from './regionalIndustry.js';
import {trailSanctum} from './trailSanctums.js';

export const REGIONAL_DEVELOPMENT_RANKS=Object.freeze(['未開拓','野営地','開拓集落','交易拠点','産業都市','自治都市']);
const MATERIALS=['wood','ore','hide'];
const NAMES=[
 ['ネリ','ロウサ','エルナ'],['アルヴ','メイラ','ドラン'],['シラト','カリス','ルド'],['ミレイ','フリム','ヘルタ'],
 ['ユノ','ゼルク','アトラ'],['リュエ','パルナ','モルイ'],['ウェル','リゼン','カイラ'],['ナハト','セノア','ヴァル'],
 ['アイネ','レクス','ソリヤ'],['セイル','バルト','オルカ'],['フェン','アリエ','レダン'],['リーヴ','トルサ','ネルク'],
 ['シエル','ミラト','クオン'],['ナノハ','ユルナ','ラティ'],['イリス','ガロウ','ネイト'],['ミオラ','ナイル','セレク'],
 ['レフィ','ソルン','アニエ'],['ティナ','アステ','イオル'],['ルナイ','ベリア','カセル'],['ネヴァ','オズマ','ユリク'],
 ['ロカ','メルク','ザイナ'],['ユリア','グラフ','イーヴ'],['エンナ','ライゼ','オルド'],['シーナ','ヴェリ','ミルゼ'],
 ['カルン','エルク','ゼノア'],['ノル','エヴィ','セクタ'],['リュン','エリオ','ウィル'],['セラト','ケルン','アディ'],
 ['フェル','ライナ','ノエル'],['イオネ','オルム','リサク'],['ミト','レイヴ','アセル'],['キリカ','ソレン','ヴィト'],
 ['アマネ','ルクス','ティル'],['リオル','ヴェン','マキナ'],['サラト','クロム','リーデ'],['ユエ','アルム','フィズ'],
 ['アーク','レシア','オニル'],['ネア','シグル','マルナ'],['エノ','ルシア','ルフト'],['シオン','ヴィオ','ラゼル'],
 ['ナギ','トーヴ','ミナト'],['キイ','レイカ','オスロ'],['モエ','アデル','ツムギ'],['ヴァン','リオネ','イルマ'],
 ['ヒナ','セルノ','アオイ'],['レン','コハク','リテル'],['ミズハ','エイダ','ロア'],['セイ','ナユタ','ミラル'],
];
const gold=(n,base)=>Math.round(chapterMult(n)*base);
function build(n){
  const theme=regionalLootTheme(n),industry=regionalIndustryRegion(n),site=trailSanctum(n),primary=industry.primary,supply=industry.supply;
  const tier=Math.floor((n-1)/12),[refined,component,specialty]=industry.products.map(g=>g.id);
  const [guide,merchant,artisan]=NAMES[n-1];
  const ranks=[
    {id:'camp',rank:1,name:theme+'の野営地整備',facility:theme+'の旅人宿',hall:1,reputation:2,need:[],cost:{gold:gold(n,65),materials:{[primary]:4+tier,[supply]:2}}},
    {id:'survey',rank:2,name:theme+'の隠し道復旧',facility:theme+'の探索記録庫',hall:3,reputation:14,need:['routes'],cost:{gold:gold(n,120),materials:{[primary]:6+tier,[supply]:4}}},
    {id:'market',rank:3,name:theme+'の街道市場建設',facility:theme+'の地域市場',hall:5,reputation:28,need:['route'],cost:{gold:gold(n,200),materials:{[primary]:8+tier,[supply]:5}}},
    {id:'guild',rank:4,name:theme+'の職人組合設立',facility:theme+'の産業会館',hall:8,reputation:45,need:['industry'],cost:{gold:gold(n,320),materials:{[supply]:6+tier},goods:{[refined]:3,[component]:2}}},
    {id:'council',rank:5,name:theme+'の自治都市設立',facility:theme+'の保全議会',hall:10,reputation:70,need:['sanctum','challenge','atelier','delivery'],cost:{gold:gold(n,500),manastone:2+tier,materials:{veilstone:1+tier},goods:{[component]:3,[specialty]:3}}},
  ];
  const charmRatios=primary==='ore'?{def:.8,hp:1.0}:primary==='hide'?{spd:.8,crit:.65}:{mag:.8,mp:.9};
  const slot=['shield','head','body'][(n-1)%3],slotNames={shield:'自治盾',head:'保全冠',body:'議会外套'};
  const ratios={shield:{def:1,hp:1.5},head:{def:.65,mag:.55,mp:.9},body:{def:1,hp:1.9}};
  const effects={
    ore:{name:'街道守護',trigger:'onGuard',kind:'guardCounter',power:.28,desc:'防御後、次の被弾にATKの28%で反撃'},
    hide:{name:'先導の風',trigger:'passive',kind:'firstStrikeBonus',power:.08,desc:'先攻時のダメージ+8%'},
    wood:{name:'職人の知恵',trigger:'passive',kind:'mpCostReduce',power:.07,desc:'呪文消費MP-7%'},
  };
  const items=[
    {id:'ch'+n+'_civic_badge',name:theme+'の開拓証輪',slot:'accessory',unique:true,rarity:n<=24?'epic':'legendary',stats:regionalGearBudget('accessory',n,charmRatios,.86),regionalDevelopmentLoot:{chapter:n,rank:2},lore:theme+'の隠し道を復旧した開拓者への記念装備。'},
    {id:'ch'+n+'_civic_regalia',name:theme+'の'+slotNames[slot],slot,unique:true,rarity:n<=12?'legendary':'mythic',stats:regionalGearBudget(slot,n,ratios[slot],1.03),effects:[{...effects[primary]}],regionalDevelopmentLoot:{chapter:n,rank:5},lore:site.label+'の保全と自治都市の発展を支えた者に贈られる。'},
  ];
  const rewards=ranks.map((r,i)=>({
    rank:r.rank,id:'rank'+r.rank,name:REGIONAL_DEVELOPMENT_RANKS[r.rank]+'到達報酬',
    grant:{gold:gold(n,25+15*i),materials:{[primary]:2+i+tier},essence:i?i+tier:0,manastone:i>=2?1+Math.floor(i/2):0},
    itemId:i===1?items[0].id:i===4?items[1].id:null,
  }));
  const residents=[
    {id:'guide',name:guide,role:'案内人',rank:1,dialogue:theme+'の道を知る者がいれば、次の旅人は迷わない。旅人宿と記録庫を守ろう。'},
    {id:'merchant',name:merchant,role:'商人',rank:3,dialogue:theme+'の街道が安全になった。遠征隊が運ぶ精製品を、新しい交易網につなげよう。'},
    {id:'artisan',name:artisan,role:'職人',rank:4,dialogue:site.label+'の保全と工房の技術は、土地の暮らしを支える。特産品を遠い街にも届けよう。'},
  ].map(r=>({...r,chapter:n,fullName:theme+'の'+r.role+' '+r.name}));
  const services=[
    {id:'provisions',rank:1,resident:'guide',name:theme+'・旅人宿の補給',credit:'stages',cost:{gold:gold(n,25),materials:{[primary]:2}},reward:{materials:{[supply]:4+tier}}},
    {id:'archive',rank:2,resident:'guide',name:theme+'・探索記録提出',credit:'observations',cost:{gold:gold(n,40),materials:{[primary]:3}},reward:{essence:2+tier,manastone:1}},
    {id:'market',rank:3,resident:'merchant',name:theme+'・街道市場の交換',credit:'gatherTrade',cost:{gold:gold(n,45),goods:{[refined]:2}},reward:{materials:{[supply]:6+tier}}},
    {id:'guild',rank:4,resident:'artisan',name:theme+'・職人組合の加工品交換',credit:'works',cost:{gold:gold(n,60),goods:{[component]:2}},reward:{goods:{frame:1},essence:3+tier}},
    {id:'council',rank:5,resident:'artisan',name:theme+'・保全議会の広域便',credit:'network',cost:{gold:gold(n,90),goods:{[specialty]:2}},reward:{materials:{veilstone:2+Math.floor(tier/2)},essence:4+tier}},
  ];
  return {chapter:n,theme,site:site.label,primary,supply,projects:ranks,rewards,residents,services,items};
}
export const REGIONAL_DEVELOPMENT_REGIONS=Object.freeze(Array.from({length:48},(_,i)=>build(i+1)));
export const REGIONAL_DEVELOPMENT_EQUIPMENT=Object.freeze(REGIONAL_DEVELOPMENT_REGIONS.flatMap(r=>r.items));
export function regionalDevelopmentRegion(n){return Number.isInteger(n)?REGIONAL_DEVELOPMENT_REGIONS[n-1]||null:null;}

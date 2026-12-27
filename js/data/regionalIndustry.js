/* v6.9 — chapter-local production chains. Processed goods share the existing
   production inventory, not a currency or new drop authority. */
import {chapterMult} from './chapters.js';
import {regionalExpeditionRegion} from './regionalExpeditions.js';

const MATERIALS=['wood','ore','hide'];
const THEMES={
  wood:{facility:'乾燥・精製所',refined:'乾燥香木',component:'継ぎ木部材',specialty:'旅路の木工品',roles:['support','sustain'],legacy:'ration'},
  ore:{facility:'選鉱・精製所',refined:'選鉱晶片',component:'複合金属部材',specialty:'紋刻の工芸品',roles:['breaker','guardian'],legacy:'frame'},
  hide:{facility:'皮革・精製所',refined:'なめし魔獣皮',component:'織革部材',specialty:'守護の織物',roles:['speed','specialist'],legacy:'bait'},
};
const gold=(n,base)=>Math.round(chapterMult(n)*base);
const goods=(id,count)=>({[id]:count});
const partnerOf=n=>n%2===1?n+1:n-1;
function build(n){
  const r=regionalExpeditionRegion(n),theme=r.theme,primary=r.material,tier=Math.floor((n-1)/12);
  const supply=MATERIALS[(MATERIALS.indexOf(primary)+1)%3],t=THEMES[primary],partner=partnerOf(n);
  const id=k=>'industry_ch'+n+'_'+k;
  const names=[t.refined,t.component,t.specialty];
  const types=['refined','component','specialty'];
  const products=types.map((k,i)=>({id:id(k),name:theme+'・'+names[i],chapter:n,tier:i+1}));
  const [refined,component,specialty]=products.map(g=>g.id);
  const facilities=[
    {id:'refinery',name:theme+'・'+t.facility,hall:3,building:'market',buildingLevel:1,marks:0,roles:[...t.roles,'sustain'],fields:primary==='hide'?['soar']:[],product:refined},
    {id:'workshop',name:theme+'・部材加工房',hall:5,building:'watch',buildingLevel:2,marks:3,prerequisite:'refinery',roles:[...t.roles,'breaker'],fields:[],product:component},
    {id:'atelier',name:theme+'・特産品工房',hall:8,building:'market',buildingLevel:4,marks:7,prerequisite:'workshop',route:true,roles:['support','specialist',...t.roles],fields:primary==='hide'?['soar']:[],product:specialty},
  ].map((f,i)=>({...f,chapter:n,roles:[...new Set(f.roles)],maxLevel:3,upgrades:[
    {gold:gold(n,100+80*i),materials:{[primary]:6+tier+2*i,[supply]:3+i},goods:i?goods(products[i-1].id,2):{}},
    {gold:gold(n,160+100*i),materials:{[primary]:8+tier+2*i,[supply]:4+i},goods:goods(f.product,3)},
    {gold:gold(n,250+150*i),materials:{[primary]:10+tier+2*i,[supply]:5+i,...(i===2?{veilstone:1}:{})},goods:goods(f.product,5)},
  ]}));
  const make=(facility,bulk,cost,output,amount)=>({
    id:facility+(bulk?'_bulk':'_standard'),facility,level:bulk?2:1,
    name:products.find(p=>p.id===output).name+(bulk?'（増産）':'（標準）'),
    cost,output:{id:output,amount},
  });
  const recipes=[
    make('refinery',false,{gold:gold(n,25),materials:{[primary]:3+tier,[supply]:1}},refined,2),
    make('refinery',true,{gold:gold(n,40),materials:{[primary]:5+tier*2,[supply]:2}},refined,4),
    make('workshop',false,{gold:gold(n,40),materials:{[supply]:2+tier},goods:goods(refined,2)},component,2),
    make('workshop',true,{gold:gold(n,65),materials:{[supply]:3+tier*2},goods:goods(refined,3)},component,4),
    make('atelier',false,{gold:gold(n,60),manastone:1,goods:{[component]:2,[refined]:1}},specialty,2),
    make('atelier',true,{gold:gold(n,100),manastone:2,goods:{[component]:3,[refined]:2}},specialty,4),
  ];
  const legacy=n%4===0?'remedy':t.legacy;
  const contracts=[
    {id:'supply',name:theme+'・精製品供給契約',mission:'gather',facility:'refinery',cost:{goods:goods(refined,2)},reward:{gold:gold(n,20),materials:{[supply]:5+tier}}},
    {id:'works',name:theme+'・拠点部材納品',mission:'survey',facility:'workshop',hall:10,cost:{goods:goods(component,2)},reward:{goods:goods(legacy,2),essence:2+tier}},
    {id:'specialty',name:theme+'・特産品出荷',mission:'sanctum',facility:'atelier',cost:{goods:goods(specialty,2)},reward:{gold:gold(n,180),materials:{veilstone:1+Math.floor(tier/2)},essence:3+tier}},
    {id:'network',name:theme+' ⇄ '+regionalExpeditionRegion(partner).theme+'・広域産業便',mission:'sanctum',facility:'atelier',partner,
      cost:{goods:{[specialty]:2,['industry_ch'+partner+'_refined']:2}},reward:{gold:gold(n,220),materials:{veilstone:2+Math.floor(tier/2)},essence:4+tier,manastone:1+tier}},
  ];
  return {chapter:n,theme,primary,supply,partner,products,facilities,recipes,contracts};
}
export const REGIONAL_INDUSTRY_REGIONS=Object.freeze(Array.from({length:48},(_,i)=>build(i+1)));
export const REGIONAL_INDUSTRY_GOODS=Object.freeze(Object.fromEntries(REGIONAL_INDUSTRY_REGIONS.flatMap(r=>r.products.map(g=>[g.id,g]))));
export function regionalIndustryRegion(n){return Number.isInteger(n)?REGIONAL_INDUSTRY_REGIONS[n-1]||null:null;}

/* v7.2 — compile hand-written stories into stable seven-episode paths.
   A completed path has six core episodes + one optional return/epilogue.
   Two independent two-way choices produce four authored conclusions. */
import {REGIONAL_SAGA_STORIES} from './regionalSagaStories.js';
import {regionalRumorsForChapter} from './regionalRumors.js';
import {chapterMult} from './chapters.js';
import {regionalLootTheme} from './regionalLoot.js';
import {regionalIndustryRegion} from './regionalIndustry.js';
import {regionalForgeRegion} from './regionalForge.js';
import {regionalChallengesForChapter} from './regionalChallenges.js';
import {trailSanctum} from './trailSanctums.js';
const region=n=>'第'+n+'章・'+regionalLootTheme(n);
function goal(n,key){
 const labels={
  observations:[2,'探索記録を2件発見'],loot:[2,'地域固有装備を2種類収集'],forge:[1,regionalForgeRegion(n).name+'を1部位製作'],
  quest:[1,'地域クエストを1件完了・報酬受取'],rank:[1,'地域開拓Lv.1に到達'],gather:[1,'地域の採集遠征を1回完了'],
  secured:[1,'地域交易路の安全化を完了'],delivery:[1,'地域産業の出荷契約を1件達成'],
  refinery:[1,regionalIndustryRegion(n).facilities[0].name+'を建設'],wild:[1,'地域の野生仲間を1種登録'],
  hybrids:[1,'地域配合の仲間を1種登録'],brook:[1,'浅瀬の隠し道を制覇'],ridge:[1,'険路の隠し道を制覇'],
  sanctum:[1,trailSanctum(n).label+'を制覇'],warden:[1,regionalChallengesForChapter(n)[0].name+'を撃破'],
  vault:[1,regionalChallengesForChapter(n)[1].name+'を制覇'],
 };
 if(!labels[key])throw Error('Unknown saga goal '+key);
 return {chapter:n,key,target:labels[key][0],label:region(n)+'：'+labels[key][1]};
}
function lead(n,id,resolved=false){
 const d=regionalRumorsForChapter(n).find(r=>r.id===id);
 if(!d)throw Error('Unknown saga lead '+n+'/'+id);
 return {chapter:n,rumorId:id,recordId:d.recordId,name:d.name.replace(/^噂：/,''),resolved,
  label:region(n)+'の噂「'+d.name.replace(/^噂：/,'')+'」'+(resolved?'を解決':'の最初の話を聞く')};
}
const labels=['発端','第二の証言','第一の調査','第三の証言','第二の調査','結末','後日談'];
function build(row){
 const [id,title,chapters,rumors,genre,opening,second,first,third,last,endings,memoir]=row;
 const [a,b,c,d]=chapters, leads=chapters.map((n,i)=>lead(n,rumors[i]));
 const chapterEpisode=(eid,index,n,text,requirement,titleOverride=null)=>({id:eid,index,chapter:n,title:titleOverride||labels[index],source:region(n)+'・'+labels[index],text,requirement});
 const branch=(options,index,ns)=>options.map(([name,key,text],i)=>{
   const choice=i?'b':'a',n=ns[i],g=goal(n,key);
   return {id:choice,name,goal:g,episode:chapterEpisode('episode'+index+'_'+choice,index,n,text,{type:'goal',...g},name)};
 });
 const forks=[
   {index:2,question:'最初の手掛かりをどう追う？',choices:branch(first,2,[b,c])},
   {index:4,question:'最後の証言をどう確かめる？',choices:branch(last,4,[c,d])}
 ];
 const tier=Math.floor((d-1)/12),industry=regionalIndustryRegion(d);
 const conclusions=endings.map(([name,text],i)=>{
   const key=['aa','ab','ba','bb'][i],g=lead(d,rumors[3]);
   // Fixed, once-only, bounded grants for distinct routes. Existing gear/loot unaffected.
   const reward={gold:Math.round(chapterMult(d)*(60+12*i)),essence:3+tier+(i>>1),manastone:1+(i%2),materials:{[i%2?industry.supply:industry.primary]:4+tier}};
   return {id:key,name,reward,episode:chapterEpisode('ending_'+key,5,d,text,{type:'lead',...g},name)};
 });
 return {id,recordId:'rumor:saga_'+id,title,genre,chapters,leads,forks,conclusions,
   opening:chapterEpisode('episode0',0,a,opening,{type:'lead',...leads[0]}),
   second:chapterEpisode('episode1',1,b,second,{type:'lead',...leads[1]}),
   third:chapterEpisode('episode3',3,c,third,{type:'lead',...leads[2]}),
   memoir:{id:'memoir_'+id,name:memoir[0]},
   epilogue:chapterEpisode('epilogue',6,a,memoir[1],{type:'lead',...lead(a,rumors[0],true)})};
}
export const REGIONAL_SAGAS=Object.freeze(REGIONAL_SAGA_STORIES.map(build));
const byId=new Map(REGIONAL_SAGAS.map(s=>[s.id,s]));
export const regionalSagaDef=id=>byId.get(id)||null;
export const regionalSagasForChapter=n=>REGIONAL_SAGAS.filter(s=>s.chapters.includes(n));
export const regionalSagaRegionLabel=region;
export function regionalSagaEpisode(s,index,choices={}){
 switch(index){
  case 0:return s.opening;
  case 1:return s.second;
  case 2:return s.forks[0].choices.find(b=>b.id===choices.first)?.episode||null;
  case 3:return s.third;
  case 4:return s.forks[1].choices.find(b=>b.id===choices.second)?.episode||null;
  case 5:return s.conclusions.find(e=>e.id===choices.first+choices.second)?.episode||null;
  case 6:return s.epilogue;
  default:return null;
 }
}

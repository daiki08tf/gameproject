/* v6.6 — optional chapter commissions. Stable local IDs; no new currency,
   equipment replacement or dependency on real-world time. */
import { chapterMult } from './chapters.js';
import { regionalLootTheme } from './regionalLoot.js';
import { regionalCompanionRegion } from './regionalCompanions.js';
import { trailSanctum, TRAIL_IDENTITIES } from './trailSanctums.js';

// Individual local relics, in shallow-path / ridge / sanctuary order.
const RELICS = [
  ['露濡れの旅札','麦穂紋の風見','朝を刻む石片'],
  ['樹皮の便箋','狼除けの銀鈴','年輪の小箱'],
  ['石工の測り紐','封蝋の割印','眠りを守る石鍵'],
  ['氷面の足跡譜','白毛の手袋','雪解けの砂時計'],
  ['黒熔岩の杯','燠火の鉄杭','消えない火種'],
  ['浮草の灯籠','泥染めの腰飾り','沼底の青玉'],
  ['羽綴じの書簡','雲織りの帆片','風を待つ舌鐘'],
  ['消えた灯芯','暗祷の香炉','逆さの燭台'],
  ['曇り鏡の破片','鏡像の手袋','映らない小窓'],
  ['挑戦者の名札','錆びた勝旗','棄てられた盾章'],
  ['灰流の通行証','城壁の楔','水路守の王印'],
  ['濡れた避雷布','雷羽の矢筒','鳴らない雷鐘'],
  ['蒼晶の粉瓶','音叉の結晶','二拍子の晶核'],
  ['毒花の押し葉','薬師の編籠','無毒の根珠'],
  ['冷却管の札','燐鉄の歯車','停止炉の温度盤'],
  ['潮位の刻板','海獣の留め具','塩のない砂壺'],
  ['巡礼の白紐','白鐘の銘板','夜を知らぬ灯石'],
  ['星砂の小瓶','落星の観測尺','動かない羅針'],
  ['月蝕の絵札','影角の飾り','満ち欠けの水鏡'],
  ['脈動の写し','深溝の探り鎖','始原の脈石'],
  ['炭焼きの木札','灰紋の火箸','焼印の雛型'],
  ['玻璃の反射図','氷殻の留針','裏光の窓片'],
  ['墓標の写し','黒雲の弔旗','雷痕の石蓋'],
  ['空庭の種包み','蔓編みの標識','枯れない種殻'],
  ['境紋の通行板','王座の支え金','基礎廊の古冠'],
  ['保留された伝票','封鎖溝の目盛','零外の未開封器'],
  ['途切れた受信紙','遠信の導線','返音の記録筒'],
  ['点検孔の巡回票','監査の照合針','未照合の台帳'],
  ['反転窓の磨板','逆照の照準具','視線の空白片'],
  ['余白の応答紙','残響の整流具','応答しない核片'],
  ['途中の文節札','再送の継手','反復しない文末'],
  ['裏鍵の歯形図','対向端の留金','沈黙の継目鍵'],
  ['欠刻の時標','空白棚の背板','刻めない時片'],
  ['参照窓の便覧','座標の吊り紐','未記名の窓枠'],
  ['重なった焦点図','走査の反射板','双照の盲点石'],
  ['余枝の分岐譜','二重輪郭の枠','閉じなかった記録'],
  ['棄却された面札','淘汰棚の止め金','残された三印'],
  ['半影の測光紙','片影の導光板','照明外の小灯'],
  ['外輪の脈譜','分岐核の環金','枝先の共鳴片'],
  ['薄層の透写紙','積層の綴じ具','層間の空隙珠'],
  ['未耕地の播種札','根走りの畦紐','混じらない土壺'],
  ['無座標の白点札','小溝の石列','位置を持たない石'],
  ['黙録の索引票','封箱の蝶番','語らない記録板'],
  ['風孔の風向紙','外縁の張り綱','囲い外の風袋'],
  ['旧畦の通行札','接続端の支柱','端紋の境界片'],
  ['残火の声紋紙','跳躍獣の足環','返声の火種'],
  ['伏流の聴音紙','集音谷の響筒','反復する水音珠'],
  ['水源の汲み札','石環の結び紐','静守の源泉珠'],
];
const ROUTES=[{id:'brook',label:'浅瀬',bit:1},{id:'ridge',label:'険路',bit:2},{id:'sanctum',label:'秘境',bit:4}];
const gold=(n,base)=>Math.round(chapterMult(n)*base);
const bundle=(n,base,stones,essence,material,amount)=>({
  gold:gold(n,base),manastone:stones,essence,materials:{[material]:amount},
});
const goal=(key,target,label)=>({key,target,label});
function build(n) {
  const theme=regionalLootTheme(n),site=trailSanctum(n),companions=regionalCompanionRegion(n);
  const tier=Math.floor((n-1)/12),mat=site.material,relics=RELICS[n-1];
  const quest=(id,title,brief,goals,reward)=>({id,title:theme+'・'+title,brief,goals,reward});
  const quests=[
    quest('survey','足跡を読む者',TRAIL_IDENTITIES[(n-1)%6][1]+' まず探索記録を集め、土地の異変を整理する。',[goal('observations',3,'探索記録')],bundle(n,80,1,2+tier,mat,2+tier)),
    quest('paths','二路の道標','浅瀬と険路の守護者を退け、再び旅人が歩ける道にする。',[goal('routes',2,'隠し道制覇')],bundle(n,130,2,3+tier,mat,3+tier)),
    quest('relics','伝来の品目録','土地固有の装備を発見し、鍛冶職人の目録に加える。売却済みの品も発見記録で報告できる。',[goal('loot',4,'地域装備発見')],bundle(n,210,2,5+tier,mat,4+tier)),
    quest('forge','工房への伝承','地域限定の装備セットを三部位製作して、技術を復元する。',[goal('forge',3,'地域セット製作')],bundle(n,260,3,7+tier,mat,4+tier)),
    quest('lineage','土地に根付く命','地域の野生三種と、その土地の二つの配合系統を図鑑に記録する。',[goal('wild',3,'地域野生種加入'),goal('hybrids',2,'地域配合種誕生')],bundle(n,300,4,7+tier,mat,5+tier)),
    quest('chronicle','巡礼の完結','秘境に到達し、浅瀬・険路・秘境で出会った三つの出来事への対応を記録する。',[goal('sanctum',1,'秘境制覇'),goal('events',3,'探索イベント解決')],bundle(n,350,4,8+tier,mat,6+tier)),
  ];
  const contracts=[
    {id:'brook',title:theme+'の浅瀬巡察',route:'brook',target:2,objective:companions.wild[0].name+'を倒し、浅瀬の巡回を2回完了する。',reward:bundle(n,58,1,1+tier,'wood',2+tier)},
    {id:'ridge',title:theme+'の険路鎮圧',route:'ridge',target:2,objective:companions.wild[1].name+'を倒し、険路の巡回を2回完了する。',reward:bundle(n,85,1,2+tier,'ore',2+tier)},
    {id:'sanctum',title:theme+'の秘境守護者討伐',route:'sanctum',target:1,objective:site.foe+'を倒し、章ボス再戦をクリアする。',reward:bundle(n,120,1,2+tier,mat,2+tier)},
    {id:'silver',title:theme+'の銀紋調査',silver:true,target:1,objective:'この章の任意の隠し道・秘境で銀紋個体を倒し、ステージをクリアする。加入は不要。',reward:bundle(n,180,3,3+tier,mat,4+tier)},
  ];
  const events=[
    { ...ROUTES[0],title:theme+'・'+relics[0],
      text:'浅瀬を静めたあと、倒れた道標のそばで「'+relics[0]+'」を見つけた。周囲には、この土地を行き来した者の痕跡が残る。',
      choices:[
        {id:'record',label:'痕跡を写して元の場所へ戻す',outcome:'記録を旅人たちに伝えた。',reward:bundle(n,25,1,2+tier,'wood',1)},
        {id:'salvage',label:'持ち主を探すため集会所へ届ける',outcome:'持ち主につながる手がかりを託した。',reward:bundle(n,65,0,0,'wood',3+tier)},
      ]},
    { ...ROUTES[1],title:theme+'・'+relics[1],
      text:'険路の守護者が去ると、崩れた足場の奥に「'+relics[1]+'」が現れた。周囲を調べれば古い道を復元できそうだ。',
      choices:[
        {id:'map',label:'安全な道筋を測り、地図へ追記する',outcome:'次の遠征隊のために経路を残した。',reward:bundle(n,35,2,2+tier,'ore',1)},
        {id:'repair',label:'周囲の崩落を補修して通路を確保する',outcome:'通行可能になった道を職人へ引き継いだ。',reward:bundle(n,60,0,1,'ore',4+tier)},
      ]},
    { ...ROUTES[2],title:theme+'・'+relics[2],
      text:site.label+'で、守護者が庇っていた「'+relics[2]+'」を発見した。'+site.lore+' その場所を壊さずに、最後の調査を終えよう。',
      choices:[
        {id:'preserve',label:'祭具を保全して記録だけ持ち帰る',outcome:'秘境を元の姿で留め、調査記録を公開した。',reward:bundle(n,40,3,3+tier,mat,1)},
        {id:'restore',label:'傷んだ周辺を修復し、保全資材を回収する',outcome:'守護者の眠る場所を整え、安全に引き継いだ。',reward:bundle(n,95,1,1,mat,5+tier)},
      ]},
  ];
  return {chapter:n,quests,contracts,events};
}
export const REGIONAL_COMMISSION_REGIONS=Object.freeze(Array.from({length:48},(_,i)=>build(i+1)));
export function regionalCommissionRegion(n){
  return Number.isInteger(n)?REGIONAL_COMMISSION_REGIONS[n-1]||null:null;
}

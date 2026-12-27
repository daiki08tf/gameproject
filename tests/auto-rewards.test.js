import test from 'node:test';
import assert from 'node:assert/strict';
import {state} from '../js/state.js';
import {beginCamp, collectCamp, session, addResult, summary, handleGear} from '../js/screens/autoRewards.js';

test('offline rewards require a cleared main stage, cap at 8h and pay only once',()=>{
  state.resetAll();
  assert.equal(beginCamp('1-1',0),false);
  state.recordStageResult('1-1',true);
  assert.equal(beginCamp('1-B',0),false);
  assert.equal(beginCamp('1-1',0),true);
  assert.equal(beginCamp('1-1',100),false);
  const gold=state.data.gold;
  state.data=JSON.parse(JSON.stringify(state.data));
  assert.match(collectCamp(48*3600000),/480分/);
  assert.equal(state.data.gold-gold,30*96);
  assert.equal(collectCamp(48*3600000),null);
  assert.equal(state.isStageCleared('1-2'),false);
  beginCamp('1-1',100000);
  assert.match(collectCamp(0),/報酬なし/);
  assert.equal(state.data.gold-gold,30*96);
});

test('report totals material rewards once, includes defeat proceeds, excludes non-equipment',()=>{
  const t=session();
  addResult(t,{cleared:true,items:['wp_sword_n#5','other'],expGained:7,settlementMaterials:{hide:2},killMaterials:{hide:2}});
  addResult(t,{cleared:false,goldGained:12,settlementMaterials:{hide:1}});
  assert.match(summary(t),/2戦 1勝.*EXP \+7.*12 G.*装備 1点\n魔獣皮 \+3/);
});

test('auto sell excludes old, locked, favorite, ranked, affixed, equipped and strategic drops',()=>{
  const ids=Array.from({length:10},(_,i)=>'wp_sword_n#'+(i+1));
  const sold=[];
  const player={
    data:{inventory:Object.fromEntries(ids.map(id=>[id,1])),equipped:{weapon:ids[7]},nextInstanceSeq:11},
    equipmentInstance:id=>id===ids[3]?{rank:'rare'}:id===ids[4]?{affixes:[{}]}:{},
    equipmentDecisionProfile:id=>({strategic:id===ids[9]?20:10,strategicPct:id===ids[5]?0.1:0}),
    isItemLocked:id=>id===ids[1],isItemFavorite:id=>id===ids[2],
    canSellOrDismantle:id=>id!==ids[7],
    sellItem(id){sold.push(id);return 10;},
    autoEquipBest(){this.data.equipped.weapon=ids[7];},
  };
  const t=session(),r={cleared:true,items:ids};
  handleGear(t,r,2,false,false,player);
  assert.equal(sold.length,0);
  handleGear(t,r,2,true,true,player);
  assert.deepEqual(sold,[ids[6],ids[8]]);
  assert.equal(t.proceeds,20);
});

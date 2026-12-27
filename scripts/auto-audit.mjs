// Run with node scripts/auto-audit.mjs. Isolated base-engine probe, not a browser playthrough.
import assert from 'node:assert/strict';
import { CHAPTERS } from '../js/data/stages.js';
import { state } from '../js/state.js';
import { BattleEngine } from '../js/battleEngine.js';
import { chooseCommand } from '../js/screens/autoPlay.js';
import { recoveryStep } from '../js/screens/autoRecovery.js';
import '../js/patches/settlementCore.js';
import '../js/patches/pacingWalls.js';
import '../js/patches/pacingMaterials.js';

function reset(seed) {
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  state.resetAll();
}
function battle(stage,boost=false) {
  const e=new BattleEngine(stage.id);
  if (boost) e.player.hp=e.player.maxHp=e.player.atk=e.player.mag=1e10;
  for(let i=0;i<400&&!e.over;i++) {
    if(!e.aliveEnemies.length) e.beginNextEncounter();
    e.advanceTurn(chooseCommand(e,null,boost?'custom':'balanced'));
  }
  assert.ok(e.finalResult,stage.id+' exceeded 400 turns');
  return e.finalResult;
}
const stages=CHAPTERS.flatMap(c=>c.stages);
for (const stage of stages) {
  reset(733);
  assert.ok(battle(stage,true).cleared && state.isStageCleared(stage.id),stage.id);
}
console.log('Boosted fixed stage checks',stages.length);
function simulate(rounds,equip) {
  const stops={};
  let runs=0;
  for (let seed=1;seed<=100;seed++) {
    reset(seed);
    let end='clear';
    story: for (const chapter of CHAPTERS.slice(0,3)) {
      for (const goal of chapter.stages.filter(s=>!s.branch)) {
        let step=null, stage=goal;
        while(true) {
          const result=battle(stage);
          runs++;
          // Comparison arm uses the base game's best equipment after every win.
          if (equip && result.cleared) state.autoEquipBest();
          if (result.cleared && stage===goal) break;
          step=recoveryStep(step,stage,chapter,result,rounds,id=>state.isStageCleared(id));
          if (!step || step.halt) {
            end=stage===goal?goal.id:'training';
            break story;
          }
          stage=step.action==='return'?goal:step.farm;
        }
      }
    }
    stops[end]=(stops[end]||0)+1;
  }
  console.log({equip,rounds,runs,stops});
}
for (const rounds of [0,1,3,5,10]) simulate(rounds,false);
for (const rounds of [0,3,10]) simulate(rounds,true);

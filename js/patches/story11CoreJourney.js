/* Phase 11 / Story Expansion — Journey story integration.
 * Reuses existing stage data and TextBattleScreen. No new screen, currency,
 * progression gate or save field is introduced.
 */
import { CHAPTERS } from '../data/stages.js';
import { coreStoryBeatForStage } from '../data/storyChapters1to15.js';
import { veilStoryBeatForStage } from '../data/storyChapters16to20.js';
import { outerWorldStoryBeatForStage } from '../data/storyChapters21to25.js';
import { reverseObservationStoryBeatForStage } from '../data/storyChapters26to29.js';
import { storyExpansionIFinaleBeatForStage } from '../data/storyChapters30.js';
import { storyExpansionIICh31BeatForStage } from '../data/storyChapters31.js';
import { storyExpansionIICh32BeatForStage } from '../data/storyChapters32.js';
import { storyExpansionIICh33BeatForStage } from '../data/storyChapters33.js';
import { storyExpansionIICh34BeatForStage } from '../data/storyChapters34.js';
import { storyExpansionIICh35BeatForStage } from '../data/storyChapters35.js';
import { storyExpansionIICh36BeatForStage } from '../data/storyChapters36.js';
import { storyExpansionIVBeatForStage } from '../data/storyChapters40to41.js';
import { worldMysteryClueForStage } from '../data/storyWorldMystery.js';
import { TextBattleScreen } from '../screens/textBattle.js';

function attachJourneyStory(){
  for(const chapter of CHAPTERS){
    // Session 6: 探索地点（sideLocation）は本編の旅の記録とは切り離す
    // —— 章番号アンカーで本編Beatが混入すると「街道を外れた場所」の
    // 語りが本編のものに化けてしまう。
    if(chapter.sideLocation||chapter.num<1||chapter.num>41)continue;
    const mainStages=chapter.stages.filter(stage=>!stage.branch&&!stage.bounty);
    chapter.stages.forEach(stage=>{
      const mainIndex=mainStages.indexOf(stage);
      if(mainIndex<0)return;
      const beat=chapter.num<=15
        ? coreStoryBeatForStage(chapter.num,stage,mainIndex,mainStages.length)
        : chapter.num<=20
          ? veilStoryBeatForStage(chapter.num,stage,mainIndex,mainStages.length)
          : chapter.num<=25
            ? outerWorldStoryBeatForStage(chapter.num,stage,mainIndex,mainStages.length)
            : chapter.num<=29
              ? reverseObservationStoryBeatForStage(chapter.num,stage,mainIndex,mainStages.length)
              : chapter.num===30
                ? storyExpansionIFinaleBeatForStage(chapter.num,stage,mainIndex,mainStages.length)
                : chapter.num===31
                  ? storyExpansionIICh31BeatForStage(chapter.num,stage,mainIndex,mainStages.length)
                  : chapter.num===32
                    ? storyExpansionIICh32BeatForStage(chapter.num,stage,mainIndex,mainStages.length)
                    : chapter.num===33
                      ? storyExpansionIICh33BeatForStage(chapter.num,stage,mainIndex,mainStages.length)
                      : chapter.num===34
                        ? storyExpansionIICh34BeatForStage(chapter.num,stage,mainIndex,mainStages.length)
                        : chapter.num===35
                          ? storyExpansionIICh35BeatForStage(chapter.num,stage,mainIndex,mainStages.length)
                          : chapter.num===36
                            ? storyExpansionIICh36BeatForStage(chapter.num,stage,mainIndex,mainStages.length)
                            : storyExpansionIVBeatForStage(chapter.num,stage,mainIndex,mainStages.length);
      if(beat)stage.story11=beat;
    });
  }
}

const attachCoreStory=attachJourneyStory;

function storyStartLines(stage){
  if(!stage)return[];
  const story=stage.story11;
  const lines=[];
  if(story?.opening){if(story.act)lines.push(`【${story.act}】`);lines.push(`【旅の目的】${story.objective}`,story.opening);}
  if(story?.discovery)lines.push(`【発見】${story.discovery}`);
  if(story?.bossIntro)lines.push(`【対峙】${story.bossIntro}`);
  const mystery=worldMysteryClueForStage(stage);
  if(mystery)lines.push(`【境界観測】${mystery}`);
  return lines;
}

function storyClearLines(stage,result){
  if(!result?.cleared||!stage?.story11?.clear)return[];
  return [`【旅の記録】${stage.story11.clear}`];
}

if(!globalThis.__BLADE_VALE_STORY11_CORE_JOURNEY__){
  globalThis.__BLADE_VALE_STORY11_CORE_JOURNEY__=true;
  attachJourneyStory();

  const originalStart=TextBattleScreen.prototype.start;
  TextBattleScreen.prototype.start=function(stageId,onEnd,blessingId,...launchArgs){
    const wrappedEnd=(result)=>{
      const clearLines=storyClearLines(this.engine?.stage,result);
      if(clearLines.length){this._pushLines(clearLines);this._render();}
      if(onEnd)onEnd(result);
    };
    originalStart.call(this,stageId,wrappedEnd,blessingId,...launchArgs);
    const opening=storyStartLines(this.engine?.stage);
    if(opening.length){
      const battleStartIndex=this.logLines.indexOf('戦闘開始！');
      if(battleStartIndex>=0)this.logLines.splice(battleStartIndex,0,...opening);
      else this.logLines.unshift(...opening);
      this._render();
    }
  };
}

export { attachJourneyStory, attachCoreStory, storyStartLines, storyClearLines };

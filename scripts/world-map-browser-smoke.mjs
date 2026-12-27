import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const out=process.env.BV_SMOKE_OUT||'/tmp/bladevale-worldmap-browser';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const url=process.env.BV_SMOKE_URL||'http://127.0.0.1:8764/';
const sizes=[{width:390,height:844},{width:375,height:667},{width:1280,height:800}];
const panel=page=>page.locator('#chapterSelectScreen.active #worldMapPanel');
async function openMap(page){
  await page.locator('#homeScreen.active #goStageBtn').click();
  await panel(page).locator('.worldmap-art-ready').waitFor();
}
async function mapCheck(page){
  const map=panel(page);
  const result=await map.evaluate(root=>{
    const c=root.querySelector('canvas'),ctx=c.getContext('2d'),d=ctx.getImageData(0,0,c.width,c.height).data;
    const colors=new Set();for(let i=0;i<d.length;i+=4)colors.add(d.slice(i,i+4).join(','));
    const stage=root.querySelector('.worldmap-stage').getBoundingClientRect();
    const hits=[...root.querySelectorAll('.wm-hit')].map(n=>{
      const b=n.getBoundingClientRect();
      return {width:b.width,height:b.height,inside:b.left>=stage.left-1&&b.top>=stage.top-1&&b.right<=stage.right+1&&b.bottom<=stage.bottom+1};
    });
    return {colors:colors.size,hits,rootWidth:root.getBoundingClientRect().width,viewport:innerWidth};
  });
  assert.ok(result.colors>10,JSON.stringify(result));
  assert.ok(result.rootWidth<=result.viewport,JSON.stringify(result));
  assert.ok(result.hits.length>0);
  for(const b of result.hits)assert.ok(b.width>=44&&b.height>=44&&b.inside,JSON.stringify(b));
  await map.locator('button[data-map-zoom="fit"]').click();
  assert.equal(await map.locator('.worldmap-scroll').getAttribute('data-map-zoom-mode'),'fit');
  await map.locator('button[data-map-zoom="detail"]').click();
  assert.equal(await map.locator('.worldmap-scroll').getAttribute('data-map-zoom-mode'),'detail');
}
async function clickNode(page,id){
  const n=panel(page).locator('[data-map-node="'+id+'"] .wm-hit');
  await n.click();
}
try{
  for(const viewport of sizes)for(const mode of ['fresh','progressed']){
    const context=await browser.newContext({viewport,isMobile:viewport.width<500,hasTouch:viewport.width<500});
    const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));page.setDefaultTimeout(16000);
    try{
      await page.goto(url,{waitUntil:'load'});
      await page.locator('#titleStartBtn').click();
      await page.locator('#homeScreen.active').waitFor();
      if(mode==='progressed'){
        await page.evaluate(async()=>{
          const {state}=await import('/js/state.js');
          const {CHAPTERS}=await import('/js/data/stages.js');
          for(const ch of CHAPTERS.filter(c=>/^ch\d+$/.test(c.id)&&Number(c.id.slice(2))<=10)){
            for(const st of ch.stages)state.data.stageProgress[st.id]={cleared:true};
          }
          state.save();
        });
      }
      await openMap(page);await mapCheck(page);
      const map=panel(page);
      await page.screenshot({path:out+'/'+viewport.width+'x'+viewport.height+'-'+mode+'.png'});
      if(mode==='fresh'){
        assert.equal(await map.locator('[data-map-node="ch3"]').count(),0);
        assert.equal(await map.locator('[data-map-node="ch2"]').getAttribute('data-map-state'),'frontier');
        assert.match(await map.locator('[data-map-node="ch2"]').getAttribute('class'),/terrain-unknown/);
        await clickNode(page,'ch2');
        await map.waitFor();
        assert.match(await page.locator('#toast').innerText(),/辿り着いていない/);
      }else{
        assert.ok(await map.locator('.wm-region-btn[data-dir="-1"]').isEnabled());
        const before=await map.locator('.wm-region-name').innerText();
        await map.locator('.wm-region-btn[data-dir="-1"]').click();
        assert.notEqual(await map.locator('.wm-region-name').innerText(),before);
        await mapCheck(page);
        while(await map.locator('.wm-region-btn[data-dir="-1"]').isEnabled())await map.locator('.wm-region-btn[data-dir="-1"]').click();
        assert.equal(await map.locator('[data-map-node="ch1"]').getAttribute('data-map-state'),'cleared');
        await mapCheck(page);
      }
      // A real tap delegates to the existing stage-selection card.
      await clickNode(page,'ch1');
      await page.locator('#stageSelectScreen.active #stageList').waitFor();
      await page.locator('#stageBackBtn').click();
      await panel(page).waitFor();
      // Keyboard activation still delegates to the same chapter flow.
      const ch=panel(page).locator('[data-map-node="ch1"]');
      await ch.focus();await ch.press('Enter');
      await page.locator('#stageSelectScreen.active').waitFor();
      await page.locator('#stageBackBtn').click();
      await panel(page).waitFor();
      const summary=page.locator('#chapterSelectScreen.active .worldmap-list-details > summary');
      await summary.click();
      assert.equal(await page.locator('#chapterSelectScreen.active .worldmap-list-details').evaluate(e=>e.open),true);
      await page.locator('#chapterList [data-chapter-index="0"]').scrollIntoViewIfNeeded();
      await page.locator('#chapterList [data-chapter-index="0"]').click();
      await page.locator('#stageSelectScreen.active').waitFor();
      assert.deepEqual(errors,[]);
      console.log('PASS',viewport.width,viewport.height,mode);
    }catch(error){
      await page.screenshot({path:out+'/'+viewport.width+'-'+mode+'-failure.png'}).catch(()=>{});
      console.error('Page errors:',errors);throw error;
    }finally{await context.close();}
  }
}finally{await browser.close();}

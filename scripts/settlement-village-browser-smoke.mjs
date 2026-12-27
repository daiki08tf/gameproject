/* Optional real browser acceptance: run with Playwright installed only in CI.
   Synthetic saves are isolated per context, never using a player's storage. */
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

const url=process.env.BV_SMOKE_URL||'http://127.0.0.1:8764/';
const out=process.env.BV_SMOKE_OUT||'/tmp/bladevale-village-browser';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const viewports=[{width:390,height:844},{width:375,height:667},{width:1280,height:800}];
async function openVillage(page){
  await page.locator('#homeScreen.active .home-shortcuts button').filter({hasText:'拠点'}).click();
  await page.locator('#settlementScreen.active [data-settlement-village]').waitFor();
  await closePopups(page);
  await page.locator('button[data-settlement-tab="base"]').click();
  await page.locator('[data-village-plot="hall"]').waitFor();
}
async function closePopups(page){
  for(let i=0;i<20;i++){
    const evolution=page.locator('#settlementEvolutionClose');
    const resident=page.locator('#settlementResidentClose');
    if(await evolution.isVisible())await evolution.click();
    else if(await resident.isVisible())await resident.click();
    else return;
  }
  assert.fail('evolution or resident dialogs did not settle');
}
async function start(page){
  await page.goto(url,{waitUntil:'load'});
  await page.locator('#titleStartBtn').click();
  await page.locator('#homeScreen.active .home-shortcuts').waitFor();
}
async function inspectMap(page){
  const result=await page.locator('.settlement-village-scene').evaluate(scene=>{
    const box=scene.getBoundingClientRect();
    const buttons=[...scene.querySelectorAll('button')].map(b=>{
      const r=b.getBoundingClientRect();
      return {id:b.dataset.villagePlot,width:r.width,height:r.height,
        inside:r.left>=box.left-1&&r.top>=box.top-1&&r.right<=box.right+1&&r.bottom<=box.bottom+1};
    });
    const c=scene.querySelector('canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    const colors=new Set();for(let i=0;i<d.length;i+=16)colors.add(d.slice(i,i+4).join(','));
    return {buttons,count:buttons.length,colors:colors.size,width:box.width,overflow:scene.scrollWidth>scene.clientWidth+1};
  });
  assert.equal(result.count,10);
  assert.ok(result.colors>15,JSON.stringify(result));
  assert.ok(!result.overflow,JSON.stringify(result));
  for(const b of result.buttons){assert.ok(b.width>=44&&b.height>=44&&b.inside,JSON.stringify(b));}
}
try{
  for(const viewport of viewports){
    for(const mode of ['fresh','progressed']){
      const context=await browser.newContext({viewport,isMobile:viewport.width<500,hasTouch:viewport.width<500});
      const page=await context.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(String(e)));
      page.setDefaultTimeout(25000);
      try{
        await start(page);
        if(mode==='progressed'){
          await page.evaluate(async()=>{
            const {state}=await import('/js/state.js');
            Object.assign(state.data.settlementBuildings,{hall:15,inn:8,market:10,watch:8,ranch:10});
            Object.assign(state.data.settlementMaterials,{wood:1000000,ore:1000000,hide:1000000,veilstone:1000000});
            state.save();
          });
        }
        await openVillage(page);await closePopups(page);
        await inspectMap(page);
        await page.screenshot({path:out+'/'+viewport.width+'x'+viewport.height+'-'+mode+'.png'});
        assert.equal(await page.locator('[data-settlement-era]').getAttribute('data-settlement-era'),mode==='fresh'?'frontier':'city');
        const before=await page.evaluate(async()=>{const {state}=await import('/js/state.js');return state.settlementLevel('hall');});
        await page.locator('[data-village-plot="hall"]').click();
        assert.equal(await page.locator('.settlement-upgrade[data-building="hall"]').count(),1);
        assert.equal(await page.evaluate(async()=>{const {state}=await import('/js/state.js');return state.settlementLevel('hall');}),before);
        await page.locator('button[data-settlement-tab="base"]').click();
        await page.locator('[data-village-plot="tavern"]').click();
        await page.locator('#settlementContent[data-settlement-tab="life"] [data-settlement-tavern]').waitFor();
        await page.locator('button[data-settlement-tab="base"]').click();
        await page.locator('[data-village-plot="expedition"]').click();
        await page.locator('#settlementContent[data-settlement-tab="expedition"] [data-settlement-expeditions] details[open]').waitFor();
        await page.locator('button[data-settlement-tab="base"]').click();
        await page.locator('[data-village-plot="production"]').click();
        await page.locator('#settlementProductionScreen.active').waitFor();
        await page.locator('#settlementProductionBackBtn').click();
        await page.locator('[data-village-plot="research"]').click();
        await page.locator('#settlementResearchScreen.active').waitFor();
        await page.locator('#settlementResearchBackBtn').click();
        await page.locator('[data-village-plot="smith"]').click();
        await page.locator('#blacksmithScreen.active').waitFor();
        await page.locator('#blacksmithBackBtn').click();
        await openVillage(page);await closePopups(page);
        if(mode==='progressed'&&viewport.width===390){
          await page.locator('[data-village-plot="hall"]').click();
          await page.locator('.settlement-upgrade[data-building="hall"]').click();
          await closePopups(page);
          assert.match(await page.locator('[data-village-plot="hall"]').innerText(),/Lv\.16/);
          await page.reload();await page.locator('#titleStartBtn').click();
          await page.locator('#homeScreen.active').waitFor();await openVillage(page);await closePopups(page);
          assert.match(await page.locator('[data-village-plot="hall"]').innerText(),/Lv\.16/);
          await inspectMap(page);
        }
        assert.deepEqual(errors,[]);
        console.log('PASS',viewport.width,viewport.height,mode);
      }catch(error){
        await page.screenshot({path:out+'/'+viewport.width+'-'+mode+'-failure.png'}).catch(()=>{});
        console.error('Page errors:',errors);throw error;
      }finally{await context.close();}
    }
  }
}finally{await browser.close();}

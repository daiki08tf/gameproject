import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {WORLD_MAP_NODES,WORLD_MAP_MAIN_ROUTE} from '../js/data/worldMapLayout.js';
import {computeWorldMapVisibility} from '../js/data/worldMapVisibility.js';
import {makeWorldMapArtScene,drawWorldMapArt,rasterSize,worldMapLabelLayout,WORLD_MAP_ART_TERRAINS} from '../js/ui/worldMapArt.js';

const bounds={x0:180,y0:1100,w:420,h:310};
const node=id=>WORLD_MAP_NODES.find(n=>n.id===id);
const fixture=()=>computeWorldMapVisibility({isUnlocked:i=>i===0});
function recorder(){const ops=[];return {ops,fillStyle:'',fillRect(...coords){ops.push([this.fillStyle,...coords]);}};}
test('Atlas strips hidden nodes and never receives the true terrain of question-mark destinations',()=>{
  const m=fixture(), roads=[{a:node('ch1'),b:node('ch2'),faint:true},{a:node('ch2'),b:node('ch3'),faint:false}];
  const scene=makeWorldMapArtScene(WORLD_MAP_NODES,m.nodes,roads,bounds);
  assert.deepEqual(scene.nodes.map(n=>n.id),WORLD_MAP_NODES.filter(n=>m.nodes.has(n.id)).map(n=>n.id));
  assert.equal(scene.nodes.find(n=>n.id==='ch2').terrain,null);
  assert.equal(scene.roads.length,1);
  const unknown=scene.nodes.find(n=>n.id==='ch2');
  assert.equal(unknown.state,'frontier');
  assert.ok(!JSON.stringify(unknown).includes(node('ch2').terrain));
});
test('Rumored and frontier artwork is identical even if the concealed original terrain changes',()=>{
  const m=fixture(),v=WORLD_MAP_NODES.filter(n=>m.nodes.has(n.id));
  const a=recorder(),b=recorder();
  drawWorldMapArt(a,makeWorldMapArtScene(v,m.nodes,[],bounds));
  drawWorldMapArt(b,makeWorldMapArtScene(v.map(n=>n.id==='ch2'?{...n,terrain:'volcano'}:n),m.nodes,[],bounds));
  assert.deepEqual(a.ops,b.ops);
  assert.ok(new Set(a.ops.map(op=>op[0])).size>10);
});
test('Pixel atlas is deterministic and actual discovery changes the rendered art',()=>{
  const v=[node('ch1'),node('ch2')],states=new Map([['ch1',{state:'open'}],['ch2',{state:'frontier'}]]);
  const a=recorder(),b=recorder(),c=recorder();
  drawWorldMapArt(a,makeWorldMapArtScene(v,states,[],bounds));
  drawWorldMapArt(b,makeWorldMapArtScene(v,states,[],bounds));
  assert.deepEqual(a.ops,b.ops);
  states.set('ch2',{state:'open'});
  drawWorldMapArt(c,makeWorldMapArtScene(v,states,[],bounds));
  assert.notDeepEqual(a.ops,c.ops);
  assert.ok(rasterSize(bounds).width<=bounds.w/2);
});
test('Every existing terrain has a renderer, and labels stay in bounds without moving pins',()=>{
  for(const n of WORLD_MAP_NODES)assert.ok(WORLD_MAP_ART_TERRAINS.includes(n.terrain),n.terrain);
  const items=WORLD_MAP_NODES.filter(n=>n.x>=bounds.x0&&n.x<=bounds.x0+bounds.w&&n.y>=bounds.y0&&n.y<=bounds.y0+bounds.h);
  const before=JSON.stringify(items), result=worldMapLabelLayout(items,bounds);
  assert.equal(result.size,items.length);assert.equal(JSON.stringify(items),before);
  for(const {x,y} of result.values())assert.ok(x>=bounds.x0&&x<=bounds.x0+bounds.w&&y>=bounds.y0&&y<=bounds.y0+bounds.h);
});
test('World map keeps canonical visibility, chapter delegation, region navigation and old list; no new observer',()=>{
  const ui=readFileSync(new URL('../js/patches/worldMapUi.js',import.meta.url),'utf8');
  assert.ok(ui.includes('computeWorldMapVisibility({'));
  assert.ok(ui.includes('clickChapterCard(idx)'));
  assert.ok(ui.includes('details.appendChild(list)'));
  assert.ok(ui.includes('WORLD_MAP_MAIN_ROUTE'));
  assert.ok(ui.includes('!visibleIds.has(a.id) || !visibleIds.has(b.id)'));
  assert.equal((ui.match(/new MutationObserver/g)||[]).length,1);
  assert.equal(WORLD_MAP_MAIN_ROUTE.length,48);
});

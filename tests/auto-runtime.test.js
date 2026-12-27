import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

test('main startup preserves Hunt, opening balance, stage identity and ranch save reload',()=>{
  const script=fileURLToPath(new URL('../scripts/auto-runtime-audit.mjs',import.meta.url));
  assert.match(execFileSync(process.execPath,[script,'--smoke'],{encoding:'utf8',timeout:30000}),/Runtime checks passed/);
});

test('career paths, battle effects, legacy saves and settlement trades work at startup',()=>{
  const script=fileURLToPath(new URL('../scripts/auto-runtime-audit.mjs',import.meta.url));
  assert.match(execFileSync(process.execPath,[script,'--careers'],{encoding:'utf8',timeout:30000}),/Careers: 19 playable/);
});

test('gear review, farming hints and blacksmith preserve item identity and costs',()=>{
  const script=fileURLToPath(new URL('../scripts/auto-runtime-audit.mjs',import.meta.url));
  assert.match(execFileSync(process.execPath,[script,'--gear'],{encoding:'utf8',timeout:30000}),/batch forge and reload passed/);
});

test('ranch crosses, eggs, lineages, battle skills and reserve training work with saved companions',()=>{
  const script=fileURLToPath(new URL('../scripts/auto-runtime-audit.mjs',import.meta.url));
  assert.match(execFileSync(process.execPath,[script,'--ranch'],{encoding:'utf8',timeout:30000}),/lineages, eggs, combat, capacity, training and reload passed/);
});

test('settlement goals include prerequisites and spend only surplus on project trades',()=>{
  const script=fileURLToPath(new URL('../scripts/auto-runtime-audit.mjs',import.meta.url));
  assert.match(execFileSync(process.execPath,[script,'--projects'],{encoding:'utf8',timeout:30000}),/9 facilities, exact costs/);
});

test('chapter trails retain both routes, rare encounters and one-time bonuses after reload',()=>{
  const script=fileURLToPath(new URL('../scripts/auto-runtime-audit.mjs',import.meta.url));
  assert.match(execFileSync(process.execPath,[script,'--trails'],{encoding:'utf8',timeout:90000}),/Trail checks passed: 48 chapters/);
});

test('regional loot rewards all 48 chapters through the existing gear pipeline',()=>{
  const script=fileURLToPath(new URL('../scripts/auto-runtime-audit.mjs',import.meta.url));
  assert.match(execFileSync(process.execPath,[script,'--regional-loot'],{encoding:'utf8',timeout:90000}),/Regional loot checks passed: 48 chapters, 288 real drops/);
});

test('regional forge uses all 48 sets, 144 recipes and 192 one-time rewards in the actual runtime',()=>{
  const script=fileURLToPath(new URL('../scripts/auto-runtime-audit.mjs',import.meta.url));
  assert.match(execFileSync(process.execPath,[script,'--regional-forge'],{encoding:'utf8',timeout:90000}),/Regional forge checks passed: 48 sets, 144 recipes, 192 one-time rewards/);
});

test('regional companions preserve ordinary recruitment and support all 48 trail lineages',()=>{
  const script=fileURLToPath(new URL('../scripts/auto-runtime-audit.mjs',import.meta.url));
  assert.match(execFileSync(process.execPath,[script,'--regional-companions'],{encoding:'utf8',timeout:90000}),/Regional companion checks passed: 48 chapters, 144 captures, 96 crosses/);
});

test('all 48 regional commission boards support historical quests, repeatable combat contracts and choice events',()=>{
  const script=fileURLToPath(new URL('../scripts/auto-runtime-audit.mjs',import.meta.url));
  assert.match(execFileSync(process.execPath,[script,'--regional-commissions'],{encoding:'utf8',timeout:120000}),/Regional commission checks passed: 48 chapters, 288 quests, 192 contracts, 144 events/);
});

test('regional challenges add 144 optional real boss encounters, exclusive equipment, gated clears and phases',()=>{
  const script=fileURLToPath(new URL('../scripts/auto-runtime-audit.mjs',import.meta.url));
  assert.match(execFileSync(process.execPath,[script,'--regional-challenges'],{encoding:'utf8',timeout:120000}),/Regional challenge checks passed: 48 chapters, 144 boss clears, 144 equipment rewards, 288 phase transitions/);
});

test('regional expeditions add all 48 local dispatch boards and trade routes with exclusive participants, exact credits and reload',()=>{
  const script=fileURLToPath(new URL('../scripts/auto-runtime-audit.mjs',import.meta.url));
  assert.match(execFileSync(process.execPath,[script,'--regional-expeditions'],{encoding:'utf8',timeout:120000}),/Regional expedition checks passed: 48 chapters, 144 dispatches, 48 routes, 144 trades/);
});

test('regional industry adds every chapter production chain, shared goods and expedition-backed market contracts',()=>{
  const script=fileURLToPath(new URL('../scripts/auto-runtime-audit.mjs',import.meta.url));
  assert.match(execFileSync(process.execPath,[script,'--regional-industry'],{encoding:'utf8',timeout:120000}),/Regional industry checks passed: 48 chapters, 144 facilities, 432 upgrades, 288 recipes, 192 contracts, 48 network deliveries/);
});

test('regional civic development recognizes historical achievements and supports all chapter projects, residents, gear and services',()=>{
  const script=fileURLToPath(new URL('../scripts/auto-runtime-audit.mjs',import.meta.url));
  assert.match(execFileSync(process.execPath,[script,'--regional-development'],{encoding:'utf8',timeout:120000}),/Regional development checks passed: 48 chapters, 240 projects, 240 rank rewards, 96 fixed civic gear, 144 residents, 240 services, 48 real boss clears/);
});

test('regional rumor network has all 384 stories, both outcomes, gated hearing and one-time rewards',()=>{
  const script=fileURLToPath(new URL('../scripts/auto-runtime-audit.mjs',import.meta.url));
  assert.match(execFileSync(process.execPath,[script,'--regional-rumors'],{encoding:'utf8',timeout:120000}),/Regional rumor checks passed: 384 threads, 3456 dialogue slots, 768 branch resolutions/);
});

test('regional sagas connect four regions, preserve all local rumors and validate all four endings per story',()=>{
  const script=fileURLToPath(new URL('../scripts/auto-runtime-audit.mjs',import.meta.url));
  assert.match(execFileSync(process.execPath,[script,'--regional-sagas'],{encoding:'utf8',timeout:120000}),/Regional saga checks passed: 36 stories, 432 unique episode texts, 144 endings, 1008 episode reads, 144 memoirs/);
});

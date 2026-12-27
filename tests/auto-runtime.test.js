import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

test('main startup preserves Hunt, opening balance, stage identity and ranch save reload',()=>{
  const script=fileURLToPath(new URL('../scripts/auto-runtime-audit.mjs',import.meta.url));
  assert.match(execFileSync(process.execPath,[script,'--smoke'],{encoding:'utf8',timeout:30000}),/Runtime checks passed/);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {run,parseContracts} from '../check.ts';
test('checks status plus response keys', async()=>{
  const c=parseContracts([{name:'health',path:'/health',expectedStatus:200,requiredKeys:['status']}]);
  const r=await run('https://example.test',c,async()=>Response.json({status:'ok'}));
  assert.equal(r[0].passed,true);
});
test('reports status mismatch and missing key',async()=>{
  const r=await run('https://example.test',[{name:'health',path:'/health',expectedStatus:200,requiredKeys:['status']}],async()=>Response.json({},{status:503}));
  assert.equal(r[0].errors.length,2);
});
test('rejects cross-origin target without fetching',async()=>{
  const r=await run('https://example.test',[{name:'bad',path:'//other.test',expectedStatus:200}],async()=>{throw new Error('should not fetch')});
  assert.deepEqual(r[0].errors,['Cross-origin paths are not allowed']);
});
test('invalid contract fails early',()=>assert.throws(()=>parseContracts([{name:'bad',path:'/',expectedStatus:700}]),/Invalid/));

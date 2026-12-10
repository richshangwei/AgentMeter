import test from 'node:test';
import assert from 'node:assert/strict';
import {codexWindows,copilotWindows,claudeWindows,antigravityWindows,grokWindows,confirmClaudeTrust} from '../scripts/quota-smoke.mjs';

test('Grok accepts only an actual valid plan percentage and preserves the reset', () => {
  assert.deepEqual(grokWindows({status:'ok',period:'weekly',usedPercent:26.11,resetsAt:'2026-12-17T14:49:09Z'}),
    [{bucket:'Grok CLI',window:'weekly',remaining_percent:73.89,resets_at:'2026-12-17T14:49:09Z'}]);
  assert.equal(grokWindows({status:'ok',period:'weekly',usedPercent:0})[0].remaining_percent,100);
  for (const value of [null, '10', -1, 101]) assert.deepEqual(grokWindows({status:'ok',usedPercent:value}),[]);
  assert.deepEqual(grokWindows({status:'error',usedPercent:20}),[]);
  assert.equal(grokWindows({status:'ok',usedPercent:20,resetsAt:'bad'})[0].resets_at,null);
});

test('Claude trust confirmation waits for the interactive prompt and rechecks it',() => {
  const writes=[]; let callback;
  let screen='> Yes, I trust this folder';
  confirmClaudeTrust(value=>writes.push(value),()=>screen,fn=>{callback=fn;});
  assert.deepEqual(writes,[]);
  callback(); assert.deepEqual(writes,['\r']);
  confirmClaudeTrust(value=>writes.push(value),()=>screen,fn=>{callback=fn;});
  screen='Main prompt'; callback();
  assert.deepEqual(writes,['\r']);
});
test('Claude fresh-directory default No is explicitly changed to Yes before Enter',() => {
  let screen='> No, exit\n  Yes, I trust this folder';
  const writes=[],callbacks=[];
  confirmClaudeTrust(value=>writes.push(value),()=>screen,fn=>callbacks.push(fn));
  callbacks.shift()();
  assert.deepEqual(writes,['\u001b[B']);
  screen='  No, exit\n> Yes, I trust this folder';
  callbacks.shift()();
  assert.deepEqual(writes,['\u001b[B','\r']);
});

test('Codex accepts numeric zero but not missing or string quota',() => {
  assert.equal(codexWindows({rateLimits:{primary:{usedPercent:0}}})[0].remaining_percent,100);
  assert.deepEqual(codexWindows({rateLimits:{primary:{usedPercent:null}}}),[]);
  assert.deepEqual(codexWindows({rateLimits:{primary:{usedPercent:'10'}}}),[]);
});
test('Codex preserves authoritative limit and period metadata for Plus and Pro-shaped responses',() => {
  const plus = codexWindows({rateLimits:{limitId:'codex',planType:'plus',primary:{usedPercent:10,windowDurationMins:300},secondary:{usedPercent:20,windowDurationMins:10080}}});
  assert.deepEqual(plus.map(({limit_id,plan_type,window_duration_mins})=>({limit_id,plan_type,window_duration_mins})),[
    {limit_id:'codex',plan_type:'plus',window_duration_mins:300},
    {limit_id:'codex',plan_type:'plus',window_duration_mins:10080}
  ]);
  const pro = codexWindows({rateLimitsByLimitId:{codex:{limitId:'codex',planType:'prolite',primary:{usedPercent:19,windowDurationMins:10080}},codex_bengalfox:{limitId:'codex_bengalfox',limitName:'GPT-5.3-Codex-Spark',primary:{usedPercent:0,windowDurationMins:300},secondary:{usedPercent:0,windowDurationMins:10080}}}});
  assert.deepEqual(pro.map(({limit_id,limit_name,window_duration_mins})=>({limit_id,limit_name,window_duration_mins})),[
    {limit_id:'codex',limit_name:null,window_duration_mins:10080},
    {limit_id:'codex_bengalfox',limit_name:'GPT-5.3-Codex-Spark',window_duration_mins:300},
    {limit_id:'codex_bengalfox',limit_name:'GPT-5.3-Codex-Spark',window_duration_mins:10080}
  ]);
});
test('Copilot ignores zero-entitlement placeholders and never infers quota from tokens',() => {
  assert.deepEqual(copilotWindows({quotaSnapshots:{chat:{remainingPercentage:100,entitlementRequests:0}}}),[]);
  assert.deepEqual(copilotWindows({usage:{tokens:100}}),[]);
  assert.equal(copilotWindows({quotaSnapshots:{premium:{remainingPercentage:24.7,entitlementRequests:1500}}})[0].remaining_percent,24.7);
});
test('Claude requires both labelled percentages; missing reset is unknown, not missing quota',() => {
  const screen = 'Current session\n████ 6% used\nResets 3am (Etc/GMT-8)\nCurrent week (all models)\n████ 92% used\nResets Sep 10, 3pm (Etc/GMT-8)';
  assert.deepEqual(claudeWindows(screen).map(q => q.remaining_percent),[94,8]);
  assert.deepEqual(claudeWindows('Context window 6% used'),[]);
  assert.deepEqual(claudeWindows(screen.replace('92%','192%')),[]);
  assert.equal(claudeWindows(screen.replace('Resets Sep 10, 3pm (Etc/GMT-8)',''))[1].reset_display,null);
  const fresh='Current session\n0% used\nCurrent week (all models)\n██ 98% used\nResets Sep 10, 3pm';
  assert.deepEqual(claudeWindows(fresh).map(q=>q.remaining_percent),[100,2]);
});
test('Antigravity fails closed on changed/localized output and invalid values',() => {
  const row = 'Gemini Models\tWeekly Limit Remaining\t58%\t2026-09-11T02:36:20Z';
  assert.equal(antigravityWindows(row)[0].remaining_percent,58);
  for (const text of [row.replace('58%','158%'),row.replace('Remaining','Used'),row+'\nUnexpected',row.replace('2026-09-11T02:36:20Z','unknown')]) {
    assert.deepEqual(antigravityWindows(text),[]);
  }
});
test('Antigravity preserves both model groups and omits the epoch reset placeholder', () => {
  const output = [
    'Gemini Models\tWeekly Limit Remaining\t88%\t2026-12-08T06:28:56Z',
    'Gemini Models\tFive Hour Limit Remaining\t90%\t2026-12-02T11:44:18Z',
    'Claude and GPT models\tWeekly Limit Remaining\t100%\t1970-01-01T00:00:00Z',
    'Claude and GPT models\tFive Hour Limit Remaining\t100%\t1970-01-01T00:00:00Z',
  ].join('\r\n');
  const windows = antigravityWindows(output);
  assert.deepEqual(windows.map(q => q.remaining_percent), [88, 90, 100, 100]);
  assert.deepEqual(windows.map(q => q.resets_at), [
    '2026-12-08T06:28:56Z', '2026-12-02T11:44:18Z', null, null,
  ]);
});

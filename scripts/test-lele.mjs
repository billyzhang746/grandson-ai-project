import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../dist/server/index.js';

function generate(idea, run, password='test-only') {
  return worker.fetch(new Request('https://example.org/api/lele',{
    method:'POST',headers:{authorization:'Bearer '+password},
    body:JSON.stringify({idea})
  }),{ADMIN_PASSWORD:'test-only',AI:run && {run}});
}

test('未经授权或不合格的输入不调用模型',async()=>{
  let calls=0;
  const run=()=>{calls++};
  assert.equal((await generate('海底旅行',run,'wrong')).status,401);
  for(const idea of [null,'  ','星'.repeat(161),'我叫小明','13800000000'])
    assert.equal((await generate(idea,run)).status,400);
  assert.equal(calls,0);
});
test('只返回标题和正文，不读取或写入数据库',async()=>{
  const content='小闪和伙伴一起寻找月光。'.repeat(12);
  const r=await generate('寻找月光',(_,input)=>{
    assert.match(input.messages[1].content,/寻找月光/);
    return {choices:[{message:{content:'<think>skip</think>《星光》\n'+content}}]};
  });
  assert.deepEqual(await r.json(),{title:'星光',content});
});
test('处理无模型、模型异常、截断和不合适的输出',async()=>{
  assert.equal((await generate('海底旅行')).status,503);
  assert.equal((await generate('海底旅行',()=>{throw Error()})).status,502);
  for(const response of ['没写完','赛罗\n'+'星'.repeat(150)])
    assert.equal((await generate('海底旅行',()=>({response}))).status,422);
});

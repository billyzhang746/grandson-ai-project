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

test('缺少独立标题时保留完整首段，并生成短标题',async()=>{
  const content='小闪和小豆子乘着彩虹飞船，去帮助一颗找不到家的小星星。飞船在天空中嗖嗖嗖地飞行。\n\n'+'他们和朋友找到了小星星。'.repeat(10);
  const r=await generate('彩虹飞船',()=>({response:content}));
  assert.deepEqual(await r.json(),{title:'彩虹飞船与迷路的小星星',content});
});

test('后台编辑、冲突检测和删除确认',async()=>{
  const {DatabaseSync}=await import('node:sqlite');
  const {readFileSync}=await import('node:fs');
  const db=new DatabaseSync(':memory:');
  db.exec(readFileSync('drizzle/0001_stories.sql','utf8'));
  const DB={prepare(sql){
    const stmt=db.prepare(sql);
    let args=[];
    return {bind(...params){args=params;return this},first(){return stmt.get(...args)},
      run(){return {meta:stmt.run(...args)}},all(){return {results:stmt.all(...args)}}};
  }};
  const call=(method,body,key='test')=>worker.fetch(new Request('https://example.org/api/admin/stories/moon-rabbit',
    {method,headers:{authorization:'Bearer '+key},body:JSON.stringify(body)}),{DB,ADMIN_PASSWORD:'test'});
  assert.equal((await call('PATCH',{},'wrong')).status,401);
  const row=db.prepare("SELECT * FROM stories WHERE id='moon-rabbit'").get();
  const patch={title:'新标题',content:'新正文',updated_at:row.updated_at};
  assert.equal((await call('PATCH',{...patch,title:' '})).status,400);
  const result=await (await call('PATCH',patch)).json();
  assert.equal(result.story.content,patch.content);
  assert.equal(result.story.status,row.status);
  assert.equal((await call('PATCH',{...patch,updated_at:'old'})).status,409);
  const confirm={confirm:'moon-rabbit'};
  assert.equal((await call('DELETE',confirm,'wrong')).status,401);
  assert.equal((await call('DELETE',{})).status,400);
  assert.equal((await call('DELETE',confirm)).status,200);
  assert.equal((await call('PATCH',{status:'approved'})).status,404);
  assert.equal(db.prepare("SELECT status FROM stories WHERE id='moon-rabbit'").get().status,'deleted');
  db.close();
});

test('阳阳草稿受保护，按位置采用、换图和放弃，退审立即隐藏',async()=>{
  const {DatabaseSync}=await import('node:sqlite');
  const {readFileSync}=await import('node:fs');
  const db=new DatabaseSync(':memory:');
  for(const file of ['0001_stories','0002_art'])db.exec(readFileSync('drizzle/'+file+'.sql','utf8'));
  const DB={prepare(sql){
    const stmt=db.prepare(sql);
    let args=[];
    return {bind(...params){args=params;return this},first(){return stmt.get(...args)},
      run(){return {meta:stmt.run(...args)}},all(){return {results:stmt.all(...args)}}};
  }};
  let calls=0;
  const env={DB,ADMIN_PASSWORD:'test',AI:{run:async(model,input)=>{
    calls++;
    if(model.includes('llama'))return {response:'A moon rabbit'};
    assert.match(input.prompt,/moon rabbit/);
    return {image:'/9j/AAAA'};
  }}};
  const call=(path,body,auth=true)=>worker.fetch(new Request('https://example.org/api/'+path,{
    method:body?'POST':'GET',headers:auth?{authorization:'Bearer test'}:{},body:JSON.stringify(body)
  }),env);
  await call('stories');
  const admin='admin/art/moon-rabbit/0',live='art/moon-rabbit/0';
  const draw={action:'draw',prompt:'月亮上的兔子'};
  assert.equal((await call(admin,draw,false)).status,401);
  assert.equal((await call(admin,{...draw,prompt:' '})).status,400);
  assert.equal(calls,0);
  const generate=async()=> (await (await call(admin,draw)).json()).draft.version;
  const version=await generate();
  assert.equal(calls,2);
  assert.equal((await call(admin,undefined,false)).status,401);
  assert.equal((await call(live)).status,404);
  assert.equal((await call(admin,{action:'publish',version:'stale'})).status,409);
  assert.equal((await call(admin,{action:'publish',version})).status,200);
  assert.equal((await call(live)).headers.get('content-type'),'image/jpeg');
  assert.equal((await call('art/moon-rabbit/1')).status,404);
  assert.equal((await (await call('stories/moon-rabbit')).json()).story.art,'0');
  const next=await generate();
  assert.equal((await call(live)).status,200);
  assert.equal((await call(admin,{action:'discard',version:next})).status,200);
  assert.equal((await call(live)).status,200);
  assert.equal((await call(admin,{action:'publish',version:await generate()})).status,200);
  assert.equal((await (await call(admin)).json()).draft,null);
  db.exec("UPDATE stories SET status='pending'");
  assert.equal((await call(live)).status,404);
  db.close();
});

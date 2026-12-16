import { createHmac } from 'node:crypto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';

const incident={venue:'harbor',date:'2026-12-19',time:'08:30',issue:'The east entrance was locked.',finding:'The north entrance was staffed and step-free.',confirmed:true};
const upcoming={venue:'harbor',date:'2026-12-26',time:'09:00',memory:true};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function mock(handler){
  const s=createServer(handler);s.listen(0,'127.0.0.1');await once(s,'listening');return s;
}
async function launch(env){
  const probe=await mock(()=>{}), port=probe.address().port;
  await new Promise(r=>probe.close(r));
  const origin='http://127.0.0.1:'+port;
  const child=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',String(port)],{env:{...process.env,...env,NEXT_TELEMETRY_DISABLED:'1'}});
  let log='';child.stdout.on('data',x=>log+=x);child.stderr.on('data',x=>log+=x);
  const close=async()=>{if(child.exitCode===null){child.kill();await once(child,'exit');}};
  for(let i=0;i<100;i++){
    if(child.exitCode!==null) throw Error(log);
    try {const live=env.ACCESSLOOP_AUTH==='google';const r=await fetch(origin+(live?'/':'/walkthrough'));if(r.ok){
      assert.match(await r.text(),live?/Venue Access/:/Log a confirmed incident/);
      return {close,origin,post:async(path,body,headers={})=>{
        const r=await fetch(origin+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
        return {status:r.status,...await r.json()};
      }};
    }} catch(err){if(err instanceof assert.AssertionError){await close();throw err;}}
    await sleep(100);
  }
  await close();throw Error(log||'Server not ready');
}
test('local UI and HTTP flow: retain, persisted lesson, scope and validation', async()=>{
  const dir=await mkdtemp(join(tmpdir(),'accessloop-'));
  const env={ACCESSLOOP_MODE:'local',ACCESSLOOP_DATA_FILE:join(dir,'memory.ndjson')};
  let server=await launch(env);
  try{
    assert.equal((await server.post('checklist',upcoming,{Origin:server.origin})).learnedCount,0);
    assert.equal((await server.post('incidents',{...incident,confirmed:false})).status,400);
    assert.equal((await server.post('incidents',incident,{Origin:'https://example.com'})).status,403);
    assert.equal((await server.post('incidents',incident,{Origin:server.origin})).status,201);
    await server.close();server=await launch(env);
    const withMemory=await server.post('checklist',upcoming);
    assert.equal(withMemory.learnedCount,1);
    assert.match(withMemory.tasks[0].reason,/east entrance was locked/);
    assert.equal((await server.post('checklist',{...upcoming,memory:false})).learnedCount,0);
    const tuesday=await server.post('checklist',{...upcoming,date:'2026-12-29'});
    assert.equal(tuesday.learnedCount,0);assert.equal(tuesday.different.length,1);
    const other=await server.post('checklist',{...upcoming,venue:'cedar'});
    assert.equal(other.learnedCount,0);assert.equal(other.different.length,0);
    assert.equal((await server.post('checklist',{...upcoming,date:'2026-02-30'})).status,400);
    assert.equal((await server.post('checklist',{...upcoming,date:'2026-12-12'})).learnedCount,0);
  }finally{await server.close();await rm(dir,{recursive:true,force:true});}
});
test('Hindsight adapter speaks documented HTTP shapes and preserves scope',async()=>{
  let entry,calls=[];
  const fake=await mock(async(req,res)=>{
    let raw='';for await(const chunk of req)raw+=chunk;
    const payload=JSON.parse(raw);calls.push([req.url,req.headers.authorization,payload]);
    res.setHeader('Content-Type','application/json');
    let result;
    if(req.url.endsWith('/memories')){entry=payload.items[0];result={success:true};}
    else if(req.url.endsWith('/recall'))result={results:[{id:'memory',context:entry.context}]};
    else result={structured_output:{ordered_ids:['not-in-evidence',entry.document_id]}};
    res.end(JSON.stringify(result));
  });
  const server=await launch({ACCESSLOOP_MODE:'hindsight',HINDSIGHT_BASE_URL:'http://127.0.0.1:'+fake.address().port,HINDSIGHT_API_KEY:'fake-test-key'});
  try{
    assert.equal((await server.post('incidents',incident,{Origin:server.origin})).status,201);
    assert.equal((await server.post('checklist',{...upcoming,memory:false})).learnedCount,0);
    assert.equal(calls.length,1);
    const result=await server.post('checklist',upcoming);
    assert.equal(result.mode,'hindsight');assert.equal(result.learnedCount,1);
    assert.equal(result.tasks[0].source.id,entry.document_id);
    assert.equal((await server.post('checklist',{...upcoming,venue:'cedar'})).learnedCount,0);
    assert.deepEqual(calls.map(x=>x[0]),[
      '/v1/default/banks/accessloop-demo-harbor/memories',
      '/v1/default/banks/accessloop-demo-harbor/memories/recall',
      '/v1/default/banks/accessloop-demo-harbor/reflect',
      '/v1/default/banks/accessloop-demo-cedar/memories/recall'
    ]);
    assert(calls.every(x=>x[1]==='Bearer fake-test-key'));
  } finally {await server.close();await new Promise(r=>fake.close(r));}
});

test('operations: organizer-only staffing, invite ownership, verified handover, and venue isolation', async()=>{
 const dir=await mkdtemp(join(tmpdir(),'accessloop-operations-'));
 const env={ACCESSLOOP_MODE:'local',ACCESSLOOP_AUTH:'demo',ACCESSLOOP_OPS_FILE:join(dir,'operations.json'),ACCESSLOOP_DATA_FILE:join(dir,'memory.ndjson')};
 let s=await launch(env);
 const cookies={};
 const call=async (name,body)=>{
  const r=await fetch(s.origin+'/api/operations',{method:'POST',headers:{Origin:s.origin,'Content-Type':'application/json',...(cookies[name]?{Cookie:cookies[name]}:{})},body:JSON.stringify(body)});
  if(body.action==='login'&&r.ok) cookies[name]=r.headers.get('set-cookie').split(';')[0];
  const data=await r.json();return {status:r.status,...data};
 };
 const login=name=>call(name,{action:'login',email:name+'@example.test'});
 const doIt=(name,action,event,data={})=>call(name,{action,...(event?{event}:{}),...data});
 try{
  assert.equal((await doIt('anonymous','state','harbor-first')).status,401);
  for(const name of ['organizer','ravi','priya','cedar'])assert.equal((await login(name)).status,200);
  assert.equal((await doIt('cedar','slots','harbor-first',{count:12})).status,400);
  assert.equal((await doIt('ravi','slots','harbor-first',{count:99})).status,400);
  assert.equal((await doIt('organizer','slots','harbor-first',{count:13})).slots['harbor-first'],13);
  let r=await doIt('organizer','invite','harbor-first',{email:'ravi@example.test',zone:'Entry'});assert.equal(r.status,200,JSON.stringify(r));
  const invite=r.invites[0].id;
  assert.equal((await doIt('priya','state','harbor-first')).invites.length,0);
  assert.equal((await doIt('priya','accept','harbor-first',{invite})).status,400);
  assert.equal((await doIt('ravi','report','harbor-first',{observation:'The east entrance was locked.'})).status,400);
  assert.equal((await doIt('ravi','accept','harbor-first',{invite})).invites[0].status,'confirmed');
  r=await doIt('ravi','report','harbor-first',{observation:'The east entrance was locked.'});assert.equal(r.status,200);
  const issue=r.issues[0].id;
  assert.equal((await doIt('organizer','checklist','harbor-next',{memory:true})).learnedCount,0);
  assert.equal((await doIt('cedar','verify','cedar-first',{issue,finding:'The north entrance was staffed and step-free.'})).status,400);
  assert.equal((await doIt('organizer','verify','harbor-first',{issue,finding:'The north entrance was staffed and step-free.'})).status,200);
  r=await doIt('organizer','invite','harbor-next',{email:'priya@example.test',zone:'Entry'});
  assert.equal((await doIt('priya','accept','harbor-next',{invite:r.invites.at(-1).id})).status,200);
  assert.equal((await doIt('priya','checklist','harbor-next',{memory:false})).learnedCount,0);
  const on=await doIt('priya','checklist','harbor-next',{memory:true});assert.equal(on.learnedCount,1);
  assert.match(on.tasks[0].source.finding,/north entrance/);
  assert.equal((await doIt('cedar','checklist','cedar-first',{memory:true})).learnedCount,0);
  const done=await doIt('priya','done','harbor-next',{task:on.tasks[0].title});assert.equal(done.done['harbor-next:priya@example.test'].length,1);
  const newEvent=await doIt('organizer','event','harbor-next',{venue:'harbor',name:'Spring conference',date:'2027-03-06',time:'09:00',end:'12:00'});assert(newEvent.events.some(e=>e.name==='Spring conference'));
  const customVenue=await doIt('organizer','venue',null,{name:'Innovation Hub',city:'Hyderabad'});assert.equal(customVenue.status,200);
  const venue=customVenue.venues.find(v=>v.name==='Innovation Hub');
  const venueEvent=await doIt('organizer','event',null,{venue:venue.id,name:'New meetup',date:'2027-03-07',time:'09:00',end:'12:00'});
  const meetup=venueEvent.events.find(e=>e.name==='New meetup');
  assert(meetup);
  const customZone=await doIt('organizer','zone',meetup.id,{zone:'Registration Desk'});
  assert(customZone.events.find(e=>e.id===meetup.id).zones.includes('Registration Desk'));
  assert.equal((await doIt('cedar','zone',meetup.id,{zone:'Parking'})).status,400);
  assert.equal((await doIt('organizer','checklist',meetup.id,{memory:true})).learnedCount,0);
  r=await doIt('organizer','invite',meetup.id,{email:'ravi@example.test',zone:'Registration Desk'});assert.equal(r.status,200);
  await doIt('ravi','accept',meetup.id,{invite:r.invites.at(-1).id});
  const zoneList=await doIt('ravi','checklist',meetup.id,{memory:true});assert(zoneList.tasks.some(t=>t.title==='Verify access in Registration Desk'));

  await s.close();s=await launch(env);
  assert.equal((await login('priya')).status,200);
  assert.equal((await doIt('priya','checklist','harbor-next',{memory:true})).learnedCount,1);
 }finally{await s.close();await rm(dir,{recursive:true,force:true});}
});

test('operations guards: origin, session tampering, body limits, and browser headers',async()=>{
 const s=await launch({ACCESSLOOP_MODE:'local',ACCESSLOOP_AUTH:'demo'});
 try{
  const send=(body,more={})=>fetch(s.origin+'/api/operations',{method:'POST',headers:{Origin:s.origin,'Content-Type':'application/json',...more},body:JSON.stringify(body)});
  assert.equal((await send({action:'login',email:'organizer@example.test'},{Origin:'https://example.com'})).status,403);
  assert.equal((await send({action:'state'},{Cookie:'accessloop_session=untrusted.fake'})).status,401);
  assert.equal((await send({action:'state',text:'x'.repeat(21000)})).status,413);
  const operationsPage=await fetch(s.origin+'/operations');
  assert.equal(operationsPage.headers.get('x-content-type-options'),'nosniff');
  assert.equal(operationsPage.headers.get('x-frame-options'),'DENY');
  const csp=operationsPage.headers.get('content-security-policy');
  assert.match(csp,/frame-ancestors 'none'/);
  assert.match(csp,/script-src[^;]*'nonce-/);
  assert.notEqual(csp,(await fetch(s.origin+'/operations')).headers.get('content-security-policy'));
  assert.equal((await send({action:'slots',event:'harbor-first',count:12,role:'organizer'})).status,400);
  assert.equal((await send({action:'slots',event:'harbor-first',count:{value:12}})).status,400);
  assert.match(await operationsPage.text(),/Choose a demo account/);
 }finally{await s.close();}
});

test('real workspace hides demo fixtures and requires a verified Google session',async()=>{
 const s=await launch({ACCESSLOOP_AUTH:'google',ACCESSLOOP_SESSION_SECRET:'test-only-session-secret-at-least-32-characters',GOOGLE_CLIENT_ID:'test-client',GOOGLE_CLIENT_SECRET:'test-secret',ACCESSLOOP_ORIGIN:''});
 try{
  const home=await fetch(s.origin);const html=await home.text();
  assert.match(html,/Continue with Google/);
  assert.doesNotMatch(html,/Community conference|Volunteer training day/);
  assert.equal((await fetch(s.origin+'/walkthrough')).status,404);
  const start=await fetch(s.origin+'/api/google',{redirect:'manual'});
  assert.match(start.headers.get('location'),/^https:\/\/accounts.google.com\//);
  assert.match(start.headers.get('location'),/code_challenge_method=S256/);
  const r=await fetch(s.origin+'/api/operations',{method:'POST',headers:{Origin:s.origin,'Content-Type':'application/json'},body:JSON.stringify({action:'login',email:'organizer@example.test'})});
  assert.equal(r.status,403);
 }finally{await s.close();}
});

test('live storage: verified workspace encrypts operations, local memory, and audit records',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'venueaccess-secure-')),secret='test-only-session-credential-for-live-storage',email='organizer@example.test';
 const ops=join(dir,'operations.enc'),memory=join(dir,'memory.enc'),audit=join(dir,'audit.enc');
 const env={ACCESSLOOP_MODE:'local',ACCESSLOOP_AUTH:'google',ACCESSLOOP_SESSION_SECRET:secret,ACCESSLOOP_ORIGIN:'',ACCESSLOOP_DATA_KEY:'ab'.repeat(32),ACCESSLOOP_ORGANIZERS:email,ACCESSLOOP_OPS_FILE:ops,ACCESSLOOP_DATA_FILE:memory,ACCESSLOOP_AUDIT_FILE:audit};
 const s=await launch(env);
 function testSession(account){
  const body=Buffer.from(JSON.stringify({email:account,until:Date.now()+60000})).toString('base64url');
  return 'accessloop_session='+body+'.'+createHmac('sha256',secret).update(body).digest('base64url');
 }
 const volunteer='volunteer@example.test';
 const post=async(action,data={},user=email)=>{
  const r=await fetch(s.origin+'/api/operations',{method:'POST',headers:{origin:s.origin,'Content-Type':'application/json',cookie:testSession(user)},body:JSON.stringify({action,...data})});
  const value=await r.json();assert.equal(r.status,200,JSON.stringify(value));return value;
 };
 try{
  const empty=await post('state');assert.equal(empty.events.length,0);
  const v=(await post('venue',{name:'Test venue',city:'Test city'})).venues[0];
  let e=(await post('event',{name:'First event',venue:v.id,date:'2026-12-19',time:'09:00',end:'12:00'})).events[0];
  await post('import',{csv:'Email\n'+volunteer});
  const inv=(await post('invite',{event:e.id,zone:'Entry',email:volunteer})).invites[0];
  await post('accept',{invite:inv.id,event:e.id},volunteer);
  const issue=(await post('report',{event:e.id,observation:'Entrance handle was difficult to reach.'},volunteer)).issues[0];
  await post('verify',{event:e.id,issue:issue.id,finding:'Staff confirmed the alternate entry route was clear.'});
  const next=(await post('event',{name:'Second event',venue:v.id,date:'2026-12-26',time:'09:00',end:'12:00'})).events.find(x=>x.name==='Second event');
  assert.equal((await post('checklist',{event:next.id,memory:true})).learnedCount,1);
  const denied=await fetch(s.origin+'/api/operations',{method:'POST',headers:{origin:s.origin,'Content-Type':'application/json'},body:JSON.stringify({action:'state'})});assert.equal(denied.status,401);
  assert.match(await readFile(ops,'utf8'),/^al1\./);
  assert.match(await readFile(memory,'utf8'),/^va1\./);
  assert.match(await readFile(audit,'utf8'),/^va1\./);
  for(const path of [ops,memory,audit])assert.doesNotMatch(await readFile(path,'utf8'),/example\.test|handle was difficult|alternate entry/);
 }finally{await s.close();await rm(dir,{recursive:true,force:true});}
});

test('Google callback through verified account, roster invite, and email delivery contract',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'venueaccess-provider-'));
 const log=join(dir,'fixture-mail.log');
 const env={ACCESSLOOP_AUTH:'google',ACCESSLOOP_MODE:'local',ACCESSLOOP_ORIGIN:'',ACCESSLOOP_SESSION_SECRET:'a-test-only-shared-secret-of-at-least-32-characters',ACCESSLOOP_DATA_KEY:'cd'.repeat(32),ACCESSLOOP_ORGANIZERS:'ops@example.test',GOOGLE_CLIENT_ID:'fixture-client',GOOGLE_CLIENT_SECRET:'fixture-secret',RESEND_API_KEY:'fixture-mail-token',ACCESSLOOP_EMAIL_FROM:'events@example.test',ACCESSLOOP_OPS_FILE:join(dir,'ops.enc'),ACCESSLOOP_AUDIT_FILE:join(dir,'audit.enc'),VENUE_FIXTURE_MAIL_LOG:log,NODE_OPTIONS:'--import='+new URL('./provider-fixtures.mjs',import.meta.url).href};
 const s=await launch(env);
 try{
 async function signIn(code,expected){
  const initial=await fetch(s.origin+'/api/google',{redirect:'manual'});
  assert.equal(initial.status,307);
  const state=new URL(initial.headers.get('location')).searchParams.get('state');
  const cookie=initial.headers.get('set-cookie').split(';')[0];
  const r=await fetch(s.origin+'/api/google?'+new URLSearchParams({code,state}),{redirect:'manual',headers:{cookie}});
  assert.equal(r.status,expected);
  return r.headers.getSetCookie().find(x=>x.startsWith('accessloop_session='))?.split(';')[0];
 }
 await signIn('fixture-unverified',403);
 const organizer=await signIn('fixture-organizer',307),volunteer=await signIn('fixture-volunteer',307);
 assert(organizer&&volunteer);
 const post=async(cookie,action,data={})=>{
  const r=await fetch(s.origin+'/api/operations',{method:'POST',headers:{origin:s.origin,'Content-Type':'application/json',cookie},body:JSON.stringify({action,...data})});
  const body=await r.json();assert.equal(r.status,200,JSON.stringify(body));return body;
 };
 const venue=(await post(organizer,'venue',{name:'Fixture Hall',city:'Test City'})).venues[0];
 const event=(await post(organizer,'event',{venue:venue.id,name:'Fixture meetup',date:'2026-12-19',time:'09:00',end:'12:00'})).events[0];
 await post(organizer,'import',{csv:'helper@example.test'});
 const invite=(await post(organizer,'invite',{event:event.id,email:'helper@example.test',zone:'Entry'})).invites[0];
 const answer=await post(organizer,'mail',{event:event.id,invite:invite.id});
 assert.equal(answer.invites[0].mailId,'fixture-message-1');
 await post(organizer,'mail',{event:event.id,invite:invite.id});
 assert.equal((await readFile(log,'utf8')).trim().split('\n').length,1);
 assert.equal((await post(volunteer,'accept',{event:event.id,invite:invite.id})).invites[0].status,'confirmed');
 }finally{await s.close();await rm(dir,{recursive:true,force:true});}
});

import { randomUUID, randomBytes, createCipheriv, createDecipheriv } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { checklist, retain, InputError, mode, parseEvent, provisionVenue } from './memory';
export const people = ['organizer@example.test','ravi@example.test','priya@example.test','kiran@example.test','cedar@example.test'];
export const events = [
  {id:'harbor-first',name:'Community conference',venue:'harbor',date:'2026-12-19',time:'09:00'},
  {id:'cedar-first',name:'Winter showcase',venue:'cedar',date:'2026-12-19',time:'09:00'},
  {id:'harbor-next',name:'Volunteer training day',venue:'harbor',date:'2026-12-26',time:'09:00'}
] as const;
export const zones=['Entry','Welcome','Stage','Seating'];
const zoneCheck=(zone:string)=>({title:'Verify access in '+zone,owner:zone,reason:'Check that routes and signs in your assigned area are usable. Report any issue before guests arrive.'});
type VenueRow={id:string;name:string;city:string;owner:string};
type EventRow={id:string;name:string;venue:string;date:string;time:string;end?:string;owner?:string;zones?:string[]};
type Invite={id:string;email:string;event:string;zone:string;start?:string;end?:string;mailId?:string;status:'pending'|'confirmed'|'declined'};
type Issue={id:string;email:string;event:string;zone:string;observation:string;reportedAt?:string;shiftStart?:string;finding?:string;source?:string};
type Data={eventZones?:Record<string,string[]>;customVenues?:VenueRow[];additional?:EventRow[];audit?:{at:string;event:string;by:string;change:string}[];pool:string[];cedarPool?:string[];mailPools?:Record<string,string[]>;slots:Record<string,number>;invites:Invite[];issues:Issue[];done:Record<string,string[]>};
const path=()=>resolve(process.env.ACCESSLOOP_OPS_FILE||(process.env.ACCESSLOOP_AUTH==='google'?'.accessloop/live-operations.json':'.accessloop/operations.json'));
function storageKey(){
 const raw=process.env.ACCESSLOOP_DATA_KEY??'';
 if(!/^[a-f\d]{64}$/i.test(raw))throw new Error('Set a separate 64-digit hex ACCESSLOOP_DATA_KEY.');
 return Buffer.from(raw,'hex');
}
function pack(data:Data,encrypted:boolean){
 const plain=JSON.stringify(data);if(!encrypted)return plain;
 const nonce=randomBytes(12),cipher=createCipheriv('aes-256-gcm',storageKey(),nonce);
 const bytes=Buffer.concat([cipher.update(plain,'utf8'),cipher.final()]);
 return ['al1',nonce.toString('hex'),cipher.getAuthTag().toString('hex'),bytes.toString('base64')].join('.');
}
function unpack(raw:string,encrypted:boolean):Data{
 if(!encrypted)return JSON.parse(raw);
 const [version,nonce,tag,bytes]=raw.split('.');
 if(version!=='al1'||!nonce||!tag||!bytes)throw new Error('Invalid encrypted access data.');
 const cipher=createDecipheriv('aes-256-gcm',storageKey(),Buffer.from(nonce,'hex'));
 cipher.setAuthTag(Buffer.from(tag,'hex'));
 return JSON.parse(Buffer.concat([cipher.update(Buffer.from(bytes,'base64')),cipher.final()]).toString('utf8'));
}
let line:Promise<unknown>=Promise.resolve();
async function run(email:string,b:Record<string,unknown>,requestOrigin?:string){
 const live=process.env.ACCESSLOOP_AUTH==='google';
 const managers=live?(process.env.ACCESSLOOP_ORGANIZERS??'').toLowerCase().split(',').map(s=>s.trim()):[people[0],people[4]];
 const file=path(), manager=managers.includes(email); let data:Data={pool:people.slice(1,3),slots:{},invites:[],issues:[],done:{}};
 try{data=unpack(await readFile(file,'utf8'),live);}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}
 const demoVenues:VenueRow[]=live?[]:[
  {id:'harbor',name:'Harbor Conference Center',city:'Hyderabad',owner:people[0]},
  {id:'cedar',name:'Cedar Events Hall',city:'Hyderabad',owner:people[4]}
 ];
 const allVenues=[...demoVenues,...(data.customVenues??[])];
 const all:EventRow[]=[...(live?[]:events.map(e=>({...e,owner:e.venue==='harbor'?people[0]:people[4],zones}))),...(data.additional??[])];
 const venueOwner=(venue:string)=>allVenues.find(x=>x.id===venue)?.owner;
 const ownerOf=(e:EventRow)=>e.owner??venueOwner(e.venue);
 const owned=(id:string)=>manager&&all.some(e=>e.id===id&&ownerOf(e)===email);
 const log=(event:string,change:string)=>{data.audit??=[];data.audit.unshift({at:new Date().toISOString(),event,by:email,change});data.audit=data.audit.slice(0,300);};
 const pool=live?data.mailPools?.[email]??[]:email===people[4]?(data.cedarPool??[people[3]]):data.pool;
 const action=b.action;
 const event=all.find(e=>e.id===b.event), eventId=event?.id;
 if(manager&&!['state','venue','event'].includes(String(action))&&eventId&&!owned(eventId))throw new InputError('Only this event’s organizer can open or change its operations.');
 const slot=eventId?data.slots[eventId]??10:10;
 const own=()=>data.invites.find(i=>i.id===b.invite&&i.email===email);
 const confirmed=()=>data.invites.find(i=>i.event===eventId&&i.email===email&&i.status==='confirmed');
 const bad=(msg:string):never=>{throw new InputError(msg);};
 const value=(x:unknown):string=>typeof x==='string'&&x.trim().length>=8&&x.trim().length<=400?x.trim():bad('Use 8 to 400 characters.');
 if(action==='checklist'){
   if(!event) return bad('Choose an event.');
   const assignment=confirmed();
   if(!manager&&!assignment)return bad('Accept an assignment to see this event’s tasks.');
   const result=await checklist({...event,time:assignment?.start??event.time,memory:b.memory===true,zone:assignment?.zone});
   const visible=manager?result.tasks:result.tasks.filter(t=>t.source?(t.source.zone??'Entry').toLowerCase()===assignment?.zone.toLowerCase():t.owner==='Venue lead'?assignment?.zone==='Entry':assignment?.zone==='Welcome');
   if(!manager&&assignment&&!['Entry','Welcome'].includes(assignment.zone)) visible.push(zoneCheck(assignment.zone));
   return {...result,tasks:visible,learnedCount:visible.filter(t=>t.source).length};
 }
 if(action==='venue'&&manager){
  const valid=(v:unknown)=>typeof v==='string'&&v.trim().length>=2&&v.trim().length<=80&&!/[\x00-\x1f\x7f]/.test(v);
  if(!valid(b.name)||!valid(b.city))return bad('Enter a venue name and city (2 to 80 characters).');
  const name=String(b.name).trim(),city=String(b.city).trim();
  if(allVenues.some(v=>v.owner===email&&v.name.toLowerCase()===name.toLowerCase()&&v.city.toLowerCase()===city.toLowerCase()))return bad('You already have a venue with that name in this city.');
  const created={id:'v-'+randomUUID().replaceAll('-','').slice(0,16),name,city,owner:email};
  await provisionVenue(created.id,created.name);
  (data.customVenues??=[]).push(created);allVenues.push(created);
 }else if(action==='event'&&manager){
  const v=parseEvent({...b,memory:false});
  if(venueOwner(v.venue)!==email)return bad('Only organizers responsible for this venue can create events.');
  if(typeof b.name!=='string'||b.name.trim().length<3||b.name.length>100)return bad('Enter an event name between 3 and 100 characters.');
  const end=b.end;
  if(typeof end!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(end)||end<=v.time)return bad('Set an end time after the start time on the same day.');
  const created={id:v.venue+'-'+randomUUID(),name:b.name.trim(),venue:v.venue,date:v.date,time:v.time,end,owner:email,zones:[...zones]};
  (data.additional??=[]).push(created);all.push(created);log(created.id,'Event created');
 }else if(action==='import'&&manager){
  if(typeof b.csv!=='string')return bad('Paste a CSV containing demo volunteer emails.');
  const allowed=live?[...new Set(b.csv.toLowerCase().match(/[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}/g)??[])].filter(x=>x.length<=254).slice(0,100):people.slice(1,4).filter(x=>new RegExp('(?:^|[,;"\\s])'+x.replaceAll('.','\\.')+'(?=$|[,;"\\s])','i').test(b.csv as string));
  if(!allowed.length) return bad('Use the provided demo emails. This local version does not verify real Google accounts.');
  if(live){data.mailPools??={};data.mailPools[email]=[...new Set([...pool,...allowed])];}else if(email===people[4])data.cedarPool=[...new Set([...pool,...allowed])];else data.pool=[...new Set([...pool,...allowed])];
 }else if(action==='zone'&&manager&&eventId){
  const z=typeof b.zone==='string'?b.zone.trim().replace(/ +/g,' '):'';
  if(z.length<2||z.length>44||/[\x00-\x1f\x7f]/.test(z))return bad('Zone names must be 2 to 44 characters.');
  data.eventZones??={};
  const current=data.eventZones[eventId]??event?.zones??zones;
  if(current.length>=30||current.some(x=>x.toLowerCase()===z.toLowerCase()))return bad('Choose a new zone name. Up to 30 zones per event.');
  data.eventZones[eventId]=[...current,z];log(eventId,'Added '+z+' zone');
 }else if(action==='slots'&&manager&&eventId){
  const count=Number(b.count);
  if(!Number.isInteger(count)||count<1||count>99||count<data.invites.filter(i=>i.event===eventId&&i.status!=='declined').length)return bad('Enter 1 to 99 slots, at least as many as pending and confirmed invitations.');
  data.slots[eventId]=count;log(eventId,'Capacity set to '+count);
 }else if(action==='invite'&&manager&&eventId){
  if(typeof b.email!=='string'||!pool.includes(b.email)||typeof b.zone!=='string'||!(data.eventZones?.[eventId]??event?.zones??zones).includes(b.zone))return bad('Select an approved volunteer and a zone.');
  if(data.invites.some(i=>i.event===eventId&&i.email===b.email&&i.status!=='declined'))return bad('That volunteer already has an invitation for this event.');
  if(data.invites.filter(i=>i.event===eventId&&i.status!=='declined').length>=slot)return bad('No open slots. Increase staffing first.');
  const clock=(v:unknown):v is string=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
  const start=clock(b.start)?b.start:event!.time,end=clock(b.end)?b.end:(event!.end??'12:00');
  if(start<event!.time||end<=start||(event!.end&&end>event!.end))return bad('Choose shift times within this event.');
  if(data.invites.some(i=>i.email===b.email&&i.status!=='declined'&&all.some(e=>e.id===i.event&&e.date===event!.date&&start<(i.end??e.end??'12:00')&&(i.start??e.time)<end)))return bad('This volunteer already has an overlapping invite or shift.');

    const invitation:Invite={id:randomUUID(),email:b.email,event:eventId,zone:b.zone,start,end,status:'pending'};
  data.invites.push(invitation);log(eventId,'Invited '+b.email+' to '+b.zone);
 }else if(action==='mail'&&manager&&live&&eventId){
  const invite=data.invites.find(i=>i.id===b.invite&&i.event===eventId&&i.status==='pending');
  if(!invite)return bad('Choose a pending invite for this event.');
  if(!invite.mailId){
   const token=process.env.RESEND_API_KEY,from=process.env.ACCESSLOOP_EMAIL_FROM,base=process.env.ACCESSLOOP_ORIGIN||requestOrigin;
   if(!token||!from||!base)return bad('Configure email delivery first. The in-app invitation is already available.');
   const mail=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','Idempotency-Key':'accessloop-invite/'+invite.id},body:JSON.stringify({from,to:[invite.email],subject:'AccessLoop: '+event!.name+' shift invitation',text:'You have been invited to '+invite.zone+' at '+event!.name+' on '+event!.date+', '+invite.start+'–'+invite.end+' local time. Open '+new URL('/operations',base).href+' and sign in with this Google email to accept or decline.'}),signal:AbortSignal.timeout(10000)});
   if(!mail.ok)return bad('The email provider did not accept the invite. It is still available in the app.');
   const ack=await mail.json();if(typeof ack.id!=='string')return bad('Email status is unconfirmed.');
   invite.mailId=ack.id;log(eventId,'Email accepted by provider for '+invite.email);
  }
 }else if(action==='accept'||action==='decline'){
  const invite=own();if(!invite||invite.status!=='pending')return bad('There is no pending invite for this account.');
  invite.status=action==='accept'?'confirmed':'declined';log(invite.event,invite.status+' by '+email);
 }else if(action==='done'&&eventId){
  const assignment=confirmed();if(!assignment)return bad('Accept an assignment before completing a task.');
  const task=value(b.task);
  const results=await checklist({...event,time:assignment.start??event!.time,memory:true,zone:assignment.zone});
  if((['Entry','Welcome'].includes(assignment.zone)||task!==zoneCheck(assignment.zone).title)&&!results.tasks.some(t=>t.title===task&&(t.source?(t.source.zone??'Entry')===assignment.zone:t.owner==='Venue lead'?assignment.zone==='Entry':assignment.zone==='Welcome')))return bad('That task is not assigned to your zone.');
  const key=eventId+':'+email;
  data.done[key]=[...new Set([...(data.done[key]??[]),task])];
 }else if(action==='report'&&eventId){
  const assignment=confirmed();if(!assignment)return bad('Accept an assignment before reporting an issue.');
  data.issues.push({id:randomUUID(),email,event:eventId,zone:assignment.zone,observation:value(b.observation),reportedAt:new Date().toISOString(),shiftStart:assignment.start});
 }else if(action==='verify'&&manager){
  const issue=data.issues.find(i=>i.id===b.issue);if(!issue||issue.source||!owned(issue.event))return bad('Choose a report awaiting verification.');
  const related=all.find(e=>e.id===issue.event)!;
  const finding=value(b.finding);
  const saved=await retain({...related,time:issue.shiftStart??related.time,issue:issue.observation,finding,confirmed:true,zone:issue.zone},{id:issue.id});
  issue.finding=finding;issue.source=saved.id;log(issue.event,'Verified '+issue.zone+' report');
 }else if(action!=='state'){return bad('This action is not available for your role.');}
 if(action!=='state'){
  await mkdir(dirname(file),{recursive:true});
  const tmp=file+'.'+randomUUID();await writeFile(tmp,pack(data,live),{mode:0o600});await rename(tmp,file);
 }
 return {email,manager,mode:mode(),audit:manager?(data.audit??[]).filter(a=>owned(a.event)):[],venues:allVenues.filter(v=>manager?v.owner===email:all.some(e=>e.venue===v.id&&data.invites.some(i=>i.event===e.id&&i.email===email))).map(({id,name,city})=>({id,name,city})),events:all.filter(e=>manager?owned(e.id):data.invites.some(i=>i.event===e.id&&i.email===email)).map(({owner,...e})=>({...e,zones:data.eventZones?.[e.id]??e.zones??zones})),slots:manager?Object.fromEntries(Object.entries(data.slots).filter(([id])=>owned(id))):{},pool:manager?pool:[],invites:data.invites.filter(i=>manager?owned(i.event):i.email===email),issues:data.issues.filter(i=>manager?owned(i.event):i.email===email),done:Object.fromEntries(Object.entries(data.done).filter(([key])=>manager?owned(key.split(':')[0]):key.endsWith(':'+email)))};
}
export function operations(email:string,body:Record<string,unknown>,requestOrigin?:string){
 const next=line.then(()=>run(email,body,requestOrigin));line=next.catch(()=>{});return next;
}

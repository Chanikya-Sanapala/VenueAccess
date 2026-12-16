import { NextResponse } from 'next/server';
import { operations, people } from '../../../lib/operations';
import { InputError } from '../../../lib/memory';
import { baseURL, cookieName, liveAuth, session, setSession } from '../../../lib/session';
import {securityAudit} from '../../../lib/security-audit';
import {validOperation} from '../../../lib/operation-input';
import {allowed} from '../../../lib/throttle';
export const runtime='nodejs';
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function POST(req:Request){
 try{if(req.headers.get('origin')!==baseURL(req)||req.headers.get('sec-fetch-site')==='cross-site'){await securityAudit('request.origin_blocked',undefined,403);return reply({error:'Open Venue Access at its configured address.'},403);}}catch{await securityAudit('request.origin_blocked',undefined,403);return reply({error:'Open Venue Access at its configured address.'},403);}
 if(!req.headers.get('content-type')?.startsWith('application/json'))return reply({error:'Expected JSON.'},415);
 try{
  if(Number(req.headers.get('content-length')||0)>20000)return reply({error:'Input is too long.'},413);
  const reader=req.body?.getReader();if(!reader)return reply({error:'Expected a body.'},400);
  const chunks:Uint8Array[]=[];let size=0;while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>20000){await reader.cancel();return reply({error:'Input is too long.'},413);}chunks.push(value);}
  const raw=Buffer.concat(chunks).toString('utf8');if(raw.length>20000)return reply({error:'Input is too long.'},413);
  let b;try{b=JSON.parse(raw);}catch{return reply({error:'Invalid JSON.'},400);}
  if(!validOperation(b)){await securityAudit('request.rejected',undefined,400);return reply({error:'Invalid request fields.'},400);}
  if(b.action==='config')return reply({google:liveAuth()});
  if(b.action==='login'){
   if(liveAuth())return reply({error:'Use verified Google sign-in.'},403);
   if(!allowed('demo-login',60))return reply({error:'Too many sign-ins. Try again shortly.'},429);
   if(typeof b.email!=='string'||!people.includes(b.email))return reply({error:'Choose a synthetic demo account.'},400);
   const out=reply(await operations(b.email,{action:'state'}));
   setSession(out,req,b.email);
   await securityAudit('auth.granted',b.email,200);
   return out;
  }
  if(b.action==='logout'){await securityAudit('auth.signed_out',session(req)||undefined,200);const out=reply({});out.cookies.delete(cookieName);return out;}
  const email=session(req);
  if(!email||(!liveAuth()&&!people.includes(email))){await securityAudit('auth.required',undefined,401);return reply({error:'Sign in to open this workspace.'},401);}
  if(!allowed('operations:'+email,b.action==='state'?180:100)){await securityAudit('request.throttled',undefined,429);return reply({error:'Too many requests. Try again shortly.'},429);}
  if((b.action==='mail'||b.action==='verify')&&!allowed(b.action+':'+email,15))return reply({error:'Too many actions. Try again shortly.'},429);
  return reply(await operations(email,b,baseURL(req)));
 }catch(e){if(e instanceof InputError)await securityAudit('request.rejected',session(req)||undefined,400);return reply({error:e instanceof InputError?e.message:e instanceof Error&&e.message.startsWith('Hindsight')?e.message:'Could not complete the operation.'},e instanceof InputError?400:502);}
}

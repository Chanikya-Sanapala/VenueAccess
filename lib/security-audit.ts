import { createHmac } from 'node:crypto';
import { appendFile, mkdir } from 'node:fs/promises';
import { dirname,resolve } from 'node:path';
import { derivedKey,seal } from './private-record';

type AuditEvent='auth.granted'|'auth.required'|'auth.rejected'|'auth.signed_out'|'request.origin_blocked'|'request.rejected'|'request.throttled';

let queue:Promise<void>=Promise.resolve();
const quiet=new Map<string,number>();
export function securityAudit(action:AuditEvent,email?:string,status?:number){
 const isLive=process.env.ACCESSLOOP_AUTH==='google';
 const key=action+':'+(status??'');
 const now=Date.now();
 // Rate-limit unauthenticated noise, so repeated automated calls cannot expand the log unchecked.
 if(!email && action!=='auth.granted'){
  const last=quiet.get(key)??0;if(now-last<4000)return Promise.resolve();
  quiet.set(key,now);
 }
 const line=queue.then(async()=>{
  const record={at:new Date(now).toISOString(),action,status,
   actor:email&&isLive?createHmac('sha256',derivedKey('audit-actor')).update(email).digest('hex').slice(0,20):undefined};
  const file=resolve(process.env.ACCESSLOOP_AUDIT_FILE||(isLive?'.accessloop/security-live.ndjson.enc':'.accessloop/security-demo.ndjson'));
  await mkdir(dirname(file),{recursive:true,mode:0o700});
  const content=JSON.stringify(record);
  await appendFile(file,(isLive?seal(content,'security-audit'):content)+'\n',{mode:0o600});
 }).catch(()=>{console.warn('Venue Access: security audit write did not complete.');});
 queue=line;
 return line;
}

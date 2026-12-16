/* Test-only provider boundary. Never import this module into the application. */
import { appendFile } from 'node:fs/promises';

const fetchFromNetwork=globalThis.fetch.bind(globalThis);
globalThis.fetch=async(input, init)=>{
 const target=new URL(typeof input==='string'||input instanceof URL?input:input.url);
 if(target.hostname==='oauth2.googleapis.com'&&target.pathname==='/token'){
  const data=new URLSearchParams(init?.body);
  const code=data.get('code');
  if(!['fixture-organizer','fixture-volunteer','fixture-unverified'].includes(code)||!data.get('code_verifier')||data.get('grant_type')!=='authorization_code')return Response.json({error:'fixture rejected'},{status:400});
  return Response.json({access_token:code});
 }
 if(target.hostname==='openidconnect.googleapis.com'&&target.pathname==='/v1/userinfo'){
  const token=new Headers(init?.headers).get('authorization');
  return Response.json({email:token==='Bearer fixture-organizer'?'ops@example.test':'helper@example.test',email_verified:['Bearer fixture-organizer','Bearer fixture-volunteer'].includes(token)});
 }
 if(target.hostname==='api.resend.com'&&target.pathname==='/emails'){
  const h=new Headers(init?.headers),b=JSON.parse(init?.body);
  if(h.get('authorization')!=='Bearer fixture-mail-token'||!h.get('idempotency-key')?.startsWith('accessloop-invite/')||b.to?.[0]!=='helper@example.test'||!b.text?.includes('/operations'))return Response.json({message:'fixture rejected'},{status:400});
  await appendFile(process.env.VENUE_FIXTURE_MAIL_LOG,JSON.stringify({to:b.to,subject:b.subject})+'\n');
  return Response.json({id:'fixture-message-1'});
 }
 return fetchFromNetwork(input,init);
};

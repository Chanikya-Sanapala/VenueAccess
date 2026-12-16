import { NextResponse } from 'next/server';
import { createHash, randomBytes } from 'node:crypto';
import { baseURL,cookieFrom,liveAuth,same,setSession } from '../../../lib/session';
import {securityAudit} from '../../../lib/security-audit';
import {allowed} from '../../../lib/throttle';
export const runtime='nodejs';
const stateCookie='accessloop_google_state';
export async function GET(req:Request){
 if(!allowed('google-signin',90))return new Response('Too many sign-in attempts.',{status:429,headers:{'Retry-After':'60'}});
 if(!liveAuth())return new Response('Google sign-in is not enabled.',{status:404});
 try{
  const base=baseURL(req),url=new URL(req.url),redirect=base+'/api/google',client=process.env.GOOGLE_CLIENT_ID,secret=process.env.GOOGLE_CLIENT_SECRET;
  if(!client||!secret)return new Response('Google OAuth credentials are not configured.',{status:503});
  const code=url.searchParams.get('code'), state=url.searchParams.get('state');
  if(url.searchParams.has('error'))return new Response('Google sign-in was cancelled.',{status:400});
  if(!code){
   const nonce=randomBytes(32).toString('base64url'),verifier=randomBytes(48).toString('base64url');
   const params=new URLSearchParams({client_id:client,redirect_uri:redirect,response_type:'code',scope:'openid email',state:nonce,prompt:'select_account',code_challenge_method:'S256',code_challenge:createHash('sha256').update(verifier).digest('base64url')});
   const out=NextResponse.redirect('https://accounts.google.com/o/oauth2/v2/auth?'+params);
   out.cookies.set(stateCookie,nonce+'.'+verifier,{httpOnly:true,secure:base.startsWith('https:'),sameSite:'lax',path:'/api/google',maxAge:600});
   return out;
  }
  const [nonce,verifier]=cookieFrom(req,stateCookie).split('.');
  if(!nonce||!verifier||!state||!same(nonce,state)){await securityAudit('auth.rejected',undefined,400);return new Response('Invalid sign-in state. Start sign-in again.',{status:400});}
  const tokens=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({grant_type:'authorization_code',code,code_verifier:verifier,redirect_uri:redirect,client_id:client,client_secret:secret}),signal:AbortSignal.timeout(10000)});
  if(!tokens.ok)return new Response('Google sign-in could not be completed.',{status:502});
  const {access_token}=await tokens.json();
  if(typeof access_token!=='string')return new Response('Google sign-in could not be completed.',{status:502});
  const profile=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+access_token},signal:AbortSignal.timeout(10000)});
  if(!profile.ok)return new Response('Google profile could not be verified.',{status:502});
  const {email,email_verified}=await profile.json();
  if(email_verified!==true||typeof email!=='string'||email.length>254){await securityAudit('auth.rejected',undefined,403);return new Response('A verified Google email is required.',{status:403});}
  const out=NextResponse.redirect(base+'/operations');
  out.cookies.set(stateCookie,'',{path:'/api/google',maxAge:0});
  setSession(out,req,email.trim().toLowerCase());
  await securityAudit('auth.granted',email.trim().toLowerCase(),200);
  return out;
 }catch{return new Response('Google sign-in configuration or request failed.',{status:502});}
}

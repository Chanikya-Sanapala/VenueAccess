import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { NextResponse } from 'next/server';
const demoSecret=randomBytes(32);
export const liveAuth=()=>process.env.ACCESSLOOP_AUTH==='google';
export const cookieName='accessloop_session';
export function same(a:string,b:string){const A=Buffer.from(a),B=Buffer.from(b);return A.length===B.length&&timingSafeEqual(A,B);}
function key(){if(!liveAuth())return demoSecret;const s=process.env.ACCESSLOOP_SESSION_SECRET;if(!s||s.length<32)throw new Error('Set ACCESSLOOP_SESSION_SECRET (32+ characters).');return s;}
function mac(raw:string){return createHmac('sha256',key()).update(raw).digest('base64url');}
export function cookieFrom(req:Request,name:string){
 const raw=req.headers.get('cookie')?.split(/;\s*/).find(x=>x.startsWith(name+'='));try{return raw?decodeURIComponent(raw.slice(name.length+1)):'';}catch{return '';}
}
export function baseURL(req:Request){
 const host=req.headers.get('host')||'';
 const configured=process.env.ACCESSLOOP_ORIGIN;
 if(configured&&liveAuth()){const u=new URL(configured);if(u.host!==host||u.username||u.password||u.search||u.hash||u.pathname!=='/'||(u.protocol!=='https:'&&!(u.protocol==='http:'&&/^(localhost|127\.0\.0\.1)$/.test(u.hostname))))throw new Error('Unexpected host.');return u.origin;}
 if(!/^(127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?$/i.test(host))throw new Error('Local access only.');
 return 'http://'+host.toLowerCase();
}
export function session(req:Request){
 const [body,sig]=cookieFrom(req,cookieName).split('.');
 if(!body||!sig||!same(sig,mac(body)))return '';
 try{const p=JSON.parse(Buffer.from(body,'base64url').toString('utf8'));return typeof p.email==='string'&&p.until>Date.now()?p.email:'';}catch{return '';}
}
export function setSession(out:NextResponse,req:Request,email:string){
 const body=Buffer.from(JSON.stringify({email,until:Date.now()+28800000})).toString('base64url');
 out.cookies.set(cookieName,body+'.'+mac(body),{httpOnly:true,sameSite:'lax',secure:baseURL(req).startsWith('https:'),path:'/',maxAge:28800});
}

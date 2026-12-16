import type { NextConfig } from 'next';
const config:NextConfig={
 poweredByHeader:false,
 async headers(){
  const secure=process.env.ACCESSLOOP_AUTH==='google'&&process.env.ACCESSLOOP_ORIGIN?.startsWith('https://');
  return [{source:'/:path*',headers:[
    {key:'X-Content-Type-Options',value:'nosniff'},
    {key:'X-Frame-Options',value:'DENY'},
    {key:'Referrer-Policy',value:'same-origin'},
    {key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=(), payment=()'},
    ...(secure?[{key:'Strict-Transport-Security',value:'max-age=31536000'}]:[])
  ]}];
 },
};
export default config;

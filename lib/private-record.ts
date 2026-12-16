import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';

const root = () => {
 const raw=process.env.ACCESSLOOP_DATA_KEY??'';
 if(!/^[a-f\d]{64}$/i.test(raw))throw new Error('A separately configured ACCESSLOOP_DATA_KEY is required.');
 return Buffer.from(raw,'hex');
};

export function derivedKey(purpose:string){
 return createHmac('sha256',root()).update('venue-access:'+purpose).digest();
}

export function seal(value:string,purpose:string){
 const iv=randomBytes(12);
 const cipher=createCipheriv('aes-256-gcm',derivedKey(purpose),iv);
 cipher.setAAD(Buffer.from(purpose));
 const body=Buffer.concat([cipher.update(value,'utf8'),cipher.final()]);
 return ['va1',iv.toString('hex'),cipher.getAuthTag().toString('hex'),body.toString('base64')].join('.');
}

export function unseal(encoded:string,purpose:string){
 const [version,iv,tag,body,...more]=encoded.split('.');
 if(version!=='va1'||!iv||!tag||!body||more.length||!/^\p{ASCII_Hex_Digit}{24}$/u.test(iv)||!/^\p{ASCII_Hex_Digit}{32}$/u.test(tag))throw new Error('Invalid protected record.');
 const decipher=createDecipheriv('aes-256-gcm',derivedKey(purpose),Buffer.from(iv,'hex'));
 decipher.setAAD(Buffer.from(purpose));
 decipher.setAuthTag(Buffer.from(tag,'hex'));
 return Buffer.concat([decipher.update(Buffer.from(body,'base64')),decipher.final()]).toString('utf8');
}

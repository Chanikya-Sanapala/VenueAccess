import { readdir, readFile } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const ignored=new Set(['node_modules','.next','.git','.gradle','build','.idea','.accessloop','out']);
const forbidden=/(?:^|\/)(?:\.env(?!\.example$)(?:\..*)?|id_(?:rsa|ed25519)|local\.properties|credentials\.json|service.account[^/]*\.json|[^/]+\.(?:jks|keystore|p12|pfx|pem))$/i;
const textFiles=/\.(?:ts|tsx|js|mjs|json|md|gradle|properties|ya?ml|xml|sh|bat|txt|css|html|svg)$/i;
const patterns=[
 ['private key',/-----BEGIN [A-Z ]*PRIVATE KEY-----/],
 ['Hindsight API key',/\bhsk_[a-zA-Z0-9_-]{20,}\b/],
 ['Google client secret',/\bGOCSPX-[a-zA-Z0-9_-]{18,}\b/],
 ['Resend API key',/\bre_[a-zA-Z0-9]{6,}_[a-zA-Z0-9]{14,}\b/],
 ['GitHub credential',/\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b/],
 ['AWS access key identifier',/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
];
const findings=[];
async function walk(dir){
 for(const file of await readdir(dir,{withFileTypes:true})){
  const path=join(dir,file.name);
  const name=relative(root,path).split(sep).join('/');
  if(file.isDirectory()){if(!ignored.has(file.name))await walk(path);continue;}
  if(file.isSymbolicLink()){if(!ignored.has(file.name))findings.push(name+': unexpected symbolic link');continue;}
  if(forbidden.test(name)){findings.push(name+': must not appear in a release');continue;}
  if(name===relative(root,fileURLToPath(import.meta.url)).split(sep).join('/'))continue;
  if(!textFiles.test(name)&&file.name!=='.env.example')continue;
  const source=await readFile(path,'utf8');
  for(const [label,pattern] of patterns)if(pattern.test(source))findings.push(name+': '+label);
 }
}
await walk(root);
if(findings.length){
 console.error('Release check blocked. No secret values printed.\n'+findings.join('\n'));
 process.exitCode=1;
}else console.log('Release source check passed: no private configuration files or recognized credential patterns.');

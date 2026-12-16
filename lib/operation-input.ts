const shapes={
 config:{}, state:{event:'s'}, login:{email:'s'}, logout:{event:'s'},
 venue:{event:'s',name:'s',city:'s'}, event:{event:'s',name:'s',venue:'s',date:'s',time:'s',end:'s'},
 import:{event:'s',csv:'s'}, zone:{event:'s',zone:'s'}, slots:{event:'s',count:'n'},
 invite:{event:'s',email:'s',zone:'s',start:'s',end:'s'}, mail:{event:'s',invite:'s'},
 accept:{event:'s',invite:'s'}, decline:{event:'s',invite:'s'}, done:{event:'s',task:'s'},
 report:{event:'s',observation:'s'}, verify:{event:'s',issue:'s',finding:'s'}, checklist:{event:'s',memory:'b'},
} as const;
export function validOperation(data:unknown):data is {action:keyof typeof shapes}&Record<string,unknown>{
 if(!data||typeof data!=='object'||Array.isArray(data))return false;
 const record=data as Record<string,unknown>;
 if(typeof record.action!=='string'||!Object.hasOwn(shapes,record.action))return false;
 const shape=shapes[record.action as keyof typeof shapes] as Record<string,string>;
 for(const [key,value] of Object.entries(record)){
  if(key==='action')continue;
  if(!Object.hasOwn(shape,key))return false;
  if(shape[key]==='s'&&typeof value==='string')continue;
  if(shape[key]==='b'&&typeof value==='boolean')continue;
  if(shape[key]==='n'&&((typeof value==='number'&&Number.isInteger(value))||(typeof value==='string'&&/^\d{1,2}$/.test(value))))continue;
  return false;
 }
 return true;
}

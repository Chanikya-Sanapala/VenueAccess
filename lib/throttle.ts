const counters=new Map<string,{until:number;used:number}>();
export function allowed(key:string,max:number,ms=60000){
 const now=Date.now();let slot=counters.get(key);
 if(!slot||slot.until<=now){
  if(counters.size>1200){for(const [id,v] of counters){if(v.until<=now)counters.delete(id);}if(counters.size>1200)return false;}
  slot={until:now+ms,used:0};counters.set(key,slot);
 }
 if(slot.used>=max)return false;slot.used++;return true;
}

export function DoorMark({className='brand-icon'}:{className?:string}){
 return <span className={className} aria-hidden="true"><svg viewBox="0 0 48 48" fill="none">
  <path d="M7.5 11.5c2.4-1.9 5.2-.7 6.5 2.3l9.1 21.6c.7 1.6 2.1 1.4 3-.1L36.3 16a2.1 2.1 0 0 1 3.9.6l4.2 18.8" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"/>
  <path d="M29.1 28.8c3.4-2.2 7.6-2.6 11.8-1.2" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"/>
 </svg></span>;
}

export function NavGlyph({name}:{name:string}){
 const paths:Record<string,string>={
  events:'M5 6.5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-10a2 2 0 0 1 2-2Zm2-3v5m10-5v5m-14 3h18',
  team:'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8.5-.5a2.5 2.5 0 1 0 0-5m-14 14v-2a3.5 3.5 0 0 1 3.5-3.5h4a3.5 3.5 0 0 1 3.5 3.5v2m2.5-5.5h1.5a3.5 3.5 0 0 1 3.5 3.5v2',
  issues:'M12 3 21 19H3L12 3Zm0 6v4.5m0 2.8v.2',
  checklist:'M8 3.5h8m-8 1h-2a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-12a2 2 0 0 0-2-2h-2m-7 8 2 2 4-4',
  invites:'M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Zm0 1 8 6 8-6'
 };
 return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]??paths.events}/></svg>;
}

'use client';
import { useState, type FormEvent } from 'react';

const locations={harbor:'Harbor Conference Center',cedar:'Cedar Events Hall'};
type Venue=keyof typeof locations;
type When={venue:Venue;date:string;time:string};
type Evidence={id:string;date:string;time:string;issue:string;finding:string};
type Result={mode:string; memory:boolean; learnedCount:number; event:When; tasks:{title:string;owner:string;reason:string;source?:Evidence}[]; different:Evidence[]};
const start:When={venue:'harbor',date:'2026-12-19',time:'09:00'};
const later:When={...start,date:'2026-12-26'};
const demoEvents:{name:string;when:When;label:string}[]=[
  {name:'Community conference',when:start,label:'Dec 19 · 9:00 AM'},
  {name:'Winter showcase',when:{...start,venue:'cedar'},label:'Dec 19 · 9:00 AM'},
  {name:'Volunteer training day',when:later,label:'Dec 26 · 9:00 AM'},
];
const history={...start,time:'08:30',issue:'The east entrance was locked before the Saturday conference.',finding:'The venue lead confirmed the staffed north entrance was open and step-free.',confirmed:false};

async function post(endpoint:string, data:unknown){
  const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const result=await r.json();
  if(!r.ok) throw new Error(result.error || 'The request failed.');
  return result;
}
function Fields({value,onChange,label}:{value:When;onChange:(when:When)=>void;label:string}){
  return <div className="fields" role="group" aria-label={label}>
    <label className="wide">Venue<select value={value.venue} onChange={e=>onChange({...value,venue:e.target.value as Venue})}>
      {Object.entries(locations).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
    <label>Date<input type="date" required value={value.date} onChange={e=>onChange({...value,date:e.target.value})}/></label>
    <label>Local time<input type="time" required value={value.time} onChange={e=>onChange({...value,time:e.target.value})}/></label>
  </div>;
}
export default function Home(){
  const [incident,setIncident]=useState(history);
  const [event,setEvent]=useState<When>(later);
  const [memory,setMemory]=useState(true);
  function pickEvent(when:When){setEvent(when);setResult(null);setError('');}
  const [saved,setSaved]=useState('');
  const [error,setError]=useState('');
  const [result,setResult]=useState<Result|null>(null);
  const [busy,setBusy]=useState('');
  async function save(e:FormEvent){
    e.preventDefault();setBusy('retain');setSaved('');setError('');
    try { const r=await post('/api/incidents',incident);setSaved((r.mode==='hindsight'?'Saved to Hindsight':'Saved to local demo memory')+' · '+r.id.slice(0,8)); }
    catch(err){setError((err as Error).message)} finally{setBusy('')}
  }
  async function generate(e:FormEvent){
    e.preventDefault();setBusy('checklist');setError('');setResult(null);
    try { setResult(await post('/api/checklist',{...event,memory})); }
    catch(err){setError((err as Error).message)} finally{setBusy('')}
  }
  return <main>
    <header className="mast">
      <span className="mast-brand signature-brand">Venue Access<span className="mast-subtitle">Venue operations</span></span>
      <a className="badge" href="/operations">Event operations</a>
    </header>
    <section className="hero">
      <div><span className="eyebrow">EVENT ACCESSIBILITY</span><h1>Make the next event more accessible.</h1><p>Record what staff verified. Use that history to decide what to check before doors open.</p></div>

    </section>
    <section className="calendar" aria-labelledby="calendar">
      <div className="eyebrow">Demo calendar · December 2026</div>
      <h2 id="calendar">Choose an event</h2>
      <div className="events">{demoEvents.map(({name,when,label})=><button disabled={!!busy} type="button" key={name} aria-pressed={event.venue===when.venue&&event.date===when.date&&event.time===when.time} onClick={()=>pickEvent(when)}>
        <strong>{name}</strong><span>{locations[when.venue]} · {label}</span>
      </button>)}</div>
    </section>
    <div className="hint"><span className="hint-icon" aria-hidden="true">i</span><span><strong>Try the demo:</strong> Generate with memory off, save the sample incident, then generate with memory on. Try Tuesday or the other venue to see what changes.</span></div>
    <div className="grid">
      <form onSubmit={save} className="panel">
        <div className="eyebrow">01 / RETAIN</div><h2>Log a confirmed incident</h2><p className="muted">Sample venue data is prefilled. Don’t enter attendee names or medical information.</p>
        <Fields label="Incident details" value={incident} onChange={when=>setIncident({...incident,...when})}/>
        <label>What did staff observe?<textarea required minLength={8} maxLength={400} value={incident.issue} onChange={e=>setIncident({...incident,issue:e.target.value})}/></label>
        <label>What outcome did staff confirm?<textarea required minLength={8} maxLength={400} value={incident.finding} onChange={e=>setIncident({...incident,finding:e.target.value})}/></label>
        <label className="check"><span>Staff checked this outcome.</span><input type="checkbox" required checked={incident.confirmed} onChange={e=>setIncident({...incident,confirmed:e.target.checked})}/></label>
        <button type="submit" disabled={!!busy}>{busy==='retain'?'Saving…':'Save incident'}</button>
        {saved && <p role="status" className="saved">{saved}</p>}
      </form>
      <form onSubmit={generate} className="panel">
        <div className="eyebrow">02 / RECALL & REFLECT</div><h2>Plan the next event</h2><p className="muted">Compare the same event with and without previous venue observations.</p>
        <div className="scenarios" aria-label="Example scenarios">
          <button type="button" aria-pressed={event.venue===later.venue&&event.date===later.date} disabled={!!busy} onClick={()=>pickEvent(later)}>Next Saturday</button>
          <button type="button" aria-pressed={event.venue===later.venue&&event.date==='2026-12-29'} disabled={!!busy} onClick={()=>pickEvent({...later,date:'2026-12-29'})}>Tuesday</button>
          <button type="button" aria-pressed={event.venue==='cedar'&&event.date===later.date} disabled={!!busy} onClick={()=>pickEvent({...later,venue:'cedar'})}>Other venue</button>
        </div>
        <Fields label="Next event details" value={event} onChange={pickEvent}/>
        <label className="check"><span>Use venue memory</span><input type="checkbox" role="switch" checked={memory} onChange={e=>setMemory(e.target.checked)}/></label>
        <button type="submit" disabled={!!busy}>{busy==='checklist'?'Generating…':'Generate checklist'}</button>
        <p className="muted footnote">Past observations never substitute for a day-of access check.</p>
      </form>
    </div>
    {error && <p className="error" role="alert">{error}</p>}
    {result && <section className="panel results" aria-live="polite">
      <div className="eyebrow">03 / STAFF CHECKLIST</div>
      <h2>{locations[result.event.venue]}</h2>
      <p className="muted">{result.event.date} at {result.event.time} · {result.mode==='hindsight'?'Hindsight':'Local demo adapter'} · {result.memory?'Memory on':'Memory off'} · {result.learnedCount} {result.learnedCount===1?'check':'checks'} from history</p>
      <ol>{result.tasks.map((task,i)=><li className={task.source?'historical':undefined} key={task.source?.id||i}>
        <span className="task-label">{task.source?'HISTORICAL CHECK':'STANDARD CHECK'} / {task.owner}</span>
        <h3>{task.title}</h3><p>{task.reason}</p>
        {task.source&&<details><summary>Access Replay · View source report · {task.source.id.slice(0,8)}</summary>
          <p><strong>Last time:</strong> {task.source.issue}</p>
          <p><strong>What worked:</strong> {task.source.finding}</p>
          <p><strong>Today:</strong> Verify current conditions before briefing guests. The prior workaround is not guaranteed.</p>
          <p><small>Verified report · {task.source.date} at {task.source.time}</small></p></details>}
      </li>)}</ol>
      {result.different.length>0&&<details className="scope"><summary>Why {result.different.length===1?'one report was':result.different.length+' reports were'} not applied</summary>
        <p>Past conditions were from another day type or shift. Verify current access instead of copying the old workaround.</p>
        {result.different.map(x=><p key={x.id}>{x.date} at {x.time}: {x.issue}</p>)}
      </details>}
    </section>}
    <footer>VenueAccess · Demonstration data · Not an accessibility certification or route guarantee</footer>
  </main>;
}

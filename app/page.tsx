import Link from 'next/link';
import {Opening} from './opening';
export const dynamic='force-dynamic';
export default function Landing(){
 const live=process.env.ACCESSLOOP_AUTH==='google';
 return <main className="entry-shell hello-opening">
   <Opening />
 
   <div className="lighting" aria-hidden="true"><i/><i/><i/></div>
   <section className="entry-glass" id="workspace-entry" tabIndex={-1} aria-labelledby="wordmark">
    <span aria-hidden="true" className="entry-lens"/>

    <div className="hero-reveal-text"><p className="eyebrow">EVENT ACCESSIBILITY</p>
    <div className="opening-title-mask"><h1 id="wordmark">Venue Access</h1></div>
    <p className="entry-copy">Every event teaches the next one.</p>
    <div className="entry-actions">
     {live?<a className="primary-pill" href="/api/google"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285f4" d="M22 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.6a4.8 4.8 0 0 1-2.1 3.1v2.6h3.4c2-1.8 3.1-4.5 3.1-7.6Z"/><path fill="#34a853" d="M12 22c2.8 0 5.2-.9 6.9-2.4l-3.4-2.6c-.9.6-2.1 1-3.5 1-2.7 0-5-1.9-5.8-4.3H2.7v2.7A10 10 0 0 0 12 22Z"/><path fill="#fbbc05" d="M6.2 13.7a6 6 0 0 1 0-3.4V7.6H2.7a10 10 0 0 0 0 8.8l3.5-2.7Z"/><path fill="#ea4335" d="M12 6c1.5 0 2.9.5 3.9 1.5l2.9-2.9A9.5 9.5 0 0 0 12 2a10 10 0 0 0-9.3 5.6l3.5 2.7A6 6 0 0 1 12 6Z"/></svg>Continue with Google</a>:<><Link className="primary-pill" href="/operations">Open local workspace</Link><Link className="entry-secondary" href="/walkthrough">Try the memory walkthrough</Link></>}
    </div>
    <p className="entry-footnote">{live?'Use the Google account listed on your invitation.':'Local mode · Real sign-in is enabled through server settings.'}</p></div>
   </section>
 </main>;
}

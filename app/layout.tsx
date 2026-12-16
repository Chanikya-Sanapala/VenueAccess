import type {Metadata} from 'next';
import './style.css';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Venue Access · Event accessibility',description:'Turn staff-confirmed venue feedback into better event checklists.',robots:{index:false,follow:false}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}

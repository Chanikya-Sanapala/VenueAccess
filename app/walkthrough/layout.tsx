import { notFound } from 'next/navigation';
export const dynamic='force-dynamic';
export default function WalkthroughLayout({children}:{children:React.ReactNode}){
 if(process.env.ACCESSLOOP_AUTH==='google')notFound();
 return children;
}

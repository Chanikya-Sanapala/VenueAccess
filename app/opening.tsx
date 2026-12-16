'use client';
import {useEffect,useState} from 'react';
import {HandwrittenName} from './handwritten-name';

export function Opening(){
  const [skipped,skip]=useState(false);
  useEffect(()=>{
    const stop=(e: KeyboardEvent)=>{if(e.key==='Escape'||e.key==='Tab')skip(true);};
    window.addEventListener('keydown',stop);
    return ()=>window.removeEventListener('keydown',stop);
  },[]);
  return <>
    {skipped&&<span className="opening-skipped" hidden/>}
    {!skipped&&<div className="opening-film" aria-hidden="true"/>}
    {!skipped&&<div className="opening-veil" aria-hidden="true">
      <span className="signature-trace"><HandwrittenName /></span>
    </div>}
    {!skipped&&<a className="opening-skip" href="#workspace-entry" onClick={()=>skip(true)}>Skip introduction</a>}
  </>;
}

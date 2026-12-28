import React from 'react'
export default function Icon({name,size=24,...props}) {
 const paths={
 sword:<><path d="M19 3 21 5 9 17 7 15Z" fill="currentColor" stroke="none"/><path d="m4 14 6 6M8 16l-5 5M3 21l-1 1"/></>,
 staff:<><path d="m4 22 10-14M15 2l5 5-5 6-5-5zM11 3l-2 3m12 6 2-1"/><path d="M15 5v5m-2.5-2.5h5"/></>,
 sigil:<><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6"/><path d="m12 3 8 14H4zM12 1v2m0 18v2M1 12h2m18 0h2"/></>,
 book:<><path d="M12 5C8 2 4 3 2 4v16c4-2 7-1 10 1 3-2 6-3 10-1V4c-4-1-7-2-10 1Z"/><path d="M12 5v16m-7-12 4 .7m6 0 4-1"/></>,
 map:<><path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16"/></>,
 party:<><circle cx="8" cy="7" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2 20v-2a6 6 0 0 1 12 0v2m1-5a5 5 0 0 1 7 4v1"/></>,
 plus:<path d="M12 5v14M5 12h14"/>,chevron:<path d="m9 6 6 6-6 6"/>,save:<><path d="M5 3h12l4 4v14H3V3z"/><path d="M8 3v6h8V3M7 21v-8h10v8"/></>,
 spark:<><path d="M12 2 15 9 22 12 15 15 12 22 9 15 2 12 9 9z"/></>,
 }
 return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]??paths.sigil}</svg>
}

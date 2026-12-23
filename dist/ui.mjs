const icons={
 upload:'M12 16V3m-5 5 5-5 5 5M4 14v5q0 2 2 2h12q2 0 2-2v-5',
 plus:'M5 12h14M12 5v14',search:'M20 20l-5-5 M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5M20 20l-1.5-1.5M4 20l1.5-1.5M20 4l-1.5 1.5',
 moon:'M20 14A9 9 0 0 1 10 4a8.5 8.5 0 1 0 10 10Z',
 help:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0 M9 9a3 3 0 1 1 5 2.3c-1 .8-2 1-2 2.7M12 17h.01',
 close:'M6 6l12 12M18 6 6 18',check:'M4 12l5 5L20 6',clock:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M12 6v6l4 2',
 down:'M6 9l6 6 6-6',info:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M12 11v6M12 7h.01',
 more:'M4 12h.1m7.9 0h.1m7.9 0h.1', link:'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',edit:'M14 5l5 5M4 20l5-1L21 7l-4-4L5 15z',
 trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 redo:'M4 4v6h6M4 10a8 8 0 1 1 1 7',copy:'M9 8h11v13H9zM5 16H3V3h11v2',
 box:'M4 4h16v16H4zM4 10h16M10 10v10',download:'M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5',
 book:'M12 5Q7 2 2 4v15q5-2 10 1 5-3 10-1V4Q17 2 12 5v15',
 flag:'M5 21V4q4-2 7 0t8 0v10q-4 2-8 0t-7 0',
 ticket:'M2 5h20v4a3 3 0 0 0 0 6v4H2v-4a3 3 0 0 0 0-6zM15 6v2m0 3v2m0 3v2'
}
export const icon=(type)=>`<svg aria-hidden="true" class="glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${type==='more'?3.5:1.8}"><path d="${icons[type]}"/></svg>`
export const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))
export const count=(n,noun)=>n+' '+noun+(n===1?'':'s')
export const link=(href,text)=>`<a class="ext" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${icon('link')}${esc(text)}</a>`
export const date=n=>new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric'}).format(n)
export function tickets(remaining){
  const bands=[4,2,3,1,4,1,2,2,3,4,2,1,4,3,2,2,1,2,4,2,1,2,1,2,2,2,4,1,3]
  const stub=(rank,x,y,angle,fill)=>{
    const spent=rank>remaining
    const number=String(rank===3&&remaining>3?remaining:rank).padStart(2,'0')
    return `<g transform="translate(${x} ${y}) rotate(${angle} 79 43)" filter="url(#shadow)">
    <path d="M8 0H154Q162 0 162 8V33A10 10 0 0 0 162 53V78Q162 86 154 86H8Q0 86 0 78V53A10 10 0 0 0 0 33V8Q0 0 8 0Z" fill="${spent?'#73948c':fill}"/>
    <g opacity=".16" stroke="#072E26" fill="none">${Array.from({length:17},(_,j)=>`<path d="M${14+j*4} 85Q${90-j} 40 ${56+j*3} 1"/>`).join('')}</g>
    <path d="M120 0V86" stroke="#123930" stroke-dasharray="4 3" opacity=".65"/>
    <g fill="#12352c">${bands.map((w,i)=>`<rect x="130" y="${9+i*2.36}" width="19" height="${w*.5}"/>`).join('')}
    <text x="16" y="21" font-family="monospace" font-size="9.5" letter-spacing="2.6" font-weight="bold">${spent?'USED':'SLOT'}</text>
    <text x="14" y="68" font-family="Display, sans-serif" font-size="${number.length>2?34:49}" font-weight="bold" letter-spacing="-2">${number}</text>
    <circle cx="97" cy="58" r="11" stroke="#12352c" stroke-width="1.5" fill="none"/><path d="${spent?'M93 54l8 8m0-8-8 8':'M92 58l4 4 6-8'}" stroke="#12352c" fill="none" stroke-width="2"/></g></g>`
  }
  return `<svg class="tickets" viewBox="0 0 382 205" aria-hidden="true"><defs><filter id="shadow" x="-45%" y="-60%" width="200%" height="230%"><feDropShadow dx="-3" dy="7" stdDeviation="6" flood-color="#061711" flood-opacity=".38"/></filter></defs>
  ${stub(3,185,36,15,'#fcd184')}${stub(2,106,52,1,'#c4b4ff')}${stub(1,28,74,-13,'#a3f2c1')}</svg>`
}

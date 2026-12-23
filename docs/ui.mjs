const icons={
 layers:'M2 7l10-5 10 5-10 5L2 7Zm0 5 10 5 10-5M2 17l10 5 10-5',
 rows:'M3 4h18v4H3zM3 12h18M3 16h18M3 20h18',
 distinct:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 17l2.5 2.5L22 14',
 sent:'M3 11l18-8-8 18-2-8zM11 13 21 3',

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
}
export const icon=(type)=>`<svg aria-hidden="true" class="glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${type==='more'?3.5:1.8}"><path d="${icons[type]}"/></svg>`
export const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))
export const count=(n,noun)=>n+' '+noun+(n===1?'':'s')
export const link=(href,text)=>`<a class="ext" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${icon('link')}${esc(text)}</a>`
export const date=n=>new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric'}).format(n)
// Draw one thread per distinct entry, merging choices that share capacity.
// For very long lists, sample the threads and keep the exact counts in text.
export function flowChart(report){
  const {slots,total}=report
  if(!total)return ''
  const samples=Math.min(56,total)
  const outputs=Math.min(14,slots)
  const dense=slots>outputs||total>samples
  const all=[],portsByGroup=[]
  for(const [i,g] of report.groups.entries()){
    const available=g.projects.filter(p=>!p.applied&&!p.review&&!g.closed).length
    const offset=portsByGroup.length
    for(let k=0;k<g.total;k++){
      const route=k<available&&g.remaining ? offset+Math.floor(k*g.remaining/available) : -1
      all.push({group:i,route})
    }
    for(let j=0;j<g.remaining;j++)portsByGroup.push(i)
  }
  const y=(i,n,step)=>76+(i-(n-1)/2)*Math.min(step,134/Math.max(n-1,1))
  const terminal=k=>y(k,outputs,42)
  const traces=[]
  for(let j=0;j<samples;j++){
    const a=all[Math.round(j*(total-1)/Math.max(1,samples-1))]
    const top=y(j,samples,24), to=a.route<0?-1:Math.round(a.route*(outputs-1)/Math.max(1,slots-1))
    const end=to<0?top:terminal(to)
    const color=to<0?'var(--muted-line)':'var(--tone'+(a.group%4)+')'
    const w=to<0?1:samples<12?2:1.35
    const curve=to<0
      ? 'M12 '+top+' H188'
      : 'M12 '+top+' C146 '+top+' 177 '+end+' 303 '+end+' H365'
    traces.push('<g data-flow="'+a.group+'" stroke="'+color+'"><path d="'+curve+'" stroke-width="'+w+'" opacity="'+(to<0?.58:samples<12?.95:.74)+'"/><circle cx="9" cy="'+top+'" r="'+(samples>42?0.7:samples>25?1.1:1.9)+'" fill="'+color+'" stroke="none"/></g>')
  }
  const ports=Array.from({length:outputs},(_,i)=>{
    const group=portsByGroup[Math.round(i*(slots-1)/Math.max(1,outputs-1))]
    return '<g data-flow="'+group+'" transform="translate(366 '+terminal(i)+')" fill="var(--tone'+(group%4)+')"><circle r="6.5" opacity=".18"/><circle r="3.5"/></g>'
  })
  return '<div class="flow" role="img" aria-label="'+count(total,'distinct project')+' with '+count(slots,'available slot')+(dense?', scaled diagram':'')+'"><svg viewBox="0 0 378 152" fill="none" aria-hidden="true" preserveAspectRatio="none">'+traces.join('')+ports.join('')+'</svg><div class="axis"><span>'+count(total,'project')+'</span>'+(dense?'<span>Scaled view</span>':'')+'<span>'+count(slots,'slot')+'</span></div></div>'
}

import {policies, program, safeURL, cleanURL, example, empty, analyse, parse, csv} from './engine.mjs'
import {esc as e, icon, link, flowChart, count, date} from './ui.mjs'

const $=id=>document.getElementById(id)
const dialog=$('modal')
const key='one-slot-left.v1'
let db={demo:true,dark:true,sample:example(),mine:empty()},saved=true
try{
  const old=JSON.parse(localStorage.getItem(key))
  if(old?.sample?.rows&&old?.mine?.rows)db=old
}catch{saved=false}
let report, filter='all', opened=new Set(), last, toastTimer
const current=()=>db.demo?db.sample:db.mine
document.querySelectorAll('[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i))
function save(){
  try{localStorage.setItem(key,JSON.stringify(db));saved=true}catch{saved=false}
}
function notice(text,undo=false){
  const toast=$('status')
  toast.innerHTML=e(text)+(undo?' <button data-act="undo">Undo</button>':'')
  toast.hidden=false
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>{toast.hidden=true},8000)
}
function change(action,text){
  last=structuredClone(db)
  action()
  save();render();notice(text,true)
}
function resetView(){
  filter='all';$('query').value='';opened.clear()
}
function render(){
  const ruleView=location.hash==='#rules'
  document.body.classList.toggle('light',!db.dark)
  $('theme').innerHTML=icon(db.dark?'sun':'moon')
  $('theme').title=db.dark?'Use light theme':'Use dark theme'
  $('planner').hidden=ruleView;$('rules').hidden=!ruleView
  for(const id of ['rules','planner']){
    const el=$(id+'Nav')
    const active=id===(ruleView?'rules':'planner')
    el.classList.toggle('active',active)
    if(active)el.setAttribute('aria-current','page')
    else el.removeAttribute('aria-current')
  }
  $('saveState').innerHTML=icon('lock')+(saved?'Saved on this device':'Browser storage unavailable. Export before leaving.')
  if(ruleView){showLibrary();return}
  report=analyse(current(),db.demo)
  const {slots,total,repeats,submitted,review,groups}=report
  $('sample').setAttribute('aria-pressed',db.demo)
  $('mine').setAttribute('aria-pressed',!db.demo)
  $('modeNote').textContent=db.demo?'Simulation with both programmes open':'Your projects and application history'
  const rows=current().rows.length
  const metrics=[['rows','Rows imported',rows],['copy','Duplicates',repeats],['distinct','Distinct entries',total],['sent','Applied',submitted]]
  $('summary').classList.toggle('blank',!rows)
  $('summary').innerHTML=rows?`
  <div class="metrics">${metrics.map(([symbol,label,n])=>`<div>${icon(symbol)}<span>${label}</span><b>${n}</b></div>`).join('')}</div>
  ${flowChart(report)}
  <div class="score"><div class="count"><b class="${slots>=1000?'long':''}">${slots}</b><span>application slot${slots===1?'':'s'} left</span></div>
  <button class="flat explain" data-act="breakdown">${icon('info')}How this is counted</button></div>`:''
  $('nGroups').textContent=groups.length
  $('filters').innerHTML=[['all','All',groups.length],['open','Available',groups.filter(g=>g.remaining).length],['review','Needs review',review],['applied','Applied',submitted]].map(([key,t,n])=>`<button class="tab" data-act="filter" data-value="${key}" aria-pressed="${filter===key}">${t}${key==='review'&&n?' ('+n+')':''}</button>`).join('')
  showGroups()
}
function showGroups(){
  const query=$('query').value.toLowerCase().trim()
  highlight(null)
  const html=report.groups.map((g,id)=>{
    const projects=g.projects.filter(p=>
      (filter==='all'||filter==='open'&&g.remaining&&!p.applied&&!p.review||filter==='review'&&p.review||filter==='applied'&&p.applied)
      &&[g.name,p.title,p.ref,p.url].some(s=>s?.toLowerCase().includes(query)))
    if(!projects.length)return ''
    const expanded=opened.has(g.id)||!!query||filter==='applied'||filter==='review'
    const badge=g.closed?'Closed':g.review&&!g.remaining?'Review':count(g.remaining,'slot')+' left'
    const summary=g.closed?'Archived cycle':g.kind==='cap'&&g.max===1?'Choose one project':g.label
    return `<article data-group="${id}" style="--group-color:var(--tone${id%4})">
    <button class="group" data-act="toggle" aria-expanded="${expanded}" aria-controls="details${id}">
      <span class="org"><strong>${e(g.name)}</strong>${g.repeats||g.review?`<span>${[g.repeats?count(g.repeats,'duplicate'):'',g.review?g.review+' to review':''].filter(Boolean).join(' · ')}</span>`:''}</span>
      <span class="projectsCount">${count(g.total,'project')}</span>
      <span class="ruleLabel">${e(summary)}</span>
      <span class="badge ${g.closed||!g.remaining?(g.review?'warn':'grey'):''}">${badge}</span>${icon('down')}
    </button>
    <div id="details${id}" class="details" ${expanded?'':'hidden'}>
    ${expanded?`<div class="why"><div><p>${g.closed?'Closed programmes add zero slots. ':''}${e(g.note)}${g.next?' Next slot expected '+date(g.next)+'.':''}</p>
    ${g.source?link(g.source,g.manual?'Your source':'Official rule'):''}
    ${g.repeats?' <button class="flat small" data-act="duplicates">'+icon('copy')+'View repeats</button>':''}</div>
    ${g.id.startsWith('other:')?'<button class="secondary small" data-act="rule">'+(g.manual?'Edit rule':'Set rule')+'</button>':''}</div>
    <div class="projects">${projects.map(p=>projectRow(g,p)).join('')}</div>`:''}</div></article>`
  }).join('')
  const heading='<div class="cols" aria-hidden="true"><span>Programme</span><span>Projects</span><span>Application rule</span><span>Available</span></div>'
  $('programmes').innerHTML=html?heading+html:`<div class="empty">${icon(report.total?'search':'box')}<h3>${report.total?'No matching projects':'Start your own list'}</h3>
  <p>${report.total?'Try a different filter or project name.':'Paste rows from a spreadsheet, upload a CSV or add one project at a time.'}</p>
  ${report.total?'<button data-act="resetView" class="secondary">Show all</button>':'<button data-act="import" class="primary">Import list</button>'}</div>`
}
// The table doubles as a legend for the flow diagram.
function highlight(row){
  const id=row?.dataset.group
  for(const line of $('summary').querySelectorAll('[data-flow]')){
    line.classList.toggle('dimmed',id!==undefined && line.dataset.flow!==id)
  }
}
for(const event of ['pointerover','focusin']){
  $('programmes').addEventListener(event,ev=>{
    const row=ev.target.closest('article')
    if(row&&!row.contains(ev.relatedTarget))highlight(row)
  })
}
for(const event of ['pointerout','focusout']){
  $('programmes').addEventListener(event,ev=>{
    const row=ev.target.closest('article')
    if(row&&!row.contains(ev.relatedTarget))highlight(null)
  })
}
function projectRow(g,p){
  const info=p.ambiguous?'Shared link · add a specific ID':p.unknown?'Add a project ID or specific URL':p.ref||p.url
  const applied=p.applied
  const extra=g.kind==='rolling'&&p.logged?(applied?' · Same job from '+date(p.waitUntil):' · Last applied '+date(p.when)):''
  const canApply=!p.review&&!g.closed&&g.remaining>0
  return `<div class="project" data-index="${p.indices[0]}"><div class="title"><strong>${e(p.title)}</strong>
  <span>${e(info)}${p.indices.length>1?' · '+count(p.indices.length,'row'):''}${extra}</span>
  ${p.url?link(p.url,'Project page'):''}</div>
  ${applied?`<button class="logged small" data-act="log" title="Remove this application">${icon('check')}Applied · Undo</button>`:
    canApply?'<button class="secondary small" data-act="log">Mark applied</button>':
    `<span class="quiet">${p.review?'Needs review':g.closed?'Closed':'Limit reached'}</span>`}
  ${!db.demo?`<button class="icon" data-act="edit" aria-label="Edit ${e(p.title)}">${icon('edit')}</button>`:''}</div>`
}
function showLibrary(){
  $('rules').innerHTML=`<div class="heading"><h1>Rule library</h1><a class="secondary" href="#planner">Back to planner</a></div>
  <p class="lede">Check the official limits for each programme. Confirm deadlines and eligibility separately.</p>
  <div class="library">${policies.map((p,i)=>`<article style="--group-color:var(--tone${i%4})"><div class="row"><span class="libstatus">${p.archived?'Archived cycle':'Last checked 23 Dec 2026'}</span></div>
    <h2>${e(p.name)}</h2><strong>${p.label}</strong><p>${p.note}</p>${link(p.source,'Read official rule')}</article>`).join('')}</div>
  <p class="note">Archived programmes contribute zero slots in My list. For another programme, include its cycle in the name, then set a rule after reviewing the source.</p>`
}
function modal(title,body,action,submit='Save'){
  dialog.innerHTML=`<div class="modalHead"><h2 id="modalTitle">${e(title)}</h2><button class="icon" aria-label="Close" data-act="close">${icon('close')}</button></div>
    <form id="form">${body}<div role="alert" id="error"></div><div class="formActions">${action?'<button type="button" class="flat" data-act="close">Cancel</button>':''}
    <button class="primary" type="submit">${action?e(submit):'Done'}</button></div></form>`
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
  $('form').onsubmit=ev=>{
    ev.preventDefault()
    try{if(action)action(new FormData(ev.target));dialog.close()}catch(err){$('error').textContent=err.message}
  }
}
function breakdown(){
  modal('Your application count',`<p>Count each distinct project once within its programme. Subtract submitted applications, then apply the programme’s remaining limit.</p>
  ${report.groups.map(g=>`<div class="line"><div><strong>${e(g.name)}</strong><p>${g.total} distinct · ${g.submitted} applied · ${g.review} to review</p><span>${g.closed?'Closed':e(g.label)}</span></div><b>${g.remaining}</b></div>`).join('')}
  <div class="line"><strong>Slots left</strong><b>${report.slots}</b></div>
  <p>${db.demo?'This sample assumes both programmes are open. Titles and IDs include illustrative examples. ':''}A grey line stops where a project has no available slot. Large lists use a scaled diagram. Verify eligibility and dates separately.</p>`)
}
function help(){
  modal('How it works',`<h3>Try the sample</h3><p>Open KAUST VSRP and mark one project applied. The 34 other options remain visible, but the programme now has zero slots left. Undo restores your choice.</p>
  <h3>Bring your own list</h3><p>Import a CSV or paste table rows into My list. Use a unique project ID or direct project URL. Repeated identifiers within the same programme count once. Use the same ID format across imports.</p>
  <h3>Check the rules</h3><p>Open a programme to read its official rule. For an unknown programme, confirm a rule yourself. Keep different cycles separate. Closed programmes and unverified items add no slots.</p>
  <h3>Keep your history current</h3><p>Mark applied only records an application here. It never sends anything. Clear a completed KAUST application when the programme confirms that you can apply again.</p>
  <p>Lists are saved in this browser on this device. Clearing site data removes them. Export a CSV from the list options before clearing.</p>`)
}
function importList(){
  modal('Import into My list',`<p>Paste rows from Excel or Google Sheets, or choose a CSV. Include the programme, project title, and an ID or project-specific URL.</p>
    <div class="row"><button type="button" class="secondary small" data-act="choose">${icon('upload')}Choose CSV</button>
    <button type="button" class="flat small" data-act="template">${icon('download')}CSV template</button></div>
    <input type="file" accept=".csv,.tsv,.txt" hidden id="file">
    <label>Spreadsheet rows<textarea id="rows" name="rows" rows="6" required placeholder="Programme,Project,ID&#10;KAUST VSRP,Ocean modelling,K-42&#10;KAUST VSRP,Reef mapping,K-43"></textarea></label>
    <div class="note">Rows are appended. The sample list stays separate. A shared application page cannot identify individual projects.</div>
    <p id="preview" aria-live="polite"></p>`,data=>{
      const rows=parse(data.get('rows'))
      if(rows.length+db.mine.rows.length>1000)throw Error('Your personal list can hold 1,000 rows.')
      change(()=>{db.demo=false;db.mine.rows.push(...rows);resetView();opened.add(program(rows[0].org).id);window.scrollTo(0,0)},count(rows.length,'row')+' imported')
    },'Import rows')
  $('rows').oninput=()=>{
    try{
      const rows=parse($('rows').value)
      const a=analyse({...db.mine,rows:[...db.mine.rows,...rows]})
      $('preview').textContent=count(rows.length,'row')+' to add. Your list will have '+count(a.slots,'slot')+' left and '+a.review+' entries to review.'
    }catch(err){$('preview').textContent=err.message}
  }
  $('file').onchange=async()=>{
    try{
      const file=$('file').files[0]
      if(!file)return
      if(file.size>500000)throw Error('Choose a CSV under 500 KB.')
      $('rows').value=await file.text();$('rows').oninput()
    }catch(err){$('error').textContent=err.message}
  }
}
function download(records,name){
  const url=URL.createObjectURL(new Blob(['\uFEFF'+csv(records)],{type:'text/csv;charset=utf-8'}))
  const a=document.createElement('a')
  a.href=url;a.download=name+'.csv';a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}

function editProject(i){
  const row=db.mine.rows[i]??{}
  modal(row.org?'Edit project':'Add to My list',`<label>Programme and cycle<input list="programs" name="org" required maxlength="120" placeholder="e.g. KAUST VSRP" value="${e(row.org)}"></label>
    <datalist id="programs">${[...new Set([...policies.filter(p=>!p.archived).map(p=>p.name),...db.mine.rows.map(r=>r.org)])].map(t=>`<option value="${e(t)}"></option>`).join('')}</datalist>
    <label>Project title<input name="title" required maxlength="240" value="${e(row.title)}"></label>
    <label>Project ID<input name="ref" maxlength="150" value="${e(row.ref)}" placeholder="e.g. K-23"></label>
    <label>Project URL<input name="url" maxlength="2000" type="url" value="${e(row.url)}" placeholder="https://"></label>
    <div class="note">Use a stable ID or a direct project URL. Changing either identifier may remove its application record.</div>
    ${row.org?`<button class="danger flat" type="button" data-act="remove" data-value="${i}">${icon('trash')}Remove row</button>`:''}`,data=>{
      const item=Object.fromEntries([...data].map(([k,v])=>[k,v.trim()]))
      if(!item.org||!item.title)throw Error('Enter a programme and project title.')
      if(!item.ref&&!item.url)throw Error('Add an ID or a direct URL. You can give each project a short unique ID.')
      if(item.url&&!safeURL(item.url))throw Error('Enter a full HTTP or HTTPS link.')
      if(!row.org&&db.mine.rows.length>=1000)throw Error('Your list can hold 1,000 rows.')
      change(()=>{
        if(row.org)db.mine.rows[i]=item
        else db.mine.rows.push(item)
        db.demo=false;cleanHistory();resetView();opened.add(program(item.org).id)
      },row.org?'Project updated':'Project added')
  },row.org?'Save changes':'Add project')
}
function cleanHistory(){
  const valid=new Set(analyse(db.mine).groups.flatMap(g=>g.projects.flatMap(p=>[...p.historyKeys])))
  for(const key in db.mine.history)if(!valid.has(key))delete db.mine.history[key]
}
function editRule(g){
  modal('Set programme rule',`<p>${e(g.name)} · This choice affects every project under that programme name. Verify its current cycle first.</p>
  <label>Application rule<select name="kind" id="kind">${[['review','Unknown · keep in review'],['each','Separate application per project'],['cap','Maximum number of applications'],['closed','Closed for applications']].map(([v,t])=>`<option value="${v}" ${v===g.kind?'selected':''}>${t}</option>`).join('')}</select></label>
  <label id="cap">Maximum applications<input type="number" min="1" max="1000" name="max" value="${g.max??1}"></label>
  <label>Official rule URL (optional)<input type="url" name="source" maxlength="2000" value="${e(g.source)}" placeholder="https://"></label>
  <p class="note">Your rule will be labelled as personal. Use a selection limit only if the source also limits applications.</p>`,data=>{
    const kind=data.get('kind'),max=Number(data.get('max')),source=data.get('source').trim()
    if(source&&!safeURL(source))throw Error('Enter a valid HTTP or HTTPS source.')
    if(kind==='cap'&&(!Number.isInteger(max)||max<1))throw Error('Use a whole number from 1 to 1,000.')
    const label=kind==='cap'?'Up to '+max:kind==='each'?'One per project':'Closed'
    change(()=>{
      if(kind==='review')delete db.mine.custom[g.id]
      else db.mine.custom[g.id]={kind,max,label,manual:true,source,note:'Personal rule · '+label+'. Check for updates before applying.'}
      filter='all';opened.add(g.id)
    },'Rule updated')
  })
  $('kind').onchange=()=>$('cap').hidden=$('kind').value!=='cap'
  $('kind').onchange()
}
function log(g,p){
  const record=when=>change(()=>{
    for(const key of p.historyKeys)delete current().history[key]
    if(when!==null)current().history[p.key]=when
    opened.add(g.id)
  },when===null?'Application removed':'Application recorded on this device')
  if(p.applied)return record(null)
  if(g.kind!=='rolling')return record(Date.now())
  const now=new Date(),local=new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,16)
  modal('Record an application',`<p>${e(p.title)}</p>
   <label>When did you apply? <input required type="datetime-local" name="date" value="${local}" max="${local}"></label>
   <p>Use your local time. Include your full application history for accurate rolling limits. This replaces the last date recorded for this job.</p>`,data=>{
      const when=new Date(data.get('date')).getTime()
      if(!Number.isFinite(when)||when>Date.now())throw Error('Enter a date and time in the past.')
      record(when)
   },'Record application')
}
function options(){
  modal('List options',`<p>Export a snapshot of the ${db.demo?'sample':'personal'} list with IDs, source rules and application dates. Re-importing adds project rows only.</p>
    <button class="secondary" data-act="export" type="button">${icon('download')}Export CSV</button>
    <h3>${db.demo?'Restart the example':'Clear My list'}</h3>
    <p>${db.demo?'Restore the original 38 sample rows and clear sample activity.':'Remove your projects, rules and saved application history from this browser.'}</p>
    <button class="flat danger" data-act="clear" type="button">${icon('redo')}${db.demo?'Reset sample':'Clear personal list'}</button>`)
}
function exportList(){
  const list=[['Programme','Project','ID','URL','Rule','Source','Applied on','Status']]
  for(const g of report.groups)for(const p of g.projects)for(const [j,i] of p.indices.entries()){
    const r=current().rows[i]
    const status=j?'Duplicate':p.applied?'Applied':g.closed?'Closed':p.review?'Needs review':g.remaining?'Option':'Limit reached'
    list.push([r.org,r.title,r.ref,r.url,g.label,g.source??'',p.logged?new Date(p.when).toISOString():'',status])
  }
  download(list,'one-slot-left')
}
function duplicates(g){
  const lines=g.projects.filter(p=>p.indices.length>1).flatMap(p=>p.indices.map(i=>{
    const r=current().rows[i]
    return `<div class="line"><div><strong>${e(r.title)}</strong><p>Row ${i+1} · ${e(r.ref||cleanURL(r.url))}</p></div>${db.demo?'':`<button class="secondary small" type="button" data-act="correct" data-value="${i}">Edit</button>`}</div>`
  }))
  modal('Repeated entries',`<p>Matching project IDs or direct links share one application record within this programme. Edit a row if it should count separately.</p>${lines.join('')}`)
}
document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-act]')
  if(!b)return
  const group=b.closest('[data-group]'),item=b.closest('[data-index]')
  const g=group&&report.groups[Number(group.dataset.group)]
  const i=item&&Number(item.dataset.index)
  const val=b.dataset.value
  switch(b.dataset.act){
    case 'theme':db.dark=!db.dark;save();render();break
    case 'help':help();break
    case 'close':dialog.close();break
    case 'sample':case 'mine':db.demo=b.dataset.act==='sample';resetView();save();render();break
    case 'breakdown':breakdown();break
    case 'toggle':{
      if($('query').value||['applied','review'].includes(filter)){
        const target=$(b.getAttribute('aria-controls'));target.hidden=!target.hidden
        b.setAttribute('aria-expanded',!target.hidden)
        break
      }
      if(opened.has(g.id))opened.delete(g.id);else opened.add(g.id)
      showGroups()
      document.querySelector('[data-group="'+group.dataset.group+'"] .group')?.focus({preventScroll:true})
      break
    }
    case 'filter':filter=val;render();break
    case 'resetView':resetView();render();break
    case 'log':log(g,g.projects.find(p=>p.indices[0]===i));break
    case 'undo':if(last){db=last;last=null;resetView();save();render();notice('Change undone')}break
    case 'add':editProject(-1);break
    case 'rule':editRule(g);break
    case 'edit':editProject(i);break
    case 'duplicates':duplicates(g);break
    case 'correct':editProject(Number(val));break
    case 'remove':dialog.close();change(()=>{db.mine.rows.splice(Number(val),1);cleanHistory()},'Row removed');break
    case 'import':importList();break
    case 'choose':$('file').click();break
    case 'template':download([['Programme','Project','ID','URL'],['KAUST VSRP','Ocean modelling','K-42',''],['KAUST VSRP','Reef mapping','K-43',''],['Example Summer 2027','Data engineering','DE-1','']],'internship-template');break
    case 'export':exportList();break
    case 'options':options();break
    case 'clear':modal('Confirm reset','<p>This will clear the current list and its application records. Your other list will stay intact.</p>',()=>{
       change(()=>{if(db.demo)db.sample=example();else db.mine=empty();resetView()},'List reset')
    },'Reset list');break
  }
})
$('query').oninput=showGroups
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0)})
document.addEventListener('keydown',event=>{
  if(dialog.open||$('planner').hidden||event.metaKey||event.ctrlKey||event.altKey)return
  if(event.key==='/'&&!event.target.matches('input,textarea,select')){
    event.preventDefault()
    $('query').focus()
  }
})

window.addEventListener('focus',()=>{if(!dialog.open&&report?.groups.some(g=>g.kind==='rolling'))render()})
window.addEventListener('storage',ev=>{
  if(ev.key!==key||!ev.newValue)return
  try{db=JSON.parse(ev.newValue);last=null;dialog.close();resetView();render();notice('List updated in another tab')}catch{}
})
render()

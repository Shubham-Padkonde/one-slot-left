// Rules describe how many applications are possible, never personal eligibility.
export const policies = [
  {id:'kaust', name:'KAUST VSRP', aliases:['KAUST','KAUST VSRP','KAUST Visiting Student Research Program'], kind:'cap', max:1,
   label:'One active application', source:'https://admissions.kaust.edu.sa/study/internships',
   note:'You can have one application at KAUST at a time. Choose a project and keep the others as alternatives.'},
  {id:'iitgn', name:'IIT Gandhinagar SRIP 2026', aliases:['IITGN SRIP 2026','IIT Gandhinagar SRIP 2026','SRIP IITGN 2026'],kind:'each', archived:true,
   label:'One per project',source:'https://srip.iitgn.ac.in/info/faq-2026/',
   note:'SRIP 2026 allowed separate applications for distinct projects. A repost of the same project adds no extra slot.'},
  {id:'iiitd', name:'IIIT-Delhi Summer 2026', aliases:['IIIT Delhi Summer 2026','IIITD Summer 2026','IIIT-Delhi Summer 2026'],kind:'cap',max:3,archived:true,
   label:'Up to three projects',source:'https://iiitd.ac.in/placement/summer-internships',
   note:'In summer 2026, students could apply to three projects at most. Check each new cycle for updated rules.'},
  {id:'google',name:'Google Careers',aliases:['Google Careers','Google'],kind:'rolling',max:3,
   label:'Three in 30 days',source:'https://support.google.com/googlecareers/answer/6095391?hl=en',
   note:'Up to three jobs per rolling 30 days. The same job has a separate 90-day wait. Log all recent applications, even those outside this shortlist. Dates are estimates.'}
]
const norm=s=>String(s??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase()
export function program(org){
  const p=policies.find(p=>p.aliases.some(a=>norm(a)===norm(org)))
  return p??{id:'other:'+norm(org),name:org.trim(),kind:'review',label:'Check the rule',note:'No verified policy for this programme. Set a rule after checking the official source.'}
}
export function safeURL(value){
  try{const url=new URL(value);return ['https:','http:'].includes(url.protocol)&&!url.username&&!url.password?url.href:''}catch{return ''}
}
export function cleanURL(value){
  if(!safeURL(value))return ''
  const url=new URL(value)
  for(const k of [...url.searchParams.keys()])if(/^(utm_|fbclid$|gclid$)/i.test(k))url.searchParams.delete(k)
  url.searchParams.sort()
  if(url.hostname==='admissions.kaust.edu.sa')url.pathname=url.pathname.replace('/internship/search/project/','/internship/search/')
  return url.href
}
export const example=()=>{
  const names=['Egocentric Video Understanding','Imagination Inspired Vision','Computer Graphics, Computer Vision, and Visualization',
    'Towards a Principled Understanding of Deep Learning','Autonomous Robot Navigation','Solar Forecasting','Arabic Speech Recognition',
    'Coral Reef Mapping','Efficient Neural Networks','Coastal Data Visualisation','Low Power Sensors','Climate Model Evaluation',
    'Computational Photography','Mobile Robotics','Computer Vision for Agriculture','3D Reconstruction','Human Motion Analysis',
    'Multilingual Search','Data Centre Scheduling','Urban Heat Mapping','Ocean Current Simulation','Smart Grid Planning','Sparse Matrix Methods',
    'Graph Representation Learning','Interactive Data Tools','Edge Computing','Rainfall Prediction','Text Classification','Satellite Image Segmentation',
    'Coastal Flood Mapping','Wind Energy Forecasting','Scientific Computing','Indoor Positioning','Traffic Flow Modelling','Cloud Cost Estimation']
  const rows=names.map((title,i)=>({org:'KAUST VSRP',title,ref:'K-'+String(i+1).padStart(2,'0'),url:''}))
  const first={org:'IITGN SRIP 2026',title:'Deep Image Restoration',ref:'IP0SR0000014',url:''}
  rows.push(first,{org:first.org,title:'Brain Computer Interface',ref:'IP0KPM0000013',url:''},{...first,title:'Deep Image Restoration (repost)'})
  return {rows,custom:{},history:{}}
}
export const empty=()=>({rows:[],history:{},custom:{}})
export const DAY=86400000
// Emitting one capacity per programme prevents adding mutually exclusive alternatives.
export function analyse(state,demo=false,now=Date.now()){
  const groups=new Map()
  // Pass 1. Index official IDs by programme and cleaned URL, before merging.
  // A single shared form may represent many different projects.
  const idsByURL=new Map()
  const rows=state.rows.map((row,index)=>{
    const p=program(row.org)
    const url=cleanURL(row.url)
    const ref=row.ref?.trim()
    const alias=JSON.stringify([p.id,'url:'+url])
    if(url&&ref){
      if(!idsByURL.has(alias))idsByURL.set(alias,new Set())
      idsByURL.get(alias).add(ref)
    }
    return {index,row,p,url,ref,alias}
  })
  // Pass 2. Only inherit an ID from a link with exactly one known match.
  for(const {index,row,p,url,ref,alias} of rows){
    const rule=state.custom[p.id]??p
    if(!groups.has(p.id))groups.set(p.id,{...p,...rule,projects:new Map()})
    const g=groups.get(p.id)
    const ids=idsByURL.get(alias)
    const matched=ref||(ids?.size===1?[...ids][0]:'')
    const ambiguous=!matched&&ids?.size>1
    const token=matched?'id:'+matched:url?'url:'+url:'unidentified:'+index
    const key=JSON.stringify([p.id,token])
    if(!g.projects.has(key)){
      g.projects.set(key,{...row,ref:matched,key,indices:[],historyKeys:new Set([key]),
        unknown:ambiguous||(!matched&&!url),ambiguous})
    }
    const item=g.projects.get(key)
    if(url&&ids?.size===1)item.historyKeys.add(alias)
    if(!item.url&&url)item.url=url
    item.indices.push(index)
  }
  let slots=0,total=0,repeats=0,review=0,submitted=0
  for(const g of groups.values()){
    g.projects=[...g.projects.values()]
    g.closed=(!demo&&g.archived)||g.kind==='closed'
    g.used=0; g.review=0;g.repeats=0;g.submitted=0
    const rolling=g.kind==='rolling'
    const inWindow=[]
    let candidates=0
    for(const item of g.projects){
      const when=Math.max(...[...item.historyKeys].map(k=>state.history[k]).filter(Number.isFinite))
      item.logged=Number.isFinite(when)&&when<=now
      item.when=when
      item.waitUntil=rolling&&item.logged?when+90*DAY:null
      item.applied=item.logged&&(!rolling||now<item.waitUntil)
      if(item.logged&&(!rolling||when+30*DAY>now)){g.used++;if(rolling)inWindow.push(when+30*DAY)}
      item.review=!g.closed&&(g.kind==='review'||item.unknown)
      if(item.review)g.review++
      if(item.applied)g.submitted++
      if(!item.review&&!item.applied&&!g.closed)candidates++
      g.repeats+=item.indices.length-1
    }
    const limit=g.kind==='each'?Infinity:g.max??0
    g.remaining=Math.max(0,Math.min(candidates,limit-g.used))
    g.next=rolling&&g.used>=limit?inWindow.sort((a,b)=>a-b)[g.used-limit]:null
    g.total=g.projects.length
    slots+=g.remaining; total+=g.total; repeats+=g.repeats;review+=g.review;submitted+=g.submitted
  }
  return {groups:[...groups.values()],slots,total,repeats,review,submitted}
}
// Read CSV and Excel/Sheets tab-separated clipboard data. Reject broken rows as a unit.
export function parse(text){
  if(text.length>500000)throw Error('Use a list under 500 KB.')
  text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')
  const sep=text.split('\n',1)[0].includes('\t')?'\t':','
  const records=[]
  let quoted=false,field='',line=[],afterQuote=false
  for(let i=0;i<=text.length;i++){
    const ch=text[i]??'\n'
    if(quoted){
      if(ch!=='"')field+=ch
      else if(text[i+1]==='"'){field+='"';i++}
      else{quoted=false;afterQuote=true}
    }else if(ch===sep||ch==='\n'){
      line.push(field.trim());field='';afterQuote=false
      if(ch==='\n'){if(line.some(Boolean))records.push(line);line=[]}
    }else if(ch==='"'&&!field&&!afterQuote)quoted=true
    else if(afterQuote&&!/\s/.test(ch))throw Error('Unexpected text after a closing quote.')
    else field+=ch
  }
  if(quoted)throw Error('Close the double quote in your last quoted field.')
  if(records.length>1001)throw Error('Import up to 1,000 rows at a time.')
  let map=[0,1,2,3]
  const columns=[['programme','program','organisation','organization','company','employer'],['project','title','role','job title','project title','project name','position'],['id','project id','project code','ref','job id','code'],['url','link','job url','apply link','project url','application link']]
  const header=records[0]?.map(norm)??[]
  const positions=columns.map(names=>header.findIndex(v=>names.includes(v)))
  const withHeader=positions[0]>=0&&positions[1]>=0
  if(withHeader){records.shift();map=positions}
  if(!records.length)throw Error('Add at least one row with a programme and project.')
  return records.map((cols,i)=>{
    const at='Row '+(i+(withHeader?2:1))+': '
    if(withHeader?cols.length>header.length:cols.length>4)throw Error(at+'check the columns. Wrap commas inside a title in double quotes.')
    let [org,title,ref,url]=map.map(j=>cols[j]??'')
    if(!org||!title)throw Error(at+'include a programme and a project title, separated by a comma or tab.')
    if(!withHeader&&!url&&safeURL(ref)){url=ref;ref=''}
    if(org.length>120||title.length>240||ref.length>150||url.length>2000)throw Error(at+'one of the fields is too long.')
    if(url&&!safeURL(url))throw Error(at+'use a full http or https project link.')
    return {org,title,ref,url}
  })
}
export function csv(records){
  return records.map(row=>row.map(cell=>{
    let value=String(cell??'')
    if(/^\s*[=+\-@\t\r]/.test(value))value="'"+value
    return '"'+value.replaceAll('"','""')+'"'
  }).join(',')).join('\r\n')
}

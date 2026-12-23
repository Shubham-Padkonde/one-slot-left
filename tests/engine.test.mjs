import test from 'node:test'
import assert from 'node:assert/strict'
import {analyse, parse, csv, example, empty, program, safeURL, cleanURL, DAY} from '../dist/engine.mjs'
import {esc} from '../dist/ui.mjs'

const now=Date.UTC(2026,11,23,12)
function make(text){return {...empty(),rows:parse(text)}}
function log(state,project,days=0){
  const p=analyse(state,true,now).groups[0].projects[project]
  state.history[p.key]=now-days*DAY
  return p.key
}

test('The sample is reproducible and keeps its repost',()=>{
  const s=example(),r=analyse(s,true)
  assert.deepEqual([s.rows.length,r.total,r.repeats,r.slots,r.groups.length],[38,37,1,3,2])
  assert.deepEqual(r.groups[1].projects[0].indices,[35,37])
})
test('An active application uses the entire KAUST allowance and undo restores it',()=>{
  const s=example(),k=log(s,0)
  assert.equal(analyse(s,true).slots,2)
  assert.equal(analyse(s,true).groups[0].projects.length,35)
  delete s.history[k]
  assert.equal(analyse(s,true).slots,3)
})
test('Repeated project across two sources shares one submission',()=>{
  const s=make('IITGN SRIP 2026,A,22\nIITGN SRIP 2026,A2,22\nIITGN SRIP 2026,A,23')
  log(s,0)
  const r=analyse(s,true)
  assert.deepEqual([r.slots,r.submitted,r.repeats],[1,1,1])
})
test('Known closed cycles cannot inflate a personal list',()=>{
  assert.equal(analyse(example(),false).slots,1)
  const s=make('IIITD Summer 2026,A,1\nIIITD Summer 2026,B,2\nIIITD Summer 2026,C,3\nIIITD Summer 2026,D,4')
  assert.equal(analyse(s,true).slots,3)
  assert.equal(analyse(s,false).slots,0)
  log(s,0)
  assert.equal(analyse(s,true).slots,2)
})
test('Different cycles of the same organisation stay separate',()=>{
  const r=analyse(make('IITGN SRIP 2026,QA,4\nIITGN SRIP 2027,QA,4'))
  assert.equal(r.groups.length,2)
  assert.equal(r.review,1)
  assert.equal(r.slots,0)
})
test('Programme aliases share one application record',()=>{
  const r=analyse(make('KAUST,QA,4\n kaust   vsrp ,QA,4'))
  assert.deepEqual([r.slots,r.repeats],[1,1])
})
test('Similar titles without reliable identifiers are held for review',()=>{
  const r=analyse(make('KAUST,Data science\nKAUST,Data science'))
  assert.deepEqual([r.review,r.repeats,r.slots],[2,0,0])
})
test('A reviewed personal rule can cap or close an unknown programme',()=>{
  const s=make('Acme,QA,1\nAcme,Dev,2'),id=program('Acme').id
  assert.equal(analyse(s).review,2)
  s.custom[id]={kind:'cap',max:1}
  assert.equal(analyse(s).slots,1)
  s.custom[id]={kind:'each'}
  assert.equal(analyse(s).slots,2)
  s.custom[id]={kind:'closed'}
  assert.equal(analyse(s).slots,0)
})
test('Overlapping 30 day and 90 day Google limits stay independent',()=>{
  const s=make('Google,QA,1\nGoogle,Dev,2\nGoogle,Build,3\nGoogle,Support,4')
  log(s,0,29);log(s,1,8);log(s,2,1)
  const r=analyse(s,false,now)
  assert.equal(r.slots,0)
  assert.equal(r.groups[0].next,now+DAY)
  assert.equal(analyse(s,false,now+DAY-1).slots,0)
  assert.equal(analyse(s,false,now+DAY).slots,1)
  assert.equal(analyse(s,false,now+31*DAY).slots,1)
  assert.equal(analyse(s,false,now+61*DAY-1).slots,1)
  assert.equal(analyse(s,false,now+61*DAY).slots,2)
})
test('Tracking tags and alternate KAUST project paths collapse to one',()=>{
  const base='https://admissions.kaust.edu.sa/internship/search/'
  const r=analyse(make('KAUST,A,'+base+'project/example?utm_campaign=intern\nKAUST,B,'+base+'example'))
  assert.equal(r.repeats,1)
  assert.notEqual(cleanURL(base+'?job=1'),cleanURL(base+'?job=2'))
})
test('Shared application page with distinct IDs retains projects',()=>{
  const r=analyse(make('Google,A,101,https://example.org/\nGoogle,B,102,https://example.org/'))
  assert.equal(r.slots,2)
})
test('Clipboard import understands header order and Unicode values',()=>{
  const rows=parse('\uFEFFRole\tProject Code\tCompany\r\nData\t010\tPune अभ्यास')
  assert.deepEqual(rows,[{org:'Pune अभ्यास',title:'Data',ref:'010',url:''}])
})
test('CSV round-trips quoted commas, quotes and multiline titles',()=>{
  const a=csv([['Programme','Project','ID'],['KAUST','Audio, "AI"\nand music','003']])
  assert.equal(parse(a)[0].title,'Audio, "AI"\nand music')
})
test('Rejects malformed files without partial imports',()=>{
  for(const text of ['','A','a,b\n,missing','a,"bad quote','a,b,c,d,e','Company,Title\n','a,b,c,not-a-link','a'.repeat(500001)])assert.throws(()=>parse(text))
})
test('Blocks non-web links and neutralises markup and spreadsheet formulas',()=>{
  for(const url of ['file:///tmp','javascript:void(0)','https://user:password@example.org'])assert.equal(safeURL(url),'')
  assert.equal(esc('<span>&'), '&lt;span&gt;&amp;')
  assert.equal(csv([['=1+1','@x',' +1']]),`"'=1+1","'@x","' +1"`)
})
test('Totals are invariant under ordering and repeated lists',()=>{
  const s=example()
  s.rows=[...s.rows,...s.rows].reverse()
  const r=analyse(s,true)
  assert.deepEqual([r.total,r.slots,r.repeats],[37,3,39])
})

test('A specific URL can connect a row with an ID to a row without it, in either order',()=>{
  const s=make('Google,Data intern,G7,https://example.org/jobs/7\nGoogle Careers,Data intern,,https://example.org/jobs/7?utm_source=post')
  for(let i=0;i<2;i++){
    const r=analyse(s)
    assert.deepEqual([r.slots,r.repeats,r.review],[1,1,0])
    s.rows.reverse()
  }
})
test('Importing an ID later preserves an earlier URL-only submission',()=>{
  const s=make('KAUST,Topic,,https://example.org/a')
  log(s,0)
  s.rows.push(...parse('KAUST,Topic,100,https://example.org/a\nKAUST,Other,101'))
  const result=analyse(s,false,now)
  assert.deepEqual([result.submitted,result.slots,result.repeats],[1,0,1])
})
test('A shared link with two IDs cannot resolve a third unidentified row',()=>{
  const s=make('Google,A,1,https://example.org/\nGoogle,B,2,https://example.org/\nGoogle,C,,https://example.org/')
  const r=analyse(s)
  assert.deepEqual([r.slots,r.review,r.repeats],[2,1,0])
})

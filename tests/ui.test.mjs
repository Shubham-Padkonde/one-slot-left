import test from 'node:test'
import assert from 'node:assert/strict'
import {analyse, example, empty, parse} from '../docs/engine.mjs'
import {flowChart} from '../docs/ui.mjs'

const ports=html=>(html.match(/transform="translate\(366/g)||[]).length

test('Diagram shows the sample project totals and three output slots',()=>{
  const html=flowChart(analyse(example(),true))
  assert.match(html,/37 distinct projects with 3 available slots/)
  assert.equal(ports(html),3)
  assert.equal((html.match(/data-flow="0"/g)||[]).length,35+1)
  assert.equal((html.match(/data-flow="1"/g)||[]).length,2+2)
})

test('Using a shared slot removes its endpoint',()=>{
  const s=example()
  s.history[analyse(s,true).groups[0].projects[0].key]=42
  const html=flowChart(analyse(s,true,100))
  assert.equal(ports(html),2)
  assert.match(html,/var\(--muted-line\)/)
  assert.doesNotMatch(html,/NaN|Infinity|undefined/)
})

test('No available slots are drawn for an empty or unknown list',()=>{
  const s=empty()
  assert.equal(flowChart(analyse(s)),'')
  s.rows=parse('Example,Lab,A')
  const html=flowChart(analyse(s))
  assert.equal(ports(html),0)
  assert.match(html,/0 slots/)
  assert.doesNotMatch(html,/NaN|Infinity|undefined/)
})

test('The scaled diagram keeps the exact counts for a large list',()=>{
  const s=empty()
  s.rows=Array.from({length:1000},(_,i)=>({org:'Example',title:'Test',ref:String(i)}))
  s.custom['other:example']={kind:'each'}
  const html=flowChart(analyse(s))
  assert.match(html,/1000 distinct projects with 1000 available slots, scaled diagram/)
  assert.equal(ports(html),14)
  assert.doesNotMatch(html,/NaN|Infinity|undefined/)
})

const {ranges,valid,sum,sample}=require('./windows.js')
const {forecast,stamp}=require('./atlas-v2.json')
const assert=require('node:assert/strict')
const at=iso=>Date.parse(iso)/1000
assert(valid(forecast,stamp))
const when=at('2026-12-17T03:00:00+01:00')
const r=ranges(when)
assert.deepEqual(r.weekend,[at('2026-12-19T00:00:00+01:00'),at('2026-12-21T00:00:00+01:00')])
assert.equal(r.n72[1],at('2026-12-20T03:00:00+01:00'))
assert.deepEqual(r.weekend,ranges(r.sun[1]-1).weekend)
assert.equal(ranges(r.sun[1]).weekend[0],r.sat[0]+7*86400)
assert.equal(r.next[1]-r.next[0],168*3600)
assert.equal(r.past[1]-r.past[0],168*3600)
for(const [when,n] of [['2027-03-27',47],['2027-10-30',49]]){
 const [s,e]=ranges(at(when+'T12:00:00Z')).weekend
 assert.equal(e-s,n*3600)
}
const total=(point,range)=>sum(sample(point,'snowfall',range))
for(const point of forecast){
 for(const bounds of Object.values(r)){
  const values=point.hourly.snowfall.filter((x,i)=>point.hourly.time[i]>bounds[0]&&point.hourly.time[i]<=bounds[1])
  assert.equal(total(point,bounds),sum(values))
 }
 assert.equal(total(point,r.weekend),sum([total(point,r.sat),total(point,r.sun)]))
}
console.table(forecast.slice(0,9).map(d=>Object.fromEntries(['past','n72','weekend','sat','sun','next'].map(k=>[k,total(d,r[k])]))))
const bad=structuredClone(forecast);bad[42].hourly.snowfall[bad[42].hourly.time.indexOf(r.sat[1])]=null
assert.equal(valid(bad,stamp),false)
assert.equal(total(bad[42],r.weekend),null)
assert.equal(valid(forecast,stamp+86400*10),false)
assert.equal(valid(forecast.slice(0,89),stamp),false)

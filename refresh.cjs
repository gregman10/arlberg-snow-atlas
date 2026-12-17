// Standalone lifecycle regression checks using the packaged snapshot as a fixed feed.
const {readFileSync}=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const base=require('./atlas-v2.json'),SnowTime=require('./windows.js')
const events={},nodes={},requests=[]
const element=id=>nodes[id]??={classList:{add(){},remove(){}},getContext:()=>({})}
const register=(name,fn)=>{events[name]=fn}
let mode='ok',now=base.stamp,cached,step
class TestDate extends Date {static now(){return now*1000}}
const env=vm.createContext({
 SnowTime,Date:TestDate,console,AbortController,setTimeout,clearTimeout,setInterval:fn=>step=fn,
 document:{hidden:false,getElementById:element,querySelector:element,addEventListener:register},window:{addEventListener:register},
 localStorage:{getItem:()=>cached,setItem:(_,data)=>cached=data},
 fetch:async(url,opts)=>{
  if(url==='atlas-v2.json')return {json:()=>base}
  if(url==='terrain.bin')return {arrayBuffer:()=>new ArrayBuffer(768*768*2)}
  assert.equal(opts.cache,'no-store');requests.push(url)
  if(mode==='offline')throw new Error('disconnected')
  return {ok:true,json:()=>url===base.url?mode==='partial'?base.forecast.slice(1):base.forecast:url===base.comparisonUrl?base.comparisons:base.station}
 }
})
const code=readFileSync(__dirname+'/./app.js','utf8').split('init().catch')[0]
vm.runInContext(code+';prepare=()=>{};showView=()=>{};showModels=()=>{};showStation=()=>{}',env)
async function test(){
 await env.init()
 assert.equal(requests.length,3)
 assert.match(element('status').innerHTML,/Updated/)
 const first=JSON.parse(cached).stamp
 env.document.hidden=true;events.visibilitychange()
 now+=70;env.document.hidden=false;events.visibilitychange();events.focus();events.pageshow({persisted:true})
 await new Promise(resolve=>setTimeout(resolve,175))
 assert.equal(requests.length,6)
 assert.equal(JSON.parse(cached).stamp,first+70)
 mode='offline';now+=70
 await env.refresh()
 assert.match(element('notice').textContent,/Showing saved data/)
 assert.equal(JSON.parse(cached).stamp,first+70)
 mode='partial';await env.refresh()
 assert.match(element('status').innerHTML,/Update failed/)
 mode='ok';await env.refresh()
 assert.equal(element('notice').hidden,true)
 assert.equal(JSON.parse(cached).stamp,now)
 step()
 assert.equal(requests.length,18)
 console.log('Passed opening, return, timeout-safe cache, partial feed, recovery and hourly checks.')
}
test().catch(e=>{console.error(e);process.exitCode=1})

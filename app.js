'use strict'
const el=id=>document.getElementById(id),cv=document.querySelector('canvas'),ctx=cv.getContext('2d'),pi=Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const {date,weekday,hour,ranges,sample,sum,valid}=SnowTime
let H,pts,data,stamp,selected=1,view='weekend',inch=false,vals,topVal,angle=-.29,tilt=.79,zoom=1,colors,weights,windows,span,base,saved
let comparison,station,compareStamp,stationStamp,activeRefresh,returnTimer,stationSaved=false
const labels={past:'Past 7 days',weekend:'Weekend',sat:'Saturday',sun:'Sunday',next:'Next 7 days',h1:'Last 1h',h6:'Last 6h',h24:'Last 24h',n24:'Next 24h',n72:'Next 72h'}
const rgb=[[169,188,206],[87,229,249],[48,133,252],[135,86,255],[243,87,189],[255,180,116]]
function color(v){let f=clamp(v/topVal*5,0,4.99999),i=f|0;return rgb[i].map((x,j)=>Math.round(x+(rgb[i+1][j]-x)*(f-i)))}
const unit=()=>inch?'in':'cm',num=v=>Number.isFinite(v)?(v/(inch?2.54:1)).toFixed(1):'—'
const fmt=t=>date(t)+' '+hour(t)
const formatted=v=>Number.isFinite(v)?(v>0&&num(v)==='0.0'?'&lt;0.1':num(v)):'—'
const weekendView=()=>['weekend','sat','sun'].includes(view)
const isHourly=()=>/^n\d|^h\d/.test(view)
function showView(id){
 view=id
 if(el('hours').open)el('hours').close()
 document.querySelectorAll('[data-view]').forEach(btn=>{
   let on=btn.dataset.view===view||(btn.parentNode.id==='period'&&btn.dataset.view==='weekend'&&weekendView())
   btn.classList.toggle('active',on);btn.setAttribute('aria-pressed',on)
 })
 el('short').classList.toggle('active',isHourly())
 el('short').textContent=isHourly()?labels[view]:'Hourly'
 if(!data)return
 windows=ranges(stamp);span=windows[view]
 const [start,end]=span
 vals=data.map(d=>sum(sample(d,'snowfall',span)))
 topVal=Math.max(1,Math.ceil(Math.max(...vals)))
 const phrase=view==='weekend'?weekday(start)+' – '+weekday(end-1):weekendView()?weekday(start):fmt(start)+' – '+fmt(end)
 el('range').textContent=phrase
 const split=Math.floor(stamp/3600)*3600
 const what=end<=split?'Model estimate':start>=split?'Forecast':'Estimate + forecast'
 el('kind').textContent=what+' · '+(weekendView()?'Full day'+(view==='weekend'?'s':'')+' in Austria':'Austria time')
 el('weekdays').hidden=!weekendView()
 for(let k of ['sat','sun'])document.querySelector('#weekdays [data-view="'+k+'"]').textContent=weekday(windows[k][0]).split(' ').slice(0,2).join(' ')
 el('legendTitle').textContent=labels[view]+' · New snow ('+unit()+')'
 el('ticks').innerHTML=rgb.map((_,i)=>'<span>'+Number(num(i*topVal/5))+'</span>').join('')
 el('unit').innerHTML=unit()+'<small>'+(inch?'cm':'in')+'</small>'
 el('legend').hidden=false;el('loading').hidden=true
 shade();panel();draw()
}
function pick(i){selected=i;panel();draw()}
function panel(){
 el('list').innerHTML=pts.slice(0,9).map((_,i)=>i).sort((a,b)=>vals[b]-vals[a]).map(i=>'<button data-site="'+i+'" aria-pressed="'+(selected===i)+'" class="'+(selected===i?'active':'')+'"><span>'+pts[i][0]+'</span><small>'+Math.round(data[i].elevation)+' m</small><i style="width:'+vals[i]/topVal*100+'%;background:rgb('+color(vals[i])+')"></i><em>'+formatted(vals[i])+'</em></button>').join('')
 const d=data[selected],s=sample(d,'snowfall',span),long=s.length>80
 const bars=long?Array.from({length:7},(_,j)=>sum(s.slice(j*24,j*24+24))):s
 const max=Math.max(.01,...bars)
 const peak=bars.indexOf(max),step=long?86400:3600
 const barText=(v,i)=>fmt(span[0]+step*i)+' – '+fmt(span[0]+step*(i+1))+' · '+num(v)+' '+unit()
 let tip=peak<0?'No new snow in this period':long?'Peak 24h from '+fmt(span[0]+peak*step)+' · '+num(max)+' '+unit():'Peak hour from '+fmt(span[0]+peak*step)+' · '+num(max)+' '+unit()
 if(view==='weekend')tip=['sat','sun'].map(k=>weekday(windows[k][0]).slice(0,3)+' '+formatted(sum(sample(d,'snowfall',windows[k])))+' '+unit()).join(' &nbsp; · &nbsp; ')
 el('detail').innerHTML='<div class="row"><h2>'+pts[selected][0]+'</h2><b>'+formatted(vals[selected])+' '+unit()+'</b></div><small>'+tip+'</small><div id="bars" role="img" aria-label="'+(long?'24-hour':'Hourly')+' snowfall">'+bars.map((x,i)=>'<i title="'+barText(x,i)+'" style="height:'+(x?Math.max(5,x/max*100):2)+'%;background:'+(x?'rgb('+color(x*topVal/max)+')':'#405267')+'"></i>').join('')+'</div><div class="row"><small>'+fmt(span[0])+'</small><small>'+fmt(span[1])+'</small></div>'
 showModels()
}
function showModels(){
 if(!data)return
 const forecast=span[1]>Math.floor(stamp/3600)*3600
 el('compare').hidden=!forecast
 if(!forecast)return
 const d=comparison?.[selected],models=[['Best Match · map',vals[selected]],['ECMWF IFS',sum(sample(d,'snowfall_ecmwf_ifs025',span))],['DWD ICON',sum(sample(d,'snowfall_icon_global',span))],['NOAA GFS',sum(sample(d,'snowfall_gfs_global',span))]]
 const values=models.map(m=>m[1]).filter(Number.isFinite)
 const text=values.length>1?formatted(Math.min(...values))+' – '+formatted(Math.max(...values))+' '+unit():''
 el('compare').innerHTML=text?'Compare models &nbsp; · &nbsp; '+text:'Compare forecasts'
 el('comparison').innerHTML='<p>'+pts[selected][0]+' · '+Math.round(data[selected].elevation)+' m<br>'+el('range').textContent+'</p><table><thead><tr><th>Forecast</th><th>Snow ('+unit()+')</th></tr></thead><tbody>'+models.map(([name,val])=>'<tr><td>'+name+'</td><td>'+formatted(val)+'</td></tr>').join('')+'</tbody></table><p>'+(compareStamp?'Extra models fetched '+fmt(compareStamp)+' in Austria.':'Extra forecasts unavailable.')+'</p>'
}
function showStation(){
 const out=el('readings')
 if(!station?.timestamps||!data){out.textContent='Station readings unavailable. Refresh to retry.';return}
 const readings=id=>station.features.find(d=>d?.properties?.station===id)?.properties?.parameters?.shneu_manu?.data||[]
 const obs=(arr,j)=>arr[j]===-1?0:Number.isFinite(arr[j])&&arr[j]>=0?arr[j]:null
 const w=readings(11306),l=readings(14310)
 const rows=station.timestamps.map((time,i)=>{
  const end=Date.parse(time)/1000+21600
  if(!Number.isFinite(end)||end>stamp)return null
  return {end,warth:obs(w,i),model:sum(sample(data[3],'snowfall',[end-86400,end])),langen:obs(l,i)}
 }).filter(Boolean).slice(-7).reverse()
 out.innerHTML='<p>Fresh snow in '+unit()+' · '+(stationSaved?'Update failed. Saved readings from ':'Fetched ')+fmt(stationStamp)+'</p><table><thead><tr><th>Ending</th><th>Warth<br>measured</th><th>Warth<br>model</th><th>Langen<br>measured</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+date(r.end)+'</td><td><b>'+formatted(r.warth)+'</b></td><td>'+formatted(r.model)+'</td><td>'+formatted(r.langen)+'</td></tr>').join('')+'</tbody></table>'
}
function prepare(){
 const W=129; weights=[]
 for(let j=0;j<W;j++)for(let i=0;i<W;i++){
 let a=pts.map(([,x,y],k)=>[k,1/(1+((x-i*6)**2+(y-j*6)**2))**1.45]),sum=a.reduce((s,r)=>s+r[1],0)
 weights.push(a.map(([k,w])=>w/sum))
 }
}
function shade(){
 const field=weights.map(a=>a.reduce((s,w,i)=>s+w*vals[i],0))
 colors=new Uint8ClampedArray(768*768*3)
 for(let y=1;y<767;y++)for(let x=1;x<767;x++){
 let k=y*768+x,l=(y/6|0)*129+(x/6|0),u=x%6/6,v=y%6/6
 let val=(field[l]*(1-u)+field[l+1]*u)*(1-v)+(field[l+129]*(1-u)+field[l+130]*u)*v
 let dx=(H[k+1]-H[k-1])/52,dy=(H[k+768]-H[k-768])/52
 let light=(.68+dx*.78+dy*.62)/Math.sqrt(1+dx*dx+dy*dy)
 let a=.56+.62*light,white=Math.max(0,light-.73)*Math.max(0,Math.min(1,(H[k]-1300)/950))*2.2
 let c=color(val)
 for(let m=0;m<3;m++)colors[k*3+m]=c[m]*a*(1-white)+white*255+[5,10,21][m]
 }
}
function draw(fast=false){
 if(!colors)return
 let w=cv.clientWidth,h=cv.clientHeight,r=fast?.72:Math.min(2,devicePixelRatio||1,1750/w),W=cv.width=Math.round(w*r),B=cv.height=Math.round(h*r)
 const img=ctx.createImageData(W,B),buf=img.data,zbuf=new Float32Array(W*B).fill(-1e8),ca=Math.cos(angle),sa=Math.sin(angle),ct=Math.cos(tilt),st=Math.sin(tilt),sc=Math.min(W*.94,(B-155*r)*1.09)/910*zoom,cy=B*(w<760?.555:.51)
 function project(x,y,height){
 let a=(x-384)*ca-(y-384)*sa,b=(y-384)*ca+(x-384)*sa,z=(height-1700)*.078
 return [W/2+sc*a,cy+sc*(b*st-z*ct),b*ct+z*st,(y*768+x)*3]
 }
 function tri(a,b,c,side){
 let X=b[0]-a[0],Y=b[1]-a[1],U=c[0]-a[0],V=c[1]-a[1],det=X*V-U*Y
 if(!det)return
 let x0=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0]))),x1=Math.min(W-1,Math.max(a[0],b[0],c[0])),y0=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1]))),y1=Math.min(B-1,Math.max(a[1],b[1],c[1]))
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
 let u=((x-a[0])*V-(y-a[1])*U)/det,v=((y-a[1])*X-(x-a[0])*Y)/det,t=1-u-v
 if(u<-.0001||v<-.0001||t<-.0001)continue
 let k=y*W+x,z=t*a[2]+u*b[2]+v*c[2]
 if(z<zbuf[k])continue
 zbuf[k]=z
 for(let m=0;m<3;m++)buf[k*4+m]=side?[17,38,59][m]+(side===1?9:0):colors[a[3]+m]*t+colors[b[3]+m]*u+colors[c[3]+m]*v
 buf[k*4+3]=255
 }}
 let step=fast?6:2,prev=[]
 for(let y=2;y<=764;y+=step){
 let row=[]
 for(let x=2;x<=764;x+=step){
 let p=row[x]=project(x,y,H[y*768+x])
 if(x>2&&y>2){tri(prev[x-step],prev[x],p);tri(prev[x-step],row[x-step],p)}
 if((y===2||y===764)&&x>2){let b=project(x,y,670),a=project(x-step,y,670);tri(row[x-step],p,b,1);tri(row[x-step],a,b,1)}
 if((x===2||x===764)&&y>2){let b=project(x,y,670),a=project(x,y-step,670);tri(prev[x],p,b,2);tri(prev[x],a,b,2)}
 }prev=row}
 ctx.putImageData(img,0,0)
 el('north').style.transform='rotate('+angle+'rad)'
 const taken=[],html=[],mobile=w<760
 const dots=pts.slice(0,9).map(([,x,y])=>project(x,y,H[y*768+x]).slice(0,2).map(t=>t/r))
 // Let close villages share a view without dropping the higher snow totals.
 for(let i of new Set([selected,1,0,7,3,8,2,4,5,6])){
  let [name,x,y]=pts[i],[a,b]=project(x,y,H[y*768+x]);a/=r;b/=r
  if(a<4||b<28||a>w-4||b>h-62)continue
  ctx.font='bold '+(mobile?12:13)+'px Arial'
  const width=Math.ceil(ctx.measureText(name+' '+(num(vals[i])==='0.0'&&vals[i]>.0?'<0.1':num(vals[i]))).width)+(mobile?14:20)
  const height=mobile?27:30
  const candidates=[[0,-16],[-width*.49,-15],[width*.49,-15],[0,14],[-width*.65,8],[width*.65,8],[0,-48],[-width*.74,-40],[width*.74,-40]]
  for(const [dx,dy] of candidates){
   const u=clamp(a+dx-width/2,5,w-width-5),v=b+dy-(dy<0?height:0)
   if(v<8||v+height>h-68||(v<118&&u<(mobile?205:294))||(v<(mobile?58:205)&&u+width>w-(mobile?160:90)))continue
   if(taken.some(([l,m,d])=>u<l+d+4&&u+width>l-4&&v<m+height+5&&v+height>m-5))continue
   if(dots.some(([ax,by])=>ax>=u-5&&ax<=u+width+5&&by>=v-5&&by<=v+height+5))continue
   const endX=clamp(a,u+8,u+width-8),endY=dy<0?v+height:v
   const len=Math.hypot(endX-a,endY-b),rot=Math.atan2(b-endY,a-endX)+Math.PI/2
   taken.push([u,v,width])
   html.unshift('<span class="stem" style="left:'+a+'px;top:'+b+'px;height:'+len+'px;transform:rotate('+rot+'rad)"></span><span class="dot" style="left:'+(a-3)+'px;top:'+(b-3)+'px"></span>')
   html.push('<button data-site="'+i+'" class="pin '+(i===selected?'active':'')+'" style="left:'+u+'px;top:'+v+'px;width:'+width+'px;height:'+height+'px">'+name+' <b>'+formatted(vals[i])+'</b></button>')
   break
  }
 }
 el('pins').innerHTML=html.join('')
}
let fingers=new Map(),timer
function quick(){draw(true);clearTimeout(timer);timer=setTimeout(()=>draw(),160)}
function scaleBy(f){zoom=clamp(zoom*f,.55,3);quick()}
const distance=()=>{let [a,b]=fingers.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e)}
cv.onpointermove=e=>{let p=fingers.get(e.pointerId);if(!p)return
 let d=fingers.size===2?distance():0;fingers.set(e.pointerId,e)
 if(d)return scaleBy(distance()/d)
 angle+=(e.clientX-p.clientX)*.007;tilt=clamp(tilt+(e.clientY-p.clientY)*.006,.27,1.56);quick()}
cv.onlostpointercapture=cv.onpointercancel=cv.onpointerup=e=>{fingers.delete(e.pointerId)}
cv.onwheel=e=>{e.preventDefault();scaleBy(Math.exp(-e.deltaY*.001))}
el('plus').onclick=()=>scaleBy(1.22);el('minus').onclick=()=>scaleBy(.82)
el('reset').onclick=()=>{angle=-.29;tilt=.79;zoom=1;draw()}
document.addEventListener('click',e=>{
 const btn=e.target.closest('button')
 if(!btn)return
 if(btn.dataset.view) showView(btn.dataset.view)
 if(btn.dataset.site!==undefined&&data)pick(Number(btn.dataset.site))
 if(btn.hasAttribute('data-close'))btn.closest('dialog').close()
})
el('unit').onclick=()=>{inch=!inch;showView(view);showStation()}
el('info').onclick=()=>el('notes').showModal()
el('short').onclick=()=>el('hours').showModal()
el('compare').onclick=()=>el('models').showModal()
el('station').onclick=()=>{showStation();el('measures').showModal()}
window.onresize=quick
const current=()=>Math.floor(Date.now()/1000)
const storageKey='arlberg-hourly-v2'
function stationUrl(){
 const now=current(),iso=t=>new Date(t*1000).toISOString().slice(0,10)
 // Only request measurement days whose reporting time has passed.
 const end=now-21600
 return 'https://dataset.api.hub.geosphere.at/v1/station/historical/klima-v2-1d?parameters=shneu_manu&station_ids=11306,14310&start='+iso(end-9*86400)+'&end='+iso(end)
}
async function freshJSON(url,signal){
 const response=await fetch(url,{cache:'no-store',signal,credentials:'omit'})
 if(!response.ok)throw Error('Feed HTTP '+response.status)
 return response.json()
}
function status(label,stamp){
 el('status').innerHTML='<span>'+label+'</span>'+(stamp?fmt(stamp)+' AT':'')
}
function notice(message){
 el('notice').textContent=message;el('notice').hidden=!message
}
function remember(){
 try{localStorage.setItem(storageKey,JSON.stringify({stamp,forecast:data,comparison,station,stationStamp,compareStamp}))}catch{}
}
function cancelFetch(){
 if(!activeRefresh)return
 activeRefresh.abort();activeRefresh=null
}
async function refresh(){
 if(!base)return
 clearTimeout(returnTimer)
 cancelFetch()
 const request=activeRefresh=new AbortController()
 const limit=setTimeout(()=>request.abort(),18000)
 const fetchFeed=url=>freshJSON(url,request.signal).catch(()=>null)
 el('refresh').disabled=true
 status('Checking…',stamp)
 if(data)el('chart').classList.add('updating')
 const mainFeed=fetchFeed(base.url),rangeFeed=fetchFeed(base.comparisonUrl),observations=fetchFeed(stationUrl())
 const primary=await mainFeed
 if(activeRefresh!==request){clearTimeout(limit);return}
 const now=current(),ok=valid(primary,now)
 el('chart').classList.remove('updating')
 if(ok){
  stamp=now;data=primary;comparison=null;compareStamp=null
  status('Updated',stamp);notice('')
 }else{
  if(!data){
   const fallback=saved&&saved.stamp>base.stamp&&valid(saved.forecast,saved.stamp)?saved:base
   if(valid(fallback.forecast,fallback.stamp)){
    data=fallback.forecast;stamp=fallback.stamp
    station=fallback.station;stationStamp=fallback.stationStamp||stamp;stationSaved=true
    comparison=fallback.comparison||fallback.comparisons;compareStamp=comparison?(fallback.compareStamp||stamp):null
   }
  }
  status('Update failed',stamp)
  const dateLabel=t=>new Date(t*1000).toLocaleString('en-GB',{timeZone:'Europe/Vienna',dateStyle:'medium',timeStyle:'short'})
  notice(data?'Live update failed. Showing saved data from '+dateLabel(stamp)+' in Austria. Dates and forecasts may be out of date.':'No complete forecast available. Tap Refresh to retry.')
 }
 if(data)showView(view)
 else el('loading').hidden=true
 const [other,gauge]=await Promise.all([rangeFeed,observations])
 clearTimeout(limit)
 if(activeRefresh!==request)return
 if(ok&&Array.isArray(other)&&other.length===9&&other.every((d,i)=>d?.hourly?.time&&(d.location_id??0)===i)){
  comparison=other;compareStamp=current()
 }
 stationSaved=!(gauge?.timestamps?.length&&Array.isArray(gauge.features)&&gauge.features.some(f=>f?.properties?.parameters?.shneu_manu?.unit==='cm'))
 if(!stationSaved){
  station=gauge;stationStamp=current()
 }else if(!station&&ok){
  station=saved?.station||base.station;stationStamp=saved?.stationStamp||base.stamp
 }
 if(data){showModels();showStation();if(ok)remember()}
 activeRefresh=null;el('refresh').disabled=false
}
function onReturn(){
 if(document.hidden||!base)return
 clearTimeout(returnTimer)
 returnTimer=setTimeout(refresh,100)
}
async function init(){
 const [config,map]=await Promise.all([fetch('atlas-v2.json').then(r=>r.json()),fetch('terrain.bin').then(r=>r.arrayBuffer())])
 H=new Int16Array(map)
 if(H.length!==768*768)throw Error('Terrain load failed')
 try{saved=JSON.parse(localStorage.getItem(storageKey))}catch{}
 pts=config.points.map(([n,y,x])=>[n,Math.floor((4096*(180+x)/360-2162)*256),Math.floor((2048*(1-Math.asinh(Math.tan(y*pi/180))/pi)-1436)*256)])
 prepare();base=config
 el('refresh').onclick=refresh
 window.addEventListener('pageshow',e=>{if(e.persisted)onReturn()})
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){clearTimeout(returnTimer);cancelFetch()}
  else onReturn()
 })
 window.addEventListener('focus',onReturn)
 window.addEventListener('online',onReturn)
 setInterval(()=>{if(!document.hidden&&!activeRefresh)refresh()},3600000)
 await refresh()
}
init().catch(e=>{
 status('Could not load')
 el('loading').hidden=true
 notice('Could not load the map. Tap Refresh to try again.')
 el('refresh').disabled=false;el('refresh').onclick=()=>location.reload();console.error(e)
})

// Forecast timestamps mark the END of each accumulation hour.
// Compute calendar boundaries in Austria even for visitors in other time zones.
const SnowTime=(()=>{
 const zone='Europe/Vienna', HOUR=3600
 const formatter=opts=>new Intl.DateTimeFormat('en-GB',{timeZone:zone,...opts})
 const local=formatter({year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'})
 const short=formatter({day:'numeric',month:'short'}), day=formatter({weekday:'short',day:'numeric',month:'short'})
 const clock=formatter({hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
 const date=t=>short.format(t*1000), weekday=t=>day.format(t*1000).replace(',',''),hour=t=>clock.format(t*1000)
 function parts(t){
  return Object.fromEntries(local.formatToParts(t*1000).filter(p=>p.type!=='literal').map(p=>[p.type,+p.value]))
 }
 function midnight(utcDay){
  // Central European time is one or two hours ahead of UTC at midnight.
  for(const offset of [1,2]){
   const instant=utcDay-offset*HOUR
   if(parts(instant).hour===0)return instant
  }
  throw Error('Missing Vienna midnight')
 }
 function ranges(at){
  const now=Math.floor(at/HOUR)*HOUR,d=parts(now)
  const dayUTC=Date.UTC(d.year,d.month-1,d.day)/1000, dow=new Date(dayUTC*1000).getUTCDay()
  const satUTC=dayUTC+((dow===0?-1:6-dow)*86400)
  const sat=midnight(satUTC),sun=midnight(satUTC+86400),mon=midnight(satUTC+172800)
  return {
   past:[now-168*HOUR,now],weekend:[sat,mon],sat:[sat,sun],sun:[sun,mon],next:[now,now+168*HOUR],
   h1:[now-HOUR,now],h6:[now-6*HOUR,now],h24:[now-24*HOUR,now],
   n24:[now,now+24*HOUR],n72:[now,now+72*HOUR]
  }
 }
 function sample(series,field,bounds){
  if(!series?.hourly||series.hourly_units?.[field]!=='cm')return null
  const [start,stop]=bounds,t=series.hourly.time,v=series.hourly[field]
  if(!Array.isArray(t)||!Array.isArray(v))return null
  const first=t.indexOf(start+HOUR),count=(stop-start)/HOUR
  if(first<0||!v||first+count>t.length||count<1)return null
  for(let i=0;i<count;i++)if(t[first+i]!==start+(i+1)*HOUR||!Number.isFinite(v[first+i])||v[first+i]<0)return null
  return v.slice(first,first+count)
 }
 const sum=values=>values===null?null:Math.round(values.reduce((a,b)=>a+b,0)*1000)/1000
 function valid(data,stamp){
  if(!Number.isFinite(stamp)||!Array.isArray(data)||data.length!==90)return false
  const r=ranges(stamp),bounds=[r.past[0],Math.max(r.next[1],r.weekend[1])]
  return data.every((series,i)=>Number.isFinite(series?.elevation)&&(series.location_id??0)===i&&sample(series,'snowfall',bounds)!==null)
 }
 return {date,weekday,hour,ranges,sample,sum,valid}
})()
if(typeof module!=='undefined')module.exports=SnowTime

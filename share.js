'use strict'
;(()=>{
 const button=document.getElementById('shareMap')
 const box=document.getElementById('linkBox')
 const input=document.getElementById('mapAddress')
 const copy=document.getElementById('copyMap')
 const url=new URL('./',location.href).href
 input.value=url
 button.onclick=async()=>{
  if(navigator.share){
   try{await navigator.share({title:'Arlberg Snow Atlas',url});return}
   catch(error){if(error.name==='AbortError')return}
  }
  copy.textContent='Copy link'
  box.showModal()
  input.select()
 }
 copy.onclick=async()=>{
  try{await navigator.clipboard.writeText(url);copy.textContent='Copied'}
  catch{input.focus();input.select();copy.textContent='Select and copy the link above'}
 }
})()

// The page reads and plays without this script. It adds the copy button and the chapter buttons.
const zh=document.documentElement.lang.startsWith('zh')
const copy=document.querySelector('[data-copy]'),label=copy.querySelector('span'),initial=label.textContent
const status=document.querySelector('.start [role=status]')
const prompt=document.querySelector('#prompt')
// Resolved here, so a fork copies the address of its own workflow.
const text=prompt.querySelector('span').textContent.trim()+'\n'+prompt.querySelector('a').href
let reset
const say=words=>{label.textContent=status.textContent=words}
copy.hidden=false
copy.addEventListener('click',async()=>{
 clearTimeout(reset)
 try{
  await navigator.clipboard.writeText(text)
  say(zh?'已複製，貼給你的 AI 助手':'Copied. Paste it into your assistant')
  reset=setTimeout(()=>{label.textContent=initial;status.textContent=''},3200)
 }catch{
  let field=document.querySelector('.manual')
  if(!field){
   field=document.createElement('textarea')
   field.className='manual'
   field.readOnly=true
   field.setAttribute('aria-label',initial)
   field.value=text
   copy.after(field)
  }
  field.focus()
  field.select()
  say(zh?'請手動複製下方文字':'Copy the selected text below')
 }
})

const video=document.querySelector('#tour'),chapters=document.querySelector('.chapters')
const buttons=[...chapters.querySelectorAll('button')],startOf=button=>Number(button.dataset.start)
chapters.hidden=false
for(const button of buttons)button.addEventListener('click',()=>{
 const seek=()=>{video.currentTime=startOf(button)}
 if(video.readyState)seek()
 else video.addEventListener('loadedmetadata',seek,{once:true})
 video.play().catch(()=>{})
})
video.addEventListener('timeupdate',()=>{
 const now=buttons.filter(button=>video.currentTime>=startOf(button)-.05).at(-1)
 for(const button of buttons){if(button===now)button.setAttribute('aria-current','true');else button.removeAttribute('aria-current')}
})

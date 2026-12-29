const $=id=>document.getElementById(id)
const icon=(name,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const num=i=>String(i+1).padStart(2,'0')
const caption=e=>num(e.i)+' · '+e.title
const techniqueUrl=tech=>'https://attack.mitre.org/techniques/'+tech.replace('.','/')+'/'
const storageKey='loghunter.production.en.v1'
let saved={records:{}}
try {
  const raw=JSON.parse(localStorage.getItem(storageKey))
  if(raw?.records && typeof raw.records==='object') saved=raw
}catch{}
let scene={events:[],uploaded:true}
let current=Number.isInteger(saved.index)&&scene.events[saved.index]||scene.events[2]
let mode='map',filter='',speed=1,timer=0,zoom=1,toastTimer
const compact=window.matchMedia('(max-width:720px)')
let fileRecords={},fileCase=null
const record=e=>(e.raw!==undefined?fileRecords:saved.records)[e.id]??={}
const date=c=>c.date.split('-').reverse().join('/')
function persist(){

  try{localStorage.setItem(storageKey,JSON.stringify(saved))}
  catch{$('storage').textContent='Storage unavailable. Export before closing.'}
}
function toast(text){
  clearTimeout(toastTimer)
  $('toast').textContent=text
  $('toast').className='show'
  toastTimer=setTimeout(()=>$('toast').className='',2500)
}
function matches(e){
  return !filter || e.risk===filter || (filter==='Bookmarked'&&record(e).star) || (filter==='Not reviewed'&&!record(e).done)
}
const filtered=()=>scene.events.filter(matches)
function badge(e){
  return `<span class="risk ${e.risk}">${e.risk}</span>`
}
function modeTheme(){
  document.documentElement.dataset.theme=saved.light?'light':'dark'
  $('theme').innerHTML=icon(saved.light?'moon':'sun')
  $('theme').title=saved.light?'Dark theme':'Light theme'
}
function positions(count){
  if(compact.matches)return [[155,85],[450,85],[745,85],[745,270],[450,270],[155,270]].slice(0,count)
  if(count===6)return [[85,185],[252,185],[428,185],[647,79],[627,289],[814,289]]
  if(count===5)return [[92,182],[282,182],[478,182],[713,81],[713,288]]
  return [[107,181],[331,181],[557,181],[783,181]]
}
function eventGlyph(event){
  const name=Object.hasOwn(icons,event.icon)?event.icon:'file-text'
  const r=record(event)
  return `<span class="glyph" data-glyph="${name}">${icon(name,26)}<small>${r.done?icon('check',13):num(event.i)}</small>${r.star?'<i class="pin">'+icon('bookmark',13)+'</i>':''}</span>`
}
function graph(){
  if(scene.uploaded)return fileMap()
  const places=positions(scene.events.length)
  const active=new Set()
  for(let e=current;e;e=scene.events[e.parent]) active.add(e.i)
  const edges=scene.events.slice(1).map(e=>{
    const [x,y]=places[e.parent], [u,v]=places[e.i]
    const mid=(x+u)/2
    const curve=compact.matches&&v!==y?`C${x},200 ${u},180 ${u},${v}`:`C${mid+30},${y} ${mid-30},${v} ${u},${v}`
    return `<path class="${active.has(e.i)?'traced':''}" d="M${x},${y} ${curve}"/>`
  }).join('')
  const nodes=scene.events.map(e=>{
    const [x,y]=places[e.i],r=record(e)
    return `<button class="node ${active.has(e.i)?'path':''} ${matches(e)?'':'dim'}" data-event="${e.i}" style="left:${x/9}%;top:${y/4}%" aria-pressed="${e===current}" aria-label="${caption(e)}, ${e.time}" ${matches(e)?'':'disabled'}>
    ${eventGlyph(e)}
    <span class="nodeName">${e.title}</span><time>${e.time}</time></button>`
  }).join('')
  return `<div class="stage"><div class="mapScroll" id="mapScroll"><div class="diagram" style="width:${zoom*100}%">
  <svg class="roads" aria-hidden="true" viewBox="0 0 900 400" preserveAspectRatio="none">${edges}</svg>${nodes}</div></div>
  <div class="legend"><span>Selected path</span><span>Other links</span></div>
  <div class="zooms">${[['minus','Zoom out'],['maximize-2','Reset zoom'],['plus','Zoom in']].map(([id,label])=>`<button class="plain" data-do="${id}" aria-label="${label}" title="${label}" ${id==='minus'&&zoom<=1||id==='plus'&&zoom>=2?'disabled':''}>${icon(id,16)}</button>`).join('')}</div></div>`
}
function rows(events,tech=false){
  return events.map(e=>`<button class="eventRow" data-event="${e.i}" aria-pressed="${e===current}">${icon(e.icon,21)}
  <span><strong>${tech?techniques[e.tech]:e.title}</strong><small>${tech?e.title:esc(e.asset)}${scene.uploaded?' · '+esc(e.ip):''}</small></span>
  ${tech?'<code>'+e.tech+'</code>':badge(e)}<time>${e.time}</time></button>`).join('')
}
function renderView(){if(!current)return;
  const before=$('mapScroll')
  const scroll=before?[before.scrollLeft,before.scrollTop]:[0,0]
  const list=filtered()
  const visible=mode==='tech'?list.filter(e=>e.tech):list
  const view=$('view')
  if(!visible.length) view.innerHTML=`<div class="empty">${icon('list',32)}<p>${list.length?'No technique references for this selection.':'No events match this filter.'}</p><button data-do="reset">Show all events</button></div>`
  else if(mode==='map') view.innerHTML=graph()
  else view.innerHTML=`<div class="scrollRows">${mode==='tech'?'<p>Provisional MITRE ATT&amp;CK® mapping. Select a row to inspect the evidence.</p>':''}${rows(visible,mode==='tech')}</div>`
  if(scene.uploaded && mode==='map'){
    const box=$('fileScroll')
    const chosen=box?.querySelector('[aria-pressed=true]')
    if(chosen){
      box.scrollTop=chosen.offsetTop-box.clientHeight/2
      box.scrollLeft=chosen.offsetLeft-box.clientWidth*.75
    }
  }else if(!scene.uploaded && $('mapScroll')){
    const box=$('mapScroll')
    const point=positions(scene.events.length)[current.i]
    box.scrollLeft=scroll[0]; box.scrollTop=scroll[1]
    const x=box.scrollWidth*point[0]/900,y=box.scrollHeight*point[1]/400
    if(x<scroll[0]+85||x>scroll[0]+box.clientWidth-85)box.scrollLeft=x-box.clientWidth/2
    if(y<scroll[1]+60||y>scroll[1]+box.clientHeight-100)box.scrollTop=y-box.clientHeight/2
  }
  for(const btn of document.querySelectorAll('.tabs button'))btn.setAttribute('aria-pressed',String(mode===btn.dataset.do))
}
function detail(){
  const e=current,r=record(e)
  $('detail').innerHTML=`<div class="line"><span class="eyebrow">Evidence ${num(e.i)} / ${scene.events.length}</span><div class="spacer"></div>
  <button class="plain star" data-do="star" aria-label="Bookmark event" title="Bookmark event" aria-pressed="${!!r.star}">${icon('bookmark')}</button></div>
  <h2>${e.title}</h2>
  <div class="line meta">${badge(e)}<time>${scene.uploaded?esc(e.timestamp):e.time+' WIB'}</time></div>
  <dl><dt>Source</dt><dd>${esc(e.source)}</dd><dt>Asset</dt><dd>${esc(e.asset)}</dd></dl>
  <h3>Observation</h3><p>${esc(e.observed)}</p>
  ${scene.uploaded?`<details><summary>Original evidence · Line ${e.line+1}</summary><pre>${esc(e.raw)}</pre></details>`:''}
  ${e.tech?`<a class="tech" href="${techniqueUrl(e.tech)}" target="_blank" rel="noopener noreferrer"><code>${e.tech}</code> ${techniques[e.tech]} ${icon('arrow-up-right',16)}</a>`:''}
  <h3>What to verify</h3><p>${e.review}</p>
  <div class="decision"><button class="${r.done?'ok':''}" data-do="done" aria-pressed="${!!r.done}">${icon(r.done?'circle-check':'check')}${r.done?'Reviewed':'Mark reviewed'}</button>
  <button data-do="notes" aria-label="Event notes" title="Event notes" class="${r.note?'withNote':''}">${icon('notebook-pen')}</button></div>`
}
function player(){if(!current)return;
  const list=sequence(), index=list.indexOf(current)
  const play=$('play')
  play.innerHTML=icon(timer?'pause':'play',17)
  play.setAttribute('aria-label',timer?'Pause':'Play sequence')
  play.title=timer?'Pause (space)':'Play sequence (space)'
  play.disabled=list.length<2
  document.querySelector('[data-do=prev]').disabled=index<=0
  document.querySelector('[data-do=next]').disabled=index<0||index===list.length-1
  $('seek').max=Math.max(1,list.length-1)
  $('seek').value=Math.max(0,index)
  $('seek').disabled=list.length<2
  $('seek').setAttribute('aria-valuetext',current.time+' '+current.title)
  $('times').innerHTML=list.length?`<time>${list[0].time}</time><time>${current.time}${scene.uploaded?'':' WIB'}</time><time>${list.at(-1).time}</time>`:''
}
function sequence(){
  return filtered().filter(e=>mode!=='tech'||e.tech)
}
function draw(){if(!current)return;
  const focus=document.activeElement
  const selector=focus?.dataset.do?'[data-do="'+focus.dataset.do+'"]':null
  const region=focus?.closest('#detail,#view,#strip')
  const index=focus?.dataset.event
  $('crumb').textContent=scene.uploaded?'Local file / SSH / Line '+(current.line+1):'Simulation  /  '+scene.id+'  /  '+date(scene)
  $('name').innerHTML=esc(scene.title)+icon('chevron-down',24)
  $('sourceFilter').hidden=!scene.uploaded
  $('mapIP').value=scene.uploaded?current.ip:''
  document.querySelector('[data-do=tech]').hidden=!!scene.uploaded
  $('intro').textContent=scene.summary
  $('filter').value=filter
  renderView()
  detail()
  player()
  $('progress').textContent=scene.events.filter(e=>record(e).done).length+' of '+scene.events.length+' reviewed'
  $('strip').innerHTML=scene.events.map(e=>`<button data-event="${e.i}" aria-pressed="${current===e}"><span>${record(e).done?icon('circle-check',15):num(e.i)} <time>${e.time}</time></span>${e.title}</button>`).join('')
  if(region && !focus.isConnected){
    const key=selector||(index!==undefined?'[data-event="'+index+'"]':null)
    if(key) region.querySelector(key)?.focus({preventScroll:true})
  }
  $('announcer').textContent=caption(current)+' '+current.time
  persist()
}
function pause(){
  clearInterval(timer)
  timer=0
}
function select(e,auto=false){
  if(!auto)pause()
  if(!e)return
  if(!matches(e))filter=''
  if(mode==='tech'&&!e.tech)mode='map'
  current=e
  draw()
}
function step(direction,auto=false){
  const list=sequence(),next=list[list.indexOf(current)+direction]
  if(!next){pause();player();return}
  if(auto&&next===list.at(-1))pause()
  select(next,auto)
}
function togglePlay(){
  if(timer){pause();player();return}
  const list=sequence()
  if(list.length<2)return
  if(current===list.at(-1))select(list[0])
  timer=setInterval(()=>step(1,true),2600/speed)
  player()
}
const modal=$('modal')
function openModal(title,html){
  pause(); player()
  $('modalTitle').textContent=title
  $('modalBody').innerHTML=html
  modal.showModal()
}
function searchResults(){
  const term=$('query').value.trim().toLowerCase()
  $('results').innerHTML=cases.map((c,i)=>{
    const hits=c.events.filter(e=>[c.title,e.id,e.title,e.tech,techniques[e.tech],e.source,e.asset,e.observed,e.time,record(e).note].join(' ').toLowerCase().includes(term))
    if(!hits.length)return ''
    return '<h3>'+c.title+'</h3>'+hits.map(e=>`<button class="option" data-jump="${i}:${e.i}">${icon(e.icon)}<span>${e.title}<small>${e.asset}</small></span><time>${e.time}</time></button>`).join('')
  }).join('')||'<p>No results. Try another asset, time or technique.</p>'
}
function jump(c,index){
  modal.close()
  showHome(false)
  scene=c
  zoom=1
  filter=''
  mode='map'
  select(scene.events[index])
}
function exportData(){
  return {simulation:!scene.uploaded,id:scene.id,title:scene.title,date:scene.date||null,timezone:scene.uploaded?null:'Asia/Jakarta',
    events:scene.events.map(e=>({...e,technique:techniques[e.tech]||null,reviewed:!!record(e).done,marked:!!record(e).star,note:record(e).note||''}))}
}
function download(){
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify(exportData(),null,2)],{type:'application/json'}))
  link.download='LogHunter-'+scene.id+'.json'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),2000)
  modal.close()
}
function printable(){
  if(!$('dashboard').hidden){$('paper').textContent='';return}
  const data=exportData()
  $('paper').innerHTML=`<h1>LogHunter / ${esc(scene.title)}</h1><p>${scene.uploaded?'Local file · SSH':'Simulation '+data.id+' · '+date(scene)+' · WIB'}</p>`+data.events.map(e=>`
  <section><h2>${caption(e)} · ${esc(e.timestamp||e.time)}</h2><b>${esc(e.source)} / ${esc(e.asset)} / Priority ${e.risk}</b>
  <p>${esc(e.observed)}</p><p>Verification: ${e.review}</p>
  ${scene.uploaded?'<p>Line '+(e.line+1)+' · '+esc(e.raw)+'</p>':''}
  ${e.tech?'<p>Reference ATT&amp;CK: '+e.tech+' '+e.technique+'</p>':''}
  <small>${e.reviewed?'Reviewed':'Not reviewed'}${e.marked?' · Bookmarked':''}</small>
  <p class="reportNote">${esc(e.note)}</p></section>`).join('')
}
function mark(key){
  pause()
  const r=record(current)
  r[key]=!r[key]
  const remaining=sequence()
  if(!remaining.includes(current)&&remaining.length)current=remaining[0]
  if(!remaining.length){filter='';mode='map';toast('All selected events updated. Filter cleared.')}
  draw()
}
function applyFilter(){
  pause()
  const remaining=sequence()
  if(!remaining.length){
    mode='list'
    if(!filtered().length){filter='';toast('No matches. Showing all events.')}
  }
  if(!sequence().includes(current))current=sequence()[0]
  draw()
}
function zoomBy(value){
  zoom=value?Math.min(2,Math.max(1,zoom+value)):1
  draw()
}
let lines=[],loadId=0
let logEvents=[],playback=[],cursor=0,fileTimer=0
function stopLog(){
  clearInterval(fileTimer)
  fileTimer=0
  $('filePlay').textContent='Play log'
}
function openFileMap(){
  if(!fileCase)return
  const selected=fileCase.events.find(e=>e.line===playback[cursor]?.line)
  jump(fileCase,selected?.i??0)
  $('name').focus()
}
$('mapIP').onchange=()=>{
  if(scene.uploaded)jump(scene,scene.events.findIndex(e=>e.ip===$('mapIP').value))
}
function showEvent(){
  const e=playback[cursor]
  if(!e)return
  $('fileSeek').value=cursor
  $('filePosition').textContent=`${cursor+1} / ${playback.length} · Line ${e.line+1} · ${e.time} · Login ${e.success?'successful':'failed'}`
  $('fileEvidence').textContent=lines[e.line]
  const failures=e.success?fileCase.events[e.i].prior:0
  $('fileHint').textContent=failures?`Previous failures from this IP for the same account and host — ${failures}. Check with the account owner.`:`Account ${e.user} · Source ${e.ip} · Host ${e.host}`
  const start=Math.max(0,Math.min(cursor-4,playback.length-9))
  $('fileSteps').innerHTML=playback.slice(start,start+9).map((x,i)=>`<button data-log="${start+i}" aria-pressed="${cursor===start+i}" title="Line ${x.line+1}">${start+i+1} · ${x.success?'Success':'Failed'}</button>`).join('')
}
function selectSource(){
  stopLog()
  cursor=0
  const ip=$('ip').value
  playback=logEvents.filter(e=>!ip||ip===e.ip)
  const ok=playback.filter(e=>e.success).length
  $('totals').textContent=`${playback.length} login attempts · ${playback.length-ok} failed · ${ok} successful · In file order`
  $('fileSeek').max=Math.max(1,playback.length-1)
  $('fileSeek').disabled=$('filePlay').disabled=playback.length<2
  showEvent()
}
function playLog(){
  if(fileTimer){stopLog();return}
  if(playback.length<2)return
  if(cursor===playback.length-1)cursor=0
  showEvent()
  $('filePlay').textContent='Pause log'
  fileTimer=setInterval(()=>{
    cursor++
    showEvent()
    if(cursor===playback.length-1)stopLog()
  },1800)
}
$('ip').onchange=selectSource
$('fileSeek').oninput=e=>{stopLog();cursor=Number(e.target.value);showEvent()}
$('fileSteps').onclick=e=>{
  const button=e.target.closest('[data-log]')
  if(!button)return
  stopLog()
  cursor=Number(button.dataset.log)
  showEvent()
  $('fileSteps').querySelector('[aria-pressed=true]')?.focus()
}
function clearFile(){
  ++loadId
  stopLog()
  if(current){
    for(const id of ['name','intro','view','detail','strip','crumb','times','progress'])$(id).textContent=''
    pause()
    scene={events:[],uploaded:true}
    current=scene.events[saved.index]||scene.events[0]
    mode='map';filter='';zoom=1
    showHome(true)
    draw()
  }
  fileCase=null
  fileRecords={}
  $('mapIP').textContent=$('paper').textContent=$('modalBody').textContent=''
  logEvents=[]
  playback=[]
  $('analysis').hidden=true
  for(const id of ['ip','totals','fileSteps','fileEvidence','fileHint','filePosition'])$(id).textContent=''
  lines=[]
  $('upload').value=$('findLine').value=''
  for(const id of ['fileStatus','raw','count','fileTitle'])$(id).textContent=''
  $('reader').hidden=true
}
function preview(){
  const term=$('findLine').value.toLowerCase()
  const page=[]
  let hits=0
  const pretty=$('fileTitle').textContent.toLowerCase().endsWith('.json')
  lines.forEach((line,i)=>{
    if(term&&!line.toLowerCase().includes(term))return
    if(++hits<=500)page.push((i+1)+'  '+line)
  })
  $('count').textContent=hits+' of '+lines.length+' lines'+(hits>500?' · Showing the first 500 results':'')+(pretty?' · Formatted JSON':'')
  $('raw').textContent=page.join('\n')||'No results. Try another term.'
  $('raw').scrollTop=0
}
async function readLog(file){
  if(!file)return
  clearFile()
  const id=loadId
  if(!/\.(txt|log|csv|json)$/i.test(file.name)||!file.size||file.size>5242880){
    $('fileStatus').textContent='Choose a nonempty LOG, TXT, CSV or JSON file up to 5 MiB.'
    return
  }
  $('fileStatus').textContent='Reading file…'
  try{
    let text=await file.text()
    if(id!==loadId)return
    if(!text.trim()||text.includes('\0'))throw Error()
    if(/\.json$/i.test(file.name))text=JSON.stringify(JSON.parse(text),null,2)
    lines=text.split(/\r\n?|\n/)
    if(!lines.at(-1))lines.pop()
    $('fileTitle').textContent=file.name
    $('reader').hidden=false
    $('fileStatus').textContent=''
    logEvents=parseSSH(lines)
    if(logEvents.length){
      const sources=[...new Set(logEvents.map(e=>e.ip))]
      $('ip').innerHTML='<option value="">All source IPs</option>'+sources.map(ip=>`<option>${ip}</option>`).join('')
      $('ip').value=''
      $('analysis').hidden=false
      fileCase=importedCase(file.name,logEvents,lines)
      logEvents=fileCase.events
      selectSource()
      $('mapIP').innerHTML=sources.map(ip=>`<option>${ip}</option>`).join('')
    }
    preview()
    if(fileCase){
      const focus=fileCase.events.find(e=>e.success&&e.risk==='High')||fileCase.events.find(e=>e.risk==='High')||fileCase.events[0]
      cursor=focus.i
      showEvent()
      jump(fileCase,focus.i)
      $('name').focus()
    }else $('fileStatus').textContent='No SSH Accepted or Failed events found. Search the text below.'
  }catch{
    if(id===loadId)$('fileStatus').textContent='Cannot read file. Check UTF-8 encoding or JSON structure.'
  }
}
$('upload').onchange=e=>readLog(e.target.files[0])
$('findLine').oninput=preview
function showHome(home){
  pause()
  stopLog()
  $('dashboard').hidden=!home
  $('investigation').hidden=home
  $('homeButton').setAttribute('aria-pressed',String(home))
  if(home){
    $('caseList').innerHTML=cases.map((c,i)=>`<button class="option" data-jump="${i}:0"><code>${c.id}</code><span><b>${c.title}</b><small>${c.summary}</small><small>${c.events.filter(e=>record(e).done).length} of ${c.events.length} reviewed</small></span>${icon('chevron-right')}</button>`).join('')
    $('resume').textContent=scene.uploaded?'Return to file map':'Open '+scene.id
  }
}
const actions={
  dashboard(){showHome(true);$('homeTitle').focus()},
  resume(){showHome(false);draw();$('name').focus()},
  openFile(){$('upload').click()},
  filePlay:playLog,
  openFileMap,
  replayFile(){
    modal.close()
    showHome(true)
    $('reader').scrollIntoView?.()
    cursor=0
    showEvent()
    playLog()
  },
  clearFile,
  cases(){
    stopLog()
    const fileOption=logEvents.length?`<button class="option" data-do="openFileMap">${icon('git-fork')}<span>File map<small>${esc(fileCase.title)} · ${logEvents.length} events</small></span></button><button class="option" data-do="replayFile">${icon('play')}<span>Replay log<small>${playback.length} matching events</small></span></button>`:''
    openModal('Current file',fileOption+''+cases.map((c,i)=>`<button class="option" data-jump="${i}:0">
    <code>${c.id}</code><span><b>${c.title}</b><small>${c.summary}</small><small>${c.events.filter(e=>record(e).done).length} of ${c.events.length} reviewed · ${date(c)}</small></span>
    ${icon(c===scene?'check':'chevron-right')}</button>`).join(''))
  },
  theme(){saved.light=!saved.light;modeTheme();persist()},
  close(){modal.close()},
  help(){openModal('Investigation guide',`
    <p>Choose a log on the dashboard. Use text search for any supported file. Recognized SSH logins open an interactive map grouped by IP, host and account.</p>
    <p>Playback follows file order. Links do not establish causation. Export your notes before closing the file.</p>
    <dl><dt>/</dt><dd>Search file</dd><dt>Space</dt><dd>Play or pause</dd><dt>← / →</dt><dd>Change event</dd><dt>N</dt><dd>Add note</dd><dt>B</dt><dd>Bookmark</dd><dt>Esc</dt><dd>Close dialog</dd></dl>`)},
  search(){
    showHome(true)
    if($('reader').hidden){$('fileStatus').textContent='Choose a file to search.';return}
    $('findLine').focus()
  },
  notes(){
    const r=record(current)
    openModal('Investigation notes',`<p>${caption(current)} · ${current.time}</p>
    <textarea id="note" maxlength="4000" aria-label="Notes" placeholder="What have you confirmed? What evidence is missing?"></textarea>
    <div class="line"><small id="saveLabel">${scene.uploaded?'Only while this file is open':'Saved in this browser'}</small><div class="spacer"></div><button class="accent" data-do="close">Done</button></div>`)
    $('note').value=r.note||''
    $('note').oninput=()=>{r.note=$('note').value;if(!scene.uploaded){persist();$('saveLabel').textContent=$('storage').textContent}}
    $('note').focus()
    modal.addEventListener('close',()=>{draw()},{once:true})
  },
  export(){
    openModal('Export report',`<p>${esc(scene.title)} · All ${scene.events.length} events and notes, regardless of filters. ${scene.uploaded?'Report includes original log lines.':''}</p>
    <button class="option" data-do="json">${icon('file-json',26)}<span>Download JSON<small>Structured data for further analysis</small></span></button>
    <button class="option" data-do="print">${icon('printer',26)}<span>Print or save PDF<small>Choose Save as PDF in the print dialog</small></span></button>`)
  },
  json:download, print(){modal.close();printable();window.print()},
  done:()=>mark('done'),star:()=>mark('star'),
  map(){mode='map';applyFilter()}, list(){mode='list';applyFilter()},
  tech(){mode='tech';pause();if(!sequence().includes(current)&&sequence().length)current=sequence()[0];draw()},
  reset(){mode='map';filter='';select(current)},
  play:togglePlay,prev:()=>step(-1),next:()=>step(1),
  speed(){
    speed=speed===1 ? 2 : speed===2 ? 0.5 : 1
    $('speed').textContent=speed+'×'
    $('speed').setAttribute('aria-label','Playback speed '+speed+'×')
    if(timer){pause();togglePlay()}
  },
  minus:()=>zoomBy(-.25),plus:()=>zoomBy(.25),'maximize-2':()=>zoomBy(0)
}
document.addEventListener('click',event=>{
  const el=event.target.closest('button')
  if(!el||el.disabled)return
  if(el.dataset.jump){
    const [i,j]=el.dataset.jump.split(':').map(Number)
    jump(cases[i],j)
  }else if(el.dataset.event!==undefined)select(scene.events[Number(el.dataset.event)])
  else actions[el.dataset.do]?.()
})
$('filter').onchange=e=>{filter=e.target.value;applyFilter()}
$('seek').oninput=e=>select(sequence()[Number(e.target.value)])
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||modal.open||e.target.closest('textarea,input,select'))return
  if(!$('dashboard').hidden&&e.key!=='/')return
  if(e.key===' '&&e.target.closest('button,a'))return
  const action={'/':'search',' ':'play',ArrowLeft:'prev',ArrowRight:'next',n:'notes',b:'star','?':'help'}[e.key]
  if(action){e.preventDefault();actions[action]()}
})
window.onbeforeprint=printable
compact.addEventListener('change',()=>{zoom=1;renderView()})
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();stopLog();player()}})
for(const i of document.querySelectorAll('[data-icon]'))i.innerHTML=icon(i.dataset.icon)
modeTheme()
showHome(true)
draw()

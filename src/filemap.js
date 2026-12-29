// Keep all three columns visible while paging through large source groups.
function fileMap(){
  const e=current
  const group=filtered().filter(x=>x.host===e.host&&x.ip===e.ip)
  const pageSize=3
  const offset=Math.floor(group.indexOf(e)/pageSize)*pageSize
  const page=group.slice(offset,offset+pageSize)
  const users=new Map()
  for(const x of page){
    if(!users.has(x.user))users.set(x.user,[])
    users.get(x.user).push(x)
  }
  const height=compact.matches?330:390
  const paths=[],nodes=[]
  const y=i=>height/2-22+(i-(page.length-1)/2)*(compact.matches?101:118)
  const node=(x,pos,title,sub,active,event,kind)=>{
    const attrs=event?'data-event="'+event.i+'" aria-pressed="'+(event===e)+'"':''
    const tag=event?'button':'div'
    const glyph=event?eventGlyph(event):`<span class="glyph" data-glyph="${kind}">${icon(kind,26)}</span>`
    nodes.push(`<${tag} class="fileNode ${active?'linked':''}" style="left:${x}%;top:${pos}px" title="${esc(title+' · '+sub)}" ${attrs}>
      ${glyph}<b>${esc(title)}</b><small>${esc(sub)}</small></${tag}>`)
  }
  function connect(a,b,start,end,active){
    const middle=(a+b)/2
    paths.push(`<path class="${active?'traced':''}" d="M${a},${start} C${middle},${start} ${middle},${end} ${b},${end}"/>`)
  }
  node(16,height/2-22,e.ip,'Host '+e.host,true,null,'network')
  let i=0
  for(const [user,attempts] of users){
    const pos=y(i+(attempts.length-1)/2)
    connect(16,49,height/2-22,pos,user===e.user)
    node(49,pos,user,'SSH account',user===e.user,null,'laptop')
    for(const attempt of attempts){
      connect(49,83,pos,y(i),attempt===e)
      node(83,y(i++),attempt.title,num(attempt.i)+' · '+attempt.time,attempt===e,attempt)
    }
  }
  const button=(idx,label)=>group[idx]?`<button data-event="${group[idx].i}">${label}</button>`:''
  return `<div class="stage"><div class="mapScroll" id="fileScroll">
    <div class="fileDiagram" style="width:${zoom*100}%;height:${height}px;min-height:0">
    <svg class="roads" aria-hidden="true" viewBox="0 0 100 ${height}" preserveAspectRatio="none">${paths.join('')}</svg>${nodes.join('')}</div></div>
    <div class="legend fileNav">${button(offset-1,'Previous')}${offset+1}–${offset+page.length} / ${group.length} ${button(offset+pageSize,'Next')}</div>
    <div class="zooms">${[['minus','Zoom out'],['maximize-2','Reset zoom'],['plus','Zoom in']].map(([id,label])=>`<button class="plain" data-do="${id}" aria-label="${label}" title="${label}">${icon(id,16)}</button>`).join('')}</div></div>`
}

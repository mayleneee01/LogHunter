// File evidence stays in memory. Never infer causation or a time zone from line order.
function parseSSH(rows){
  const events=[]
  const pattern=/^(?:<\d{1,3}>)?([A-Za-z]{3}\s+\d{1,2}\s+\d\d:\d\d:\d\d|\d{4}-\d\d-\d\d[T ]\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:?\d\d)?)\s+(\S+)\s+sshd(?:-session)?(?:\[\d+\])?:\s+(Failed|Accepted) (\S+) for (?:invalid user )?(\S+) from ([a-fA-F0-9.:]+) port (\d+)\b/
  rows.forEach((line,i)=>{
    const hit=line.match(pattern)
    if(!hit || Number(hit[7])>65535)return
    let ip
    try{
      const raw=hit[6]
      if(!raw.includes(':')&&!/^\d{1,3}(?:\.\d{1,3}){3}$/.test(raw))return
      ip=new URL('http://'+(raw.includes(':')?'['+raw+']':raw)).hostname.replace(/[\[\]]/g,'')
    }catch{return}
    events.push({line:i,time:hit[1],host:hit[2],success:hit[3]==='Accepted',method:hit[4],user:hit[5],ip})
  })
  return events
}
function importedCase(name,input,rows){
  const last=new Map(),failures=new Map()
  const events=input.map((e,i)=>{
    const key=JSON.stringify([e.host,e.ip,e.user])
    const prior=failures.get(key)||0
    const parent=last.get(key)??-1
    last.set(key,i)
    failures.set(key,e.success?0:prior+1)
    const title=e.success?'Login successful':'Login failed'
    return {...e,id:'file-'+e.line,i,parent,title,source:e.ip,asset:e.user+' @ '+e.host,prior,
      timestamp:e.time,time:e.time.match(/\d\d:\d\d:\d\d/)?.[0]||'?',raw:rows[e.line],
      risk:e.success?(prior>=3?'High':prior?'Medium':'Low'):(prior>=2?'High':'Medium'),
      icon:e.success?'fingerprint':'key-round',tech:'',
      observed:title+' using '+e.method+'. '+(prior?prior+' previous failures for the same account, IP and host since the log began or the last success.':''),
      review:e.success?'Check the time and device with the account owner. A successful login alone does not prove compromise.':'Compare with normal account activity and review subsequent attempts.'}
  })
  const ok=events.filter(e=>e.success).length
  return {id:'SSH',uploaded:true,title:name,events,
    summary:events.length+' SSH attempts across '+rows.length+' lines · '+(events.length-ok)+' failed · '+ok+' successful. The map groups attempts by IP, host and account in file order.'}
}

import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const {parseSSH,importedCase}=runInNewContext(readFileSync(new URL('../src/import.js',import.meta.url),'utf8')+'\n;({parseSSH,importedCase})',{URL})
const row=(status='Failed',user='demo',host='alpha',ip='192.0.2.8')=>
  `Jan  1 12:00:00 ${host} sshd[123]: ${status} password for ${user} from ${ip} port 4455 ssh2`
test('Recognize SSH records and preserve source line numbers',()=>{
 const events=parseSSH(['unrelated text',row(),row('Accepted','demo','alpha','2001:db8::1')])
 assert.equal(events.length,2)
 assert.equal(events[0].line,1)
 assert.equal(events[1].success,true)
})
test('Group attempts by account, source and host, resetting after success',()=>{
 const lines=[row(),row(),row(),row('Accepted','other'),row('Accepted','demo','beta'),row('Accepted','demo','alpha','192.0.2.9'),row('Accepted'),row('Accepted')]
 const {events}=importedCase('test',parseSSH(lines),lines)
 assert.deepEqual(Array.from(events.slice(3),e=>e.prior),[0,0,0,3,0])
 assert.equal(events[6].risk,'High')
 assert.equal(events[6].raw,lines[6])
})

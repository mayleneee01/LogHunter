import {readFileSync as read, writeFileSync as write} from 'node:fs'
const source=name=>read('src/'+name,'utf8')
const js=['const icons='+source('icons.json'),source('cases.js'),source('import.js'),source('filemap.js'),source('app.js')].join(';\n')
new Function(js)
const html=source('shell.html').replace('/* CSS */',()=>source('style.css')).replace('/* JS */',()=>js)
const attribution=read('LICENSE','utf8')+'\nLucide icons\n'+read('LUCIDE-LICENSE.txt','utf8').replaceAll('--','- -')
write('index.html',html+'\n<!-- LogHunter\n'+attribution+'\n-->\n')

import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFileSync} from 'node:fs'
const env={...process.env,PORT:'3198',DB:':memory:',HOST_PUBLIC:'',CATALOG:'',SALES:''}
for(const k of ['admin','analyst','reader','writer'])env[k]=crypto.randomUUID()
const child=spawn(process.execPath,['backend/server.js'],{env,stdio:['ignore','pipe','inherit']})
try{
 await once(child.stdout,'data')
 async function api(path,body={},key='',status=200){
 const r=await fetch('http://127.0.0.1:3198/'+path,{method:'POST',headers:{Authorization:'Bearer '+key},body:JSON.stringify(body)})
 if(r.status!==status)throw Error(path+await r.text())
 return path==='export'?Buffer.from(await r.arrayBuffer()):r.json()
 }
 const login=async user=>(await api('login',{user,password:env[user]})).key
 const a=await login('admin'),v=await login('analyst')
 await api('state',{},env.writer,401)
 await api('agent/inventory',{},a,401)
 const row=['RUN9','Runner',4500,40,7]
 await api('create',{row},v,403)
 await api('create',{row},a)
 const update={sku:'RUN9',city:'Mumbai',qty:15}
 await api('agent/set_stock',update,env.reader,403)
 await api('agent/set_stock',update,env.writer)
 assert.equal((await api('agent/products',{},env.reader)).find(p=>p.sku==='RUN9').Mumbai,15)
 await api('delete',{sku:'RUN9'},a)
 const t=(await api('state',{},a)).plans[0]
 await api('transfer',t,a);await api('transfer',t,a,400)
 for(const kind of ['sales','inventory'])for(const fmt of ['xlsx','csv']){
 const f=await api('export',{kind,fmt},v)
 await api('import',{kind,fmt,file:f.toString('base64')},a)
 }
 const call=async(method,params)=>(await api('mcp',{jsonrpc:'2.0',id:1,method,params},env.reader)).result
 assert.ok((await call('initialize')).serverInfo)
 assert.equal((await call('tools/list')).tools.length,4)
 assert.ok((await call('tools/call',{name:'inventory'})).content)
 assert.ok((await call('tools/call',{name:'set_stock',arguments:update})).isError)
 new Function(readFileSync('frontend/index.html','utf8').split('<script>')[1].split('</script>')[0])
 console.log('PASS auth, RBAC, CRUD, transfers, CSV, Excel, agent APIs, MCP and UI syntax')
}finally{child.kill()}


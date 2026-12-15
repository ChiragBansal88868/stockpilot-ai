import {interpret} from './interpret.js'
import http from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {rpc} from '../mcp-server/rpc.js'
const token=()=>randomBytes(24).toString('hex'),local=!process.env.HOST_PUBLIC
if(local&&!existsSync('.env'))writeFileSync('.env',['admin','analyst','reader','writer'].map(k=>k+'='+token().slice(0,20)).join('\n'))
if(existsSync('.env'))process.loadEnvFile()
const env=process.env,roles=['admin','analyst','reader','writer']
if(roles.some(k=>!env[k]||env[k].length<12)||new Set(roles.map(k=>env[k])).size!==4)throw Error('Configure four unique credentials')
const db=new DatabaseSync(env.DB||'pilot.db'),sql=s=>db.prepare(s),all=(s,...a)=>sql(s).all(...a)
db.exec('CREATE TABLE IF NOT EXISTS inventory(sku TEXT PRIMARY KEY,name TEXT,price INTEGER,Delhi INTEGER,Mumbai INTEGER);CREATE TABLE IF NOT EXISTS sales(day TEXT,sku TEXT REFERENCES inventory,city TEXT,units INTEGER,revenue INTEGER,PRIMARY KEY(day,sku,city));CREATE TABLE IF NOT EXISTS audit(time TEXT,actor TEXT,event TEXT);')
const check=(ok,msg='Invalid input')=>{if(!ok)throw Error(msg)}
const cities=['Delhi','Mumbai'],headers={inventory:['sku','name','price','Delhi','Mumbai'],sales:['day','sku','city','units','revenue']}
function number(x){
 check(/^\d{1,8}$/.test(String(x)),'Expected a non-negative whole number')
 return +x
}
function put(kind,row,create=false){
 check(row.length===5)
 const sku=row[kind==='sales'?1:0]
 check(/^[A-Z0-9][A-Z0-9_-]{0,29}$/.test(sku),'Invalid SKU')
 if(kind==='sales'){
 const [day,,city,u,r]=row
 check(/^\d{4}-\d\d-\d\d$/.test(day)&&new Date(day).toISOString().slice(0,10)===day&&cities.includes(city))
 sql('INSERT OR REPLACE INTO sales VALUES(?,?,?,?,?)').run(day,sku,city,number(u),number(r))
 }else{
 const [,name,p,d,m]=row
 check(typeof name==='string'&&/^[a-z0-9][^<>]{0,79}$/i.test(name),'Invalid product name')
 sql('INSERT INTO inventory VALUES(?,?,?,?,?)'+(create?'':' ON CONFLICT(sku) DO UPDATE SET name=excluded.name,price=excluded.price,Delhi=excluded.Delhi,Mumbai=excluded.Mumbai')).run(sku,name,number(p),number(d),number(m))
 }
}
function batch(kind,rows){
 check(Object.hasOwn(headers,kind)&&rows.length>1&&JSON.stringify(rows[0])===JSON.stringify(headers[kind]),'Check column names and order')
 const seen=new Set()
 rows.slice(1).forEach((r,i)=>{
 const key=JSON.stringify(r.slice(0,kind==='sales'?3:1))
 check(!seen.has(key),'Duplicate on row '+(i+2));seen.add(key)
 try{put(kind,r)}catch(e){throw Error('Row '+(i+2)+': '+e.message)}
 })
}
function transaction(role,event,fn){
 db.exec('BEGIN IMMEDIATE')
 try{fn();sql("INSERT INTO audit VALUES(datetime('now'),?,?)").run(role,event);db.exec('COMMIT')}
 catch(e){db.exec('ROLLBACK');throw e}
}
const sheet=(mode,fmt,input)=>execFileSync(env.PYTHON||'python',['backend/sheet.py',mode,fmt],{input,timeout:8000,stdio:['pipe','pipe','pipe']})
if(!all('SELECT * FROM audit LIMIT 1').length)transaction('system','Catalog loaded',()=>{
 batch('inventory',JSON.parse(sheet('read','csv',readFileSync(env.CATALOG||'sample-data/catalog.csv'))))
 if(env.SALES)batch('sales',JSON.parse(sheet('read','csv',readFileSync(env.SALES))))
 else all('SELECT * FROM inventory').forEach(({sku,price},i)=>cities.forEach((city,j)=>{
 for(let n=0;n<30;n++){
 const u=1+(i*3+n*n+j*2+n*i)%6
 put('sales',[new Date(Date.now()-n*86400000).toISOString().slice(0,10),sku,city,u,u*price])
 }
 }))
})
const inventory=()=>all('SELECT * FROM inventory ORDER BY sku'),sales=()=>all('SELECT * FROM sales ORDER BY day DESC')
function recommend(){
 const totals=all("SELECT sku,city,sum(units) u FROM sales WHERE day BETWEEN date('now','-6 days') AND date('now') GROUP BY sku,city")
 return inventory().flatMap(p=>cities.map((to,i)=>{
 const from=cities[1-i],target=c=>totals.find(x=>x.sku===p.sku&&x.city===c)?.u||0
 return {sku:p.sku,from,to,qty:Math.min(target(to)-p[to],p[from]-target(from)),target:target(to)}
 })).filter(x=>x.qty>0)
}
const sessions=new Map()
http.createServer(async(req,res)=>{
 const send=(x,status=200,type='application/json')=>{
 res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'})
 res.end(type==='application/json'?JSON.stringify(x):x)
 }
 try{
 const path=req.url
 if(path==='/'&&req.method==='GET')return send(readFileSync('frontend/index.html'),200,'text/html; charset=utf-8')
 if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)return send({},403)
 if(path==='/mcp'&&req.method!=='POST')return send({},405)
 let raw=''
 req.setEncoding('utf8')
 for await(const part of req){raw+=part;check(raw.length<3000000)}
 const b=JSON.parse(raw||'{}')
 if(path==='/login'){
 if(!['admin','analyst'].includes(b.user)||env[b.user]!==b.password)return send({error:'Invalid login'},401)
 const key=token();sessions.set(key,{role:b.user,until:Date.now()+28800000});return send({key})
 }
 const key=req.headers.authorization?.match(/^Bearer (.+)$/)?.[1],session=sessions.get(key)
 const agent=path.startsWith('/agent/')||path==='/mcp'
 const role=agent?['reader','writer'].find(k=>env[k]===key):session?.until>Date.now()?session.role:null
 if(!role)return send({error:'Authentication required'},401)
 const allow=()=>{if(!['admin','writer'].includes(role))throw Error('Permission denied')}
 function run(name,a){
 if(name==='inventory'||name==='products')return inventory()
 if(name==='sales')return sales()
 if(name==='recommend')return recommend()
 if(name==='me')return {role,write:role==='writer'}
 check(name==='set_stock'&&req.method==='POST','Unknown tool');allow()
 check(cities.includes(a.city))
 transaction(role,'Set '+a.sku+' '+a.city+' to '+a.qty,()=>check(sql('UPDATE inventory SET '+a.city+'=? WHERE sku=?').run(number(a.qty),a.sku).changes,'SKU missing'))
 return {ok:true}
 }
 if(path==='/mcp'){const result=rpc(b,run);return result?send(result):send(null,202)}
 if(agent)return send(run(path.slice(7),b))
 if(path==='/interpret'&&!agent)return send(await interpret(b.prompt))
 if(path==='/logout'){sessions.delete(key);return send({})}
 if(path==='/export'){
 check(Object.hasOwn(headers,b.kind)&&['csv','xlsx'].includes(b.fmt))
 return send(sheet('write',b.fmt,JSON.stringify([headers[b.kind],...(b.kind==='sales'?sales():inventory()).map(Object.values)])),200,'application/octet-stream')
 }
 if(path!=='/state'){
 allow()
 check(req.method==='POST')
 if(path==='/stock')run('set_stock',b)
 else transaction(role,path+' '+(b.sku||b.kind||b.row?.[0]||''),()=>{
 if(path==='/create'||path==='/edit'){
 if(path==='/edit')check(sql('SELECT sku FROM inventory WHERE sku=?').get(b.row[0]))
 put('inventory',b.row,path==='/create')
 }else if(path==='/delete')check(sql('DELETE FROM inventory WHERE sku=?').run(b.sku).changes,'SKU missing')
 else if(path==='/transfer'){
 const t=recommend().find(x=>x.sku===b.sku&&x.qty===b.qty&&x.to===b.to)
 check(t,'Refresh recommendations')
 sql('UPDATE inventory SET '+t.from+'='+t.from+'-?,'+t.to+'='+t.to+'+? WHERE sku=?').run(t.qty,t.qty,t.sku)
 }else if(path==='/import'){
 check(['xlsx','csv'].includes(b.fmt))
 batch(b.kind,JSON.parse(sheet('read',b.fmt,Buffer.from(b.file,'base64'))))
 }else throw Error('Unknown operation')
 })
 }
 send({role,brand:new URL(env.BRAND_URL||'https://www.nike.com/in/men').hostname.replace(/^www\./,''),inventory:inventory(),sales:sales(),plans:recommend(),audit:all('SELECT * FROM audit ORDER BY rowid DESC LIMIT 30')})
 }catch(e){send({error:e.message.includes('FOREIGN KEY')?'Check SKU or linked sales':e.message.slice(-300)},e.message==='Permission denied'?403:400)}
}).listen(+env.PORT||3000,local?'127.0.0.1':'0.0.0.0',()=>console.log('StockPilot ready'))



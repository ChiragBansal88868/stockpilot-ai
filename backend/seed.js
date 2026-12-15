import {DatabaseSync} from 'node:sqlite'
import {readFileSync,existsSync} from 'node:fs'
// From the project root: node backend/seed.js demo.db
const path=process.argv[2]||'pilot.db'
if(existsSync(path))throw Error('Choose a new database filename')
const db=new DatabaseSync(path)
db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'))
const rows=readFileSync(new URL('../sample-data/catalog.csv',import.meta.url),'utf8').trim().split(/\r?\n/).slice(1)
db.exec('BEGIN')
const product=db.prepare('INSERT INTO inventory VALUES(?,?,?,?,?)')
const sale=db.prepare('INSERT INTO sales VALUES(?,?,?,?,?)')
rows.forEach((line,i)=>{
 const [sku,name,p,d,m]=line.split(',')
 product.run(sku,name,+p,+d,+m)
 for(const [j,city] of ['Delhi','Mumbai'].entries())for(let n=0;n<30;n++){
 const units=1+(i*3+n*n+j*2+n*i)%6
 sale.run(new Date(Date.now()-n*86400000).toISOString().slice(0,10),sku,city,units,units*p)
 }
})
db.exec("INSERT INTO audit VALUES(datetime('now'),'system','Catalog loaded');COMMIT")
console.log(db.prepare('SELECT count(*) AS products FROM inventory').get(),db.prepare('SELECT count(*) AS sales FROM sales').get())
db.close()

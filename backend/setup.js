import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
const [url,db,catalog,sales]=process.argv.slice(2)
if(!url||!db||!catalog||new URL(url).protocol!=='https:'||existsSync(db)||!existsSync(catalog)||(sales&&!existsSync(sales)))throw Error('Supply https brand URL, NEW database path, catalog CSV and optional sales CSV')
Object.assign(process.env,{BRAND_URL:url,DB:resolve(db),CATALOG:resolve(catalog),SALES:sales?resolve(sales):''})
await import('./server.js')

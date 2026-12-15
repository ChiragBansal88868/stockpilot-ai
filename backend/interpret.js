// Translate language to a small command grammar. All writes still require confirmation.
export async function interpret(prompt){
 if(!process.env.MODEL_KEY)throw Error('No model configured. Use Try a command.')
 const r=await fetch(process.env.MODEL_URL||'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',{
 method:'POST',signal:AbortSignal.timeout(15000),
 headers:{Authorization:'Bearer '+process.env.MODEL_KEY,'Content-Type':'application/json'},
 body:JSON.stringify({model:process.env.MODEL_NAME||'gemini-2.5-flash',messages:[
 {role:'system',content:'Translate into exactly one StockPilot command without formatting. Examples: Show sales dashboard for Mumbai last 7 days | Show units sold last 30 days | Show inventory below 10 in Delhi | Show PEG42 | Add RUN9 Demo Runner price 4999 Delhi 50 Mumbai 5 | Set RUN9 Mumbai to 20 | Delete RUN9 | Upload inventory | Download sales Excel | Recommend transfers. Only Delhi and Mumbai. Never invent missing write parameters. Return UNKNOWN for unsupported requests.'},
 {role:'user',content:String(prompt).slice(0,600)}]})})
 if(!r.ok)throw Error('Check model credentials or availability')
 return {command:(await r.json()).choices[0].message.content.trim()}
}

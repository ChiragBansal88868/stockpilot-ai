const tools={
 inventory:['Read product stock',{}],sales:['Read sales history',{}],recommend:['Review seven-day stock gaps',{}],
 set_stock:['Set absolute inventory with writer credentials',{sku:{type:'string'},city:{type:'string',enum:['Delhi','Mumbai']},qty:{type:'integer',minimum:0}}]
}
export function rpc({method,id,params},run){
 const reply={id,jsonrpc:'2.0'}
 if(method?.startsWith('notifications/'))return null
 if(method==='initialize')reply.result={protocolVersion:'2025-03-26',serverInfo:{name:'StockPilot',version:'1.0'},capabilities:{tools:{}}}
 else if(method==='ping')reply.result={}
 else if(method==='tools/list')reply.result={tools:Object.entries(tools).map(([name,[description,properties]])=>({name,description,inputSchema:{type:'object',properties,required:Object.keys(properties),additionalProperties:false}}))}
 else if(method==='tools/call'){
  try{reply.result={content:[{type:'text',text:JSON.stringify(run(params.name,params.arguments||{}))}]}}
  catch(e){reply.result={isError:true,content:[{type:'text',text:e.message}]}}
 }else reply.error={code:-32601,message:'Method not found'}
 return reply
}

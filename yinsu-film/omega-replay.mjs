// Reproduce the four-node experiment against the repository's actual scheduler.
// From yinsu-film, run: node omega-replay.mjs  (Node >= 22.13).
// Local substitutes stand in for database, event transport, logging and enums.
// The GraphRuntime class body is loaded from the checkout without edits.
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import assert from 'node:assert/strict'
const path=new URL('../packages/core/src/runtime/GraphRuntime.ts',import.meta.url)
const raw=readFileSync(path,'utf8')
const start=raw.indexOf('export class GraphRuntime')
assert(start>0)
const source=stripTypeScriptTypes(raw.slice(start),{mode:'transform'})
const deps=`import {randomUUID as nanoid} from 'node:crypto'
const state=new Proxy({}, {get:(t,k)=>k})
const RunState=state, NodeState=state, ErrorType=state
const fromNativeError=e=>e,log={info(){},error:console.error}
`
const { GraphRuntime }=await import('data:text/javascript;base64,'+Buffer.from(deps+source).toString('base64'))
const runs=new Map(), steps=[], events=[], listed=[], records=[]
const runRepo={
 create:r=>runs.set(r.runId,r),findById:id=>runs.get(id),
 updateState:(id,state)=>Object.assign(runs.get(id),{state}),
 complete:(id,fields)=>Object.assign(runs.get(id),fields)
}
const stepRepo={
 create:s=>steps.push(s),createMany:ss=>steps.push(...ss),
 findByRunId:id=>steps.filter(s=>s.runId===id),
 updateState:(id,state,data)=>Object.assign(steps.find(s=>s.stepId===id),{state},data)
}
const graph={id:'flange',version:1,nodes:['读入尺寸','校验边距','均布孔位','导出坐标'].map((label,i)=>({id:String(i),type:'tool',label}))}
const round=x=>Math.round(x*1000)/1000||0
const runner={
 async run(node,ctx,emit,change){
   const {D,dd,pcd,d,N}=ctx.globalInput
   let output
   switch(node.id){
     case '0': output={D,dd,pcd,d};break
     case '1':
       output={inner:(pcd-dd-d)/2,outer:(D-pcd-d)/2}
       assert(Math.min(output.inner,output.outer)>0);break
     case '2':
       output=Array.from({length:N},(_,i)=>[Math.cos,Math.sin].map(f=>round(pcd/2*f(2*Math.PI*i/N))));break
     case '3': output={N,CSV:ctx.previousOutput.map(row=>row.join(',')).join('\n')};break
   }
   listed.push([node.label,output]);change('COMPLETED');emit({output})
   return {output}
 }
}
const rt=new GraphRuntime(runner,runRepo,stepRepo,{append:e=>records.push(e)},e=>events.push(e.type))
async function finish(id){
 for(let i=0;i<200&&rt.getActiveRunState(id);i++)await new Promise(r=>setTimeout(r,1))
 assert.equal(runs.get(id).state,'COMPLETED')
 return stepRepo.findByRunId(id)
}
const data={D:120,dd:50,pcd:90,d:8,N:6}
const first=await rt.startRun(graph,data)
const parent=await finish(first)
const second=await rt.forkRun(first,parent[2].stepId,graph,{...data,N:8})
const fork=(await finish(second)).map(s=>[s.nodeLabel,s.inherited])
const observed={states:[first,second].map(id=>runs.get(id).state),fork,listed,events}
assert.deepEqual(observed,JSON.parse(readFileSync(new URL('./trace.json',import.meta.url),'utf8')))
assert.equal(records.length,6)
assert.equal(runs.get(first).output.N,6)
assert.equal(runs.get(second).output.N,8)
console.log('Omega Agent replay verified. Two records inherited, two nodes rerun. All events and coordinates match trace.json.')

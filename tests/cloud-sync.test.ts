import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {kitchenApi} from '../worker/index.ts';
import {initial} from '../src/model.ts';
function setup(){
 const db=new DatabaseSync(':memory:');db.exec(readFileSync('drizzle/0000_kitchen.sql','utf8'));
 const env={DB:{prepare(sql:string){const stmt=db.prepare(sql);let args:unknown[]=[];const p={bind(...a:unknown[]){args=a;return p},async first<T>():Promise<T|null>{return (stmt.get(...args as any[]) as T)||null},async run(){return {meta:{changes:Number(stmt.run(...args as any[]).changes)}}}};return p}}};
 function req(user:string|null,method='GET',body?:unknown,origin='https://test.local'){return kitchenApi(new Request('https://test.local/api/kitchen',{method,headers:{...(user?{'oai-authenticated-user-id':user}:{}),...(body?{'Content-Type':'application/json',Origin:origin}:{})},...(body?{body:JSON.stringify(body)}:{})}),env)}
 return {req,db};
}
test('authenticated accounts isolated and anonymous access rejected',async()=>{const {req,db}=setup();assert.equal((await req(null)).status,401);const state=initial();state.settings.country='Australia';state.settings.currency='AUD';assert.equal((await req('alice','PUT',{state,expectedRevision:0})).status,200);assert.equal((await (await req('bob')).json()).state,null);assert.equal((await (await req('alice')).json()).state.settings.currency,'AUD');db.close()});
test('compare and swap prevents concurrent writes and records survive reads',async()=>{const {req,db}=setup();const a=initial();const b=initial();a.settings.country='Australia';b.settings.country='Japan';assert.equal((await req('alice','PUT',{state:a,expectedRevision:0})).status,200);assert.equal((await req('alice','PUT',{state:b,expectedRevision:0})).status,409);assert.equal((await req('alice','PUT',{state:b,expectedRevision:1})).status,200);assert.equal((await req('alice','PUT',{state:a,expectedRevision:1})).status,409);assert.equal((await (await req('alice')).json()).state.settings.country,'Japan');db.close()});
test('cross-origin, malformed and spoofed revision requests fail closed',async()=>{const {req,db}=setup();assert.equal((await req('alice','PUT',{state:initial(),expectedRevision:0},'https://other.local')).status,403);assert.equal((await req('alice','PUT',{state:{},expectedRevision:0})).status,400);assert.equal((await req('alice','PUT',{state:initial(),expectedRevision:-1})).status,400);assert.equal((await req('alice','PUT',{state:initial(),expectedRevision:5})).status,409);assert.equal((await (await req('alice')).json()).state,null);db.close()});
test('per-isolate burst guard refuses repeated authenticated reads without affecting another account',async()=>{const {req,db}=setup();for(let i=0;i<40;i++)assert.equal((await req('bursttest')).status,200);assert.equal((await req('bursttest')).status,429);assert.equal((await req('otherburst')).status,200);db.close()});

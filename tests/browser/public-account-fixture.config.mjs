// Explicit isolated QA server. Never load this config for production.
import {resolve} from 'node:path';
const records=new Map();
function mockKitchen(req,res,next){
 if(req.url!=='/__fixture/public-kitchen')return next();
 try{
  const token=(req.headers.authorization||'').slice(7),payload=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString());
  if(payload.iss!=='https://securetoken.google.com/spoonhop-fixture'||payload.email_verified!==true||!payload.sub)throw Error('No test identity');
  const uid=payload.sub,current=records.get(uid)||{revision:0,state:null};
  const send=(status,value)=>{res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify(value));};
  if(req.method==='GET')return send(200,current);
  if(req.method!=='PUT')return send(405,{});
  let raw='';req.on('data',b=>{raw+=b});req.on('end',()=>{try{
   const data=JSON.parse(raw),actual=records.get(uid)?.revision||0;
   if(data.revision!==actual)return send(409,{});
   const next={state:data.state,revision:actual+1,updatedAt:Date.now()};records.set(uid,next);send(200,next)
  }catch{send(400,{})}});
 }catch{res.writeHead(401);res.end('{}')}
}
export default {
 define:{__SPOONHOP_BUILD__:JSON.stringify('public-auth-fixture-only')},
 plugins:[{name:'spoonhop-public-auth-test-only', enforce:'pre',
  resolveId(id,importer){if(id==='./publicFirestore.ts'&&importer?.endsWith('/src/sync.ts'))return resolve('tests/browser/fixtures/publicFirestoreFixture.ts')},
  configureServer(server){server.middlewares.use(mockKitchen)},
  configurePreviewServer(server){server.middlewares.use(mockKitchen)}
 }],
 build:{outDir:'dist-public-account-fixture',minify:false,cssMinify:false,reportCompressedSize:false},
 server:{host:'127.0.0.1',port:4195,strictPort:true},
 preview:{host:'127.0.0.1',port:4195,strictPort:true},
};

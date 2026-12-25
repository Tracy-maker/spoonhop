import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const base='https://storage.googleapis.com/tfjs-models/savedmodel/ssdlite_mobilenet_v2/';
const expected={
 'model.json':'3770b2528339b1e3340cb74360e1e40401816b009779aeb8d0cce3a4353ea3a9',
 'group1-shard1of5':'0e7af0f713e98521252321f7f84892c31cefccccec3ac64c84e5065b75ed5646',
 'group1-shard2of5':'74cc6cfc2c4510c9cd81b8ad4cebf6f6a8f305119bb365ce0eb96276da38519a',
 'group1-shard3of5':'50383033f893eae136392a403e8f70ade5efd90867df5695c4ca5ac640e14f38',
 'group1-shard4of5':'d856dc534c780068bbf6c666ce1516df2c8433d87578aa31fcdf197de7058cc2',
 'group1-shard5of5':'3d356f1fb6dfca6af78c56db34d9326706d0196e303f9de6b04f236ca79ed309'};
const digest=data=>createHash('sha256').update(data).digest('hex');
await mkdir('public/vision',{recursive:true});
for(const [file,hash] of Object.entries(expected)){
 const dest='public/vision/'+file;
 const cached=await readFile(dest).catch(()=>null);
 if(cached&&digest(cached)===hash)continue;
 const res=await fetch(base+file,{signal:AbortSignal.timeout(40000),redirect:'error'});
 if(!res.ok)throw Error('Vision model download failed: '+file);
 const bytes=Buffer.from(await res.arrayBuffer());
 if(digest(bytes)!==hash)throw Error('Vision model hash mismatch: '+file);
 await writeFile(dest,bytes);
}

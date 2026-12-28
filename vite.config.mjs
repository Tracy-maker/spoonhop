import {defineConfig} from 'vite';
import {createHash} from 'node:crypto';
import {readdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
const hash=createHash('sha256');
function add(path){for(const entry of readdirSync(path,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en'))){const p=join(path,entry.name);if(entry.isDirectory())add(p);else if(entry.isFile()){hash.update(p+'\0');hash.update(readFileSync(p));}}}
for(const dir of ['src','public'])add(dir);
for(const p of ['index.html','package-lock.json','vite.config.mjs']){hash.update(p+'\0');hash.update(readFileSync(p));}
const id=hash.digest('hex').slice(0,16);
export default defineConfig({base:'/spoonhop/',define:{__SPOONHOP_BUILD__:JSON.stringify(id)},plugins:[{name:'spoonhop-build-identity',closeBundle(){const sw=readFileSync('dist/sw.js','utf8');if(!sw.includes('__SPOONHOP_BUILD_ID__'))throw Error('Missing worker build marker');writeFileSync('dist/sw.js',sw.replaceAll('__SPOONHOP_BUILD_ID__',id));writeFileSync('dist/build-info.json',JSON.stringify({build:id,label:'Living Kitchen public demo'}));for(const legacy of ['dish-photos','fridge-food','dishes','kitchen-table-v3.jpg'])rmSync('dist/'+legacy,{recursive:true,force:true});}}]});

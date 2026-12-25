// Worker + static assets format used by the Cloudflare Sites build.
import {mkdir,cp,readFile,writeFile,readdir,rename} from 'node:fs/promises';
import {build} from 'esbuild';
const hosting=JSON.parse(await readFile('.openai/hosting.json','utf8').catch(e=>{if(e.code==='ENOENT'&&process.env.CI)return JSON.stringify({project_id:'ci-local-only',d1:'DB'});throw e}));
if(hosting.static||hosting.d1!=='DB')throw Error('Worker manifest needs D1 and no static mode');
await mkdir('dist/client',{recursive:true});
for(const file of await readdir('dist'))if(!['client','server','.openai'].includes(file))await rename('dist/'+file,'dist/client/'+file);
await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});
await build({entryPoints:['worker/index.ts'],bundle:true,format:'esm',platform:'browser',target:'es2022',outfile:'dist/server/index.js'});
await writeFile('dist/server/wrangler.json',JSON.stringify({name:'spoonhop',main:'index.js',compatibility_date:'2026-12-01',assets:{directory:'../client',binding:'ASSETS',run_worker_first:true},d1_databases:[{binding:'DB',database_name:'spoonhop',database_id:'00000000-0000-4000-8000-000000000000'}]},null,2));
await writeFile('dist/.openai/hosting.json',JSON.stringify(hosting,null,2));
await cp('drizzle','dist/.openai/drizzle',{recursive:true});

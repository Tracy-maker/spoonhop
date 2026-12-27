import {spawn} from 'node:child_process';
const local='http://127.0.0.1:4184';
const server=spawn(process.execPath,['scripts/acceptance-server.mjs'],{stdio:'inherit'});
const run=file=>new Promise((resolve,reject)=>{const child=spawn(process.execPath,[file],{stdio:'inherit',env:process.env});child.on('exit',code=>code===0?resolve():reject(Error(file+' failed: '+code)));child.on('error',reject)});
try{
 let ready=false;for(let i=0;i<30;i++){try{ready=(await fetch(local)).ok}catch{}if(ready)break;await new Promise(r=>setTimeout(r,250))}
 if(!ready)throw Error('Local built acceptance server unavailable.');
 for(const file of (process.env.SPOON_MOBILE_WEBKIT==='1'?['mobile-first.cjs']:['business.cjs','week.cjs','receipt.cjs','sync.cjs','security-account.cjs','offline.cjs','pwa-offline.cjs','offline-vault.cjs','immersive-scene.cjs','immersive-flow.cjs','visual-policy.cjs','mobile-first.cjs','language.cjs','household-mobile.cjs','household-sync.cjs','responsive.cjs','design-preview.cjs','living-kitchen.cjs','reference-fidelity.cjs','today-fidelity.cjs','unified-states.cjs','fridge-fidelity.cjs','cook-unified.cjs','plan-fidelity.cjs','kitchen-journal-fidelity.cjs','shopscan-unified.cjs']))await run('tests/browser/'+file);
}finally{server.kill()}

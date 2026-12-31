import {spawn} from 'node:child_process';
const local='http://127.0.0.1:4184';
const server=spawn(process.execPath,['scripts/acceptance-server.mjs'],{stdio:'inherit'});
const run=(file,extra={})=>new Promise((resolve,reject)=>{const child=spawn(process.execPath,[file],{stdio:'inherit',env:{...process.env,...extra}});child.on('exit',code=>code===0?resolve():reject(Error(file+' failed: '+code)));child.on('error',reject)});
try{
 let ready=false;for(let i=0;i<30;i++){try{ready=(await fetch(local)).ok}catch{}if(ready)break;await new Promise(r=>setTimeout(r,250))}
 if(!ready)throw Error('Local built acceptance server unavailable.');
 for(const file of (process.env.SPOON_MOBILE_WEBKIT==='1'?['mobile-first.cjs']:['business.cjs','smart-grocery.cjs','au-catalogue.cjs','australian-purchase.cjs','au-catalogue-ui.cjs','week.cjs','receipt.cjs','receipt-v2.cjs','sync.cjs','foreground-sync.cjs','security-account.cjs','offline.cjs','pwa-offline.cjs','offline-vault.cjs','immersive-scene.cjs','immersive-flow.cjs','visual-policy.cjs','mobile-first.cjs','language.cjs','regional-language.cjs','household-mobile.cjs','household-sync.cjs','responsive.cjs','design-preview.cjs','living-kitchen.cjs','reference-fidelity.cjs','today-fidelity.cjs','today-menu-flow.cjs','today-meal-first.cjs','unified-states.cjs','fridge-fidelity.cjs','cook-unified.cjs','plan-fidelity.cjs','kitchen-journal-fidelity.cjs','shopscan-unified.cjs','smart-shopping.cjs','device-aware.cjs','desktop-studio.cjs','studio-capacity.cjs','studio-planner.cjs','weekly-planner.cjs','adaptive-plan.cjs','phase3-nutrition.cjs','phase4-device-workflows.cjs','studio-cookbook.cjs','studio-fridge-profile.cjs','workspace-redesign.cjs']))await run('tests/browser/'+file);
 if(process.env.SPOON_MOBILE_WEBKIT!=='1')for(const width of [390,768,1024,1280,1440,1920])await run('tests/browser/desktop-fidelity.cjs',{SPOON_QA_WIDTH:String(width),SPOON_REFERENCE_SCREEN_DIR:'test-reports/screens/responsive/'+width});
}finally{server.kill()}

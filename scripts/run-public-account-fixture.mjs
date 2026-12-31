// Self-contained browser acceptance with synthetic Firebase Auth HTTP responses
// and a disposable account-bound CAS fixture. It cannot deploy or access a live
// cloud project. The real build and Firestore rules are checked separately.
import {spawn,spawnSync} from 'node:child_process';
const env={...process.env,VITE_PUBLIC_SYNC_BACKEND:'firestore',VITE_PUBLIC_FIREBASE_PROJECT_ID:'spoonhop-fixture',VITE_PUBLIC_FIREBASE_API_KEY:'AIza'+'a'.repeat(35),VITE_PUBLIC_FIREBASE_APP_ID:'1:1234:web:abcd1234'};
const vite='node_modules/vite/bin/vite.js',config='tests/browser/public-account-fixture.config.mjs';
const result=spawnSync(process.execPath,[vite,'build','--config',config],{env,stdio:'inherit'});
if(result.status!==0)throw Error('Synthetic public account fixture build failed');
const server=spawn(process.execPath,[vite,'preview','--config',config],{env,stdio:'inherit'});
const abort=()=>server.kill();
try{
 let ready=false;
 for(let i=0;i<40;i++){try{ready=(await fetch('http://127.0.0.1:4195/')).ok}catch{}if(ready)break;await new Promise(r=>setTimeout(r,250))}
 if(!ready)throw Error('Synthetic account fixture server unavailable');
 const tested=spawnSync(process.execPath,['tests/browser/public-account-fixture.mjs'],{env,stdio:'inherit'});
 if(tested.status!==0)throw Error('Synthetic account browser acceptance failed');
}finally{abort()}

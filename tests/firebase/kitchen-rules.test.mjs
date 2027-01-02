import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {collection,doc,getDoc,getDocs,setDoc,updateDoc,deleteDoc,serverTimestamp} from 'firebase/firestore';
let env;
before(async()=>{
 env=await initializeTestEnvironment({projectId:'demo-spoonhop-public',firestore:{host:'127.0.0.1',port:8185,rules:await readFile('firebase/firestore.rules','utf8')}});
});
after(async()=>{await env?.cleanup()});
const kitchen=(user,uid=user)=>doc(env.authenticatedContext(user,{email_verified:true}).firestore(),'kitchens',uid);
const row=(rev,state='{"version":1}')=>({revision:rev,state,updatedAt:serverTimestamp()});
test('verified owner may get/create, only exact UID; other, unverified, anonymous and list denied',async()=>{
 const a=kitchen('alice'),b=kitchen('bob');
 assert.equal((await assertSucceeds(getDoc(a))).exists(),false);
 await assertSucceeds(setDoc(a,row(1)));
 assert.equal((await assertSucceeds(getDoc(a))).data().revision,1);
 assert.equal((await assertSucceeds(getDoc(b))).exists(),false);
 await assertFails(getDoc(kitchen('bob','alice')));
 await assertFails(setDoc(kitchen('bob','alice'),row(2)));
 const unverified=env.authenticatedContext('alice',{email_verified:false}).firestore();
 await assertFails(getDoc(doc(unverified,'kitchens','alice')));
 await assertFails(updateDoc(doc(unverified,'kitchens','alice'),row(2)));
 const noClaim=env.authenticatedContext('alice').firestore();
 await assertFails(getDoc(doc(noClaim,'kitchens','alice')));
 await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(),'kitchens','alice')));
 await assertFails(getDocs(collection(env.authenticatedContext('alice',{email_verified:true}).firestore(),'kitchens')));
 await assertFails(getDoc(doc(env.authenticatedContext('alice',{email_verified:true}).firestore(),'users','alice')));
});
test('concurrent revision CAS, stale writes and malformed fields cannot overwrite owner data',async()=>{
 const a=kitchen('two-devices'),b=kitchen('two-devices');
 await assertFails(setDoc(a,row(0)));
 await assertFails(setDoc(a,row(2)));
 await assertFails(setDoc(a,{...row(1),uid:'fake'}));
 await assertFails(setDoc(a,row(1,'a'.repeat(600001))));
 await assertFails(setDoc(a,{...row(1),updatedAt:'not-server-timestamp'}));
 await assertSucceeds(setDoc(a,row(1)));
 const result=await Promise.allSettled([updateDoc(a,row(2,'{"a":1}')),updateDoc(b,row(2,'{"b":2}'))]);
 assert.equal(result.filter(x=>x.status==='fulfilled').length,1);
 assert.equal(result.filter(x=>x.status==='rejected').length,1);
 await assertFails(updateDoc(a,row(2)));await assertFails(updateDoc(a,row(4)));
 await assertFails(updateDoc(a,{...row(3),extra:'bad'}));
 await assertFails(updateDoc(a,{...row(3),state:[]}));
 await assertSucceeds(updateDoc(b,row(3)));
 assert.equal((await getDoc(a)).data().revision,3);
 await assertFails(deleteDoc(a)); // destructive deletion is not implemented by ordinary sync
});

test('monthly envelope upgrade, verified owner v2 CAS and existing v1 cannot remove marker',async()=>{
 const a=kitchen('monthly-owner'),b=kitchen('monthly-owner');
 await assertSucceeds(setDoc(a,row(1)));
 await assertSucceeds(updateDoc(a,{...row(2,'{"version":2,"monthlyGoals":[]}'),schemaVersion:2}));
 await assertFails(setDoc(b,row(3))); // exact revision, old client writes full replacement
 await assertFails(setDoc(b,{...row(3),schemaVersion:1}));
 await assertFails(setDoc(kitchen('monthly-other','monthly-owner'),{...row(3,'{"version":2}'),schemaVersion:2}));
 await assertFails(setDoc(b,{...row(3,'a'.repeat(600001)),schemaVersion:2}));
 await assertFails(setDoc(b,{...row(2,'{"version":2}'),schemaVersion:2}));
 await assertSucceeds(setDoc(b,{...row(3,'{"version":2,"monthlyGoals":[{"month":"2027-01"}]}'),schemaVersion:2}));
 assert.equal((await getDoc(a)).data().schemaVersion,2);
});

import {useSyncExternalStore} from 'react';
import type {Auth,User} from 'firebase/auth';
import {publicCloudConfig,type PublicCloudConfig} from './publicCloudConfig.ts';
export type AccountState={status:'disabled'|'opening'|'guest'|'unverified'|'verified'|'reauthenticate'|'unavailable';uid?:string;email?:string};
const unauthenticated={status:'disabled'} as const;
type AuthSDK=typeof import('firebase/auth');
type Connection={auth:Auth;sdk:AuthSDK};
const errorCode=(e:unknown)=>typeof e==='object'&&e!==null&&'code'in e?String(e.code):'';
const cleanError=(e:unknown)=>{
 const code=errorCode(e);
 if(code==='spoonhop/account-changed')return 'Sign in with the original account before recovering this kitchen.';
 if(code==='auth/network-request-failed')return 'Unable to reach the account service. Check your internet connection.';
 if(code==='auth/too-many-requests')return 'Too many attempts. Please wait before trying again.';
 if(code==='auth/weak-password')return 'Choose a password with at least eight characters.';
 if(code==='auth/email-already-in-use')return 'Unable to create an account with these details. Try signing in or resetting your password.';
 if(code==='auth/invalid-credential'||code==='auth/invalid-login-credentials'||code==='auth/wrong-password'||code==='auth/user-not-found')return 'Check your email and password.';
 return 'Account operation could not be confirmed. Please try again.';
};
export class PublicAccount {
 private snapshot:AccountState;
 private listeners=new Set<()=>void>();
 private boundUid:string|undefined;
 private connection?:Promise<Connection>;
 private changing=false;
 private verificationSentAt=0;
 private config:PublicCloudConfig|null;
 constructor(config:PublicCloudConfig|null){this.config=config;this.snapshot=config?{status:'opening'}:unauthenticated;}
 getSnapshot=()=>this.snapshot;
 subscribe=(fn:()=>void)=>{this.listeners.add(fn);return ()=>this.listeners.delete(fn)};
 private show(next:AccountState){if(JSON.stringify(next)===JSON.stringify(this.snapshot))return;this.snapshot=next;for(const fn of this.listeners)fn();}
 private observe(user:User|null){
  // Never change the identity of an already-loaded private kitchen because a
  // token expired or another account replaced the Firebase session.
  if(this.boundUid&&(!user||this.boundUid!==user.uid||!user.emailVerified)){
   this.show({status:'reauthenticate',uid:this.boundUid,email:this.snapshot.email});return;
  }
  if(!user){this.show({status:'guest'});return;}
  if(!user.emailVerified){this.show({status:'unverified',email:user.email||undefined});return;}
  this.boundUid=user.uid;
  this.show({status:'verified',uid:user.uid,email:user.email||undefined});
 }
 private async connect(){
  if(!this.config)throw Error('Public account service is not enabled.');
  if(!this.connection){
   this.connection=(async()=>{
    const [app,sdk]=await Promise.all([import('firebase/app'),import('firebase/auth')]);
    const c=this.config!;
    const instance=app.initializeApp({projectId:c.projectId,apiKey:c.apiKey,appId:c.appId,authDomain:c.projectId+'.firebaseapp.com'},'spoonhop-public');
    // Official Firebase browser session persistence: survives reload in this
    // tab, not a durable local-storage credential or reusable password.
    const auth=sdk.initializeAuth(instance,{persistence:sdk.browserSessionPersistence});
    sdk.onIdTokenChanged(auth,user=>{if(!this.changing)this.observe(user)},()=>{if(!this.changing)this.observe(null)});
    await auth.authStateReady();
    this.observe(auth.currentUser);
    return {auth,sdk};
   })().catch(e=>{this.show({status:'unavailable'});throw e});
  }
  return this.connection;
 }
 start=async()=>{if(this.config){const timer=setTimeout(()=>{if(this.snapshot.status==='opening')this.show({status:'unavailable'})},10_000);try{await this.connect()}catch{/* UI remains honest */}finally{clearTimeout(timer)}}};
 private async action<T>(fn:(c:Connection)=>Promise<T>):Promise<T>{
  if(this.changing)throw Error('An account operation is already in progress.');
  this.changing=true;
  try{return await fn(await this.connect())}catch(e){throw Error(cleanError(e))}
  finally{this.changing=false;if(this.connection)void this.connection.then(c=>this.observe(c.auth.currentUser)).catch(()=>{});}
 }
 async signIn(email:string,password:string){
  return this.action(async({auth,sdk})=>{
   const user=(await sdk.signInWithEmailAndPassword(auth,email.trim(),password)).user;
   if(this.boundUid&&this.boundUid!==user.uid){
    await sdk.signOut(auth);
    throw Object.assign(new Error(),{code:'spoonhop/account-changed'});
   }
   await user.reload();
   // A newly verified email must enter the next ID token before any sync.
   if(user.emailVerified)await user.getIdToken(true);
  });
 }
 async register(email:string,password:string){
  if(this.boundUid||this.snapshot.status==='unverified')throw Error('Sign out before creating a new account.');
  if(password.length<8)throw Error('Choose a password with at least eight characters.');
  return this.action(async({auth,sdk})=>{
   const user=(await sdk.createUserWithEmailAndPassword(auth,email.trim(),password)).user;
   this.observe(user);
   try{await sdk.sendEmailVerification(user);this.verificationSentAt=Date.now();return true;}
   catch{return false;}
  });
 }
 async resendVerification(){
  if(this.boundUid||this.snapshot.status!=='unverified')throw Error('Sign in with an unverified email first.');
  if(Date.now()-this.verificationSentAt<60_000)throw Error('Wait one minute before sending another email.');
  return this.action(async({auth,sdk})=>{if(!auth.currentUser||auth.currentUser.emailVerified)throw Error('No pending verification.');await sdk.sendEmailVerification(auth.currentUser);this.verificationSentAt=Date.now();});
 }
 async checkVerification(){
  return this.action(async({auth})=>{
   const user=auth.currentUser;if(!user||this.boundUid&&user.uid!==this.boundUid)throw Error('Sign in with your original account.');
   await user.reload();if(user.emailVerified)await user.getIdToken(true);return user.emailVerified;
  });
 }
 async reset(email:string){
  return this.action(async({auth,sdk})=>{try{await sdk.sendPasswordResetEmail(auth,email.trim())}catch(e){if(errorCode(e)!=='auth/user-not-found')throw e}});
 }
 async signOut(){
  return this.action(async({auth,sdk})=>{if(this.boundUid)await (await import('./publicFirestore.ts')).releasePublicCloud();await sdk.signOut(auth);this.boundUid=undefined;this.verificationSentAt=0;this.show({status:'guest'});});
 }
 async token(){
  const {auth}=await this.connect(),uid=this.boundUid,user=auth.currentUser;
  if(this.changing||this.snapshot.status!=='verified'||!uid||!user?.emailVerified||uid!==user.uid)throw Object.assign(new Error('Sign in with your verified account.'),{status:401});
  try{
   const token=await user.getIdToken();
   if(auth.currentUser!==user||this.boundUid!==uid||this.snapshot.status!=='verified'||this.changing)throw Object.assign(new Error('Account changed.'),{status:401});
   return {uid,token};
  }catch(e){
   if(['auth/user-token-expired','auth/user-disabled','auth/invalid-user-token','auth/user-not-found'].includes(errorCode(e)))this.show({status:'reauthenticate',uid,email:user.email||undefined});
   throw e;
  }
 }
 async app(){return (await this.connect()).auth.app}
}
export const publicAccount=new PublicAccount(publicCloudConfig);
export const usePublicAccount=()=>useSyncExternalStore(publicAccount.subscribe,publicAccount.getSnapshot,publicAccount.getSnapshot);

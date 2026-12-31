// Public Firebase web configuration is not a service-account credential.
// The private Sites deployment must omit all PUBLIC_* variables.
export type PublicCloudConfig={projectId:string;apiKey:string;appId:string;backend:'firestore'};
export function readPublicCloudConfig(env:Record<string,unknown>|undefined):PublicCloudConfig|null {
 const backend=env?.VITE_PUBLIC_SYNC_BACKEND,projectId=env?.VITE_PUBLIC_FIREBASE_PROJECT_ID,apiKey=env?.VITE_PUBLIC_FIREBASE_API_KEY,appId=env?.VITE_PUBLIC_FIREBASE_APP_ID;
 if(backend!=='firestore')return null;
 if(typeof projectId!=='string'||!/^([a-z][a-z0-9-]{4,28}[a-z0-9])$/.test(projectId)||typeof apiKey!=='string'||!/^AIza[A-Za-z0-9_-]{35}$/.test(apiKey)||typeof appId!=='string'||!/^1:[0-9]+:web:[a-f0-9]{8,64}$/.test(appId))return null;
 return {backend,projectId,apiKey,appId};
}
export const publicCloudConfig=readPublicCloudConfig(import.meta.env);
export const publicCloudEnabled=publicCloudConfig!==null;

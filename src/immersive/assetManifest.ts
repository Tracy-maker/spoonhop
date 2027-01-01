export type ImmersiveAsset={key:string;sha256:string;bytes:number;mime:string};
export type ImmersiveManifest={origin:string;verified:boolean;revision:string;assets:Record<string,ImmersiveAsset>};
const allowedTypes:Record<string,string>={glb:'model/gltf-binary',hdr:'image/vnd.radiance',rgba:'application/octet-stream',webp:'image/webp',json:'application/json'};
export const requiredImmersiveAssets=['kitchen.glb','kitchen-tablet.glb','grove.glb','cat.glb','cockatoo.glb','dove.glb','miner.glb','lorikeet.glb','garden-world.hdr','room-reflection.hdr','native-agx-lut.rgba','lightmaps/lightmap-pack.json','lightmaps/floor-lightmap.webp','lightmaps/envelope-lightmap.webp','lightmaps/kitchen-lightmap.webp','lightmaps/fridge_body-lightmap.webp','lightmaps/pantry_body-lightmap.webp','lightmaps/dining_table-lightmap.webp','lightmaps/dining-lightmap.webp','mobile-home.webp'] as const;
export type ImmersiveAssetName=typeof requiredImmersiveAssets[number];
export function validateImmersiveManifest(value:unknown,expectedOrigin:string|null):value is ImmersiveManifest{
 if(!value||typeof value!=='object'||!expectedOrigin)return false;const m=value as ImmersiveManifest;if(m.origin!==expectedOrigin||!/^https:\/\/[a-z0-9-]+\.web\.app$/.test(m.origin)||typeof m.verified!=='boolean'||typeof m.revision!=='string'||!m.assets||Object.keys(m.assets).length!==requiredImmersiveAssets.length)return false;
 return requiredImmersiveAssets.every(name=>{const a=m.assets[name],dot=name.lastIndexOf('.'),extension=name.slice(dot+1),stem=name.slice(0,dot);return !!a&&typeof a.sha256==='string'&&/^[0-9a-f]{64}$/.test(a.sha256)&&a.key===`immersive/v5/${stem}/${a.sha256.slice(0,16)}.${extension}`&&Number.isInteger(a.bytes)&&a.bytes>0&&a.bytes<=25_000_000&&a.mime===allowedTypes[extension];});
}

export type NativeArtCalibration={exposureEV:number;sunRay:readonly [number,number,number];sunEnergy:number;sunColor:readonly [number,number,number];sunAngle:number;catYaw:number};
/** Immutable matching source calibration, not a runtime appearance preset.
 * The original calibrated Blender camera and AgX LUT are unchanged. */
export function nativeArtCalibration(revision:string):NativeArtCalibration{
 if(revision.startsWith('v7-'))return {exposureEV:.18,sunRay:[-.12508796,-.43837115,-.89004707],sunEnergy:4.85,sunColor:[1,.78,.51],sunAngle:.025,catYaw:1.35};
 if(revision.startsWith('v6-'))return {exposureEV:.15,sunRay:[.13693936,-.15650243,-.97813833],sunEnergy:3.7,sunColor:[1,.77,.48],sunAngle:.029,catYaw:.15};
 return {exposureEV:.22,sunRay:[.13693936,-.15650243,-.97813833],sunEnergy:4.1,sunColor:[1,.77,.48],sunAngle:.026,catYaw:.15};
}
export const nativeLutExposure=(calibration:NativeArtCalibration)=>2**(calibration.exposureEV-.22);

/** Fitted to actual same-camera native vs WebGL V7 shaded/lit door patches.
 * Local probe diffuse is an approximation, unsuitable for applying one global
 * exposure/material correction. Direct/specular light and source albedo stay
 * untouched. Open orientations and non-day lighting retain the original response. */
export function nativeMoverIndirect(revision:string,root:string,phase:string,openProgress:number):number{
 if(!revision.startsWith('v7-')||phase!=='Day')return 1;
 const closed=(root==='fridge_door'||root==='freezer_door') ? .55:(root==='pantry_left_door'||root==='pantry_right_door') ? .30:1;
 const t=Math.max(0,Math.min(1,Number.isFinite(openProgress)?openProgress:0)),blend=t*t*(3-2*t);
 return closed+(1-closed)*blend;
}
/** Keep a comparable gentle V7 PCF footprint at different shadow-map sizes.
 * PCF still uses the same fixed number of taps; Performance remains radius2. */
export function nativeShadowRadius(revision:string,size:number):number{
 return revision.startsWith('v7-')?Math.max(2,size/341):2;
}

declare const __SPOONHOP_BUILD__:string;
export const BUILD_ID=typeof __SPOONHOP_BUILD__==='string'?__SPOONHOP_BUILD__:'development';
export const BUILD_LABEL='Today visual review';
export function assetUrl(path:string){return path+'?v='+BUILD_ID}

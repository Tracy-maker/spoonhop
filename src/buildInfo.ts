declare const __SPOONHOP_BUILD__:string;
export const BUILD_ID=typeof __SPOONHOP_BUILD__==='string'?__SPOONHOP_BUILD__:'development';
export const BUILD_LABEL='Living Kitchen public demo';
export function assetUrl(path:string){return publicPath(path)+'?v='+BUILD_ID}

export function publicPath(path:string){return '/spoonhop/'+path.replace(/^\/+/, '')}

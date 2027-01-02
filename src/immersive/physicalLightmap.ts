/** Native RGBM atlas representation. V7 reserves alpha=0 exclusively for
 * unsupported samples; a genuinely measured zero is RGB=0, alpha=1/255.
 * A sub-texel uncovered chart therefore uses the existing local direct and
 * IBL diffuse instead of pretending the bake measured darkness. */
export type PhysicalLightmapMetadata={linear_scale:number;invalid_alpha_zero?:boolean};
export function validPhysicalLightmaps(groups:readonly string[],report:Record<string,PhysicalLightmapMetadata>,requireValidity:boolean):boolean{
 return !!report&&typeof report==='object'&&Object.keys(report).length===groups.length&&groups.every(g=>Number.isFinite(report[g]?.linear_scale)&&report[g].linear_scale>0&&(!requireValidity||report[g].invalid_alpha_zero===true));
}
export function physicalLightmapFragment(chunk:string,validity:boolean):string{
 const source='lightMapTexel.rgb * lightMapIntensity';
 if(!chunk.includes(source))throw Error('Unexpected Three.js physical lightmap shader.');
 const rgbm=chunk.replace(source,'lightMapTexel.rgb * lightMapTexel.a * lightMapIntensity');
 // V5/V6 exact existing behavior, whose alpha zero could also mean valid black.
 if(!validity)return `irradiance *= spoonDynamic; reflectedLight.directDiffuse *= spoonDynamic;\n${rgbm}\niblIrradiance *= spoonDynamic;`;
 const sample='vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );';
 if(!rgbm.includes(sample))throw Error('Unexpected Three.js lightmap sampling shader.');
 // One existing texture lookup, not a second sampling pass. The fractional
 // validity at the gutter edge blends to real dynamic lighting; measured
 // dark pixels remain measured dark (alpha sentinel ≥ 1/255).
 return `#ifdef USE_LIGHTMAP
vec4 spoonPhysicalTexel = texture2D(lightMap,vLightMapUv);
float spoonCoverage=clamp(spoonPhysicalTexel.a*255.0,0.0,1.0);
#else
float spoonCoverage=0.0;
#endif
float spoonDiffuseMix=mix(1.0,spoonDynamic,spoonCoverage);
irradiance *= spoonDiffuseMix; reflectedLight.directDiffuse *= spoonDiffuseMix;
${rgbm.replace(sample,'vec4 lightMapTexel = spoonPhysicalTexel;')}
iblIrradiance *= spoonDiffuseMix;`;
}

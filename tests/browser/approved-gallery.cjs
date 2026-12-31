// The application intentionally requests ONLY the reviewed immutable public images.
// Isolated browser tests classify the exact registry URLs, not the whole host;
// they still block these requests so core workflows run even without connectivity.
const registry=require('../../src/catalogue-art-registry.json');
const approved=new Set(registry.origin?[...Object.values(registry.assets),...Object.values(registry.recipes??{})].map(row=>registry.origin+'/'+row.key):[]);
const isApprovedGalleryUrl=url=>typeof url==='string'&&approved.has(url);
const isApprovedGalleryRequest=request=>request.method()==='GET'&&request.resourceType()==='image'&&isApprovedGalleryUrl(request.url());
module.exports={isApprovedGalleryUrl,isApprovedGalleryRequest};

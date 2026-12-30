/** User drawn coordinates only, no URLs, executable SVG, images or base64. */
export const SKETCH_LIMIT=1200;
export function validFoodSketch(value:unknown):value is string{
 return typeof value==='string'&&value.length>0&&value.length<=SKETCH_LIMIT&&/^\d{1,2},\d{1,2}(?: \d{1,2},\d{1,2})*(?:;\d{1,2},\d{1,2}(?: \d{1,2},\d{1,2})*)*$/.test(value);
}

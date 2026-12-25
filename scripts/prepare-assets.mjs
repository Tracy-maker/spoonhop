import {mkdirSync,copyFileSync,readdirSync} from 'node:fs';
mkdirSync('public/ocr',{recursive:true});
copyFileSync('node_modules/tesseract.js/dist/worker.min.js','public/ocr/worker.min.js');
for(const name of readdirSync('node_modules/tesseract.js-core').filter(x=>x.endsWith('lstm.wasm.js')))copyFileSync('node_modules/tesseract.js-core/'+name,'public/ocr/'+name);
for(const l of ['eng','chi_sim','jpn','deu'])copyFileSync('node_modules/@tesseract.js-data/'+l+'/4.0.0_best_int/'+l+'.traineddata.gz','public/ocr/'+l+'.traineddata.gz');

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
test('permanent design governance: exact approved palette, canonical styles, no retired font or style imports',()=>{
 const tokens=readFileSync('src/design/tokens.css','utf8'),ui=readFileSync('src/design/ui.css','utf8');
 const palette={tomato:'#B8332D',porcelain:'#3556A6',yolk:'#F4C86A',milk:'#FFFDF9',peach:'#FCE9E4',cocoa:'#302522'};
 for(const [k,v] of Object.entries(palette))assert.match(tokens,new RegExp('--'+k+':'+v+';', 'i'));
 assert.doesNotMatch(ui,/(?:Fraunces|Nunito|--forest\b|--sage\b|brand-studio|#[a-f\d]{3,8}\b)/i);
 assert.match(ui,/prefers-reduced-motion/);
 const sources=readdirSync('src').filter(n=>n.endsWith('.tsx')).map(n=>readFileSync('src/'+n,'utf8')).join('\n');
 assert.doesNotMatch(sources,/@fontsource\/|import ['"]\.\/(?:style|redesign|mobile-first|household|companion|cook-session|cooking-experience|fridge-redesign|immersive-scene)\.css/);
 assert.ok(!readdirSync('src').some(n=>n.endsWith('.css')));
 const manifest=JSON.parse(readFileSync('public/manifest.webmanifest','utf8'));assert.equal(manifest.theme_color,'#FFFDF9');assert.equal(manifest.background_color,'#FFFDF9');
 const mark=readFileSync('public/spoon.svg','utf8');for(const color of ['#963c37','#fff8ec','#d8a391'])assert.ok(mark.includes(color));assert.ok(!mark.toLowerCase().includes('#f4c86a'));
 assert.ok(readFileSync('AGENTS.md','utf8').includes('docs/ui-ux-design-system.md'));
});

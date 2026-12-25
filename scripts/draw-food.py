"""Original vector food illustrations; no stock dish substitutions."""
import math,random
from pathlib import Path
D=Path("public/dishes");D.mkdir(exist_ok=True)
menus={
'ch-egg':('plate',['tomato']*9+['scramble']*12+['herb']*12),
'ch-potato':('plate',['potato-strip']*65+['chilli']*9+['herb']*12),
'ch-steamed':('fish',['ginger']*23+['herb']*16),
'ch-stew':('bowl',['chicken']*15+['potato']*16+['onion']*10+['herb']*9),
'jp':('rice',['chicken']*15+['scramble']*12+['onion']*7+['herb']*10),
'kr':('rice',['carrot']*25+['greens']*20+['mushroom']*12+['herb']*9+['fried-egg']),
'th':('rice',['carrot']*14+['scramble']*11+['herb']*18),
'vn':('roll',['roll']*5),
'in':('bowl',['potato']*15+['cauli']*16+['chilli']*6+['herb']*12),
'me':('rice',['lentil']*50+['onion']*19),
'it':('plate',['pasta']*44+['tomato']*13+['herb']*10),
'fr':('plate',['eggplant']*14+['zucchini']*15+['tomato']*13+['herb']*11),
'de':('plate',['pancake']*5+['herb']*9),
'mx':('plate',['taco']*3),
'br':('rice',['bean']*50+['onion']*12+['herb']*9),
'eg':('skillet',['tomato']*22+['fried-egg']*3+['herb']*16),
'ea':('plate',['greens']*35+['tomato']*8+['onion']*10),
'global':('bowl',['broccoli']*16+['carrot']*20+['onion']*12),
'global-omelet':('plate',['omelet']+['mushroom']*13+['onion']*10+['herb']*8),
}
palette={
'tomato':('#f17a52','#b8422d','#9c3326'), 'scramble':('#ffe299','#e9ae39','#c6852e'),'potato':('#f8d991','#c4944f','#ac743b'),'chicken':('#d9b68b','#985e3c','#865439'),'onion':('#f8e5d3','#ca9db1','#a97e91'),'carrot':('#f49f53','#d46f36','#a9582d'),'greens':('#8eac67','#3b6947','#30563e'),'herb':('#91ba73','#4a8b56','#386b42'),'chilli':('#d95b47','#9e3528','#832b27'),'ginger':('#edd59d','#caa469','#ba8c55'),'cauli':('#f6ecc7','#d9c785','#beaa73'),'broccoli':('#88ae6e','#3d7048','#376745'),'mushroom':('#d7b99c','#8e694f','#80593f'),'lentil':('#a87e54','#73543c','#654432'),'bean':('#985f44','#56392c','#482b25'),'pasta':('#ffe096','#d8a64a','#bc8731'),'eggplant':('#b98da5','#79506f','#644b5c'),'zucchini':('#c3d58b','#6f995d','#558148'),'pancake':('#e2b674','#a76d3a','#915b31'),'roll':('#e8dfb7','#d4c39e','#ac9a73'),'taco':('#f3d89f','#cf9c55','#a96b31'),'omelet':('#ffe7a8','#e6b542','#be8433'),'potato-strip':('#f6da92','#d5ad61','#b38e50')}
bgs=['#e8e5d8','#e9d9c9','#dde4d9','#e3dfd0','#e3ece6','#f0e5d8']
def food(id,typ,items):
 random.seed(id);parts=[]
 def add(s):parts.append(s)
 defs='<radialGradient id="bg" cx=".3" cy=".2" r=".9"><stop stop-color="#fff9ed"/><stop offset="1" stop-color="'+random.choice(bgs)+'"/></radialGradient><radialGradient id="ceramic"><stop stop-color="#fbfaf0"/><stop offset=".7" stop-color="#e4e7d8"/><stop offset=".89" stop-color="#fbfaf0"/><stop offset="1" stop-color="#b3c0b1"/></radialGradient><radialGradient id="rice"><stop stop-color="#fffcdf"/><stop offset="1" stop-color="#dfcfaa"/></radialGradient><radialGradient id="sauce"><stop stop-color="#e7b36b"/><stop offset="1" stop-color="#bf7d48"/></radialGradient><filter id="shadow"><feGaussianBlur stdDeviation="11"/></filter><filter id="soft"><feGaussianBlur stdDeviation="2"/></filter>'
 for k,(a,b,c) in palette.items(): defs+=f'<linearGradient id="{k}" x1="0" y1="0" x2=".85" y2="1"><stop stop-color="{a}"/><stop offset=".65" stop-color="{b}"/><stop offset="1" stop-color="{c}"/></linearGradient>'
 add(f'<svg xmlns="http://www.w3.org/2000/svg" width="620" height="390" viewBox="0 0 620 390"><defs>{defs}</defs><rect width="620" height="390" fill="url(#bg)"/><path d="M0 100H620M0 268H620M0 375H620" stroke="#8d7867" opacity=".045"/><ellipse cx="321" cy="223" rx="221" ry="145" fill="#574b37" opacity=".24" filter="url(#shadow)"/>')
 if typ=='skillet':
  add('<path d="M454 146L576 77" stroke="#465b51" stroke-width="29" stroke-linecap="round"/><ellipse cx="310" cy="194" rx="207" ry="147" fill="#53665c" stroke="#354c44" stroke-width="7"/><ellipse cx="310" cy="194" rx="186" ry="130" fill="#a95336"/>')
 else:
  add('<ellipse cx="310" cy="191" rx="213" ry="150" fill="url(#ceramic)" stroke="#9cad9e" stroke-width="2.5"/><ellipse cx="310" cy="191" rx="182" ry="124" fill="#f6f4e7" stroke="#c8cdb9" stroke-width="2"/>')
  if typ=='rice':
   add('<ellipse cx="310" cy="194" rx="165" ry="110" fill="url(#rice)"/>')
   for i in range(250):
    angle=random.uniform(0,6.28);r=math.sqrt(random.random());x=310+155*r*math.cos(angle);y=194+102*r*math.sin(angle)
    add(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="3.5" ry="1.6" fill="{random.choice(["#fff9df","#f7e8be","#d5c096"])}" transform="rotate({random.randint(-90,90)} {x:.1f} {y:.1f})" opacity=".73"/>')
  elif typ=='bowl':add('<ellipse cx="310" cy="194" rx="169" ry="113" fill="url(#sauce)" opacity=".85"/>')
 if typ=='fish':
  add('<g transform="translate(310 193) rotate(-12)"><path d="M-143 0Q-97-65-7-53Q66-49 124-2L165-36L157 0L165 36L122 11Q53 62-4 51Q-93 53-143 0Z" fill="#b7b8a3" stroke="#6e786e" stroke-width="3"/><path d="M-118 0Q-21-12 115 1" stroke="#777e73" stroke-width="2"/><circle cx="-114" cy="-9" r="5" fill="#374840"/><path d="M-39-35l-27 58M0-34l-22 62M37-29l-13 54" stroke="#858f81" stroke-width="4" stroke-linecap="round"/></g>')
 for idx,k in enumerate(items):
  a=random.uniform(0,2*math.pi);r=math.sqrt(random.random());x=310+142*r*math.cos(a);y=190+91*r*math.sin(a)
  rot=random.randint(-180,180);sz=random.uniform(.8,1.22)
  if k in ('fried-egg','omelet','taco','pancake','roll'):
   i=items[:idx].count(k);tot=items.count(k);x=310+((i-(tot-1)/2)*70 if tot>1 else 0);y=186+((i%2)*24 if tot>1 else 0);rot=(-14+i*13)
  add(f'<g transform="translate({x:.1f} {y:.1f}) rotate({rot}) scale({sz:.2f})">')
  color=f'url(#{k})'
  if k=='fried-egg':
   add('<path d="M-36-9Q-29-35 1-32Q29-38 40-9Q52 17 24 33Q5 48-21 33Q-45 22-36-9Z" fill="#fff8d9" stroke="#dfd5b9" stroke-width="1.2"/><circle r="15" fill="#f6b634" stroke="#d58b1f" stroke-width="2"/><ellipse cx="-4" cy="-5" rx="5" ry="4" fill="#ffe194"/>')
  elif k=='tomato':
   add(f'<path d="M-21-11Q4-31 25-7Q16 22-14 17Z" fill="{color}" stroke="#aa402c" stroke-width="1.5"/><path d="M-12-8Q4-18 15-6L8 9Q-4 13-12-8Z" fill="#f39566" opacity=".65"/><path d="M-6-5l4 1M8 0l3 3M-2 6l1 2" stroke="#ffe0a0" stroke-width="2" stroke-linecap="round"/>')
  elif k=='scramble':
   add(f'<path d="M-24-2Q-30-18-12-17Q-3-27 8-17Q29-20 25-2Q35 9 19 18Q5 29-9 17Q-28 19-24-2Z" fill="{color}" stroke="#c78b36" stroke-width="1.3"/><path d="M-13-10Q-1-15 5-6T18 1" fill="none" stroke="#ffe6a9" stroke-width="4" stroke-linecap="round"/>')
  elif k in ('potato-strip','carrot','ginger','chilli'):
   w=34 if k=='potato-strip' else 24
   add(f'<rect x="-{w/2}" y="-3.5" width="{w}" height="7" rx="3" fill="{color}" stroke="{palette[k][2]}" stroke-width=".7"/><path d="M-{w/2-3} -1H{w/2-3}" stroke="{palette[k][0]}" stroke-width="1.3" stroke-linecap="round"/>')
  elif k in ('greens','herb'):
   add(f'<path d="M-19 0Q-8-15 16-7Q18 7 2 9Q-10 11-19 0Z" fill="{color}"/><path d="M-14 0Q0-4 13-6" fill="none" stroke="#afc68b" stroke-width="1.2"/>')
  elif k in ('broccoli','cauli'):
   add(f'<path d="M-5 0l-3 17H5L10 1" fill="#a3b982"/><path d="M-19 1Q-26-9-16-17Q-14-29 0-26Q12-32 18-17Q30-10 20 1Q15 9 3 5Q-9 12-19 1Z" fill="{color}" stroke="{palette[k][2]}" stroke-width="1.2"/>')
   for j in range(9):add(f'<circle cx="{random.randint(-14,14)}" cy="{random.randint(-19,0)}" r="2" fill="{palette[k][0]}" opacity=".66"/>')
  elif k in ('chicken','potato'):
   add(f'<path d="M-17-12L8-20L22-7L15 13L-8 19L-21 4Z" fill="{color}" stroke="{palette[k][2]}" stroke-width="1.2"/><path d="M-13-8L7-14L15-6" stroke="{palette[k][0]}" stroke-width="3" fill="none" opacity=".7"/>')
  elif k=='onion':
   add(f'<path d="M-22 2Q0-20 22 0Q6 8-8 17Q-17 13-22 2Z" fill="{color}" stroke="#c4a8ae" stroke-width="1"/><path d="M-15 3Q0-11 14-2" fill="none" stroke="#f8e8d2" stroke-width="2"/>')
  elif k in ('mushroom','eggplant','zucchini'):
   add(f'<ellipse rx="21" ry="11" fill="{color}" stroke="{palette[k][2]}" stroke-width="2"/><ellipse rx="15" ry="7" fill="{palette[k][0]}" opacity=".73"/><path d="M-7-2L0 4L7-2" stroke="{palette[k][2]}" stroke-width="1.2" fill="none" opacity=".6"/>')
  elif k in ('lentil','bean'):
   add(f'<ellipse rx="8" ry="5" fill="{color}" stroke="{palette[k][2]}" stroke-width=".8"/><path d="M-4 0Q1-3 4-1" stroke="{palette[k][0]}" fill="none" stroke-width="1.5"/>')
  elif k=='pasta':
   add(f'<path d="M-22-8Q16-30 21-6T-15 17Q-23 4 0-4" fill="none" stroke="#ad7532" stroke-width="7" stroke-linecap="round"/><path d="M-22-9Q16-31 21-7T-15 16Q-23 3 0-5" fill="none" stroke="#f2d28a" stroke-width="4.5" stroke-linecap="round"/>')
  elif k=='pancake':
   add(f'<path d="M-48 0Q-44-38-3-35Q30-44 47-9Q59 21 18 35Q-22 44-48 0Z" fill="{color}" stroke="#a66f3e" stroke-width="3"/><ellipse rx="29" ry="20" fill="#e5b671" opacity=".6"/>')
   for j in range(20):add(f'<path d="M{random.randint(-27,27)} {random.randint(-18,18)}l{random.randint(-4,7)} {random.randint(-4,6)}" stroke="#986135" opacity=".45" stroke-width="2" stroke-linecap="round"/>')
  elif k=='roll':
   add(f'<rect x="-48" y="-17" width="93" height="35" rx="16" fill="#eedbc5" stroke="#b7a890" stroke-width="1.5"/><path d="M-38 -10H33" stroke="#a6b879" stroke-width="8" stroke-linecap="round"/><path d="M-33 6H31" stroke="#eaa472" stroke-width="6" stroke-linecap="round"/><rect x="-46" y="-15" width="89" height="32" rx="15" fill="#fff7df" opacity=".32"/>')
  elif k=='taco':
   add('<path d="M-50 14Q-50-32 0-33Q49-33 50 14Z" fill="#e8bd73" stroke="#aa7641" stroke-width="2"/><path d="M-42 7Q-33-20-16-8Q0-29 12-11Q27-24 43 7Z" fill="#73985a"/><path d="M-27-1L-13 9M3-5L15 5M25 1L34 6" stroke="#b95339" stroke-width="7" stroke-linecap="round"/><path d="M-49 14H48" stroke="#ce944d" stroke-width="3"/>')
  elif k=='omelet':
   add('<path d="M-90 3Q-87-66-13-62Q62-68 88-3Q31 51-90 3Z" fill="url(#omelet)" stroke="#be873b" stroke-width="3"/><path d="M-73 0Q0 29 71-4" stroke="#e7aa45" stroke-width="4" fill="none"/>')
  add('</g>')
 # delicate highlights, ceramic and utensils, no icons or emoji
 add('<path d="M125 117Q155 62 225 52" fill="none" stroke="#fffefa" stroke-width="3" opacity=".65" stroke-linecap="round"/><path d="M483 257l80 67" stroke="#a89070" stroke-width="9" stroke-linecap="round" opacity=".6"/><path d="M494 248l82 66" stroke="#937b60" stroke-width="7" stroke-linecap="round" opacity=".6"/><path d="M40 338Q65 297 90 322Q74 345 40 338Z" fill="#7e9a73" opacity=".65"/><path d="M44 340L91 321" stroke="#5b8059" stroke-width="1.6" opacity=".8"/></svg>')
 (D/f'{id}.svg').write_text(''.join(parts))
for id,(typ,items) in menus.items():food(id,typ,items)

import { useEffect, useRef, useState } from 'react';
import { FoodIllustration } from './FoodIllustration.tsx';
import { ingredientIllustration, recipeDishIllustration, sceneIllustration } from './visualAssets.ts';
import { hostedCatalogueUrl } from './catalogueArt.ts';
import { assetUrl } from './buildInfo.ts';
import type { Batch, Recipe } from './model.ts';
import { ArrowUpRight, Archive, Refrigerator, Utensils } from 'lucide-react';
type View = 'room' | 'table' | 'fridge' | 'pantry';
type Vec = [
    number,
    number,
    number
];
type Mesh = {
    data: Float32Array;
    color: Vec;
    texture?: string;
    door?: 'fridge' | 'pantry';
};
const rgb = (hex: string): Vec => [parseInt(hex.slice(0, 2), 16) / 255, parseInt(hex.slice(2, 4), 16) / 255, parseInt(hex.slice(4, 6), 16) / 255];
const V = `attribute vec3 p;attribute vec3 n;attribute vec2 uv;uniform vec3 eye,axisR,axisU,axisF;uniform vec2 lens;uniform vec3 hinge;uniform float angle;uniform bool shadowPass;varying float light;varying vec2 tex;varying vec3 world,shadowCoord;vec3 lightProject(vec3 a){vec3 lf=normalize(vec3(3.8,-7.2,-5.3));vec3 lr=normalize(cross(lf,vec3(0.,1.,0.)));vec3 lu=cross(lr,lf);vec3 d=a-vec3(-3.8,8.,5.3);return vec3(dot(d,lr)/5.4,dot(d,lu)/5.4,dot(d,lf)/8.-1.);}void main(){float c=cos(angle),s=sin(angle);vec3 a=p-hinge;a=vec3(c*a.x+s*a.z,a.y,-s*a.x+c*a.z)+hinge;vec3 normal=normalize(vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z));vec3 d=a-eye;float z=dot(d,axisF);vec3 lp=lightProject(a);gl_Position=shadowPass?vec4(lp,1.):vec4(dot(d,axisR)*lens.x,dot(d,axisU)*lens.y,z*.50-1.,z);world=a;shadowCoord=lp*.5+.5;light=max(0.,dot(normal,normalize(vec3(-.38,.78,.53))));tex=uv;}`;
const F = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec3 color;uniform bool textured,shadowPass,shadowEnabled;uniform sampler2D image,shadowMap;uniform float shadowTexel;varying float light;varying vec2 tex;varying vec3 world,shadowCoord;vec2 packDepth(float v){vec2 e=fract(v*vec2(1.,255.));e.x-=e.y/255.;return e;}float compareDepth(vec2 uv,float d){vec2 t=texture2D(shadowMap,uv).rg;return step(d-.006, t.x+t.y/255.);}float shadow(){if(!shadowEnabled||shadowCoord.x<0.||shadowCoord.x>1.||shadowCoord.y<0.||shadowCoord.y>1.||shadowCoord.z>1.)return 1.;float v=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)v+=compareDepth(shadowCoord.xy+vec2(float(x),float(y))*shadowTexel*2.,shadowCoord.z);return v/9.;}void main(){vec4 c=textured?texture2D(image,tex):vec4(color,1.);if(c.a<.25)discard;if(shadowPass){gl_FragColor=vec4(packDepth(min(.99999,gl_FragCoord.z)),0.,1.);return;}float sun=shadow();float ambient=.78+.05*smoothstep(0.,1.8,world.y);float diffuse=ambient+.22*light*sun;float grain=1.;if(!textured&&color.r>color.g*1.18&&color.g>color.b*1.12){grain=.99+.012*sin(world.x*14.+sin(world.z*3.)*.9);}float contact=1.;if(world.y<.02&&world.z>-2.65){float table=1.-smoothstep(.75,1.5,length((world.xz-vec2(0.,.88))*vec2(.55,1.)));float wall=1.-smoothstep(0.,1.3,world.z+2.5);contact=1.-.13*table-.09*wall;}vec3 warm=vec3(1.025,1.,.95);vec3 shade=vec3(diffuse)*warm*grain*contact;gl_FragColor=vec4(c.rgb*(textured?vec3(.96+.04*sun):shade),1.);}`;
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (v: Vec): Vec => { const d = Math.hypot(...v) || 1; return v.map(x => x / d) as Vec; };
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function face(a: Vec, b: Vec, c: Vec, d: Vec, n: Vec) { return [...a, ...n, 0, 0, ...b, ...n, 1, 0, ...c, ...n, 1, 1, ...a, ...n, 0, 0, ...c, ...n, 1, 1, ...d, ...n, 0, 1]; }
function cube(x: number, y: number, z: number, w: number, h: number, d: number, color: string, door?: Mesh['door']): Mesh { const half = [w / 2, h / 2, d / 2], center = [x, y, z], rad = Math.min(.055, w * .16, h * .16, d * .16), out: number[] = []; for (let fixed = 0; fixed < 3; fixed++) {
    const a = (fixed + 1) % 3, b = (fixed + 2) % 3;
    for (const sign of [-1, 1]) {
        const coords = (axis: number) => [-half[axis], -half[axis] + rad, half[axis] - rad, half[axis]];
        const as = coords(a), bs = coords(b);
        const pt = (i: number, j: number) => { const v = [0, 0, 0]; v[fixed] = half[fixed] * sign; v[a] = as[i]; v[b] = bs[j]; const core = v.map((v, i) => Math.max(-half[i] + rad, Math.min(half[i] - rad, v))); const n = norm(v.map((v, i) => v - core[i]) as Vec); return [...core.map((v, i) => v + n[i] * rad + center[i]), ...n, i / 3, j / 3]; };
        for (let i = 0; i < 3; i++)
            for (let j = 0; j < 3; j++) {
                const A = pt(i, j), B = pt(i + 1, j), C = pt(i + 1, j + 1), D = pt(i, j + 1);
                out.push(...A, ...B, ...C, ...A, ...C, ...D);
            }
    }
} return { color: rgb(color), door, data: new Float32Array(out) }; }
function roundMesh(x: number, y: number, z: number, r: number, h: number, color: string, flat: boolean): Mesh { const data: number[] = []; const N = 32, rows = flat ? 1 : 8; function pt(i: number, j: number) { const a = i * Math.PI * 2 / N, b = j * Math.PI / 2 / rows, rad = flat ? r * (j / rows) : r * Math.sin(b), yy = flat ? y : y + h * Math.cos(b); return [x + Math.cos(a) * rad, yy, z + Math.sin(a) * rad, Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b), i / N, j / rows]; } for (let j = 0; j < rows; j++)
    for (let i = 0; i < N; i++) {
        const A = pt(i, j), B = pt(i + 1, j), C = pt(i + 1, j + 1), D = pt(i, j + 1);
        data.push(...A, ...B, ...C, ...A, ...C, ...D);
    } return { data: new Float32Array(data), color: rgb(color) }; }
function artwork(x: number, y: number, z: number, size: number, url: string, flat = false): Mesh { return { color: [1, 1, 1], texture: url, data: new Float32Array(flat ? face([x - size / 2, y, z + size / 2], [x + size / 2, y, z + size / 2], [x + size / 2, y, z - size / 2], [x - size / 2, y, z - size / 2], [0, 1, 0]) : face([x - size / 2, y, z], [x + size / 2, y, z], [x + size / 2, y + size, z], [x - size / 2, y + size, z], [0, 0, 1])) }; }
const getUrl = (a: ReturnType<typeof ingredientIllustration>) => a && (hostedCatalogueUrl(a.path) || assetUrl(a.path));
const poses: Record<View, {
    eye: Vec;
    target: Vec;
}> = { room: { eye: [7.4, 5.4, 10.6], target: [0, 1.02, 0] }, table: { eye: [3.8, 4.4, 6.9], target: [0, 1.05, .75] }, fridge: { eye: [-1.15, 2.8, 4.6], target: [-2.15, 1.55, -1.3] }, pantry: { eye: [3.5, 2.8, 4.6], target: [2.15, 1.45, -1.3] } };
const hinges = { fridge: [-3.1, 0, -.78] as Vec, pantry: [1.65, 0, -.78] as Vec };
function scene(batches: Batch[]) {
    const m: Mesh[] = [];
    const box = (...p: Parameters<typeof cube>) => m.push(cube(...p));
    box(0, -.12, 0, 7, .24, 5.5, 'c99f70');
    for (let i = 0; i < 11; i++)
        box(0, .008, -2.5 + i * .48, 6.95, .014, .019, 'b28b63');
    box(0, 1.55, -2.62, 7, 3.1, .14, 'fff1da');
    box(-3.49, 1.55, -.5, .12, 3.1, 4.35, 'f7e6c9');
    box(0, .15, -2.52, 7, .28, .12, 'a66a48');
    // Open wall window, porcelain frame and terracotta tiled backsplash.
    box(.05, 2.26, -2.53, 2.3, 1.25, .03, 'a7ced0');
    for (const x of [-1.12, .04, 1.2])
        box(x, 2.26, -2.46, .075, 1.34, .09, 'fff0d7');
    for (const y of [1.61, 2.26, 2.91])
        box(.04, y, -2.46, 2.42, .075, .09, 'fff0d7');
    for (let i = 0; i < 12; i++)
        box(-1.4 + i * .24, 1.24, -2.51, .225, .37, .025, i % 3 === 0 ? 'b26b4c' : 'd8ae8d');
    // Wooden counter, sink and two side storage cabinets; all original geometry.
    box(0, .48, -1.83, 2.7, .96, 1.04, '7d987e');
    box(0, 1, -1.83, 2.86, .14, 1.14, 'f3e6cd');
    for (let i = 0; i < 3; i++) {
        box(-.9 + i * .9, .49, -1.275, .85, .76, .035, 'a5b39b');
        box(-.9 + i * .9, .68, -1.24, .27, .045, .04, '8b5238');
    }
    box(.2, 1.08, -1.83, .81, .035, .57, '667a78');
    box(.2, 1.13, -2.07, .07, .25, .07, 'a5aeaa');
    box(.2, 1.25, -1.99, .07, .06, .22, 'a5aeaa');
    box(-.91, 1.084, -1.8, .69, .022, .56, '4b4940');
    for (const pos of [[-1.08, -1.95], [-.74, -1.65]])
        m.push(roundMesh(pos[0], 1.10, pos[1], .145, .015, '9b9a87', true));
    // Pendant lights, a warm wooden rail, and a real open cookbook object.
    for (const x of [-.7, .72]) {
        box(x, 3.23, -.5, .035, .82, .035, 'a68555');
        m.push(roundMesh(x, 2.78, -.5, .23, .25, 'e5d0a4', false));
        m.push(roundMesh(x, 2.75, -.5, .19, .025, 'fff4d8', true));
    }
    box(-2.95, 2.99, -2.05, .86, .06, .22, 'a97a4e');
    // A decorative original houseplant, not user food stock.
    box(.92,1.20,-2.13,.32,.3,.32,'b96f49');
    box(.92,1.36,-2.13,.35,.055,.35,'d19264');
    for(const [dx,dz,h] of [[-.10,.02,.22],[.13,.03,.29],[.05,-.11,.32],[-.06,-.14,.24],[.01,.12,.20]]){box(.92+dx*.5,1.39+h*.35,-2.13+dz*.5,.021,h*.75,.021,'687956');m.push(roundMesh(.92+dx,1.40+h,-2.13+dz,.095,.12,'78946a',false));}
    // Cotton runner and cushions bring a tactile note to the spatial model.

    for (const [kind, x, col] of [['fridge', -2.35, 'ebe8d1'], ['pantry', 2.4, 'bd8a66']] as const) {
        box(x, 1.43, -2.23, 1.5, 2.86, .14, col);
        for (const side of [-.72, .72])
            box(x + side, 1.43, -1.54, .12, 2.86, 1.38, col);
        for (const y of [.07, .65, 1.35, 2.05, 2.79])
            box(x, y, -1.52, 1.38, .075, 1.29, y === 2.79 ? col : 'ede0c1');
        box(x, 1.43, -.81, 1.42, 2.77, .1, col, kind);
        box(x + .59, 1.47, -.73, .065, .65, .07, 'a58454', kind);
        if (kind === 'pantry') {
            for (const y of [.77, 2.04]) {
                box(x, y, -.745, 1.13, 1.02, .035, 'c18a65', kind);
                box(x, y + .5, -.715, 1.16, .04, .035, 'd8a57e', kind);
                box(x - .56, y, -.715, .035, 1.02, .035, 'd8a57e', kind);
            }
        }
        else {
            box(x, 1.09, -.748, 1.38, .035, .04, 'c0bfae', kind);
            box(x + .59, .6, -.73, .058, .36, .07, 'a58454', kind);
        }
        const items = batches.filter(b => b.storage === (kind === 'fridge' ? 'Fridge' : 'Pantry') && b.qty > 0).slice(0, 6);
        items.forEach((b, i) => { let u = getUrl(ingredientIllustration(b.name, b.food?.category)); if (u)
            m.push(artwork(x - .36 + (i % 2) * .7, .12 + Math.floor(i / 2) * .71, -1.15, .56, u)); });
    }
    // Real dining table and an original open cookbook, not an invented meal.
    box(0, .99, .88, 2.7, .12, 1.68, 'bb8156');
    for (const x of [-1.23, 1.23])
        for (const z of [.2, 1.56])
            box(x, .49, z, .13, .97, .13, '95603d');
    box(0, 1.06, .89, 2.2, .018, 1.26, 'e5cbb0');
    for (const x of [-1.82, 1.82]) {
        box(x, .55, .88, .68, .13, .76, 'af8060');
        box(x,.645,.88,.62,.075,.70,'a9b49a');
        box(x + (x > 0 ? .29 : -.29), .94, .88, .11, .79, .76, '996448');
        for (const xx of [x - .26, x + .26])
            for (const zz of [.59, 1.17])
                box(xx, .27, zz, .065, .53, .065, '95603d');
    }
    ; // Food on the table remains upright in the attached real menu, not a distorted mesh texture.
    box(.0, 1.10, .82, 1.12, .07, .75, '8a5439');
    box(-.26, 1.151, .82, .51, .04, .69, 'fff2d3');
    box(.26, 1.151, .82, .51, .04, .69, 'f4e4c5');
    box(0, 1.174, .82, .025, .024, .68, 'bc9c70');
    for (let i = 0; i < 5; i++) {
        box(-.25, 1.174, .58 + .105 * i, .36, .003, .012, 'b59a77');
        box(.25, 1.174, .58 + .105 * i, .36, .003, .012, 'b59a77');
    }
    box(.63, 1.16, .82, .035, .035, .56, 'a65e43');
    return m;
}
function shader(g: WebGLRenderingContext, type: number, src: string) { const s = g.createShader(type)!; g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS))
    throw Error(g.getShaderInfoLog(s) || 'shader'); return s; }
export function LivingKitchenSpace({ batches, meal, zh, onFridge, onPantry, onMenu }: {
    batches: Batch[];
    meal?: Recipe;
    zh: boolean;
    onFridge: () => void;
    onPantry: () => void;
    onMenu: () => void;
}) {
    const canvas = useRef<HTMLCanvasElement>(null), wrap = useRef<HTMLDivElement>(null);
    const [view, setView] = useState<View>('room'), [ready, setReady] = useState(false), [closed, setClosed] = useState(false);
    const target = useRef({ view, closed });
    target.current = { view, closed };
    const invalidate = useRef<() => void>(() => { });
    const refs = useRef<Record<string, HTMLButtonElement | null>>({});
    const stockKey = JSON.stringify(batches.filter(b => b.qty > 0).map(b => [b.name, b.storage, b.food?.category]));
    useEffect(() => { if (!canvas.current || !wrap.current)
        return; const c = canvas.current!, w = wrap.current!; let gone = false; let cleanup = () => { }; setReady(false); try {
        const context = c.getContext('webgl', { antialias: true, alpha: true, depth: true, powerPreference: 'low-power' });
        if (!context)
            return;
        const g = context!;
        const program = g.createProgram()!, vs = shader(g, g.VERTEX_SHADER, V), fs = shader(g, g.FRAGMENT_SHADER, F);
        g.attachShader(program, vs);
        g.attachShader(program, fs);
        g.linkProgram(program);
        if (!g.getProgramParameter(program, g.LINK_STATUS))
            throw Error('link');
        g.useProgram(program);
        const at = (n: string) => g.getAttribLocation(program, n), un = (n: string) => g.getUniformLocation(program, n);
        const p = at('p'), n = at('n'), uv = at('uv');
        const U = Object.fromEntries(['eye', 'axisR', 'axisU', 'axisF', 'lens', 'hinge', 'angle', 'color', 'textured','shadowPass','shadowEnabled','shadowMap','shadowTexel','image'].map(x => [x, un(x)]));
        let yaw = 0, drag: null | {
            x: number;
            y: number;
            start: number;
            id: number;
        } = null;
        let frame = 0, currentFocal = 0, eye = [...poses.room.eye] as Vec, aim = [...poses.room.target] as Vec, fr = 0, pa = 0;
        const reduce = matchMedia('(prefers-reduced-motion: reduce)');
        // Portable RGBA shadow depth map with a depth renderbuffer. No extension,
        // asset, or perpetual loop; cache between camera-only movements.
        const shadowSize=innerWidth<700?512:1024,shadowTexture=g.createTexture()!,shadowFbo=g.createFramebuffer()!,shadowDepth=g.createRenderbuffer()!;
        g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,shadowTexture);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,shadowSize,shadowSize,0,g.RGBA,g.UNSIGNED_BYTE,null);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
        g.bindFramebuffer(g.FRAMEBUFFER,shadowFbo);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,shadowTexture,0);g.bindRenderbuffer(g.RENDERBUFFER,shadowDepth);g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT16,shadowSize,shadowSize);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,shadowDepth);const shadows=g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE;g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindTexture(g.TEXTURE_2D,null);g.uniform1i(U.image,0);g.uniform1i(U.shadowMap,1);g.uniform1f(U.shadowTexel,1/shadowSize);
        let shadowSignature='';const textures = new Map<string, WebGLTexture>(), loading = new Set<string>();
        const objects = scene(batches).map(o => { const buf = g.createBuffer()!; g.bindBuffer(g.ARRAY_BUFFER, buf); g.bufferData(g.ARRAY_BUFFER, o.data, g.STATIC_DRAW); if (o.texture && !loading.has(o.texture)) {
            loading.add(o.texture);
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => { if (gone)
                return; try {
                const t = g.createTexture()!;
                g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D, t);
                g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, 1);
                g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img);
                g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
                g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
                g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
                g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
                textures.set(o.texture!, t);
                request();
            }
            catch { } };
            img.src = o.texture;
        } return { ...o, buf }; });
        function drawObjects(){for (const o of objects) {
            const texture = o.texture && textures.get(o.texture);
            if (o.texture && !texture)
                continue;
            g.bindBuffer(g.ARRAY_BUFFER, o.buf);
            for (const [loc, size, offset] of [[p, 3, 0], [n, 3, 12], [uv, 2, 24]]) {
                g.enableVertexAttribArray(loc);
                g.vertexAttribPointer(loc, size, g.FLOAT, false, 32, offset);
            }
            g.uniform3fv(U.hinge, o.door ? hinges[o.door] : [0, 0, 0]);
            g.uniform1f(U.angle, o.door === 'fridge' ? fr : o.door === 'pantry' ? pa : 0);
            g.uniform3fv(U.color, o.color);
            g.uniform1i(U.textured, texture ? 1 : 0);
            g.activeTexture(g.TEXTURE0);if (texture)
                g.bindTexture(g.TEXTURE_2D, texture);
            g.drawArrays(g.TRIANGLES, 0, o.data.length / 8);
        }}
        function request() { if (!frame && !gone)
            frame = requestAnimationFrame(render); }
        function render() { frame = 0; if (gone || g.isContextLost())
            return; const base = poses[target.current.view], a = target.current.view === 'room' ? yaw : 0, pose = { eye: [base.eye[0] * Math.cos(a) + base.eye[2] * Math.sin(a), base.eye[1], -base.eye[0] * Math.sin(a) + base.eye[2] * Math.cos(a)] as Vec, target: base.target }, speed = reduce.matches ? 1 : .16; let delta = 0; for (let i = 0; i < 3; i++) {
            const dx = pose.eye[i] - eye[i], dy = pose.target[i] - aim[i];
            eye[i] += dx * speed;
            aim[i] += dy * speed;
            delta += Math.abs(dx) + Math.abs(dy);
        } const fAngle = target.current.view === 'fridge' && !target.current.closed ? -1.52 : 0, pAngle = target.current.view === 'pantry' && !target.current.closed ? -1.52 : 0; delta += Math.abs(fAngle - fr) + Math.abs(pAngle - pa); fr += (fAngle - fr) * speed; pa += (pAngle - pa) * speed; const r = w.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 1.5), width = Math.max(1, Math.round(r.width * dpr)), height = Math.max(1, Math.round(r.height * dpr)); if (c.width !== width || c.height !== height) {
            c.width = width;
            c.height = height;
        } const axisF = norm(sub(aim, eye)), axisR = norm(cross(axisF, [0, 1, 0])), axisU = cross(axisR, axisF), aspect = width / height, desiredFocal = target.current.view === 'room' ? Math.min(4.45, 3.10 * aspect) : Math.min(2.65, 1.55 * aspect), initialFocal = currentFocal || desiredFocal; delta += Math.abs(desiredFocal - initialFocal); currentFocal = initialFocal + (desiredFocal - initialFocal) * speed; const lens: [number, number] = [currentFocal / aspect, currentFocal]; g.viewport(0, 0, width, height); g.clearColor(0, 0, 0, 0); g.enable(g.DEPTH_TEST); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.uniform3fv(U.eye, eye); g.uniform3fv(U.axisR, axisR); g.uniform3fv(U.axisU, axisU); g.uniform3fv(U.axisF, axisF); g.uniform2fv(U.lens, lens); const signature=`${fr.toFixed(2)}:${pa.toFixed(2)}:${textures.size}`;
        if(shadows&&signature!==shadowSignature){g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,null);g.bindFramebuffer(g.FRAMEBUFFER,shadowFbo);g.viewport(0,0,shadowSize,shadowSize);g.clearColor(1,1,1,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.uniform1i(U.shadowPass,1);g.uniform1i(U.shadowEnabled,0);drawObjects();g.bindFramebuffer(g.FRAMEBUFFER,null);shadowSignature=signature;}
        g.viewport(0,0,width,height);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.uniform1i(U.shadowPass,0);g.uniform1i(U.shadowEnabled,shadows?1:0);g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,shadows?shadowTexture:null);drawObjects();c.dataset.softShadows=shadows?'true':'false'; for (const [key, pos] of Object.entries({ table: [0, 1.35, 1.2], fridge: [-2.35, 2.15, -.55], pantry: [2.4, 2.15, -.55] })) {
            const el = refs.current[key];
            if (!el)
                continue;
            const d = sub(pos as Vec, eye), z = dot(d, axisF), x = (dot(d, axisR) * lens[0] / z + 1) * 50, y = (1 - dot(d, axisU) * lens[1] / z) * 50;
            el.style.left = `${Math.max(12, Math.min(88, x))}%`;
            el.style.top = `${Math.max(12, Math.min(84, y))}%`;
            el.hidden = target.current.view !== 'room';
        } c.dataset.spaceFrame = `${eye.map(x => x.toFixed(2)).join(',')};${fr.toFixed(2)},${pa.toFixed(2)}`; if (delta > .015 && !reduce.matches)
            request(); }
        ;
        const down = (e: PointerEvent) => { if (target.current.view !== 'room' || e.target instanceof HTMLButtonElement || e.target instanceof Element && e.target.closest('button') || reduce.matches)
            return; drag = { x: e.clientX, y: e.clientY, start: yaw, id: e.pointerId }; };
        const move = (e: PointerEvent) => { if (!drag || drag.id !== e.pointerId)
            return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy))
            return; yaw = Math.max(-.60, Math.min(.38, drag.start + dx / Math.max(200, w.clientWidth) * 1.45)); request(); };
        const end = () => { drag = null; };
        w.addEventListener('pointerdown', down);
        w.addEventListener('pointermove', move, { passive: true });
        w.addEventListener('pointerup', end);
        w.addEventListener('pointercancel', end);
        w.addEventListener('pointerleave', end);
        invalidate.current = request;
        const obs = new ResizeObserver(request);
        obs.observe(w);
        const lost = (e: Event) => { e.preventDefault(); setReady(false); };
        c.addEventListener('webglcontextlost', lost);
        reduce.addEventListener('change', request);
        render();
        setReady(true);
        cleanup = () => { cancelAnimationFrame(frame); obs.disconnect(); w.removeEventListener('pointerdown', down); w.removeEventListener('pointermove', move); w.removeEventListener('pointerup', end); w.removeEventListener('pointercancel', end); w.removeEventListener('pointerleave', end); reduce.removeEventListener('change', request); c.removeEventListener('webglcontextlost', lost); for (const o of objects)
            g.deleteBuffer(o.buf); for (const t of textures.values())
            g.deleteTexture(t); g.deleteTexture(shadowTexture);g.deleteFramebuffer(shadowFbo);g.deleteRenderbuffer(shadowDepth);g.deleteProgram(program); g.deleteShader(vs); g.deleteShader(fs); };
    }
    catch {
        setReady(false);
    } return () => { gone = true; cleanup(); invalidate.current = () => { }; }; }, [stockKey]);
    useEffect(() => invalidate.current(), [view, closed]);
    const label = (en: string, cn: string) => zh ? cn : en;
    const choose = (next: View) => { setView(next); setClosed(false); };
    const items = batches.filter(b => b.qty > 0 && b.storage === (view === 'fridge' ? 'Fridge' : 'Pantry'));
    const action = view === 'table' ? onMenu : view === 'fridge' ? onFridge : onPantry;
    return <section className="living-space-feature" aria-labelledby="living-space-title"><div className="living-space-heading"><div><p className="meal-eyebrow">{label('A KITCHEN YOU CAN EXPLORE', '可以探索的厨房')}</p><h2 id="living-space-title">{label('Step inside.', '走进厨房。')}</h2></div><p>{label('Your meals, your ingredients, your space.', '你的餐食、食材和厨房。')}</p></div><div ref={wrap} className="living-space-stage" data-space-ready={ready} data-space-view={view}><canvas ref={canvas} aria-hidden="true"/><div className="living-space-fallback" aria-hidden="true"><FoodIllustration asset={sceneIllustration('kitchen-counter')} decorative/><span>{label('Your kitchen', '我的厨房')}</span></div>{(['table', 'fridge', 'pantry'] as const).map(key => <button type="button" key={key} ref={el => { refs.current[key] = el; }} className="living-space-hotspot" aria-label={key==='table'?label('Explore the table in 3D','探索3D餐桌'):key==='fridge'?label('Explore fridge in 3D','探索3D冰箱'):label('Explore pantry in 3D','探索3D储藏柜')} hidden={!ready || view !== 'room'} onClick={() => choose(key)}>{key === 'table' ? label('The table', '餐桌') : key === 'fridge' ? label('Fridge', '冰箱') : label('Pantry', '储藏柜')} <ArrowUpRight size={14}/></button>)}{view !== 'room' && <button type="button" className="space-back" onClick={() => choose('room')}>{label('← Whole kitchen', '← 整个厨房')}</button>}</div><div className="living-space-controls">{ready && view === 'room' && <small className="space-orbit-hint">{label('Drag to look around · choose a room to explore', '拖动查看空间 · 选择区域探索')}</small>}<div role="group" aria-label={label('Kitchen viewpoints', '厨房视角')}>{(['room', 'table', 'fridge', 'pantry'] as const).map(key => <button type="button" key={key} aria-label={key==='room'?label('Whole kitchen viewpoint','整个厨房视角'):key==='table'?label('Table viewpoint','餐桌视角'):key==='fridge'?label('Fridge viewpoint','冰箱视角'):label('Pantry viewpoint','储藏柜视角')} aria-pressed={view === key} onClick={() => choose(key)}>{key === 'room' ? label('Whole kitchen', '整个厨房') : key === 'table' ? <><Utensils size={16}/>{label('Table', '餐桌')}</> : key === 'fridge' ? <><Refrigerator size={16}/>{label('Fridge', '冰箱')}</> : <><Archive size={16}/>{label('Pantry', '储藏柜')}</>}</button>)}</div>{view !== 'room' && <div className="living-space-detail"><div>{view === 'table' && meal && <FoodIllustration asset={recipeDishIllustration(meal)} decorative className="space-menu-thumbnail"/>}<strong>{view === 'table' ? (meal?.name || label('Today’s menu', '今日餐单')) : label(items.length + ' recorded batches', items.length + ' 批已记录食材')}</strong>{view !== 'table' && <span>{items.slice(0, 3).map(x => x.name).join(' · ') || label('Nothing stored here yet.', '这里暂时没有食材。')}</span>}</div>{view !== 'table' && ready && <button type="button" className="secondary" onClick={() => setClosed(x => !x)}>{closed ? label('Open door', '打开柜门') : label('Close door', '关闭柜门')}</button>}<button className="primary" onClick={action}>{view === 'table' ? label('View today’s menu', '查看今日餐单') : view === 'fridge' ? label('Open fridge workspace', '打开冰箱管理') : label('Open pantry workspace', '打开储藏管理')}<ArrowUpRight size={16}/></button></div>}</div></section>;
}

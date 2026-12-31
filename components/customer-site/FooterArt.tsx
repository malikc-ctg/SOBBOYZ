'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Footer artwork: Toronto from the harbour, dithered to the brand colours and
 * shown on a CRT, with a limewash finish. The scene is still. Only the logo wave
 * moves. Decorative, so it is hidden from assistive technology.
 *
 * /footer-city.png is a render of the real downtown buildings (footprints and heights
 * from Overture Maps and OpenStreetMap), seen from the harbour. See city() below.
 * That data has to be credited: footer.skylineCredit in content/site.ts.
 * /footer-art.webp is a still of the result, for browsers without WebGL 2.
 */

/** Height of the logo's wave across its width, as a share of that width (from logo.png). */
const WAVE = [
  .0744, .0744, .0725, .0709, .0690, .0670, .0651, .0635, .0620, .0607, .0592, .0577, .0565, .0554,
  .0546, .0537, .0527, .0516, .0506, .0499, .0493, .0488, .0485, .0483, .0483, .0481, .0480, .0479,
  .0478, .0478, .0479, .0480, .0482, .0483, .0484, .0487, .0491, .0496, .0503, .0511, .0522, .0532,
  .0541, .0550, .0558, .0569, .0582, .0597, .0612, .0628, .0643, .0660, .0678, .0697, .0718, .0740,
  .0763, .0786, .0811, .0836, .0863, .0890, .0918, .0947, .0975, .1003, .1031, .1058, .1085, .1110,
  .1136, .1160, .1184, .1207, .1229, .1250, .1270, .1287, .1303, .1319, .1335, .1348, .1358, .1366,
  .1374, .1381, .1386, .1389, .1391, .1393, .1394, .1393, .1391, .1389, .1387, .1383, .1377, .1370,
  .1363, .1357, .1349, .1340, .1327, .1316, .1304, .1294, .1282, .1270, .1255, .1241, .1228, .1215,
  .1200, .1184, .1169, .1156, .1143, .1129, .1113, .1099, .1087, .1076, .1064, .1050, .1038, .1027,
  .1018, .1010, .1002, .0994, .0985, .0976, .0970, .0966, .0965, .0964, .0963, .0963, .0964, .0966,
  .0968, .0974, .0983, .0994, .1005, .1016, .1028, .1043, .1060, .1078, .1097, .1118, .1141, .1164,
  .1190, .1216, .1243, .1271, .1299, .1328, .1357, .1386, .1415, .1443, .1470, .1497, .1523, .1548,
  .1572, .1594, .1615, .1634, .1652, .1669, .1684, .1696, .1707, .1718, .1730, .1738, .1744, .1747,
  .1751, .1753, .1753, .1750, .1747, .1744, .1740, .1733, .1724, .1714, .1705, .1697, .1689, .1678,
  .1666, .1651, .1637, .1623, .1609, .1593, .1577, .1562, .1546, .1530, .1513, .1497, .1481, .1464,
  .1448, .1431, .1414, .1397, .1381, .1365, .1350, .1333, .1315, .1299, .1284, .1270, .1253, .1239,
  .1225, .1211, .1196, .1180, .1167, .1156, .1146, .1135, .1122, .1109, .1099, .1091, .1084, .1076,
  .1069, .1060, .1051, .1042, .1036, .1032, .1028, .1024, .1021, .1019, .1019, .1019, .1019, .1021,
  .1024, .1028, .1032, .1036, .1042, .1051, .1062, .1072, .1082, .1091, .1104, .1118, .1136, .1154,
  .1174, .1195, .1218, .1244, .1273, .1303, .1337, .1373, .1414, .1457, .1508, .1567, .1634, .1710,
  .1779, .1779,
];
const WAVE_RATIO = Math.max(...WAVE);

/** The city render covers 1770 m by 600 m. */
const CITY_WIDTH = 1770;
const FRAME_MS = 32;
/** Spare dither dots around the stored scene, so the curved glass never samples past its edge. */
const PAD = 32;

const VERTEX = `#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0, 1); }`;

const fragment = (pass: 0 | 1) => `#version 300 es
#define P${pass}
precision highp float;
out vec4 o;
uniform sampler2D C,K,B;
uniform vec2 R;
uniform float D,T,S,TX,WL,FD;
uniform vec4 WV;
uniform vec3 M,MN;
const float CELL=2.;   // one dither dot, in CSS px
const float T0=14.3;   // the scene is frozen at this moment; only the wave uses T
// Hash and value noise.
float h1(float n) {
  return fract(sin(n*91.345)*47453.5);
}
float h2(vec2 p) {
  p=fract(p*vec2(.1031,.1030));
  p+=dot(p,p.yx+33.33);
  return fract((p.x+p.y)*p.x*7.31);
}
float vn(vec2 p) {
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);
}
float fbm(vec2 p) {
  return .5*vn(p)+.27*vn(p*2.1+7.)+.15*vn(p*4.3+3.)+.08*vn(p*8.7);
}
// 8x8 ordered dither threshold.
float bayer(vec2 p) {
  ivec2 q=ivec2(mod(p,8.));
  int x=q.x,y=q.y,v=0;
  for(int i=0;i<3;i++) {
    int a=(x>>i)&1,b=(y>>i)&1;
    v+=((a^b)*2+b)<<(2*(2-i));
  }
  return (float(v)+.5)/64.;
}
// Brand ramp: navy-deep, mid navy, wave, light blue, cream.
vec3 pal(int i) {
  return i<=0?vec3(7,31,54)/255.:i==1?vec3(17,56,94)/255.:i==2?vec3(62,109,165)/255.:i==3?vec3(134,176,220)/255.:vec3(244,239,227)/255.;
}
vec3 dith(float t,vec2 c) {
  t=clamp(t,0.,1.)*4.;
  float f=floor(t);
  return pal(int(f)+(fract(t)>bayer(c)?1:0));
}
// City render. m is in metres from the CN Tower base. R = light, G = lit windows, B = nearness.
vec4 city(vec2 m,float lod) {
  vec2 u=vec2((m.x+1130.)/1770.,1.-m.y/600.);
  if(u.x<0.||u.x>1.||u.y<0.||m.y<0.)return vec4(0);
  return textureLod(C,u,lod);
}
// Sky glow, clouds, moon and stars.
float sky(vec2 p) {
  float h=(WL-p.y);
  float g=.40*exp(-max(h,0.)/(150.*S/.8));
  vec2 q=p/vec2(230.,34.);
  float cl=smoothstep(.46,.8,fbm(q+vec2(T0*.012,0.)));
  g+=cl*.20*smoothstep(560.*S,60.,h);
  vec2 mc=MN.xy;
  float mr=MN.z;
  float d=length(p-mc);
  float moon=smoothstep(mr+1.,mr-1.,d);
  float lit=.80+.28*dot((p-mc)/mr,vec2(-.55,-.6))-.34*smoothstep(.45,.75,fbm((p-mc)/mr*2.3+4.));
  g=mix(g+.24*exp(-max(d-mr,0.)/(mr*.9)),lit-cl*.35,moon);
  float st=h2(floor(p/CELL)+3.);
  g+=step(.9978,st)*(1.-moon)*max(step(p.x,TX+30.),smoothstep(FD+70.,FD+110.,p.y))*(.45+.35*sin(T0*2.+st*9e3))*smoothstep(40.,200.,h);
  return g;
}
// City above the waterline, its reflection below.
float scene(vec2 p) {
  vec2 m=vec2((p.x-TX)/S,(WL-p.y)/S);
  float t;
  if(p.y<WL) {
    float g=sky(p);
    vec4 c=city(m,log2(max(1.,1./S))*.6);
    float cov=smoothstep(.02,.2,c.b);
    float near=clamp((c.b-.2)/.8/max(cov,.01),0.,1.);
    float tw=.72+.5*step(.12,h1(floor(m.x/8.)*3.7+floor(m.y/9.)*11.3+floor(T0*.35+h1(floor(m.x/8.)+floor(m.y/9.)*57.)*9.)));
    float hz=.30*exp(-max(m.y,0.)/120.);
    float b=c.r*1.02+c.g*.85*tw;
    b=mix(hz+b*.62,b+hz*.25,near);
    t=mix(g,b,cov);
    float bl=city(m,4.5).g;
    t+=bl*.30;
    // beacon
    t+=smoothstep(9.,0.,length((m-vec2(0.,553.))*S))*(.5+.5*sin(T0*2.6));
  } else {
    float d=p.y-WL;
    float amp=1.5+d*.10;
    float w=sin(d*.55-T0*2.2+sin(p.x*.02)*2.)*amp+(vn(vec2(p.x*.02,d*.35-T0*1.4))-.5)*amp*3.;
    vec2 r=vec2(m.x+w/S,d*1.75/S);
    vec4 c=city(r,1.2);
    float cov=smoothstep(.02,.2,c.b);
    t=mix(sky(vec2(p.x+w,WL-d*1.75))*.8,c.r*.5+c.g*.95,cov);
    t=t*.82+.05+.24*smoothstep(.66,.9,vn(vec2(p.x*.035+T0*.25,d*.42-T0*.7)));
  }
  return t;
}
// Limewash: crossed, uneven brush strokes over soft clouding. 0 is no change.
float lime(vec2 p){
  p*=R.x<700.?1.7:1.;
  p+=22.*(vec2(vn(p/70.),vn(p/70.+9.))-.5);
  vec2 a=mat2(.82,.57,-.57,.82)*p,b=mat2(.77,-.64,.64,.77)*p;
  float s=fbm(a/vec2(150.,20.))+fbm(b/vec2(130.,17.)+31.);
  return clamp((s*.5-.5)*1.5+(fbm(p/170.+5.)-.5)*1.5,-.5,.5);
}
// Pass 0: the still scene, one texel per dither dot. Runs only when the size changes.
#ifdef P0
void main() {
  vec2 c=floor(gl_FragCoord.xy)-32.,q=(c+.5)*CELL;
  float l=lime(q),f=smoothstep(0.,FD,q.y);
  o=vec4(dith((scene(q)+l*.17)*f,c),.5+l*f);
}
#else
// Pass 1: wave and CRT glass, every frame.
// The logo wave: exact outline, a slow swell, and a bend around the cursor.
bool wave(vec2 c,float l,out vec3 col) {
  vec2 q=(c+.5)*CELL;
  vec2 v=q-M.xy;
  float mr=WV.w*.62,mf=M.z*exp(-dot(v,v)/(mr*mr)),an=mf*.13;
  q=M.xy+mat2(cos(an),-sin(an),sin(an),cos(an))*v*(1.-mf*.09);
  float x=(q.x-WV.x)/WV.z;
  if(q.y>WV.y+WV.w*.3)return false;
  x=clamp(x,0.,1.);
  float sw=(sin(x*9.4-T*.9)*.6+sin(x*16.-T*1.45+1.3)*.4)*WV.w*.045;
  float top=WV.y-texture(K,vec2(x,.5)).r*WV.w+sw;
  if(q.y<top)return false;
  float e=q.y-top,dp=e/WV.w;
  float t=.5+.42*exp(-e/2.6)+.22*exp(-e/(WV.w*.045))*(.75+.25*sin(q.x*.03-T*1.5));
  float fl=sin(e*.21+sin(q.x*.011-T*.45)*2.2-T*.8);
  t+=.055*smoothstep(.78,1.,fl)*smoothstep(.02,.2,dp);
  col=dith(t+l*(l>0.?.20:.11),c);
  return true;
}
// Wave in front, stored scene behind.
vec3 shade(vec2 p){
  vec2 c=floor(p/CELL);
  vec4 s=texelFetch(B,clamp(ivec2(c)+32,ivec2(0),textureSize(B,0)-1),0);
  float l=s.a-.5;
  vec3 w;
  if(!wave(c,l,w))w=s.rgb;
  // A thin chalky film where the wash is thick, a slightly deeper tone where it is thin.
  return mix(w,vec3(.79,.85,.91),max(l,0.)*.30)*(1.+min(l,0.)*.30);
}
void main() {
  vec2 p=vec2(gl_FragCoord.x,R.y*D-gl_FragCoord.y)/D;
  vec2 p0=p;
  vec2 n=(p-R*.5)/(R*.5);
  // tube curvature and colour fringe, both constant
  p.x+=n.x*n.y*n.y*R.x*.006;
  p.y+=n.y*n.x*n.x*-4.;
  float ca=.9+2.2*n.x*n.x;
  vec3 col=vec3(shade(p+vec2(ca,0)).r,shade(p).g,shade(p-vec2(ca,0)).b);
  float fade=smoothstep(0.,FD,p0.y);
  vec3 bg=pal(0);
  float sl=mod(floor(gl_FragCoord.y/max(1.,floor(D+.01))),2.);
  col*=mix(1.,mix(1.10,.80,sl),fade);
  if(D>1.4) {
    float k=mod(floor(gl_FragCoord.x),3.);
    col*=mix(vec3(1),vec3(k<.5?1.12:.94,k>.5&&k<1.5?1.10:.95,k>1.5?1.14:.94),fade*.8);
  }
  o=vec4(mix(bg,col,smoothstep(0.,FD*.5,p0.y)),1);
}
#endif`;

const UNIFORMS = ['C', 'K', 'B', 'R', 'D', 'T', 'S', 'TX', 'WL', 'FD', 'WV', 'M', 'MN'] as const;
type Uniform = (typeof UNIFORMS)[number];

/** Starts the artwork and returns a function that stops it. Throws if the browser cannot run it. */
function startArt(canvas: HTMLCanvasElement, footer: HTMLElement, city: HTMLImageElement, onLost: () => void) {
  // Keep alpha on: with an opaque canvas the browser skips the footer colour behind
  // it, and an empty line shows on phones where the canvas starts mid-pixel.
  const gl = canvas.getContext('webgl2', { antialias: false });
  if (!gl) throw new Error('WebGL 2 is not available');

  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };
  const programs = ([0, 1] as const).map((pass) => {
    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment(pass)));
    gl.bindAttribLocation(program, 0, 'a');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Footer shader failed to link');
    const at = Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(program, n)]));
    return { program, at };
  });

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const newTexture = (unit: number, min: number, mag: number) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag);
    return texture;
  };

  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  newTexture(0, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, city);
  gl.generateMipmap(gl.TEXTURE_2D);

  newTexture(1, gl.LINEAR, gl.LINEAR);
  const outline = new Uint8Array(WAVE.length * 4);
  WAVE.forEach((v, i) => outline.fill(Math.round((v / WAVE_RATIO) * 255), i * 4, i * 4 + 4));
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, WAVE.length, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, outline);

  const sceneTexture = newTexture(2, gl.NEAREST, gl.NEAREST);
  const sceneBuffer = gl.createFramebuffer();

  const values: Partial<Record<Uniform, number[]>> = {};
  const cursor = { x: 0, y: 0, pull: 0, target: 0 };
  let sceneW = 0;
  let sceneH = 0;
  let height = 0;

  const drawPass = (pass: 0 | 1) => {
    const { program, at } = programs[pass];
    gl.useProgram(program);
    gl.uniform1i(at.C, 0);
    gl.uniform1i(at.K, 1);
    gl.uniform1i(at.B, 2);
    for (const [name, v] of Object.entries(values)) {
      if (v.length === 1) gl.uniform1fv(at[name], v);
      else if (v.length === 2) gl.uniform2fv(at[name], v);
      else if (v.length === 3) gl.uniform3fv(at[name], v);
      else gl.uniform4fv(at[name], v);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, pass === 0 ? sceneBuffer : null);
    if (pass === 0) gl.viewport(0, 0, sceneW, sceneH);
    else gl.viewport(0, 0, canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  /** Places everything from the real page layout, then redraws the still scene. */
  const layout = () => {
    const box = canvas.getBoundingClientRect();
    const legal = footer.querySelector('.ft-legal')!.getBoundingClientRect();
    const width = box.width;
    height = box.height;
    if (!width || !height) return;

    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    sceneW = Math.ceil(width / 2) + PAD * 2;
    sceneH = Math.ceil(height / 2) + PAD * 2;
    gl.activeTexture(gl.TEXTURE2);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, sceneW, sceneH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sceneBuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTexture, 0);

    const phone = width < 700;
    const scale = phone ? Math.max(0.47, width / 1200) : width / CITY_WIDTH;
    const waveH = width * WAVE_RATIO;
    const waterline = height - waveH * (phone ? 1.06 : 0.93);
    const towerX = width * (phone ? 0.6 : 0.6385);
    values.R = [width, height];
    values.D = [dpr];
    values.S = [scale];
    values.TX = [towerX];
    values.WL = [waterline];
    values.WV = [0, height + 3, width, waveH + 3];
    values.FD = [phone ? 60 : 190];
    if (phone) {
      values.MN = [width * 0.24, waterline - (228 * scale) / 0.47, 30];
    } else {
      // The moon sits under the contact column, never behind its text.
      const radius = 84 * scale;
      const clear = width > 960 ? legal.bottom - box.top + radius + 26 : 0;
      values.MN = [towerX - 640 * scale, Math.max(waterline - 372 * scale, clear), radius];
    }
    drawPass(0);
  };

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let time = 12;
  const draw = () => {
    if (!height) return;
    if (reduced.matches) cursor.target = 0;
    cursor.pull = reduced.matches ? 0 : cursor.pull + (cursor.target - cursor.pull) * 0.05;
    values.T = [time];
    values.M = [cursor.x, cursor.y, cursor.pull];
    drawPass(1);
  };

  let frame = 0;
  let last = 0;
  let visible = false;
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const gap = now - last;
    if (gap < FRAME_MS) return;
    last = now;
    // After a pause the wave carries on from where it stopped.
    time += Math.min(gap, 100) / 1000;
    draw();
  };
  const update = () => {
    cancelAnimationFrame(frame);
    if (visible && !reduced.matches) frame = requestAnimationFrame(tick);
    else draw();
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const box = canvas.getBoundingClientRect();
    cursor.x = e.clientX - box.left;
    cursor.y = e.clientY - box.top;
    cursor.target = cursor.y > 0 && cursor.y < height ? 1 : 0;
  };
  const onLeave = () => {
    cursor.target = 0;
  };

  layout();
  draw();
  const resize = new ResizeObserver(() => {
    layout();
    draw();
  });
  resize.observe(footer);
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  });
  view.observe(canvas);
  footer.addEventListener('pointermove', onMove);
  footer.addEventListener('pointerleave', onLeave);
  reduced.addEventListener('change', update);
  canvas.addEventListener('webglcontextlost', onLost);

  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    view.disconnect();
    footer.removeEventListener('pointermove', onMove);
    footer.removeEventListener('pointerleave', onLeave);
    reduced.removeEventListener('change', update);
    canvas.removeEventListener('webglcontextlost', onLost);
  };
}

const STILL = <img className="ft-art-still" src="/footer-art.webp" alt="" loading="lazy" />;

export function FooterArt() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const footer = canvas?.closest('footer');
    if (still || !canvas || !footer) return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    const fail = () => {
      if (!cancelled) setStill(true);
    };

    // Load the city only when the visitor gets near the footer.
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        const city = new Image();
        city.src = '/footer-city.png';
        city
          .decode()
          .then(() => {
            if (!cancelled) stop = startArt(canvas, footer, city, fail);
          })
          .catch(fail);
      },
      { rootMargin: '800px' }
    );
    near.observe(canvas);
    return () => {
      cancelled = true;
      near.disconnect();
      stop?.();
    };
  }, [still]);

  return (
    <div className="ft-art" aria-hidden="true">
      {still ? STILL : <canvas ref={canvasRef} />}
      <noscript>{STILL}</noscript>
    </div>
  );
}

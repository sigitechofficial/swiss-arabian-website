/*
 * Sapil v2: The Scent Society collection page, the design "The Scent Society — Sapil" (owner 2026-12-30),
 * ported from its own script with as few changes as possible: our products, prices, links and wording
 * come in through `opts`; pictures are our WebP copies; everything it starts (WebGL, Lenis, GSAP tickers,
 * ScrollTriggers, listeners) is stopped by the function it returns. Plain JavaScript, as the design wrote it.
 */
/* The design's script as written: a few of its helpers are kept unused. */
/* eslint-disable @typescript-eslint/no-unused-vars, @typescript-eslint/no-unused-expressions */
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { BokehPass } from "./three/BokehPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function startSociety(opts) {
const disposers = [];
let alive = true;
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const on = (t, ty, fn, o) => { t.addEventListener(ty, fn, o); disposers.push(() => t.removeEventListener(ty, fn, o)); };
const tickAdd = (fn) => { gsap.ticker.add(fn); disposers.push(() => gsap.ticker.remove(fn)); };
const triggersBefore = new Set(ScrollTrigger.getAll());
gsap.registerPlugin(ScrollTrigger);
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const MOB=innerWidth<760||matchMedia('(hover:none)').matches;
const N=MOB?22000:52000, NH=MOB?2000:4600, NT=MOB?1600:3800;
const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const lerp=(a,b,t)=>a+(b-a)*t;
const splitTxt=t=>t.split(' ').map(w=>`<span class="wd">${[...w].map(c=>`<span class="ch">${c}</span>`).join('')}</span>`).join(' ');

/* ---------- the society: notes from sapil.com, note descriptions referenced to Fragrantica ---------- */
const P=opts.products;
const NP=P.length, TIERS=opts.copy.tiers, TK=['t','h','b'];
const PS=7, NST=1+NP*PS+1; // hero dust · per fragrance: bottle, top, heart, base, compass ×2, shop · closing dust
const seg=k=>{if(k<1)return{i:0,t:-1};if(k>=NST-1)return{i:NP-1,t:9};const j=k-1;return{i:Math.floor(j/PS),t:j%PS}};
/* Rest (owner 2027-01-02, "it scrolls too quickly"): the bottle, each note and the buy box hold still over a stretch of
   their scroll (raw a..b of the stage) at their reading point s; the scene moves only outside that stretch. */
const REST={0:[.14,.5,.24],1:[.14,.5,.24],2:[.14,.5,.24],3:[.14,.5,.24],6:[.2,.52,.32]};
const rest=(t,u)=>{const r=REST[t];if(!r)return u;const[a,b,s]=r;return u<a?u/a*s:u<=b?s:s+(u-b)/(1-b)*(1-s)};
const restMid=t=>{const r=REST[t];return r?(r[0]+r[1])/2:.24};

/* ---------- renderer ---------- */
const canvas=$('#gl');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,MOB?1.5:1.8));renderer.setSize(innerWidth,innerHeight,false);renderer.setClearColor(0,0);
renderer.toneMapping=THREE.NoToneMapping; // true product colour: no filmic curve shifting the reds and ambers
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(35,innerWidth/innerHeight,.1,100);camera.position.set(0,0,10);
const VH=2*10*Math.tan(THREE.MathUtils.degToRad(17.5)),VW=()=>VH*innerWidth/innerHeight;
const sx2w=px=>(px/innerWidth-.5)*VW(),sy2w=py=>(.5-py/innerHeight)*VH;
const pmrem=new THREE.PMREMGenerator(renderer);
// a dark product studio: black walls and a few strip softboxes, so the lacquer shows crisp vertical highlights and the paint colour stays deep
// a dark product studio built from each scene's own colours: walls in the room's tone, strip softboxes warmed by its accent,
// so the glass reflects the world it sits in, with soft highlights that never clip
const ENVS={};
function studioEnv(i){if(ENVS[i])return ENVS[i];const p=P[i],bg=new THREE.Color(p.bg),ac=new THREE.Color(p.ac),W=new THREE.Color('#fff');
  const sc=new THREE.Scene();sc.background=bg.clone().multiplyScalar(1.25);
  const tint=W.clone().lerp(ac,.32);
  const box=(w,h,x,y,z,i_)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:tint.clone().multiplyScalar(i_),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,y*.3,0);sc.add(m)};
  box(1.3,8,-4.2,.4,3,2.6);   // key strip, front left
  box(1.7,8,4.6,.4,1.4,1.5);  // fill strip, right
  box(1.1,8,2.2,.4,-5,1.8);   // rim strip, back right
  box(.9,8,-3.2,.4,-4.5,1.1); // rim strip, back left
  box(5,3.5,0,6.5,.8,1);      // overhead soft box
  {const f=new THREE.Mesh(new THREE.PlaneGeometry(9,3),new THREE.MeshBasicMaterial({color:new THREE.Color(p.c2).lerp(bg,.5).multiplyScalar(1.4),side:THREE.DoubleSide}));f.position.set(0,-4.5,2);f.lookAt(0,0,0);sc.add(f)} // coloured floor bounce
  return ENVS[i]=pmrem.fromScene(sc,.03).texture}
scene.environment=studioEnv(0);
// each fragrance gets its own reflection world: its palette above and below, its three ingredient photographs around the horizon,
// and two soft studio panels for the highlights, so the glass reflects the scene it sits in
const ENV={},ENVP={};
function ensureEnv(i){if(ENV[i]||ENVP[i])return;const p=P[i];
  ENVP[i]=Promise.all(['t','h','b'].map(n=>new Promise(res=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>res(null);im.src=ingUrl(p.k,n)}))).then(ims=>{
    const W=1024,H=512,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
    const g=x.createLinearGradient(0,0,0,H),cA=new THREE.Color(p.ac),cB=new THREE.Color(p.bg),c2=new THREE.Color(p.c2),hx=v=>'#'+v.getHexString();
    g.addColorStop(0,hx(cA.clone().lerp(new THREE.Color('#fff'),.45)));g.addColorStop(.28,hx(c2.clone().lerp(cA,.4)));g.addColorStop(.5,hx(cB.clone().multiplyScalar(2.2).lerp(c2,.3)));g.addColorStop(1,hx(cB.clone().multiplyScalar(.7)));
    x.fillStyle=g;x.fillRect(0,0,W,H);
    x.filter='blur(16px)';ims.forEach((im,j)=>{if(im){x.globalAlpha=.8;x.drawImage(im,j*W/3,H*.3,W/3,H*.42)}});x.filter='none';x.globalAlpha=1;
    const fade=x.createLinearGradient(0,H*.26,0,H*.34);fade.addColorStop(0,hx(c2.clone().lerp(cA,.4)));fade.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=fade;x.fillRect(0,H*.26,W,H*.08);
    x.filter='blur(10px)';x.fillStyle='rgba(255,250,242,.95)';x.fillRect(W*.12,H*.07,W*.2,H*.12);x.fillRect(W*.62,H*.09,W*.16,H*.1);x.fillStyle='rgba(255,250,242,.55)';x.fillRect(W*.4,H*.02,W*.12,H*.06);x.filter='none';
    const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.SRGBColorSpace;
    ENV[i]=pmrem.fromEquirectangular(t).texture;t.dispose();
    if(i+1<P.length)setTimeout(()=>ensureEnv(i+1),60);});
}

/* ---------- the bottle: a true 3D capsule built from the real silhouette, the packshot projected onto its glass ---------- */
const PROF=[.0268,.0986,.13,.1523,.1709,.185,.1964,.2068,.2145,.2214,.2273,.2318,.2359,.2395,.2423,.2441,.2459,.2473,.2486,.2495,.2505,.2505,.2514,.2514,.2514,.2514,.2514,.2514,.2514,.2514,.2514,.2514,.2514,.2514,.2514,.2514,.2514,.2514,.2514,.2509,.25,.2486,.2477,.2459,.2441,.2418,.2391,.2359,.2327,.2277,.2223,.2168,.21,.2027,.1932,.1836,.1727,.1591,.1414,.1182,.04];
const AR0=.503,SEAM=.352,DEP=1; // width/height, cap seam from the top, depth of the oval section
const rAt=f=>{const x=Math.max(0,Math.min(1,f))*60,i=Math.min(59,Math.floor(x)),t=x-i;return PROF[i]*(1-t)+PROF[i+1]*t};
function lathe(f0,f1,ph0,n){const pts=[];if(f0===0)pts.push(new THREE.Vector2(0,.5));
  for(let j=0;j<=n;j++){const f=f0+(f1-f0)*j/n;pts.push(new THREE.Vector2(rAt(f),.5-f))}
  if(f1===1)pts.push(new THREE.Vector2(0,-.5));
  const g=new THREE.LatheGeometry(pts.reverse(),64,ph0,Math.PI);g.scale(1,1,DEP);g.computeVertexNormals();
  // one cylindrical wrap for every bottle: u runs round the bottle (front at .5), v runs top to bottom, so both halves share one seamless texture
  const P_=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<P_.count;i++){let a=Math.atan2(P_.getX(i),P_.getZ(i));if(ph0>0&&a<0)a+=Math.PI*2;uv.setXY(i,a/(Math.PI*2)+.5,P_.getY(i)+.5)}uv.needsUpdate=true;return g}
const bottle=new THREE.Group();scene.add(bottle);const tilt=new THREE.Group();bottle.add(tilt);
const btex=[],btexB=[],bAR=[];
// metallic paint flake: a fine noise normal map under a smooth lacquer coat, so highlights sparkle as the lights move
const FLAKE=(()=>{const n=256,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),d=x.createImageData(n,n);
  for(let i=0;i<n*n;i++){const a=Math.random()*Math.PI*2,r=Math.pow(Math.random(),2.2);d.data[i*4]=128+Math.cos(a)*r*120;d.data[i*4+1]=128+Math.sin(a)*r*120;d.data[i*4+2]=255;d.data[i*4+3]=255}
  x.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(10,20);return t})();
// edge falloff: the silhouette darkens into the room instead of glowing, so there is no halo or fringe against the background
const edgeFall=m=>{m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\n{float ndv=abs(dot(normalize(normal),normalize(vViewPosition)));gl_FragColor.rgb=mix(diffuseColor.rgb*.78,gl_FragColor.rgb,smoothstep(.0,.42,ndv));}')};m.customProgramCacheKey=()=>'edgeClean';return m};
// body: gradient metallic paint on heavy glass, sealed under a high-gloss clear coat
const glassM=o=>edgeFall(new THREE.MeshPhysicalMaterial(Object.assign({transparent:true,color:new THREE.Color(1,1,1),roughness:.26,metalness:.6,normalMap:FLAKE,normalScale:new THREE.Vector2(.06,.06),clearcoat:.45,clearcoatRoughness:.06,specularIntensity:.35,envMapIntensity:1.05,emissive:new THREE.Color('#fff'),emissiveIntensity:.34},o)));
// cap: metallic painted magnetic cap, mirror-bright lacquer
const capM=o=>edgeFall(new THREE.MeshPhysicalMaterial(Object.assign({transparent:true,color:new THREE.Color(1,1,1),roughness:.18,metalness:.8,normalMap:FLAKE,normalScale:new THREE.Vector2(.05,.05),clearcoat:.55,clearcoatRoughness:.05,specularIntensity:.4,envMapIntensity:1.25,emissive:new THREE.Color('#fff'),emissiveIntensity:.42},o)));
const mBF=glassM({}),mBB=glassM({}),mCF=capM({}),mCB=capM({});
const seamM=new THREE.MeshPhysicalMaterial({color:'#2a2222',metalness:.5,roughness:.3,transparent:true});
const BGEO=[lathe(0,SEAM,-Math.PI/2,40),lathe(0,SEAM,Math.PI/2,40),lathe(SEAM,1,-Math.PI/2,90),lathe(SEAM,1,Math.PI/2,90)];
const SGEO=(()=>{const r=rAt(SEAM)*1.003,g=new THREE.CylinderGeometry(r,r,.003,128,1,true);g.scale(1,1,DEP);return g})();
function assemble(parent,mats){BGEO.forEach((g,j)=>{const me=new THREE.Mesh(g,mats[j]);me.renderOrder=8;parent.add(me)});const sm=new THREE.Mesh(SGEO,mats[4]);sm.renderOrder=8;sm.position.y=.5-SEAM;parent.add(sm)}
assemble(tilt,[mCF,mCB,mBF,mBB,seamM]);
const bMats=[mBF,mBB,mCF,mCB,seamM];
function setBOp(o){bMats.forEach(m=>{m.opacity=o;m.depthWrite=o>.98});tilt.visible=o>.008}
// front: the packshot with its silhouette bled outward so the projection never shows a fringe; back: the same colours with the print smoothed away
// one colour wrap for the whole bottle: the packshot's print sits on the front and melts into the bottle's own gradient toward the sides, so there is no seam
function rowAvg(p,w,h){const A=new Float32Array(h*3);
  for(let y=0;y<h;y++){let R_=0,G=0,B_=0,n=0;for(let i=Math.floor(w*.12);i<w*.88;i++){const k=(y*w+i)*4;if(p[k+3]>200){R_+=p[k];G+=p[k+1];B_+=p[k+2];n++}}
    n=Math.max(1,n);A[y*3]=R_/n;A[y*3+1]=G/n;A[y*3+2]=B_/n}
  const o=new Float32Array(h*3),Rv=Math.round(h*.02);
  for(let y=0;y<h;y++){let a0=0,a1=0,a2=0,n=0;for(let j=Math.max(0,y-Rv);j<=Math.min(h-1,y+Rv);j++){a0+=A[j*3];a1+=A[j*3+1];a2+=A[j*3+2];n++}o[y*3]=a0/n;o[y*3+1]=a1/n;o[y*3+2]=a2/n}
  return o}
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
function frontTex(img){const w=img.width,h=img.height,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(img,0,0);const d=x.getImageData(0,0,w,h),p=d.data,A=rowAvg(p,w,h);
  for(let y=0;y<h;y++){let l=-1,r=-1;for(let i=0;i<w;i++)if(p[(y*w+i)*4+3]>200){if(l<0)l=i;r=i}
    const cx=(l+r)/2,hw=Math.max(1,(r-l)/2);
    for(let i=0;i<w;i++){const k=(y*w+i)*4;const nx=l<0?1:Math.abs(i-cx)/hw,m=sm(.42,.8,nx);
      p[k]=p[k]*(1-m)+A[y*3]*m;p[k+1]=p[k+1]*(1-m)+A[y*3+1]*m;p[k+2]=p[k+2]*(1-m)+A[y*3+2]*m;p[k+3]=255}}
  x.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
function backTex(img){const w=img.width,h=img.height,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(img,0,0);const p=x.getImageData(0,0,w,h).data,A=rowAvg(p,w,h);
  const o=document.createElement('canvas');o.width=8;o.height=h;const ox=o.getContext('2d'),od=ox.createImageData(8,h);
  for(let y=0;y<h;y++)for(let i=0;i<8;i++){const k=(y*8+i)*4;od.data[k]=A[y*3];od.data[k+1]=A[y*3+1];od.data[k+2]=A[y*3+2];od.data[k+3]=255}
  ox.putImageData(od,0,0);const t=new THREE.CanvasTexture(o);t.colorSpace=THREE.SRGBColorSpace;return t}
// studio light: a warm key, a rim in the fragrance's colour, a cool kicker and a light that follows the cursor
scene.add(new THREE.AmbientLight('#ffffff',.08));const hemi=new THREE.HemisphereLight('#fff','#000',.3);scene.add(hemi);
const key=new THREE.DirectionalLight('#fff3e2',.75);key.position.set(-3,4,5);scene.add(key);
const rim=new THREE.DirectionalLight('#f4c9cb',1.1);rim.position.set(4,2,-4);scene.add(rim);
const rim2=new THREE.DirectionalLight('#dfe8ff',.5);rim2.position.set(-5,1,-3);scene.add(rim2);
const cursorLight=new THREE.PointLight('#fff1dc',5,9,1.6); // a faint touch of light under the cursor, not a spotlightcursorLight.position.set(2,2,3);scene.add(cursorLight);
const anchor=new THREE.Object3D();scene.add(anchor);
const shM=new THREE.ShaderMaterial({uniforms:{uO:{value:0}},transparent:true,depthWrite:false,
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;uniform float uO;void main(){float d=length((v-.5)*vec2(1.,3.4));gl_FragColor=vec4(0.,0.,0.,smoothstep(.5,0.,d)*uO);}`});
const shadow=new THREE.Mesh(new THREE.PlaneGeometry(1,1),shM);shadow.renderOrder=7;scene.add(shadow);
const glowM=new THREE.ShaderMaterial({uniforms:{uO:{value:0},uC:{value:new THREE.Color('#f4c9cb')}},transparent:true,depthWrite:false,
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;uniform float uO;uniform vec3 uC;void main(){float d=length((v-.5)*vec2(1.,.8));gl_FragColor=vec4(uC,smoothstep(.5,0.,d)*uO);}`});
const glow=new THREE.Mesh(new THREE.PlaneGeometry(1,1),glowM);glow.renderOrder=6;scene.add(glow);

/* ---------- ingredient photographs: full-bleed, quiet left third for the bottle and caption ---------- */
const photoVS=`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const photoFS=`uniform sampler2D map;uniform float uOp,uT,uRip,uZoom;uniform vec2 uM;uniform vec3 uBg;varying vec2 vUv;
void main(){vec2 uv=(vUv-vec2(.62,.5))/uZoom+vec2(.62,.5);
 vec2 d=vUv-uM;d.x*=1.78;float r=length(d);float w=sin(r*46.-uT*5.)*exp(-r*5.)*uRip;uv+=normalize(d+1e-5)*w*.009;
 vec3 c=texture2D(map,uv).rgb;c+=vec3(1.,.9,.75)*exp(-r*r*18.)*.05;
 c*=mix(.55,1.,smoothstep(.04,.42,vUv.x));c*=mix(.62,1.,smoothstep(0.,.32,vUv.y));
 float e=smoothstep(0.,.06,vUv.y)*smoothstep(1.,.92,vUv.y)*smoothstep(0.,.03,vUv.x)*smoothstep(1.,.97,vUv.x);
 c=mix(uBg,c,e);gl_FragColor=linearToOutputTexel(vec4(c,uOp));}`;
const photos=[];const PA=16/9,PO=1.2;
function planeSize(){const vw=VW();const w=Math.max(vw,VH*PA)*1.02;return [w,w/PA]}

/* ---------- morphing particles ---------- */
const geo=new THREE.BufferGeometry();
const aA=new Float32Array(N*3),aB=new Float32Array(N*3),cA=new Float32Array(N*3),cB=new Float32Array(N*3),aR=new Float32Array(N);
for(let i=0;i<N;i++)aR[i]=Math.random();
geo.setAttribute('position',new THREE.BufferAttribute(aA,3));geo.setAttribute('aB',new THREE.BufferAttribute(aB,3));geo.setAttribute('cA',new THREE.BufferAttribute(cA,3));geo.setAttribute('cB',new THREE.BufferAttribute(cB,3));geo.setAttribute('aR',new THREE.BufferAttribute(aR,1));
const U={uP:{value:0},uT:{value:0},uSurf:{value:1},uPix:{value:renderer.getPixelRatio()*(MOB?1.9:1.5)},uMouse:{value:new THREE.Vector3(99,99,0)},uVel:{value:0},uFade:{value:0},uMA:{value:new THREE.Matrix4()},uMB:{value:new THREE.Matrix4()},uBot:{value:new THREE.Vector3()}};
const pMat=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,depthTest:false,
vertexShader:`attribute vec3 aB;attribute vec3 cA;attribute vec3 cB;attribute float aR;
uniform float uP,uT,uSurf,uPix,uVel;uniform vec3 uMouse,uBot;uniform mat4 uMA,uMB;varying vec3 vC;varying float vA;
void main(){vec3 a=(uMA*vec4(position,1.)).xyz,b=(uMB*vec4(aB,1.)).xyz;
 float dl=aR*.38;float p=clamp((uP-dl)/.62,0.,1.);p=p*p*(3.-2.*p);float m=sin(3.14159*p);
 vec3 pos=mix(a,b,p);pos=mix(pos,uBot+(pos-uBot)*.35,m*.5*(.4+aR*.6));
 float t=uT*.35;vec3 q=pos*.55;vec3 fl=vec3(sin(q.y*2.1+t+aR*6.28)+.5*sin(q.z*3.3-t*1.3)+.25*sin(q.y*5.+t*2.),cos(q.x*1.9-t*.8+aR*4.)+.5*cos(q.z*2.7+t)+.3,sin(q.x*1.6+q.y*1.4+t*1.1+aR*3.)*.8);pos+=fl*m*(.5+aR*.85);pos.y+=m*m*(aR-.35)*.5;
 pos+=vec3(sin(uT*.9+aR*47.),cos(uT*.8+aR*31.),0.)*.012;pos.y+=uVel*(aR-.5)*.018;
 vec2 d=pos.xy-uMouse.xy;float f=exp(-dot(d,d)/.5);vec2 nd=normalize(d+1e-4);pos.xy+=(vec2(-nd.y,nd.x)*.32+nd*.1)*f*(.5+aR*.9);
 vC=mix(cA,cB,p)*(1.+f*.5);vA=max(uSurf,m)*(.5+aR*.5);
 vec4 mv=modelViewMatrix*vec4(pos,1.);gl_Position=projectionMatrix*mv;gl_PointSize=uPix*(.7+aR*.7)*(1.+m*.8)*(10./-mv.z);}`,
fragmentShader:`varying vec3 vC;varying float vA;uniform float uFade;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.1,d);if(a<.01)discard;gl_FragColor=vec4(vC,a*vA*uFade);}`});
const points=new THREE.Points(geo,pMat);points.frustumCulled=false;points.renderOrder=5;scene.add(points);

/* dust orbiting the bottle, tinted per fragrance */
const hg=new THREE.BufferGeometry(),hP=new Float32Array(NH*3),hR=new Float32Array(NH);
for(let i=0;i<NH;i++){const r=1.1+Math.pow(Math.random(),.55)*2.4,a=Math.random()*6.283;hP[i*3]=Math.cos(a)*r;hP[i*3+1]=(Math.random()-.5)*3.6;hP[i*3+2]=Math.sin(a)*r*.8;hR[i]=Math.random()}
hg.setAttribute('position',new THREE.BufferAttribute(hP,3));hg.setAttribute('aR',new THREE.BufferAttribute(hR,1));
const HU={uT:U.uT,uMouse:U.uMouse,uVel:U.uVel,uPix:U.uPix,uSpread:{value:0},uC:{value:new THREE.Vector3()},uScale:{value:1},uTint:{value:new THREE.Color('#f4c9cb')},uFade:{value:0}};
const halo=new THREE.Points(hg,new THREE.ShaderMaterial({uniforms:HU,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
vertexShader:`attribute float aR;uniform float uT,uVel,uPix,uSpread,uScale;uniform vec3 uMouse,uC;varying float vA;varying float vR;
vec3 rotY(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
void main(){vec3 p=rotY(position*uScale*(1.+uSpread*(1.2+aR*2.5)),uT*(.06+aR*.1)+uSpread*aR*2.);p.y+=sin(uT*.4+aR*20.)*.12-uVel*.025*aR;p+=uC;
 vec2 d=p.xy-uMouse.xy;float f=exp(-dot(d,d)/.6);p.xy+=normalize(d+1e-4)*f*.6;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
 vA=(.25+.75*fract(aR*13.))*(.55+.45*sin(uT*1.6+aR*40.))*(1.+f);vR=aR;gl_PointSize=uPix*(.5+aR*1.4)*(10./-mv.z);}`,
fragmentShader:`varying float vA;varying float vR;uniform vec3 uTint;uniform float uFade;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d);vec3 c=mix(vec3(1.,.93,.82),uTint*1.5+.1,step(.45,vR));gl_FragColor=vec4(c,a*vA*.5*uFade);}`}));
halo.frustumCulled=false;halo.renderOrder=9;scene.add(halo);

/* scent trail: particles shed from the bottle whenever it travels */
const tg=new THREE.BufferGeometry(),tP=new Float32Array(NT*3),tC=new Float32Array(NT*3),tL=new Float32Array(NT),tV=new Float32Array(NT*3),tS=new Float32Array(NT);
tg.setAttribute('position',new THREE.BufferAttribute(tP,3));tg.setAttribute('color',new THREE.BufferAttribute(tC,3));tg.setAttribute('aL',new THREE.BufferAttribute(tL,1));tg.setAttribute('aS',new THREE.BufferAttribute(tS,1));
const trail=new THREE.Points(tg,new THREE.ShaderMaterial({uniforms:{uPix:U.uPix},transparent:true,depthWrite:false,vertexColors:true,
vertexShader:`attribute float aL;attribute float aS;uniform float uPix;varying vec3 vC;varying float vA;void main(){vC=color;vA=aL;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=uPix*aS*(.4+aL)*(10./-mv.z);}`,
fragmentShader:`varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.05,d);if(a<.01)discard;gl_FragColor=vec4(vC*1.15,a*vA*.9);}`}));
trail.frustumCulled=false;trail.renderOrder=10;scene.add(trail);
let tHead=0;const tmpV=new THREE.Vector3();

/* star-dust for the compass */
const NS=MOB?900:2200,sg=new THREE.BufferGeometry(),sP=new Float32Array(NS*3),sR=new Float32Array(NS);
for(let i=0;i<NS;i++){sP[i*3]=(Math.random()-.5)*16;sP[i*3+1]=(Math.random()-.5)*8;sP[i*3+2]=(Math.random()-.5)*4;sR[i]=Math.random()}
sg.setAttribute('position',new THREE.BufferAttribute(sP,3));sg.setAttribute('aR',new THREE.BufferAttribute(sR,1));
const SU={uT:U.uT,uPix:U.uPix,uO:{value:0},uMouse:U.uMouse,uC:HU.uTint};
const snow=new THREE.Points(sg,new THREE.ShaderMaterial({uniforms:SU,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
vertexShader:`attribute float aR;uniform float uT,uPix;uniform vec3 uMouse;varying float vA;void main(){vec3 p=position;p.y=mod(p.y+uT*(.05+aR*.12)+4.,8.)-4.;p.x+=sin(uT*.4+aR*30.)*.3;
 vec2 d=p.xy-uMouse.xy;float f=exp(-dot(d,d)/.7);p.xy+=normalize(d+1e-4)*f*.8;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;vA=(.35+.65*aR)*(.6+.4*sin(uT*2.+aR*50.));gl_PointSize=uPix*(1.+aR*2.2)*(10./-mv.z);}`,
fragmentShader:`uniform float uO;uniform vec3 uC;varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d);gl_FragColor=vec4(mix(vec3(1.),uC,.35),a*vA*uO*.8);}`}));
snow.frustumCulled=false;snow.renderOrder=4;scene.add(snow);

/* ---------- shapes ---------- */
const IMG={};const loadImg=s=>IMG[s]||(IMG[s]=new Promise((res,rej)=>{const i=new Image();i.decoding='async';i.onload=()=>res(i);i.onerror=rej;i.src=s}));
// Speed (owner 2026-12-30): phones get the ingredient photos at half width (the particles sample them at 256 px).
const ingUrl=(k,tk)=>`${opts.base}/i-${k}-${tk}${MOB?'-m':''}.webp`;
function pixels(img,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,w,h);return x.getImageData(0,0,w,h).data}
function cdf(wt,count){const n=wt.length,c=new Float32Array(n);let t=0;for(let i=0;i<n;i++){t+=wt[i];c[i]=t}const o=new Uint32Array(count);for(let k=0;k<count;k++){const r=Math.random()*t;let lo=0,hi=n-1;while(lo<hi){const m=(lo+hi)>>1;if(c[m]<r)lo=m+1;else hi=m}o[k]=lo}return o}
function bottleCloud(img,ar){const h=220,w=Math.round(h*ar),d=pixels(img,w,h),wt=new Float32Array(w*h);
  for(let i=0;i<w*h;i++){const a=d[i*4+3]/255;wt[i]=a>.5?(.35+(d[i*4]+d[i*4+1]+d[i*4+2])/765):0}
  const idx=cdf(wt,N),P_=new Float32Array(N*3),C=new Float32Array(N*3);
  for(let k=0;k<N;k++){const i=idx[k],x=(i%w+Math.random())/w,y=(((i/w)|0)+Math.random())/h;
    const rr=Math.max(.02,rAt(y)),px_=(x-.5)*AR0,nx=Math.max(-1,Math.min(1,px_/rr)),depth=Math.sqrt(1-nx*nx)*rr*DEP*(Math.random()<.62?1:-1);
    P_[k*3]=px_;P_[k*3+1]=.5-y;P_[k*3+2]=depth;
    for(let j=0;j<3;j++)C[k*3+j]=Math.min(1,d[i*4+j]/255*1.15)}
  return {P:P_,C,bottle:true}}
function ingCloud(img){const w=256,h=144,d=pixels(img,w,h),wt=new Float32Array(w*h);
  for(let i=0;i<w*h;i++){const L=(d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)/255;wt[i]=Math.pow(Math.max(0,L-.07),1.1)}
  const idx=cdf(wt,N),UV=new Float32Array(N*3),C=new Float32Array(N*3);
  for(let k=0;k<N;k++){const i=idx[k];const r=d[i*4]/255,g=d[i*4+1]/255,b=d[i*4+2]/255;UV[k*3]=(i%w+Math.random())/w;UV[k*3+1]=(((i/w)|0)+Math.random())/h;UV[k*3+2]=r*.3+g*.59+b*.11;C[k*3]=Math.min(1,r*1.2);C[k*3+1]=Math.min(1,g*1.2);C[k*3+2]=Math.min(1,b*1.2)}
  return {UV,C,P:new Float32Array(N*3)}}
function placeIng(s){const [w,h]=planeSize();for(let k=0;k<N;k++){s.P[k*3]=(s.UV[k*3]-.5)*w;s.P[k*3+1]=(.5-s.UV[k*3+1])*h;s.P[k*3+2]=(s.UV[k*3+2]*.9-.2)*(.6+((k*7919)%100)/200)}return s}
function scatter(){const P_=new Float32Array(N*3),C=new Float32Array(N*3);for(let k=0;k<N;k++){const r=3+Math.random()*8,a=Math.random()*6.283,b=Math.acos(2*Math.random()-1);P_[k*3]=r*Math.sin(b)*Math.cos(a);P_[k*3+1]=r*Math.cos(b)*.7;P_[k*3+2]=r*Math.sin(b)*Math.sin(a)-3;C[k*3]=.95;C[k*3+1]=.88;C[k*3+2]=.8}return {P:P_,C}}

/* ---------- one continuous bottle path ---------- */
const B={x:0,y:-3,s:3,ry:0},BT={...B},BV={x:0,y:0,s:0,ry:0},PV={x:0,y:0,s:0,ry:0},PH={t:0,lz:0,lx:0,vz:0,vx:0};
const st={g:0};
const heroX=()=>MOB?0:sx2w(innerWidth*.66),heroY=()=>MOB?VH*.15:-.12,HERO=()=>VH*(MOB?.42:.66);
const noteX=()=>MOB?0:sx2w(innerWidth*.2),noteY=()=>MOB?VH*.2:sy2w(innerHeight*.35),NOTE=()=>VH*(MOB?.3:.5);
const cmpX=()=>MOB?0:sx2w(innerWidth*.64),cmpY=()=>MOB?VH*.15:-.05,CMP=()=>VH*(MOB?.34:.5);
const buyX=()=>MOB?0:sx2w(innerWidth*.72),buyY=()=>MOB?VH*.16:-.1;
let bProd=0;const TAU=Math.PI*2;
function targets(){
  const g=st.g,k=Math.min(NST-1,Math.floor(g)),u=g-k,t_=performance.now()/1000,{t}=seg(k);
  let x=heroX(),y=heroY(),s=HERO(),ry=-.5,rx=0;const idle=Math.sin(t_*.38)*.1;
  if(k===0){y=-VH*.7}
  else if(t===0){const a=ss(.45,1,u);ry=-.55+.95*ss(0,.45,u)+a*.6;x=lerp(x,noteX(),a);y=lerp(y,noteY(),a)-Math.sin(a*Math.PI)*VH*.05;s=lerp(s,NOTE(),a)}
  else if(t===1||t===2){x=noteX();y=noteY();s=NOTE();ry=1+(t-1+u)*.3}
  else if(t===3){const r=ss(.5,1,u);x=lerp(noteX(),cmpX(),r);y=lerp(noteY(),cmpY(),r)-Math.sin(r*Math.PI)*VH*.05;s=lerp(NOTE(),CMP(),r);ry=1.6+Math.min(u,.5)*.3+r*.7}
  else if(t===4||t===5){const p=(t-4+u)/2;x=cmpX();y=cmpY();s=CMP();ry=2.45+p*1.6;
    if(t===5&&u>.9){x=MOB?0:sx2w(innerWidth*.55);y=-VH*.9;s=HERO();ry=-1.6}}
  else if(t===6){const b=ss(.04,.26,u),o=ss(.5,1,u);x=lerp(MOB?0:sx2w(innerWidth*.55),buyX(),b);y=lerp(-VH*.9,buyY(),b)+o*VH*.18;s=HERO()*.95*(1-o*.25);ry=lerp(-1.6,-.42,b)+o*.9}
  Object.assign(BT,{x,y,s,ry:ry+idle,rx});
  anchor.position.set(heroX(),heroY(),0);anchor.scale.setScalar(HERO());anchor.rotation.set(0,-.55+idle,0);anchor.updateMatrixWorld(true);
}

/* ---------- stages ---------- */
let SH=[],BC=[],curK=-1,curA=null,curB=null,bOp=0,solid=0;const ID=new THREE.Matrix4();
function setPair(A,Bs){aA.set(A.P);cA.set(A.C);aB.set(Bs.P);cB.set(Bs.C);['position','aB','cA','cB'].forEach(n=>geo.attributes[n].needsUpdate=true);curA=A;curB=Bs}
function setBottle(i){if(i===bProd&&mBF.map)return;bProd=i;scene.environment=studioEnv(i);mBF.map=mBF.emissiveMap=mCF.map=mCF.emissiveMap=btex[i];mBB.map=mBB.emissiveMap=mCB.map=mCB.emissiveMap=btexB[i];bMats.forEach(m=>m.needsUpdate=true)}
function stage(g){
  const k=Math.min(NST-1,Math.floor(g)),u=g-k,{i,t}=seg(k),last=k===NST-1;
  if(k!==curK){curK=k;const A=SH[k],Bs=SH[Math.min(NST-1,k+1)];if(A.UV)placeIng(A);if(Bs.UV)placeIng(Bs);setPair(A,Bs)}
  const uP=last||t===4||t===5?0:k===0?ss(.25,1,u):ss(.5,1,u);U.uP.value=uP;
  const op=t>=1&&t<=3?ss(.02,.18,u)*(1-ss(.4,.52,u)):0, pi=t>=1&&t<=3?i*3+t-1:-1;
  photos.forEach((m,j)=>{const on=j===pi;m.visible=on&&op>.001&&m.userData.ready;if(on){m.material.uniforms.uOp.value=op;m.material.uniforms.uZoom.value=1.06+u*.1}});
  solid=k===0||last?0:t===0?ss(0,.1,u):t===5?1-ss(.8,.92,u):t===6?ss(.04,.2,u)*(1-ss(.42,.56,u)):1;
  if(k>0&&!last&&!(t===6&&u>.58))setBottle(i);
  U.uSurf.value=t===0?(u<.5?1-ss(0,.12,u):1):t===4||t===5?0:t===6?ss(.38,.5,u):t===3&&u>.5?1-ss(.86,1,uP):(1-op*.95);
  U.uFade.value=k===0?ss(.1,.6,u):last?1-ss(.1,.6,u):t===0?1-.8*ss(.1,.22,u)*(1-ss(.4,.52,u)):1;HU.uFade.value=k===0?ss(.3,.9,u):last?1-ss(0,.4,u):1;
  HU.uSpread.value=Math.sin(Math.PI*uP)*.6;
}

/* ---------- overlays ---------- */
const root=opts.root,marq=$('#marq');let marqK=-2;
function setMarq(t){marq.innerHTML=[...(t+' · ').repeat(4)].map(ch=>`<span>${ch===' '?'&nbsp;':ch}</span>`).join('')}
const mix=(a,b,t)=>{const A=new THREE.Color(a),B_=new THREE.Color(b);return A.lerp(B_,t)};
let paintF=-1;
function paint(f){ // the room takes on each fragrance's colour and mood, crossfading into the next
  f=Math.max(0,Math.min(NP-1,f));if(Math.abs(f-paintF)<.002)return;paintF=f;
  const i=Math.floor(f);paintMix(i,Math.min(NP-1,i+1),f-i);
}
let mixKey='';const WHITE=new THREE.Color('#fff');
function paintMix(i,j,t){
  const kk=i+'|'+j+'|'+t.toFixed(3);if(kk===mixKey)return;mixKey=kk;
  const bg=mix(P[i].bg,P[j].bg,t),ac=mix(P[i].ac,P[j].ac,t),c2=mix(P[i].c2,P[j].c2,t);
  root.style.setProperty('--bg','#'+bg.getHexString());root.style.setProperty('--ac','#'+ac.getHexString());
  $('#atmo .a1').style.background=`radial-gradient(closest-side,#${c2.getHexString()},transparent)`;$('#atmo .a2').style.background=`radial-gradient(closest-side,#${ac.getHexString()},transparent)`;$('#atmo .a3').style.background=`radial-gradient(closest-side,#${c2.getHexString()},transparent)`;
  HU.uTint.value.copy(ac);glowM.uniforms.uC.value.copy(ac);rim.color.copy(ac);
  hemi.color.copy(ac).lerp(WHITE,.6);hemi.groundColor.copy(bg);cursorLight.color.copy(ac).lerp(WHITE,.5);rim2.color.copy(c2).lerp(WHITE,.5);
  const lin=bg.clone().multiplyScalar(.55);photos.forEach(m=>m.material.uniforms.uBg.value.copy(lin));
}

/* ---------- intro: the society flies past in true 3D, driven by the scroll ---------- */
const IN={c:0,p:0,cOff:0,h:0,in:0,lastA:-1,mx:0,my:0,v:0,hover:-1,lift:[],B:[]};
const md=(n,m)=>((n%m)+m)%m,offs=i=>md(i-IN.c+NP/2,NP)-NP/2;
let goProduct=()=>{},goIntro=()=>{};
const introG=new THREE.Group();scene.add(introG);
let composer=null,bokeh=null;
function buildIntro(){
  P.forEach((p,i)=>{const tex=btex[i],e=new THREE.Color('#fff');
    const mats=[capM({map:tex,emissiveMap:tex,emissive:e}),capM({map:tex,emissiveMap:tex,emissive:e}),glassM({map:tex,emissiveMap:tex,emissive:e}),glassM({map:tex,emissiveMap:tex,emissive:e}),seamM.clone()];
    const g=new THREE.Group(),inner=new THREE.Group();g.add(inner);assemble(inner,mats);introG.add(g);IN.B.push({g,inner,mats});IN.lift.push(0)});
  // depth of field: the bottle in front is sharp, the ones flying in and out soften with distance, like a real lens
  composer=new EffectComposer(renderer);composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(innerWidth,innerHeight);
  composer.addPass(new RenderPass(scene,camera));
  bokeh=new BokehPass(scene,camera,{focus:10,aperture:.0045,maxblur:.011});
  {const orig=bokeh.render.bind(bokeh);bokeh.render=(...a)=>{const vis=scene.children.map(o=>o.visible);scene.children.forEach(o=>{o.visible=o===introG});orig(...a);scene.children.forEach((o,j)=>o.visible=vis[j])}}
  composer.addPass(bokeh);composer.addPass(new OutputPass());
  on(window,'pointermove',e=>{IN.mx=e.clientX/innerWidth*2-1;IN.my=e.clientY/innerHeight*2-1;
    if(!introG.visible||st.g>.02){if(IN.hover>=0){IN.hover=-1;cur.classList.remove('on')}return}
    ndc.set(IN.mx,-IN.my);ray.setFromCamera(ndc,camera);const h_=ray.intersectObject(introG,true)[0];let hv=-1;
    if(h_){let o=h_.object;while(o.parent&&o.parent!==introG)o=o.parent;hv=IN.B.findIndex(b=>b.g===o)}
    if(hv!==IN.hover){IN.hover=hv;if(hv>=0){cur.classList.add('on');cur.querySelector('.ring').textContent=Math.abs(offs(hv))<.5?opts.copy.curOpen:opts.copy.curView}else cur.classList.remove('on')}});
  on(window,'click',e=>{if(IN.hover<0||st.g>.02||e.target.closest('a,button'))return;const d=offs(IN.hover);
    if(Math.abs(d)<.5)goProduct(IN.hover);else goIntro(Math.round(IN.c+d))});
  $('#inRing').innerHTML=`<svg viewBox="0 0 1000 1000"><defs><path id="rp" d="M500,500 m-440,0 a440,440 0 1,1 880,0 a440,440 0 1,1 -880,0"/></defs><text><textPath href="#rp" textLength="2760">${esc(opts.copy.ring).repeat(2)}</textPath></text></svg>`;
  tickAdd(introFrame);
}
function fitName(w){
  const W=innerWidth,H=innerHeight,max=MOB?H*.068:Math.min(H*.11,128),mw=W*(MOB?.88:.8);
  w.classList.remove('two');w.style.fontSize='100px';let fs=Math.min(max,100*mw/w.scrollWidth),lines=1;
  if(MOB&&fs<44&&w.querySelectorAll('.wd').length>1){w.classList.add('two');fs=Math.min(max,100*mw/w.scrollWidth);lines=2}
  w.style.fontSize=fs+'px';return fs*lines*1.02;
}
function setName(a){
  IN.lastA=a;const p=P[a],box=$('#inName'),old=box.querySelector('.w.cur');
  const w=document.createElement('div');w.className='w';
  let ws=p.n.split(' ');if(MOB&&ws.length>2){const h_=Math.ceil(ws.length/2);ws=[ws.slice(0,h_).join(' '),ws.slice(h_).join(' ')]}
  w.innerHTML=ws.map(wd=>`<b class="wd">${[...wd].map(ch=>`<span><i>${ch===' '?'&nbsp;':ch}</i></span>`).join('')}</b>`).join('<b class="sp"> </b>');
  box.appendChild(w);box.style.height=fitName(w)+'px';w.classList.add('cur');
  if(old){old.classList.remove('cur');gsap.to(old.querySelectorAll('i'),{yPercent:-112,duration:.5,stagger:.016,ease:'power3.in',onComplete:()=>old.remove()})}
  gsap.fromTo(w.querySelectorAll('i'),{yPercent:112},{yPercent:0,duration:.85,stagger:.024,ease:'power3.out',delay:old?.16:.1});
  gsap.to('#inMeta',{opacity:0,y:8,duration:.25,overwrite:true,onComplete:()=>{
    $('#inIdx').textContent=`${String(a+1).padStart(2,'0')} / ${String(NP).padStart(2,'0')}`;$('#inFam').textContent=p.fam;$('#inTag').textContent=p.tag;
    gsap.to('#inMeta',{opacity:1,y:0,duration:.6,delay:.25})}});
}
const qE=new THREE.Euler(),qA=new THREE.Quaternion(),qB=new THREE.Quaternion();
function introFrame(t){
  const on=st.g<1.02;root.classList.toggle('intro',st.g<.6);introG.visible=on&&IN.B.length>0;$('#intro').style.visibility=on?'':'hidden';$('#inBack').style.visibility=on?'':'hidden';if(!on)return;
  // the scroll sets where the row should be; the row glides there with a soft lag, and its speed drives the tumble
  const dt=Math.min(.05,Math.max(.001,t-(IN.t||t)));IN.t=t;
  // the row has mass: the scroll pulls it, it gathers momentum and comes to rest with a soft settle
  const target=IN.p*NP+IN.cOff;{const w=st.g>.001?9:3.4,z=.86;for(let it=0;it<3;it++){IN.cv=(IN.cv||0)+(w*w*(target-IN.c)-2*z*w*(IN.cv||0))*dt/3;IN.c+=IN.cv*dt/3}}
  IN.v=IN.cv/60;
  const h=IN.h,ex=ss(0,.7,h),k_=IN.in,ar=innerWidth/innerHeight,vw=VH*ar;
  const S=MOB?vw*.8:Math.min(vw*.34,VH*.56),BS=VH*(MOB?.36:.44),cy=MOB?VH*.1:VH*.1;
  IN.B.forEach((b,i)=>{
    const d=offs(i),ad=Math.abs(d),wc=Math.max(0,1-ad);
    IN.lift[i]+=((IN.hover===i?1:0)-IN.lift[i])*.1;const L_=IN.lift[i];
    // flight path: a shallow S-curve through space, deeper and higher on the way in, lower on the way out
    // gravity path: each bottle is lowered in from above right and sinks away to the left, like something heavy being set down and lifted off
    let x=d*S,y=cy+Math.sin(d*.85)*VH*.07-ad*ad*VH*.012+Math.sin(t*.55+i*1.9)*VH*.003+L_*VH*.012,z=-ad*1.25-ad*ad*.25+L_*.3;
    // pose: the classic hero tilt at the centre, rolling through as it flies, tumbling harder the faster you scroll
    // inertia: the bottle swings against the row's acceleration on a heavy pendulum and settles
    const ph=b.ph||(b.ph={lz:0,vz:0,pv:0});const acc=(IN.cv-ph.pv)/dt;ph.pv=IN.cv;
    const lzT=Math.max(-.28,Math.min(.28,acc*.02+IN.cv*.05));for(let it=0;it<3;it++){ph.vz+=(28*(lzT-ph.lz)-2*.36*5.3*ph.vz)*dt/3;ph.lz+=ph.vz*dt/3}
    let rz=-.3+Math.max(-1,Math.min(1,d*.38))+ph.lz,ry=-.4+Math.max(-1.1,Math.min(1.1,d*.6))+Math.sin(t*.3+i*1.3)*.06+(MOB?0:IN.mx*.22),rx=.07*d+(MOB?0:IN.my*.08);
    let sc=BS*(1+L_*.04);
    // hand-off: the front bottle flies into its own chapter, the others drift away
    if(ex>0&&wc>.5){x+=(heroX()-x)*ex;y+=(heroY()-y)*ex;z*=1-ex;sc+=(HERO()-sc)*ex;
      qE.set(rx,ry,rz);qA.setFromEuler(qE);qE.set(0,-.55+Math.sin(t*.38)*.1,0);qB.setFromEuler(qE);qA.slerp(qB,ex);b.g.quaternion.copy(qA)}
    else{b.g.rotation.set(rx,ry,rz);x+=Math.sign(d)*ex*vw*.4}
    b.g.position.set(x,y-(1-k_)*VH*.9*(1+ad*.2),z);b.g.scale.setScalar(sc);
    const op=(1-ss(2.15,2.75,ad))*(wc>.5?1:1-ss(0,.35,h))*ss(0,1,k_*1.4-ad*.15);
    b.mats.forEach(m=>{m.opacity=op;m.depthWrite=op>.98});b.g.visible=op>.01;
  });
  // the backdrop turns with the scroll: a giant capsule and a ring of words, like a label unrolling
  const back=1-ss(0,.5,h);
  $('#inRing').style.transform=`translate(-50%,-50%) rotate(${-IN.c*42+t*2.5}deg)`;$('#inRing').style.opacity=back*k_;
  $('#inCap').style.transform=`translate(-50%,-50%) rotate(${-24+IN.c*9+IN.v*60}deg)`;$('#inCap').style.opacity=back*k_;
  const top=1-ss(.02,.3,h);gsap.set('#inBot',{opacity:top*k_,y:-ss(0,.4,h)*60});gsap.set('#inTop',{opacity:top*k_});
  const a=md(Math.round(IN.c),NP);if(a!==IN.lastA&&IN.in>.05){setName(a);scene.environment=studioEnv(a)}
  if(st.g<1){const f=Math.floor(IN.c);paintMix(md(f,NP),md(f+1,NP),IN.c-f);paintF=-1}
  bokeh.uniforms.aperture.value=(MOB?.003:.0045)*(1-ex);bokeh.uniforms.focus.value=camera.position.z;
}
let capB=-2,capN=-2;
function showB(i){if(i===capB)return;capB=i;$('#cB').classList.toggle('on',i>=0);gsap.killTweensOf('#cB');gsap.to('#cB',{opacity:0,y:12,duration:.3,ease:'power2.in',onComplete:()=>{if(i<0)return;const p=P[i];
  $('#bIdx').textContent=`${String(i+1).padStart(2,'0')} / ${String(NP).padStart(2,'0')}`;
  $('#bName').innerHTML=`<span class="l1">${splitTxt(p.l1)}</span><span class="l2">${splitTxt(p.l2)}</span>`;$('#bTag').textContent=p.tag;$('#bStory').textContent=p.st;
  $('#bMeta').innerHTML=[p.fam,opts.copy.edp,opts.copy.ml].map(m=>`<span>${esc(m)}</span>`).join('');$('#bGo').href=p.href;$('#bGo').setAttribute('aria-label',p.shopLabel);
  gsap.set('#cB',{opacity:1,y:0});gsap.fromTo('#bName .ch',{yPercent:115},{yPercent:0,stagger:.022,duration:1,ease:'power4.out'});
  gsap.fromTo(['#cB .top','#bTag','#bStory','#bMeta','#cB .ct'],{opacity:0,y:16},{opacity:1,y:0,stagger:.07,duration:.8,ease:'power3.out',delay:.12})}})}
function showN(key){if(key===capN)return;capN=key;gsap.killTweensOf('#cNt');gsap.to('#cNt',{opacity:0,y:12,duration:.3,ease:'power2.in',onComplete:()=>{if(key<0)return;const i=key>>2,t=key&3,p=P[i],nt=p.N[t];
  $('#nTier').textContent=opts.copy.tierLine(p.n,t);$('#nName').innerHTML=splitTxt(nt[0]);$('#nDesc').textContent=nt[1];
  $('#nAll').innerHTML=`<b>${TIERS[t]}</b>${[p.T,p.H,p.B][t]}`;
  gsap.set('#cNt',{opacity:1,y:0});gsap.fromTo('#nName .ch',{yPercent:115},{yPercent:0,stagger:.022,duration:1,ease:'power4.out'});
  gsap.fromTo(['#nTier','#nDesc','#nAll','#cNt .src'],{opacity:0,y:16},{opacity:1,y:0,stagger:.08,duration:.8,ease:'power3.out',delay:.15})}})}

function buildRing(){
  const R_=440,ticks=[...Array(120)].map((_,i)=>{const a=i*3*Math.PI/180,l=i%10===0?22:i%5===0?13:7;return `<line x1="${500+Math.sin(a)*R_}" y1="${500-Math.cos(a)*R_}" x2="${500+Math.sin(a)*(R_-l)}" y2="${500-Math.cos(a)*(R_-l)}" class="tk${i%10===0?' mj':''}"/>`}).join('');
  const labs=P[0].F.map((f,i)=>`<g transform="rotate(${i*60} 500 500)"><text class="lab" data-i="${i}" x="500" y="${500-R_+56}" text-anchor="middle">${f[0]}</text></g>`).join('');
  $('#ring').innerHTML=`<svg viewBox="0 0 1000 1000"><circle cx="500" cy="500" r="${R_+30}" fill="none" stroke="rgba(247,243,238,.1)"/><circle cx="500" cy="500" r="${R_-90}" fill="none" stroke="rgba(247,243,238,.08)" stroke-dasharray="2 10"/>
   <g id="rg">${ticks}${labs}<circle cx="500" cy="500" r="${R_}" fill="none" class="rc"/></g>
   <g id="rg2"><circle cx="500" cy="500" r="${R_-150}" fill="none" class="rc2" stroke-dasharray="1 7"/>${[0,90,180,270].map(a=>`<text x="500" y="${500-(R_-170)}" text-anchor="middle" transform="rotate(${a} 500 500)" class="cd">${['N','E','S','W'][a/90]}</text>`).join('')}</g>
   <path d="M500 ${500-R_-46} l-11 -22 h22z" class="pt"/></svg>`;
  $('#cDots').innerHTML=P[0].F.map(()=>'<b></b>').join('');
}
let factK=-1,cmpProd=-1;
function setFact(i,j){const key=i*6+j;if(key===factK)return;factK=key;const p=P[i],f=p.F[j];
  if(cmpProd!==i){cmpProd=i;$('#cLead').innerHTML=p.lead;$$('#ring .lab').forEach((l,n)=>l.textContent=p.F[n][0])}
  $('#cK').textContent=f[0];$('#cI').textContent=`${String(j+1).padStart(2,'0')} / 06`;$('#cV').innerHTML=splitTxt(f[1]);$('#cD').textContent=f[2];
  gsap.fromTo('#cV .ch',{yPercent:115},{yPercent:0,stagger:.03,duration:.9,ease:'power4.out'});gsap.fromTo('#cD',{opacity:0,y:14},{opacity:1,y:0,duration:.7,delay:.15});
  $$('#cDots b').forEach((b,n)=>b.classList.toggle('on',n===j));$$('#ring .lab').forEach(l=>l.classList.toggle('on',+l.dataset.i===j))}
let buyK=-2;
function showBuy(i){if(i===buyK)return;buyK=i;gsap.killTweensOf('#buyB');$('#buyB').classList.toggle('on',i>=0);gsap.to('#buyB',{opacity:0,duration:.3,ease:'power2.in',onComplete:()=>{if(i<0)return;const p=P[i];
  $('#yName').innerHTML=`${splitTxt(p.l1)}<em>${splitTxt(p.l2)}</em>`;$('#yTag').textContent=p.tag;
  $('#yT').textContent=p.T.replace(/ · /g,', ');$('#yH').textContent=p.H.replace(/ · /g,', ');$('#yB').textContent=p.B.replace(/ · /g,', ');$('#yPrice').textContent=p.priceText;$('#yGo').href=p.href;
  gsap.set('#buyB',{opacity:1});gsap.fromTo('#yName .ch',{yPercent:115},{yPercent:0,stagger:.022,duration:1,ease:'power4.out'});
  gsap.fromTo('#buyB .bx > *:not(h2)',{opacity:0,y:30},{opacity:1,y:0,stagger:.07,duration:.85,ease:'power3.out',delay:.1})}})}

/* ---------- cursor ---------- */
const cur=$('#cur'),qx=gsap.quickTo(cur,'x',{duration:.55,ease:'power3'}),qy=gsap.quickTo(cur,'y',{duration:.55,ease:'power3'});
const M={x:innerWidth*.6,y:innerHeight*.4,nx:.2,ny:.2,sx:.2,sy:.2,speed:0};
on(window,'pointermove',e=>{qx(e.clientX);qy(e.clientY);const nx=e.clientX/innerWidth*2-1,ny=-(e.clientY/innerHeight*2-1);M.speed=Math.min(1,M.speed+Math.hypot(nx-M.nx,ny-M.ny)*3);M.nx=nx;M.ny=ny;M.x=e.clientX;M.y=e.clientY});
function bindCursor(el){el.addEventListener('pointerenter',()=>{cur.classList.add('on');cur.querySelector('.ring').textContent=el.dataset.cur||opts.copy.curOpenArrow});el.addEventListener('pointerleave',()=>cur.classList.remove('on'))}
$$('[data-cur]').forEach(bindCursor);

/* ---------- frame ---------- */
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),plane=new THREE.Plane(new THREE.Vector3(0,0,1),0),hit=new THREE.Vector3();
let vel=0,lenis;
function emitTrail(n,src){if(!src)return;const m=tilt.matrixWorld;for(let i=0;i<n;i++){const k=(Math.random()*N)|0,j=tHead;tHead=(tHead+1)%NT;
  tmpV.set(src.P[k*3],src.P[k*3+1],src.P[k*3+2]).applyMatrix4(m);tP[j*3]=tmpV.x;tP[j*3+1]=tmpV.y;tP[j*3+2]=tmpV.z;
  const gl=Math.random()<.3;tC[j*3]=gl?1:src.C[k*3];tC[j*3+1]=gl?.92:src.C[k*3+1];tC[j*3+2]=gl?.8:src.C[k*3+2];
  const sc=-(.25+Math.random()*.45);tV[j*3]=BV.x*sc+(Math.random()-.5)*.016;tV[j*3+1]=BV.y*sc+(Math.random()-.5)*.016+.003;tV[j*3+2]=(Math.random()-.5)*.016;tL[j]=1;tS[j]=.7+Math.random()*1.6}}
function frame(t){
  U.uT.value=t;M.sx+=(M.nx-M.sx)*.07;M.sy+=(M.ny-M.sy)*.07;M.speed*=.94;
  ndc.set(M.nx,M.ny);ray.setFromCamera(ndc,camera);ray.ray.intersectPlane(plane,hit);
  U.uMouse.value.lerp(hit,.25);U.uVel.value+=(vel-U.uVel.value)*.1;
  // physics with mass: the bottle is heavy glass, so it accelerates slowly, carries momentum and settles with one soft overshoot
  const dt=Math.min(.05,Math.max(.001,t-(PH.t||t)));PH.t=t;
  targets();if(bOp<.02){Object.assign(B,BT);for(const k in PV)PV[k]=0;PH.lz=PH.lx=PH.vz=PH.vx=0}
  const n_=4,h_=dt/n_,axPrev=PV.x,ayPrev=PV.y;
  for(let it=0;it<n_;it++)for(const k of ['x','y','s','ry']){const w=k==='ry'?3.1:3.6,z=k==='ry'?.92:.8;PV[k]+=(w*w*(BT[k]-B[k])-2*z*w*PV[k])*h_;B[k]+=PV[k]*h_}
  for(const k in BV)BV[k]=PV[k]/60;
  // inertia: a heavy body on a pivot leans against its acceleration, swings back and settles
  const ax=(PV.x-axPrev)/dt,ay=(PV.y-ayPrev)/dt;
  const lzT=Math.max(-.3,Math.min(.3,-ax*.012-PV.x*.05)),lxT=Math.max(-.16,Math.min(.16,ay*.008));
  for(let it=0;it<n_;it++){PH.vz+=(30*(lzT-PH.lz)-2*.38*5.5*PH.vz)*h_;PH.lz+=PH.vz*h_;PH.vx+=(30*(lxT-PH.lx)-2*.45*5.5*PH.vx)*h_;PH.lx+=PH.vx*h_}
  const lean=PH.lz,pitch=PH.lx;
  bottle.position.set(B.x,B.y,0);bottle.scale.setScalar(B.s);bottle.rotation.set(pitch,B.ry,lean);
  // alive at rest: a slow breathing sway, a gentle roll and float, on top of the mouse tilt
  tilt.rotation.y+=((M.sx*.3+Math.sin(t*.3)*.1)-tilt.rotation.y)*.04;tilt.rotation.x+=((-M.sy*.12)-tilt.rotation.x)*.04;
  tilt.rotation.z=Math.sin(t*.37)*.012;tilt.position.y=Math.sin(t*.55)*.008;
  // the studio lights orbit slowly so highlights glide across the glass like a turntable shot
  key.position.set(-3+Math.sin(t*.27)*2.6,4+Math.cos(t*.21)*.8,5+Math.cos(t*.27)*1.6);rim2.position.set(-5+Math.cos(t*.23)*1.5,1+Math.sin(t*.31)*1.2,-3);
  bottle.updateMatrixWorld(true);U.uBot.value.copy(bottle.position);cursorLight.position.set(hit.x,hit.y,2.6);
  bOp+=(solid-bOp)*.22;setBOp(bOp);
  shadow.position.set(B.x-lean*.25*B.s,B.y-.5*B.s-.035*B.s,-.02);shadow.scale.set(.8*B.s*(1+Math.abs(lean)*.5),.09*B.s,1);shM.uniforms.uO.value=.62*bOp*(1-Math.min(1,Math.abs(BV.y)*25));
  {const sg=seg(curK),nt=curK>0&&sg.t>=1&&sg.t<=3?1:0;PH.nw=(PH.nw||0)+(nt-(PH.nw||0))*.06;}
  rim.intensity=1.1*(1-PH.nw*.75);rim2.intensity=.5*(1-PH.nw*.6);
  glow.position.set(B.x,B.y,-1);glow.scale.set(1.7*B.s,1.8*B.s,1);glowM.uniforms.uO.value=.34*bOp*(1-PH.nw);
  {const sg=seg(curK);U.uMA.value.copy(curA&&curA.bottle?tilt.matrixWorld:ID);U.uMB.value.copy(curB&&curB.bottle?((curK===0||sg.t===6)?anchor.matrixWorld:tilt.matrixWorld):ID)}
  HU.uC.value.copy(bottle.position);HU.uScale.value=.25+B.s*.28;
  if(BC.length){const sp=Math.hypot(BV.x,BV.y)+Math.abs(BV.s)*.5+Math.abs(BV.ry)*.12;
    const n=Math.min(MOB?50:130,Math.floor(sp*(MOB?260:600)*bOp));if(n>0)emitTrail(n,BC[bProd])}
  for(let j=0;j<NT;j++){if(tL[j]<=0)continue;tL[j]-=.0062;
    const px=tP[j*3],py=tP[j*3+1],pz=tP[j*3+2];
    const fx=Math.sin(py*1.7+t*.6)+.5*Math.cos(pz*2.3+t*.4),fy=Math.cos(px*1.5-t*.5)+.5*Math.sin(pz*1.9+t*.7),fz=Math.sin((px+py)*1.2+t*.5);
    const age=1-tL[j];tV[j*3]=tV[j*3]*.962+fx*.0005*age;tV[j*3+1]=tV[j*3+1]*.962+fy*.0005*age+.00026;tV[j*3+2]=tV[j*3+2]*.962+fz*.00032*age;
    tP[j*3]+=tV[j*3];tP[j*3+1]+=tV[j*3+1];tP[j*3+2]+=tV[j*3+2];
    const dx=px-hit.x,dy=py-hit.y,f=Math.exp(-(dx*dx+dy*dy)/.4);tP[j*3]+=-dy*f*.03;tP[j*3+1]+=dx*f*.03;if(tL[j]<0)tL[j]=0}
  ['position','color','aL','aS'].forEach(n=>tg.attributes[n].needsUpdate=true);
  const rip=Math.min(1,M.speed*1.4+.06),[pw,ph]=planeSize();
  photos.forEach(m=>{if(!m.visible)return;const u=m.material.uniforms;u.uRip.value+=(rip-u.uRip.value)*.1;u.uM.value.set(hit.x/pw+.5,hit.y/ph+.5)});
  if(composer&&introG.visible&&st.g<.6)composer.render();else renderer.render(scene,camera);
}

/* ---------- boot ---------- */
const total=NP;/* the loader counts the bottles: the page opens with them */let done=0;const tick=()=>{done++;$('#ln').textContent=Math.round(done/total*100)};
function sizePhotos(){const [w,h]=planeSize();photos.forEach(m=>m.scale.set(w*PO,h*PO,1))}
async function boot(){if(!alive)return;
  try{await document.fonts.load('300 40px Poppins')}catch(e){}
  // Speed: every bottle picture is asked for at once; the page opens when the bottles are in, and the
  // ingredient photos follow in chapter order while the intro plays (a chapter not yet in keeps its bottle).
  P.forEach(p=>{loadImg(`${opts.base}/b-${p.k}.webp`);loadImg(`${opts.base}/w-${p.k}.webp`)});
  const bImgs=[];
  for(const p of P){if(!alive)return;const img=await loadImg(`${opts.base}/b-${p.k}.webp`);tick();bImgs.push(img);bAR.push(img.width/img.height);
    const wimg=await loadImg(`${opts.base}/w-${p.k}.webp`);const t=new THREE.Texture(wimg);t.wrapS=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.needsUpdate=true;btex.push(t);btexB.push(t)}
  // Speed: only the first bottle's particle cloud is made before the page opens (the eight share one capsule
  // shape, so it stands in for the others until theirs are made, one by one, in chapter order).
  BC.push(bottleCloud(bImgs[0],bAR[0]));for(let i=1;i<NP;i++)BC.push(BC[0]);
  setBottle(0);
  const texs=[];
  for(const p of P)for(const tk of TK){
    const t=new THREE.Texture();t.colorSpace=THREE.SRGBColorSpace;texs.push(t);
    const m=new THREE.ShaderMaterial({uniforms:{map:{value:t},uOp:{value:0},uT:U.uT,uRip:{value:0},uM:{value:new THREE.Vector2(.5,.5)},uZoom:{value:1},uBg:{value:new THREE.Color(.02,.01,.01)}},vertexShader:photoVS,fragmentShader:photoFS,transparent:true,depthWrite:false});
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),m);mesh.position.z=-1.2;mesh.visible=false;mesh.renderOrder=1;mesh.userData.ready=false;scene.add(mesh);photos.push(mesh)}
  sizePhotos();
  SH=[scatter()];P.forEach((_,i)=>{SH.push(BC[i],BC[i],BC[i],BC[i],BC[i],BC[i],BC[i])});SH.push(scatter());
  start();
  // Ingredient photos are all asked for now; each chapter's bottle cloud and photos are made in chapter order.
  P.forEach(p=>TK.forEach(tk=>loadImg(ingUrl(p.k,tk)).catch(()=>{})));
  const ingIn=P.map(()=>[false,false,false]);
  const near=at=>{if(curK===at||curK===at-1)curK=-1};
  for(let i=0;i<NP;i++){
    if(i>0){await new Promise(r=>setTimeout(r,0));if(!alive)return;
      BC[i]=bottleCloud(bImgs[i],bAR[i]);const b=1+i*7;
      [0,4,5,6].forEach(k=>{SH[b+k]=BC[i];near(b+k)});
      [1,2,3].forEach(k=>{if(!ingIn[i][k-1]){SH[b+k]=BC[i];near(b+k)}})}
    for(let j=0;j<TK.length;j++){
      let img;try{img=await loadImg(ingUrl(P[i].k,TK[j]))}catch{continue}
      if(!alive)return;
      const at=1+i*7+1+j;SH[at]=ingCloud(img);ingIn[i][j]=true;
      const t=texs[i*3+j];t.image=img;t.needsUpdate=true;photos[i*3+j].userData.ready=true;
      near(at);
      await new Promise(r=>setTimeout(r,0))}}
}
function start(){if(!alive)return;
  setPair(SH[0],SH[1]);curK=-1;buildRing();setFact(0,0);
  lenis=new Lenis({lerp:.09,wheelMultiplier:.75,touchMultiplier:.9,smoothWheel:!RM,syncTouch:false});lenis.stop();
  lenis.on('scroll',e=>{vel=e.velocity||0;ScrollTrigger.update();onStopScroll(e.scroll);$('#toTop').classList.toggle('on',e.scroll>innerHeight*1.2)});
  tickAdd(time=>{lenis.raf(time*1000);frame(time)});gsap.ticker.lagSmoothing(0);
  $('#loader').style.opacity=0;setTimeout(()=>$('#loader').remove(),1100);
  paint(0);setMarq(opts.copy.marquee);stage(0);
  gsap.set(['#hint','header'],{opacity:0});IN.cOff=-2.4;IN.c=-2.4;buildIntro();
  gsap.timeline()
   .to(IN,{in:1,duration:2.4,ease:'power3.out'},.1)
   .to(IN,{cOff:0,duration:2.8,ease:'expo.out'},.1)
   .fromTo('#marq',{opacity:0},{opacity:1,duration:2},.4)
   .to('header',{opacity:1,duration:1.1},.9)
   .to('#hint',{opacity:1,duration:1},1.8)
   .add(()=>{lenis.start();bind()},1.4);
}

/* ---------- chapter stops: every bottle and every note lands and holds ---------- */
let STOPS=[],SOFT=[],GATES=new Set(),nav=false,holding=false,lastY=0,idleT=null,lastWheel=0,restY=0;
// A trackpad keeps sending wheel events after the fingers lift: a stop waits for them to end, so one flick = one stop.
let restAt=0,holdGuard=null,holdWait=null;
function freeHold(){clearTimeout(holdGuard);clearTimeout(holdWait);restAt=0;lenis.start();holding=false;lastY=lenis.scroll;restY=lenis.scroll}
// A fresh scroll (after a quiet gap, so not a trackpad's momentum) during the rest moves on at once (owner 2027-01-02).
on(window,'wheel',e=>{const n=performance.now(),gap=n-lastWheel;lastWheel=n;if(holding&&restAt&&gap>250&&n-restAt>120){freeHold();lenis.scrollTo(lenis.scroll+Math.sign(e.deltaY||1)*40,{duration:.2})}},{passive:true});
function initStops(){
  const top=el=>{let y=0;for(let e=$(el);e;e=e.offsetParent)y+=e.offsetTop;return y},vh=innerHeight;
  const sc=top('#scene'),sr=$('#scene').offsetHeight-vh,S=[0];GATES=new Set();SOFT=[];
  {const it=top('#introScroll'),il=$('#introScroll').offsetHeight;for(let j=1;j<=NP;j++)S.push(Math.round(it+il*j/NP))}
  const at=g=>Math.round(sc+g/(NST-1)*sr);
  for(let k=1;k<NST-1;k++){const {t}=seg(k);
    if(t===4){for(let j=0;j<6;j++)S.push(at(k+(j+.5)/3))}
    else if(t===5)continue;
    else if(t!==6){const y=at(k+restMid(t));S.push(y);if(t===0)GATES.add(y)}else SOFT.push(at(k+restMid(6)))}
  const fs=window.__famST;if(fs)P.forEach((_,i)=>S.push(fs.start+(fs.end-fs.start)*((i+.5)/NP)));
  STOPS=[...new Set(S.map(Math.round))].sort((a,b)=>a-b);lastY=lenis.scroll;restY=lenis.scroll;window.__stops={STOPS,lenis};
}
const easeStop=t=>1-Math.pow(1-t,4);
function goTo(y,dur){nav=true;clearTimeout(idleT);lenis.scrollTo(y,{duration:dur||Math.min(3.4,1+Math.abs(lenis.scroll-y)/innerHeight*.08),easing:t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,force:true,onComplete:()=>{nav=false;lastY=lenis.scroll;restY=lenis.scroll}})}
window.goTop=()=>goTo(0);disposers.push(()=>{delete window.goTop});
function holdAt(y,dur,pause,quiet){holding=true;clearTimeout(idleT);clearTimeout(holdGuard);holdGuard=setTimeout(freeHold,2500);
  lenis.scrollTo(y,{duration:dur,easing:easeStop,lock:true,force:true,onComplete:()=>{lenis.stop();const t0=performance.now();restAt=t0;
    const go=()=>{const n=performance.now();if(quiet&&n-t0<1800&&n-lastWheel<180){holdWait=setTimeout(go,60);return}freeHold()};
    holdWait=setTimeout(go,pause)}})}
function onStopScroll(y){
  if(holding||nav||!STOPS.length){lastY=y;return}
  const dir=Math.sign(y-lastY);if(Math.abs(y-lastY)>innerHeight*1.5){lastY=y;return}
  for(const g of STOPS){if(g===0)continue;if((dir>0&&lastY<g-3&&y>=g-3)||(dir<0&&lastY>g+3&&y<=g+3)){holdAt(g,.95,500,true);lastY=y;return}}
  lastY=y;clearTimeout(idleT);
  idleT=setTimeout(()=>{if(holding)return;const cy=lenis.scroll;
    // A scroll that ends between two stops goes on in its own direction (owner 2027-01-02: "three scrolls for the product
    // to change"); a nudge under 24px settles back on the nearer stop.
    {const mv=cy-restY;if(Math.abs(mv)>24&&Math.abs(mv)<innerHeight*1.5){const all=STOPS.concat(SOFT).sort((a,c)=>a-c);const nx=mv>0?all.find(s_=>s_>restY+3):[...all].reverse().find(s_=>s_<restY-3);if(nx!==undefined&&Math.abs(nx-cy)>3&&Math.abs(nx-cy)<innerHeight*2.5){holdAt(nx,.9,500,true);return}restY=cy;return}}
    let b=null,d=1e9;for(const s_ of STOPS.concat(SOFT)){const dd=Math.abs(s_-cy);if(dd<d){d=dd;b=s_}}
    if(b!==null&&d>3&&d<innerHeight*.6)holdAt(b,Math.min(.9,.35+d/innerHeight),120)},MOB?220:170);
}

/* ---------- scroll bindings ---------- */
function bind(){
  gsap.to('#prog',{scaleX:1,ease:'none',scrollTrigger:{start:0,end:'max',scrub:true}});
  $('#rail').innerHTML=P.map((p,i)=>`<a href="#" data-i="${i}" data-cur="${esc(opts.copy.curGo)}"><em>${esc(p.n)}</em><span>${String(i+1).padStart(2,'0')}</span><b></b></a>`).join('');
  const sceneST=ScrollTrigger.create({trigger:'#scene',start:'top top',end:'bottom bottom',onUpdate:s=>{
    const gr=s.progress*(NST-1),kr=Math.min(NST-1,Math.floor(gr)),g=st.g=kr+rest(seg(kr).t,gr-kr);stage(g);
    const k=Math.min(NST-1,Math.floor(g)),u=g-k,{i,t}=seg(k);
    if(k>0)paint(k===NST-1?NP-1:i+(t===6?ss(.45,1,u):0));
    showB(t===0&&u>.03&&u<.42?i:-1);
    showN(t>=1&&t<=3&&u>.06&&u<.47?(i<<2)|(t-1):-1);
    showBuy(t===6&&u>.08&&u<.46?i:-1);
    {const on=t===4||t===5,p=on?(t-4+u)/2:t===3?0:1,inA=t===4?ss(0,.2,u):t===5?1:t===3?ss(.75,1,u)*0:0,outA=t===5?ss(.68,.86,u):0,o=(t===4||t===5)?inA*(1-outA):0;
     const ring=$('#ring');ring.style.opacity=o;ring.style.transform=`translate(-50%,-50%) scale(${.82+.18*inA})`;$('#cmpL').style.opacity=o;$('#cmpL').style.transform=`translateY(calc(-50% + ${(1-inA)*40}px))`;
     if(on){$('#rg').style.transform=`rotate(${-p*300}deg)`;$('#rg2').style.transform=`rotate(${p*150}deg)`;setFact(i,Math.min(5,Math.floor(p*6*.999)))}
     SU.uO.value=o;}
    const mk=k===0||k===NST-1?-1:i;
    if(mk!==marqK){marqK=mk;gsap.to(marq,{opacity:0,duration:.35,onComplete:()=>{setMarq(mk<0?opts.copy.marquee:P[mk].n);gsap.to(marq,{opacity:1,duration:.9})}})}
    IN.h=k===0?u:1;
    gsap.set('#hint',{opacity:Math.max(0,1-IN.p*8-g*6)});
    gsap.set('#rail',{opacity:ss(.6,1,g)*(1-ss(NST-1.5,NST-1.1,g))});$$('#rail a').forEach((a,j)=>a.classList.toggle('on',j===i&&k>0&&k<NST-1));
    cur.classList.toggle('hint',t>=1&&t<=3);
  }});
  goProduct=i=>goTo(sceneST.start+(sceneST.end-sceneST.start)*((1+PS*i+restMid(0))/(NST-1)));
  const introST=ScrollTrigger.create({trigger:'#introScroll',start:'top top',end:'bottom top',onUpdate:s_=>{IN.p=s_.progress}});
  goIntro=c=>{c=Math.max(0,Math.min(NP,c));goTo(introST.start+(introST.end-introST.start)*c/NP,1.4)};
  $$('#rail a').forEach(a=>{bindCursor(a);a.addEventListener('click',e=>{e.preventDefault();const k=1+PS*(+a.dataset.i);goTo(sceneST.start+(sceneST.end-sceneST.start)*((k+.24)/(NST-1)))})});
  tickAdd(t=>{marq.style.transform=`translate(${-((st.g*3+t*.7)%32)}vw,-52%)`});

  gsap.from('#join > *:not(.eight)',{y:50,opacity:0,stagger:.08,ease:'power3.out',scrollTrigger:{trigger:'#join',start:'top 70%',end:'top 15%',scrub:1}});
  ScrollTrigger.create({trigger:'#join',start:'top 60%',onEnter:()=>gsap.fromTo('#eight img',{y:-200,opacity:0},{y:0,opacity:1,duration:1.3,ease:'bounce.out',stagger:.08,overwrite:true}),onLeaveBack:()=>gsap.set('#eight img',{opacity:0})});gsap.set('#eight img',{opacity:0});
  initStops();ScrollTrigger.refresh();
}


{const onRefresh=()=>{if(lenis&&STOPS.length)initStops()};ScrollTrigger.addEventListener('refresh',onRefresh);disposers.push(()=>ScrollTrigger.removeEventListener('refresh',onRefresh))}
on(window,'resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);if(composer)composer.setSize(innerWidth,innerHeight);sizePhotos();curK=-1;ScrollTrigger.refresh()});
boot().catch(e=>{if(alive){console.error(e);const l=$('#ln');if(l)l.textContent='ERR'}});

return () => {
  alive = false;
  disposers.forEach((f) => f());
  ScrollTrigger.getAll().filter((t) => !triggersBefore.has(t)).forEach((t) => t.kill());
  try { lenis && lenis.destroy(); } catch {}
  try { composer && composer.dispose && composer.dispose(); } catch {}
  try { renderer.dispose(); renderer.forceContextLoss(); } catch {}
};
}

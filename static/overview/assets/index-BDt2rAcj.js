const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./CapabilitiesSection-CKqtS3ek.js","./vendor-react-Ds7D3P6J.js","./vendor-ui-D7oOKhvR.js","./vendor-gsap-Cv7Rbbxj.js","./vendor-three-Br-36g1P.js"])))=>i.map(i=>d[i]);
import{r as p,j as e,R as fe,c as ge}from"./vendor-react-Ds7D3P6J.js";import{g as pe}from"./vendor-gsap-Cv7Rbbxj.js";import{u as ye,m as I,S as be,A as le,L as Re,P as je,R as Te,a as Ce,b as ke,M as Me}from"./vendor-ui-D7oOKhvR.js";import{W as Ee,C as H,S as ce,P as Ne,O as Ae,V as D,a as Pe,b as Se,A as Ie,c as W,M as de,B as Le,d as ze,e as Fe,f as Ge,G as Oe,T as He,g as We,E as _e,R as ue,U as qe}from"./vendor-three-Br-36g1P.js";(function(){const r=document.createElement("link").relList;if(r&&r.supports&&r.supports("modulepreload"))return;for(const t of document.querySelectorAll('link[rel="modulepreload"]'))a(t);new MutationObserver(t=>{for(const c of t)if(c.type==="childList")for(const i of c.addedNodes)i.tagName==="LINK"&&i.rel==="modulepreload"&&a(i)}).observe(document,{childList:!0,subtree:!0});function f(t){const c={};return t.integrity&&(c.integrity=t.integrity),t.referrerPolicy&&(c.referrerPolicy=t.referrerPolicy),t.crossOrigin==="use-credentials"?c.credentials="include":t.crossOrigin==="anonymous"?c.credentials="omit":c.credentials="same-origin",c}function a(t){if(t.ep)return;t.ep=!0;const c=f(t);fetch(t.href,c)}})();const Be="modulepreload",De=function(n,r){return new URL(n,r).href},me={},Ue=function(r,f,a){let t=Promise.resolve();if(f&&f.length>0){const i=document.getElementsByTagName("link"),s=document.querySelector("meta[property=csp-nonce]"),l=(s==null?void 0:s.nonce)||(s==null?void 0:s.getAttribute("nonce"));t=Promise.allSettled(f.map(u=>{if(u=De(u,a),u in me)return;me[u]=!0;const w=u.endsWith(".css"),y=w?'[rel="stylesheet"]':"";if(!!a)for(let g=i.length-1;g>=0;g--){const m=i[g];if(m.href===u&&(!w||m.rel==="stylesheet"))return}else if(document.querySelector(`link[href="${u}"]${y}`))return;const v=document.createElement("link");if(v.rel=w?"stylesheet":Be,w||(v.as="script"),v.crossOrigin="",v.href=u,l&&v.setAttribute("nonce",l),document.head.appendChild(v),w)return new Promise((g,m)=>{v.addEventListener("load",g),v.addEventListener("error",()=>m(new Error(`Unable to preload CSS for ${u}`)))})}))}function c(i){const s=new Event("vite:preloadError",{cancelable:!0});if(s.payload=i,window.dispatchEvent(s),!s.defaultPrevented)throw i}return t.then(i=>{for(const s of i||[])s.status==="rejected"&&c(s.reason);return r().catch(c)})},Ve=({src:n,className:r="",style:f})=>{const a=p.useRef(null),[t,c]=p.useState(0),i=Array.isArray(n)?n:[n],s=i[t%i.length],l=p.useRef(null),u=p.useRef(!1),w=h=>{a.current&&(a.current.style.opacity=String(Math.max(0,Math.min(1,h))))},y=(h=500)=>{l.current&&cancelAnimationFrame(l.current);const j=performance.now(),k=a.current?parseFloat(a.current.style.opacity||"0"):0,M=E=>{const N=E-j,A=Math.min(1,N/h),R=k+(1-k)*A;w(R),A<1&&(l.current=requestAnimationFrame(M))};l.current=requestAnimationFrame(M)},b=(h=550)=>{l.current&&cancelAnimationFrame(l.current);const j=performance.now(),k=a.current?parseFloat(a.current.style.opacity||"1"):1,M=E=>{const N=E-j,A=Math.min(1,N/h),R=k*(1-A);w(R),A<1&&(l.current=requestAnimationFrame(M))};l.current=requestAnimationFrame(M)},v=()=>{u.current=!1,y(500),a.current&&a.current.play().catch(()=>{})},g=()=>{const h=a.current;if(!h||!h.duration)return;h.duration-h.currentTime<=.55&&!u.current&&(u.current=!0,b(550))},m=()=>{u.current=!1,i.length>1?c(h=>(h+1)%i.length):a.current&&(a.current.currentTime=0,a.current.play().then(()=>y(500)).catch(()=>{}))};return p.useEffect(()=>{w(0),u.current=!1},[s]),e.jsx("div",{className:"absolute inset-0 overflow-hidden pointer-events-none",style:{background:"radial-gradient(ellipse at top, #0f1a0a 0%, #000 70%)"},children:e.jsx("video",{ref:a,src:s,className:r,style:{...f,opacity:0},autoPlay:!0,muted:!0,playsInline:!0,preload:"auto",onLoadedData:v,onTimeUpdate:g,onEnded:m})})},Ye=({text:n,highlight:r=[],className:f="",delayOffset:a=0})=>{const t=p.useRef(null),c=ye(t,{once:!0,amount:.1}),i=n.split(" ");return e.jsx("h1",{ref:t,className:f,style:{display:"flex",flexWrap:"wrap",justifyContent:"center",rowGap:"0.1em"},children:i.map((s,l)=>{const u=s.replace(/[^a-zA-Z0-9]/g,""),w=r.some(y=>y.toLowerCase()===u.toLowerCase());return e.jsx(I.span,{className:`inline-block ${w?"text-leaf":"text-white"}`,style:{display:"inline-block",marginRight:"0.28em"},initial:{filter:"blur(10px)",opacity:0,y:50},animate:c?{filter:"blur(0px)",opacity:1,y:0}:{filter:"blur(10px)",opacity:0,y:50},transition:{duration:.7,delay:a+l*.1,ease:[.25,.1,.25,1]},children:s},l)})})},x={shape:"disc",durationScale:1,bgHex:"#05090A",coreColor:"#ffffff",glowColor:"#A3E635",silverTint:[.78,.98,.42],ringCount:7,armCountDesktop:8,armCountMobile:5,maxDpr:2,sessionKey:"agroprofit_intro_light_seen_v1"},Ke=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`,Xe=`
  precision highp float;

  varying vec2 vUv;

  uniform vec2 uResolution;
  uniform vec2 uCenterPx;
  uniform float uTimelineTime;   // 0.0 -> 6.0s during intro, 6.0+ afterwards
  uniform float uClockTime;      // Continuous time for shimmer/orbit/reflection
  uniform float uArmCount;       // 8 desktop, 5 mobile
  uniform int uShapeType;        // 0 = disc, 1 = sphere, 2 = ring
  uniform vec2 uMouseOffsetPx;   // +/- 10px parallax
  uniform vec3 uCoreColor;
  uniform vec3 uGlowColor;
  uniform vec3 uSilverTint;

  #define PI 3.14159265359
  #define TAU 6.28318530718

  float shortestAngleDiff(float a, float b) {
    float d = mod(a - b + PI, TAU) - PI;
    return abs(d);
  }

  void main() {
    vec2 fragPx = vUv * uResolution;
    float floatY = (uTimelineTime >= 4.8)
      ? sin(uClockTime * 1.45) * 6.0 * smoothstep(4.8, 6.0, uTimelineTime)
      : 0.0;

    vec2 center = uCenterPx + uMouseOffsetPx + vec2(0.0, floatY);
    vec2 delta = fragPx - center;
    float d = length(delta);
    float theta = atan(delta.y, delta.x);
    float maxRadius = length(uResolution) * 0.72;

    vec3 col = vec3(0.0);

    // ------------------------------------------------------------------------
    // PHASE 1 (0.0 - 2.2s): Circular Light Rings @ 300 px/s every 0.3s
    // ------------------------------------------------------------------------
    if (uTimelineTime < 3.6) {
      float phaseFade = 1.0 - smoothstep(2.05, 3.25, uTimelineTime);
      for (int k = 0; k < 8; k++) {
        float emitTime = float(k) * 0.3;
        float age = uTimelineTime - emitTime;
        if (age > 0.0 && age < 2.2) {
          float r_k = age * 300.0;
          float width = mix(4.5, 11.0, clamp(age / 2.2, 0.0, 1.0));
          float ringCore = exp(-pow((d - r_k) / width, 2.0));
          float ringBloom = exp(-pow((d - r_k) / (width * 3.4), 2.0)) * 0.55;
          float fadeOut = (1.0 - smoothstep(0.35, 2.2, age));
          col += (uCoreColor * ringCore * 1.2 + uGlowColor * ringBloom * 1.15) * fadeOut * phaseFade;
        }
      }
    }

    // ------------------------------------------------------------------------
    // PHASE 2 (1.2 - 3.4s): Swirling Light Arms, then contract back & brighten
    // ------------------------------------------------------------------------
    if (uTimelineTime >= 1.1 && uTimelineTime <= 3.7) {
      float appear = smoothstep(1.2, 1.75, uTimelineTime);
      float contract = smoothstep(2.45, 3.4, uTimelineTime);
      float armFade = 1.0 - smoothstep(3.32, 3.65, uTimelineTime);
      float reach = mix(maxRadius * 0.78, 12.0, contract) * appear;
      float width = 5.0 + 0.025 * d;
      float count = max(1.0, uArmCount);

      for (int i = 0; i < 8; i++) {
        if (float(i) < count) {
          float a_i = (float(i) / count) * TAU;
          float targetAngle = a_i + 2.4 * log(1.0 + d / 70.0) + 1.8 * uTimelineTime;
          float angDiff = shortestAngleDiff(theta, targetAngle);
          float armIntensity = exp(-pow((angDiff * d) / width, 2.0));
          float shimmer = 0.7 + 0.3 * sin(d * 0.045 - uClockTime * 9.0 + float(i));
          float radialMask = (1.0 - smoothstep(reach * 0.65, max(16.0, reach), d)) * smoothstep(2.0, 14.0, d);
          float brighten = mix(1.0, 1.95, contract);
          vec3 armCol = mix(uGlowColor, uCoreColor, smoothstep(0.35, 0.95, armIntensity));
          col += armCol * armIntensity * radialMask * shimmer * brighten * appear * armFade * 1.15;
        }
      }

      // Bright condensing core pinch at end of swirl
      float pinch = exp(-pow(d / mix(36.0, 14.0, contract), 2.0)) * contract * armFade * 1.45;
      col += mix(uGlowColor, uCoreColor, 0.75) * pinch;
    }

    // Ensure ZERO cyan remains cleanly once silver dominates (t >= 3.4s)
    float cyanSuppress = 1.0 - smoothstep(3.15, 3.65, uTimelineTime);
    col *= cyanSuppress;

    // ------------------------------------------------------------------------
    // PHASE 3, 4 & IDLE (3.0s+): Polished Brushed Conic Metallic Silver Shape
    // ------------------------------------------------------------------------
    if (uTimelineTime >= 2.95) {
      float growP = smoothstep(3.0, 4.55, uTimelineTime);
      float settleP = smoothstep(4.8, 6.0, uTimelineTime);

      float fullGrowRadius = min(uResolution.x, uResolution.y) * 0.36;
      float settledRadius = uResolution.y * 0.20; // Diameter ~40% viewport height
      float radius = mix(10.0, fullGrowRadius, growP);
      radius = mix(radius, settledRadius, settleP);

      // Slow idle rotation (~20s per turn = TAU / 20 rad/s)
      float rotTheta = theta + (uClockTime * (TAU / 20.0));

      // Exact brushed conic-gradient silver equation
      float v = 0.70 + 0.22 * sin(2.0 * rotTheta + 0.9) + 0.08 * sin(7.0 * rotTheta - 0.8 * uClockTime);
      // Subtle slow moving sheen highlight
      float sweepWave = 0.14 * exp(-pow(sin(rotTheta - uClockTime * 0.55), 2.0) / 0.18);
      vec3 silverCol = (v + sweepWave) * uSilverTint;

      float shapeMask = 0.0;
      float rimGlow = 0.0;

      if (uShapeType == 1) {
        // Sphere shading (radial spherical normal + brushed specular highlights)
        float normR = clamp(d / max(1.0, radius), 0.0, 1.0);
        float zN = sqrt(max(0.0, 1.0 - normR * normR));
        float keyLight = clamp(dot(normalize(vec3(delta / max(1.0, radius), zN)), normalize(vec3(-0.35, 0.45, 0.82))), 0.0, 1.0);
        silverCol *= (0.48 + 0.65 * keyLight);
        shapeMask = 1.0 - smoothstep(radius - 1.5, radius + 1.5, d);
        rimGlow = exp(-pow((d - radius) / 5.0, 2.0)) * (1.2 - 0.65 * settleP);
      } else if (uShapeType == 2) {
        // Brushed Metallic Ring
        float innerR = radius * 0.62;
        shapeMask = (1.0 - smoothstep(radius - 1.5, radius + 1.5, d)) * smoothstep(innerR - 1.5, innerR + 1.5, d);
        rimGlow = (exp(-pow((d - radius) / 4.5, 2.0)) + exp(-pow((d - innerR) / 4.0, 2.0))) * 0.9;
      } else {
        // Default: Brushed Conic Metallic Silver Disc
        shapeMask = 1.0 - smoothstep(radius - 1.5, radius + 1.5, d);
        float edgeBand = exp(-pow((d - radius) / 5.5, 2.0));
        float innerBevel = 0.86 + 0.14 * smoothstep(radius * 0.82, radius, d);
        silverCol *= innerBevel;
        rimGlow = edgeBand * mix(1.45, 0.52, settleP);
      }

      float appearAlpha = smoothstep(2.98, 3.25, uTimelineTime);
      col = mix(col, silverCol * appearAlpha, shapeMask * appearAlpha);
      col += vec3(0.95, 0.97, 1.0) * rimGlow * appearAlpha;

      // Soft cool-white flash at completion of silver expansion (~4.55 - 4.85s)
      float flashWindow = exp(-pow((uTimelineTime - 4.66) / 0.12, 2.0)) * 0.72;
      col += vec3(0.95, 0.97, 1.0) * flashWindow;
    }

    // Output opaque over #030a14 navy backdrop in canvas buffer so alpha compositing stays clean
    vec3 finalRgb = clamp(col, 0.0, 1.5);
    float luminance = max(finalRgb.r, max(finalRgb.g, finalRgb.b));
    gl_FragColor = vec4(finalRgb, clamp(luminance * 1.15, 0.0, 1.0));
  }
`,$e=fe.forwardRef(({onPhaseChange:n,onSettledStaggerTrigger:r},f)=>{const a=p.useRef(null),t=p.useRef(null),c=p.useRef({timelineTime:0}),i=p.useRef(!1),s=p.useRef(!1);return p.useImperativeHandle(f,()=>({skipToIdle:()=>{t.current&&!i.current&&(i.current=!0,t.current.progress(1),s.current||(s.current=!0,r==null||r()),n==null||n(!0))},replay:()=>{try{sessionStorage.removeItem(x.sessionKey)}catch{}i.current=!1,s.current=!1,n==null||n(!1),t.current&&t.current.restart(!0)}})),p.useEffect(()=>{const l=a.current;if(!l)return;const u=typeof window<"u"&&window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;let w=!1;try{w=sessionStorage.getItem(x.sessionKey)==="1"}catch{w=!1}const y=typeof window<"u"?window.innerWidth<768:!1,b=Math.min(window.devicePixelRatio||1,x.maxDpr),v=l.clientWidth||window.innerWidth,g=l.clientHeight||window.innerHeight,m=new Ee({antialias:!0,alpha:!0,powerPreference:"high-performance"});m.setPixelRatio(b),m.setSize(v,g),m.setClearColor(new H(x.bgHex),1),m.domElement.style.pointerEvents="none",m.domElement.style.display="block",m.domElement.style.width="100%",m.domElement.style.height="100%",l.appendChild(m.domElement);const h=new ce;h.background=new H(x.bgHex);const j=new Ne(45,v/g,.1,100);j.position.z=5;const k=new ce,M=new Ae(-1,1,1,-1,0,1),E=new H(x.coreColor),N=new H(x.glowColor),A={disc:0,sphere:1,ring:2},R={uResolution:{value:new W(v*b,g*b)},uCenterPx:{value:new W(v*b*.5,g*b*.54)},uTimelineTime:{value:0},uClockTime:{value:0},uArmCount:{value:y?x.armCountMobile:x.armCountDesktop},uShapeType:{value:A[x.shape]},uMouseOffsetPx:{value:new W(0,0)},uCoreColor:{value:new D(E.r,E.g,E.b)},uGlowColor:{value:new D(N.r,N.g,N.b)},uSilverTint:{value:new D(...x.silverTint)}},U=new Pe(2,2),V=new Se({uniforms:R,vertexShader:Ke,fragmentShader:Xe,transparent:!0,blending:Ie,depthWrite:!1}),he=new de(U,V);k.add(he);const Y=y?75:140,F=new Float32Array(Y*3);for(let o=0;o<Y;o++)F[o*3]=(Math.random()-.5)*14,F[o*3+1]=(Math.random()-.5)*8,F[o*3+2]=(Math.random()-.5)*4;const _=new Le;_.setAttribute("position",new ze(F,3));const K=new Fe({color:"#dbeafe",size:.032,transparent:!0,opacity:.36}),X=new Ge(_,K);h.add(X);const P=new Oe;P.visible=!1;const q=[];if(!y){const o=[{r:1.48,tube:.008,tiltX:1.15,tiltY:.35,speed:.34},{r:1.72,tube:.006,tiltX:-.95,tiltY:.65,speed:-.24},{r:1.96,tube:.005,tiltX:.68,tiltY:-.82,speed:.18}];for(const d of o){const T=new He(d.r,d.tube,8,96),ve=new We({color:"#e2e8f0",transparent:!0,opacity:.38}),B=new de(T,ve);B.rotation.set(d.tiltX,d.tiltY,0),P.add(B),q.push({mesh:B,rx:d.speed*.25,ry:d.speed,rz:d.speed*.4})}}h.add(P);const S=new _e(m),xe=new ue(h,j),$=new ue(k,M);$.clear=!1;const Z=new qe(new W(Math.max(1,Math.floor(v/2)),Math.max(1,Math.floor(g/2))),.58,.52,.72);S.addPass(xe),S.addPass($),S.addPass(Z);const J=()=>{try{sessionStorage.setItem(x.sessionKey,"1")}catch{}P.visible=!y,s.current||(s.current=!0,r==null||r()),n==null||n(!0)},G=pe.timeline({paused:u||w,onUpdate:()=>{const o=c.current.timelineTime;R.uTimelineTime.value=o,o>=4.8&&!s.current&&(s.current=!0,r==null||r()),o>=5.2&&!y&&(P.visible=!0)},onComplete:J});G.to(c.current,{timelineTime:6,duration:6*x.durationScale,ease:"none"}),t.current=G,u||w?(c.current.timelineTime=6,R.uTimelineTime.value=6,i.current=!0,J()):G.play(0);const L=()=>{!i.current&&t.current&&t.current.progress()<1&&(i.current=!0,t.current.progress(1))},Q=o=>{o.key==="Escape"&&L()};window.addEventListener("click",L,{passive:!0}),window.addEventListener("scroll",L,{passive:!0}),window.addEventListener("keydown",Q);const O={x:0,y:0},C={x:0,y:0},ee=o=>{const d=o.clientX/Math.max(1,window.innerWidth)*2-1,T=o.clientY/Math.max(1,window.innerHeight)*2-1;O.x=Math.max(-10,Math.min(10,d*10))*b,O.y=Math.max(-10,Math.min(10,-T*10))*b};window.addEventListener("mousemove",ee,{passive:!0});let te=document.hidden,ie=!0;const se=()=>{te=document.hidden};document.addEventListener("visibilitychange",se);const oe=new IntersectionObserver(o=>{var d;ie=((d=o[0])==null?void 0:d.isIntersecting)??!0},{threshold:.02});oe.observe(l);const re=()=>{if(!l)return;const o=l.clientWidth||window.innerWidth,d=l.clientHeight||window.innerHeight,T=Math.min(window.devicePixelRatio||1,x.maxDpr);j.aspect=o/d,j.updateProjectionMatrix(),m.setPixelRatio(T),m.setSize(o,d),S.setSize(o,d),Z.resolution.set(Math.max(1,Math.floor(o/2)),Math.max(1,Math.floor(d/2))),R.uResolution.value.set(o*T,d*T),R.uCenterPx.value.set(o*T*.5,d*T*.54),R.uArmCount.value=o<768?x.armCountMobile:x.armCountDesktop};window.addEventListener("resize",re);let ne=0;const we=performance.now(),ae=()=>{if(ne=requestAnimationFrame(ae),te||!ie)return;const o=(performance.now()-we)*.001;if(!u){R.uClockTime.value=o,C.x+=(O.x-C.x)*.07,C.y+=(O.y-C.y)*.07,R.uMouseOffsetPx.value.set(C.x,C.y),X.rotation.y=o*.015;for(const d of q)d.mesh.rotation.x+=d.rx*.012,d.mesh.rotation.y+=d.ry*.012;P.position.x=C.x/Math.max(1,b)*.005,P.position.y=Math.sin(o*1.45)*.03+C.y/Math.max(1,b)*.005}S.render()};return ae(),()=>{cancelAnimationFrame(ne),G.kill(),oe.disconnect(),document.removeEventListener("visibilitychange",se),window.removeEventListener("resize",re),window.removeEventListener("mousemove",ee),window.removeEventListener("click",L),window.removeEventListener("scroll",L),window.removeEventListener("keydown",Q),U.dispose(),V.dispose(),_.dispose(),K.dispose(),q.forEach(o=>{o.mesh.geometry.dispose(),o.mesh.material.dispose()}),S.dispose(),m.dispose(),m.domElement.parentNode===l&&l.removeChild(m.domElement)}},[n,r]),e.jsx("div",{ref:a,"aria-hidden":"true",className:"absolute inset-0 w-full h-full pointer-events-none z-[1]",style:{background:x.bgHex}})}),z=(n,r)=>({initial:{filter:"blur(10px)",opacity:0,y:24},animate:r?{filter:"blur(0px)",opacity:1,y:0}:{filter:"blur(10px)",opacity:0,y:24},transition:{duration:.75,delay:r?n:0,ease:[.25,.1,.25,1]}}),Ze=()=>{const n=p.useRef(null),r=p.useRef(null),[f,a]=p.useState(!1),t=i=>{i.preventDefault();const s=document.getElementById("features");s&&s.scrollIntoView({behavior:"smooth"})},c=p.useCallback(()=>{if(a(!0),r.current){const i=r.current.querySelectorAll(".hero-stagger-item");pe.fromTo(i,{opacity:0,y:24},{opacity:1,y:0,duration:.75,stagger:.1,ease:"power3.out",overwrite:"auto"})}},[]);return p.useEffect(()=>{window.replayAgroProfitIntro=()=>{var i;a(!1),(i=n.current)==null||i.replay()}},[]),e.jsxs("section",{id:"overview",className:"h-screen w-full overflow-hidden bg-night-950 relative flex flex-col justify-between",children:[e.jsx($e,{ref:n,onSettledStaggerTrigger:c}),e.jsx("div",{className:"absolute inset-0 z-[1] pointer-events-none",style:{background:"radial-gradient(circle at 50% 44%, rgba(163, 230, 53, 0.22) 0%, rgba(22, 101, 52, 0.16) 38%, rgba(5, 9, 10, 0.0) 75%)"}}),e.jsx("div",{className:"absolute inset-0 z-[1] pointer-events-none transition-opacity duration-1000",style:{opacity:f?.28:0},children:e.jsx(Ve,{src:["/videos/hero-fields.mp4","/static/videos/hero-fields.mp4"],className:"w-full h-full object-cover object-center mix-blend-screen",style:{width:"100%",height:"100%"}})}),e.jsx("div",{className:"absolute inset-0 z-[2] pointer-events-none",style:{background:"radial-gradient(circle at 50% 48%, rgba(5, 9, 10, 0.48) 0%, rgba(5, 9, 10, 0.24) 48%, rgba(5, 9, 10, 0.72) 100%)"}}),e.jsxs("header",{className:"fixed top-4 left-0 right-0 z-50 flex items-center justify-between px-6 lg:px-12 pointer-events-none",children:[e.jsx("a",{href:"/",className:"liquid-glass h-11 w-11 rounded-full flex items-center justify-center transition-transform hover:scale-105 pointer-events-auto shadow-md","aria-label":"AgroProfit AI Home",children:e.jsx(be,{size:20,strokeWidth:1.5,className:"text-leaf"})}),e.jsxs("nav",{className:"hidden md:flex items-center gap-1 liquid-glass rounded-full px-2 py-1 pointer-events-auto shadow-lg backdrop-blur-md",children:[e.jsx("a",{href:"#overview",className:"px-3 py-1.5 text-xs lg:text-sm font-medium text-white/90 font-body hover:text-white transition-colors whitespace-nowrap",children:"Overview"}),e.jsx("a",{href:"#features",onClick:t,className:"px-3 py-1.5 text-xs lg:text-sm font-medium text-white/90 font-body hover:text-white transition-colors whitespace-nowrap",children:"How It Works"}),e.jsx("a",{href:"#features",onClick:t,className:"px-3 py-1.5 text-xs lg:text-sm font-medium text-white/90 font-body hover:text-white transition-colors whitespace-nowrap",children:"Features"}),e.jsx("a",{href:"/login",className:"px-3 py-1.5 text-xs lg:text-sm font-medium text-white/90 font-body hover:text-white transition-colors whitespace-nowrap",children:"Login"}),e.jsxs("a",{href:"/login",className:"ml-1 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-lime-400 text-night-950 text-xs lg:text-sm font-semibold hover:bg-lime-400/90 transition-colors shadow-xs whitespace-nowrap",children:[e.jsx("span",{children:"Login / Get Started"}),e.jsx(le,{size:14,strokeWidth:2})]})]}),e.jsx("div",{className:"pointer-events-auto",children:e.jsxs("a",{href:"/login",className:"liquid-glass rounded-full px-4 h-11 flex items-center gap-1.5 text-xs lg:text-sm font-semibold text-white/90 hover:text-white hover:border-leaf transition-colors whitespace-nowrap shadow-md",children:[e.jsx(Re,{size:15,strokeWidth:1.5,className:"text-leaf"}),e.jsx("span",{children:"Sign In"})]})})]}),e.jsxs("div",{ref:r,className:"relative z-10 flex-1 flex flex-col items-center justify-center pt-20 pb-4 px-4 text-center max-w-4xl mx-auto",children:[e.jsxs(I.div,{...z(0,f),className:"hero-stagger-item liquid-glass rounded-full px-3.5 py-1.5 flex items-center gap-2 mb-3",children:[e.jsx("span",{className:"bg-leaf text-black text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider",children:"New"}),e.jsx("span",{className:"text-xs font-body text-white/90",children:"Now with soil photo analysis"})]}),e.jsx("div",{className:"hero-stagger-item w-full max-w-3xl drop-shadow-[0_4px_20px_rgba(3,10,20,0.95)]",style:{opacity:f?1:0},children:e.jsx(Ye,{text:"Grow Smarter. Predict Better. Profit More.",highlight:["Smarter.","Profit"],className:"text-4xl sm:text-5xl md:text-6xl lg:text-[4.75rem] font-heading italic text-white leading-[0.88] tracking-[-3px]",delayOffset:f?.1:99})}),e.jsx(I.p,{...z(.2,f),className:"hero-stagger-item text-xs sm:text-sm md:text-base text-white max-w-xl font-body font-normal leading-snug mt-3 text-center drop-shadow-[0_2px_14px_rgba(3,10,20,0.98)]",children:"Hyperlocal Agronomic Suitability + Profit & Risk Intelligence Engine — uniting ISRIC SoilGrids, Open-Meteo climate feeds, and APMC mandi economics in 7 clear steps."}),e.jsxs(I.div,{...z(.3,f),className:"hero-stagger-item mt-4 flex flex-wrap gap-5 items-center justify-center",children:[e.jsxs("a",{href:"/login",className:"rounded-full px-5 py-2.5 flex items-center gap-2 text-xs sm:text-sm font-semibold bg-lime-400 text-night-950 hover:bg-lime-400/90 transition-colors group whitespace-nowrap shadow-lg",children:[e.jsx("span",{children:"Analyze My Farm"}),e.jsx(le,{size:15,strokeWidth:2,className:"transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 text-night-950"})]}),e.jsxs("a",{href:"#features",onClick:t,className:"flex items-center gap-2 text-xs sm:text-sm text-white/85 hover:text-white transition-colors cursor-pointer whitespace-nowrap",children:[e.jsx("div",{className:"w-6 h-6 rounded-full liquid-glass flex items-center justify-center text-leaf",children:e.jsx(je,{size:12,strokeWidth:1.5,className:"ml-0.5 fill-current"})}),e.jsx("span",{children:"See How It Works"})]})]}),e.jsxs(I.div,{...z(.4,f),className:"hero-stagger-item mt-5 flex flex-wrap justify-center gap-3 sm:gap-4",children:[e.jsxs("div",{className:"liquid-glass p-4 w-[180px] sm:w-[200px] rounded-[1.2rem] text-left",children:[e.jsx("div",{className:"text-leaf",children:e.jsx(Te,{size:18,strokeWidth:1.5})}),e.jsx("div",{className:"text-3xl sm:text-4xl font-heading italic tracking-[-1px] leading-none mt-2.5 text-white",children:"7 Steps"}),e.jsx("div",{className:"text-xs sm:text-sm text-white/80 font-body font-light mt-1.5 leading-tight",children:"From Your Location to a Verified Crop Decision"})]}),e.jsxs("div",{className:"liquid-glass p-4 w-[180px] sm:w-[200px] rounded-[1.2rem] text-left",children:[e.jsx("div",{className:"text-leaf",children:e.jsx(Ce,{size:18,strokeWidth:1.5})}),e.jsx("div",{className:"text-3xl sm:text-4xl font-heading italic tracking-[-1px] leading-none mt-2.5 text-white",children:"4 Signals"}),e.jsx("div",{className:"text-xs sm:text-sm text-white/80 font-body font-light mt-1.5 leading-tight",children:"Location, Weather, Soil & Farm History Combined"})]})]})]}),e.jsx("div",{className:"absolute bottom-5 right-5 z-20",children:e.jsx("button",{type:"button",onClick:i=>{var s;i.stopPropagation(),a(!1),(s=n.current)==null||s.replay()},title:"Replay Hero Intro","aria-label":"Replay Hero Intro",className:"liquid-glass w-9 h-9 rounded-full flex items-center justify-center text-white/80 hover:text-leaf border border-white/20 transition cursor-pointer shadow-lg",children:e.jsx(ke,{size:14})})}),e.jsxs(I.div,{...z(.5,f),className:"relative z-10 flex flex-col items-center gap-2 pb-5 pt-1 px-4",children:[e.jsx("div",{className:"liquid-glass rounded-full px-4 py-1 text-[11px] sm:text-xs text-white/80",children:"Every recommendation is built from"}),e.jsx("div",{className:"flex row gap-6 md:gap-12 flex-wrap justify-center items-center",children:["Location","Weather","Soil","Farm Profile","Crop History"].map((i,s)=>e.jsx("span",{className:"font-heading italic text-xl sm:text-2xl md:text-3xl tracking-tight text-white/90 hover:text-leaf transition-colors cursor-default",children:i},s))})]})]})},Je=p.lazy(()=>Ue(()=>import("./CapabilitiesSection-CKqtS3ek.js"),__vite__mapDeps([0,1,2,3,4]),import.meta.url).then(n=>({default:n.CapabilitiesSection}))),Qe=()=>e.jsx(Me,{reducedMotion:"user",children:e.jsxs("main",{className:"bg-night-950 text-white min-h-screen selection:bg-lime-400 selection:text-night-950",children:[e.jsx(Ze,{}),e.jsx(p.Suspense,{fallback:null,children:e.jsx(Je,{})})]})});ge.createRoot(document.getElementById("root")).render(e.jsx(fe.StrictMode,{children:e.jsx(Qe,{})}));export{Ve as F};

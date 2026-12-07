const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["chunks/Results3DView-Dk5YESqB.js","chunks/vendor-react-z9MH_Hc2.js","chunks/i18n3d-Db5f_fLo.js","chunks/cropScoring-jw0JvXpi.js","chunks/vendor-three-xGy9RKg0.js","chunks/vendor-gsap-Cv7Rbbxj.js","chunks/Weather3DView-63MNwP94.js","chunks/scenePrimitives-C2htybdS.js","chunks/events-776716bd.esm-CD7bt49j.js","chunks/SoilFertilizer3DView-zThsccpv.js","chunks/FarmProfile3DView-0ryQEmUP.js","chunks/LastCrop3DView-DCXPBjuP.js","chunks/MarketVerify3DView-CMv-xJt6.js"])))=>i.map(i=>d[i]);
var Ee=Object.defineProperty;var Ge=(o,e,t)=>e in o?Ee(o,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):o[e]=t;var l=(o,e,t)=>Ge(o,typeof e!="symbol"?e+"":e,t);import{j as ue,R as _e}from"./vendor-react-z9MH_Hc2.js";import{V as k,Q as q,W as Ie,S as K,C as w,P as me,G as A,F as Le,O as qe,a as Te,b as J,c as Ve,d as fe,e as pe,f as ee,M as y,E as ze,R as ge,U as Fe,T as Ue,A as ve,D as te,g as ie,B as we,h as D,i as We,j as W,k as O,l as B,m as Oe,n as N,o as oe,p as ae,q as Be,r as Ne,s as se}from"./vendor-three-xGy9RKg0.js";import{g as be}from"./vendor-gsap-Cv7Rbbxj.js";const Qe="modulepreload",je=function(o){return"/static/results3d/"+o},Se={},x=function(e,t,i){let r=Promise.resolve();if(t&&t.length>0){document.getElementsByTagName("link");const n=document.querySelector("meta[property=csp-nonce]"),s=(n==null?void 0:n.nonce)||(n==null?void 0:n.getAttribute("nonce"));r=Promise.allSettled(t.map(a=>{if(a=je(a),a in Se)return;Se[a]=!0;const c=a.endsWith(".css"),m=c?'[rel="stylesheet"]':"";if(document.querySelector(`link[href="${a}"]${m}`))return;const u=document.createElement("link");if(u.rel=c?"stylesheet":Qe,c||(u.as="script"),u.crossOrigin="",u.href=a,s&&u.setAttribute("nonce",s),document.head.appendChild(u),c)return new Promise((f,b)=>{u.addEventListener("load",f),u.addEventListener("error",()=>b(new Error(`Unable to preload CSS for ${a}`)))})}))}function h(n){const s=new Event("vite:preloadError",{cancelable:!0});if(s.payload=n,window.dispatchEvent(s),!s.defaultPrevented)throw n}return r.then(n=>{for(const s of n||[])s.status==="rejected"&&h(s.reason);return e().catch(h)})},ye=new k(6.5,2.2,4.2).normalize();function Ye(){const o=document.createElement("canvas");o.width=128,o.height=128;const e=o.getContext("2d");if(e){const i=e.createRadialGradient(64,64,4,64,64,64);i.addColorStop(0,"rgba(255,255,255,1)"),i.addColorStop(.35,"rgba(255,255,255,0.45)"),i.addColorStop(1,"rgba(255,255,255,0)"),e.fillStyle=i,e.fillRect(0,0,128,128)}const t=new Te(o);return t.needsUpdate=!0,t}const V={satelliteTemplate:"https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",terrainTemplate:"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{y}/{x}.png",mapboxAccessToken:"",maptilerApiKey:"",satelliteZoom:16,terrainZoom:13},He=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`,Xe=`
  precision highp float;

  varying vec2 vUv;

  uniform vec2 uResolution;
  uniform float uSeqTime;      // Master sequence time (0.0 -> 9.0s)
  uniform float uClockTime;
  uniform float uEnableArms;   // 1.0 desktop, 0.0 mobile/low-end
  uniform float uReducedFade;  // 0..1 smooth fade when prefers-reduced-motion active
  uniform float uUseReduced;   // 1.0 if prefers-reduced-motion

  #define PI 3.14159265359
  #define TAU 6.28318530718

  float shortAng(float a, float b) {
    float d = mod(a - b + PI, TAU) - PI;
    return abs(d);
  }

  void main() {
    if (uUseReduced > 0.5) {
      // Accessibility: simple silver-tinted fade transition instead of flashing rings/iris
      float alpha = sin(clamp(uReducedFade, 0.0, 1.0) * PI) * 0.88;
      gl_FragColor = vec4(vec3(0.88, 0.91, 0.97) * alpha, alpha);
      return;
    }

    vec2 fragPx = vUv * uResolution;
    vec2 center = uResolution * 0.5;
    vec2 delta = fragPx - center;
    float d = length(delta);
    float theta = atan(delta.y, delta.x);
    float fullScreenR = length(uResolution) * 0.58;

    vec3 glowRgb = vec3(0.0);
    float outAlpha = 0.0;

    // Atmosphere blue-white haze buildup at end of Earth dive (1.6 - 2.6s)
    float diveHaze = smoothstep(1.5, 2.48, uSeqTime) * (1.0 - smoothstep(2.55, 3.1, uSeqTime));
    if (diveHaze > 0.001) {
      vec3 hazeCol = mix(vec3(0.15, 0.55, 0.95), vec3(0.75, 0.9, 1.0), smoothstep(0.0, 1.0, diveHaze));
      glowRgb += hazeCol * diveHaze * 0.68;
      outAlpha = max(outAlpha, diveHaze * 0.52);
    }

    // Dim backdrop to ~30% (alpha 0.70 dark navy scrim) during Circular Light (2.5 - 5.1s)
    float dimWindow = smoothstep(2.4, 2.75, uSeqTime) * (1.0 - smoothstep(5.0, 5.4, uSeqTime));
    if (dimWindow > 0.001) {
      outAlpha = max(outAlpha, dimWindow * 0.70);
    }

    // Phase 3a: Expanding Cyan-White Rings every 0.3s (2.5 - 5.0s)
    if (uSeqTime >= 2.48 && uSeqTime <= 5.2) {
      float localT = uSeqTime - 2.5;
      float ringFadeOut = 1.0 - smoothstep(4.5, 5.1, uSeqTime);
      for (int k = 0; k < 8; k++) {
        float age = localT - float(k) * 0.3;
        if (age > 0.0 && age < 2.2) {
          float r_k = age * 330.0;
          float width = mix(4.5, 11.5, clamp(age / 2.2, 0.0, 1.0));
          float intensity = exp(-pow((d - r_k) / width, 2.0));
          float bloom = exp(-pow((d - r_k) / (width * 3.0), 2.0)) * 0.55;
          float fOut = 1.0 - smoothstep(0.4, 2.2, age);
          vec3 ringCol = vec3(1.0) * intensity * 1.25 + vec3(0.15, 0.63, 1.0) * bloom;
          glowRgb += ringCol * fOut * ringFadeOut;
          outAlpha = max(outAlpha, (intensity * 0.9 + bloom * 0.5) * fOut * ringFadeOut);
        }
      }

      // Phase 3b: 8 Swirling Light Arms, then pull all light back to center (3.1 - 5.0s)
      if (uEnableArms > 0.5 && uSeqTime >= 3.0 && uSeqTime <= 5.1) {
        float armAppear = smoothstep(3.05, 3.45, uSeqTime);
        float pullBack = smoothstep(4.25, 5.0, uSeqTime);
        float reach = mix(fullScreenR * 0.95, 10.0, pullBack) * armAppear;
        float width = 5.0 + 0.025 * d;
        for (int i = 0; i < 8; i++) {
          float a_i = (float(i) / 8.0) * TAU;
          float angle = a_i + 2.4 * log(1.0 + d / 70.0) + 1.8 * (uSeqTime - 2.5);
          float angularDiff = shortAng(theta, angle);
          float armIntensity = exp(-pow((angularDiff * d) / width, 2.0));
          float shimmer = 0.72 + 0.28 * sin(d * 0.05 - uClockTime * 9.5 + float(i));
          float radialMask = (1.0 - smoothstep(reach * 0.65, max(16.0, reach), d)) * smoothstep(2.0, 14.0, d);
          vec3 armCol = mix(vec3(0.15, 0.63, 1.0), vec3(1.0), smoothstep(0.35, 0.92, armIntensity));
          float amt = armIntensity * radialMask * shimmer * armAppear * mix(1.0, 1.8, pullBack);
          glowRgb += armCol * amt;
          outAlpha = max(outAlpha, amt * 0.85);
        }
        float centerCondense = exp(-pow(d / mix(34.0, 12.0, pullBack), 2.0)) * pullBack;
        glowRgb += vec3(0.75, 0.93, 1.0) * centerCondense * 1.4;
      }
    }

    // Phase 4 (5.0 - 6.5s) & Phase 5 Iris Reveal (6.5 - 8.5s): Brushed Conic Metallic Silver
    if (uSeqTime >= 4.95 && uSeqTime <= 8.55) {
      float silverGrow = smoothstep(5.0, 6.32, uSeqTime);
      float silverR = mix(4.0, fullScreenR * 1.08, pow(silverGrow, 1.15));

      float irisP = smoothstep(6.5, 8.5, uSeqTime);
      float holeR = mix(0.0, fullScreenR * 1.08, pow(irisP, 1.12));

      float v = 0.70 + 0.22 * sin(2.0 * theta + 0.9) + 0.08 * sin(7.0 * theta - 0.8 * uClockTime);
      float sheen = 0.14 * exp(-pow(sin(theta - uClockTime * 0.4), 2.0) / 0.2);
      vec3 silverCol = (v + sheen) * vec3(0.93, 0.95, 1.0);

      // Soft white full-screen flash right at completion of Silver growth (~6.3 - 6.55s)
      float flash = exp(-pow((uSeqTime - 6.42) / 0.11, 2.0)) * 0.75;
      silverCol += vec3(flash);

      float outerMask = 1.0 - smoothstep(silverR - 2.0, silverR + 2.0, d);
      float holeMask = (irisP > 0.001) ? smoothstep(holeR - 2.0, holeR + 2.0, d) : 1.0;
      float discAlpha = outerMask * holeMask;

      // Bright white glowing edge on expanding Silver rim (5.0-6.5s) and opening Iris rim (6.5-8.5s)
      float growingRim = exp(-pow((d - silverR) / 7.5, 2.0)) * (1.0 - smoothstep(6.25, 6.5, uSeqTime)) * 1.5;
      float irisRim = (irisP > 0.002 && irisP < 0.998) ? exp(-pow((d - holeR) / 9.0, 2.0)) * 1.65 : 0.0;
      vec3 rimCol = vec3(0.97, 0.98, 1.0) * (growingRim + irisRim);

      glowRgb = mix(glowRgb, silverCol, discAlpha) + rimCol;
      outAlpha = clamp(max(outAlpha, discAlpha + growingRim * 0.9 + irisRim * 0.9), 0.0, 1.0);
    }

    gl_FragColor = vec4(glowRgb, clamp(outAlpha, 0.0, 1.0));
  }
`;function Me(o,e,t){const i=Math.pow(2,t),r=Math.floor((e+180)/360*i),h=o*Math.PI/180,n=Math.floor((1-Math.log(Math.tan(h)+1/Math.cos(h))/Math.PI)/2*i);return{x:r,y:n}}function Ze(o,e,t){return V.satelliteTemplate.replace("{z}",String(t)).replace("{x}",String(o)).replace("{y}",String(e))}function $e(o,e,t){return V.terrainTemplate.replace("{z}",String(t)).replace("{x}",String(o)).replace("{y}",String(e))}function Pe(o,e,t){const i=o.getContext("2d");if(!i)return;const r=o.width,h=o.height;i.fillStyle="#1d3822",i.fillRect(0,0,r,h);const n=["#24462a","#2e5732","#1d3c25","#3b5f2b","#4d6535","#524933"],s=Math.abs(Math.sin(e*12.9898+t*78.233))*1e3;let a=0;for(let c=0;c<10;c++)for(let m=0;m<10;m++){a++;const u=Math.floor((s+a*7)%n.length);i.fillStyle=n[u],i.fillRect(c*(r/10)+3,m*(h/10)+3,r/10-6,h/10-6)}i.strokeStyle="rgba(203, 213, 225, 0.25)",i.lineWidth=4,i.beginPath(),i.moveTo(0,h*.52),i.bezierCurveTo(r*.35,h*.45,r*.65,h*.58,r,h*.48),i.stroke()}class Ke{constructor(e,t,i,r={}){l(this,"container");l(this,"callbacks");l(this,"renderer");l(this,"composer");l(this,"bloomPass");l(this,"globeScene");l(this,"globeCamera");l(this,"earthGroup");l(this,"cloudMesh");l(this,"atmosMat");l(this,"starShaderMat");l(this,"farStarGroup");l(this,"nearStarGroup");l(this,"envTex");l(this,"beaconRing");l(this,"beaconGroup");l(this,"globeDragging",!1);l(this,"prevMouse",{x:0,y:0});l(this,"terrainScene");l(this,"terrainCamera");l(this,"terrainControls");l(this,"terrainMesh");l(this,"satelliteTex");l(this,"satelliteCanvas");l(this,"outerRingMesh");l(this,"pinGroup");l(this,"overlayScene");l(this,"overlayCamera");l(this,"overlayUniforms");l(this,"basePass");l(this,"masterTl",null);l(this,"seqState",{t:0,reducedFade:0});l(this,"isTerrainActive",!1);l(this,"isPlaying",!1);l(this,"isReversed",!1);l(this,"targetLat",12.9029);l(this,"targetLon",77.5198);l(this,"fastMode",!1);l(this,"rafId",0);l(this,"destroyed",!1);l(this,"dpr",1);l(this,"startQuaternion",new q);l(this,"endQuaternion",new q);l(this,"reducedMotion");this.container=e,this.targetLat=t,this.targetLon=i,this.callbacks=r,this.reducedMotion=typeof window<"u"&&window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;const h=e.clientWidth||800,n=e.clientHeight||560;this.dpr=Math.min(window.devicePixelRatio||1,2),this.renderer=new Ie({antialias:!0,powerPreference:"high-performance"}),this.renderer.setPixelRatio(this.dpr),this.renderer.setSize(h,n),this.renderer.domElement.style.width="100%",this.renderer.domElement.style.height="100%",this.renderer.domElement.style.display="block",e.appendChild(this.renderer.domElement),this.globeScene=new K,this.globeScene.background=new w("#020712"),this.globeCamera=new me(44,h/n,.05,100),this.globeCamera.position.set(0,.06,3.25),this.earthGroup=new A,this.globeScene.add(this.earthGroup),this.buildGlobeScene(t,i),this.terrainScene=new K,this.terrainScene.background=new w("#06120b"),this.terrainScene.fog=new Le("#06120b",.028),this.terrainCamera=new me(48,h/n,.1,140),this.terrainCamera.position.set(0,18,.5),this.terrainControls=new qe(this.terrainCamera,this.renderer.domElement),this.terrainControls.enabled=!1,this.terrainControls.enableDamping=!0,this.terrainControls.dampingFactor=.07,this.terrainControls.maxPolarAngle=Math.PI/2.08,this.terrainControls.minDistance=4.5,this.terrainControls.maxDistance=26,this.satelliteCanvas=document.createElement("canvas"),this.satelliteCanvas.width=768,this.satelliteCanvas.height=768,Pe(this.satelliteCanvas,t,i),this.satelliteTex=new Te(this.satelliteCanvas),this.satelliteTex.colorSpace=J,this.buildTerrainScene();const s=typeof window<"u"?window.innerWidth<768:!1;this.overlayScene=new K,this.overlayCamera=new Ve(-1,1,1,-1,0,1),this.overlayUniforms={uResolution:{value:new fe(h*this.dpr,n*this.dpr)},uSeqTime:{value:0},uClockTime:{value:0},uEnableArms:{value:s?0:1},uReducedFade:{value:0},uUseReduced:{value:this.reducedMotion?1:0}};const a=new pe(2,2),c=new ee({uniforms:this.overlayUniforms,vertexShader:He,fragmentShader:Xe,transparent:!0,depthWrite:!1});this.overlayScene.add(new y(a,c)),this.composer=new ze(this.renderer),this.basePass=new ge(this.globeScene,this.globeCamera);const m=new ge(this.overlayScene,this.overlayCamera);m.clear=!1,this.bloomPass=new Fe(new fe(Math.max(1,Math.floor(h/2)),Math.max(1,Math.floor(n/2))),.24,.42,.88),this.composer.addPass(this.basePass),this.composer.addPass(m),this.composer.addPass(this.bloomPass),this.bindInteractionListeners(),this.startRenderLoop()}latLonToVec3(e,t,i=1){const r=(90-e)*Math.PI/180,h=(t+180)*Math.PI/180;return new k(-i*Math.sin(r)*Math.cos(h),i*Math.cos(r),i*Math.sin(r)*Math.sin(h))}calcTargetQuat(e,t){const i=this.latLonToVec3(e,t,1).normalize();return new q().setFromUnitVectors(i,new k(0,0,1))}buildGlobeScene(e,t){const i=new Ue,r=new ve("#9fb4d9",.36),h=new te("#fff8eb",1.75);h.position.set(6.5,2.2,4.2);const n=new te("#38bdf8",.22);n.position.set(-5,-1.5,-4),this.globeScene.add(r,h,n);const s=(d,R,Y,_,I)=>{const F=new Float32Array(d*3),U=new Float32Array(d*3),ne=new Float32Array(d),le=new Float32Array(d),he=[new w("#cfe5ff"),new w("#f8fafc"),new w("#fff1d6"),new w("#ffd6a5"),new w("#f5d0fe")];for(let v=0;v<d;v++){const Ae=Math.random(),De=Math.random(),ce=Ae*Math.PI*2,de=2*De-1,ke=v%3===0?de*.35:de,H=Math.acos(se.clamp(ke,-1,1)),X=R+Math.random()*(Y-R);F[v*3]=X*Math.sin(H)*Math.cos(ce),F[v*3+1]=X*Math.cos(H),F[v*3+2]=X*Math.sin(H)*Math.sin(ce);const Z=he[v%he.length],$=.52+Math.random()*.48;U[v*3]=Z.r*$,U[v*3+1]=Z.g*$,U[v*3+2]=Z.b*$,ne[v]=_+Math.pow(Math.random(),2.4)*(I-_),le[v]=Math.random()*Math.PI*2}const L=new we;return L.setAttribute("position",new D(F,3)),L.setAttribute("aColor",new D(U,3)),L.setAttribute("aSize",new D(ne,1)),L.setAttribute("aPhase",new D(le,1)),L};this.starShaderMat=new ee({transparent:!0,depthWrite:!1,blending:ie,uniforms:{uTime:{value:0},uPixelRatio:{value:Math.min(window.devicePixelRatio||1,2)}},vertexShader:`
        attribute float aSize;
        attribute float aPhase;
        attribute vec3 aColor;
        uniform float uTime;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          vColor = aColor;
          vTwinkle = 0.72 + 0.28 * sin(uTime * 1.15 + aPhase);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio * (26.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,fragmentShader:`
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          vec2 cxy = 2.0 * gl_PointCoord - 1.0;
          float r2 = dot(cxy, cxy);
          if (r2 > 1.0) discard;
          float alpha = exp(-r2 * 5.8) * vTwinkle;
          gl_FragColor = vec4(vColor, alpha);
        }
      `});const a=s(3200,38,72,1.3,3.2),c=s(1100,22,38,1.8,4.4),m=s(360,42,54,1.1,2.4),u=Ye(),f=42,b=new Float32Array(f*3),M=new Float32Array(f*3),T=[new w("#6b1031"),new w("#4c1d95"),new w("#831843"),new w("#1e1b4b")];for(let d=0;d<f;d++){const R=d/f*Math.PI*2,Y=Math.sin(R*2)*8.5,_=34+d%7*2.8;b[d*3]=Math.cos(R)*_,b[d*3+1]=Y+(d%5-2)*3.2,b[d*3+2]=Math.sin(R)*_-10;const I=T[d%T.length];M[d*3]=I.r,M[d*3+1]=I.g,M[d*3+2]=I.b}const C=new we;C.setAttribute("position",new D(b,3)),C.setAttribute("color",new D(M,3));const p=new We({map:u,size:24,vertexColors:!0,transparent:!0,opacity:.16,depthWrite:!1,blending:ie,sizeAttenuation:!0});this.farStarGroup=new A,this.farStarGroup.rotation.set(.28,.4,-.35),this.farStarGroup.add(new W(a,this.starShaderMat)),this.farStarGroup.add(new W(C,p));const g=new A;g.position.set(-12,7.5,-26),g.rotation.set(.9,.3,.4),g.scale.set(.45,.18,.45),g.add(new W(m,this.starShaderMat)),this.farStarGroup.add(g),this.nearStarGroup=new A,this.nearStarGroup.add(new W(c,this.starShaderMat)),this.globeScene.add(this.farStarGroup,this.nearStarGroup);const S=i.load("/static/img/earth_day.jpg");S.colorSpace=J;const P=i.load("/static/img/earth_lights.png");P.colorSpace=J;const j=new O(1,72,72),z=new B({map:S,bumpMap:S,bumpScale:.018,emissive:new w("#ffbe6b"),emissiveMap:P,emissiveIntensity:1.15,roughness:.86,metalness:.02});z.onBeforeCompile=d=>{d.uniforms.uSunDir={value:ye},d.vertexShader=d.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vEarthWorldNormal;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vEarthWorldNormal = normalize(mat3(modelMatrix) * normal);`),d.fragmentShader=d.fragmentShader.replace("#include <common>",`#include <common>
uniform vec3 uSunDir;
varying vec3 vEarthWorldNormal;`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
           float earthSunDot = dot(normalize(vEarthWorldNormal), normalize(uSunDir));
           float earthNightMask = smoothstep(0.14, -0.22, earthSunDot);
           totalEmissiveRadiance *= earthNightMask;`)},this.earthGroup.add(new y(j,z));const xe=new O(1.06,64,64);this.atmosMat=new ee({uniforms:{uSunDir:{value:ye},uIntensity:{value:.95}},vertexShader:`
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        varying vec3 vWorldNormal;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormalView = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,fragmentShader:`
        uniform vec3 uSunDir;
        uniform float uIntensity;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        varying vec3 vWorldNormal;
        void main() {
          float intensity = pow(0.66 - dot(vNormalView, -vViewDir), 4.0);
          float sunDot = dot(normalize(vWorldNormal), normalize(uSunDir));
          float dayFactor = smoothstep(-0.4, 0.6, sunDot);
          vec3 outerBlue = vec3(0.32, 0.66, 1.0);
          vec3 outerViolet = vec3(0.45, 0.22, 0.58);
          vec3 col = mix(outerViolet, outerBlue, 0.45 + dayFactor * 0.55);
          gl_FragColor = vec4(col, clamp(intensity * (0.28 + dayFactor * 0.58) * uIntensity, 0.0, 0.72));
        }
      `,transparent:!0,blending:ie,side:Oe,depthWrite:!1}),this.globeScene.add(new y(xe,this.atmosMat)),this.beaconGroup=new A;const Re=new y(new O(.016,12,12),new N({color:"#a3e635"}));this.beaconRing=new y(new oe(.024,.036,28),new N({color:"#22c55e",transparent:!0,opacity:.85,side:ae})),this.beaconGroup.add(Re,this.beaconRing),this.earthGroup.add(this.beaconGroup),this.updateBeacon(e,t),this.earthGroup.quaternion.copy(this.calcTargetQuat(e,t))}buildTerrainScene(){const e=new ve("#f1f5f9",1.15),t=new te("#ffffff",1.1);t.position.set(12,22,14),this.terrainScene.add(e,t);const i=new pe(34,34,64,64);i.rotateX(-Math.PI/2);const r=new B({map:this.satelliteTex,roughness:.88,metalness:.04});this.terrainMesh=new y(i,r),this.terrainScene.add(this.terrainMesh);const h=new y(new oe(1.05,1.32,48),new N({color:"#22c55e",transparent:!0,opacity:.92,side:ae}));h.rotation.x=-Math.PI/2,h.position.y=.08,this.outerRingMesh=new y(new oe(1.55,1.85,48),new N({color:"#a3e635",transparent:!0,opacity:.7,side:ae})),this.outerRingMesh.rotation.x=-Math.PI/2,this.outerRingMesh.position.y=.09,this.terrainScene.add(h,this.outerRingMesh),this.pinGroup=new A;const n=new y(new O(.32,18,18),new B({color:"#10b981",emissive:"#22c55e",emissiveIntensity:.75,roughness:.2}));n.position.y=1.05;const s=new y(new Be(.22,.95,14),new B({color:"#a3e635",emissive:"#4ade80",emissiveIntensity:.45}));s.rotation.x=Math.PI,s.position.y=.52,this.pinGroup.add(n,s),this.pinGroup.position.set(0,6,0),this.terrainScene.add(this.pinGroup)}async loadSatelliteAndTerrain(e,t){Pe(this.satelliteCanvas,e,t),this.satelliteTex.needsUpdate=!0;const i=V.satelliteZoom,r=Me(e,t,i),h=this.satelliteCanvas.getContext("2d");if(h){const n=this.satelliteCanvas.width/3;for(let s=-1;s<=1;s++)for(let a=-1;a<=1;a++){const c=new Image;c.crossOrigin="anonymous",c.onload=()=>{this.destroyed||(h.drawImage(c,(s+1)*n,(a+1)*n,n,n),this.satelliteTex.needsUpdate=!0)},c.src=Ze(r.x+s,r.y+a,i)}}try{const n=V.terrainZoom,s=Me(e,t,n),a=new Image;a.crossOrigin="anonymous",a.onload=()=>{if(this.destroyed)return;const c=document.createElement("canvas");c.width=256,c.height=256;const m=c.getContext("2d");if(!m)return;m.drawImage(a,0,0,256,256);const u=m.getImageData(0,0,256,256).data,f=this.terrainMesh.geometry.attributes.position,b=!!V.mapboxAccessToken,M=(128*256+128)*4,T=p=>{const g=u[p],S=u[p+1],P=u[p+2];return b?-1e4+(g*65536+S*256+P)*.1:g*256+S+P/256-32768},C=T(M);for(let p=0;p<f.count;p++){const g=f.getX(p),S=f.getZ(p),P=Math.min(255,Math.max(0,Math.round((g+17)/34*255))),j=Math.min(255,Math.max(0,Math.round((S+17)/34*255))),z=Math.max(-2.5,Math.min(4.5,(T((j*256+P)*4)-C)*.045));f.setY(p,z)}f.needsUpdate=!0,this.terrainMesh.geometry.computeVertexNormals()},a.src=$e(s.x,s.y,n)}catch{}}updateBeacon(e,t){if(this.targetLat=e,this.targetLon=t,!this.beaconGroup)return;const i=this.latLonToVec3(e,t,1.008);this.beaconGroup.position.copy(i);const r=new Ne;r.position.copy(i),r.lookAt(i.clone().multiplyScalar(2)),this.beaconGroup.quaternion.copy(r.quaternion)}setFastMode(e){this.fastMode=!!e,this.masterTl&&this.masterTl.timeScale(this.fastMode?2.8:1)}startDive(e,t){var n,s;if(this.targetLat=e,this.targetLon=t,this.updateBeacon(e,t),this.loadSatelliteAndTerrain(e,t),this.masterTl&&this.masterTl.kill(),this.isPlaying=!0,this.isReversed=!1,this.isTerrainActive=!1,this.terrainControls.enabled=!1,this.basePass.scene=this.globeScene,this.basePass.camera=this.globeCamera,(s=(n=this.callbacks).onDiveStart)==null||s.call(n),this.startQuaternion.copy(this.earthGroup.quaternion),this.endQuaternion.copy(this.calcTargetQuat(e,t)),this.reducedMotion){this.seqState.reducedFade=0,this.masterTl=be.timeline({onUpdate:()=>{this.overlayUniforms.uReducedFade.value=this.seqState.reducedFade,this.seqState.reducedFade>=.5&&!this.isTerrainActive?(this.activateTerrainView(),this.terrainCamera.position.set(2.4,7.6,8.8),this.terrainControls.target.set(0,0,0),this.pinGroup.position.y=0):this.seqState.reducedFade<.5&&this.isTerrainActive&&this.isReversed&&this.deactivateTerrainView()},onComplete:()=>{var a,c;this.isPlaying=!1,this.terrainControls.enabled=!0,(c=(a=this.callbacks).onLanded3DView)==null||c.call(a)},onReverseComplete:()=>{var a,c;this.isPlaying=!1,this.isReversed=!1,this.deactivateTerrainView(),(c=(a=this.callbacks).onReturnedToGlobe)==null||c.call(a)}}).to(this.seqState,{reducedFade:1,duration:.65,ease:"power1.inOut"});return}this.seqState.t=0;const i={z:3.25,atmos:.95,cloudScale:1,slerpP:0},r={radius:13.5,tiltDeg:82,yawDeg:0,pinY:6.5},h=be.timeline({onUpdate:()=>{var c,m,u,f,b,M,T,C;const a=this.seqState.t;if(this.overlayUniforms.uSeqTime.value=a,a<6.55)this.isTerrainActive&&this.deactivateTerrainView(),this.earthGroup.quaternion.slerpQuaternions(this.startQuaternion,this.endQuaternion,i.slerpP),this.globeCamera.position.set(0,.06*(1-i.slerpP),i.z),this.atmosMat.uniforms.uIntensity.value=i.atmos,this.cloudMesh&&this.cloudMesh.scale.setScalar(i.cloudScale);else{this.isTerrainActive||this.activateTerrainView();const p=se.degToRad(r.tiltDeg),g=se.degToRad(r.yawDeg),S=Math.cos(p)*r.radius,P=Math.sin(p)*r.radius;this.terrainCamera.position.set(Math.sin(g)*S,P,Math.cos(g)*S),this.terrainCamera.lookAt(0,.25,0),this.pinGroup.position.y=r.pinY}a<2.5?(m=(c=this.callbacks).onPhaseLabel)==null||m.call(c,"Descending through atmosphere..."):a<5?(f=(u=this.callbacks).onPhaseLabel)==null||f.call(u,"Focusing orbital light grid..."):a<6.5?(M=(b=this.callbacks).onPhaseLabel)==null||M.call(b,"Locking coordinates..."):(C=(T=this.callbacks).onPhaseLabel)==null||C.call(T,"Revealing 3D terrain...")},onComplete:()=>{var a,c;this.isPlaying=!1,this.overlayUniforms.uSeqTime.value=9,this.terrainControls.enabled=!0,this.terrainControls.target.set(0,.25,0),this.terrainControls.update(),(c=(a=this.callbacks).onLanded3DView)==null||c.call(a)},onReverseComplete:()=>{var a,c;this.isPlaying=!1,this.isReversed=!1,this.overlayUniforms.uSeqTime.value=0,this.deactivateTerrainView(),this.globeCamera.position.set(0,.06,3.25),this.atmosMat.uniforms.uIntensity.value=.95,this.cloudMesh&&this.cloudMesh.scale.setScalar(1),(c=(a=this.callbacks).onReturnedToGlobe)==null||c.call(a)}});h.to(i,{slerpP:1,duration:1.1,ease:"power2.out"},0).to(i,{z:1.03,duration:2.5,ease:"power3.in"},0).to(i,{atmos:2.8,cloudScale:1.08,duration:2.5,ease:"power2.in"},.3).to(this.seqState,{t:9,duration:9,ease:"none"},0).to(r,{radius:10.6,tiltDeg:55,yawDeg:14,duration:2.5,ease:"power2.out"},6.5).to(r,{pinY:0,duration:.95,ease:"bounce.out"},7.9),this.fastMode&&h.timeScale(2.8),this.masterTl=h}activateTerrainView(){this.isTerrainActive=!0,this.basePass.scene=this.terrainScene,this.basePass.camera=this.terrainCamera}deactivateTerrainView(){this.isTerrainActive=!1,this.terrainControls.enabled=!1,this.basePass.scene=this.globeScene,this.basePass.camera=this.globeCamera}skipDive(){!this.isPlaying||!this.masterTl||(this.isReversed?this.masterTl.progress(0):this.masterTl.progress(1))}reverseToGlobe(){var e,t;this.isTerrainActive=!0,this.terrainControls.enabled=!1,this.isPlaying=!0,this.isReversed=!0,this.masterTl?(this.masterTl.timeScale(this.fastMode?3.2:1.35),this.masterTl.reverse()):(this.deactivateTerrainView(),(t=(e=this.callbacks).onReturnedToGlobe)==null||t.call(e))}resetToOrbit(){this.masterTl&&(this.masterTl.kill(),this.masterTl=null),this.isPlaying=!1,this.isReversed=!1,this.seqState.t=0,this.overlayUniforms.uSeqTime.value=0,this.deactivateTerrainView(),this.globeCamera.position.set(0,.06,3.25),this.atmosMat.uniforms.uIntensity.value=.95,this.cloudMesh&&this.cloudMesh.scale.setScalar(1)}bindInteractionListeners(){const e=this.renderer.domElement,t=s=>{if(this.isPlaying){this.skipDive();return}this.isTerrainActive||(this.globeDragging=!0,this.prevMouse={x:s.clientX,y:s.clientY})},i=s=>{if(!this.globeDragging||this.isTerrainActive||this.isPlaying)return;const a=s.clientX-this.prevMouse.x,c=s.clientY-this.prevMouse.y,m=new q().setFromAxisAngle(new k(0,1,0),a*.005),u=new q().setFromAxisAngle(new k(1,0,0),c*.005);this.earthGroup.quaternion.multiplyQuaternions(m,this.earthGroup.quaternion),this.earthGroup.quaternion.multiplyQuaternions(u,this.earthGroup.quaternion),this.prevMouse={x:s.clientX,y:s.clientY}},r=()=>{this.globeDragging=!1},h=s=>{s.key==="Escape"&&this.isPlaying&&this.skipDive()},n=()=>{const s=this.container.clientWidth,a=this.container.clientHeight;!s||!a||(this.dpr=Math.min(window.devicePixelRatio||1,2),this.globeCamera.aspect=s/a,this.globeCamera.updateProjectionMatrix(),this.terrainCamera.aspect=s/a,this.terrainCamera.updateProjectionMatrix(),this.renderer.setPixelRatio(this.dpr),this.renderer.setSize(s,a),this.composer.setSize(s,a),this.bloomPass.resolution.set(Math.max(1,Math.floor(s/2)),Math.max(1,Math.floor(a/2))),this.overlayUniforms.uResolution.value.set(s*this.dpr,a*this.dpr),this.overlayUniforms.uEnableArms.value=window.innerWidth<768?0:1)};e.addEventListener("mousedown",t),window.addEventListener("mousemove",i),window.addEventListener("mouseup",r),window.addEventListener("keydown",h),window.addEventListener("resize",n),this._cleanupEvents=()=>{e.removeEventListener("mousedown",t),window.removeEventListener("mousemove",i),window.removeEventListener("mouseup",r),window.removeEventListener("keydown",h),window.removeEventListener("resize",n)}}startRenderLoop(){const e=performance.now(),t=()=>{if(this.destroyed||(this.rafId=requestAnimationFrame(t),document.hidden))return;const i=(performance.now()-e)*.001;if(this.overlayUniforms.uClockTime.value=i,this.isTerrainActive){if(this.outerRingMesh&&!this.reducedMotion){const r=1+(Math.sin(i*3.8)*.5+.5)*.65;this.outerRingMesh.scale.set(r,r,1),this.outerRingMesh.material.opacity=.78-(r-1)/.65*.55}this.terrainControls.update()}else if(this.starShaderMat&&(this.starShaderMat.uniforms.uTime.value=i),this.reducedMotion||(this.farStarGroup&&(this.farStarGroup.rotation.y-=6e-5),this.nearStarGroup&&(this.nearStarGroup.rotation.y-=14e-5)),!this.globeDragging&&!this.isPlaying&&!this.fastMode&&!this.reducedMotion&&this.earthGroup.rotateOnWorldAxis(new k(0,1,0),.0015),this.cloudMesh&&(this.cloudMesh.rotation.y+=5e-4),this.beaconRing){const r=1+(Math.sin(i*5.2)*.5+.5)*.5;this.beaconRing.scale.set(r,r,1)}this.composer.render()};t()}destroy(){var e,t,i;this.destroyed=!0,cancelAnimationFrame(this.rafId),(e=this.masterTl)==null||e.kill(),(t=this._cleanupEvents)==null||t.call(this),this.terrainControls.dispose(),(i=this.envTex)==null||i.dispose(),this.composer.dispose(),this.renderer.dispose(),this.renderer.domElement.parentNode===this.container&&this.container.removeChild(this.renderer.domElement)}}const Q=new WeakMap,re=new WeakMap;function Ce(o){const e=(re.get(o)??0)+1;return re.set(o,e),e}async function E(o,e,t){if(!o)return;const i=Ce(o),[{createRoot:r},h]=await Promise.all([x(()=>import("./vendor-react-z9MH_Hc2.js").then(s=>s.c),[]),e()]);if(re.get(o)!==i||!o.isConnected)return;let n=Q.get(o);n||(n=r(o),Q.set(o,n)),n.render(ue.jsx(_e.StrictMode,{children:ue.jsx(h,{...t})}))}function G(o){if(!o)return;Ce(o);const e=Q.get(o);e&&(e.unmount(),Q.delete(o))}function Je(o,e){E(o,()=>x(()=>import("./Results3DView-Dk5YESqB.js"),__vite__mapDeps([0,1,2,3,4,5])).then(t=>t.Results3DView),e)}function et(o){G(o)}function tt(o,e){E(o,()=>x(()=>import("./Weather3DView-63MNwP94.js"),__vite__mapDeps([6,1,7,8,4,2,5])).then(t=>t.Weather3DView),e)}function it(o){G(o)}function ot(o,e){E(o,()=>x(()=>import("./SoilFertilizer3DView-zThsccpv.js"),__vite__mapDeps([9,1,7,8,4,2,5])).then(t=>t.SoilFertilizer3DView),e)}function at(o){G(o)}function st(o,e){E(o,()=>x(()=>import("./FarmProfile3DView-0ryQEmUP.js"),__vite__mapDeps([10,1,7,8,4,2,5])).then(t=>t.FarmProfile3DView),e)}function rt(o){G(o)}function nt(o,e){E(o,()=>x(()=>import("./LastCrop3DView-DCXPBjuP.js"),__vite__mapDeps([11,1,7,8,4,2,5])).then(t=>t.LastCrop3DView),e)}function lt(o){G(o)}function ht(o,e){E(o,()=>x(()=>import("./MarketVerify3DView-CMv-xJt6.js"),__vite__mapDeps([12,1,7,8,4,2,5])).then(t=>t.MarketVerify3DView),e)}function ct(o){G(o)}function dt(o,e,t,i={}){return new Ke(o,e,t,i)}typeof window<"u"&&(window.mountAgroProfitResults3D=Je,window.unmountAgroProfitResults3D=et,window.mountAgroProfitWeather3D=tt,window.unmountAgroProfitWeather3D=it,window.mountAgroProfitSoil3D=ot,window.unmountAgroProfitSoil3D=at,window.mountAgroProfitFarm3D=st,window.unmountAgroProfitFarm3D=rt,window.mountAgroProfitLastCrop3D=nt,window.unmountAgroProfitLastCrop3D=lt,window.mountAgroProfitMarket3D=ht,window.unmountAgroProfitMarket3D=ct,window.createAgroProfitLocationDive=dt);export{x as _,nt as a,ht as b,dt as c,Je as d,ot as e,tt as f,lt as g,ct as h,et as i,at as j,it as k,G as l,st as m,rt as u};

const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["chunks/Results3DView-Pv3wnlJ6.js","chunks/vendor-react-z9MH_Hc2.js","chunks/i18n3d-Db5f_fLo.js","chunks/cropScoring-jw0JvXpi.js","chunks/vendor-three-Df8q4vYY.js","chunks/vendor-gsap-Cv7Rbbxj.js","chunks/Weather3DView-CLYijbuI.js","chunks/scenePrimitives-CfqYlHQU.js","chunks/events-776716bd.esm-BCBZs2bR.js","chunks/SoilFertilizer3DView-7mGGOfGq.js","chunks/FarmProfile3DView-K-w9bw1_.js","chunks/LastCrop3DView-Cv81kap-.js","chunks/MarketVerify3DView-BejpIqPZ.js"])))=>i.map(i=>d[i]);
var ie=Object.defineProperty;var se=(i,e,t)=>e in i?ie(i,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):i[e]=t;var h=(i,e,t)=>se(i,typeof e!="symbol"?e+"":e,t);import{j as U,R as oe}from"./vendor-react-z9MH_Hc2.js";import{Q as A,W as ae,S as G,C as z,P as O,G as L,F as re,O as ne,a as le,b as W,c as he,V as B,d as Q,e as j,M as v,E as ce,R as Y,U as de,f as x,T as ue,A as H,D as N,B as me,g as pe,h as fe,i as ge,j as k,k as D,l as ve,m as we,n as _,o as I,p as V,q as be,r as Me,s as X}from"./vendor-three-Df8q4vYY.js";import{g as Z}from"./vendor-gsap-Cv7Rbbxj.js";const ye="modulepreload",Se=function(i){return"/static/results3d/"+i},$={},y=function(e,t,s){let r=Promise.resolve();if(t&&t.length>0){document.getElementsByTagName("link");const n=document.querySelector("meta[property=csp-nonce]"),a=(n==null?void 0:n.nonce)||(n==null?void 0:n.getAttribute("nonce"));r=Promise.allSettled(t.map(o=>{if(o=Se(o),o in $)return;$[o]=!0;const c=o.endsWith(".css"),d=c?'[rel="stylesheet"]':"";if(document.querySelector(`link[href="${o}"]${d}`))return;const u=document.createElement("link");if(u.rel=c?"stylesheet":ye,c||(u.as="script"),u.crossOrigin="",u.href=o,a&&u.setAttribute("nonce",a),document.head.appendChild(u),c)return new Promise((f,w)=>{u.addEventListener("load",f),u.addEventListener("error",()=>w(new Error(`Unable to preload CSS for ${o}`)))})}))}function l(n){const a=new Event("vite:preloadError",{cancelable:!0});if(a.payload=n,window.dispatchEvent(a),!a.defaultPrevented)throw n}return r.then(n=>{for(const a of n||[])a.status==="rejected"&&l(a.reason);return e().catch(l)})},E={satelliteTemplate:"https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",terrainTemplate:"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{y}/{x}.png",mapboxAccessToken:"",maptilerApiKey:"",satelliteZoom:16,terrainZoom:13},Te=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`,Pe=`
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
`,Re=`
  varying vec3 vNormal;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`,Ce=`
  varying vec3 vNormal;
  uniform float uIntensity;
  void main() {
    float rim = pow(0.66 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.8);
    vec3 col = mix(vec3(0.16, 0.62, 1.0), vec3(0.85, 0.96, 1.0), clamp(uIntensity * 0.35, 0.0, 1.0));
    gl_FragColor = vec4(col, clamp(rim * uIntensity, 0.0, 0.95));
  }
`;function K(i,e,t){const s=Math.pow(2,t),r=Math.floor((e+180)/360*s),l=i*Math.PI/180,n=Math.floor((1-Math.log(Math.tan(l)+1/Math.cos(l))/Math.PI)/2*s);return{x:r,y:n}}function Ae(i,e,t){return E.satelliteTemplate.replace("{z}",String(t)).replace("{x}",String(i)).replace("{y}",String(e))}function xe(i,e,t){return E.terrainTemplate.replace("{z}",String(t)).replace("{x}",String(i)).replace("{y}",String(e))}function J(i,e,t){const s=i.getContext("2d");if(!s)return;const r=i.width,l=i.height;s.fillStyle="#1d3822",s.fillRect(0,0,r,l);const n=["#24462a","#2e5732","#1d3c25","#3b5f2b","#4d6535","#524933"],a=Math.abs(Math.sin(e*12.9898+t*78.233))*1e3;let o=0;for(let c=0;c<10;c++)for(let d=0;d<10;d++){o++;const u=Math.floor((a+o*7)%n.length);s.fillStyle=n[u],s.fillRect(c*(r/10)+3,d*(l/10)+3,r/10-6,l/10-6)}s.strokeStyle="rgba(203, 213, 225, 0.25)",s.lineWidth=4,s.beginPath(),s.moveTo(0,l*.52),s.bezierCurveTo(r*.35,l*.45,r*.65,l*.58,r,l*.48),s.stroke()}class ke{constructor(e,t,s,r={}){h(this,"container");h(this,"callbacks");h(this,"renderer");h(this,"composer");h(this,"bloomPass");h(this,"globeScene");h(this,"globeCamera");h(this,"earthGroup");h(this,"cloudMesh");h(this,"atmosMat");h(this,"beaconRing");h(this,"beaconGroup");h(this,"globeDragging",!1);h(this,"prevMouse",{x:0,y:0});h(this,"terrainScene");h(this,"terrainCamera");h(this,"terrainControls");h(this,"terrainMesh");h(this,"satelliteTex");h(this,"satelliteCanvas");h(this,"outerRingMesh");h(this,"pinGroup");h(this,"overlayScene");h(this,"overlayCamera");h(this,"overlayUniforms");h(this,"basePass");h(this,"masterTl",null);h(this,"seqState",{t:0,reducedFade:0});h(this,"isTerrainActive",!1);h(this,"isPlaying",!1);h(this,"isReversed",!1);h(this,"targetLat",12.9029);h(this,"targetLon",77.5198);h(this,"fastMode",!1);h(this,"rafId",0);h(this,"destroyed",!1);h(this,"dpr",1);h(this,"startQuaternion",new A);h(this,"endQuaternion",new A);h(this,"reducedMotion");this.container=e,this.targetLat=t,this.targetLon=s,this.callbacks=r,this.reducedMotion=typeof window<"u"&&window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;const l=e.clientWidth||800,n=e.clientHeight||560;this.dpr=Math.min(window.devicePixelRatio||1,2),this.renderer=new ae({antialias:!0,powerPreference:"high-performance"}),this.renderer.setPixelRatio(this.dpr),this.renderer.setSize(l,n),this.renderer.domElement.style.width="100%",this.renderer.domElement.style.height="100%",this.renderer.domElement.style.display="block",e.appendChild(this.renderer.domElement),this.globeScene=new G,this.globeScene.background=new z("#020712"),this.globeCamera=new O(44,l/n,.05,100),this.globeCamera.position.set(0,.06,3.25),this.earthGroup=new L,this.globeScene.add(this.earthGroup),this.buildGlobeScene(t,s),this.terrainScene=new G,this.terrainScene.background=new z("#06120b"),this.terrainScene.fog=new re("#06120b",.028),this.terrainCamera=new O(48,l/n,.1,140),this.terrainCamera.position.set(0,18,.5),this.terrainControls=new ne(this.terrainCamera,this.renderer.domElement),this.terrainControls.enabled=!1,this.terrainControls.enableDamping=!0,this.terrainControls.dampingFactor=.07,this.terrainControls.maxPolarAngle=Math.PI/2.08,this.terrainControls.minDistance=4.5,this.terrainControls.maxDistance=26,this.satelliteCanvas=document.createElement("canvas"),this.satelliteCanvas.width=768,this.satelliteCanvas.height=768,J(this.satelliteCanvas,t,s),this.satelliteTex=new le(this.satelliteCanvas),this.satelliteTex.colorSpace=W,this.buildTerrainScene();const a=typeof window<"u"?window.innerWidth<768:!1;this.overlayScene=new G,this.overlayCamera=new he(-1,1,1,-1,0,1),this.overlayUniforms={uResolution:{value:new B(l*this.dpr,n*this.dpr)},uSeqTime:{value:0},uClockTime:{value:0},uEnableArms:{value:a?0:1},uReducedFade:{value:0},uUseReduced:{value:this.reducedMotion?1:0}};const o=new Q(2,2),c=new j({uniforms:this.overlayUniforms,vertexShader:Te,fragmentShader:Pe,transparent:!0,depthWrite:!1});this.overlayScene.add(new v(o,c)),this.composer=new ce(this.renderer),this.basePass=new Y(this.globeScene,this.globeCamera);const d=new Y(this.overlayScene,this.overlayCamera);d.clear=!1,this.bloomPass=new de(new B(Math.max(1,Math.floor(l/2)),Math.max(1,Math.floor(n/2))),.52,.48,.78),this.composer.addPass(this.basePass),this.composer.addPass(d),this.composer.addPass(this.bloomPass),this.bindInteractionListeners(),this.startRenderLoop()}latLonToVec3(e,t,s=1){const r=(90-e)*Math.PI/180,l=(t+180)*Math.PI/180;return new x(-s*Math.sin(r)*Math.cos(l),s*Math.cos(r),s*Math.sin(r)*Math.sin(l))}calcTargetQuat(e,t){const s=this.latLonToVec3(e,t,1).normalize();return new A().setFromUnitVectors(s,new x(0,0,1))}buildGlobeScene(e,t){const s=new ue,r=new H("#e2e8f0",.95),l=new N("#fffbeb",1.85);l.position.set(6,2.5,4.5),this.globeScene.add(r,l);const n=700,a=new Float32Array(n*3);for(let p=0;p<n;p++){const g=18+Math.random()*25,b=Math.random()*Math.PI*2,C=Math.acos(2*Math.random()-1);a[p*3]=g*Math.sin(C)*Math.cos(b),a[p*3+1]=g*Math.cos(C),a[p*3+2]=g*Math.sin(C)*Math.sin(b)}const o=new me;o.setAttribute("position",new pe(a,3));const c=new fe({color:"#e2e8f0",size:.085,transparent:!0,opacity:.78});this.globeScene.add(new ge(o,c));const d=s.load("/static/img/earth_day.jpg");d.colorSpace=W;const u=new k(1,72,72),f=new D({map:d,bumpMap:d,bumpScale:.018,roughness:.72,metalness:.08});this.earthGroup.add(new v(u,f));const w=s.load("/static/img/earth_clouds.jpg"),S=new k(1.018,64,64),M=new D({map:w,alphaMap:w,transparent:!0,opacity:.42,depthWrite:!1});this.cloudMesh=new v(S,M),this.earthGroup.add(this.cloudMesh);const T=new k(1.065,64,64);this.atmosMat=new j({vertexShader:Re,fragmentShader:Ce,uniforms:{uIntensity:{value:.95}},transparent:!0,blending:we,side:ve,depthWrite:!1}),this.globeScene.add(new v(T,this.atmosMat)),this.beaconGroup=new L;const m=new v(new k(.016,12,12),new _({color:"#a3e635"}));this.beaconRing=new v(new I(.024,.036,28),new _({color:"#22c55e",transparent:!0,opacity:.8,side:V})),this.beaconGroup.add(m,this.beaconRing),this.earthGroup.add(this.beaconGroup),this.updateBeacon(e,t),this.earthGroup.quaternion.copy(this.calcTargetQuat(e,t))}buildTerrainScene(){const e=new H("#f1f5f9",1.15),t=new N("#ffffff",1.1);t.position.set(12,22,14),this.terrainScene.add(e,t);const s=new Q(34,34,64,64);s.rotateX(-Math.PI/2);const r=new D({map:this.satelliteTex,roughness:.88,metalness:.04});this.terrainMesh=new v(s,r),this.terrainScene.add(this.terrainMesh);const l=new v(new I(1.05,1.32,48),new _({color:"#22c55e",transparent:!0,opacity:.92,side:V}));l.rotation.x=-Math.PI/2,l.position.y=.08,this.outerRingMesh=new v(new I(1.55,1.85,48),new _({color:"#a3e635",transparent:!0,opacity:.7,side:V})),this.outerRingMesh.rotation.x=-Math.PI/2,this.outerRingMesh.position.y=.09,this.terrainScene.add(l,this.outerRingMesh),this.pinGroup=new L;const n=new v(new k(.32,18,18),new D({color:"#10b981",emissive:"#22c55e",emissiveIntensity:.75,roughness:.2}));n.position.y=1.05;const a=new v(new be(.22,.95,14),new D({color:"#a3e635",emissive:"#4ade80",emissiveIntensity:.45}));a.rotation.x=Math.PI,a.position.y=.52,this.pinGroup.add(n,a),this.pinGroup.position.set(0,6,0),this.terrainScene.add(this.pinGroup)}async loadSatelliteAndTerrain(e,t){J(this.satelliteCanvas,e,t),this.satelliteTex.needsUpdate=!0;const s=E.satelliteZoom,r=K(e,t,s),l=this.satelliteCanvas.getContext("2d");if(l){const n=this.satelliteCanvas.width/3;for(let a=-1;a<=1;a++)for(let o=-1;o<=1;o++){const c=new Image;c.crossOrigin="anonymous",c.onload=()=>{this.destroyed||(l.drawImage(c,(a+1)*n,(o+1)*n,n,n),this.satelliteTex.needsUpdate=!0)},c.src=Ae(r.x+a,r.y+o,s)}}try{const n=E.terrainZoom,a=K(e,t,n),o=new Image;o.crossOrigin="anonymous",o.onload=()=>{if(this.destroyed)return;const c=document.createElement("canvas");c.width=256,c.height=256;const d=c.getContext("2d");if(!d)return;d.drawImage(o,0,0,256,256);const u=d.getImageData(0,0,256,256).data,f=this.terrainMesh.geometry.attributes.position,w=!!E.mapboxAccessToken,S=(128*256+128)*4,M=m=>{const p=u[m],g=u[m+1],b=u[m+2];return w?-1e4+(p*65536+g*256+b)*.1:p*256+g+b/256-32768},T=M(S);for(let m=0;m<f.count;m++){const p=f.getX(m),g=f.getZ(m),b=Math.min(255,Math.max(0,Math.round((p+17)/34*255))),C=Math.min(255,Math.max(0,Math.round((g+17)/34*255))),te=Math.max(-2.5,Math.min(4.5,(M((C*256+b)*4)-T)*.045));f.setY(m,te)}f.needsUpdate=!0,this.terrainMesh.geometry.computeVertexNormals()},o.src=xe(a.x,a.y,n)}catch{}}updateBeacon(e,t){if(this.targetLat=e,this.targetLon=t,!this.beaconGroup)return;const s=this.latLonToVec3(e,t,1.008);this.beaconGroup.position.copy(s);const r=new Me;r.position.copy(s),r.lookAt(s.clone().multiplyScalar(2)),this.beaconGroup.quaternion.copy(r.quaternion)}setFastMode(e){this.fastMode=!!e,this.masterTl&&this.masterTl.timeScale(this.fastMode?2.8:1)}startDive(e,t){var n,a;if(this.targetLat=e,this.targetLon=t,this.updateBeacon(e,t),this.loadSatelliteAndTerrain(e,t),this.masterTl&&this.masterTl.kill(),this.isPlaying=!0,this.isReversed=!1,this.isTerrainActive=!1,this.terrainControls.enabled=!1,this.basePass.scene=this.globeScene,this.basePass.camera=this.globeCamera,(a=(n=this.callbacks).onDiveStart)==null||a.call(n),this.startQuaternion.copy(this.earthGroup.quaternion),this.endQuaternion.copy(this.calcTargetQuat(e,t)),this.reducedMotion){this.seqState.reducedFade=0,this.masterTl=Z.timeline({onUpdate:()=>{this.overlayUniforms.uReducedFade.value=this.seqState.reducedFade,this.seqState.reducedFade>=.5&&!this.isTerrainActive?(this.activateTerrainView(),this.terrainCamera.position.set(2.4,7.6,8.8),this.terrainControls.target.set(0,0,0),this.pinGroup.position.y=0):this.seqState.reducedFade<.5&&this.isTerrainActive&&this.isReversed&&this.deactivateTerrainView()},onComplete:()=>{var o,c;this.isPlaying=!1,this.terrainControls.enabled=!0,(c=(o=this.callbacks).onLanded3DView)==null||c.call(o)},onReverseComplete:()=>{var o,c;this.isPlaying=!1,this.isReversed=!1,this.deactivateTerrainView(),(c=(o=this.callbacks).onReturnedToGlobe)==null||c.call(o)}}).to(this.seqState,{reducedFade:1,duration:.65,ease:"power1.inOut"});return}this.seqState.t=0;const s={z:3.25,atmos:.95,cloudScale:1,slerpP:0},r={radius:13.5,tiltDeg:82,yawDeg:0,pinY:6.5},l=Z.timeline({onUpdate:()=>{var c,d,u,f,w,S,M,T;const o=this.seqState.t;if(this.overlayUniforms.uSeqTime.value=o,o<6.55)this.isTerrainActive&&this.deactivateTerrainView(),this.earthGroup.quaternion.slerpQuaternions(this.startQuaternion,this.endQuaternion,s.slerpP),this.globeCamera.position.set(0,.06*(1-s.slerpP),s.z),this.atmosMat.uniforms.uIntensity.value=s.atmos,this.cloudMesh.scale.setScalar(s.cloudScale);else{this.isTerrainActive||this.activateTerrainView();const m=X.degToRad(r.tiltDeg),p=X.degToRad(r.yawDeg),g=Math.cos(m)*r.radius,b=Math.sin(m)*r.radius;this.terrainCamera.position.set(Math.sin(p)*g,b,Math.cos(p)*g),this.terrainCamera.lookAt(0,.25,0),this.pinGroup.position.y=r.pinY}o<2.5?(d=(c=this.callbacks).onPhaseLabel)==null||d.call(c,"Descending through atmosphere..."):o<5?(f=(u=this.callbacks).onPhaseLabel)==null||f.call(u,"Focusing orbital light grid..."):o<6.5?(S=(w=this.callbacks).onPhaseLabel)==null||S.call(w,"Locking coordinates..."):(T=(M=this.callbacks).onPhaseLabel)==null||T.call(M,"Revealing 3D terrain...")},onComplete:()=>{var o,c;this.isPlaying=!1,this.overlayUniforms.uSeqTime.value=9,this.terrainControls.enabled=!0,this.terrainControls.target.set(0,.25,0),this.terrainControls.update(),(c=(o=this.callbacks).onLanded3DView)==null||c.call(o)},onReverseComplete:()=>{var o,c;this.isPlaying=!1,this.isReversed=!1,this.overlayUniforms.uSeqTime.value=0,this.deactivateTerrainView(),this.globeCamera.position.set(0,.06,3.25),this.atmosMat.uniforms.uIntensity.value=.95,this.cloudMesh.scale.setScalar(1),(c=(o=this.callbacks).onReturnedToGlobe)==null||c.call(o)}});l.to(s,{slerpP:1,duration:1.1,ease:"power2.out"},0).to(s,{z:1.03,duration:2.5,ease:"power3.in"},0).to(s,{atmos:2.8,cloudScale:1.08,duration:2.5,ease:"power2.in"},.3).to(this.seqState,{t:9,duration:9,ease:"none"},0).to(r,{radius:10.6,tiltDeg:55,yawDeg:14,duration:2.5,ease:"power2.out"},6.5).to(r,{pinY:0,duration:.95,ease:"bounce.out"},7.9),this.fastMode&&l.timeScale(2.8),this.masterTl=l}activateTerrainView(){this.isTerrainActive=!0,this.basePass.scene=this.terrainScene,this.basePass.camera=this.terrainCamera}deactivateTerrainView(){this.isTerrainActive=!1,this.terrainControls.enabled=!1,this.basePass.scene=this.globeScene,this.basePass.camera=this.globeCamera}skipDive(){!this.isPlaying||!this.masterTl||(this.isReversed?this.masterTl.progress(0):this.masterTl.progress(1))}reverseToGlobe(){var e,t;this.isTerrainActive=!0,this.terrainControls.enabled=!1,this.isPlaying=!0,this.isReversed=!0,this.masterTl?(this.masterTl.timeScale(this.fastMode?3.2:1.35),this.masterTl.reverse()):(this.deactivateTerrainView(),(t=(e=this.callbacks).onReturnedToGlobe)==null||t.call(e))}resetToOrbit(){this.masterTl&&(this.masterTl.kill(),this.masterTl=null),this.isPlaying=!1,this.isReversed=!1,this.seqState.t=0,this.overlayUniforms.uSeqTime.value=0,this.deactivateTerrainView(),this.globeCamera.position.set(0,.06,3.25),this.atmosMat.uniforms.uIntensity.value=.95,this.cloudMesh.scale.setScalar(1)}bindInteractionListeners(){const e=this.renderer.domElement,t=a=>{if(this.isPlaying){this.skipDive();return}this.isTerrainActive||(this.globeDragging=!0,this.prevMouse={x:a.clientX,y:a.clientY})},s=a=>{if(!this.globeDragging||this.isTerrainActive||this.isPlaying)return;const o=a.clientX-this.prevMouse.x,c=a.clientY-this.prevMouse.y,d=new A().setFromAxisAngle(new x(0,1,0),o*.005),u=new A().setFromAxisAngle(new x(1,0,0),c*.005);this.earthGroup.quaternion.multiplyQuaternions(d,this.earthGroup.quaternion),this.earthGroup.quaternion.multiplyQuaternions(u,this.earthGroup.quaternion),this.prevMouse={x:a.clientX,y:a.clientY}},r=()=>{this.globeDragging=!1},l=a=>{a.key==="Escape"&&this.isPlaying&&this.skipDive()},n=()=>{const a=this.container.clientWidth,o=this.container.clientHeight;!a||!o||(this.dpr=Math.min(window.devicePixelRatio||1,2),this.globeCamera.aspect=a/o,this.globeCamera.updateProjectionMatrix(),this.terrainCamera.aspect=a/o,this.terrainCamera.updateProjectionMatrix(),this.renderer.setPixelRatio(this.dpr),this.renderer.setSize(a,o),this.composer.setSize(a,o),this.bloomPass.resolution.set(Math.max(1,Math.floor(a/2)),Math.max(1,Math.floor(o/2))),this.overlayUniforms.uResolution.value.set(a*this.dpr,o*this.dpr),this.overlayUniforms.uEnableArms.value=window.innerWidth<768?0:1)};e.addEventListener("mousedown",t),window.addEventListener("mousemove",s),window.addEventListener("mouseup",r),window.addEventListener("keydown",l),window.addEventListener("resize",n),this._cleanupEvents=()=>{e.removeEventListener("mousedown",t),window.removeEventListener("mousemove",s),window.removeEventListener("mouseup",r),window.removeEventListener("keydown",l),window.removeEventListener("resize",n)}}startRenderLoop(){const e=performance.now(),t=()=>{if(this.destroyed||(this.rafId=requestAnimationFrame(t),document.hidden))return;const s=(performance.now()-e)*.001;if(this.overlayUniforms.uClockTime.value=s,this.isTerrainActive){if(this.outerRingMesh&&!this.reducedMotion){const r=1+(Math.sin(s*3.8)*.5+.5)*.65;this.outerRingMesh.scale.set(r,r,1),this.outerRingMesh.material.opacity=.78-(r-1)/.65*.55}this.terrainControls.update()}else if(!this.globeDragging&&!this.isPlaying&&!this.fastMode&&!this.reducedMotion&&this.earthGroup.rotateOnWorldAxis(new x(0,1,0),.0015),this.cloudMesh.rotation.y+=5e-4,this.beaconRing){const r=1+(Math.sin(s*5.2)*.5+.5)*.5;this.beaconRing.scale.set(r,r,1)}this.composer.render()};t()}destroy(){var e,t;this.destroyed=!0,cancelAnimationFrame(this.rafId),(e=this.masterTl)==null||e.kill(),(t=this._cleanupEvents)==null||t.call(this),this.terrainControls.dispose(),this.composer.dispose(),this.renderer.dispose(),this.renderer.domElement.parentNode===this.container&&this.container.removeChild(this.renderer.domElement)}}const q=new WeakMap,F=new WeakMap;function ee(i){const e=(F.get(i)??0)+1;return F.set(i,e),e}async function P(i,e,t){if(!i)return;const s=ee(i),[{createRoot:r},l]=await Promise.all([y(()=>import("./vendor-react-z9MH_Hc2.js").then(a=>a.c),[]),e()]);if(F.get(i)!==s||!i.isConnected)return;let n=q.get(i);n||(n=r(i),q.set(i,n)),n.render(U.jsx(oe.StrictMode,{children:U.jsx(l,{...t})}))}function R(i){if(!i)return;ee(i);const e=q.get(i);e&&(e.unmount(),q.delete(i))}function De(i,e){P(i,()=>y(()=>import("./Results3DView-Pv3wnlJ6.js"),__vite__mapDeps([0,1,2,3,4,5])).then(t=>t.Results3DView),e)}function Ee(i){R(i)}function _e(i,e){P(i,()=>y(()=>import("./Weather3DView-CLYijbuI.js"),__vite__mapDeps([6,1,7,8,4,2,5])).then(t=>t.Weather3DView),e)}function qe(i){R(i)}function Ge(i,e){P(i,()=>y(()=>import("./SoilFertilizer3DView-7mGGOfGq.js"),__vite__mapDeps([9,1,7,8,4,2,5])).then(t=>t.SoilFertilizer3DView),e)}function Le(i){R(i)}function Ie(i,e){P(i,()=>y(()=>import("./FarmProfile3DView-K-w9bw1_.js"),__vite__mapDeps([10,1,7,8,4,2,5])).then(t=>t.FarmProfile3DView),e)}function Ve(i){R(i)}function Fe(i,e){P(i,()=>y(()=>import("./LastCrop3DView-Cv81kap-.js"),__vite__mapDeps([11,1,7,8,4,2,5])).then(t=>t.LastCrop3DView),e)}function Ue(i){R(i)}function ze(i,e){P(i,()=>y(()=>import("./MarketVerify3DView-BejpIqPZ.js"),__vite__mapDeps([12,1,7,8,4,2,5])).then(t=>t.MarketVerify3DView),e)}function Oe(i){R(i)}function We(i,e,t,s={}){return new ke(i,e,t,s)}typeof window<"u"&&(window.mountAgroProfitResults3D=De,window.unmountAgroProfitResults3D=Ee,window.mountAgroProfitWeather3D=_e,window.unmountAgroProfitWeather3D=qe,window.mountAgroProfitSoil3D=Ge,window.unmountAgroProfitSoil3D=Le,window.mountAgroProfitFarm3D=Ie,window.unmountAgroProfitFarm3D=Ve,window.mountAgroProfitLastCrop3D=Fe,window.unmountAgroProfitLastCrop3D=Ue,window.mountAgroProfitMarket3D=ze,window.unmountAgroProfitMarket3D=Oe,window.createAgroProfitLocationDive=We);export{y as _,Fe as a,ze as b,We as c,De as d,Ge as e,_e as f,Ue as g,Oe as h,Ee as i,Le as j,qe as k,R as l,Ie as m,Ve as u};

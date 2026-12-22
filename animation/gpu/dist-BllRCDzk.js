import{Dc as e,La as t,M as n,Mo as r,Oi as i,U as a,Xa as o,_i as s,vs as c}from"./ggx.wgsl-Bktqx7V8.js";var l=class{get texture(){return this._texture}constructor(e={}){let{Upscaler:t,sharpness:n=1}=e;if(!t)throw Error(`FSRUpscaler: the "Upscaler" class from "@pmndrs/upscaler" must be provided.`);this.Upscaler=t,this.sharpness=n,this.renderer=null,this._upscaler=null,this._texture=null}init(e){this.renderer=e,this._upscaler?.dispose(),this._upscaler=new this.Upscaler({renderer:e}),this._upscaler.init()}upscale(e,t,n,r){let{renderer:i,_upscaler:a}=this;return i.initTexture(e),(a.displayWidth!==n||a.displayHeight!==r||a.renderWidth!==e.width||a.renderHeight!==e.height)&&a.configure({displayWidth:n,displayHeight:r,renderWidth:e.width,renderHeight:e.height,path:`spatial`}),a.settings.sharpness=this.sharpness,a.dispatch({color:e},t),this._texture=a.outputTexture,this._texture}dispose(){this._upscaler?.dispose(),this._upscaler=null,this._texture=null}},u=Object.defineProperty,d=(e,t,n)=>t in e?u(e,t,{enumerable:!0,configurable:!0,writable:!0,value:n}):e[t]=n,f=(e,t,n)=>d(e,typeof t==`symbol`?t:t+``,n),p=class e{constructor(e,t,n,r={}){f(this,`label`),f(this,`pipeline`),f(this,`metadata`),f(this,`_device`),this._device=e,this.label=t,this.metadata=Object.freeze({shaderKey:r.shaderKey??`baseline:${t}`,constants:Object.freeze({...r.constants}),assembledChunks:Object.freeze([...r.assembledChunks??[]])});let i=e.createShaderModule({label:`upscale-${t}`,code:n});this.pipeline=e.createComputePipeline({label:`upscale-${t}`,layout:`auto`,compute:{module:i,entryPoint:`main`,constants:r.constants}})}createBindGroup(e){return this._device.createBindGroup({label:`upscale-${this.label}`,layout:this.pipeline.getBindGroupLayout(0),entries:e.map((e,t)=>({binding:t,resource:e}))})}dispatch(t,n,r,i){let a=e.WORKGROUP_SIZE;t.setPipeline(this.pipeline),t.setBindGroup(0,n),t.dispatchWorkgroups(Math.ceil(r/a),Math.ceil(i/a))}};f(p,`WORKGROUP_SIZE`,8);var m=p,h=class e{constructor(t){f(this,`buffer`),f(this,`_data`,new ArrayBuffer(e.SIZE)),f(this,`_f32`,new Float32Array(this._data)),f(this,`_u32`,new Uint32Array(this._data)),f(this,`_device`),this._device=t,this.buffer=t.createBuffer({label:`upscale-constants`,size:e.SIZE,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})}setRenderSize(e,t){this._f32[0]=e,this._f32[1]=t,this._f32[4]=1/e,this._f32[5]=1/t}setDisplaySize(e,t){this._f32[2]=e,this._f32[3]=t,this._f32[6]=1/e,this._f32[7]=1/t}setJitter(e,t,n,r){this._f32[8]=e,this._f32[9]=t,this._f32[10]=n,this._f32[11]=r}setMotionScale(e,t){this._f32[12]=e,this._f32[13]=t}setDepthNearFar(e,t){this._f32[14]=e,this._f32[15]=t}setSharpness(e){this._f32[16]=e}setMaxAccumulation(e){this._f32[17]=e}setExposure(e){this._f32[18]=e}setDeltaTime(e){this._f32[19]=e}setFlags(e){this._u32[20]=e}setFrameIndex(e){this._u32[21]=e}setDebugMode(e){this._u32[22]=e}upload(){this._device.queue.writeBuffer(this.buffer,0,this._data)}dispose(){this.buffer.destroy()}};f(h,`SIZE`,256);var g=h,_=class e{constructor(t){if(f(this,`enabled`),f(this,`_device`),f(this,`_slots`,[]),f(this,`_active`,null),f(this,`_results`,new Map),f(this,`_samples`,[]),f(this,`_nextFrameTag`,null),f(this,`_sequence`,0),f(this,`_latestCompletedSequence`,-1),f(this,`_epoch`,0),f(this,`_authoritative`,!1),f(this,`_authoritativeError`,null),f(this,`_disposed`,!1),this._device=t,this.enabled=t.features.has(`timestamp-query`),!this.enabled)return;let n=e.MAX_PASSES*2;for(let r=0;r<e.SLOT_COUNT;r++)this._slots.push({querySet:t.createQuerySet({label:`upscale-timer-${r}`,type:`timestamp`,count:n}),resolveBuffer:t.createBuffer({label:`upscale-timer-resolve-${r}`,size:n*8,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC}),readBuffer:t.createBuffer({label:`upscale-timer-read-${r}`,size:n*8,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),labels:[],frameTag:-1,sequence:-1,epoch:0,state:`idle`,pending:null})}setNextFrameTag(e){this._nextFrameTag=e}setAuthoritative(e){if(this._authoritative=e,e&&!this.enabled)throw Error(`Authoritative benchmark timing requires timestamp-query support.`)}beginFrame(){if(this._active=null,this._throwAuthoritativeError(),!this.enabled){if(this._authoritative)throw Error(`Authoritative benchmark timing requires timestamp-query support.`);return}let e=this._slots.find(e=>e.state===`idle`);if(!e){if(this._authoritative)throw Error(`No fresh GPU timestamp readback slot is available.`);return}e.labels=[],e.frameTag=this._nextFrameTag??this._sequence,e.sequence=this._sequence++,e.epoch=this._epoch,e.state=`encoding`,this._nextFrameTag=null,this._active=e}passDescriptor(t){let n=this._active;if(!n)return;if(n.labels.length>=e.MAX_PASSES){if(this._authoritative)throw Error(`GPU timer pass capacity exceeded.`);return}let r=n.labels.length;return n.labels.push(t),{querySet:n.querySet,beginningOfPassWriteIndex:r*2,endOfPassWriteIndex:r*2+1}}resolve(e){let t=this._active;if(!t||t.labels.length===0)return;let n=t.labels.length*2;e.resolveQuerySet(t.querySet,0,n,t.resolveBuffer,0),e.copyBufferToBuffer(t.resolveBuffer,0,t.readBuffer,0,n*8)}readback(){let e=this._active;if(this._active=null,!e)return;if(e.labels.length===0){if(e.state=`idle`,this._authoritative)throw Error(`Authoritative GPU frame contained no timed passes.`);return}let t=[...e.labels],n=e.frameTag,r=e.sequence,i=e.epoch,a=this._authoritative,o=t.length*2*8;e.state=`pending`,e.pending=e.readBuffer.mapAsync(GPUMapMode.READ,0,o).then(()=>{let a=new BigUint64Array(e.readBuffer.getMappedRange(0,o)),s=t.map((e,t)=>({label:e,milliseconds:Number(a[t*2+1]-a[t*2])/1e6}));if(e.readBuffer.unmap(),i!==this._epoch||this._disposed||(this._samples.push({frameTag:n,sequence:r,passes:s}),r<=this._latestCompletedSequence))return;this._latestCompletedSequence=r;let c=new Map(this._results);for(let e of s)c.set(e.label,e.milliseconds);this._results=c}).catch(e=>{a&&i===this._epoch&&!this._disposed&&(this._authoritativeError=e instanceof Error?e:Error(`Authoritative GPU timestamp readback failed: ${String(e)}`))}).finally(()=>{e.pending=null,e.state=`idle`})}async waitForAvailableSlot(){if(this._throwAuthoritativeError(),!this.enabled){if(this._authoritative)throw Error(`Authoritative benchmark timing requires timestamp-query support.`);return}for(;!this._slots.some(e=>e.state===`idle`);){let e=this._slots.flatMap(e=>e.pending?[e.pending]:[]);if(e.length===0)throw Error(`GPU timer slots are unavailable without readbacks.`);await Promise.race(e),this._throwAuthoritativeError()}}async drain(){if(this.enabled){for(await this._device.queue.onSubmittedWorkDone();this._slots.some(e=>e.pending);){let e=this._slots.flatMap(e=>e.pending?[e.pending]:[]);await Promise.all(e)}this._throwAuthoritativeError()}}takeSamples(){let e=this._samples.sort((e,t)=>e.sequence-t.sequence);return this._samples=[],e}reset(){this._epoch++,this._active=null,this._results=new Map,this._samples=[],this._nextFrameTag=null,this._latestCompletedSequence=-1,this._authoritativeError=null;for(let e of this._slots)e.state===`encoding`&&(e.state=`idle`),e.labels=[]}get timings(){return this._results}_throwAuthoritativeError(){if(!this._authoritative||!this._authoritativeError)return;let e=this._authoritativeError;throw this._authoritativeError=null,Error(`Authoritative GPU timestamp readback failed.`,{cause:e})}dispose(){this._disposed=!0,this._epoch++;for(let e of this._slots)e.querySet.destroy(),e.resolveBuffer.destroy(),e.readBuffer.destroy();this._slots.length=0}};f(_,`MAX_PASSES`,16),f(_,`SLOT_COUNT`,8);var v=_;function y(e){let t=e.backend?.device;if(!t)throw Error(`@pmndrs/upscaler: renderer has no GPUDevice. Await renderer.init() and ensure the WebGPU backend is active (not the WebGL fallback).`);return t}function b(e,t){let n=e.backend.get(t)?.texture;if(!n)throw Error(`@pmndrs/upscaler: no GPUTexture behind "${t.name||t.uuid}". Render to it once or call renderer.initTexture(texture) before dispatching.`);return n}function x(e,t){let n=0,r=1/t,i=e;for(;i>0;)n+=i%t*r,i=Math.floor(i/t),r/=t;return n}function S(e){let t=[];for(let n=1;n<=e;n++)t.push([x(n,2)-.5,x(n,3)-.5]);return t}function C(e){return Math.max(1,Math.round(8*e*e))}var w=class{constructor(e){f(this,`_sequence`),f(this,`_index`,0),this._sequence=S(C(e))}get phaseCount(){return this._sequence.length}get current(){return this._sequence[this._index%this._sequence.length]}get previous(){let e=(this._index+this._sequence.length-1)%this._sequence.length;return this._sequence[e]}advance(){this._index=(this._index+1)%this._sequence.length}reset(){this._index=0}setRatio(e){this._sequence=S(C(e)),this._index=0}};function T(e,t,n,r,i){let a=e.view,o={camera:e,view:a?{...a}:null};if(a!=null&&a.enabled)a.offsetX+=t*a.width/r,a.offsetY+=n*a.height/i;else{let o=a??{enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1};o.enabled=!0,o.fullWidth=r,o.fullHeight=i,o.offsetX=t,o.offsetY=n,o.width=r,o.height=i,e.view=o}return e.updateProjectionMatrix(),o}function ee(e){let{camera:t,view:n}=e;n===null?t.view=null:t.view?Object.assign(t.view,n):t.view={...n},t.updateProjectionMatrix()}var E=(e=>(e.NativeAA=`native-aa`,e.Quality=`quality`,e.Balanced=`balanced`,e.Performance=`performance`,e.UltraPerformance=`ultra-performance`,e))(E||{}),D=(e=>(e[e.None=0]=`None`,e[e.MotionVectors=1]=`MotionVectors`,e[e.Disocclusion=2]=`Disocclusion`,e[e.Depth=3]=`Depth`,e[e.AccumulationAge=4]=`AccumulationAge`,e[e.Locks=5]=`Locks`,e[e.Exposure=6]=`Exposure`,e[e.ShadingChange=7]=`ShadingChange`,e[e.Reactivity=8]=`Reactivity`,e))(D||{}),O={[E.NativeAA]:1,[E.Quality]:1.5,[E.Balanced]:1.7,[E.Performance]:2,[E.UltraPerformance]:3};function k(e,t,n){return{width:Math.max(1,Math.floor(e/n)),height:Math.max(1,Math.floor(t/n))}}function A(e){return O[e]}var j=1,M=2,N=4,P=8,F=32,I=64,L=128,R=256,z=512,B=1024,V=`
struct FsrConstants {
    renderSize      : vec2f,  // offset  0 — jittered render resolution (px)
    displaySize     : vec2f,  // offset  8 — output resolution (px)
    renderSizeInv   : vec2f,  // offset 16
    displaySizeInv  : vec2f,  // offset 24
    jitter          : vec2f,  // offset 32 — current sub-pixel offset (render px, top-left origin)
    jitterPrev      : vec2f,  // offset 40
    motionScale     : vec2f,  // offset 48 — NDC velocity delta -> UV delta (0.5, -0.5)
    depthNearFar    : vec2f,  // offset 56 — camera near/far for linearization
    sharpness       : f32,    // offset 64 — RCAS attenuation 0..1 (1 = sharpest)
    maxAccumulation : f32,    // offset 68 — max history sample count
    exposure        : f32,    // offset 72 — pre-exposure before invertible tonemap
    deltaTime       : f32,    // offset 76 — seconds
    flags           : u32,    // offset 80 — FLAG_* bits
    frameIndex      : u32,    // offset 84
    debugMode       : u32,    // offset 88 — DebugView
    _pad            : u32,    // offset 92
}
@group(0) @binding(0) var<uniform> C : FsrConstants;

const FLAG_RESET : u32 = 1u;
const FLAG_REVERSED_DEPTH : u32 = 2u;
const FLAG_PERSPECTIVE : u32 = 4u;
const FLAG_INPUT_REINHARD : u32 = 8u;
const FLAG_INPUT_DISPLAY : u32 = 16u;
const FLAG_LOCKS : u32 = 32u;
const FLAG_AUTO_EXPOSURE : u32 = 64u;
const FLAG_SHADING_CHANGE : u32 = 128u;
const FLAG_REACTIVE : u32 = 256u;
const FLAG_RCAS_DENOISE : u32 = 512u;
const FLAG_EXTERNAL_EXPOSURE : u32 = 1024u;

fn hasFlag(bit : u32) -> bool { return (C.flags & bit) != 0u; }
`,H=`
fn luma(c : vec3f) -> f32 {
    return dot(c, vec3f(0.2126, 0.7152, 0.0722));
}

fn rgbToYCoCg(c : vec3f) -> vec3f {
    return vec3f(
         0.25 * c.r + 0.5 * c.g + 0.25 * c.b,
         0.5  * c.r             - 0.5  * c.b,
        -0.25 * c.r + 0.5 * c.g - 0.25 * c.b,
    );
}

fn yCoCgToRgb(c : vec3f) -> vec3f {
    return vec3f(
        c.x + c.y - c.z,
        c.x       + c.z,
        c.x - c.y - c.z,
    );
}
`,U=`
fn tonemapInvertible(c : vec3f) -> vec3f {
    return c / (1.0 + max(max(c.r, c.g), max(c.b, 0.0)));
}

fn tonemapInvert(c : vec3f) -> vec3f {
    let m = min(max(max(c.r, c.g), max(c.b, 0.0)), 0.999);
    return c / (1.0 - m);
}
`,W=`
fn linearizeDepth(d : f32) -> f32 {
    let near = C.depthNearFar.x;
    let far = C.depthNearFar.y;
    if (!hasFlag(FLAG_PERSPECTIVE)) {
        let t = select(d, 1.0 - d, hasFlag(FLAG_REVERSED_DEPTH));
        return near + t * (far - near);
    }
    if (hasFlag(FLAG_REVERSED_DEPTH)) {
        return (far * near) / (near + d * (far - near));
    }
    return (far * near) / (far - d * (far - near));
}
`;function G(...e){let t=new Set,n=[];for(let r of e){let e=r.trim();e.length===0||t.has(e)||(t.add(e),n.push(e))}return n.join(`

`)+`
`}var K=G(V,H,U,`
@group(0) @binding(1) var inputColor : texture_2d<f32>;
@group(0) @binding(2) var dilatedMotion : texture_2d<f32>;
@group(0) @binding(3) var masks : texture_2d<f32>;
@group(0) @binding(4) var historyIn : texture_2d<f32>;
@group(0) @binding(5) var linearSampler : sampler;
@group(0) @binding(6) var historyOut : texture_storage_2d<rgba16float, write>;
@group(0) @binding(7) var locksIn : texture_2d<f32>;
@group(0) @binding(8) var locksOut : texture_storage_2d<rgba16float, write>;
@group(0) @binding(9) var exposureTex : texture_2d<f32>;
@group(0) @binding(10) var reactiveMask : texture_2d<f32>;
@group(0) @binding(11) var exposurePrevTex : texture_2d<f32>;
@group(0) @binding(12) var shadingChangeTex : texture_2d<f32>;

const PI : f32 = 3.14159265358979;
// How hard a fully-reactive pixel snaps to the current frame in the blend.
const REACTIVE_STRENGTH : f32 = 0.9;
// Variance-clip gamma: how many standard deviations of the current
// neighborhood the history may stray before being clipped.
const CLIP_GAMMA : f32 = 1.0;

//* Luminance-stability lock tuning (FSR2/3's thin-feature protection).
// A "lock" marks a stable sub-pixel luminance outlier (a wire, a fence
// picket) and shields it from the variance clip that would otherwise drag its
// bright/dark history toward the darker/brighter neighborhood — the exact
// cause of thin features dimming and shimmering under motion.
const LOCK_DECAY : f32 = 0.08;         // lifetime lost per frame when no feature present
const LOCK_GROW : f32 = 0.5;           // lifetime gained per frame while a feature is present
const LOCK_CONTRAST_LO : f32 = 0.02;   // YCoCg-Y contrast to start treating a pixel as a thin feature
const LOCK_CONTRAST_HI : f32 = 0.12;
const LOCK_PEAK_LO : f32 = 0.6;        // how many neighborhood std-devs marks an outlier
const LOCK_PEAK_HI : f32 = 2.0;
const LOCK_CLAMP_RELAX : f32 = 12.0;   // how much a full lock widens the variance AABB
const LOCK_HISTORY_BOOST : f32 = 0.7;  // how much a full lock favors history in the blend

//* Still-scene convergence relax.
// The variance AABB is built from ONE jitter phase's 3×3 taps, so on
// high-frequency content (sub-texel grid lines, moiré regions) the CONVERGED
// supersampled mean falls outside some phases' boxes — and because the blend
// stores the clipped history back, the buffer is re-snapped to each phase's
// box forever: the still image never stops churning no matter how small alpha
// gets (measured on Q1: disabling the clip drops the same-phase frame diff
// from 0.18 to 0.005). Where rectification has nothing legitimate to catch —
// no motion, converged history, no disocclusion/shading-change/reactivity —
// widen the box so the converged mean survives; any of those signals returns
// the pixel to full rectification. This is the locks mechanism generalized
// (softly, ×9 vs the locks' ×13) from thin features to everywhere.
// Q1-measured (consecutive / same-phase diff): no relax 0.116/0.038 at ×4,
// 0.112/0.018 at ×8, rectification fully off 0.109/0.005.
const STILL_CLAMP_RELAX : f32 = 8.0;   // box widening at full stillness + convergence
const STILL_MOTION_LO : f32 = 0.05;    // render-texel motion where the relax starts fading
const STILL_MOTION_HI : f32 = 0.5;     // ...and where it is fully off

//* Shading-change aging (FSR2/3's "luminance instability").
// The detection itself lives in the dedicated signed-difference pyramid pass
// (shadingChange.ts) — a coarse-mip signal that fires on coherent regional luma
// changes and cancels alias flicker. Where it fires, history is aged so the
// surface re-converges to its new shading instead of ghosting the old.
const SHADING_AGE : f32 = 0.75;        // max fraction of accumulation dropped on a full change

// Lanczos2 kernel (the same window FSR2 uses for its upsample taps).
fn lanczos2(x : f32) -> f32 {
    let ax = abs(x);
    if (ax < 1.0e-4) { return 1.0; }
    if (ax >= 2.0) { return 0.0; }
    let px = PI * ax;
    return 2.0 * sin(px) * sin(px * 0.5) / (px * px);
}

// Catmull-Rom history sampling via 5 bilinear fetches (Jimenez SIGGRAPH'16).
// Bicubic keeps reprojected history crisp where bilinear would smear it.
fn sampleHistoryCatmullRom(uv : vec2f) -> vec4f {
    let samplePos = uv * C.displaySize;
    let texPos1 = floor(samplePos - 0.5) + 0.5;
    let f = samplePos - texPos1;

    let w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
    let w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
    let w2 = f * (0.5 + f * (2.0 - 1.5 * f));
    let w3 = f * f * (-0.5 + 0.5 * f);
    let w12 = w1 + w2;
    let offset12 = w2 / w12;

    let texPos0 = (texPos1 - 1.0) * C.displaySizeInv;
    let texPos3 = (texPos1 + 2.0) * C.displaySizeInv;
    let texPos12 = (texPos1 + offset12) * C.displaySizeInv;

    var result =
        textureSampleLevel(historyIn, linearSampler, vec2f(texPos0.x, texPos12.y), 0.0) * (w0.x * w12.y) +
        textureSampleLevel(historyIn, linearSampler, vec2f(texPos12.x, texPos0.y), 0.0) * (w12.x * w0.y) +
        textureSampleLevel(historyIn, linearSampler, texPos12, 0.0) * (w12.x * w12.y) +
        textureSampleLevel(historyIn, linearSampler, vec2f(texPos3.x, texPos12.y), 0.0) * (w3.x * w12.y) +
        textureSampleLevel(historyIn, linearSampler, vec2f(texPos12.x, texPos3.y), 0.0) * (w12.x * w3.y);
    // Corner taps are dropped, so renormalize by the weight actually used.
    let wSum = w0.x * w12.y + w12.x * w0.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y;
    result = result / wSum;
    return max(result, vec4f(0.0));
}

// Clips a color toward the AABB center (Playdead's variance clipping) —
// gentler than a hard clamp, no hue snapping at box corners.
fn clipToAABB(center : vec3f, extents : vec3f, color : vec3f) -> vec3f {
    let dir = color - center;
    let scale = extents / max(abs(dir), vec3f(1.0e-6));
    let t = min(1.0, min(scale.x, min(scale.y, scale.z)));
    return center + dir * t;
}

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.displaySize)) { return; }

    let uv = (vec2f(gid.xy) + 0.5) * C.displaySizeInv;
    let renderCoord = clamp(vec2i(uv * C.renderSize), vec2i(0), vec2i(C.renderSize) - 1);
    let motion = textureLoad(dilatedMotion, renderCoord, 0).xy;
    let disocclusion = textureLoad(masks, renderCoord, 0).r;
    // Pre-exposure for this frame (auto or manual) — divided back out at output.
    // .b carries the app's host pre-exposure (1.0 when none is supplied).
    let frameInfo = textureLoad(exposureTex, vec2i(0), 0);
    let exposure = frameInfo.r;
    // Reactive mask: pixels the caller flags (particles, transparents) should
    // lean on the current frame instead of ghosting through history.
    var reactivity = 0.0;
    if (hasFlag(FLAG_REACTIVE)) {
        let rdim = vec2i(textureDimensions(reactiveMask));
        reactivity = clamp(textureLoad(reactiveMask, clamp(renderCoord, vec2i(0), rdim - 1), 0).r, 0.0, 1.0);
    }

    //* Current Frame Upsample (jitter-aware Lanczos2)
    // srcPos is the display pixel in render texel-index space, shifted by
    // the jitter so distances are measured to where samples actually landed.
    let srcPos = uv * C.renderSize - 0.5 - C.jitter;
    let baseTexel = vec2i(round(srcPos));
    let maxCoord = vec2i(C.renderSize) - 1;

    var colorSum = vec3f(0.0);
    var alphaSum = 0.0;
    var weightSum = 0.0;
    var m1 = vec3f(0.0); // YCoCg first moment
    var m2 = vec3f(0.0); // YCoCg second moment
    var boxMin = vec3f(1.0e5);
    var boxMax = vec3f(-1.0e5);
    var alphaMin = 1.0e5;
    var alphaMax = -1.0e5;

    for (var y = -1; y <= 1; y++) {
        for (var x = -1; x <= 1; x++) {
            let coord = clamp(baseTexel + vec2i(x, y), vec2i(0), maxCoord);
            let d = srcPos - vec2f(coord);
            let w = lanczos2(d.x) * lanczos2(d.y);
            let src = textureLoad(inputColor, coord, 0);
            let c = tonemapInvertible(src.rgb * exposure);
            colorSum += c * w;
            // Alpha takes the same weights but none of the conditioning — it is
            // already bounded, and tonemapping a coverage value is meaningless.
            alphaSum += src.a * w;
            weightSum += w;

            let ycc = rgbToYCoCg(c);
            m1 += ycc;
            m2 += ycc * ycc;
            boxMin = min(boxMin, ycc);
            boxMax = max(boxMax, ycc);
            alphaMin = min(alphaMin, src.a);
            alphaMax = max(alphaMax, src.a);
        }
    }

    // Lanczos lobes go negative — dering by clamping into the local box.
    var current = yCoCgToRgb(clamp(
        rgbToYCoCg(colorSum / max(weightSum, 1.0e-4)),
        boxMin, boxMax,
    ));
    let currentAlpha = clamp(alphaSum / max(weightSum, 1.0e-4), alphaMin, alphaMax);

    // Confidence in the current sample: 1 when a jittered sample landed on
    // this display pixel, lower when we're interpolating between samples.
    let sampleDist = length(srcPos - vec2f(baseTexel));
    let confidence = clamp(1.0 - sampleDist, 0.25, 1.0);

    //* History Reprojection
    let prevUV = uv - motion;
    let offscreen = any(prevUV < vec2f(0.0)) || any(prevUV > vec2f(1.0));

    if (hasFlag(FLAG_RESET) || offscreen) {
        textureStore(historyOut, gid.xy, vec4f(current, 1.0 / C.maxAccumulation));
        textureStore(locksOut, gid.xy, vec4f(0.0, 0.0, 0.0, currentAlpha));
        return;
    }

    var history = sampleHistoryCatmullRom(prevUV);

    //* Host Pre-Exposure Delta (FSR3's DeltaPreExposure)
    // If the app changed the pre-exposure baked into its render since last
    // frame, the reprojected history is in the old brightness domain and would
    // read as a full-screen shading change — ratio-correct it in linear space.
    // Without a preExposureTexture input both texels publish 1.0 and this is
    // skipped, leaving the pass bit-identical. Conditioning exposure is
    // deliberately not corrected here: it adapts smoothly by design.
    let hostPrev = textureLoad(exposurePrevTex, vec2i(0), 0).b;
    var hostRatio = 1.0;
    if (hostPrev > 1.0e-4 && frameInfo.b > 1.0e-4) { hostRatio = frameInfo.b / hostPrev; }
    if (abs(hostRatio - 1.0) > 1.0e-3) {
        history = vec4f(tonemapInvertible(tonemapInvert(history.rgb) * hostRatio), history.a);
    }

    var sampleCount = history.a * C.maxAccumulation;

    //* Neighborhood Statistics (YCoCg)
    let mean = m1 / 9.0;
    let variance = max(m2 / 9.0 - mean * mean, vec3f(0.0));
    let curY = rgbToYCoCg(current).x;
    let contrast = boxMax.x - boxMin.x;

    //* Shading Change (from the signed-difference pyramid pass)
    // Half-render-resolution response in [0,1]; a zero dummy is bound when the
    // detector is disabled.
    var shadingChange = 0.0;
    if (hasFlag(FLAG_SHADING_CHANGE)) {
        let scDim = vec2i(textureDimensions(shadingChangeTex));
        let scCoord = clamp(renderCoord / 2, vec2i(0), scDim - 1);
        shadingChange = clamp(textureLoad(shadingChangeTex, scCoord, 0).r, 0.0, 1.0);
    }

    //* Luminance-Stability Lock
    // Detect a thin feature (a luminance outlier vs the neighborhood) that is
    // temporally stable, and grow a lock on it; the lock then shields the
    // feature from rectification below. Locks reproject through motion just
    // like the color history.
    //
    // The fetch is hoisted out of the branch because the alpha history shares
    // it (locks .a); with locks on — the default — that costs nothing new.
    let lockPrev = textureSampleLevel(locksIn, linearSampler, prevUV, 0.0);
    var lockLife = 0.0;
    var lockedLuma = curY;
    if (hasFlag(FLAG_LOCKS)) {
        // Thin feature = a luminance outlier vs its neighborhood with real
        // local contrast. Creation does NOT require frame-to-frame stability
        // (thin features alias under motion); instability is what breaks it.
        let peakiness = abs(curY - mean.x) / max(sqrt(variance.x), 1.0e-3);
        let featureStrength =
            smoothstep(LOCK_PEAK_LO, LOCK_PEAK_HI, peakiness) *
            smoothstep(LOCK_CONTRAST_LO, LOCK_CONTRAST_HI, contrast);

        lockedLuma = select(lockPrev.g, curY, lockPrev.r < 0.05);
        // Grow the lock while a feature is present, decay it otherwise.
        lockLife = lockPrev.r + select(-LOCK_DECAY, LOCK_GROW * featureStrength, featureStrength > 0.1);
        // Break on disocclusion or a shading change measured against the lock's
        // OWN tracked luma — not the neighborhood-mean detector, which on a thin
        // bright feature always disagrees with the (background-dominated) mean
        // and would break every lock. The mean-based detector only ages
        // non-locked history below.
        let lockShading = smoothstep(max(contrast, 1.0e-3), max(contrast, 1.0e-3) * 2.0, abs(curY - lockedLuma));
        lockLife = clamp(lockLife * (1.0 - disocclusion) * (1.0 - lockShading), 0.0, 1.0);
        // Reactive pixels (particles/transparents) are not stable thin features
        // to protect — don't let them form locks.
        lockLife = lockLife * (1.0 - reactivity);
    }

    //* History Rectification
    // Variance AABB of the current neighborhood in YCoCg; clip history into
    // it so shading changes cannot ghost. A lock widens the box so a protected
    // thin feature keeps its accumulated value instead of being pulled toward
    // the (darker/brighter) neighborhood mean.
    let motionTexels = length(motion * C.renderSize);
    let stillRelax = STILL_CLAMP_RELAX *
        (1.0 - smoothstep(STILL_MOTION_LO, STILL_MOTION_HI, motionTexels)) *
        clamp(sampleCount / C.maxAccumulation, 0.0, 1.0) *
        (1.0 - disocclusion) * (1.0 - shadingChange) * (1.0 - reactivity);
    let extents = sqrt(variance) * CLIP_GAMMA *
        (1.0 + lockLife * LOCK_CLAMP_RELAX + stillRelax);
    let historyYcc = rgbToYCoCg(history.rgb);
    let clippedYcc = clipToAABB(mean, extents, historyYcc);
    let rectifiedHistory = yCoCgToRgb(clippedYcc);

    // Disocclusion discards history outright. Deliberately NO aging by clip
    // magnitude (an earlier form aged by clipAmount): the neighborhood box is
    // built from the current jitter phase's taps, so at any contrasty edge the
    // CONVERGED history sits outside some phases' boxes and a clip-driven age
    // makes convergence unreachable — sample count saturates at a low
    // equilibrium and the still-scene output shimmers forever (consumer
    // report 3's rolling accumulation age). Stale shading is already handled
    // by the clip itself plus the shading-change detector's SHADING_AGE path;
    // this matches FSR2, which never ages history on rectification strength.
    sampleCount *= (1.0 - disocclusion);
    // A detected shading change ages history so the new shading converges fast;
    // a lock protects its thin feature from this (aliasing there is not a change).
    sampleCount *= (1.0 - SHADING_AGE * shadingChange * (1.0 - lockLife));
    // Reactive pixels keep almost no history so fast transparent motion doesn't
    // smear a trail behind it.
    sampleCount *= (1.0 - REACTIVE_STRENGTH * reactivity);

    //* Blend — locked features lean on the accumulated history so sub-pixel
    //* detail persists under motion instead of dimming.
    let newCount = min(sampleCount + 1.0, C.maxAccumulation);
    let baseAlpha = clamp(confidence / newCount, 1.0 / C.maxAccumulation, 1.0);
    var alpha = max(baseAlpha * (1.0 - LOCK_HISTORY_BOOST * lockLife), 1.0 / (C.maxAccumulation * 2.0));
    // Snap reactive pixels toward the current frame regardless of accumulation.
    alpha = mix(alpha, 1.0, REACTIVE_STRENGTH * reactivity);
    let result = mix(rectifiedHistory, current, alpha);

    //* Alpha Resolve
    // Alpha gets the color blend weight, so a coverage edge converges on the
    // same schedule as the color it belongs to. Its rectification is the local
    // 3x3 alpha range rather than a variance AABB: at a coverage edge the
    // jittered taps span the whole 0..1 range, so history passes untouched and
    // accumulates; on a flat region the range collapses and stale alpha cannot
    // ghost.
    // Still-scene relax, as for color: a feature thinner than a render texel
    // leaves some jitter phases with an all-0 (or all-1) 3x3, which would
    // re-snap the converged coverage every cycle. Where the color box is
    // widened because rectification has nothing legitimate to catch (still,
    // converged, no disocclusion / shading change / reactivity), the alpha
    // history passes unclamped; any of those signals restores the clamp.
    // The max() keeps this defined when the relax is tuned to 0 (stillRelax
    // is then 0 too, so the clamp stays hard); for any positive constant it
    // folds to the constant itself.
    let alphaRelax = stillRelax / max(STILL_CLAMP_RELAX, 1.0e-6);
    let rectifiedAlpha = mix(clamp(lockPrev.a, alphaMin, alphaMax), lockPrev.a, alphaRelax);
    let resultAlpha = clamp(mix(rectifiedAlpha, currentAlpha, alpha), 0.0, 1.0);

    textureStore(historyOut, gid.xy, vec4f(result, newCount / C.maxAccumulation));
    // b = shading-change factor (for the debug view); a = resolved alpha.
    textureStore(locksOut, gid.xy, vec4f(lockLife, lockedLuma, shadingChange, resultAlpha));
}
`),q=G(V,U,`
@group(0) @binding(1) var inputColor : texture_2d<f32>;
@group(0) @binding(2) var linearSampler : sampler;
@group(0) @binding(3) var exposureTex : texture_2d<f32>;
@group(0) @binding(4) var outputColor : texture_storage_2d<rgba16float, write>;
@group(0) @binding(5) var alphaSource : texture_2d<f32>;

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.displaySize)) { return; }

    let uv = (vec2f(gid.xy) + 0.5) * C.displaySizeInv;
    var c = textureSampleLevel(inputColor, linearSampler, uv, 0.0).rgb;

    if (hasFlag(FLAG_INPUT_REINHARD)) {
        // Undo the pre-exposure the accumulate pass baked in before tonemapping.
        let exposure = max(textureLoad(exposureTex, vec2i(0), 0).r, 1.0e-4);
        c = tonemapInvert(c) / exposure;
    }

    let a = textureSampleLevel(alphaSource, linearSampler, uv, 0.0).a;
    textureStore(outputColor, gid.xy, vec4f(c, a));
}
`),J=G(V,H,`
@group(0) @binding(1) var dilatedMotion : texture_2d<f32>;
@group(0) @binding(2) var masks : texture_2d<f32>;
@group(0) @binding(3) var dilatedDepth : texture_2d<f32>;
@group(0) @binding(4) var historyIn : texture_2d<f32>;
@group(0) @binding(5) var locksIn : texture_2d<f32>;
@group(0) @binding(6) var exposureTex : texture_2d<f32>;
@group(0) @binding(7) var inputColor : texture_2d<f32>;
@group(0) @binding(8) var reactiveMask : texture_2d<f32>;
@group(0) @binding(9) var outputColor : texture_storage_2d<rgba16float, write>;

// Simple HSV-ish direction coloring for motion vectors.
fn motionToColor(m : vec2f) -> vec3f {
    // sqrt response so slow sub-pixel motion is still visible without the
    // fast-motion end saturating instantly (linear scaling reads as "black").
    let mag = clamp(sqrt(length(m) * 8.0), 0.0, 1.0);
    let dir = normalize(select(m, vec2f(1.0, 0.0), length(m) < 1.0e-6));
    return vec3f(0.5 + 0.5 * dir.x * mag, 0.5 + 0.5 * dir.y * mag, mag);
}

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.displaySize)) { return; }

    let uv = (vec2f(gid.xy) + 0.5) * C.displaySizeInv;
    let renderCoord = clamp(vec2i(uv * C.renderSize), vec2i(0), vec2i(C.renderSize) - 1);

    var c = vec3f(0.0);
    switch (C.debugMode) {
        case 1u: { // Motion vectors
            c = motionToColor(textureLoad(dilatedMotion, renderCoord, 0).xy);
        }
        case 2u: { // Disocclusion mask
            c = vec3f(textureLoad(masks, renderCoord, 0).r);
        }
        case 3u: { // Linear depth, log-scaled into visible range
            let d = textureLoad(dilatedDepth, renderCoord, 0).r;
            c = vec3f(clamp(log2(1.0 + d) / 8.0, 0.0, 1.0));
        }
        case 4u: { // Accumulation age
            c = vec3f(textureLoad(historyIn, vec2i(gid.xy), 0).a);
        }
        case 5u: { // Luminance-stability locks (r = lifetime)
            c = vec3f(textureLoad(locksIn, vec2i(gid.xy), 0).r);
        }
        case 6u: { // Auto-exposed scene luminance — should read near mid-grey
            let exposure = textureLoad(exposureTex, vec2i(0), 0).r;
            let l = luma(textureLoad(inputColor, renderCoord, 0).rgb) * exposure;
            c = vec3f(clamp(l, 0.0, 1.0));
        }
        case 7u: { // Shading-change factor (packed into locks.b by accumulate)
            c = vec3f(textureLoad(locksIn, vec2i(gid.xy), 0).b);
        }
        case 8u: { // Reactive mask
            let rdim = vec2i(textureDimensions(reactiveMask));
            c = vec3f(textureLoad(reactiveMask, clamp(renderCoord, vec2i(0), rdim - 1), 0).r);
        }
        default: {}
    }

    textureStore(outputColor, gid.xy, vec4f(c, 1.0));
}
`),Y=G(V,`
@group(0) @binding(1) var inputColor : texture_2d<f32>;
@group(0) @binding(2) var outputColor : texture_storage_2d<rgba16float, write>;

// Loads a render-resolution texel in the caller's color domain, alpha included.
fn easuLoad(p : vec2i) -> vec4f {
    let clamped = clamp(p, vec2i(0), vec2i(C.renderSize) - 1);
    return textureLoad(inputColor, clamped, 0);
}

// EASU operates on a green-weighted luma: L = 0.5*R + G + 0.5*B.
fn easuLuma(c : vec4f) -> f32 {
    return 0.5 * c.r + c.g + 0.5 * c.b;
}

// Gradient analysis for one of the 4 nearest texels ('c' center of a +
// pattern: a above, b left, d right, e below). Accumulates the bilinearly
// weighted edge direction and edge strength (FsrEasuSetF).
fn easuSet(
    dir : ptr<function, vec2f>, len : ptr<function, f32>,
    w : f32,
    lA : f32, lB : f32, lC : f32, lD : f32, lE : f32,
) {
    //* Horizontal Gradient
    let dc = lD - lC;
    let cb = lC - lB;
    var lenX = max(abs(dc), abs(cb));
    lenX = 1.0 / max(lenX, 1.0e-5);
    let dirX = lD - lB;
    (*dir).x += dirX * w;
    lenX = clamp(abs(dirX) * lenX, 0.0, 1.0);
    lenX *= lenX;
    *len += lenX * w;

    //* Vertical Gradient
    let ec = lE - lC;
    let ca = lC - lA;
    var lenY = max(abs(ec), abs(ca));
    lenY = 1.0 / max(lenY, 1.0e-5);
    let dirY = lE - lA;
    (*dir).y += dirY * w;
    lenY = clamp(abs(dirY) * lenY, 0.0, 1.0);
    lenY *= lenY;
    *len += lenY * w;
}

// One kernel tap: rotate the offset into edge space, apply anisotropy, then
// evaluate the polynomial Lanczos2 approximation (FsrEasuTapF).
fn easuTap(
    aC : ptr<function, vec4f>, aW : ptr<function, f32>,
    off : vec2f, dir : vec2f, len : vec2f, lob : f32, clp : f32, c : vec4f,
) {
    var v = vec2f(
        off.x * dir.x + off.y * dir.y,
        off.x * (-dir.y) + off.y * dir.x,
    );
    v *= len;
    var d2 = dot(v, v);
    d2 = min(d2, clp);
    // (25/16 * (2/5 x² - 1)² - 9/16) * (lob x² - 1)²  — base * window
    var wB = (2.0 / 5.0) * d2 - 1.0;
    var wA = lob * d2 - 1.0;
    wB *= wB;
    wA *= wA;
    wB = (25.0 / 16.0) * wB - (25.0 / 16.0 - 1.0);
    let w = wB * wA;
    *aC += c * w;
    *aW += w;
}

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.displaySize)) { return; }

    //* Source Position
    // Map the output pixel into render-texture space and split into the
    // integer base + sub-texel offset used for kernel/gradient weights.
    var pp = (vec2f(gid.xy) + 0.5) * C.renderSize * C.displaySizeInv - 0.5;
    let fp = floor(pp);
    pp -= fp;
    let ip = vec2i(fp);

    //* 12-Tap Footprint
    //    b c
    //  e f g h
    //  i j k l
    //    n o
    let cB = easuLoad(ip + vec2i(0, -1));
    let cC = easuLoad(ip + vec2i(1, -1));
    let cE = easuLoad(ip + vec2i(-1, 0));
    let cF = easuLoad(ip + vec2i(0, 0));
    let cG = easuLoad(ip + vec2i(1, 0));
    let cH = easuLoad(ip + vec2i(2, 0));
    let cI = easuLoad(ip + vec2i(-1, 1));
    let cJ = easuLoad(ip + vec2i(0, 1));
    let cK = easuLoad(ip + vec2i(1, 1));
    let cL = easuLoad(ip + vec2i(2, 1));
    let cN = easuLoad(ip + vec2i(0, 2));
    let cO = easuLoad(ip + vec2i(1, 2));

    let lB = easuLuma(cB); let lC = easuLuma(cC);
    let lE = easuLuma(cE); let lF = easuLuma(cF);
    let lG = easuLuma(cG); let lH = easuLuma(cH);
    let lI = easuLuma(cI); let lJ = easuLuma(cJ);
    let lK = easuLuma(cK); let lL = easuLuma(cL);
    let lN = easuLuma(cN); let lO = easuLuma(cO);

    //* Edge Analysis
    // Bilinear blend of the gradient analysis at the 4 nearest texels
    // (f, g, j, k), weighted by the sub-texel position.
    var dir = vec2f(0.0);
    var len = 0.0;
    easuSet(&dir, &len, (1.0 - pp.x) * (1.0 - pp.y), lB, lE, lF, lG, lJ);
    easuSet(&dir, &len, pp.x * (1.0 - pp.y), lC, lF, lG, lH, lK);
    easuSet(&dir, &len, (1.0 - pp.x) * pp.y, lF, lI, lJ, lK, lN);
    easuSet(&dir, &len, pp.x * pp.y, lG, lJ, lK, lL, lO);

    //* Kernel Shaping
    // Normalize the direction; degenerate (flat) regions fall back to axis
    // aligned with zero edge strength.
    let dir2 = dir * dir;
    var dirR = dir2.x + dir2.y;
    let zro = dirR < (1.0 / 32768.0);
    dirR = inverseSqrt(max(dirR, 1.0e-12));
    dirR = select(dirR, 1.0, zro);
    dir.x = select(dir.x, 1.0, zro);
    dir *= dirR;
    // Edge strength from {0..2} to {0..1}, shaped with a square.
    len = len * 0.5;
    len *= len;
    // Stretch the kernel along the edge: 1.0 axis-aligned up to sqrt(2)
    // on diagonals, and contract it across the edge.
    let stretch = (dir.x * dir.x + dir.y * dir.y) / max(abs(dir.x), abs(dir.y));
    let len2 = vec2f(1.0 + (stretch - 1.0) * len, 1.0 - 0.5 * len);
    // Negative lobe strength and window clipping point.
    let lob = 0.5 + ((1.0 / 4.0 - 0.04) - 0.5) * len;
    let clp = 1.0 / lob;

    //* Accumulation
    // Dering clamp uses the 4 nearest texels only.
    let min4 = min(min(cF, cG), min(cJ, cK));
    let max4 = max(max(cF, cG), max(cJ, cK));
    var aC = vec4f(0.0);
    var aW = 0.0;
    easuTap(&aC, &aW, vec2f(0.0, -1.0) - pp, dir, len2, lob, clp, cB);
    easuTap(&aC, &aW, vec2f(1.0, -1.0) - pp, dir, len2, lob, clp, cC);
    easuTap(&aC, &aW, vec2f(-1.0, 0.0) - pp, dir, len2, lob, clp, cE);
    easuTap(&aC, &aW, vec2f(0.0, 0.0) - pp, dir, len2, lob, clp, cF);
    easuTap(&aC, &aW, vec2f(1.0, 0.0) - pp, dir, len2, lob, clp, cG);
    easuTap(&aC, &aW, vec2f(2.0, 0.0) - pp, dir, len2, lob, clp, cH);
    easuTap(&aC, &aW, vec2f(-1.0, 1.0) - pp, dir, len2, lob, clp, cI);
    easuTap(&aC, &aW, vec2f(0.0, 1.0) - pp, dir, len2, lob, clp, cJ);
    easuTap(&aC, &aW, vec2f(1.0, 1.0) - pp, dir, len2, lob, clp, cK);
    easuTap(&aC, &aW, vec2f(2.0, 1.0) - pp, dir, len2, lob, clp, cL);
    easuTap(&aC, &aW, vec2f(0.0, 2.0) - pp, dir, len2, lob, clp, cN);
    easuTap(&aC, &aW, vec2f(1.0, 2.0) - pp, dir, len2, lob, clp, cO);

    let pix = min(max4, max(min4, aC / aW));
    textureStore(outputColor, gid.xy, pix);
}
`),X=G(V,`
@group(0) @binding(1) var opaqueColor : texture_2d<f32>;
@group(0) @binding(2) var finalColor : texture_2d<f32>;
@group(0) @binding(3) var reactiveOut : texture_storage_2d<rgba8unorm, write>;
@group(0) @binding(4) var incomingReactive : texture_2d<f32>;

// Below this per-channel difference the pixel is treated as unchanged (opaque);
// above it, scaled up to a cap so a faint transparent still reacts meaningfully.
const REACTIVE_THRESHOLD : f32 = 0.04;
const REACTIVE_SCALE : f32 = 2.0;
const REACTIVE_MAX : f32 = 0.9;

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.renderSize)) { return; }
    let p = vec2i(gid.xy);
    let o = textureLoad(opaqueColor, p, 0).rgb;
    let f = textureLoad(finalColor, p, 0).rgb;
    let d = abs(f - o);
    let diff = max(d.r, max(d.g, d.b));
    let generated = clamp((diff - REACTIVE_THRESHOLD) * REACTIVE_SCALE, 0.0, REACTIVE_MAX);
    // Merge, don't overwrite: the strongest reactivity claim wins. The dummy
    // is 1×1 — clamp the load so any render-res incoming mask reads per-texel
    // while the dummy reads its lone zero everywhere.
    let incomingSize = vec2i(textureDimensions(incomingReactive));
    let incoming = textureLoad(incomingReactive, min(p, incomingSize - 1), 0).r;
    let reactive = max(generated, clamp(incoming, 0.0, 1.0));
    textureStore(reactiveOut, p, vec4f(reactive, 0.0, 0.0, 1.0));
}
`),Z=G(V,H,`
@group(0) @binding(1) var inputColor : texture_2d<f32>;
@group(0) @binding(2) var linearSampler : sampler;
@group(0) @binding(3) var prevExposure : texture_2d<f32>;
@group(0) @binding(4) var exposureOut : texture_storage_2d<rgba16float, write>;
@group(0) @binding(5) var externalExposure : texture_2d<f32>;
@group(0) @binding(6) var hostPreExposure : texture_2d<f32>;

// 32×32 = 1024 bilinear taps across the whole frame — a coarse but stable
// average for exposure (each tap already averages 4 texels).
const EXPOSURE_TAPS : u32 = 32u;
// Middle-grey target: the exposure maps average scene luma to this.
const EXPOSURE_KEY : f32 = 0.18;
// Clamp so a pitch-black or fully blown-out frame can't drive exposure to
// infinity/zero and destabilize the accumulation it is meant to steady.
const EXPOSURE_MIN : f32 = 0.02;
const EXPOSURE_MAX : f32 = 80.0;
// Eye-adaptation rate (per second) toward the target exposure.
const ADAPT_SPEED : f32 = 2.5;

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.displaySize)) { return; }
    // Single-thread reduction — the other 63 lanes of the lone workgroup idle.
    if (any(gid.xy != vec2u(0u))) { return; }

    // Geometric mean of luminance (average in log space) resists a few bright
    // pixels dragging the whole exposure, matching FSR2's log-average.
    var logSum = 0.0;
    for (var y = 0u; y < EXPOSURE_TAPS; y = y + 1u) {
        for (var x = 0u; x < EXPOSURE_TAPS; x = x + 1u) {
            let uv = (vec2f(f32(x), f32(y)) + 0.5) / f32(EXPOSURE_TAPS);
            let c = textureSampleLevel(inputColor, linearSampler, uv, 0.0).rgb;
            logSum = logSum + log2(max(luma(c), 1.0e-4));
        }
    }
    // Meter host-invariantly (FSR2 divides pre-exposure out of every input
    // load): the app already metered what it baked in, so a host pre-exposure
    // step must not send auto-exposure re-adapting — that multi-frame
    // conditioning drift would desynchronize history from the current frame
    // and read as a full-screen shading change.
    let hostRaw = textureLoad(hostPreExposure, vec2i(0), 0).r;
    let host = select(1.0, hostRaw, hostRaw > 0.0);
    let avgLum = exp2(logSum / f32(EXPOSURE_TAPS * EXPOSURE_TAPS)) / host;

    let targetExposure = clamp(EXPOSURE_KEY / max(avgLum, 1.0e-4), EXPOSURE_MIN, EXPOSURE_MAX);

    // Ease toward the target for eye-adaptation; snap on reset so a stale value
    // doesn't slowly fade in after a camera cut / resize.
    let prev = textureLoad(prevExposure, vec2i(0), 0).r;
    var exposure = targetExposure;
    if (!hasFlag(FLAG_RESET) && prev > 0.0) {
        let rate = clamp(1.0 - exp2(-C.deltaTime * ADAPT_SPEED), 0.0, 1.0);
        exposure = prev + (targetExposure - prev) * rate;
    }

    // Manual override: when auto-exposure is off, publish the fixed setting so
    // downstream passes read exposure from one place regardless of mode.
    exposure = select(C.exposure, exposure, hasFlag(FLAG_AUTO_EXPOSURE));

    // App-supplied exposure wins over both: a pipeline that already computes
    // exposure (its own metering pass) feeds it here, and every downstream
    // pass keeps reading this one 1×1 value. avgLum stays our own measurement
    // so the shading-change detector still has a neighbourhood reference.
    let ext = textureLoad(externalExposure, vec2i(0), 0).r;
    exposure = select(exposure, ext, hasFlag(FLAG_EXTERNAL_EXPOSURE));

    // Host pre-exposure rides along in .b: 0 (the dummy) means "not supplied"
    // and publishes as 1.0 so the accumulate-side ratio correction is inert.
    textureStore(exposureOut, vec2i(0), vec4f(exposure, avgLum, host, 0.0));
}
`);function Q(e,t=!1){return G(V,U,`
@group(0) @binding(1) var inputColor : texture_2d<f32>;
@group(0) @binding(2) var exposureTex : texture_2d<f32>;
@group(0) @binding(3) var outputColor : texture_storage_2d<rgba16float, write>;
@group(0) @binding(4) var alphaSource : texture_2d<f32>;

// Maximum sharpening lobe magnitude — set so a single tap cannot exceed the
// local contrast ring (0.25 - 1/16 in the reference).
const RCAS_LIMIT : f32 = 0.25 - (1.0 / 16.0);
${t?`
// Loads a display-resolution texel as-is: conditioned tonemap-space history on
// the temporal path, the caller's linear domain on the spatial path (main
// conditions those taps itself).
fn rcasLoad(p : vec2i) -> vec3f {
    let clamped = clamp(p, vec2i(0), vec2i(C.displaySize) - 1);
    return textureLoad(inputColor, clamped, 0).rgb;
}`:`
// Loads a display-resolution texel in the caller's linear/HDR domain.
fn rcasLoad(p : vec2i) -> vec3f {
    let clamped = clamp(p, vec2i(0), vec2i(C.displaySize) - 1);
    let c = textureLoad(inputColor, clamped, 0).rgb;
    if (hasFlag(FLAG_INPUT_REINHARD)) {
        // Undo the pre-exposure the accumulate pass baked in before tonemapping.
        let exposure = max(textureLoad(exposureTex, vec2i(0), 0).r, 1.0e-4);
        return tonemapInvert(c) / exposure;
    }
    return c;
}`}

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.displaySize)) { return; }
    let sp = vec2i(gid.xy);

    //* Cross Neighborhood
    //   b
    // d e f
    //   h
${t?`    let bIn = rcasLoad(sp + vec2i(0, -1));
    let dIn = rcasLoad(sp + vec2i(-1, 0));
    let eIn = rcasLoad(sp);
    let fIn = rcasLoad(sp + vec2i(1, 0));
    let hIn = rcasLoad(sp + vec2i(0, 1));
    // The limiter below assumes [0,1]. Accumulate history already arrives
    // conditioned; the spatial path's linear/HDR taps get the same invertible
    // tonemap here, so both paths sharpen in one bounded space. A uniform
    // branch, not select(), so the temporal path pays nothing for it.
    var b = bIn;
    var d = dIn;
    var e = eIn;
    var f = fIn;
    var h = hIn;
    if (!hasFlag(FLAG_INPUT_REINHARD)) {
        b = tonemapInvertible(bIn);
        d = tonemapInvertible(dIn);
        e = tonemapInvertible(eIn);
        f = tonemapInvertible(fIn);
        h = tonemapInvertible(hIn);
    }`:`    let b = rcasLoad(sp + vec2i(0, -1));
    let d = rcasLoad(sp + vec2i(-1, 0));
    let e = rcasLoad(sp);
    let f = rcasLoad(sp + vec2i(1, 0));
    let h = rcasLoad(sp + vec2i(0, 1));`}
${e?`
    // FSR's inexpensive luma is scaled by two; the scale cancels in ratios.
    let bL = 0.5 * b.r + b.g + 0.5 * b.b;
    let dL = 0.5 * d.r + d.g + 0.5 * d.b;
    let eL = 0.5 * e.r + e.g + 0.5 * e.b;
    let fL = 0.5 * f.r + f.g + 0.5 * f.b;
    let hL = 0.5 * h.r + h.g + 0.5 * h.b;
`:``}

    //* Sharpening Lobe
    // Min/max ring per channel bounds how strong the negative lobe may be
    // before the output would exceed local contrast.
    let mn4 = min(min(b, d), min(f, h));
    let mx4 = max(max(b, d), max(f, h));
${e?`
    let lowerLimiterMultiplier = clamp(
        eL / min(min(bL, dL), min(fL, hL)),
        0.0,
        1.0
    );
`:``}
    let hitMin = mn4 / (4.0 * mx4)${e?` * lowerLimiterMultiplier`:``};
    let hitMax = (vec3f(1.0) - mx4) / (4.0 * mn4 - 4.0);
    let lobeRGB = max(-hitMin, hitMax);
    // C.sharpness 1 -> 0 attenuation stops (sharpest), 0 -> 2 stops.
    let peak = exp2(-2.0 * (1.0 - C.sharpness));
    var lobe = max(-RCAS_LIMIT, min(max(lobeRGB.r, max(lobeRGB.g, lobeRGB.b)), 0.0)) * peak;

    //* Denoise (FSR1's FSR_RCAS_DENOISE)
    // A lone luma outlier vs its cross-neighborhood, normalized by the local
    // range, reads as noise; attenuate the lobe there (up to 50%) so RCAS
    // doesn't amplify grain from noisy inputs (e.g. reduced-res SSR/GI).
    if (hasFlag(FLAG_RCAS_DENOISE)) {
${e?`
        let mn = min(min(min(bL, dL), eL), min(fL, hL));
        let mx = max(max(max(bL, dL), eL), max(fL, hL));
        var nz = 0.25 * (bL + dL + fL + hL) - eL;
        nz = clamp(abs(nz) / max(mx - mn, 1.0e-4), 0.0, 1.0);
        lobe *= 1.0 - 0.5 * nz;
`:`
        let mn = min(min(b.g, d.g), min(f.g, h.g));
        let mx = max(max(b.g, d.g), max(f.g, h.g));
        var nz = 0.25 * (b.g + d.g + f.g + h.g) - e.g;
        nz = clamp(abs(nz) / max(mx - mn, 1.0e-4), 0.0, 1.0);
        lobe *= 1.0 - 0.5 * nz;
`}
    }

    //* Resolve
    let rcpL = 1.0 / (4.0 * lobe + 1.0);
${t?`
    var pix = (lobe * b + lobe * d + lobe * h + lobe * f + e) * rcpL;
    if (hasFlag(FLAG_INPUT_REINHARD)) {
        // Undo the accumulate conditioning once on the sharpened result: invert
        // the tonemap, then divide out the baked-in pre-exposure.
        let exposure = max(textureLoad(exposureTex, vec2i(0), 0).r, 1.0e-4);
        pix = tonemapInvert(max(pix, vec3f(0.0))) / exposure;
    } else {
        // Spatial: invert the tap conditioning once. Unlike accumulate history,
        // this input has no pre-exposure bounding it, so two guards:
        // - anchor on the exact linear center — an unsharpened pixel passes
        //   through bit-exact, and values beyond tonemapInvert's clamp
        //   (linear ~1000) are not flattened to it;
        // - cap at linear RCAS's own maximum gain for this sharpness. An
        //   isolated peak overshoots the conditioned range, and inverting that
        //   multiplies it up to ~1000x (a lone 0.5 on near-black became 1303
        //   at sharpness 1 in GPU probes).
        let maxIn = max(max(max(bIn, dIn), max(fIn, hIn)), max(eIn, vec3f(0.0)));
        let maxGain = 1.0 / (1.0 - 4.0 * RCAS_LIMIT * peak);
        pix = clamp(
            eIn + tonemapInvert(max(pix, vec3f(0.0))) - tonemapInvert(e),
            vec3f(0.0),
            maxIn * maxGain
        );
    }`:`
    let pix = (lobe * b + lobe * d + lobe * h + lobe * f + e) * rcpL;`}

    textureStore(outputColor, gid.xy, vec4f(pix, textureLoad(alphaSource, sp, 0).a));
}
`)}function $(e){let t=Q(!0);return e===`hoisted`?t.replace(`fn rcasLoad(p : vec2i) -> vec3f {
    let clamped = clamp(p, vec2i(0), vec2i(C.displaySize) - 1);
    let c = textureLoad(inputColor, clamped, 0).rgb;
    if (hasFlag(FLAG_INPUT_REINHARD)) {
        // Undo the pre-exposure the accumulate pass baked in before tonemapping.
        let exposure = max(textureLoad(exposureTex, vec2i(0), 0).r, 1.0e-4);
        return tonemapInvert(c) / exposure;
    }
    return c;
}`,`fn rcasLoad(p : vec2i, rcpExposure : f32) -> vec3f {
    let clamped = clamp(p, vec2i(0), vec2i(C.displaySize) - 1);
    let c = textureLoad(inputColor, clamped, 0).rgb;
    if (hasFlag(FLAG_INPUT_REINHARD)) {
        return tonemapInvert(c) * rcpExposure;
    }
    return c;
}`).replace(`    let sp = vec2i(gid.xy);`,`    let sp = vec2i(gid.xy);
    // Undo the pre-exposure the accumulate pass baked in — once, not per tap.
    var rcpExposure = 1.0;
    if (hasFlag(FLAG_INPUT_REINHARD)) {
        rcpExposure = 1.0 / max(textureLoad(exposureTex, vec2i(0), 0).r, 1.0e-4);
    }`).replace(/rcasLoad\(sp( \+ vec2i\(-?\d, -?\d\))?\)/g,e=>e.replace(/\)$/,`, rcpExposure)`)):t.replace(`fn rcasLoad(p : vec2i) -> vec3f {
    let clamped = clamp(p, vec2i(0), vec2i(C.displaySize) - 1);
    let c = textureLoad(inputColor, clamped, 0).rgb;
    if (hasFlag(FLAG_INPUT_REINHARD)) {
        // Undo the pre-exposure the accumulate pass baked in before tonemapping.
        let exposure = max(textureLoad(exposureTex, vec2i(0), 0).r, 1.0e-4);
        return tonemapInvert(c) / exposure;
    }
    return c;
}`,`fn rcasLoad(p : vec2i) -> vec3f {
    let clamped = clamp(p, vec2i(0), vec2i(C.displaySize) - 1);
    return textureLoad(inputColor, clamped, 0).rgb;
}`).replace(`    let pix = (lobe * b + lobe * d + lobe * h + lobe * f + e) * rcpL;

    textureStore(outputColor, gid.xy, vec4f(pix, textureLoad(alphaSource, sp, 0).a));`,`    var pix = (lobe * b + lobe * d + lobe * h + lobe * f + e) * rcpL;
    if (hasFlag(FLAG_INPUT_REINHARD)) {
        // Undo the conditioning once on the sharpened result instead of per tap.
        let exposure = max(textureLoad(exposureTex, vec2i(0), 0).r, 1.0e-4);
        pix = tonemapInvert(max(pix, vec3f(0.0))) / exposure;
    }

    textureStore(outputColor, gid.xy, vec4f(pix, textureLoad(alphaSource, sp, 0).a));`)}Q(!1),Q(!0);var te=Q(!0,!0);$(`hoisted`),$(`tonemap-space`);var ne=G(V,W,`
@group(0) @binding(1) var sceneDepth : texture_depth_2d;
@group(0) @binding(2) var sceneVelocity : texture_2d<f32>;
@group(0) @binding(3) var previousDepth : texture_2d<f32>;
@group(0) @binding(4) var dilatedDepth : texture_storage_2d<r32float, write>;
@group(0) @binding(5) var dilatedMotion : texture_storage_2d<rgba16float, write>;
@group(0) @binding(6) var maskOutput : texture_storage_2d<rgba8unorm, write>;

// AMD's separation tolerance (ffx_fsr2_depth_clip.h): the minimum view-depth
// gap that reads as a different surface scales with viewport resolution and
// scene depth, absorbing depth-buffer quantization without a scene-tuned guess.
const DEPTH_SEPARATION_CONSTANT : f32 = 1.37e-5;
// Bilinear taps lighter than this cannot vote (matches the reference).
const DEPTH_TAP_WEIGHT_FLOOR : f32 = 6.1e-4;

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid : vec3u) {
    if (any(vec2f(gid.xy) >= C.renderSize)) { return; }
    let center = vec2i(gid.xy);
    let maxCoord = vec2i(C.renderSize) - 1;

    //* Nearest Depth Search (dilate)
    // With a reversed depth buffer larger values are nearer; otherwise smaller.
    let reversed = hasFlag(FLAG_REVERSED_DEPTH);
    var bestDepth = textureLoad(sceneDepth, center, 0);
    var farthestDepth = bestDepth;
    var bestCoord = center;
    for (var y = -1; y <= 1; y++) {
        for (var x = -1; x <= 1; x++) {
            if (x == 0 && y == 0) { continue; }
            let p = clamp(center + vec2i(x, y), vec2i(0), maxCoord);
            let d = textureLoad(sceneDepth, p, 0);
            // Parenthesize the comparisons: WGSL otherwise parses the
            // '<' ... '>' as a template argument list and fails to compile.
            let nearer = select((d < bestDepth), (d > bestDepth), reversed);
            if (nearer) {
                bestDepth = d;
                bestCoord = p;
            }
            let farther = select((d > farthestDepth), (d < farthestDepth), reversed);
            if (farther) { farthestDepth = d; }
        }
    }

    let curDepth = linearizeDepth(bestDepth);
    // The neighborhood's own depth relief in view units — how much the local
    // surface slopes across one texel ring. A reprojected tap can legitimately
    // land anywhere inside this relief without being a different surface.
    let localRelief = max(linearizeDepth(farthestDepth) - curDepth, 0.0);
    let uvDelta = textureLoad(sceneVelocity, bestCoord, 0).xy * C.motionScale;
    textureStore(dilatedDepth, gid.xy, vec4f(curDepth, 0.0, 0.0, 0.0));
    textureStore(dilatedMotion, gid.xy, vec4f(uvDelta, 0.0, 0.0));

    //* Depth Clip — disocclusion from the just-dilated depth + motion.
    // Derived from AMD's formulation (ffx_fsr2_depth_clip.h ComputeDepthClip,
    // via the GPU-verified candidate port): each bilinear tap of last frame's
    // dilated depth votes a confidence that its separation from the current
    // depth is within the viewport/depth-scaled tolerance. We diverge in the
    // aggregation — the best tap wins instead of a positive-separation-only
    // weighted mean — because our cross-frame compare (unlike upstream's
    // same-frame scatter) carries the previous frame's silhouette
    // quantization; see the vote comment below.
    let uv = (vec2f(gid.xy) + 0.5) * C.renderSizeInv;
    // Texel i samples the scene at i + jitter, so the previous frame's
    // equivalent position shifts by the jitter delta — without this the
    // comparison point oscillates ±½ texel with the jitter sequence, which
    // on a depth gradient reads as per-phase disocclusion flicker.
    let prevUV = uv - uvDelta + (C.jitter - C.jitterPrev) * C.renderSizeInv;
    if (any(prevUV < vec2f(0.0)) || any(prevUV > vec2f(1.0))) {
        textureStore(maskOutput, gid.xy, vec4f(1.0, 0.0, 0.0, 1.0));
        return;
    }
    let samplePosition = prevUV * C.renderSize - 0.5;
    let base = vec2i(floor(samplePosition));
    let fraction = fract(samplePosition);
    let offsets = array<vec2i, 4>(vec2i(0, 0), vec2i(1, 0), vec2i(0, 1), vec2i(1, 1));
    let weights = vec4f(
        (1.0 - fraction.x) * (1.0 - fraction.y),
        fraction.x * (1.0 - fraction.y),
        (1.0 - fraction.x) * fraction.y,
        fraction.x * fraction.y
    );
    let halfViewportWidth = length(C.renderSize * 0.5);
    var surfaceConfidence = 0.0;
    var sawValidTap = false;
    for (var index = 0; index < 4; index++) {
        let weight = weights[index];
        if (weight <= DEPTH_TAP_WEIGHT_FLOOR) { continue; }
        let p = clamp(base + offsets[index], vec2i(0), maxCoord);
        let prevDepth = textureLoad(previousDepth, p, 0).r;
        let difference = curDepth - prevDepth;
        // A tap at or behind the current surface recognizes it as visible last
        // frame — full confidence. Taps in front witness a possible occluder,
        // with confidence falling as the separation exceeds the tolerance.
        var tapConfidence = 1.0;
        if (difference > 0.0) {
            // Tolerance: the viewport/depth-scaled quantization term (reference
            // formulation), widened by the neighborhood's own relief so a
            // slope's legitimate per-texel depth change is not read as
            // separation.
            let required = max(
                DEPTH_SEPARATION_CONSTANT * halfViewportWidth * max(curDepth, prevDepth),
                localRelief,
            );
            tapConfidence = clamp(required / max(difference, 1.0e-7), 0.0, 1.0);
        }
        // MAX vote, not a weighted mean: the previous dilated-depth field is
        // quantized to texels, so its silhouette boundary lands up to a texel
        // away from this frame's — on a still scene one straddling tap then
        // reads the old occluder and, under a mean (worse: under the old
        // positive-difference-only vote, where agreeing taps carried no
        // weight), re-disoccludes every silhouette every frame — rolling
        // accumulation-age rings and permanent edge shimmer (consumer report
        // 3). If ANY footprint tap recognizes the current surface, it is the
        // same surface; a genuine disocclusion trail has every tap on the old
        // occluder and still reads ~1.
        surfaceConfidence = max(surfaceConfidence, tapConfidence);
        sawValidTap = true;
    }
    let disocclusion = select(0.0, clamp(1.0 - surfaceConfidence, 0.0, 1.0), sawValidTap);
    textureStore(maskOutput, gid.xy, vec4f(disocclusion, 0.0, 0.0, 1.0));
}
`),re=G(V,H,`
@group(0) @binding(1) var inputColor : texture_2d<f32>;
@group(0) @binding(2) var lumaHistoryIn : texture_2d<f32>;
@group(0) @binding(3) var dilatedMotion : texture_2d<f32>;
@group(0) @binding(4) var exposureTex : texture_2d<f32>;
@group(0) @binding(5) var exposurePrevTex : texture_2d<f32>;
@group(0) @binding(6) var lumaHistoryOut : texture_storage_2d<r32float, write>;
@group(0) @binding(7) var shadingChangeOut : texture_storage_2d<r32float, write>;
@group(0) @binding(8) var masks : texture_2d<f32>;

// Per-thread block state: x = current-luma sum, y = reprojected previous-luma
// sum, z = current-luma² sum (for the block's coefficient of variation).
// Luma is averaged BEFORE taking any ratio: per-texel relative differences are
// asymmetric (the darker side of any jitter/alias residue always yields the
// larger ratio), so their signed mean carries a coherent bias on
// high-frequency content — measured as a 0.07–0.10 still-scene floor.
var<workgroup> tileSums : array<vec3f, 64>;

// Per-scale base noise floors for the relative difference of block means.
// Only the 4×4 and 8×8 scales contribute to the response — this is the
// "coarse mip" of the roadmap item: 2×2 means of a thin feature still swing
// under sub-pixel jitter no matter the floor (measured as per-block speckle on
// grid intersections and silhouettes), while a genuinely changing small
// feature still moves its containing 4×4 mean.
const SHADING_FLOOR_MID : f32 = 0.08;    // 4×4 render-texel means
const SHADING_FLOOR_COARSE : f32 = 0.04; // 8×8
// Adaptive part: jitter/alias flicker of a block mean scales with the block's
// own luma contrast, so the floor grows with its coefficient of variation.
// Flat regions (cv ≈ 0) stay maximally sensitive; a checkerboard block
// (cv ≈ 1) is inherently ambiguous and defers to the variance-clip path.
const SHADING_FLOOR_CV : f32 = 0.35;

// Sums this texel's current luma, the previous frame's luma reprojected to the
// same world position (jitter-delta compensated, bilinear — r32float is not
// filterable), and current luma². Reset/offscreen texels contribute neutrally
// (prev = cur), and disoccluded texels are neutralized toward it — their
// previous luma belongs to another surface, and disocclusion already discards
// that history downstream.
fn lumaPair(coord : vec2i, currentLuma : f32, hostRatio : f32, conditioning : f32) -> vec3f {
    let neutral = vec3f(currentLuma, currentLuma, currentLuma * currentLuma);
    if (hasFlag(FLAG_RESET)) { return neutral; }
    let uv = (vec2f(coord) + 0.5) * C.renderSizeInv;
    let motion = textureLoad(dilatedMotion, coord, 0).xy;
    // Texel i samples the scene at i + jitter, so the previous frame's
    // equivalent position shifts by the jitter delta.
    let previousUv = uv - motion + (C.jitter - C.jitterPrev) * C.renderSizeInv;
    if (any(previousUv < vec2f(0.0)) || any(previousUv > vec2f(1.0))) {
        return neutral;
    }
    let pos = previousUv * C.renderSize - 0.5;
    let base = floor(pos);
    let fraction = pos - base;
    let maxCoord = vec2i(C.renderSize) - 1;
    let p00 = clamp(vec2i(base), vec2i(0), maxCoord);
    let p11 = clamp(vec2i(base) + 1, vec2i(0), maxCoord);
    let l00 = textureLoad(lumaHistoryIn, p00, 0).r;
    let l10 = textureLoad(lumaHistoryIn, vec2i(p11.x, p00.y), 0).r;
    let l01 = textureLoad(lumaHistoryIn, vec2i(p00.x, p11.y), 0).r;
    let l11 = textureLoad(lumaHistoryIn, p11, 0).r;
    let previousHostLuma = mix(mix(l00, l10, fraction.x), mix(l01, l11, fraction.x), fraction.y);
    var previousLuma = previousHostLuma * hostRatio * conditioning;
    let disocclusion = textureLoad(masks, coord, 0).r;
    previousLuma = mix(previousLuma, currentLuma, clamp(disocclusion, 0.0, 1.0));
    return vec3f(currentLuma, previousLuma, currentLuma * currentLuma);
}

// Relative difference of two block means, gated by the scale's base floor
// plus the block's own contrast-scaled flicker allowance.
fn scaleResponse(sums : vec3f, count : f32, floorBase : f32) -> f32 {
    let maximum = max(sums.x, sums.y);
    if (maximum <= 1.0e-5) { return 0.0; }
    let mean = sums.x / count;
    let variance = max(sums.z / count - mean * mean, 0.0);
    let cv = sqrt(variance) / max(mean, 1.0e-4);
    let floorValue = floorBase + SHADING_FLOOR_CV * cv;
    let relative = 1.0 - min(sums.x, sums.y) / maximum;
    return smoothstep(floorValue, floorValue * 3.0, relative);
}

@compute @workgroup_size(8, 8)
fn main(
    @builtin(global_invocation_id) gid : vec3u,
    @builtin(local_invocation_id) lid : vec3u,
    @builtin(local_invocation_index) lidx : u32,
) {
    // Hoisted once per invocation — the source-style candidate reloaded these
    // 1×1 texels inside every reduction tap, which dominated its cost.
    let frameInfo = textureLoad(exposureTex, vec2i(0), 0);
    let hostPrev = textureLoad(exposurePrevTex, vec2i(0), 0).b;
    let hostRatio = select(1.0, frameInfo.b / hostPrev, hostPrev > 1.0e-4 && frameInfo.b > 1.0e-4);
    let conditioning = max(frameInfo.r, 1.0e-4);

    //* Fine Sums + Luma History (2×2 render block per thread)
    let origin = vec2i(gid.xy) * 2;
    let maxCoord = vec2i(C.renderSize) - 1;
    var sums0 = vec3f(0.0);
    for (var y = 0; y < 2; y++) {
        for (var x = 0; x < 2; x++) {
            let coord = clamp(origin + vec2i(x, y), vec2i(0), maxCoord);
            // History stays in the caller's host domain; host + conditioning
            // are applied to both sides of the comparison only.
            let hostLuma = luma(textureLoad(inputColor, coord, 0).rgb);
            textureStore(lumaHistoryOut, origin + vec2i(x, y), vec4f(hostLuma, 0.0, 0.0, 0.0));
            sums0 += lumaPair(coord, hostLuma * conditioning, hostRatio, conditioning);
        }
    }
    tileSums[lidx] = sums0;
    workgroupBarrier();

    // Grid guards sit AFTER the barrier: every invocation must reach it
    // (uniform control flow), and out-of-range texture writes above are no-ops.
    if (any(vec2f(gid.xy) >= C.renderSize)) { return; }
    let outputSize = vec2u(textureDimensions(shadingChangeOut));
    if (any(gid.xy >= outputSize)) { return; }

    //* Coarse Sums (workgroup-local: 4×4 render per mid, 8×8 per coarse)
    let base1 = (lid.xy / 2u) * 2u;
    var sums1 = vec3f(0.0);
    for (var y = 0u; y < 2u; y++) {
        for (var x = 0u; x < 2u; x++) {
            sums1 += tileSums[(base1.y + y) * 8u + base1.x + x];
        }
    }

    let base2 = (lid.xy / 4u) * 4u;
    var sums2 = vec3f(0.0);
    for (var y = 0u; y < 4u; y++) {
        for (var x = 0u; x < 4u; x++) {
            sums2 += tileSums[(base2.y + y) * 8u + base2.x + x];
        }
    }

    //* Resolve — strongest floor-gated mean-ratio across the coarse scales.
    let response = max(
        scaleResponse(sums1, 16.0, SHADING_FLOOR_MID),
        scaleResponse(sums2, 64.0, SHADING_FLOOR_COARSE),
    );
    textureStore(shadingChangeOut, vec2i(gid.xy), vec4f(response, 0.0, 0.0, 1.0));
}
`),ie=class{constructor(e){f(this,`settings`,{sharpness:.8,rcasDenoise:!1,maxAccumulation:24,exposure:1,autoExposure:!0,lockThinFeatures:!0,detectShadingChanges:!0,debugView:D.None}),f(this,`unjitteredProjectionMatrix`,new t),f(this,`_renderer`),f(this,`_rcasShader`),f(this,`_device`),f(this,`_constants`),f(this,`_timer`),f(this,`_linearSampler`),f(this,`_blitPass`),f(this,`_easuPass`),f(this,`_rcasPass`),f(this,`_reconstructPass`),f(this,`_accumulatePass`),f(this,`_exposurePass`),f(this,`_generateReactivePass`),f(this,`_shadingChangePass`),f(this,`_debugPass`),f(this,`_path`,`temporal`),f(this,`_displayWidth`,0),f(this,`_displayHeight`,0),f(this,`_renderWidth`,0),f(this,`_renderHeight`,0),f(this,`_ratio`,1),f(this,`_jitter`),f(this,`_jitterEnabled`,!0),f(this,`_viewSnapshot`,null),f(this,`_frameIndex`,0),f(this,`_pendingReset`,!0),f(this,`_warnedMsaa`,!1),f(this,`_historyIndex`,0),f(this,`_depthIndex`,0),f(this,`_initialized`,!1),f(this,`_output`,null),f(this,`_outputGPU`,null),f(this,`_history`,null),f(this,`_locks`,null),f(this,`_dilatedDepth`,null),f(this,`_dilatedMotion`,null),f(this,`_masks`,null),f(this,`_easuOutput`,null),f(this,`_exposure`,null),f(this,`_reactiveDummy`,null),f(this,`_reactiveGenerated`,null),f(this,`_shadingLumaHistory`,null),f(this,`_shadingSignal`,null),f(this,`_guideTex`,{dilatedMotion:null,dilatedDepth:null,masks:null,reactiveGenerated:null,shadingSignal:null,exposure:null,locks:null,history:null}),f(this,`_guides`,null),f(this,`_latestDepthWrite`,0),f(this,`_latestHistoryWrite`,0),f(this,`_guidesPending`,!1),this._renderer=e.renderer,this._rcasShader=e._rcasShader??te}init(){if(this._initialized)return;let e=y(this._renderer);this._device=e,this._constants=new g(e),this._timer=new v(e),this._linearSampler=e.createSampler({label:`upscale-linear-clamp`,magFilter:`linear`,minFilter:`linear`,addressModeU:`clamp-to-edge`,addressModeV:`clamp-to-edge`}),this._blitPass=new m(e,`blit`,q),this._easuPass=new m(e,`easu`,Y),this._rcasPass=new m(e,`rcas`,this._rcasShader),this._reconstructPass=new m(e,`reconstruct`,ne),this._accumulatePass=new m(e,`accumulate`,K,{shaderKey:`baseline:accumulate`,assembledChunks:[]}),this._exposurePass=new m(e,`exposure`,Z),this._shadingChangePass=new m(e,`shading-change`,re),this._generateReactivePass=new m(e,`gen-reactive`,X),this._debugPass=new m(e,`debug`,J,{shaderKey:`baseline:debug`,assembledChunks:[]}),this._jitter=new w(this._ratio),this._initialized=!0}configure(e){if(this._initialized||this.init(),this._path=e.path??`temporal`,this._jitterEnabled=e.jitter??!0,this._displayWidth=Math.max(1,Math.floor(e.displayWidth)),this._displayHeight=Math.max(1,Math.floor(e.displayHeight)),e.renderWidth&&e.renderHeight)this._renderWidth=Math.max(1,Math.floor(e.renderWidth)),this._renderHeight=Math.max(1,Math.floor(e.renderHeight)),this._ratio=this._displayWidth/this._renderWidth;else{this._ratio=e.customUpscaleRatio??A(e.qualityMode??E.Quality);let t=k(this._displayWidth,this._displayHeight,this._ratio);this._renderWidth=t.width,this._renderHeight=t.height}this._jitter.setRatio(this._ratio),this._allocateTextures(),this.resetHistory()}get renderWidth(){return this._renderWidth}get renderHeight(){return this._renderHeight}get displayWidth(){return this._displayWidth}get displayHeight(){return this._displayHeight}get upscaleRatio(){return this._ratio}get jitterPhaseCount(){return this._jitter.phaseCount}get outputTexture(){if(!this._output)throw this._path===`guides`?Error(`@pmndrs/upscaler: the 'guides' path produces no upscaled output — consume the guides bundle instead (upscaler.guides).`):Error(`@pmndrs/upscaler: configure() must run before outputTexture is used.`);return this._output}get guides(){if(!this._guides)throw Error(`@pmndrs/upscaler: guides are only available on the temporal or guides paths, after configure().`);return this._guides}get guidesPending(){return this._guidesPending}get gpuTimings(){return this._timer.timings}resetHistory(){this._pendingReset=!0,this._jitter.reset()}beginFrame(e){if(this._restoreView(),e.updateProjectionMatrix(),this.unjitteredProjectionMatrix.copy(e.projectionMatrix),this._path!==`temporal`||!this._jitterEnabled)return;this._jitter.advance();let[t,n]=this._jitter.current;this._viewSnapshot=T(e,t,n,this._renderWidth,this._renderHeight)}endFrame(e){this._restoreView()}_restoreView(){this._viewSnapshot&&=(ee(this._viewSnapshot),null)}dispatch(e,t){if(this._path===`guides`)throw Error(`@pmndrs/upscaler: the 'guides' path has no upscale — drive it with dispatchGuides().`);if(this._guidesPending)throw Error(`@pmndrs/upscaler: a split frame is in flight — finish it with dispatchUpscale() instead of dispatch().`);if(!this._output||!this._outputGPU)throw Error(`@pmndrs/upscaler: configure() must run before dispatch().`);this._writeConstants(e,t),this._constants.upload();let n=b(this._renderer,e.color);this._checkMsaa(n,`color`);let r=this._device.createCommandEncoder({label:`upscale`});switch(this._timer.beginFrame(),this._path){case`bilinear`:this._encodeBlit(r,n.createView(),this._exposure[0].createView(),n.createView());break;case`spatial`:this._encodeSpatial(r,n);break;case`temporal`:this._encodeTemporal(r,n,e)}this._timer.resolve(r),this._device.queue.submit([r.finish()]),this._timer.readback(),this._frameIndex++,this._pendingReset=!1,this._path===`temporal`&&(this._historyIndex=1-this._historyIndex,this._depthIndex=1-this._depthIndex)}dispatchGuides(e,t){if(this._path!==`temporal`&&this._path!==`guides`)throw Error(`@pmndrs/upscaler: dispatchGuides() requires the temporal or guides path (got '${this._path}').`);if(!this._dilatedMotion)throw Error(`@pmndrs/upscaler: configure() must run before dispatchGuides().`);if(this._guidesPending)throw Error(`@pmndrs/upscaler: dispatchGuides() already ran this frame — finish with dispatchUpscale().`);this._writeConstants(e,t),this._constants.upload();let n=this._device.createCommandEncoder({label:`upscale-guides`});this._timer.beginFrame(),this._encodeGuides(n,e),this._timer.resolve(n),this._device.queue.submit([n.finish()]),this._timer.readback(),this._path===`guides`?(this._frameIndex++,this._pendingReset=!1,this._depthIndex=1-this._depthIndex):this._guidesPending=!0}dispatchUpscale(e,t){if(this._path!==`temporal`)throw Error(`@pmndrs/upscaler: dispatchUpscale() requires the temporal path (got '${this._path}').`);if(!this._guidesPending)throw Error(`@pmndrs/upscaler: call dispatchGuides() first (or use the all-in-one dispatch()).`);if(!this._output||!this._outputGPU)throw Error(`@pmndrs/upscaler: configure() must run before dispatchUpscale().`);this._writeConstants(e,t),this._constants.upload();let n=b(this._renderer,e.color);this._checkMsaa(n,`color`);let r=this._device.createCommandEncoder({label:`upscale-late`});this._timer.beginFrame(),this._encodeLate(r,n,e),this._timer.resolve(r),this._device.queue.submit([r.finish()]),this._timer.readback(),this._guidesPending=!1,this._frameIndex++,this._pendingReset=!1,this._historyIndex=1-this._historyIndex,this._depthIndex=1-this._depthIndex}dispose(){var e,t;this._destroyTextures(),(e=this._constants)==null||e.dispose(),(t=this._timer)==null||t.dispose(),this._initialized=!1}_encodeBlit(e,t,n,r){let i=this._blitPass.createBindGroup([{buffer:this._constants.buffer},t,this._linearSampler,n,this._outputView(),r]),a=e.beginComputePass({label:`upscale-blit`,timestampWrites:this._timer.passDescriptor(`blit`)});this._blitPass.dispatch(a,i,this._displayWidth,this._displayHeight),a.end()}_encodeSpatial(e,t){let n=this._easuPass.createBindGroup([{buffer:this._constants.buffer},t.createView(),this._easuOutput.createView()]),r=e.beginComputePass({label:`upscale-easu`,timestampWrites:this._timer.passDescriptor(`easu`)});this._easuPass.dispatch(r,n,this._displayWidth,this._displayHeight),r.end();let i=this._exposure[0].createView();this.settings.sharpness>0?this._encodeRcas(e,this._easuOutput.createView(),i,this._easuOutput.createView()):this._encodeBlit(e,this._easuOutput.createView(),i,this._easuOutput.createView())}_encodeTemporal(e,t,n){if(!n.depth||!n.velocity)throw Error(`@pmndrs/upscaler: the temporal path requires depth and velocity inputs.`);this._encodeGuides(e,{depth:n.depth,velocity:n.velocity}),this._encodeLate(e,t,n)}_encodeGuides(e,t){let n=b(this._renderer,t.depth),r=b(this._renderer,t.velocity);this._checkMsaa(n,`depth`),this._checkMsaa(r,`velocity`);let i=n.createView(n.format.includes(`stencil`)?{aspect:`depth-only`}:void 0),a=this._dilatedDepth[this._depthIndex],o=this._dilatedDepth[1-this._depthIndex];this._latestDepthWrite=this._depthIndex;let s=this._reconstructPass.createBindGroup([{buffer:this._constants.buffer},i,r.createView(),o.createView(),a.createView(),this._dilatedMotion.createView(),this._masks.createView()]),c=e.beginComputePass({label:`upscale-reconstruct`,timestampWrites:this._timer.passDescriptor(`reconstruct`)});this._reconstructPass.dispatch(c,s,this._renderWidth,this._renderHeight),c.end()}_encodeLate(e,t,n){let r=this._dilatedDepth[this._depthIndex],i=this._history[this._historyIndex];this._latestHistoryWrite=1-this._historyIndex;let a=this._history[1-this._historyIndex],o=this._locks[this._historyIndex],s=this._locks[1-this._historyIndex],c=this._exposure[this._historyIndex],l=this._exposure[1-this._historyIndex],u;if(n.reactiveOpaqueColor){let r=this._reactiveDummy.createView();if(n.reactive){let e=b(this._renderer,n.reactive);if(e===this._reactiveGenerated)throw Error("@pmndrs/upscaler: `reactive` must not be the generated mask itself (guides.reactive) while `reactiveOpaqueColor` is set — the generator writes that texture. Pass one of the two, not both.");r=e.createView()}let i=b(this._renderer,n.reactiveOpaqueColor),a=this._generateReactivePass.createBindGroup([{buffer:this._constants.buffer},i.createView(),t.createView(),this._reactiveGenerated.createView(),r]),o=e.beginComputePass({label:`upscale-gen-reactive`,timestampWrites:this._timer.passDescriptor(`genReactive`)});this._generateReactivePass.dispatch(o,a,this._renderWidth,this._renderHeight),o.end(),u=this._reactiveGenerated.createView()}else u=n.reactive?b(this._renderer,n.reactive).createView():this._reactiveDummy.createView();let d=n.exposureTexture?b(this._renderer,n.exposureTexture).createView():this._reactiveDummy.createView(),f=n.preExposureTexture?b(this._renderer,n.preExposureTexture).createView():this._reactiveDummy.createView(),p=this._exposurePass.createBindGroup([{buffer:this._constants.buffer},t.createView(),this._linearSampler,c.createView(),l.createView(),d,f]),m=e.beginComputePass({label:`upscale-exposure`,timestampWrites:this._timer.passDescriptor(`exposure`)});this._exposurePass.dispatch(m,p,8,8),m.end();let h=this._reactiveDummy.createView();if(this.settings.detectShadingChanges){let n=this._shadingLumaHistory[this._historyIndex],r=this._shadingLumaHistory[1-this._historyIndex],i=this._shadingChangePass.createBindGroup([{buffer:this._constants.buffer},t.createView(),n.createView(),this._dilatedMotion.createView(),l.createView(),c.createView(),r.createView(),this._shadingSignal.createView(),this._masks.createView()]),a=e.beginComputePass({label:`upscale-shading-change`,timestampWrites:this._timer.passDescriptor(`shadingChange`)});this._shadingChangePass.dispatch(a,i,Math.max(1,Math.ceil(this._renderWidth/2)),Math.max(1,Math.ceil(this._renderHeight/2))),a.end(),h=this._shadingSignal.createView()}let g=this._accumulatePass.createBindGroup([{buffer:this._constants.buffer},t.createView(),this._dilatedMotion.createView(),this._masks.createView(),i.createView(),this._linearSampler,a.createView(),o.createView(),s.createView(),l.createView(),u,c.createView(),h]),_=e.beginComputePass({label:`upscale-accumulate`,timestampWrites:this._timer.passDescriptor(`accumulate`)});if(this._accumulatePass.dispatch(_,g,this._displayWidth,this._displayHeight),_.end(),this.settings.debugView!==D.None){let n=this._debugPass.createBindGroup([{buffer:this._constants.buffer},this._dilatedMotion.createView(),this._masks.createView(),r.createView(),a.createView(),s.createView(),l.createView(),t.createView(),u,this._outputView()]),i=e.beginComputePass({label:`upscale-debug`,timestampWrites:this._timer.passDescriptor(`output`)});this._debugPass.dispatch(i,n,this._displayWidth,this._displayHeight),i.end()}else this.settings.sharpness>0?this._encodeRcas(e,a.createView(),l.createView(),s.createView()):this._encodeBlit(e,a.createView(),l.createView(),s.createView())}_encodeRcas(e,t,n,r){let i=this._rcasPass.createBindGroup([{buffer:this._constants.buffer},t,n,this._outputView(),r]),a=e.beginComputePass({label:`upscale-rcas`,timestampWrites:this._timer.passDescriptor(`rcas`)});this._rcasPass.dispatch(a,i,this._displayWidth,this._displayHeight),a.end()}_checkMsaa(e,t){this._warnedMsaa||e.sampleCount<=1||(this._warnedMsaa=!0,console.warn(`@pmndrs/upscaler: the ${t} input is multisampled (sampleCount=${e.sampleCount}). FSR does its own anti-aliasing — feed it an aliased, single-sample, jittered render with MSAA disabled. Multisampled inputs are not supported.`))}_outputView(){return this._outputGPU.createView({baseMipLevel:0,mipLevelCount:1})}_baseFlags(){let e=0;return this._pendingReset&&(e|=j),this._renderer.reversedDepthBuffer&&(e|=M),e}_writeConstants(e,t){let n=this._constants;if(n.setRenderSize(this._renderWidth,this._renderHeight),n.setDisplaySize(this._displayWidth,this._displayHeight),this._path===`temporal`&&this._jitterEnabled){let[e,t]=this._jitter.current,[r,i]=this._jitter.previous;n.setJitter(e,t,r,i)}else n.setJitter(0,0,0,0);n.setMotionScale(.5,-.5),n.setDepthNearFar(t.near,t.far),n.setSharpness(Math.min(1,Math.max(0,this.settings.sharpness))),n.setMaxAccumulation(Math.max(1,this.settings.maxAccumulation)),n.setExposure(this.settings.exposure),n.setDeltaTime(e.deltaTime??1/60),n.setFrameIndex(this._frameIndex),n.setDebugMode(this.settings.debugView);let r=this._baseFlags();e.reset&&(this._pendingReset=!0,r|=j),t.isPerspectiveCamera&&(r|=N),this._path===`temporal`&&(r|=P),this.settings.lockThinFeatures&&(r|=F),this.settings.autoExposure&&(r|=I),this.settings.detectShadingChanges&&(r|=L),(e.reactive||e.reactiveOpaqueColor)&&(r|=R),e.exposureTexture&&(r|=B),this.settings.rcasDenoise&&(r|=z),n.setFlags(r)}_createTexture(e,t,n,r){return this._device.createTexture({label:`upscale-${e}`,size:{width:t,height:n},format:r,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.STORAGE_BINDING})}_createSharedTexture(t,a,l,u){let d=new n(a,l);switch(d.name=`upscale-${t}`,d.colorSpace=``,d.generateMipmaps=!1,u){case`r32float`:d.format=c,d.type=s,d.minFilter=o,d.magFilter=o;break;case`rgba8unorm`:d.format=r,d.type=e;break;case`rgba16float`:d.format=r,d.type=i}return this._renderer.initTexture(d),{tex:d,gpu:b(this._renderer,d)}}_allocateTextures(){this._destroyTextures();let e=this._renderWidth,t=this._renderHeight,r=this._displayWidth,a=this._displayHeight,o=this._path===`guides`;if(!o){this._output=new n(r,a),this._output.name=`upscale-output`,this._output.colorSpace=``,this._output.type=i,this._output.generateMipmaps=!1,this._renderer.initTexture(this._output),this._outputGPU=b(this._renderer,this._output);let e=this._createSharedTexture(`exposure-0`,1,1,`rgba16float`),t=this._createSharedTexture(`exposure-1`,1,1,`rgba16float`);this._guideTex.exposure=[e.tex,t.tex],this._exposure=[e.gpu,t.gpu],this._reactiveDummy=this._device.createTexture({label:`upscale-reactive-dummy`,size:{width:1,height:1},format:`r8unorm`,usage:GPUTextureUsage.TEXTURE_BINDING})}if(this._path===`spatial`&&(this._easuOutput=this._createTexture(`easu-output`,r,a,`rgba16float`)),this._path===`temporal`||o){let n=this._createSharedTexture(`dilated-depth-0`,e,t,`r32float`),r=this._createSharedTexture(`dilated-depth-1`,e,t,`r32float`);this._guideTex.dilatedDepth=[n.tex,r.tex],this._dilatedDepth=[n.gpu,r.gpu];let i=this._createSharedTexture(`dilated-motion`,e,t,`rgba16float`);this._guideTex.dilatedMotion=i.tex,this._dilatedMotion=i.gpu;let a=this._createSharedTexture(`masks`,e,t,`rgba8unorm`);this._guideTex.masks=a.tex,this._masks=a.gpu,this._latestDepthWrite=this._depthIndex}if(this._path===`temporal`){let n=this._createSharedTexture(`history-0`,r,a,`rgba16float`),i=this._createSharedTexture(`history-1`,r,a,`rgba16float`);this._guideTex.history=[n.tex,i.tex],this._history=[n.gpu,i.gpu];let o=this._createSharedTexture(`locks-0`,r,a,`rgba16float`),s=this._createSharedTexture(`locks-1`,r,a,`rgba16float`);this._guideTex.locks=[o.tex,s.tex],this._locks=[o.gpu,s.gpu];let c=this._createSharedTexture(`reactive-gen`,e,t,`rgba8unorm`);this._guideTex.reactiveGenerated=c.tex,this._reactiveGenerated=c.gpu,this._latestHistoryWrite=this._historyIndex,this._shadingLumaHistory=[this._createTexture(`shading-luma-0`,e,t,`r32float`),this._createTexture(`shading-luma-1`,e,t,`r32float`)];let l=this._createSharedTexture(`shading-signal`,Math.max(1,Math.ceil(e/2)),Math.max(1,Math.ceil(t/2)),`r32float`);this._guideTex.shadingSignal=l.tex,this._shadingSignal=l.gpu}this._guides=this._path===`temporal`||o?this._buildGuides():null}_buildGuides(){let e=this;return{get dilatedMotion(){return e._guideTex.dilatedMotion},get dilatedDepth(){return e._guideTex.dilatedDepth[e._latestDepthWrite]},get previousDepth(){return e._guideTex.dilatedDepth[1-e._latestDepthWrite]},get disocclusion(){return e._guideTex.masks},get reactive(){return e._guideTex.reactiveGenerated},get shadingChange(){return e._guideTex.shadingSignal},get exposure(){return e._guideTex.exposure?.[e._latestHistoryWrite]??null},get lockStatus(){return e._guideTex.locks?.[e._latestHistoryWrite]??null},get history(){return e._guideTex.history?.[e._latestHistoryWrite]??null}}}_destroyTextures(){var e,t,n,r,i,a,o,s,c,l,u;(e=this._output)==null||e.dispose(),this._output=null,this._outputGPU=null,(t=this._easuOutput)==null||t.destroy(),this._easuOutput=null;let d=this._guideTex;(n=d.dilatedMotion)==null||n.dispose(),(r=d.masks)==null||r.dispose(),(i=d.reactiveGenerated)==null||i.dispose(),(a=d.shadingSignal)==null||a.dispose(),(o=d.dilatedDepth)==null||o.forEach(e=>e.dispose()),(s=d.exposure)==null||s.forEach(e=>e.dispose()),(c=d.locks)==null||c.forEach(e=>e.dispose()),(l=d.history)==null||l.forEach(e=>e.dispose()),this._guideTex={dilatedMotion:null,dilatedDepth:null,masks:null,reactiveGenerated:null,shadingSignal:null,exposure:null,locks:null,history:null},this._guides=null,this._guidesPending=!1,this._history=null,this._locks=null,this._dilatedDepth=null,this._dilatedMotion=null,this._masks=null,this._exposure=null,this._reactiveGenerated=null,this._shadingSignal=null,(u=this._reactiveDummy)==null||u.destroy(),this._reactiveDummy=null,this._shadingLumaHistory&&=(this._shadingLumaHistory.forEach(e=>e.destroy()),null)}};G(V,H,`
@group(0) @binding(1) var sourceTexture : texture_2d<f32>;
@group(0) @binding(2) var momentsOut : texture_storage_2d<rgba16float, write>;
@group(0) @binding(3) var coarseOut : texture_storage_2d<rgba16float, write>;

// Declared here, not in the shared constants chunk: only this standalone pass
// reads it, and touching WGSL_CONSTANTS re-fingerprints every shader.
const FLAG_MOMENTS_YCOCG : u32 = 2048u;

// Per-thread (scalar, scalar²), shared for the workgroup-local reduction.
var<workgroup> tileMoments : array<vec2f, 64>;

fn scalarOf(c : vec3f) -> f32 {
    return select(luma(c), (c.r + 2.0 * c.g + c.b) * 0.25, hasFlag(FLAG_MOMENTS_YCOCG));
}

@compute @workgroup_size(8, 8)
fn main(
    @builtin(global_invocation_id) gid : vec3u,
    @builtin(local_invocation_id) lid : vec3u,
    @builtin(local_invocation_index) lidx : u32,
) {
    let maxCoord = vec2i(C.renderSize) - 1;
    let coord = clamp(vec2i(gid.xy), vec2i(0), maxCoord);
    let s = scalarOf(textureLoad(sourceTexture, coord, 0).rgb);
    let m = vec2f(s, s * s);
    // Out-of-range stores are no-ops, so writing before the guard is safe.
    textureStore(momentsOut, vec2i(gid.xy), vec4f(m, 0.0, 0.0));
    tileMoments[lidx] = m;
    workgroupBarrier();

    // Grid guards sit AFTER the barrier: every invocation must reach it
    // (uniform control flow).
    if (any(vec2f(gid.xy) >= C.renderSize)) { return; }

    //* Coarse Level — 4×4 block means, one writer thread per block.
    if ((lid.x % 4u) != 0u || (lid.y % 4u) != 0u) { return; }
    var sum = vec2f(0.0);
    for (var y = 0u; y < 4u; y++) {
        for (var x = 0u; x < 4u; x++) {
            sum += tileMoments[(lid.y + y) * 8u + lid.x + x];
        }
    }
    let coarseCoord = vec2i(gid.xy) / 4;
    if (any(coarseCoord >= vec2i(textureDimensions(coarseOut)))) { return; }
    textureStore(coarseOut, coarseCoord, vec4f(sum / 16.0, 0.0, 0.0));
}
`);function ae(e){let t=e.OnBeforeRenderPipeline,n=e.OnAfterRenderPipeline;return typeof t!=`function`||typeof n!=`function`?null:{onBefore:t,onAfter:n}}ae(a);export{l as n,ie as t};
//# sourceMappingURL=dist-BllRCDzk.js.map
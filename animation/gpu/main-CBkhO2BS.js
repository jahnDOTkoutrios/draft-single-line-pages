import{C as e,_t as t,di as n,fi as r,yn as i}from"./ggx.wgsl-Bktqx7V8.js";import{d as a,f as o,o as s,p as c,u as l}from"./GenerateMeshBVHWorker-DK3L8Nni.js";var u=class extends s{constructor(){let n={auxTarget:i(a()).toReadOnly(),albedoTarget:i(l()).toWriteOnly(),normalTarget:i(l()).toWriteOnly(),globalId:t},r=e`
			fn compute( globalId: vec3u ) -> void {

				let dims = textureDimensions( ${n.auxTarget} );
				if ( globalId.x >= dims.x || globalId.y >= dims.y ) {

					return;

				}

				var packed: vec3u;
				for ( var layer = 0u; layer < ${3}u; layer ++ ) {

					packed[ layer ] = textureLoad( ${n.auxTarget}, globalId.xy, layer ).r;

				}

				textureStore( ${n.albedoTarget}, globalId.xy, vec4f( ${o}( packed ), 1.0 ) );
				textureStore( ${n.normalTarget}, globalId.xy, vec4f( ${c}( packed ), 1.0 ) );

			}
		`;super(r(n)),this.defineUniformAccessors(n)}},d=class extends n{get texture(){return this._texture}get complete(){return this._complete}get running(){return this._running}constructor(e={}){super();let{auxWeightsUrl:t,colorWeightsUrl:n,useAuxiliaryBuffers:r=!0}=e,{loadDenoiser:i}=e;if(e.initUNetFromURL&&(console.warn(`OIDNDenoiser: "initUNetFromURL" has been deprecated. Pass "loadDenoiser" from "oidn-webgpu" instead.`),i||=e.initUNetFromURL),(`maxTileSize`in e||`dynamicTile`in e)&&console.warn(`OIDNDenoiser: "maxTileSize" and "dynamicTile" have been removed. "oidn-webgpu" now sizes its own tiles.`),!i)throw Error(`OIDNDenoiser: "loadDenoiser" from "oidn-webgpu" must be provided.`);this.loadDenoiser=i,this.auxWeightsUrl=t,this.colorWeightsUrl=n,this.useAuxiliaryBuffers=r,this.renderer=null,this._texture=null,this._running=!1,this._complete=!1,this._abortController=null,this._requestId=0,this._failed=!1,this._unets={aux:null,color:null},this._resultPipeline=null,this._rawTexture=null,this._unpackAuxKernel=new u().setWorkgroupSize(8,8,1),this._albedoTarget=l(`Denoiser Albedo`),this._normalTarget=l(`Denoiser Normal`)}init(e){this.renderer=e}update(e,t=null){if(this._complete||this._running||this._failed)return this._texture;let n=null,r=null;return this.useAuxiliaryBuffers&&t&&(this._unpackAux(t),n=this._albedoTarget,r=this._normalTarget),this.denoise(e,n,r).catch(e=>{this._failed=!0,this.dispatchEvent({type:`error`,error:e})}),this._texture}async denoise(e,t=null,n=null){if(this._complete||this._running)return;this._running=!0;let r=!!(t&&n),i=++this._requestId,a;try{a=await this._initUNet(r)}catch(e){throw this._running=!1,e}if(i!==this._requestId||!this._running)return;let{renderer:o}=this,s=o.backend;o.initTexture(e);let{width:c,height:l}=e,u={color:{data:s.get(e).texture,width:c,height:l}};r&&(o.initTexture(t),o.initTexture(n),u.albedo={data:s.get(t).texture,width:c,height:l},u.normal={data:s.get(n).texture,width:c,height:l});let d=new AbortController;this._abortController=d;try{await a.denoise(u,{signal:d.signal,scheduling:`animation-frame`,progress:({output:e,index:t,count:n})=>{this._copyOutputToTexture(e,c,l),this.dispatchEvent({type:`progress`,progress:(t+1)/n})}})}catch(e){if(d.signal.aborted)return;throw this._running=!1,this._abortController=null,e}this._running=!1,this._complete=!0,this._abortController=null,this._disposeAuxImages()}reset(){this._abortController?.abort(),this._abortController=null,this._texture?.dispose(),this._texture=null,this._rawTexture?.destroy(),this._rawTexture=null,this._disposeAuxImages(),this._running=!1,this._complete=!1,this._failed=!1}dispose(){this.reset(),this._unpackAuxKernel.dispose();for(let e in this._unets)this._unets[e]?.then(e=>e.dispose()),this._unets[e]=null}_unpackAux(e){let{renderer:t,_unpackAuxKernel:n,_albedoTarget:r,_normalTarget:i}=this,{width:a,height:o}=e.image;r.setSize(a,o),i.setSize(a,o),n.auxTarget=e,n.albedoTarget=r,n.normalTarget=i,t.compute(n.kernel,n.getDispatchSize(a,o))}_disposeAuxImages(){this._albedoTarget.dispose(),this._normalTarget.dispose()}_initUNet(e){let t=e?`aux`:`color`;return this._unets[t]||(this._unets[t]=(async()=>{let t=this.renderer.backend.device,n=e?this.auxWeightsUrl:this.colorWeightsUrl;if(!n)throw Error(`OIDNDenoiser: no ${e?`auxWeightsUrl`:`colorWeightsUrl`} was provided.`);return this.loadDenoiser(n,{device:t,hdr:!0})})()),this._unets[t]}_copyOutputToTexture(e,t,n){let i=this.renderer.backend.device;if(!this._resultPipeline){let e=i.createShaderModule({code:`
					@group( 0 ) @binding( 0 ) var<storage, read> src : array<vec4f>;
					@group( 0 ) @binding( 1 ) var dst : texture_storage_2d<rgba16float, write>;

					@compute @workgroup_size( 8, 8 )
					fn main( @builtin( global_invocation_id ) gid : vec3u ) {

						let dims = textureDimensions( dst );
						if ( gid.x >= dims.x || gid.y >= dims.y ) {

							return;

						}

						textureStore( dst, gid.xy, src[ gid.y * dims.x + gid.x ] );

					}
				`});this._resultPipeline=i.createComputePipeline({layout:`auto`,compute:{module:e,entryPoint:`main`}})}(!this._rawTexture||this._rawTexture.width!==t||this._rawTexture.height!==n)&&(this._rawTexture?.destroy(),this._rawTexture=i.createTexture({size:[t,n],format:`rgba16float`,usage:GPUTextureUsage.STORAGE_BINDING|GPUTextureUsage.TEXTURE_BINDING}),this._texture?.dispose(),this._texture=new r(this._rawTexture),this._texture.image={width:t,height:n});let a=i.createBindGroup({layout:this._resultPipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:e.data}},{binding:1,resource:this._rawTexture.createView()}]}),o=i.createCommandEncoder(),s=o.beginComputePass();s.setPipeline(this._resultPipeline),s.setBindGroup(0,a),s.dispatchWorkgroups(Math.ceil(t/8),Math.ceil(n/8)),s.end(),i.queue.submit([o.finish()])}};function f(e,t){return e.channels===t.channels}var p=class{autoUpdateOutputBuffer=!0;_label;_device;_outputBuffers={};_pipeline;_bindGroups=[];_needsUpdatePipeline=!0;_needsResizeBuffer=!0;_inputs=[];_outputs=[];_uniforms=[];_uniformBuffers={};_width=10;_height=10;_execWidth;_execHeight;_csCode=``;_csMain;_csDefine;_groupOffsets={inputs:0,uniforms:1,outputs:2};constructor(e,t,n){this._label=e,this._device=t,this._csMain=n.csMain,this._csDefine=n.csDefine,this._inputs=n.inputs,this._outputs=n.outputs,this._uniforms=n.uniforms,this.autoUpdateOutputBuffer=n.autoUpdateOutputBuffer??!0,n.uniforms.forEach(e=>{this._uniformBuffers[e.label]=t.createBuffer({label:this._label,size:e.data.byteLength,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this._device.queue.writeBuffer(this._uniformBuffers[e.label],0,e.data)})}setCSCode({csDefine:e,csMain:t}){this._csDefine=e,this._csMain=t,this._needsUpdatePipeline=!0}setSize(e,t){e=Math.ceil(e),t=Math.ceil(t);let n=e!==this._width||t!==this._height;this._width=e,this._height=t,n&&(this._needsResizeBuffer=!0,this._needsUpdatePipeline=!0)}setExecuteSize(e,t){e=Math.ceil(e),t=Math.ceil(t),this._execWidth=e,this._execHeight=t}setOutputParams(e){this.autoUpdateOutputBuffer&&this._updateOutputBuffers(e),this._needsUpdatePipeline=!0}setOutputBuffers(e){this._outputBuffers=Object.keys(e).reduce((t,n)=>(t[n]={buffer:e[n],params:{channels:4}},t),{})}setUniform(e,t){let n=this._uniformBuffers[e];this._device.queue.writeBuffer(n,0,t)}getOutput(e){return this._needsResizeBuffer&&this.autoUpdateOutputBuffer&&(this._resizeOutputBuffers(),this._needsResizeBuffer=!1),this._outputBuffers[e].buffer}bufferBytes(e=!0){let t=0;for(let e of Object.values(this._uniformBuffers))t+=e.size;if(e)for(let e of Object.values(this._outputBuffers))t+=e.buffer.size;return t}dispose(e=!0){Object.keys(this._uniformBuffers).forEach(e=>{this._uniformBuffers[e].destroy()}),e&&Object.keys(this._outputBuffers).forEach(e=>{this._outputBuffers[e].buffer.destroy()})}_createBuffer(e){let t=this._width*this._height*4*4;return this._device.createBuffer({label:this._label,size:Math.max(t,80),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC})}_resizeOutputBuffers(){let e=this._outputBuffers;for(let t in e){let{buffer:n,params:r}=e[t];n.destroy(),e[t].buffer=this._createBuffer(r)}}_updateOutputBuffers(e){let t=this._outputBuffers;for(let n in e){let r=e[n];f(r,t[n]?.params||{})||(t[n]?.buffer.destroy(),t[n]={buffer:this._createBuffer(r),params:r})}}_updatePipeline(e,t){if(!this._needsUpdatePipeline)return;this._needsUpdatePipeline=!1;let n=this._device,r=this._getFullCs(e,t);r!==this._csCode&&(this._csCode=r,this._pipeline=n.createComputePipeline({label:this._label,layout:`auto`,compute:{module:n.createShaderModule({label:this._label,code:r}),entryPoint:`main`}}),this._updateBindGroups())}_getFullCs(e,t){let n=this._inputs,r=this._uniforms,i=0,a=this._groupOffsets={inputs:0,uniforms:0,outputs:0};return n.length>0&&i++,r.length>0&&(a.uniforms=i,i++),a.outputs=i,`
${n.sort().map((n,r)=>{let i=`@group(${a.inputs}) @binding(${r}) `,o=`in_${n}`;return t[n]===`texture`?`${i} var ${o}: texture_2d<f32>;`:`${i} var<storage, read> ${o}: array<vec${e[n].channels}f>;`}).join(`
`)}
${this._uniforms.map((e,t)=>`@group(${a.uniforms}) @binding(${t}) var<uniform> ${e.label}: ${e.type};`).join(`
`)}

${this._outputs.map((e,t)=>`@group(${a.outputs}) @binding(${t}) var<storage, read_write> out_${e}: array<vec${this._outputBuffers[e].params.channels}f>;`).join(`
`)}
${this._csDefine??``}
@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) globalId: vec3u) {
${this._csMain}
}
`}_updateBindGroups(){let e=[],t=this._device,n=this._groupOffsets;this._uniforms.length>0&&(e[n.uniforms]=t.createBindGroup({label:this._label,layout:this._pipeline.getBindGroupLayout(n.uniforms),entries:this._uniforms.map((e,t)=>({binding:t,resource:{buffer:this._uniformBuffers[e.label]}}))})),this._bindGroups=e}createPass(e,t){this._needsResizeBuffer&&this.autoUpdateOutputBuffer&&(this._resizeOutputBuffers(),this._needsResizeBuffer=!1);let n=this._inputs.reduce((e,n)=>(e[n]=t[n].buffer?`buffer`:`texture`,e),{});this._updatePipeline(t,n);let r=this._groupOffsets;this._inputs.length>0&&(this._bindGroups[r.inputs]=this._device.createBindGroup({label:this._label,layout:this._pipeline.getBindGroupLayout(r.inputs),entries:this._inputs.map((e,n)=>({binding:n,resource:t[e].buffer?{buffer:t[e].buffer}:t[e].texture.createView()}))})),this._bindGroups[r.outputs]=this._device.createBindGroup({label:this._label,layout:this._pipeline.getBindGroupLayout(r.outputs),entries:this._outputs.map((e,t)=>({binding:t,resource:{buffer:this._outputBuffers[e].buffer}}))});let i=e.beginComputePass();i.setPipeline(this._pipeline),this._bindGroups.forEach((e,t)=>{i.setBindGroup(t,e)}),i.dispatchWorkgroups(Math.ceil((this._execWidth??this._width)/8),Math.ceil((this._execHeight??this._height)/8),1),i.end()}},m=34028234663852886e22;function h(e,t,n){return Number.isNaN(e)?0:Math.min(Math.max(e,t),n)}var g=`
const FLT_MAX = 3.4028234663852886e38;
fn sanitize(v: vec3f, lo: f32, hi: f32) -> vec3f {
  let bits = bitcast<vec3u>(v);
  let magnitude = bits & vec3u(0x7fffffffu);
  let negative = (bits & vec3u(0x80000000u)) != vec3u(0u);
  let infinite = select(vec3f(hi), vec3f(lo), negative);
  let clamped = select(clamp(v, vec3f(lo), vec3f(hi)), infinite, magnitude == vec3u(0x7f800000u));
  return select(clamped, vec3f(0.0), magnitude > vec3u(0x7f800000u));
}
`,_=1412.83765,v=1.64593172,y=.431384981,b=-.00294139609,x=.192653254,S=.00626026094,C=.998620152,w=15794576e-13,T=.0322087631,E=.00223151711,D=.370974749,ee=re(65504),O=1/ee,te=ee,k=Math.log(65505),ne=1/k;function re(e){return e<=w?_*e:e<=T?v*e**+y+b:x*Math.log(e+S)+C}function ie(e){return e<=E?e/_:e<=D?((e-b)/v)**(1/y):Math.exp((e-C)/x)-S}function ae(e,t){return t===`log`?Math.log(e+1)*ne:re(e)*O}function oe(e,t){return t===`log`?Math.exp(e*k)-1:ie(e*te)}function se({data:e,channels:t,inputScale:n,transfer:r=`pu`}){let i=new Float32Array(e);for(let e=0;e<i.length;e+=t)for(let t=0;t<3;t++)i[e+t]=ae(h(i[e+t]*n,0,m),r);return i}function ce({data:e,channels:t,inputScale:n,transfer:r=`pu`}){let i=new Float32Array(e),a=1/n;for(let e=0;e<i.length;e+=t)for(let t=0;t<3;t++)i[e+t]=oe(h(i[e+t],0,m),r)*a;return i}function le({data:e,channels:t}){let n=0;for(let r=0;r<e.length;r+=t){let t=h(e[r],0,m),i=h(e[r+1],0,m),a=h(e[r+2],0,m),o=.212671*t+.71516*i+.072169*a;n+=Math.log2(o+1e-4)}let r=e.length/t;return .18/2**(n/r)}var ue=`
const a = ${_};
const b = ${v};
const c = ${y};
const d = ${b};
const e = ${x};
const f = ${S};
const g = ${C};
const y0 =${w};
const y1 =${T};
const x0 =${E};
const x1 =${D};

const normScale = ${O};
const rcpNormScale = ${te};
`;function de(e){return`
${ue}
const logXMax = ${k};
const logNormScale = ${ne};
${e===`log`?`fn HDRForward(y: f32) -> f32 { return log(y + 1.0) * logNormScale; }`:`fn HDRForward(y: f32) -> f32 {
  if (y <= y0) { return a * y * normScale; }
  else if (y <= y1) { return (b * pow(y, c) + d) * normScale; }
  else { return (e * log(y + f) + g) * normScale; }
}`}`}function fe(e){return`
${ue}
const logXMax = ${k};
${e===`log`?`fn HDRInverse(x: f32) -> f32 { return exp(x * logXMax) - 1.0; }`:`fn HDRInverse(x: f32) -> f32 {
  let y = x * rcpNormScale;
  if (y <= x0) { return y / a; }
  else if (y <= x1) { return pow((y - d) / b, 1 / c); }
  else { return exp((y - g) / e) - f; }
}`}
`}var pe=class{x;y;width;height;constructor(e,t,n,r){this.x=e,this.y=t,this.width=n,this.height=r}};function me(e,t,n){return t?`let color = sanitize(vec3f(1.0 - col.a), 0.0, 1.0);`:e?`let scaled = sanitize(col.rgb * ${n}, 0.0, FLT_MAX);
let color = vec3f(HDRForward(scaled.r), HDRForward(scaled.g), HDRForward(scaled.b));`:`let color = sanitize(col.rgb, 0.0, 1.0);`}function he(e,t){return`
// The network output may contain negative values or NaNs.
let denoised = sanitize(col.rgb, 0.0, ${e&&!t?`FLT_MAX`:`1.0`});
if (${t}) {
  out_color[outIdx] = vec4f(raw.rgb, 1.0 - denoised.r);
}
else if (${e}) {
  out_color[outIdx] = vec4f(
    vec3f(HDRInverse(denoised.r), HDRInverse(denoised.g), HDRInverse(denoised.b)) / inputScale,
    // Pick the alpha
    raw.a
  );
}
else {
  out_color[outIdx] = vec4f(denoised, raw.a);
}
`}function ge(e,t,n=!1){return`
${fe(t)}
${g}
struct Params {
  width: u32, networkWidth: u32, firstRow: u32, rows: u32, sourceRow: u32, inputScale: f32,
  outputX: u32, sourceX: u32, outputWidth: u32,
}
@group(0) @binding(0) var<storage, read> in_color: array<vec4f>;
@group(0) @binding(1) var<storage, read> in_raw: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> out_color: array<vec4f>;
@group(0) @binding(3) var<uniform> params: Params;

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  if (gid.x >= params.outputWidth || gid.y >= params.rows) { return; }
  let row = gid.y + params.firstRow;
  let x = gid.x + params.outputX;
  let inIdx = (row - params.sourceRow) * params.networkWidth + x - params.sourceX;
  let outIdx = row * params.width + x;
  let col = in_color[inIdx];
  let raw = in_raw[outIdx];
  let inputScale = params.inputScale;
  ${he(e,n)}
}
`}function _e(e,t,n,r,i=!1){let a=[`color`,`albedo`,`normal`].slice(0,t),o=a.flatMap(e=>[`r`,`g`,`b`].map(t=>`${e}.${t}`)),s=Math.ceil(o.length/4),c=e===`fp16`?`vec4<f16>`:`vec4f`;return`
${e===`fp16`?`enable f16;`:``}
${de(r)}
${g}
struct Params {
  imageSize: vec2i,
  tileSize: vec2i,
  tileOffset: vec2i,
  inputScale: f32,
}
${a.map((e,t)=>`@group(0) @binding(${t}) var<storage, read> in_${e}: array<vec4f>;`).join(`
`)}
@group(0) @binding(${a.length}) var<storage, read_write> outData: array<${c}>;
@group(0) @binding(${a.length+1}) var<uniform> params: Params;

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let xy = vec2i(gid.xy);
  if (any(xy >= params.tileSize)) { return; }
  let outIdx = (xy.y * params.tileSize.x + xy.x) * ${s};
  let position = xy + params.tileOffset;
  if (any(position < vec2i(0)) || any(position >= params.imageSize)) {
${Array.from({length:s},(e,t)=>`outData[outIdx + ${t}] = ${c}(0.0);`).join(`
    `)}
return;
  }
  let inIdx = position.y * params.imageSize.x + position.x;
  let col = in_color[inIdx];
  ${me(n,i,`params.inputScale`)}
  ${a.slice(1).map(e=>`let ${e} = sanitize(in_${e}[inIdx].rgb, 0.0, 1.0);`).join(`
  `)}
  ${Array.from({length:s},(e,t)=>{let n=[0,1,2,3].map(e=>o[t*4+e]??`0.0`);return`outData[outIdx + ${t}] = ${c}(vec4f(${n.join(`, `)}));`}).join(`
  `)}
}`}var ve=32,ye=class{_device;_isHDR;_hdrTransfer;_inputPassAux;_inputPassColor;_outputPass;_copyPass;_packedInputPipelines=new Map;_packedInputUniform;_inputScale=1;_isInputTexture;_denoiseAlpha;constructor(e,t,n=`pu`){this._device=e,this._isHDR=t,this._hdrTransfer=n;let r=[{label:`inputScale`,type:`f32`,data:new Float32Array([1])},{label:`inputSize`,type:`vec2i`,data:new Int32Array(2)},{label:`outputSize`,type:`vec2i`,data:new Int32Array(2)},{label:`inputOffset`,type:`vec2i`,data:new Int32Array(2)}];this._inputPassAux=new p(`inputPassAux`,this._device,{inputs:[`color`,`albedo`,`normal`],outputs:[`color`,`albedo`,`normal`],uniforms:r,csDefine:``,csMain:``}),this._inputPassColor=new p(`inputPassColor`,this._device,{inputs:[`color`],outputs:[`color`],uniforms:r,csDefine:``,csMain:``}),this._outputPass=new p(`outputPass`,this._device,{inputs:[`color`,`raw`],outputs:[`color`],uniforms:[{label:`inputScale`,type:`f32`,data:new Float32Array([1])},{label:`inputSize`,type:`vec2i`,data:new Int32Array(2)},{label:`outputSize`,type:`vec2i`,data:new Int32Array(2)},{label:`imageSize`,type:`vec2i`,data:new Int32Array(2)},{label:`inputOffset`,type:`vec2i`,data:new Int32Array(2)},{label:`outputOffset`,type:`vec2i`,data:new Int32Array(2)}],csDefine:``,csMain:``}),this._copyPass=new p(`copyPass`,this._device,{inputs:[`color`],outputs:[`color`],autoUpdateOutputBuffer:!1,uniforms:[{label:`size`,type:`vec2i`,data:new Int32Array(2)}],csMain:`
if (any(globalId.xy >= vec2u(size))) {
  return;
}
let outIdx = i32(globalId.x + globalId.y * u32(size.x));
out_color[outIdx] = textureLoad(in_color, globalId.xy, 0);
`}),this._inputPassAux.setOutputParams({color:{channels:3},albedo:{channels:3},normal:{channels:3}}),this._inputPassColor.setOutputParams({color:{channels:3}}),this._outputPass.setOutputParams({color:{channels:4}})}_updatePasses(e,t=!1){if(this._isInputTexture===e&&this._denoiseAlpha===t)return;this._isInputTexture=e,this._denoiseAlpha=t;let n=this._isHDR,r=de(this._hdrTransfer)+g;function i(t){return e?`textureLoad(in_${t}, vec2u(inputPosition), 0)`:`in_${t}[inIdx]`}function a(e){return`
let x = i32(globalId.x);
let y = i32(globalId.y);
if (x >= outputSize.x || y >= outputSize.y) {
  return;
}
let outIdx = y * outputSize.x + x;
let inputPosition = vec2i(x, y) + inputOffset;
// Padding is zero in network space, including when denoising inverted alpha.
if (any(inputPosition < vec2i(0)) || any(inputPosition >= inputSize)) {
  ${e.map(e=>`out_${e}[outIdx] = vec3f(0.0);`).join(`
  `)}
  return;
}
`}let o=`
let inIdx = inputPosition.y * inputSize.x + inputPosition.x;
let col = ${i(`color`)};

${me(n,t,`inputScale`)}
out_color[outIdx] = color;
`;this._inputPassAux.setCSCode({csDefine:r,csMain:`
${a([`color`,`albedo`,`normal`])}
${o}
let alb = ${i(`albedo`)};
let nor = ${i(`normal`)};
// Normals arrive [0, 1]-encoded, so OIDN's [-1, 1] clamp becomes [0, 1].
out_normal[outIdx] = sanitize(nor.rgb, 0.0, 1.0);
out_albedo[outIdx] = sanitize(alb.rgb, 0.0, 1.0);
  `}),this._inputPassColor.setCSCode({csDefine:r,csMain:`
${a([`color`])}
${o}
`}),this._outputPass.setCSCode({csDefine:fe(this._hdrTransfer)+g,csMain:`
let x = i32(globalId.x);
let y = i32(globalId.y);
if (x >= outputSize.x || y >= outputSize.y) {
  return;
}
let inIdx = (y + inputOffset.y) * inputSize.x + x + inputOffset.x;
let outIdx = (y + outputOffset.y) * imageSize.x + x + outputOffset.x;
let col = in_color[inIdx];
let raw = ${e?`textureLoad(in_raw, globalId.xy + vec2u(outputOffset), 0)`:`in_raw[outIdx]`};

${he(n,t)}
`})}setInputScale(e){if(e===this._inputScale)return;this._inputScale=e;let t=new Float32Array([e]);this._inputPassAux.setUniform(`inputScale`,t),this._inputPassColor.setUniform(`inputScale`,t),this._outputPass.setUniform(`inputScale`,t)}setImageSize(e,t){this._outputPass.setUniform(`imageSize`,new Int32Array([e,t])),this._outputPass.setSize(e,t),this._copyPass.setSize(e,t),this._copyPass.setUniform(`size`,new Int32Array([e,t]))}setInputTile(e){let t=new Int32Array([e.width,e.height]);this._outputPass.setUniform(`inputSize`,t)}setOutputTile(e,t){let n=this._outputPass,r=new Int32Array([e.width,e.height]),i=e.x-t.x,a=e.y-t.y;n.setUniform(`outputSize`,r),n.setUniform(`inputOffset`,new Int32Array([i,a])),n.setUniform(`outputOffset`,new Int32Array([e.x,e.y])),n.setExecuteSize(r[0],r[1])}forward(e,t,n,r,i,a,o,s){let c=r instanceof GPUTexture;this._updatePasses(c,o);let l=i&&a?this._inputPassAux:this._inputPassColor;l.setUniform(`inputSize`,new Int32Array([e,t])),l.setUniform(`inputOffset`,new Int32Array([n.x,n.y])),l.setUniform(`outputSize`,new Int32Array([n.width,n.height])),l.setSize(n.width,n.height);let u=s??this._device.createCommandEncoder();function d(e){return e instanceof GPUTexture?{texture:e,channels:4}:{buffer:e,channels:4}}return i&&a?this._inputPassAux.createPass(u,{color:d(r),albedo:d(i),normal:d(a)}):this._inputPassColor.createPass(u,{color:d(r)}),s||this._device.queue.submit([u.finish()]),i&&a?{color:this._inputPassAux.getOutput(`color`),albedo:this._inputPassAux.getOutput(`albedo`),normal:this._inputPassAux.getOutput(`normal`)}:{color:this._inputPassColor.getOutput(`color`)}}forwardPacked(e,t,n,r,i,a,o,s=!1){let c=this._device;this._updatePasses(!1,s);let l=`${r}/${t.length}/${s}`,u=this._packedInputPipelines.get(l);if(!u){let e=_e(r,t.length,this._isHDR,this._hdrTransfer,s);u=c.createComputePipeline({label:`oidn/forward-packed`,layout:`auto`,compute:{module:c.createShaderModule({code:e}),entryPoint:`main`}}),this._packedInputPipelines.set(l,u)}let d=this._packedInputUniform??=c.createBuffer({label:`oidn/forward-packed/params`,size:ve,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),f=new ArrayBuffer(ve);new Int32Array(f,0,6).set([i,a,o.width,o.height,o.x,o.y]),new Float32Array(f,24,1)[0]=this._inputScale,c.queue.writeBuffer(d,0,f);let p=c.createBindGroup({layout:u.getBindGroupLayout(0),entries:[...t,n,d].map((e,t)=>({binding:t,resource:{buffer:e}}))}),m=e.beginComputePass({label:`oidn/forward-packed`});m.setPipeline(u),m.setBindGroup(0,p),m.dispatchWorkgroups(Math.ceil(o.width/8),Math.ceil(o.height/8)),m.end()}inverse(e,t,n){let r=this._device,i=n??r.createCommandEncoder(),a=this._outputPass;return a.createPass(i,{color:{buffer:e,channels:4},raw:t instanceof GPUBuffer?{buffer:t,channels:4}:{texture:t,channels:4}}),n||this._device.queue.submit([i.finish()]),a.getOutput(`color`)}copyInputDataToOutput(e,t){let n=t??this._device.createCommandEncoder(),r=this._outputPass.getOutput(`color`),i=this._copyPass;e instanceof GPUTexture?(i.setOutputBuffers({color:r}),i.createPass(n,{color:{texture:e,channels:4}})):n.copyBufferToBuffer(e,0,r,0,r.size),t||this._device.queue.submit([n.finish()])}bufferBytes(){return this._inputPassAux.bufferBytes()+this._inputPassColor.bufferBytes()+this._outputPass.bufferBytes()+this._copyPass.bufferBytes(!1)+(this._packedInputUniform?.size??0)}dispose(){this._packedInputUniform?.destroy(),this._packedInputPipelines.clear(),this._outputPass.dispose(),this._inputPassAux.dispose(),this._inputPassColor.dispose(),this._copyPass.dispose(!1)}},be=256,xe=432,Se=16,Ce=16;function we(e,t){return Math.ceil(e/t)*t}function Te(e,t){return Math.floor(e/t)*t}function Ee(e,t,n){return{start:Math.round(n*e/t),end:Math.round((n+1)*e/t)}}function De(e,t,n,r=0){let i=Te(e,16),a=we(t,16),o=we(n,16),s=Math.max(r,a-i),c=Math.min(i,o-s);return{start:c,end:c+s}}function Oe(e){e.sort((e,t)=>e-t);let t=e[e.length-1],n=t,r=t*e.length;for(let i=1;i<e.length;i++){let a=e[i-1],o=a*i+t*(e.length-i);o<r&&(n=a,r=o)}return{smaller:n,largest:t,total:r}}function ke(e,t,n,r){if(!Number.isInteger(e)||e<=0||!Number.isInteger(t)||t<=0)throw Error(`Tile grid dimensions must be positive integers`);if(!Number.isFinite(n)||n<=0)throw Error(`Maximum tile size must be positive`);if(!Number.isFinite(r)||r<0)throw Error(`Tile overlap must be non-negative`);let i=Math.max(16,Te(n,16)),a=we(r,16),o=Math.max(1,Math.ceil(e/i)),s=Math.max(1,Math.ceil(t/i)),c=[],l=0,u=0;for(let n=0;n<s;n++){let r=Ee(t,s,n);for(let i=0;i<o;i++){let d=Ee(e,o,i),f={start:i===0?d.start:Math.max(0,d.start-a),end:i===o-1?d.end:Math.min(e,d.end+a)},p={start:n===0?r.start:Math.max(0,r.start-a),end:n===s-1?r.end:Math.min(t,r.end+a)},m=De(f.start,f.end,e),h=De(p.start,p.end,t),g={x:d.start,y:r.start,width:d.end-d.start,height:r.end-r.start},_={x:m.start,y:h.start,width:m.end-m.start,height:h.end-h.start};l=Math.max(l,g.width),u=Math.max(u,g.height),c.push({column:i,row:n,input:_,output:g})}}let d=()=>new Set(c.map(({input:e})=>`${e.width}x${e.height}`));if(d().size>2){let n=Oe(c.slice(0,o).map(({input:e})=>e.width)),r=Oe(c.filter(({column:e})=>e===0).map(({input:e})=>e.height)),i=n.largest*o*r.total<=r.largest*s*n.total;for(let{input:a}of c){let o=i||a.width>n.smaller?n.largest:n.smaller,s=!i||a.height>r.smaller?r.largest:r.smaller,c=De(a.x,a.x+a.width,e,o),l=De(a.y,a.y+a.height,t,s);a.x=c.start,a.width=c.end-c.start,a.y=l.start,a.height=l.end-l.start}}let f=d(),p=c.reduce((e,{input:t})=>e+t.width*t.height,0);return{columns:o,rows:s,overlap:a,maxOutputWidth:l,maxOutputHeight:u,inputPixelCount:p,inputShapeCount:f.size,tiles:c}}function Ae(e){return we(e/2,16)}function je(e,t,n){let r=we(n,16),i=Array.from({length:t},(n,i)=>{let a=Ee(e,t,i);return{output:a,input:De(i===0?a.start:Math.max(0,a.start-r),i===t-1?a.end:Math.min(e,a.end+r),e)}}),a=Math.max(...i.map(({input:e})=>e.end-e.start)),o=i.map(({output:t,input:n})=>({inputX:De(n.start,n.end,e,a).start,outputX:t.start,outputWidth:t.end-t.start}));return{inputWidth:a,overlap:t>1?r:0,windows:o}}function Me(e,t,n){return Math.min(Math.max(e,t),n)}function Ne(e,t){let n=[...e].sort((e,t)=>e-t);return n[Math.ceil(n.length*t)-1]}var Pe=class{enabled;maxTileSize;minTileSize;targetTileTimeMs;_tileSize;_adjustmentStep;_smoothedTileTimeMs;_completeExecutionsSinceChange=0;constructor(e,t=!0){let n=typeof t==`object`?t:{};this.enabled=t!==!1,this.maxTileSize=Math.max(16,Te(e,16)),this.minTileSize=Me(we(n.minTileSize??be,16),16,this.maxTileSize),this.targetTileTimeMs=Math.max(1,n.targetTileTimeMs??Se),this._adjustmentStep=Math.max(16,we(n.adjustmentStep??Ce,16)),this._tileSize=this.enabled?Me(we(n.initialTileSize??xe,16),this.minTileSize,this.maxTileSize):this.maxTileSize}get tileSize(){return this._tileSize}observe(e){if(!this.enabled||e.length===0)return!1;let t=e.filter(e=>Number.isFinite(e)&&e>=0);if(t.length===0)return!1;let n=Ne(t.length>=3?t.slice(1):t,.75);if(this._smoothedTileTimeMs=this._smoothedTileTimeMs===void 0?n:this._smoothedTileTimeMs*.65+n*.35,this._completeExecutionsSinceChange++,this._completeExecutionsSinceChange<2)return!1;let r=this._tileSize;return this._smoothedTileTimeMs>this.targetTileTimeMs*1.25?r-=this._adjustmentStep:this._smoothedTileTimeMs<this.targetTileTimeMs*.65&&(r+=this._adjustmentStep),r=Me(we(r,16),this.minTileSize,this.maxTileSize),r!==this._tileSize&&(this._tileSize=r,this._smoothedTileTimeMs=void 0,this._completeExecutionsSinceChange=0,!0)}},Fe=268435456,Ie=16384,Le=1.2;function Re(e){return[...new Map(e.tiles.map(({input:e})=>[`${e.width}x${e.height}`,{width:e.width,height:e.height}])).values()]}function ze(e){return Math.max(...Re(e).map(({width:e,height:t})=>e*t))}var Be=class{width;height;_tileTimePerPixel;_recentRates=[];_active;_candidates;_allocationPixelLimit=1/0;_ranWholeTile=!1;constructor(e,t){this.width=e,this.height=t}get hasWarmTimings(){return this._recentRates.length>=2}observe(e,t,n=!1){e.tiles.length===1&&(this._ranWholeTile=!0);let r=this._candidates?.find(t=>t.plan===e);if((r!==this._active||n)&&(this._active=r,this._recentRates.length=0),n){this._tileTimePerPixel=void 0;return}let i=+(t.length>=3),a=t.slice(i).map((t,n)=>{let{input:r}=e.tiles[i+n];return t/(r.width*r.height)}).filter(e=>Number.isFinite(e)&&e>0).sort((e,t)=>e-t);if(!a.length)return;let o=a[Math.ceil(a.length*.75)-1];this._recentRates.push(o),this._recentRates.length>3&&this._recentRates.shift(),this._tileTimePerPixel=this._tileTimePerPixel===void 0?o:this._tileTimePerPixel*.65+o*.35}rejectAllocation(e){this._allocationPixelLimit=Math.min(this._allocationPixelLimit,ze(e)-1)}select(e,t,n,r,i,a,o=!1){let s=this._tileTimePerPixel;if(e.tiles.length<=1)return;let{_recentRates:c,_active:l}=this,u=({plan:t,largestPixels:n})=>n<=this._allocationPixelLimit&&t.tiles.length<e.tiles.length&&t.inputPixelCount<e.inputPixelCount,d=l&&u(l);if(s===void 0||!this.hasWarmTimings)return d?l.plan:void 0;let f=this._candidates??=this._buildCandidates(e.overlap,t,r,i,a),p=Math.max(s,...c.slice(-2)),m=f.find(e=>{let t=o&&!this._ranWholeTile&&e.plan.tiles.length===1;return u(e)&&e.largestPixels*p*(t?1:Le)<=n});return d&&(c.length<3||s*l.largestPixels<=n||c.some(e=>e*l.largestPixels<=n))?m&&f.indexOf(m)<f.indexOf(l)?m.plan:l.plan:m?.plan}_buildCandidates(e,t,n,r,i){let{width:a,height:o}=this,s=Math.min(n.maxStorageBufferBindingSize,n.maxBufferSize),c=n.maxComputeWorkgroupsPerDimension,l=Math.max(80,a*o*16),u=l+r+Ie,d=[];if(l>s||u>=Fe)return d;let f=e=>Math.ceil(e/16)*16,p=new Map,m=f(Math.max(a,o));for(;m>t;){let t=ke(a,o,m,e);if(m=f(Math.max(a/t.columns,o/t.rows))-16,Math.ceil(Math.max(t.maxOutputWidth,t.maxOutputHeight)/8)>c)continue;let n=u,r=!0;for(let e of Re(t)){let t=`${e.width}x${e.height}`;p.has(t)||p.set(t,i(e.width,e.height));let a=p.get(t);if(!a||a.largestStorageBuffer>s||a.maxWorkgroups>c||Math.ceil(Math.max(e.width,e.height)/8)>c){r=!1;break}n+=a.bytes}r&&n<=Fe&&d.push({plan:t,largestPixels:ze(t),bytes:n})}return d.sort((e,t)=>e.plan.inputPixelCount-t.plan.inputPixelCount||e.plan.tiles.length-t.plan.tiles.length||e.bytes-t.bytes)}};function A(e,t){return{op:`conv2d`,id:e,input:t,weight:`${e}.weight`,bias:`${e}.bias`,activation:`relu`,padding:`same`}}function Ve(e,t){return{op:`maxPool2d`,id:e,input:t,size:2,stride:2,padding:`same`}}function He(e,t){return{op:`upsample2d`,id:e,input:t,scale:2,mode:`nearest`}}function Ue(e,t,n){return{op:`concat`,id:e,inputs:[t,n],axis:`channels`}}var We={schemaVersion:1,id:`oidn-unet-small-v1`,family:`oidn-unet-small`,input:`input`,output:`dec_conv0`,receptiveField:174,nodes:[A(`enc_conv0`,`input`),A(`enc_conv1`,`enc_conv0`),Ve(`pool1`,`enc_conv1`),A(`enc_conv2`,`pool1`),Ve(`pool2`,`enc_conv2`),A(`enc_conv3`,`pool2`),Ve(`pool3`,`enc_conv3`),A(`enc_conv4`,`pool3`),Ve(`pool4`,`enc_conv4`),A(`enc_conv5a`,`pool4`),A(`enc_conv5b`,`enc_conv5a`),He(`up4`,`enc_conv5b`),Ue(`concat4`,`up4`,`pool3`),A(`dec_conv4a`,`concat4`),A(`dec_conv4b`,`dec_conv4a`),He(`up3`,`dec_conv4b`),Ue(`concat3`,`up3`,`pool2`),A(`dec_conv3a`,`concat3`),A(`dec_conv3b`,`dec_conv3a`),He(`up2`,`dec_conv3b`),Ue(`concat2`,`up2`,`pool1`),A(`dec_conv2a`,`concat2`),A(`dec_conv2b`,`dec_conv2a`),He(`up1`,`dec_conv2b`),Ue(`concat1`,`up1`,`input`),A(`dec_conv1a`,`concat1`),A(`dec_conv1b`,`dec_conv1a`),A(`dec_conv0`,`dec_conv1b`)]},Ge={schemaVersion:1,id:`oidn-unet-large-v1`,family:`oidn-unet-large`,input:`input`,output:`dec_conv1c`,receptiveField:202,nodes:[A(`enc_conv1a`,`input`),A(`enc_conv1b`,`enc_conv1a`),Ve(`pool1`,`enc_conv1b`),A(`enc_conv2a`,`pool1`),A(`enc_conv2b`,`enc_conv2a`),Ve(`pool2`,`enc_conv2b`),A(`enc_conv3a`,`pool2`),A(`enc_conv3b`,`enc_conv3a`),Ve(`pool3`,`enc_conv3b`),A(`enc_conv4a`,`pool3`),A(`enc_conv4b`,`enc_conv4a`),Ve(`pool4`,`enc_conv4b`),A(`enc_conv5a`,`pool4`),A(`enc_conv5b`,`enc_conv5a`),He(`up4`,`enc_conv5b`),Ue(`concat4`,`up4`,`pool3`),A(`dec_conv4a`,`concat4`),A(`dec_conv4b`,`dec_conv4a`),He(`up3`,`dec_conv4b`),Ue(`concat3`,`up3`,`pool2`),A(`dec_conv3a`,`concat3`),A(`dec_conv3b`,`dec_conv3a`),He(`up2`,`dec_conv3b`),Ue(`concat2`,`up2`,`pool1`),A(`dec_conv2a`,`concat2`),A(`dec_conv2b`,`dec_conv2a`),He(`up1`,`dec_conv2b`),Ue(`concat1`,`up1`,`input`),A(`dec_conv1a`,`concat1`),A(`dec_conv1b`,`dec_conv1a`),A(`dec_conv1c`,`dec_conv1b`)]},Ke=[We,Ge];function qe(e){let t=new Set;for(let n of e.nodes)n.op===`conv2d`&&(t.add(n.weight),t.add(n.bias));return t}function Je(e){return e.desc.getByteSize()}function Ye(e){return[...e].sort().join(`, `)}function Xe(e,t=Ke){let n=t.filter(t=>{let n=qe(t);return[...n].some(t=>!e.has(t))?!1:t.allowAdditionalTensors===!0||[...e.keys()].every(e=>n.has(e))});if(n.length===1)return n[0];throw n.length>1?Error(`Ambiguous OIDN model topology: ${n.map(e=>e.id).join(`, `)}`):Error(`Unsupported OIDN model topology. TZA tensors: ${Ye([...e.keys()])}`)}function Ze(e,t,n){let r=e.get(t);if(!r)throw Error(`Model ${n} is missing tensor ${t}`);if(r.data.byteLength!==Je(r))throw Error(`Tensor ${t} has ${r.data.byteLength} bytes, expected ${Je(r)}`);return r}function Qe(e,t=Xe(e)){if(t.schemaVersion!==1)throw Error(`Unsupported model descriptor schema ${t.schemaVersion}`);let n=qe(t);if(!t.allowAdditionalTensors){let r=[...e.keys()].filter(e=>!n.has(e));if(r.length>0)throw Error(`Model ${t.id} has unexpected tensors: ${Ye(r)}`)}let r=new Map,i=new Map,a=new Map,o=new Set([t.input]),s,c,l=(e,n)=>{let i=r.get(e);if(i===void 0)throw Error(`Model ${t.id} node ${n} reads unknown or forward value ${e}`);return i};for(let n of t.nodes){if(o.has(n.id))throw Error(`Model ${t.id} produces duplicate value ${n.id}`);if(n.op===`conv2d`){let o=Ze(e,n.weight,t.id),u=Ze(e,n.bias,t.id),d=o.desc.dims;if(o.desc.layout!==`oihw`||d.length!==4)throw Error(`Tensor ${n.weight} must use OIHW layout`);if(d[2]!==3||d[3]!==3)throw Error(`Tensor ${n.weight} must use a 3x3 kernel`);if(u.desc.layout!==`x`||u.desc.dims.length!==1)throw Error(`Tensor ${n.bias} must be a one-dimensional bias`);if(u.desc.dims[0]!==d[0])throw Error(`Tensor ${n.bias} has ${u.desc.dims[0]} channels, expected ${d[0]}`);if(o.desc.dataType!==u.desc.dataType)throw Error(`Weight and bias dtype differ for ${n.id}`);if(c&&c!==o.desc.dataType)throw Error(`Mixed tensor dtypes are not supported by model ${t.id}`);c=o.desc.dataType,n.input===t.input&&s===void 0&&(s=d[1],r.set(t.input,s));let f=l(n.input,n.id);if(f!==d[1])throw Error(`Tensor ${n.weight} expects ${d[1]} input channels, but ${n.input} provides ${f}`);r.set(n.id,d[0]),i.set(n.id,{weight:o,bias:u,inputChannels:d[1],outputChannels:d[0],kernelHeight:d[2],kernelWidth:d[3]}),a.set(n.id,{inputChannels:d[1],outputChannels:d[0]})}else if(n.op===`concat`){if(n.inputs.length<2)throw Error(`Concat ${n.id} requires at least two inputs`);let e=n.inputs.reduce((e,t)=>e+l(t,n.id),0);r.set(n.id,e)}else r.set(n.id,l(n.input,n.id));o.add(n.id)}if(s===void 0||c===void 0)throw Error(`Model ${t.id} has no convolution reading its input`);let u=r.get(t.output);if(u===void 0)throw Error(`Model ${t.id} output ${t.output} is not produced`);if(u!==3)throw Error(`Model ${t.id} must produce 3 channels, got ${u}`);return{spec:t,inputChannels:s,outputChannels:u,tensorDataType:c,channelsByValue:r,convChannels:a,convTensors:i}}function $e(e){return e.op===`concat`?e.inputs:[e.input]}function et(e){let t=new Map;for(let n of e.nodes)for(let e of $e(n)){let r=t.get(e)??[];r.push(n),t.set(e,r)}return t}function tt(e,t,n){let r=e.get(t);if(r!==void 0&&r.length===1&&r[0].op===n)return r[0]}function nt(e,t={}){let n=e.spec,r=et(n),i=new Map(n.nodes.map(e=>[e.id,e])),a=new Set,o=new Map,s=0,c=0;if(t.fuseConvPool!==!1)for(let e of n.nodes){if(e.op!==`conv2d`||e.activation!==`relu`)continue;let n=tt(r,e.id,`maxPool2d`);!n||n.op!==`maxPool2d`||n.size!==2||n.stride!==2||t.fuseConvPoolLayers&&!t.fuseConvPoolLayers.has(e.id)||(a.add(e.id),o.set(n.id,{op:`fusedConvReluMaxPool2d`,id:n.id,input:e.input,conv:e,pool:n}),s++)}if(t.fuseUpsampleConcatConv!==!1)for(let t of n.nodes){if(t.op!==`conv2d`)continue;let n=i.get(t.input);if(n?.op!==`concat`||n.inputs.length!==2||tt(r,n.id,`conv2d`)?.id!==t.id)continue;let s=e.channelsByValue.get(n.inputs[0]);if(s===void 0||s%4!=0)continue;let l=n.inputs.map(e=>{let t=i.get(e);return t?.op===`upsample2d`&&t.scale===2&&t.mode===`nearest`&&tt(r,t.id,`concat`)?.id===n.id?{value:t.input,upsample:t}:{value:e}});if(l.filter(e=>e.upsample).length===1){a.add(n.id);for(let e of n.inputs){let t=i.get(e);t?.op===`upsample2d`&&a.add(t.id)}o.set(t.id,{op:`fusedUpsampleConcatConv2d`,id:t.id,inputs:l,conv:t}),c++}}let l=[];for(let e of n.nodes){let t=o.get(e.id);t?l.push(t):a.has(e.id)||l.push(e)}return{spec:n,nodes:l,fusions:{convPool:s,upsampleConcatConv:c}}}function rt(e){return e.op===`concat`?e.inputs:e.op===`fusedUpsampleConcatConv2d`?e.inputs.map(e=>e.value):[e.input]}function it(e,t){return e.width===t.width&&e.height===t.height}function at(e,t,n,r){if(!Number.isInteger(t)||t<=0||!Number.isInteger(n)||n<=0)throw Error(`Invalid model input size ${t}x${n}`);let i=nt(e,r),a={width:t,height:n,channels:e.inputChannels},o=new Map([[e.spec.input,a]]),s=[],c=(e,t)=>{let n=o.get(e);if(!n)throw Error(`Planned node ${t} reads missing value ${e}`);return n};for(let t of i.nodes){let n;if(t.op===`conv2d`){let r=c(t.input,t.id);n={width:r.width,height:r.height,channels:e.convChannels.get(t.id).outputChannels}}else if(t.op===`maxPool2d`){let e=c(t.input,t.id);n={width:Math.ceil(e.width/2),height:Math.ceil(e.height/2),channels:e.channels}}else if(t.op===`upsample2d`){let e=c(t.input,t.id);n={width:e.width*2,height:e.height*2,channels:e.channels}}else if(t.op===`concat`){let e=t.inputs.map(e=>c(e,t.id));if(e.some(t=>!it(t,e[0])))throw Error(`Concat ${t.id} has mismatched spatial shapes`);n={width:e[0].width,height:e[0].height,channels:e.reduce((e,t)=>e+t.channels,0)}}else if(t.op===`fusedConvReluMaxPool2d`){let r=c(t.input,t.id);n={width:Math.ceil(r.width/2),height:Math.ceil(r.height/2),channels:e.convChannels.get(t.conv.id).outputChannels}}else{let r=t.inputs.map(e=>{let n=c(e.value,t.id);return e.upsample?{...n,width:n.width*2,height:n.height*2}:n});if(r.some(e=>!it(e,r[0])))throw Error(`Fused decoder ${t.id} has mismatched spatial shapes`);n={width:r[0].width,height:r[0].height,channels:e.convChannels.get(t.conv.id).outputChannels}}o.set(t.id,n),s.push(n)}let l=new Map;i.nodes.forEach((e,t)=>{for(let n of rt(e))l.set(n,t)}),l.set(e.spec.output,i.nodes.length);let u=i.nodes.map((e,t)=>({node:e,outputShape:s[t],lastUse:l.get(e.id)??t}));return{...i,inputShape:a,valueShapes:o,plannedNodes:u}}var ot=[256,128,64,32,16,8,4,1],st=262144;function ct(e,t){let n=t.rows.end-t.rows.start;if(!t.node)return 25e6+n*e.image.inputShape.width*32;let{node:r,outputShape:i}=t.node,a=t=>Math.ceil(e.image.valueShapes.get(t).channels/4)*4,o=Math.ceil(i.channels/4)*4,s;s=r.op===`fusedUpsampleConcatConv2d`?r.inputs.reduce((e,{value:t,upsample:n})=>e+a(t)*(n?4:9),0):a(ut(r)[0])*(r.op===`maxPool2d`?1:9);let c=r.op===`fusedConvReluMaxPool2d`?r.pool.stride**2:1;return 25e6+n*i.width*o*s*c}function lt(e,t){let n=e.jobs.flatMap(n=>{if(!n.node)return[n];let{start:r,end:i}=n.rows,a=i-r,o=ct(e,n),s=Math.max(1,Math.floor(a*3e9/o)),c=t&&n.stage>=1&&n.stage<=3?Math.min(s,Math.ceil(n.node.outputShape.height/2)):s;if(c>=a)return[n];let l=Math.max(1,c-c%2),u=[];for(let e=r;e<i;e+=l)u.push({...n,rows:{start:e,end:Math.min(i,e+l)}});return u});return{...e,jobs:n}}function ut(e){switch(e.op){case`fusedUpsampleConcatConv2d`:return e.inputs.map(({value:e})=>e);case`conv2d`:case`fusedConvReluMaxPool2d`:case`maxPool2d`:return[e.input];default:throw Error(`Unsupported layered operator ${e.op}`)}}function dt(e,t){let n=(e,t)=>({start:e-1,end:t+1});switch(e.op){case`conv2d`:return[n(t.start,t.end)];case`maxPool2d`:return[{start:t.start*e.stride,end:(t.end-1)*e.stride+e.size}];case`fusedConvReluMaxPool2d`:return[n(t.start*e.pool.stride,(t.end-1)*e.pool.stride+e.pool.size)];case`fusedUpsampleConcatConv2d`:{let{start:r,end:i}=n(t.start,t.end);return e.inputs.map(({upsample:e})=>e?{start:Math.floor(r/e.scale),end:Math.ceil(i/e.scale)}:{start:r,end:i})}default:throw Error(`Unsupported layered operator ${e.op}`)}}function ft(e,t,n){let r=new Map([[t.at(-1).node.id,n]]);for(let{node:n}of t.toReversed()){let t=dt(n,r.get(n.id));ut(n).forEach((n,i)=>{let{start:a,end:o}=t[i],s=r.get(n);r.set(n,{start:Math.max(0,Math.min(a,s?.start??a)),end:Math.min(e.valueShapes.get(n).height,Math.max(o,s?.end??o))})})}return r}function pt(e){let t=e.plannedNodes,n=e.inputShape.width,r=e=>t.findIndex(({outputShape:t})=>t.width*e===n),i=e=>t.findLastIndex(({outputShape:t})=>t.width*e===n),a=r(2),o=r(4),s=i(4),c=i(2);if(!(0<a&&a<o&&o<s&&s<c&&c<t.length-1))return;let l=[t.slice(0,a+1),t.slice(a+1,o+1),t.slice(o+1,s+1),t.slice(s+1,c+1),t.slice(c+1)],u=l.map(e=>e.at(-1).node.id),d=[[],[u[0]],[u[1]],[u[0],u[2]],[u[3]]];for(let[t,n]of l.entries()){let r=new Set([...d[t],...t===0||t===4?[e.spec.input]:[]]);for(let{node:e}of n){if(!ut(e).every(e=>r.has(e)))return;r.add(e.id)}}return l}function mt(e,t,n,r){let i=e.width*t*Math.ceil(e.channels/4)*4*n;return Math.ceil(i/r)*r}function ht(e,t){let n=pt(e);if(n)return[0,2,3].reduce((e,r)=>{let{outputShape:i}=n[r].at(-1);return e+mt(i,i.height,2,t)},0)}function gt(e,t,n,r){let i=[...n].sort((e,t)=>t[1]-e[1]),a=new Map;r&&a.set(r,{offset:0,size:n.get(r)});for(let[e,n]of i){if(e===r)continue;let i=t.get(e),o=[...a].filter(([e])=>{let n=t.get(e);return n.first<=i.last&&n.last>=i.first}).map(([,e])=>e).sort((e,t)=>e.offset-t.offset),s=0;for(let e of o){if(s+n<=e.offset)break;s=Math.max(s,e.offset+e.size)}a.set(e,{offset:s,size:n})}for(let[t,n]of a)e.set(t,n);return Math.max(0,...[...a.values()].map(({offset:e,size:t})=>e+t))}function _t(e,t,n,r,i,a=[{inputX:0,outputX:0,outputWidth:t}],o=0){let s=pt(e);if(!s)return;let c=s.map(e=>e.at(-1).node.id),l=new Map,u=new Map,d=Array.from({length:s.length},()=>new Map),f=new Map,p=[],m=0,h=(t,n)=>{let r=e.valueShapes.get(t);return mt(r,n??r.height,t===e.spec.output?4:2,i)},g=new Set(c.slice(0,-1));for(let e of g)l.set(e,h(e));let _=e=>{let t=u.get(e);t?t.last=p.length:u.set(e,{first:p.length,last:p.length})},v=e=>{for(let t of e.inputs)_(t.surface);e.output&&_(e.output.surface),p.push(e)};for(let[t,i]of s.entries()){let a=t!==2,o=t===1||t===3,s=t===0||t===4,c=i.at(-1).outputShape.height,l=a?Math.max(1,Math.floor(r*c/e.inputShape.height)):c,u=[];for(let t=0;t<c;t+=l)u.push(ft(e,i,{start:t,end:Math.min(t+l,c)}));let f=new Map;if(o)for(let{node:e}of i.slice(0,-1)){let n=Math.max(...u.map(t=>{let{start:n,end:r}=t.get(e.id);return r-n}))+2;f.set(e.id,n),d[t].set(e.id,h(e.id,n))}let p=new Map;for(let[r,a]of u.entries()){let c=e=>{if(g.has(e))return{surface:e,origin:0,ring:0};let n=f.get(e);if(n)return{surface:e,origin:0,ring:n};let i=a.get(e),o=`${t}/${r}/${e}`;return d[t].set(o,h(e,i.end-i.start)),{surface:o,origin:i.start,ring:0}};if(s){let n=a.get(e.spec.input);v({kind:`pack`,column:0,stage:t,rows:n,inputs:[],output:c(e.spec.input)}),m+=(n.end-n.start)*e.inputShape.width}for(let e of i){let{node:n}=e,{start:r,end:i}=a.get(n.id),s=o?Math.max(r,p.get(n.id)??0):r;s!==i&&(v({kind:`network`,column:0,stage:t,node:e,rows:{start:s,end:i},inputs:ut(n).map(c),output:c(n.id)}),p.set(n.id,i))}if(t===4){let{start:r,end:i}=a.get(e.spec.output);r<n&&v({kind:`output`,column:0,stage:t,rows:{start:r,end:Math.min(i,n)},inputs:[c(e.spec.output)]})}}}let[y,b,x,S]=c,C=l.get(y),w=l.get(x),T=l.get(S),E=l.get(b);d[1].set(b,E),d[2].set(b,E);let D=d.map((e,t)=>{if(t===1||t===3)return[...e.values()].reduce((e,t)=>e+t,0);if(t===2)return gt(f,u,e,b);let n=new Map;for(let[t,r]of e){let e=t.split(`/`,2).join(`/`),i=n.get(e);i||n.set(e,i=new Map),i.set(t,r)}return Math.max(...[...n.values()].map(e=>gt(f,u,e)))}),ee=Math.max(C+D[0],C+D[1],C+w+D[2],C+w+T+D[3],T+D[4]);f.set(y,{size:C,offset:ee-C}),f.set(x,{size:w,offset:ee-C-w}),f.set(S,{size:T,offset:0});let O=E;for(let[e,t]of d[1])e!==b&&(f.set(e,{size:t,offset:O}),O+=t);O=T;for(let[e,t]of d[3])f.set(e,{size:t,offset:O}),O+=t;for(let e of d[4].keys())f.get(e).offset+=T;let te=Math.max(80,t*n*16);return{image:e,columns:a,overlap:o,surfaces:f,arenaBytes:ee,outputBytes:te,largestBinding:Math.max(te,...[...f.values()].map(({size:e})=>e)),band:r,jobs:a.flatMap((e,t)=>p.map(e=>({...e,column:t}))),inputPixelCount:m*a.length}}var vt=1e-9,yt=1.2,bt=8,xt=class{_rates=new Map;_rate(e){let t=this._rates.get(e);if(!t?.length)return vt;let n=t.toSorted((e,t)=>e-t);return n[Math.ceil(n.length*.75)-1]}next(e,t,n){let r=t,i=0,a=new Map;for(;r<e.length;){let{stage:o,work:s}=e[r],c=a.get(o)??this._rate(o),l=c*s;if(r>t&&(i+l)*yt>n)break;i+=l,a.set(o,c),r++}return{end:r,expected:i,stageRates:a}}observe(e,t){if(!(t>0&&Number.isFinite(t)))return;let n=Math.max(.25,Math.min(4,t/e.expected));for(let[t,r]of e.stageRates){let e=r*n,i=this._rates.get(t);i||this._rates.set(t,i=[]),i.push(e),i.length>bt&&i.shift()}}};function j(e){return e?.arena?`read_write`:`read`}function St(e){return e?.rows?`
  firstRow: u32, endRow: u32, inputOrigin0: u32, inputOrigin1: u32,
  outputOrigin: u32, inputRing0: u32, inputRing1: u32, outputRing: u32,`:``}function Ct(e,t,n,r){switch(t){case`image`:return e;case`window`:return`(${e} - params.${n})`;case`ring`:return`(${e} % params.${r})`}}function wt(e,t,n=0){let r=e?.rows;return r?Ct(t,r.inputs[n],`inputOrigin${n}`,`inputRing${n}`):t}function Tt(e,t){let n=e?.rows;return n?Ct(t,n.output,`outputOrigin`,`outputRing`):t}function Et(e){let t=e?.rows;return(e?.arena?`arena/`:``)+(t?`rows/${t.inputs.join(`+`)}/${t.output}/`:``)}var Dt={arena:!0};function Ot({origin:e,ring:t}){return t?`ring`:e?`window`:`image`}function kt(e,t){let{start:n,end:r}=e.rows;return n===0&&r===t&&e.inputs.every(({origin:e,ring:t})=>!e&&!t)&&e.output.origin===0&&e.output.ring===0}function At(e){return{arena:!0,rows:{inputs:e.inputs.map(Ot),output:Ot(e.output)}}}function jt(e,t,n,r){let{start:i,end:a}=n.rows,o=a-i;switch(e.kind){case`gemm`:return[Math.ceil(r.width*o/e.width),t[1],t[2]];case`subpixel`:{let n=Math.ceil(a/2)-Math.floor(i/2);return[Math.ceil(Math.ceil(r.width/2)*n/e.width),t[1],t[2]]}case`quad-decoder`:case`quad`:return[t[0],Math.ceil((o+i%2)/e.height),1];case`quad-pool`:return[t[0],Math.ceil(o*2/e.height),1];case`pool`:case`rgb`:return[t[0],Math.ceil(o/8),t[2]]}}var Mt=e=>Math.ceil(e.channels/4),Nt=(e,t)=>[Math.ceil(e/8),Math.ceil(t/8),1],Pt=4096,Ft=class{_resources;_queries=[];_resolve;_readback;_indices=new Map;constructor(e,t,n){this._resources=t;for(let[e,t]of n.entries()){let n=t.node?.node;if(!n)continue;let r=n.op===`fusedConvReluMaxPool2d`?`${n.conv.id}+${n.id}`:n.id;this._indices.set(e,{index:this._indices.size*2,id:r})}let r=this._indices.size*2;try{for(let n=0;n<r;n+=Pt)this._queries.push(t.track(`gpu-query-set`,e.createQuerySet({type:`timestamp`,count:Math.min(Pt,r-n)})));this._resolve=t.track(`gpu-buffer`,e.createBuffer({size:r*8,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC})),this._readback=t.track(`gpu-buffer`,e.createBuffer({size:r*8,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}))}catch(e){throw this.dispose(),e}}writes(e){let t=this._indices.get(e);if(!t)return;let n=t.index%Pt;return{querySet:this._queries[Math.floor(t.index/Pt)],beginningOfPassWriteIndex:n,endOfPassWriteIndex:n+1}}resolve(e){for(let[t,n]of this._queries.entries())e.resolveQuerySet(n,0,n.count,this._resolve,t*Pt*8);e.copyBufferToBuffer(this._resolve,0,this._readback,0,this._readback.size)}async read(){await this._readback.mapAsync(GPUMapMode.READ);let e=new BigUint64Array(this._readback.getMappedRange()),t=new Map;for(let{index:n,id:r}of this._indices.values()){let i=Number(e[n+1]-e[n])/1e6;t.set(r,(t.get(r)??0)+i)}let n=[...t].map(([e,t])=>({id:e,durationMs:t}));return{totalMs:n.reduce((e,t)=>e+t.durationMs,0),layers:n}}dispose(){let{_resolve:e,_readback:t}=this;t?.mapState===`mapped`&&t.unmap();for(let e of this._queries)this._resources.release(`gpu-query-set`,e,()=>e.destroy());e&&this._resources.release(`gpu-buffer`,e,()=>e.destroy()),t&&this._resources.release(`gpu-buffer`,t,()=>t.destroy())}},It=class e{_device;_resources;plan;width;height;output;_jobs;_arena;_params;_pacing=new xt;_work;_lastBindings;_lastAlpha=!1;_inputScale=1;_disposed=!1;static describe(e,t,n,r,i,a,o){let s=e.image.inputShape.channels/3,c={key:`rows/pack/${s}/${r}/${i}`,code:_e(`fp16`,s,r,i)},l={key:`${c.key}/alpha`,code:_e(`fp16`,s,r,i,!0)},u={key:`rows/output/${r}/${i}`,code:ge(r,i)},d={key:`${u.key}/alpha`,code:ge(r,i,!0)},f=new Map,p=new Map,m=(e,t,n)=>{let r=`${Et(n)}${t.spec.key}`,i=p.get(r);return i||(i=o(e,n),p.set(r,i)),i},h=[];for(let r of e.jobs){let{rows:{start:i,end:o}}=r,s=e.image.inputShape.width,{inputX:p,outputX:g,outputWidth:_}=e.columns[r.column];if(r.kind===`pack`){h.push({job:r,pipeline:c,alpha:l,groups:Nt(s,o-i),params:[t,n,s,o-i,p,i,0],scaleWord:6});continue}if(r.kind===`output`){h.push({job:r,pipeline:u,alpha:d,groups:Nt(_,o-i),params:[t,s,i,o-i,r.inputs[0].origin,0,g,p,_],scaleWord:5});continue}let{node:v,outputShape:y}=r.node,b=f.get(v.id);b||(b=a(v,y),f.set(v.id,b));let[x,S]=ut(v).map(t=>e.image.valueShapes.get(t)),C;if(S?C=[y.width,y.height,Mt(y),Mt(x)+Mt(S),x.width,x.height,S.width,S.height]:(C=[x.width,x.height,y.width,y.height],v.op!==`maxPool2d`&&!b.spec.quad&&C.push(Mt(x)),b.spec.quad||C.push(Mt(y))),kt(r,y.height)){h.push({job:r,pipeline:m(v,b,Dt),groups:b.dispatch,params:C,node:b});continue}let w=m(v,b,At(r));h.push({job:r,pipeline:w,groups:jt(w.rowTile,b.dispatch,r,y),params:[i,o,r.inputs[0].origin,r.inputs[1]?.origin??0,r.output.origin,r.inputs[0].ring,r.inputs[1]?.ring??0,r.output.ring,...C],node:b})}return h}static uniformStride(e){return Math.ceil(64/e.minUniformBufferOffsetAlignment)*e.minUniformBufferOffsetAlignment}constructor(t,n,r,i,a,o,s,c){this._device=t,this._resources=n,this.plan=r,this.width=i,this.height=a,this.output=o,this._work=r.jobs.map(e=>({stage:e.stage,work:ct(r,e)})),this._arena=n.track(`gpu-buffer`,t.createBuffer({label:`oidn/rows/activations`,size:r.arenaBytes,usage:GPUBufferUsage.STORAGE}));let l=e.uniformStride(t.limits),u;try{this._params=u=n.track(`gpu-buffer`,t.createBuffer({label:`oidn/rows/params`,size:l*s.length,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,mappedAtCreation:!0}));let e=u.getMappedRange(),r=new Uint32Array(e),i=new Float32Array(e);for(let[e,t]of s.entries())r.set(t.params,e*l/4),t.scaleWord!==void 0&&(i[e*l/4+t.scaleWord]=this._inputScale);u.unmap(),this._jobs=s.map((e,t)=>{let{job:n}=e,r=n.inputs.map(({surface:e})=>this._binding(e));e.node?.weights&&e.node.bias&&r.push({buffer:e.node.weights},{buffer:e.node.bias}),n.output&&r.push(this._binding(n.output.surface)),r.push({buffer:this._params,offset:t*l,size:Math.ceil(e.params.length/4)*16});let i=c.get(e.pipeline.key),a=e.alpha&&c.get(e.alpha.key),o=r.map((e,t)=>({resource:e,binding:t}));return{spec:e,pipeline:i,alphaPipeline:a,inputs:o,group:n.kind===`network`?this._bindings(i,o):void 0}})}catch(e){throw n.release(`gpu-buffer`,u,()=>u.destroy()),n.release(`gpu-buffer`,this._arena,()=>this._arena.destroy()),e}}_binding(e){return{buffer:this._arena,...this.plan.surfaces.get(e)}}_bindings(e,t){return this._device.createBindGroup({layout:e.getBindGroupLayout(0),entries:t})}createProfile(){return new Ft(this._device,this._resources,this.plan.jobs)}setInputScale(t){if(t===this._inputScale)return;this._inputScale=t;let n=e.uniformStride(this._device.limits),r=new Float32Array([t]);for(let[e,{spec:t}]of this._jobs.entries())t.scaleWord!==void 0&&this._device.queue.writeBuffer(this._params,e*n+t.scaleWord*4,r)}nextBatch(e,t){return this._pacing.next(this._work,e,t)}observeBatch(e,t){this._pacing.observe(e,t)}_pipeline(e,t){return t?e.alphaPipeline??e.pipeline:e.pipeline}submit(e,t,n,r,i,a){if(this._disposed)throw Error(`Layered OIDN workspace is disposed`);if(!this._lastBindings||i!==this._lastAlpha||e.some((e,t)=>this._lastBindings[t]!==e)){for(let t of this._jobs){if(t.spec.job.kind===`network`)continue;let n=t.spec.job.kind===`pack`?[...e.map(e=>({buffer:e})),...t.inputs.map(({resource:e})=>e)]:[t.inputs[0].resource,{buffer:e[0]},{buffer:this.output},t.inputs[1].resource];t.group=this._bindings(this._pipeline(t,i),n.map((e,t)=>({resource:e,binding:t})))}this._lastBindings=[...e],this._lastAlpha=i}let o=this._device.createCommandEncoder({label:`oidn/rows`});r&&o.copyBufferToBuffer(e[0],0,this.output,0,this.width*this.height*16);for(let e=t;e<n;e++){let t=this._jobs[e],{spec:n,group:r}=t,s=this._pipeline(t,i),c=n.job.node?.node.id??n.job.kind,l=o.beginComputePass({label:`oidn/rows/${c}`,timestampWrites:a?.writes(e)});l.setPipeline(s),l.setBindGroup(0,r),l.dispatchWorkgroups(...n.groups),l.end()}n===this._jobs.length&&a?.resolve(o),this._device.queue.submit([o.finish()])}get bytes(){return this._params.size+this._arena.size+this.output.size}dispose(){this._disposed=!0;for(let e of[this._params,this._arena,this.output])this._resources.release(`gpu-buffer`,e,()=>e.destroy());this._lastBindings=void 0}},M={MAP_READ:1,MAP_WRITE:2,COPY_SRC:4,COPY_DST:8,INDEX:16,VERTEX:32,UNIFORM:64,STORAGE:128,INDIRECT:256,QUERY_RESOLVE:512},Lt={READ:1,WRITE:2},Rt=class{_stats=new Map;track(e,t){let n=this._stats.get(e);return n||(n={created:0,destroyed:0,live:0,peakLive:0,resources:new Set},this._stats.set(e,n)),n.resources.has(t)?t:(n.resources.add(t),n.created++,n.live++,n.peakLive=Math.max(n.peakLive,n.live),t)}release(e,t,n){if(!t)return!1;let r=this._stats.get(e);if(!r?.resources.delete(t))return!1;try{n()}finally{r.destroyed++,r.live--}return!0}snapshot(e=0){let t=0,n=0,r=0,i=0,a={};for(let[e,o]of this._stats){let s={created:o.created,destroyed:o.destroyed,live:o.live,peakLive:o.peakLive};a[e]=s,t+=s.live,n+=s.created,r+=s.destroyed,i+=s.peakLive}return{live:t,created:n,destroyed:r,peakLive:i,pending:e,byKind:a}}},zt=8,Bt=10,Vt=9;function Ht(e,t,n=!1){let r=e===`fp16`?2:4;return(100*t+(n?Vt*t*4:0))*4*r}function Ut(e){return e===`fp16`?`vec4<f16>`:`vec4<f32>`}function Wt(e){return e===`fp16`?`enable f16;
`:``}function Gt(e,t,n){let r=e=>`${n}[weightBase + ${e}u]`;return e===`fp16`?`
        let inputValue = vec4<f16>(${t});
        var partial = vec4<f16>(0.0h);
        partial = fma(${r(0)}, vec4<f16>(inputValue.x), partial);
        partial = fma(${r(1)}, vec4<f16>(inputValue.y), partial);
        partial = fma(${r(2)}, vec4<f16>(inputValue.z), partial);
        partial = fma(${r(3)}, vec4<f16>(inputValue.w), partial);
        acc += vec4<f32>(partial);
`:`
        let inputValue = vec4<f32>(${t});
        acc = fma(vec4<f32>(${r(0)}), vec4<f32>(inputValue.x), acc);
        acc = fma(vec4<f32>(${r(1)}), vec4<f32>(inputValue.y), acc);
        acc = fma(vec4<f32>(${r(2)}), vec4<f32>(inputValue.z), acc);
        acc = fma(vec4<f32>(${r(3)}), vec4<f32>(inputValue.w), acc);
`}function Kt(e,t,n,r=!1,i){if(!Number.isInteger(n)||n<1)throw Error(`Final RGB shader requires positive input blocks, got ${n}`);let a=Ut(e),o=100*n,s=Vt*n*4,c=t===`relu`?`max(acc, vec4<f32>(0.0))`:`acc`,l=Gt(e,`inputTile[patchBase + inputBlock]`,r?`weightTile`:`weights`),u=i?.rows!==void 0,d=u?`(gid.y + params.firstRow)`:`gid.y`;return`${Wt(e)}
struct Params {${St(i)}
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}

@group(0) @binding(0) var<storage, ${j(i)}> inputData: array<${a}>;
@group(0) @binding(1) var<storage, read> weights: array<${a}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<vec4<f32>>;
@group(0) @binding(4) var<uniform> params: Params;

var<workgroup> inputTile: array<${a}, ${o}>;
${r?`var<workgroup> weightTile: array<${a}, ${s}>;`:``}

@compute @workgroup_size(${zt}, ${zt}, 1)
fn main(
  @builtin(local_invocation_id) localId: vec3<u32>,
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(workgroup_id) workgroupId: vec3<u32>
) {
  let localLinear = localId.y * ${zt}u + localId.x;
  for (
    var loadIndex = localLinear;
    loadIndex < ${o}u;
    loadIndex += 64u
  ) {
    let tilePixel = loadIndex / ${n}u;
    let inputBlock = loadIndex % ${n}u;
    let tileX = tilePixel % ${Bt}u;
    let tileY = tilePixel / ${Bt}u;
    let inputX = i32(workgroupId.x * ${zt}u + tileX) - 1;
    let inputY = i32(workgroupId.y * ${zt}u + tileY${u?` + params.firstRow`:``}) - 1;
    var value = ${a}(0.0);
    if (
      inputX >= 0 && inputX < i32(params.inputWidth) &&
      inputY >= 0 && inputY < i32(params.inputHeight)
    ) {
      let inputIndex =
        (${wt(i,`u32(inputY)`)} * params.inputWidth + u32(inputX)) *
        ${n}u + inputBlock;
      value = inputData[inputIndex];
    }
    inputTile[loadIndex] = value;
  }

${r?`  for (
    var loadIndex = localLinear;
    loadIndex < ${s}u;
    loadIndex += 64u
  ) {
    weightTile[loadIndex] = weights[loadIndex];
  }

`:``}  // Out-of-range invocations must reach this barrier before returning.
  workgroupBarrier();

  let outputInBounds =
    gid.x < params.outputWidth &&
    ${d} < params.${u?`endRow`:`outputHeight`} &&
    gid.z < params.outputBlocks;
  if (!outputInBounds) {
    return;
  }

  var acc = bias[gid.z];
  for (var ky = 0u; ky < 3u; ky++) {
    let inputY = i32(${d}) + i32(ky) - 1;
    if (inputY < 0 || inputY >= i32(params.inputHeight)) {
      continue;
    }
    for (var kx = 0u; kx < 3u; kx++) {
      let inputX = i32(gid.x) + i32(kx) - 1;
      if (inputX < 0 || inputX >= i32(params.inputWidth)) {
        continue;
      }
      let patchBase =
        ((localId.y + ky) * ${Bt}u + localId.x + kx) *
        ${n}u;
      for (var inputBlock = 0u; inputBlock < ${n}u; inputBlock++) {
        let weightBase =
          ((ky * 3u + kx) * ${n}u + inputBlock) * 4u;
        ${l}
      }
    }
  }

  let outputIndex =
    (${Tt(i,d)} * params.outputWidth + gid.x) * 1u + gid.z;
  outputData[outputIndex] = ${c};
}
`}function qt(e,t){return Math.ceil(e/t)*t}function N(e){return Math.ceil(e/4)}function P(e){return e===`fp16`?`vec4<f16>`:`vec4<f32>`}function F(e){return e===`fp16`?`enable f16;
`:``}function I(e,t){return t===`fp16`?`vec4<f16>(${e})`:e}function L(e,t){return t===`relu`?`max(${e}, vec4<f32>(0.0))`:e}function Jt(e,t,n){return n===`fp32`?`
let inputValue = vec4<f32>(${e});
let weightBase = ${t};
acc = fma(vec4<f32>(weights[weightBase]), vec4<f32>(inputValue.x), acc);
acc = fma(vec4<f32>(weights[weightBase + 1u]), vec4<f32>(inputValue.y), acc);
acc = fma(vec4<f32>(weights[weightBase + 2u]), vec4<f32>(inputValue.z), acc);
acc = fma(vec4<f32>(weights[weightBase + 3u]), vec4<f32>(inputValue.w), acc);
`:`
let inputValue = vec4<f16>(${e});
let weightBase = ${t};
var partial = vec4<f16>(0.0h);
partial = fma(weights[weightBase], vec4<f16>(inputValue.x), partial);
partial = fma(weights[weightBase + 1u], vec4<f16>(inputValue.y), partial);
partial = fma(weights[weightBase + 2u], vec4<f16>(inputValue.z), partial);
partial = fma(weights[weightBase + 3u], vec4<f16>(inputValue.w), partial);
acc += vec4<f32>(partial);
`}function Yt(e,t,n){let r=n===`fp16`?`vec4<f16>`:`vec4<f32>`;return`
let inputValue = ${r}(${e});
let weightBase = ${t};
${n===`fp16`?`var partial = vec4<f16>(0.0h);
partial = fma(subgroupBroadcast(weights[weightBase], 0u), ${r}(inputValue.x), partial);
partial = fma(subgroupBroadcast(weights[weightBase + 1u], 0u), ${r}(inputValue.y), partial);
partial = fma(subgroupBroadcast(weights[weightBase + 2u], 0u), ${r}(inputValue.z), partial);
partial = fma(subgroupBroadcast(weights[weightBase + 3u], 0u), ${r}(inputValue.w), partial);
acc += vec4<f32>(partial);`:`acc = fma(subgroupBroadcast(weights[weightBase], 0u), vec4<f32>(inputValue.x), acc);
acc = fma(subgroupBroadcast(weights[weightBase + 1u], 0u), vec4<f32>(inputValue.y), acc);
acc = fma(subgroupBroadcast(weights[weightBase + 2u], 0u), vec4<f32>(inputValue.z), acc);
acc = fma(subgroupBroadcast(weights[weightBase + 3u], 0u), vec4<f32>(inputValue.w), acc);`}
`}var Xt=[[-1,0],[0,1]],Zt=[[[0],[1,2]],[[0,1],[2]]];function Qt(e,t,n,r,i,a){let o=P(e),s=P(e),c=P(t),l=I(L(`acc`,n),t);return`${F(e)}
struct Params {
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}

@group(0) @binding(0) var<storage, ${j(a)}> inputData: array<${o}>;
@group(0) @binding(1) var<storage, read> weights: array<${s}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${c}>;
@group(0) @binding(4) var<uniform> params: Params;

@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.outputWidth || gid.y >= params.outputHeight || gid.z >= ${i}u) {
    return;
  }
  var acc = bias[gid.z];
  for (var ky = 0u; ky < 3u; ky++) {
    let inputY = i32(gid.y) + i32(ky) - 1;
    if (inputY < 0 || inputY >= i32(params.inputHeight)) { continue; }
    for (var kx = 0u; kx < 3u; kx++) {
      let inputX = i32(gid.x) + i32(kx) - 1;
      if (inputX < 0 || inputX >= i32(params.inputWidth)) { continue; }
      let pixelBase = (u32(inputY) * params.inputWidth + u32(inputX)) * ${r}u;
      for (var inputBlock = 0u; inputBlock < ${r}u; inputBlock++) {
        ${Jt(`inputData[pixelBase + inputBlock]`,`((((gid.z * 3u + ky) * 3u + kx) * ${r}u + inputBlock) * 4u)`,e)}
      }
    }
  }
  let outputIndex = (gid.y * params.outputWidth + gid.x) * ${i}u + gid.z;
  outputData[outputIndex] = ${l};
}
`}function $t(e,t,n,r,i,a){let o=P(e),s=P(e),c=P(t),l=I(L(`acc`,n),t);return`${F(e)}
enable subgroups;
struct Params {
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}
@group(0) @binding(0) var<storage, ${j(a)}> inputData: array<${o}>;
@group(0) @binding(1) var<storage, read> weights: array<${s}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${c}>;
@group(0) @binding(4) var<uniform> params: Params;

@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let outputInBounds =
    gid.x < params.outputWidth && gid.y < params.outputHeight;
  var acc = bias[gid.z];
  for (var ky = 0u; ky < 3u; ky++) {
    let inputY = i32(gid.y) + i32(ky) - 1;
    let clampedY = u32(clamp(inputY, 0, i32(params.inputHeight) - 1));
    for (var kx = 0u; kx < 3u; kx++) {
      let inputX = i32(gid.x) + i32(kx) - 1;
      let clampedX = u32(clamp(inputX, 0, i32(params.inputWidth) - 1));
      let inputInBounds =
        outputInBounds && inputX >= 0 && inputY >= 0 &&
        inputX < i32(params.inputWidth) && inputY < i32(params.inputHeight);
      let pixelBase =
        (clampedY * params.inputWidth + clampedX) * ${r}u;
      for (var inputBlock = 0u; inputBlock < ${r}u; inputBlock++) {
        ${Yt(`select(${o}(0.0), inputData[pixelBase + inputBlock], inputInBounds)`,`((((gid.z * 3u + ky) * 3u + kx) * ${r}u + inputBlock) * 4u)`,e)}
      }
    }
  }
  if (outputInBounds) {
    let outputIndex =
      (gid.y * params.outputWidth + gid.x) * ${i}u + gid.z;
    outputData[outputIndex] = ${l};
  }
}
`}function en(e,t,n,r,i,a){let o=P(e),s=P(t),c=I(L(`acc`,n),t),l=100*r;return`${F(e)}
struct Params {
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}
@group(0) @binding(0) var<storage, ${j(a)}> inputData: array<${o}>;
@group(0) @binding(1) var<storage, read> weights: array<${o}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${s}>;
@group(0) @binding(4) var<uniform> params: Params;

var<workgroup> inputPatch: array<${o}, ${l}>;

@compute @workgroup_size(8, 8, 1)
fn main(
  @builtin(local_invocation_id) localId: vec3<u32>,
  @builtin(workgroup_id) workgroupId: vec3<u32>
) {
  let localLinear =
    localId.y * 8u + localId.x;
  for (
    var loadIndex = localLinear;
    loadIndex < ${l}u;
    loadIndex += 64u
  ) {
    let patchPixel = loadIndex / ${r}u;
    let inputBlock = loadIndex % ${r}u;
    let patchX = patchPixel % 10u;
    let patchY = patchPixel / 10u;
    let inputX =
      i32(workgroupId.x * 8u + patchX) - 1;
    let inputY =
      i32(workgroupId.y * 8u + patchY) - 1;
    var value = ${o}(0.0);
    if (
      inputX >= 0 && inputX < i32(params.inputWidth) &&
      inputY >= 0 && inputY < i32(params.inputHeight)
    ) {
      let inputIndex =
        (u32(inputY) * params.inputWidth + u32(inputX)) *
        ${r}u + inputBlock;
      value = inputData[inputIndex];
    }
    inputPatch[loadIndex] = value;
  }
  workgroupBarrier();

  let outputX =
    workgroupId.x * 8u + localId.x;
  let outputY =
    workgroupId.y * 8u + localId.y;
  let outputBlock = workgroupId.z;
  if (
    outputX >= params.outputWidth || outputY >= params.outputHeight ||
    outputBlock >= ${i}u
  ) {
    return;
  }

  var acc = bias[outputBlock];
  for (var ky = 0u; ky < 3u; ky++) {
    for (var kx = 0u; kx < 3u; kx++) {
      let patchBase =
        ((localId.y + ky) * 10u + localId.x + kx) *
        ${r}u;
      for (var inputBlock = 0u; inputBlock < ${r}u; inputBlock++) {
        ${Jt(`inputPatch[patchBase + inputBlock]`,`((((outputBlock * 3u + ky) * 3u + kx) * ${r}u + inputBlock) * 4u)`,e)}
      }
    }
  }
  let outputIndex =
    (outputY * params.outputWidth + outputX) * ${i}u + outputBlock;
  outputData[outputIndex] = ${c};
}
`}function tn(e,t,n,r,i){let a=P(e),o=L(`acc`,t);return`${F(e)}
struct Params {
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}
@group(0) @binding(0) var<storage, ${j(i)}> inputData: array<${a}>;
@group(0) @binding(1) var<storage, read> weights: array<${a}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${a}>;
@group(0) @binding(4) var<uniform> params: Params;

@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.outputWidth || gid.y >= params.outputHeight || gid.z >= ${r}u) {
    return;
  }
  var pooled = vec4<f32>(-3.402823466e+38);
  for (var py = 0u; py < 2u; py++) {
    let centerY = gid.y * 2u + py;
    if (centerY >= params.inputHeight) { continue; }
    for (var px = 0u; px < 2u; px++) {
      let centerX = gid.x * 2u + px;
      if (centerX >= params.inputWidth) { continue; }
      var acc = bias[gid.z];
      for (var ky = 0u; ky < 3u; ky++) {
        let inputY = i32(centerY) + i32(ky) - 1;
        if (inputY < 0 || inputY >= i32(params.inputHeight)) { continue; }
        for (var kx = 0u; kx < 3u; kx++) {
          let inputX = i32(centerX) + i32(kx) - 1;
          if (inputX < 0 || inputX >= i32(params.inputWidth)) { continue; }
          let pixelBase = (u32(inputY) * params.inputWidth + u32(inputX)) * ${n}u;
          for (var inputBlock = 0u; inputBlock < ${n}u; inputBlock++) {
            ${Jt(`inputData[pixelBase + inputBlock]`,`((((gid.z * 3u + ky) * 3u + kx) * ${n}u + inputBlock) * 4u)`,e)}
          }
        }
      }
      pooled = max(pooled, ${o});
    }
  }
  let outputIndex = (gid.y * params.outputWidth + gid.x) * ${r}u + gid.z;
  outputData[outputIndex] = ${I(`pooled`,e)};
}
`}function nn(e,t,n,r){let i=P(e),a=r?.rows!==void 0,o=a?`(gid.y + params.firstRow)`:`gid.y`;return`${F(e)}
struct Params {${St(r)}
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  outputBlocks: u32,
}
@group(0) @binding(0) var<storage, ${j(r)}> inputData: array<${i}>;
@group(0) @binding(1) var<storage, read_write> outputData: array<${i}>;
@group(0) @binding(2) var<uniform> params: Params;

@compute @workgroup_size(8, 8, 1)
fn main(
  @builtin(global_invocation_id) gid: vec3<u32>${n?`,
  @builtin(num_workgroups) groupCount: vec3<u32>`:``}
) {
  ${n?`let linearX = gid.x + gid.z * groupCount.x * 8u;
  let outputBlock = linearX % ${t}u;
  let outputX = linearX / ${t}u;`:`let outputBlock = gid.z;
  let outputX = gid.x;`}
  if (
    outputX >= params.outputWidth ||
    ${o} >= params.${a?`endRow`:`outputHeight`} ||
    outputBlock >= ${t}u
  ) {
    return;
  }
  var pooled = vec4<f32>(-3.402823466e+38);
  for (var py = 0u; py < 2u; py++) {
    let inputY = ${o} * 2u + py;
    if (inputY >= params.inputHeight) { continue; }
    for (var px = 0u; px < 2u; px++) {
      let inputX = outputX * 2u + px;
      if (inputX >= params.inputWidth) { continue; }
      let inputIndex =
        (${wt(r,`inputY`)} * params.inputWidth + inputX) * ${t}u + outputBlock;
      pooled = max(pooled, vec4<f32>(inputData[inputIndex]));
    }
  }
  let outputIndex =
    (${Tt(r,o)} * params.outputWidth + outputX) * ${t}u + outputBlock;
  outputData[outputIndex] = ${I(`pooled`,e)};
}
`}function R(e){let[t,n]=e.workgroupSize;return{workgroupX:t,workgroupY:n,rowsPerThread:e.rowsPerThread,tileM:n*e.rowsPerThread,tileNBlocks:t,tileKBlocks:8}}function rn(e){let t=R(e),n=e.sharedLayout===`padded`||e.sharedLayout===`padded-input`,r=e.sharedLayout===`padded`||e.sharedLayout===`padded-weights`;return{input:t.tileM*t.tileKBlocks+(n?t.workgroupY:0),weights:t.tileKBlocks*t.tileNBlocks*(r?5:4)}}function an(e,t){return t.sharedLayout===`padded`||t.sharedLayout===`padded-input`?`(${e}) + (${e}) / ${t.rowsPerThread*8}u`:e}function on(e,t){return t.sharedLayout===`padded`||t.sharedLayout===`padded-weights`?`(${e}) + (${e}) / 4u`:e}function sn(e,t,n){return e===`fp16`&&(t.loadMode===`packed-all`||n&&t.loadMode===`packed-weights`)}function cn(e,t){return t?`bitcast<vec4<f16>>(${e})`:e}function ln(e,t){let{rowsPerThread:n,tileNBlocks:r,tileKBlocks:i}=R(t);if(!t.unrollRows||t.accumulationOrder===`row-major`)return un(e,t);let a=`(tileK * ${r}u + localId.x) * ${t.sharedLayout===`padded`||t.sharedLayout===`padded-weights`?5:4}u`,o=Array.from({length:n},(e,t)=>t),s=P(e);return`
    ${e===`fp16`?o.map(e=>`var partial${e} = vec4<f16>(0.0h);`).join(`
    `):``}
    for (var tileK = 0u; tileK < ${i}u; tileK++) {
      let weightBase = ${a};
      let w0 = weightTile[weightBase];
      let w1 = weightTile[weightBase + 1u];
      let w2 = weightTile[weightBase + 2u];
      let w3 = weightTile[weightBase + 3u];
      ${o.map(r=>{let a=an(`(localId.y * ${n}u + ${r}u) * ${i}u + tileK`,t),o=e===`fp16`?`partial${r}`:`acc[${r}]`;return`let v${r} = inputTile[${a}];\n      `+[`x`,`y`,`z`,`w`].map((e,t)=>`${o} = fma(w${t}, ${s}(v${r}.${e}), ${o});`).join(`
      `)}).join(`
      `)}
    }
    ${e===`fp16`?o.map(e=>`acc[${e}] += vec4<f32>(partial${e});`).join(`
    `):``}
`}function un(e,t){let{rowsPerThread:n,tileNBlocks:r,tileKBlocks:i}=R(t),a=an(`tileSpatial * ${i}u + tileK`,t),o=`(tileK * ${r}u + localId.x) * ${t.sharedLayout===`padded`||t.sharedLayout===`padded-weights`?5:4}u`;if(t.accumulationOrder===`row-major`){let t=P(e),r=e===`fp16`?`partial`:`acc[row]`;return`
    for (var row = 0u; row < ${n}u; row++) {
      ${e===`fp16`?`var partial = vec4<f16>(0.0h);`:``}
      let tileSpatial = localId.y * ${n}u + row;
      for (var tileK = 0u; tileK < ${i}u; tileK++) {
        let weightBase = ${o};
        let inputValue = inputTile[${a}];
        ${r} = fma(weightTile[weightBase], ${t}(inputValue.x), ${r});
        ${r} = fma(weightTile[weightBase + 1u], ${t}(inputValue.y), ${r});
        ${r} = fma(weightTile[weightBase + 2u], ${t}(inputValue.z), ${r});
        ${r} = fma(weightTile[weightBase + 3u], ${t}(inputValue.w), ${r});
      }
      ${e===`fp16`?`acc[row] += vec4<f32>(partial);`:``}
    }
`}return e===`fp16`?`
    var partial: array<vec4<f16>, ${n}>;
    for (var row = 0u; row < ${n}u; row++) {
      partial[row] = vec4<f16>(0.0h);
    }
    for (var tileK = 0u; tileK < ${i}u; tileK++) {
      let weightBase =
        ${o};
      for (var row = 0u; row < ${n}u; row++) {
        let tileSpatial =
          localId.y * ${n}u + row;
        let inputValue =
          inputTile[${a}];
        partial[row] = fma(
          weightTile[weightBase],
          vec4<f16>(inputValue.x),
          partial[row]
        );
        partial[row] = fma(
          weightTile[weightBase + 1u],
          vec4<f16>(inputValue.y),
          partial[row]
        );
        partial[row] = fma(
          weightTile[weightBase + 2u],
          vec4<f16>(inputValue.z),
          partial[row]
        );
        partial[row] = fma(
          weightTile[weightBase + 3u],
          vec4<f16>(inputValue.w),
          partial[row]
        );
      }
    }
    for (var row = 0u; row < ${n}u; row++) {
      acc[row] += vec4<f32>(partial[row]);
    }
`:`
    for (var tileK = 0u; tileK < ${i}u; tileK++) {
      let weightBase =
        ${o};
      for (var row = 0u; row < ${n}u; row++) {
        let tileSpatial =
          localId.y * ${n}u + row;
        let inputValue =
          inputTile[${a}];
        acc[row] = fma(
          weightTile[weightBase],
          vec4<f32>(inputValue.x),
          acc[row]
        );
        acc[row] = fma(
          weightTile[weightBase + 1u],
          vec4<f32>(inputValue.y),
          acc[row]
        );
        acc[row] = fma(
          weightTile[weightBase + 2u],
          vec4<f32>(inputValue.z),
          acc[row]
        );
        acc[row] = fma(
          weightTile[weightBase + 3u],
          vec4<f32>(inputValue.w),
          acc[row]
        );
      }
    }
`}function dn(e,t,n,r,i=``){let{workgroupX:a,workgroupY:o,tileM:s,tileKBlocks:c}=R(n),l=t?`params.outputWidth`:`params.inputWidth`,u=t?`params.outputHeight`:`params.inputHeight`,d=n.addressMode===`base-offset`,f=r?r.blocks.map((e,t)=>`cachedBase${t}[load] = (${t===r.upsampled?`y / 2u`:`y`} * params.source${t}Width + ${t===r.upsampled?`x / 2u`:`x`}) * ${e}u;`).join(`
    `):`cachedBase0[load] = (y * params.inputWidth + x) * ${e}u;`,p=s*c/(a*o);return`
  ${d?`var cachedBase0: array<u32, ${p}>;
  ${r?`var cachedBase1: array<u32, ${p}>;`:``}`:`var cachedX: array<u32, ${p}>;
  var cachedY: array<u32, ${p}>;`}
  var cachedMask: array<u32, ${p}>;
  for (var load = 0u; load < ${p}u; load++) {
    let loadIndex = localLinear + load * ${a*o}u;
    let spatial = workgroupId.x * ${s}u + ${i}loadIndex / ${c}u;
    let x = spatial % params.outputWidth;
    let y = spatial / params.outputWidth;
    ${d?f:`cachedX[load] = x;
    cachedY[load] = y;`}
    let columns =
      select(0u, 0x049u, x > 0u && x - 1u < ${l}) |
      select(0u, 0x092u, x < ${l}) |
      select(0u, 0x124u, x + 1u < ${l});
    let rows =
      select(0u, 0x007u, y > 0u && y - 1u < ${u}) |
      select(0u, 0x038u, y < ${u}) |
      select(0u, 0x1c0u, y + 1u < ${u});
    cachedMask[load] = select(0u, columns & rows, spatial < spatialCount)${d&&r?` | ((x & 1u) << 9u) | ((y & 1u) << 10u)`:``};
  }
  var channelBlock = (localLinear % ${c}u) % ${e}u;
  var filterPosition = (localLinear % ${c}u) / ${e}u;
`}function fn(e,t){let{tileKBlocks:n}=R(t);return`
    channelBlock += ${n%e}u;
    let carry = channelBlock >= ${e}u;
    channelBlock -= select(0u, ${e}u, carry);
    filterPosition += ${Math.floor(n/e)}u + select(0u, 1u, carry);
`}function pn(e,t,n){let{workgroupX:r,workgroupY:i,tileM:a,tileKBlocks:o}=R(n);return`
    let inputBlock = channelBlock;
    let kernelY = filterPosition / 3u;
    let kernelX = filterPosition % 3u;
    for (var load = 0u; load < ${a*o/(r*i)}u; load++) {
      let loadIndex = localLinear + load * ${r*i}u;
      var value = ${e}(0.0);
      if (filterPosition < 9u && (cachedMask[load] & (1u << filterPosition)) != 0u) {
        ${n.addressMode===`base-offset`?``:`let inputX = i32(cachedX[load]) + i32(kernelX) - 1;
        let inputY = i32(cachedY[load]) + i32(kernelY) - 1;`}
        ${t}
      }
      inputTile[${an(`loadIndex`,n)}] = value;
    }
`}function mn(e,t,n,r,i,a,o){let{workgroupX:s,workgroupY:c,rowsPerThread:l,tileM:u,tileNBlocks:d,tileKBlocks:f}=R(a),{addressMode:p,weightLayout:m}=a,h=P(e),g=P(t),_=sn(e,a,!1),v=sn(e,a,!0),y=_?`vec2<u32>`:h,b=v?`vec2<u32>`:h,x=I(L(`acc[row]`,n),t),S=s*c,C=u*f,w=f*d*4,T=o?.rows;if(T&&p!==`incremental`)throw Error(`Row kernels need incremental GEMM addressing, got ${p}`);let E=T?`params.firstRow * params.outputWidth + `:``,D=T&&T.output!==`image`?`(${Tt(o,`spatialIndex / params.outputWidth`)} * params.outputWidth + spatialIndex % params.outputWidth)`:`spatialIndex`;return`${F(e)}
struct Params {${St(o)}
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}
@group(0) @binding(0) var<storage, ${j(o)}> inputData: array<${y}>;
@group(0) @binding(1) var<storage, read> weights: array<${b}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${g}>;
@group(0) @binding(4) var<uniform> params: Params;

var<workgroup> inputTile: array<${h}, ${rn(a).input}>;
var<workgroup> weightTile: array<${h}, ${rn(a).weights}>;

@compute @workgroup_size(${s}, ${c}, 1)
fn main(
  @builtin(local_invocation_id) localId: vec3<u32>,
  @builtin(workgroup_id) workgroupId: vec3<u32>
) {
  let spatialBase =
    workgroupId.x * ${u}u +${T?` params.firstRow * params.outputWidth +`:``}
    localId.y * ${l}u;
  let outputBlock =
    workgroupId.y * ${d}u + localId.x;
  let spatialCount = params.outputWidth * params.${T?`endRow`:`outputHeight`};
  var acc: array<vec4<f32>, ${l}>;
  if (outputBlock < ${i}u) {
    for (var row = 0u; row < ${l}u; row++) {
      acc[row] = bias[outputBlock];
    }
  }

  let localLinear =
    localId.y * ${s}u + localId.x;
  ${p===`analytic`?``:dn(r,!1,a,void 0,E)}
  let totalK = ${r*9}u;
  for (var kBase = 0u; kBase < totalK; kBase += ${f}u) {
    ${p===`analytic`?`
    for (
      var loadIndex = localLinear;
      loadIndex < ${C}u;
      loadIndex += ${S}u
    ) {
      let tileSpatial = loadIndex / ${f}u;
      let tileK = loadIndex % ${f}u;
      let inputSpatialIndex =
        workgroupId.x * ${u}u + tileSpatial;
      let kIndex = kBase + tileK;
      var value = ${h}(0.0);
      if (inputSpatialIndex < spatialCount && kIndex < totalK) {
        let outputY = inputSpatialIndex / params.outputWidth;
        let outputX = inputSpatialIndex % params.outputWidth;
        let inputBlock = kIndex % ${r}u;
        let kernelIndex = kIndex / ${r}u;
        let kernelY = kernelIndex / 3u;
        let kernelX = kernelIndex % 3u;
        let inputY = i32(outputY) + i32(kernelY) - 1;
        let inputX = i32(outputX) + i32(kernelX) - 1;
        if (
          inputY >= 0 && inputY < i32(params.inputHeight) &&
          inputX >= 0 && inputX < i32(params.inputWidth)
        ) {
          let inputIndex =
            (u32(inputY) * params.inputWidth + u32(inputX)) *
            ${r}u + inputBlock;
          value = ${cn(`inputData[inputIndex]`,_)};
        }
      }
      inputTile[${an(`loadIndex`,a)}] = value;
    }
    `:pn(h,`
        ${p===`base-offset`?`let offset = (i32(kernelY) - 1) * i32(params.inputWidth) + i32(kernelX) - 1;
        let inputIndex = cachedBase0[load] + u32(offset * ${r}) + inputBlock;`:`let inputIndex = (${wt(o,`u32(inputY)`)} * params.inputWidth + u32(inputX)) *
          ${r}u + inputBlock;`}
        value = ${cn(`inputData[inputIndex]`,_)};
    `,a)}

    for (
      var loadIndex = localLinear;
      loadIndex < ${w}u;
      loadIndex += ${S}u
    ) {
      let tileK = loadIndex / ${d*4}u;
      let outputRemainder = loadIndex % ${d*4}u;
      let tileOutputBlock = outputRemainder / 4u;
      let outputLane = outputRemainder % 4u;
      let loadedOutputBlock =
        workgroupId.y * ${d}u + tileOutputBlock;
      let kIndex = kBase + tileK;
      var value = ${h}(0.0);
      if (loadedOutputBlock < ${i}u && kIndex < totalK) {
        ${m===`k-major`?`
        let weightIndex = (kIndex * ${i}u + loadedOutputBlock) * 4u + outputLane;
        `:p===`analytic`?`
        let inputBlock = kIndex % ${r}u;
        let kernelIndex = kIndex / ${r}u;
        let kernelY = kernelIndex / 3u;
        let kernelX = kernelIndex % 3u;
        let weightIndex =
          ((((loadedOutputBlock * 3u + kernelY) * 3u + kernelX) *
            ${r}u + inputBlock) * 4u + outputLane);
        `:`
        let weightIndex = (loadedOutputBlock * ${r*9}u + kIndex) * 4u + outputLane;
        `}
        value = ${cn(`weights[weightIndex]`,v)};
      }
      weightTile[${on(`loadIndex`,a)}] = value;
    }

    workgroupBarrier();
    ${ln(e,a)}
    workgroupBarrier();
    ${p===`analytic`?``:fn(r,a)}
  }

  if (outputBlock < ${i}u) {
    for (var row = 0u; row < ${l}u; row++) {
      let spatialIndex = spatialBase + row;
      if (spatialIndex < spatialCount) {
        let outputIndex = ${D} * ${i}u + outputBlock;
        outputData[outputIndex] = ${x};
      }
    }
  }
}
`}function hn(e,t,n,r,i,a,o,s){let{workgroupX:c,workgroupY:l,rowsPerThread:u,tileM:d,tileNBlocks:f,tileKBlocks:p}=R(o),{addressMode:m,weightLayout:h}=o,g=P(e),_=P(t),v=sn(e,o,!1),y=sn(e,o,!0),b=v?`vec2<u32>`:g,x=y?`vec2<u32>`:g,S=r[0]+r[1],C=I(L(`acc[row]`,n),t),w=c*l,T=d*p,E=p*f*4,D=(e,t)=>`
          {
            let sourceBlock = ${t};
            ${m===`base-offset`?`let dx = ${e===i?`(i32((cachedMask[load] >> 9u) & 1u) + i32(kernelX) - 1) >> 1u`:`i32(kernelX) - 1`};
            let dy = ${e===i?`(i32((cachedMask[load] >> 10u) & 1u) + i32(kernelY) - 1) >> 1u`:`i32(kernelY) - 1`};
            let offset = (dy * i32(params.source${e}Width) + dx) * ${r[e]};
            let sourceIndex = cachedBase${e}[load] + u32(offset) + sourceBlock;`:`let sourceX = ${e===i?`u32(inputX) / 2u`:`u32(inputX)`};
            let sourceY = ${e===i?`u32(inputY) / 2u`:`u32(inputY)`};
            let sourceIndex =
              (sourceY * params.source${e}Width + sourceX) *
              ${r[e]}u + sourceBlock;`}
            value = ${cn(`input${e}[sourceIndex]`,v)};
          }`;return`${F(e)}
struct Params {
  outputWidth: u32,
  outputHeight: u32,
  outputBlocks: u32,
  inputBlocks: u32,
  source0Width: u32,
  source0Height: u32,
  source1Width: u32,
  source1Height: u32,
}
@group(0) @binding(0) var<storage, ${j(s)}> input0: array<${b}>;
@group(0) @binding(1) var<storage, ${j(s)}> input1: array<${b}>;
@group(0) @binding(2) var<storage, read> weights: array<${x}>;
@group(0) @binding(3) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> outputData: array<${_}>;
@group(0) @binding(5) var<uniform> params: Params;

var<workgroup> inputTile: array<${g}, ${rn(o).input}>;
var<workgroup> weightTile: array<${g}, ${rn(o).weights}>;

@compute @workgroup_size(${c}, ${l}, 1)
fn main(
  @builtin(local_invocation_id) localId: vec3<u32>,
  @builtin(workgroup_id) workgroupId: vec3<u32>
) {
  let spatialBase =
    workgroupId.x * ${d}u +
    localId.y * ${u}u;
  let outputBlock =
    workgroupId.y * ${f}u + localId.x;
  let spatialCount = params.outputWidth * params.outputHeight;
  var acc: array<vec4<f32>, ${u}>;
  if (outputBlock < ${a}u) {
    for (var row = 0u; row < ${u}u; row++) {
      acc[row] = bias[outputBlock];
    }
  }

  let localLinear =
    localId.y * ${c}u + localId.x;
  ${m===`analytic`?``:dn(S,!0,o,{blocks:r,upsampled:i})}
  let totalK = ${S*9}u;
  for (var kBase = 0u; kBase < totalK; kBase += ${p}u) {
    ${m===`analytic`?`
    for (
      var loadIndex = localLinear;
      loadIndex < ${T}u;
      loadIndex += ${w}u
    ) {
      let tileSpatial = loadIndex / ${p}u;
      let tileK = loadIndex % ${p}u;
      let outputSpatialIndex =
        workgroupId.x * ${d}u + tileSpatial;
      let kIndex = kBase + tileK;
      var value = ${g}(0.0);
      if (outputSpatialIndex < spatialCount && kIndex < totalK) {
        let outputY = outputSpatialIndex / params.outputWidth;
        let outputX = outputSpatialIndex % params.outputWidth;
        let inputBlock = kIndex % ${S}u;
        let kernelIndex = kIndex / ${S}u;
        let kernelY = kernelIndex / 3u;
        let kernelX = kernelIndex % 3u;
        let inputY = i32(outputY) + i32(kernelY) - 1;
        let inputX = i32(outputX) + i32(kernelX) - 1;
        if (
          inputY >= 0 && inputY < i32(params.outputHeight) &&
          inputX >= 0 && inputX < i32(params.outputWidth)
        ) {
          if (inputBlock < ${r[0]}u) {
            ${D(0,`inputBlock`)}
          } else {
            ${D(1,`inputBlock - ${r[0]}u`)}
          }
        }
      }
      inputTile[${an(`loadIndex`,o)}] = value;
    }
    `:o.decoderLoad===`source-first`?`
    if (channelBlock < ${r[0]}u) {
      ${pn(g,D(0,`inputBlock`),o)}
    } else {
      ${pn(g,D(1,`inputBlock - ${r[0]}u`),o)}
    }
    `:pn(g,`
        if (inputBlock < ${r[0]}u) {
          ${D(0,`inputBlock`)}
        } else {
          ${D(1,`inputBlock - ${r[0]}u`)}
        }
    `,o)}

    for (
      var loadIndex = localLinear;
      loadIndex < ${E}u;
      loadIndex += ${w}u
    ) {
      let tileK = loadIndex / ${f*4}u;
      let outputRemainder = loadIndex % ${f*4}u;
      let tileOutputBlock = outputRemainder / 4u;
      let outputLane = outputRemainder % 4u;
      let loadedOutputBlock =
        workgroupId.y * ${f}u + tileOutputBlock;
      let kIndex = kBase + tileK;
      var value = ${g}(0.0);
      if (loadedOutputBlock < ${a}u && kIndex < totalK) {
        ${h===`k-major`?`
        let weightIndex = (kIndex * ${a}u + loadedOutputBlock) * 4u + outputLane;
        `:m===`analytic`?`
        let inputBlock = kIndex % ${S}u;
        let kernelIndex = kIndex / ${S}u;
        let kernelY = kernelIndex / 3u;
        let kernelX = kernelIndex % 3u;
        let weightIndex =
          ((((loadedOutputBlock * 3u + kernelY) * 3u + kernelX) *
            ${S}u + inputBlock) * 4u + outputLane);
        `:`
        let weightIndex = (loadedOutputBlock * ${S*9}u + kIndex) * 4u + outputLane;
        `}
        value = ${cn(`weights[weightIndex]`,y)};
      }
      weightTile[${on(`loadIndex`,o)}] = value;
    }

    workgroupBarrier();
    ${ln(e,o)}
    workgroupBarrier();
    ${m===`analytic`?``:fn(S,o)}
  }

  if (outputBlock < ${a}u) {
    for (var row = 0u; row < ${u}u; row++) {
      let spatialIndex = spatialBase + row;
      if (spatialIndex < spatialCount) {
        let outputIndex = spatialIndex * ${a}u + outputBlock;
        outputData[outputIndex] = ${C};
      }
    }
  }
}
`}function gn(e,t,n,r,i,a,o,s){let{workgroupX:c,workgroupY:l,rowsPerThread:u,tileM:d,tileNBlocks:f,tileKBlocks:p}=R(o),m=c*l,h=d*p/m,g=P(e),_=sn(e,o,!1),v=sn(e,o,!0),y=r[i],b=1-i;r[b];let x=s?.rows,S=x?` (params.firstRow / 2u) * phaseWidth +`:``,C=e=>x!==void 0&&x.inputs[e]!==`image`,w=``;for(let e of[0,1])C(e)&&(w+=`
fn inputPixel${e}(globalPixel: u32) -> u32 {
  let w = params.source${e}Width;
  return ${wt(s,`globalPixel / w`,e)} * w + globalPixel % w;
}
`);let T=(t,n)=>{let i=r[t],s=n?4:9,c=n?`phase * ${4*y*a*4}u`:`${16*y*a*4}u`,l=n?`(i32(tap / 2u) + i32(phaseY) - 1) * i32(params.source${t}Width) + i32(tap % 2u) + i32(phaseX) - 1`:`(i32(tap / 3u) - 1) * i32(params.source${t}Width) + i32(tap % 3u) - 1`;return`
  for (var kBase = 0u; kBase < ${s*i}u; kBase += ${p}u) {
    let inputK = kBase + localLinear % ${p}u;
    let tap = inputK / ${i}u;
    let channel = inputK % ${i}u;
    for (var load = 0u; load < ${h}u; load++) {
      let i = localLinear + load * ${m}u;
      var value = ${g}(0.0);
      if (tap < ${s}u && (mask${t}[load] & (1u << tap)) != 0u) {
        let offset = ${l};
        let index = ${C(t)?`inputPixel${t}(u32(base${t}[load] + offset))`:`u32(base${t}[load] + offset)`} * ${i}u + channel;
        value = ${cn(`input${t}[index]`,_)};
      }
      inputTile[${an(`i`,o)}] = value;
    }
    for (var i = localLinear; i < ${p*f*4}u; i += ${m}u) {
      let k = kBase + i / ${f*4}u;
      let outputBlock = workgroupId.y * ${f}u + (i % ${f*4}u) / 4u;
      var value = ${g}(0.0);
      if (k < ${s*i}u && outputBlock < ${a}u) {
        let index = ${c} + (k * ${a}u + outputBlock) * 4u + i % 4u;
        value = ${cn(`weights[index]`,v)};
      }
      weightTile[${on(`i`,o)}] = value;
    }
    workgroupBarrier();
    ${ln(e,o)}
    workgroupBarrier();
  }`},E=(e,t)=>{let n=t?4:9,r=t?2:3;return`
    let x${e} = i32(${t?`x`:`x * 2u + phaseX`});
    let y${e} = i32(${t?`y`:`y * 2u + phaseY`});
    base${e}[load] = y${e} * i32(params.source${e}Width) + x${e};
    var bits${e} = 0u;
    for (var tap = 0u; tap < ${n}u; tap++) {
      let sx = x${e} + i32(tap % ${r}u) ${t?`+ i32(phaseX)`:``} - 1;
      let sy = y${e} + i32(tap / ${r}u) ${t?`+ i32(phaseY)`:``} - 1;
      if (valid && sx >= 0 && sy >= 0 && sx < i32(params.source${e}Width) && sy < i32(params.source${e}Height)) {
        bits${e} |= 1u << tap;
      }
    }
    mask${e}[load] = bits${e};`};return`${F(e)}
struct Params {${St(s)}
  outputWidth: u32, outputHeight: u32, outputBlocks: u32, inputBlocks: u32,
  source0Width: u32, source0Height: u32, source1Width: u32, source1Height: u32,
}
@group(0) @binding(0) var<storage, ${j(s)}> input0: array<${_?`vec2<u32>`:g}>;
@group(0) @binding(1) var<storage, ${j(s)}> input1: array<${_?`vec2<u32>`:g}>;
@group(0) @binding(2) var<storage, read> weights: array<${v?`vec2<u32>`:g}>;
@group(0) @binding(3) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> outputData: array<${P(t)}>;
@group(0) @binding(5) var<uniform> params: Params;
var<workgroup> inputTile: array<${g}, ${rn(o).input}>;
var<workgroup> weightTile: array<${g}, ${rn(o).weights}>;

@compute @workgroup_size(${c}, ${l}, 1)
fn main(@builtin(local_invocation_id) localId: vec3<u32>, @builtin(workgroup_id) workgroupId: vec3<u32>) {
  let phase = workgroupId.z;
  let phaseX = phase & 1u;
  let phaseY = phase >> 1u;
  let phaseWidth = (params.outputWidth + 1u) / 2u;
  let localLinear = localId.y * ${c}u + localId.x;
  let outputBlock = workgroupId.y * ${f}u + localId.x;
  var acc: array<vec4<f32>, ${u}>;
  if (outputBlock < ${a}u) {
    for (var row = 0u; row < ${u}u; row++) { acc[row] = bias[outputBlock]; }
  }
  var base0: array<i32, ${h}>;
  var base1: array<i32, ${h}>;
  var mask0: array<u32, ${h}>;
  var mask1: array<u32, ${h}>;
  for (var load = 0u; load < ${h}u; load++) {
    let spatial = workgroupId.x * ${d}u +${S} (localLinear + load * ${m}u) / ${p}u;
    let x = spatial % phaseWidth;
    let y = spatial / phaseWidth;
    let valid = x * 2u + phaseX < params.outputWidth && y * 2u + phaseY < params.${x?`endRow`:`outputHeight`};
    ${E(i,!0)}
    ${E(b,!1)}
  }
  ${T(i,!0)}
  ${T(b,!1)}
  if (outputBlock < ${a}u) {
    for (var row = 0u; row < ${u}u; row++) {
      let spatial = workgroupId.x * ${d}u +${S} localId.y * ${u}u + row;
      let x = (spatial % phaseWidth) * 2u + phaseX;
      let y = (spatial / phaseWidth) * 2u + phaseY;
      if (x < params.outputWidth && ${x?`y >= params.firstRow && y < params.endRow`:`y < params.outputHeight`}) {
        outputData[(${Tt(s,`y`)} * params.outputWidth + x) * ${a}u + outputBlock] = ${I(L(`acc[row]`,n),t)};
      }
    }
  }
}
${w}`}function _n(e,t,n,r,i,a,o){let s=P(e),c=P(t),l=r[0]+r[1],u=(t,n)=>{let a=t===i;return`
      {
        let sourceX = ${a?`u32(inputX) / 2u`:`u32(inputX)`};
        let sourceY = ${a?`u32(inputY) / 2u`:`u32(inputY)`};
        let sourcePixelBase = (sourceY * params.source${t}Width + sourceX) * ${r[t]}u;
        for (var sourceBlock = 0u; sourceBlock < ${r[t]}u; sourceBlock++) {
          let inputBlock = ${n}u + sourceBlock;
          ${Jt(`input${t}[sourcePixelBase + sourceBlock]`,`((((gid.z * 3u + ky) * 3u + kx) * ${l}u + inputBlock) * 4u)`,e)}
        }
      }
`},d=I(L(`acc`,n),t);return`${F(e)}
struct Params {
  outputWidth: u32,
  outputHeight: u32,
  outputBlocks: u32,
  inputBlocks: u32,
  source0Width: u32,
  source0Height: u32,
  source1Width: u32,
  source1Height: u32,
}
@group(0) @binding(0) var<storage, ${j(o)}> input0: array<${s}>;
@group(0) @binding(1) var<storage, ${j(o)}> input1: array<${s}>;
@group(0) @binding(2) var<storage, read> weights: array<${s}>;
@group(0) @binding(3) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> outputData: array<${c}>;
@group(0) @binding(5) var<uniform> params: Params;

@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.outputWidth || gid.y >= params.outputHeight || gid.z >= ${a}u) {
    return;
  }
  var acc = bias[gid.z];
  for (var ky = 0u; ky < 3u; ky++) {
    let inputY = i32(gid.y) + i32(ky) - 1;
    if (inputY < 0 || inputY >= i32(params.outputHeight)) { continue; }
    for (var kx = 0u; kx < 3u; kx++) {
      let inputX = i32(gid.x) + i32(kx) - 1;
      if (inputX < 0 || inputX >= i32(params.outputWidth)) { continue; }
      ${u(0,0)}
      ${u(1,r[0])}
    }
  }
  let outputIndex = (gid.y * params.outputWidth + gid.x) * ${a}u + gid.z;
  outputData[outputIndex] = ${d};
}
`}function vn(e,t,n,r,i,a,o){let s=P(e),c=P(t),l=r[0]+r[1],u=100*l,d=I(L(`acc`,n),t),f=(e,t)=>`
      let sourceBlock = ${t};
      let sourceIndex =
        (${e===i?`u32(inputY) / 2u`:`u32(inputY)`} * params.source${e}Width + ${e===i?`u32(inputX) / 2u`:`u32(inputX)`}) *
        ${r[e]}u + sourceBlock;
      value = input${e}[sourceIndex];`;return`${F(e)}
struct Params {
  outputWidth: u32,
  outputHeight: u32,
  outputBlocks: u32,
  inputBlocks: u32,
  source0Width: u32,
  source0Height: u32,
  source1Width: u32,
  source1Height: u32,
}
@group(0) @binding(0) var<storage, ${j(o)}> input0: array<${s}>;
@group(0) @binding(1) var<storage, ${j(o)}> input1: array<${s}>;
@group(0) @binding(2) var<storage, read> weights: array<${s}>;
@group(0) @binding(3) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> outputData: array<${c}>;
@group(0) @binding(5) var<uniform> params: Params;

var<workgroup> inputPatch: array<${s}, ${u}>;

@compute @workgroup_size(8, 8, 1)
fn main(
  @builtin(local_invocation_id) localId: vec3<u32>,
  @builtin(workgroup_id) workgroupId: vec3<u32>
) {
  let localLinear =
    localId.y * 8u + localId.x;
  for (
    var loadIndex = localLinear;
    loadIndex < ${u}u;
    loadIndex += 64u
  ) {
    let patchPixel = loadIndex / ${l}u;
    let inputBlock = loadIndex % ${l}u;
    let patchX = patchPixel % 10u;
    let patchY = patchPixel / 10u;
    let inputX =
      i32(workgroupId.x * 8u + patchX) - 1;
    let inputY =
      i32(workgroupId.y * 8u + patchY) - 1;
    var value = ${s}(0.0);
    if (
      inputX >= 0 && inputX < i32(params.outputWidth) &&
      inputY >= 0 && inputY < i32(params.outputHeight)
    ) {
      if (inputBlock < ${r[0]}u) {
        ${f(0,`inputBlock`)}
      } else {
        ${f(1,`inputBlock - ${r[0]}u`)}
      }
    }
    inputPatch[loadIndex] = value;
  }
  workgroupBarrier();

  let outputX =
    workgroupId.x * 8u + localId.x;
  let outputY =
    workgroupId.y * 8u + localId.y;
  let outputBlock = workgroupId.z;
  if (
    outputX >= params.outputWidth || outputY >= params.outputHeight ||
    outputBlock >= ${a}u
  ) {
    return;
  }

  var acc = bias[outputBlock];
  for (var ky = 0u; ky < 3u; ky++) {
    for (var kx = 0u; kx < 3u; kx++) {
      let patchBase =
        ((localId.y + ky) * 10u + localId.x + kx) *
        ${l}u;
      for (var inputBlock = 0u; inputBlock < ${l}u; inputBlock++) {
        ${Jt(`inputPatch[patchBase + inputBlock]`,`((((outputBlock * 3u + ky) * 3u + kx) * ${l}u + inputBlock) * 4u)`,e)}
      }
    }
  }
  let outputIndex =
    (outputY * params.outputWidth + outputX) * ${a}u + outputBlock;
  outputData[outputIndex] = ${d};
}
`}var yn=18,bn=8;function xn(e,t){return yn*(t+2)*(e+1)*8}function Sn(e,t,n,r){let i=16*n/4*4,a=yn*(n+2),o=e+1,s=e/bn,c=[0,1,2,3],l=[0,1],u=[`x`,`y`,`z`,`w`],d=l.flatMap(e=>c.map(t=>`var acc${e}${t} = bias[outputBlock + ${e}u];`)).join(`
  `),f=l.flatMap(e=>c.map(t=>`var partial${e}${t} = vec4<f16>(0.0h);`)).join(`
      `),p=c.map(e=>`let v${e} = halo[patchBase + ${(e%2+Math.floor(e/2)*yn)*o}u];`).join(`
        `),m=l.map(t=>`let weightBase${t} = ((outputBlock + ${t}u) * ${9*e}u + tap * ${e}u + chunk * ${bn}u + b) * 4u;
        `+u.map((e,n)=>`let w${t}${n} = weights[weightBase${t} + ${n}u];
        `+c.map(r=>`partial${t}${r} = fma(w${t}${n}, vec4<f16>(v${r}.${e}), partial${t}${r});`).join(`
        `)).join(`
        `)).join(`
        `),h=l.flatMap(e=>c.map(t=>`acc${e}${t} += vec4f(partial${e}${t});`)).join(`
      `),g=r?.rows!==void 0,_=e=>g?`${e}.y >= params.firstRow && ${e}.y < params.endRow`:`${e}.y < params.outputHeight`,v=g?` + vec2u(0u, ${t?`params.firstRow * 2u`:`(params.firstRow & ~1u)`})`:``,y=t?`
  let position = origin / 2u;
  if (position.x < params.outputWidth && ${_(`position`)}) {
    let index = (${Tt(r,`position.y`)} * params.outputWidth + position.x) * 8u + outputBlock;
    let right = origin.x + 1u < params.inputWidth;
    let bottom = origin.y + 1u < params.inputHeight;
    ${l.map(e=>`outputData[index + ${e}u] = vec4<f16>(max(max(max(acc${e}0, vec4f(0.0)),
      select(vec4f(0.0), acc${e}1, right)), max(select(vec4f(0.0), acc${e}2, bottom),
      select(vec4f(0.0), acc${e}3, right && bottom))));`).join(`
    `)}
  }`:c.map(e=>`
  let position${e} = origin + vec2u(${e%2}u, ${Math.floor(e/2)}u);
  if (position${e}.x < params.outputWidth && ${_(`position${e}`)}) {
    let index = (${Tt(r,`position${e}.y`)} * params.outputWidth + position${e}.x) * 8u + outputBlock;
    ${l.map(t=>`outputData[index + ${t}u] = vec4<f16>(max(acc${t}${e}, vec4f(0.0)));`).join(`
    `)}
  }`).join(``);return`enable f16;
struct Params {${St(r)}
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
}
@group(0) @binding(0) var<storage, ${j(r)}> inputData: array<vec4<f16>>;
@group(0) @binding(1) var<storage, read> weights: array<vec4<f16>>;
@group(0) @binding(2) var<storage, read> bias: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> outputData: array<vec4<f16>>;
@group(0) @binding(4) var<uniform> params: Params;

var<workgroup> halo: array<vec4<f16>, ${a*o}>;

@compute @workgroup_size(8, ${n/2}, 4)
fn main(
  @builtin(local_invocation_id) localId: vec3u,
  @builtin(local_invocation_index) localIndex: u32,
  @builtin(workgroup_id) groupId: vec3u,
) {
  let tile = groupId.xy * vec2u(16u, ${n}u)${v};
  let localOrigin = localId.xy * 2u;
  let origin = tile + localOrigin;
  let outputBlock = localId.z * 2u;
  ${d}
  for (var i = localIndex; i < ${a*e}u; i += ${i}u) {
    let pixel = i / ${e}u;
    let channel = i % ${e}u;
    let xy = vec2i(tile + vec2u(pixel % ${yn}u, pixel / ${yn}u)) - vec2i(1);
    var value = vec4<f16>(0.0h);
    if (all(xy >= vec2i(0)) && xy.x < i32(params.inputWidth) && xy.y < i32(params.inputHeight)) {
      let offset = (${wt(r,`u32(xy.y)`)} * params.inputWidth + u32(xy.x)) * ${e}u;
      value = inputData[offset + channel];
    }
    halo[pixel * ${o}u + channel] = value;
  }
  workgroupBarrier();
  for (var tap = 0u; tap < 9u; tap++) {
    let tapPosition = localOrigin + vec2u(tap % 3u, tap / 3u);
    let patchStart = (tapPosition.y * ${yn}u + tapPosition.x) * ${o}u;
    for (var chunk = 0u; chunk < ${s}u; chunk++) {
      ${f}
      for (var b = 0u; b < ${bn}u; b++) {
        let patchBase = patchStart + chunk * ${bn}u + b;
        ${p}
        ${m}
      }
      ${h}
    }
  }
  ${y}
}
`}function Cn(e,t,n){let r=yn,i=[0,1,2,3],a=[0,1],o=[`x`,`y`,`z`,`w`],s=e+1,c=t+1,l=i=>{let a=i?10:r,o=i?6:10,l=i?t:e,u=i?c:s,d=i?`up`:`skip`,f=i?`upHalo`:`skipHalo`;return`
      for (var i = localIndex; i < ${a*o*l}u; i += 128u) {
        let pixel = i / ${l}u;
        let block = i % ${l}u;
        let xy = vec2i(tile${i?` / 2u`:``} + vec2u(pixel % ${a}u, pixel / ${a}u)) - vec2i(1);
        var v = vec4<f16>(0.0h);
        if (all(xy >= vec2i(0)) && xy.x < i32(params.${d}Width) && xy.y < i32(params.${d}Height)) {
          v = ${d}Input[(${wt(n,`u32(xy.y)`,+!i)} * params.${d}Width + u32(xy.x)) * ${l}u + block];
        }
        ${f}[pixel * ${u}u + block] = v;
      }`},u=n=>{let l=n?t:e,u=(n?4:9)*l,d=4*t*8*4,f=n?0:16*t*8*4,p=i.map(e=>{let t=e%2,i=Math.floor(e/2);return n?`let v${e} = upHalo[((localId.y + tap / 2u + ${i}u) * 10u + localId.x + tap % 2u + ${t}u) * ${c}u + channel];`:`let v${e} = skipHalo[((localId.y * 2u + tap / 3u + ${i}u) * ${r}u + localId.x * 2u + tap % 3u + ${t}u) * ${s}u + channel];`}).join(`
        `),m=a.map(e=>o.map((t,r)=>{let a=`weightBase${e}`,o=i.map(i=>`partial${e}${i} = fma(${n?`weights[${a} + ${r+i*d}u]`:`w${e}${r}`}, vec4<f16>(v${i}.${t}), partial${e}${i});`).join(`
        `);return n?o:`let w${e}${r} = weights[${a} + ${r}u];\n        ${o}`}).join(`
        `)).join(`
        `);return`
      for (var kBase = 0u; kBase < ${u}u; kBase += 8u) {
        ${a.flatMap(e=>i.map(t=>`var partial${e}${t} = vec4<f16>(0.0h);`)).join(`
        `)}
        for (var k = kBase; k < min(kBase + 8u, ${u}u); k++) {
          let tap = k / ${l}u;
          let channel = k % ${l}u;
          ${p}
          let weightBase0 = (k * 8u + outputBlock) * 4u + ${f}u;
          let weightBase1 = weightBase0 + 4u;
          ${m}
        }
        ${a.flatMap(e=>i.map(t=>`acc${e}${t} += vec4f(partial${e}${t});`)).join(`
        `)}
      }`},d=n?.rows!==void 0,f=i.map(e=>`
    let p${e} = xy + vec2u(${e%2}u, ${Math.floor(e/2)}u);
    if (p${e}.x < params.outputWidth && ${d?`p${e}.y >= params.firstRow && p${e}.y < params.endRow`:`p${e}.y < params.outputHeight`}) {
      let dst = (${Tt(n,`p${e}.y`)} * params.outputWidth + p${e}.x) * 8u + outputBlock;
      ${a.map(t=>`outData[dst + ${t}u] = vec4<f16>(max(acc${t}${e}, vec4f(0.0)));`).join(`
      `)}
    }`).join(``);return`enable f16;
struct Params {${St(n)}
  outputWidth: u32, outputHeight: u32, outputBlocks: u32, inputBlocks: u32,
  upWidth: u32, upHeight: u32, skipWidth: u32, skipHeight: u32,
}
@group(0) @binding(0) var<storage, ${j(n)}> upInput: array<vec4<f16>>;
@group(0) @binding(1) var<storage, ${j(n)}> skipInput: array<vec4<f16>>;
@group(0) @binding(2) var<storage, read> weights: array<vec4<f16>>;
@group(0) @binding(3) var<storage, read> bias: array<vec4f>;
@group(0) @binding(4) var<storage, read_write> outData: array<vec4<f16>>;
@group(0) @binding(5) var<uniform> params: Params;
var<workgroup> upHalo: array<vec4<f16>, ${60*c}>;
var<workgroup> skipHalo: array<vec4<f16>, ${180*s}>;
@compute @workgroup_size(8, 4, 4)
fn main(@builtin(local_invocation_id) localId: vec3u, @builtin(local_invocation_index) localIndex: u32,
        @builtin(workgroup_id) groupId: vec3u) {
  let tile = groupId.xy * vec2u(16u, 8u)${d?` + vec2u(0u, (params.firstRow & ~1u))`:``};
  let xy = tile + localId.xy * 2u;
  let outputBlock = 2u * localId.z;
  ${l(!0)}
  ${l(!1)}
  workgroupBarrier();
  ${a.flatMap(e=>i.map(t=>`var acc${e}${t} = bias[outputBlock + ${e}u];`)).join(`
  `)}
  ${u(!0)}
  ${u(!1)}
  ${f}
}`}var wn=`chromium-experimental-subgroup-matrix`,Tn=`wgpu-cooperative-matrix`;function En(e,t=`f32`){let n=e.features.has(wn)?`tint`:e.features.has(Tn)?`naga`:void 0;if(!n||!e.features.has(`subgroups`))return;let r=e.adapterInfo,i=r?.subgroupMaxSize??0;if(!r||!i||r.subgroupMinSize!==i)return;let a=t===`f16`?[[`f16`,`f16`],[`f16`,`f32`],[`f32`,`f32`]]:[[`f16`,`f32`],[`f32`,`f32`],[`f16`,`f16`]],o=e.features.has(`shader-f16`);for(let[e,t]of a)if(!(!o&&(e===`f16`||t===`f16`))){for(let a of[8,16])if(r.subgroupMatrixConfigs?.find(n=>n.componentType===e&&n.resultComponentType===t&&n.M===a&&n.N===a&&n.K===a))return{componentType:e,resultType:t,size:a,subgroupSize:i,dialect:n}}}function Dn(e,t){return t.outputFragments??2}function On(e,t,n,r){let i=e.componentType===`f16`?2:4,a=e.resultType===`f16`?2:4,o=e.size,s=340*o,c=n?16:9;return i*(r?2:1)*(s+c*o*o*t)+a*4*32*o}function kn(e){let t=e.size,n=e.dialect===`naga`,r=(e,r,i)=>n?`coop_mat${t}x${t}<${e}, ${i}>`:`subgroup_matrix_${r}<${e}, ${t}, ${t}>`,i=r(e.resultType,`result`,`C`);return{left:r(e.componentType,`left`,`A`),right:r(e.componentType,`right`,`B`),result:i,load:(e,t,r,i)=>n?`coopLoadT<${e}>(&${t}[${r}], ${i})`:`subgroupMatrixLoad<${e}, row_major>(&${t}, ${r}, ${i})`,store:(e,t,r,i)=>n?`coopStoreT(${r}, &${e}[${t}], ${i});`:`subgroupMatrixStore<row_major>(&${e}, ${t}, ${r}, ${i});`,multiplyAdd:n?`coopMultiplyAdd`:`subgroupMatrixMultiplyAccumulate`,declare:e=>n?`var ${e}: ${i};`:`var ${e} = ${i}();`,extensions:n?`enable wgpu_cooperative_matrix;`:`enable subgroups;
enable chromium_experimental_subgroup_matrix;
diagnostic(off, chromium_experimental.subgroup_matrix_uniformity);`}}function An(e,t,n,r,i,a,o){let s=(e,t,n)=>`{
        let staged = vec4<${a}>(${t});
        let base = ${n} + i * 4u;
        ${e.array}[base] = staged.x;
        ${e.array}[base + 1u] = staged.y;
        ${e.array}[base + 2u] = staged.z;
        ${e.array}[base + 3u] = staged.w;
      }`,c=e=>t.map(t=>`
    for (var batch = 0u; batch < ${Math.ceil(t.vectors/r)}u; batch++) {
      let i = localIndex + batch * ${r}u;
      if (i < ${t.vectors}u) {
        var value = ${i}(0.0);
        ${t.read}
        ${s(t,`value`,e(t))}
      }
    }`).join(``),l=e=>t.map(t=>`let ${t.array}Base = ${e} * ${(t.stride??t.vectors)*4}u;`).join(`
    `);if(!o||e<2)return`
  for (var chunk = 0u; chunk < ${e}u; chunk++) {
    let stageChunk = chunk;
    ${l(`0u`)}
    ${c(e=>`${e.array}Base`)}
    workgroupBarrier();
    ${n}
    workgroupBarrier();
  }`;let u=t.map(e=>Math.ceil(e.vectors/r)),d=t.map((e,t)=>Array.from({length:u[t]},(n,a)=>`
      {
        let i = localIndex + ${a*r}u;
        var value = ${i}(0.0);
        if (i < ${e.vectors}u) {
          ${e.read}
        }
        prefetch${t}_${a} = value;
      }`).join(``)).join(``),f=t.map((e,t)=>Array.from({length:u[t]},(e,n)=>`var prefetch${t}_${n} = ${i}(0.0);`).join(`
    `)).join(`
    `),p=t.map((e,t)=>Array.from({length:u[t]},(n,i)=>`
      {
        let i = localIndex + ${i*r}u;
        if (i < ${e.vectors}u) ${s(e,`prefetch${t}_${i}`,`next * ${(e.stride??e.vectors)*4}u`)}
      }`).join(``)).join(``);return`
  {
    let stageChunk = 0u;
    ${c(()=>`0u`)}
  }
  workgroupBarrier();
  for (var chunk = 0u; chunk < ${e}u; chunk++) {
    let buffer = chunk & 1u;
    let next = 1u - buffer;
    ${l(`buffer`)}
    ${f}
    if (chunk + 1u < ${e}u) {
      let stageChunk = chunk + 1u;
      ${d}
    }
    ${n}
    if (chunk + 1u < ${e}u) {
      ${p}
    }
    workgroupBarrier();
  }`}function jn(e,t){return e.dialect===`naga`?Array.from({length:9},(e,n)=>`{ let tap = ${n}u; ${t} }`).join(`
`):`for (var tap = 0u; tap < 9u; tap++) { ${t} }`}function Mn(e,t,n,r,i,a,o,s,c,l=!1,u){let d=a.size,f=a.componentType,p=a.resultType,m=s?2:1,h=d/4,g=Math.ceil(r/h),_=o*d,v=32/d,y=4*a.subgroupSize,b=P(e),x=P(t),{left:S,right:C,load:w,store:T,multiplyAdd:E,declare:D,extensions:ee}=kn(a),O=[];for(let e=0;e<2;e++)for(let t=0;t<v;t++)for(let n=0;n<o;n++)O.push(`acc${e}_${t}_${n}`);let te=O.map(D).join(`
  `),k=Array.from({length:o},(e,t)=>`let b${t} = ${w(C,`weightTile`,`weightTileBase + tap * ${d*_}u + ${t*d}u`,`${_}u`)};`).join(`
      `),ne=[];for(let e=0;e<2;e++)for(let t=0;t<v;t++)ne.push(`{
        let a = ${w(S,`inputTile`,`inputTileBase + ((rowBase + ${e}u + ky) * 34u + ${t*d}u + kx) * ${d}u`,`${d}u`)};
        ${Array.from({length:o},(n,r)=>`acc${e}_${t}_${r} = ${E}(a, b${r}, acc${e}_${t}_${r});`).join(`
        `)}
      }`);let re=jn(a,`let ky = tap / 3u;
      let kx = tap % 3u;
      ${k}
      ${ne.join(`
      `)}`),ie=[];if(l)for(let e=0;e<o;e++)ie.push(`{
    var pooled = vec4<f32>(-3.402823e38);
    let pixel = lane / ${h}u;
    let outputBlock = blockBase + ${e*h}u + lane % ${h}u;
    ${Array.from({length:2},(t,n)=>`
    ${Array.from({length:v},(t,r)=>T(`resultTile`,`resultBase + ${r*d*d}u`,`acc${n}_${r}_${e}`,`${d}u`)).join(`
    `)}
    workgroupBarrier();
    {
      let base = resultBase + pixel * ${d*2}u + (lane % ${h}u) * 4u;
      let first = vec4<f32>(resultTile[base], resultTile[base + 1u], resultTile[base + 2u], resultTile[base + 3u]);
      let second = vec4<f32>(resultTile[base + ${d}u], resultTile[base + ${d+1}u], resultTile[base + ${d+2}u], resultTile[base + ${d+3}u]);
      if (tileY + rowBase + ${n}u < params.inputHeight) {
        pooled = max(pooled, first);
        if (tileX + pixel * 2u + 1u < params.inputWidth) { pooled = max(pooled, second); }
      }
    }
    workgroupBarrier();`).join(`
    `)}
    let outputX = tileX / 2u + pixel;
    let outputY = (tileY + rowBase) / 2u;
    if (outputX < params.outputWidth && outputY < params.outputHeight && outputBlock < ${i}u) {
      let acc = pooled + bias[outputBlock];
      outputData[(outputY * params.outputWidth + outputX) * ${i}u + outputBlock] = ${I(L(`acc`,n),t)};
    }
  }`);else for(let e=0;e<2;e++)for(let r=0;r<o;r++)ie.push(`{
    ${Array.from({length:v},(t,n)=>T(`resultTile`,`resultBase + ${n*d*d}u`,`acc${e}_${n}_${r}`,`${d}u`)).join(`
    `)}
    workgroupBarrier();
    let outputY = tileY + rowBase + ${e}u;
    for (var e = lane; e < ${32*h}u; e += ${a.subgroupSize}u) {
      let pixel = e / ${h}u;
      let outputX = tileX + pixel;
      let outputBlock = blockBase + ${r*h}u + e % ${h}u;
      if (outputX < params.outputWidth && outputY < params.outputHeight && outputBlock < ${i}u) {
        let base = resultBase + pixel * ${d}u + (e % ${h}u) * 4u;
        let acc = vec4<f32>(f32(resultTile[base]), f32(resultTile[base + 1u]),
          f32(resultTile[base + 2u]), f32(resultTile[base + 3u])) + bias[outputBlock];
        outputData[(outputY * params.outputWidth + outputX) * ${i}u + outputBlock] = ${I(L(`acc`,n),t)};
      }
    }
    workgroupBarrier();
  }`);let ae=c?(()=>{let[e,t]=c.sourceBlocks,n=e=>e===c.upsampledSource?`min(u32(inputY) / 2u, params.source${e}Height - 1u) * params.source${e}Width + min(u32(inputX) / 2u, params.source${e}Width - 1u)`:`u32(inputY) * params.source${e}Width + u32(inputX)`;return`if (block < ${e}u) {
          value = input0[(${n(0)}) * ${e}u + block];
        } else {
          value = input1[(${n(1)}) * ${t}u + block - ${e}u];
        }`})():`value = inputData[(u32(inputY) * params.inputWidth + u32(inputX)) * ${r}u + block];`,oe=c?`struct Params {
  outputWidth: u32,
  outputHeight: u32,
  outputBlocks: u32,
  inputBlocks: u32,
  source0Width: u32,
  source0Height: u32,
  source1Width: u32,
  source1Height: u32,
}
@group(0) @binding(0) var<storage, ${j(u)}> input0: array<${b}>;
@group(0) @binding(1) var<storage, ${j(u)}> input1: array<${b}>;
@group(0) @binding(2) var<storage, read> weights: array<${b}>;
@group(0) @binding(3) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> outputData: array<${x}>;
@group(0) @binding(5) var<uniform> params: Params;`:`struct Params {
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}
@group(0) @binding(0) var<storage, ${j(u)}> inputData: array<${b}>;
@group(0) @binding(1) var<storage, read> weights: array<${b}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${x}>;
@group(0) @binding(4) var<uniform> params: Params;`,se=c?`params.outputWidth`:`params.inputWidth`,ce=c?`params.outputHeight`:`params.inputHeight`;return`${e===`fp16`||t===`fp16`||f===`f16`||p===`f16`?`enable f16;
`:``}${ee}
${oe}

var<workgroup> inputTile: array<${f}, ${m*10*34*d}>;
var<workgroup> weightTile: array<${f}, ${m*9*d*_}>;
var<workgroup> resultTile: array<${p}, ${128*d}>;

@compute @workgroup_size(${y})
fn main(
  @builtin(local_invocation_index) localIndex: u32,
  @builtin(workgroup_id) workgroupId: vec3<u32>,
  @builtin(subgroup_id) subgroup: u32,
  @builtin(subgroup_invocation_id) lane: u32
) {
  let tileX = workgroupId.x * 32u;
  let tileY = workgroupId.y * 8u;
  let blockBase = workgroupId.z * ${_/4}u;
  let rowBase = subgroup * 2u;
  let resultBase = subgroup * ${32*d}u;
  ${te}

  ${An(g,[{array:`inputTile`,vectors:340*h,read:`let pixel = i / ${h}u;
      let block = stageChunk * ${h}u + i % ${h}u;
      let inputX = i32(tileX + pixel % 34u) - 1;
      let inputY = i32(tileY + pixel / 34u) - 1;
      if (block < ${r}u && inputX >= 0 && inputY >= 0 &&
          inputX < i32(${se}) && inputY < i32(${ce})) {
        ${ae}
      }`},{array:`weightTile`,vectors:9*d*_/4,read:`let quad = i % ${_/4}u;
      let row = i / ${_/4}u;
      let tap = row / ${d}u;
      let inputChannel = stageChunk * ${d}u + row % ${d}u;
      let outputBlock = blockBase + quad;
      if (inputChannel < ${r*4}u && outputBlock < ${i}u) {
        value = weights[((tap * ${r}u + inputChannel / 4u) * ${i}u + outputBlock) * 4u + inputChannel % 4u];
      }`}],re,y,b,f,s)}

  ${ie.join(`
  `)}
}
`}function Nn(e,t,n,r,i,a,o,s,c,l){let u=i.size,d=c?2:1,f=i.componentType,p=i.resultType,m=u/4,h=o[s],g=o[1-s],_=Math.ceil(h/m),v=Math.ceil(g/m),y=a*u,b=16/u,x=4*i.subgroupSize,S=P(e),C=P(t),{left:w,right:T,load:E,store:D,multiplyAdd:ee,declare:O,extensions:te}=kn(i),k=(e,t,n)=>`acc${e}_${t}_${n}`,ne=[];for(let e=0;e<4;e++)for(let t=0;t<b;t++)for(let n=0;n<a;n++)ne.push(O(k(e,t,n)));let re=(e,t)=>{let n=[];for(let r=0;r<4;r++)for(let i=0;i<b;i++)n.push(`{
        let a = ${E(w,`inputTile`,`inputTileBase + ${e(r,i)}`,t)};
        ${Array.from({length:a},(e,t)=>`${k(r,i,t)} = ${ee}(a, b${t}, ${k(r,i,t)});`).join(`
        `)}
      }`);return n.join(`
      `)},ie=e=>Array.from({length:a},(t,n)=>`let b${n} = ${E(T,`weightTile`,`weightTileBase + ${e} * ${u*y}u + ${n*u}u`,`${y}u`)};`).join(`
      `),ae=(e,t,n)=>`(${n} * params.source${e}Width + ${t}) * ${o[e]}u`,oe=340*m,se=16*u*y/4,ce=(e,t,n)=>({array:`weightTile`,vectors:e*u*y/4,stride:se,read:`let quad = i % ${y/4}u;
      let row = i / ${y/4}u;
      let matrix = row / ${u}u;
      let inputChannel = stageChunk * ${u}u + row % ${u}u;
      let outputBlock = blockBase + quad;
      if (inputChannel < ${t*4}u && outputBlock < ${r}u) {
        value = weights[${n}u + ((matrix * ${t}u + inputChannel / 4u) * ${r}u + outputBlock) * 4u + inputChannel % 4u];
      }`}),le=(e,t,n)=>({array:`inputTile`,vectors:e*t*m,stride:oe,read:`let pixel = i / ${m}u;
      let block = stageChunk * ${m}u + i % ${m}u;
      ${n}`}),ue=`let inputX = i32(tileX / 2u + pixel % 18u) - 1;
      let inputY = i32(tileY / 2u + pixel / 18u) - 1;
      if (block < ${h}u && inputX >= 0 && inputY >= 0 &&
          inputX < i32(params.source${s}Width) && inputY < i32(params.source${s}Height)) {
        value = input${s}[${ae(s,`u32(inputX)`,`u32(inputY)`)} + block];
      }`,de=1-s,fe=`let inputX = i32(tileX + pixel % 34u) - 1;
      let inputY = i32(tileY + pixel / 34u) - 1;
      if (block < ${g}u && inputX >= 0 && inputY >= 0 &&
          inputX < i32(params.outputWidth) && inputY < i32(params.outputHeight)) {
        value = input${de}[${ae(de,`u32(inputX)`,`u32(inputY)`)} + block];
      }`,pe=[];for(let e=0;e<2;e++)for(let t=0;t<2;t++)pe.push(`{
      let matrix = phase * 4u + ${e*2+t}u;
      let offsetY = select(${Xt[0][e]+1}u, ${Xt[1][e]+1}u, phaseY == 1u);
      let offsetX = select(${Xt[0][t]+1}u, ${Xt[1][t]+1}u, phaseX == 1u);
      ${ie(`matrix`)}
      ${re((e,t)=>`((${e}u + offsetY) * 18u + ${t*u}u + offsetX) * ${u}u`,`${u}u`)}
    }`);let me=jn(i,`let ky = tap / 3u;
      let kx = tap % 3u;
      ${ie(`tap`)}
      ${re((e,t)=>`((phaseY + ${e*2}u + ky) * 34u + phaseX + kx + ${t*u*2}u) * ${u}u`,`${u*2}u`)}`),he=[];for(let e=0;e<4;e++)for(let o=0;o<a;o++)he.push(`{
    ${Array.from({length:b},(t,n)=>D(`resultTile`,`resultBase + ${n*u*u}u`,k(e,n,o),`${u}u`)).join(`
    `)}
    workgroupBarrier();
    let outputY = tileY + phaseY + ${e*2}u;
    for (var e = lane; e < ${16*m}u; e += ${i.subgroupSize}u) {
      let pixel = e / ${m}u;
      let outputX = tileX + phaseX + pixel * 2u;
      let outputBlock = blockBase + ${o*m}u + e % ${m}u;
      if (outputX < params.outputWidth && outputY < params.outputHeight && outputBlock < ${r}u) {
        let base = resultBase + pixel * ${u}u + (e % ${m}u) * 4u;
        let acc = vec4<f32>(f32(resultTile[base]), f32(resultTile[base + 1u]),
          f32(resultTile[base + 2u]), f32(resultTile[base + 3u])) + bias[outputBlock];
        outputData[(outputY * params.outputWidth + outputX) * ${r}u + outputBlock] = ${I(L(`acc`,n),t)};
      }
    }
    workgroupBarrier();
  }`);return`${e===`fp16`||t===`fp16`||f===`f16`||p===`f16`?`enable f16;
`:``}${te}
struct Params {
  outputWidth: u32,
  outputHeight: u32,
  outputBlocks: u32,
  inputBlocks: u32,
  source0Width: u32,
  source0Height: u32,
  source1Width: u32,
  source1Height: u32,
}
@group(0) @binding(0) var<storage, ${j(l)}> input0: array<${S}>;
@group(0) @binding(1) var<storage, ${j(l)}> input1: array<${S}>;
@group(0) @binding(2) var<storage, read> weights: array<${S}>;
@group(0) @binding(3) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> outputData: array<${C}>;
@group(0) @binding(5) var<uniform> params: Params;

var<workgroup> inputTile: array<${f}, ${d*oe*4}>;
var<workgroup> weightTile: array<${f}, ${d*se*4}>;
var<workgroup> resultTile: array<${p}, ${64*u}>;

@compute @workgroup_size(${x})
fn main(
  @builtin(local_invocation_index) localIndex: u32,
  @builtin(workgroup_id) workgroupId: vec3<u32>,
  @builtin(subgroup_id) subgroup: u32,
  @builtin(subgroup_invocation_id) lane: u32
) {
  let tileX = workgroupId.x * 32u;
  let tileY = workgroupId.y * 8u;
  let blockBase = workgroupId.z * ${y/4}u;
  let phase = subgroup;
  let phaseY = subgroup >> 1u;
  let phaseX = subgroup & 1u;
  let resultBase = subgroup * ${16*u}u;
  ${ne.join(`
  `)}

  ${An(_,[le(6,18,ue),ce(16,h,0)],pe.join(`
    `),x,S,f,c)}

  ${An(v,[le(10,34,fe),ce(9,g,16*h*r*4)],me,x,S,f,c)}

  ${he.join(`
  `)}
}
`}function Pn(e,t=`auto`){let n=e.features.has(`shader-f16`);if(t===`fp16`&&!n)throw Error(`OIDN FP16 was requested but the OIDNGPUDevice does not have shader-f16 enabled`);return t===`auto`?n?`fp16`:`fp32`:t}var Fn=class{_device;precision;kernelSetting;gemm;maxSpatialInputBlocks;subgroupsAvailable;subgroupMatrix;subgroupMatrixOutputFragments;subgroupMatrixSubPixel;subgroupMatrixDoubleBuffer;model;subPixelDecoders=new Map;_subgroupMatrixFixedFragments;_quadConvEnabled;_quadConvLayers=new Set;_gemmByOutputBlocks=new Map;constructor(e,t,n,r){this._device=e,this.precision=Pn(e,n.precision??`auto`),this.kernelSetting=n.kernel??`auto`;let i=n.gemm?.workgroupSize??[8,8];if(this.gemm=Object.freeze({tilePolicy:n.gemm?.tilePolicy??(n.gemm?.workgroupSize?`fixed`:`output-aligned`),decoderLoad:n.gemm?.decoderLoad??`per-load`,decoderSubPixel:n.gemm?.decoderSubPixel??this.precision===`fp16`,unrollRows:n.gemm?.unrollRows??!1,poolLayout:n.gemm?.poolLayout??`channels`,sharedLayout:n.gemm?.sharedLayout??(this.precision===`fp16`?`padded-input`:`padded`),accumulationOrder:n.gemm?.accumulationOrder??`k-major`,finalLayer:n.gemm?.finalLayer??`shared-auto`,loadMode:n.gemm?.loadMode??`native`,addressMode:n.gemm?.addressMode??`incremental`,weightLayout:n.gemm?.weightLayout??`k-major`,rowsPerThread:n.gemm?.rowsPerThread??8,workgroupSize:Object.freeze([i[0],i[1]])}),![`fixed`,`output-aligned`].includes(this.gemm.tilePolicy))throw Error(`Unsupported GEMM tile policy: ${this.gemm.tilePolicy}`);if(![`per-load`,`source-first`].includes(this.gemm.decoderLoad))throw Error(`Unsupported GEMM decoder load: ${this.gemm.decoderLoad}`);if(![`spatial`,`channels`].includes(this.gemm.poolLayout))throw Error(`Unsupported GEMM pool layout: ${this.gemm.poolLayout}`);if(![`linear`,`padded`,`padded-input`,`padded-weights`].includes(this.gemm.sharedLayout))throw Error(`Unsupported GEMM shared layout: ${this.gemm.sharedLayout}`);if(![`k-major`,`row-major`].includes(this.gemm.accumulationOrder))throw Error(`Unsupported GEMM accumulation order: ${this.gemm.accumulationOrder}`);if(![`direct`,`shared-input`,`shared-input-weights`,`shared-auto`].includes(this.gemm.finalLayer))throw Error(`Unsupported GEMM final layer: ${this.gemm.finalLayer}`);if(![`native`,`packed-weights`,`packed-all`].includes(this.gemm.loadMode))throw Error(`Unsupported GEMM load mode: ${this.gemm.loadMode}`);if(![`analytic`,`incremental`,`base-offset`].includes(this.gemm.addressMode))throw Error(`Unsupported GEMM address mode: ${this.gemm.addressMode}`);if(![`output-major`,`k-major`].includes(this.gemm.weightLayout))throw Error(`Unsupported GEMM weight layout: ${this.gemm.weightLayout}`);let a=R(this.gemm),o=(rn(this.gemm).input+rn(this.gemm).weights)*4*(this.precision===`fp16`?2:4);if(![2,4,8].includes(a.rowsPerThread)||![4,8,16].includes(a.workgroupX)||![4,8].includes(a.workgroupY)||i.length!==2||a.workgroupX>e.limits.maxComputeWorkgroupSizeX||a.workgroupY>e.limits.maxComputeWorkgroupSizeY||a.workgroupX*a.workgroupY>e.limits.maxComputeInvocationsPerWorkgroup||o>e.limits.maxComputeWorkgroupStorageSize)throw Error(`Unsupported GEMM tile configuration for this OIDNGPUDevice`);this.subgroupsAvailable=e.features.has(`subgroups`);let s=e.limits;this._quadConvEnabled=r&&this.kernelSetting===`auto`&&!n.gemm&&this.precision===`fp16`&&this.subgroupsAvailable&&t.spec.family===`oidn-unet-small`&&s.maxComputeWorkgroupSizeX>=8&&s.maxComputeWorkgroupSizeY>=4&&s.maxComputeInvocationsPerWorkgroup>=128&&s.maxComputeWorkgroupStorageSize>=xn(bn,8);let c=n.subgroupMatrix??{},l=this.kernelSetting===`subgroup-matrix`?En(e,c.accumulation):void 0;this.subgroupMatrixOutputFragments=l?Dn(l,c):0,this.subgroupMatrixSubPixel=c.subPixel??!0,this._subgroupMatrixFixedFragments=c.outputFragments!==void 0;let u=t=>l!==void 0&&On(l,this.subgroupMatrixOutputFragments,this.subgroupMatrixSubPixel,t)<=e.limits.maxComputeWorkgroupStorageSize;if(l&&c.outputFragments===void 0&&!u(!1)&&(this.subgroupMatrixOutputFragments=1),this.subgroupMatrixDoubleBuffer=(c.doubleBuffer??!1)&&u(!0),l&&4*l.subgroupSize<=e.limits.maxComputeInvocationsPerWorkgroup&&4*l.subgroupSize<=e.limits.maxComputeWorkgroupSizeX&&u(this.subgroupMatrixDoubleBuffer)&&(this.subgroupMatrix=l),this.maxSpatialInputBlocks=this.precision===`fp16`&&e.limits.maxComputeInvocationsPerWorkgroup>=64&&e.limits.maxComputeWorkgroupSizeX>=8&&e.limits.maxComputeWorkgroupSizeY>=8?Math.floor(e.limits.maxComputeWorkgroupStorageSize/800):0,t.inputChannels%3!=0||t.inputChannels<3||t.inputChannels>9)throw Error(`Native OIDN expects 3, 6, or 9 input channels, got ${t.inputChannels}`);this.model={spec:t.spec,inputChannels:t.inputChannels,outputChannels:t.outputChannels,channelsByValue:new Map(t.channelsByValue),convChannels:new Map(t.convChannels)};let d=nt(this.model,{fuseConvPool:!1});if(this._quadConvEnabled)for(let e of d.nodes){if(e.op!==`conv2d`||e.activation!==`relu`||e.id===this.model.spec.output)continue;let{inputChannels:t,outputChannels:n}=this.model.convChannels.get(e.id);n!==32||s.maxComputeWorkgroupStorageSize<xn(N(t),4)||((e.id===`enc_conv1`||e.id===`enc_conv2`||e.id===`enc_conv3`||e.id===`enc_conv4`)&&t===32||e.id===`dec_conv1b`&&(t===32||t===64)||e.id===`dec_conv2b`&&t===64)&&this._quadConvLayers.add(e.id)}for(let e of d.nodes){if(e.op===`fusedUpsampleConcatConv2d`){let t=this.subPixelDecoder(e);t&&this.subPixelDecoders.set(e.conv.id,t)}if(e.op!==`conv2d`&&e.op!==`maxPool2d`&&e.op!==`fusedUpsampleConcatConv2d`)throw Error(`Native OIDN descriptor ${t.spec.id} leaves unsupported ${e.op} node ${e.id} after graph optimization`)}}isQuadLayer(e){return this._quadConvLayers.has(e)}pipelineSpec(e,t,n=this.subgroupMatrixOutputFragments,r){let i=this._kernelSpec(e,t,n,r);if(r?.rows&&!i.rowTile)throw Error(`Unsupported layered kernel ${i.key}`);return r?{...i,key:Et(r)+i.key}:i}_kernelSpec(e,t,n,r){let i=r?.rows!==void 0;if(e.op===`conv2d`){let a=t?`fp32`:this.precision,o=N(this.model.convChannels.get(e.id).inputChannels),s=N(this.model.convChannels.get(e.id).outputChannels),c=this._gemmForOutput(s),l=this.selectConvKernel(o,t,e.id),u=c.finalLayer===`shared-input-weights`||c.finalLayer===`shared-auto`&&Ht(this.precision,o,!0)<=this._device.limits.maxComputeWorkgroupStorageSize;return l!==`subgroup-matrix`&&t&&this.model.convChannels.get(e.id).outputChannels===3&&(this.kernelSetting===`auto`||this.kernelSetting===`implicit-gemm`||this.kernelSetting===`subgroup-matrix`)&&c.finalLayer!==`direct`&&this._device.limits.maxComputeWorkgroupSizeX>=8&&this._device.limits.maxComputeWorkgroupSizeY>=8&&this._device.limits.maxComputeInvocationsPerWorkgroup>=64&&Ht(this.precision,o,u)<=this._device.limits.maxComputeWorkgroupStorageSize?{key:`conv-final-rgb/${this.precision}/${e.activation}/in${o}/weights-${u?`shared`:`storage`}`,kernel:`direct`,code:Kt(this.precision,e.activation,o,u,r),rowTile:i?{kind:`rgb`,width:8,height:8}:void 0}:this._quadConvLayers.has(e.id)?this._quadPipelineSpec(o,!1,r):l===`subgroup-matrix`?this._subgroupMatrixSpec(`conv/${e.activation}/in${o}/out${s}`,a,e.activation,o,s,n,void 0,!1,r):{key:`conv-${l}/${this.precision}/${a}/${e.activation}/in${o}/out${s}`+(l===`implicit-gemm`?`/address-${c.addressMode}/weights-${c.weightLayout}-v1/tile-${c.workgroupSize.join(`x`)}-r${c.rowsPerThread}/loads-${c.loadMode}/shared-${c.sharedLayout}/acc-${c.accumulationOrder}/unroll-${Number(c.unrollRows)}`:``),kernel:l,code:l===`implicit-gemm`?mn(this.precision,a,e.activation,o,s,c,r):l===`spatial`?en(this.precision,a,e.activation,o,s,r):l===`subgroup`?$t(this.precision,a,e.activation,o,s,r):Qt(this.precision,a,e.activation,o,s,r),rowTile:i&&l===`implicit-gemm`?{kind:`gemm`,width:R(c).tileM,height:1}:void 0}}if(e.op===`maxPool2d`){let t=N(this.model.channelsByValue.get(e.id)),n=this._coalescedPool();return{key:`max-pool/${this.precision}/out${t}/${n?`channels`:`spatial`}`,kernel:`direct`,code:nn(this.precision,t,n,r),rowTile:i?{kind:`pool`,width:8,height:8}:void 0}}if(e.op===`fusedConvReluMaxPool2d`){let t=N(this.model.convChannels.get(e.conv.id).inputChannels),i=N(this.model.convChannels.get(e.conv.id).outputChannels);return this._quadConvLayers.has(e.conv.id)?this._quadPipelineSpec(t,!0,r):this._matrixPool()?this._subgroupMatrixSpec(`conv-pool/${e.conv.activation}/in${t}/out${i}`,this.precision,e.conv.activation,t,i,n,void 0,!0,r):{key:`conv-pool/${this.precision}/${e.conv.activation}/in${t}/out${i}`,kernel:`direct`,code:tn(this.precision,e.conv.activation,t,i,r)}}if(e.op===`fusedUpsampleConcatConv2d`){if(e.inputs.length!==2)throw Error(`Native fused decoder ${e.id} requires two inputs`);let a=e.inputs.map(e=>N(this.model.channelsByValue.get(e.value))),o=e.inputs.findIndex(e=>e.upsample);if(o!==0&&o!==1)throw Error(`Native fused decoder ${e.id} has no upsample input`);let s=a[0]+a[1],c=t?`fp32`:this.precision,l=this.selectConvKernel(s,t),u=l===`subgroup`?`direct`:l,d=N(this.model.convChannels.get(e.conv.id).outputChannels);if(this._quadConvEnabled&&e.id===`dec_conv1a`&&e.conv.activation===`relu`&&o===0&&a[0]===8&&a[1]<=3&&d===8&&this.subPixelDecoder(e))return{key:`decoder-spatial-quad/in${a.join(`+`)}`,kernel:`spatial`,quad:!0,code:Cn(a[1],a[0],r),rowTile:i?{kind:`quad-decoder`,width:16,height:8}:void 0};if(u===`subgroup-matrix`&&this.subPixelDecoder(e)){let t=this.subgroupMatrix;return{key:`subgroup-matrix-subpixel/${this.precision}/${c}/${t.dialect}/${t.componentType}-${t.resultType}-${t.size}-sg${t.subgroupSize}/n${n}${this.subgroupMatrixDoubleBuffer?`-db`:``}/${e.conv.activation}/${a.join(`+`)}/out${d}/up${o}`,kernel:`subgroup-matrix`,code:Nn(this.precision,c,e.conv.activation,d,t,n,a,o,this.subgroupMatrixDoubleBuffer,r)}}if(u===`subgroup-matrix`)return this._subgroupMatrixSpec(`decoder/${e.conv.activation}/${a.join(`+`)}/out${d}/up${o}`,c,e.conv.activation,s,d,n,{sourceBlocks:a,upsampledSource:o},!1,r);let f=this._gemmForOutput(d),p=u===`implicit-gemm`&&this.subPixelDecoder(e)!==void 0;return{key:`decoder-${u}${p?`-subpixel`:``}/${this.precision}/${c}/${e.conv.activation}/${a.join(`+`)}/out${d}/up${o}`+(u===`implicit-gemm`?`/address-${f.addressMode}/weights-${f.weightLayout}-v1/tile-${f.workgroupSize.join(`x`)}-r${f.rowsPerThread}/loads-${f.loadMode}/shared-${f.sharedLayout}/acc-${f.accumulationOrder}/unroll-${Number(f.unrollRows)}/decoder-${f.decoderLoad}`:``),kernel:u,code:u===`implicit-gemm`?(p?gn:hn)(this.precision,c,e.conv.activation,a,o,d,f,r):u===`spatial`?vn(this.precision,c,e.conv.activation,a,o,d,r):_n(this.precision,c,e.conv.activation,a,o,d,r),rowTile:i&&p?{kind:`subpixel`,width:R(f).tileM,height:1}:void 0}}throw Error(`Native OIDN does not implement unfused ${e.op} node ${e.id}`)}subPixelDecoder(e){if(e.id===this.model.spec.output||e.inputs.length!==2)return;let t=this.selectConvKernel(N(this.model.convChannels.get(e.conv.id).inputChannels),!1);if(!(t===`subgroup-matrix`&&this.subgroupMatrixSubPixel)&&!(t===`implicit-gemm`&&this.gemm.decoderSubPixel&&this.gemm.weightLayout===`k-major`))return;let n=e.inputs[0].upsample?0:e.inputs[1].upsample?1:-1;if(n!==-1)return{sourceBlocks:e.inputs.map(e=>N(this.model.channelsByValue.get(e.value))),upsampledSource:n}}_subgroupMatrixSpec(e,t,n,r,i,a,o,s=!1,c){let l=this.subgroupMatrix;return{key:`subgroup-matrix/${this.precision}/${t}/${l.dialect}/${l.componentType}-${l.resultType}-${l.size}-sg${l.subgroupSize}/n${a}${this.subgroupMatrixDoubleBuffer?`-db`:``}/${e}`,kernel:`subgroup-matrix`,code:Mn(this.precision,t,n,r,i,l,a,this.subgroupMatrixDoubleBuffer,o,s,c)}}fragmentsFor(e){let t=Math.min(this.subgroupMatrixOutputFragments,Math.ceil(N(e.channels)*4/this.subgroupMatrix.size));return this._subgroupMatrixFixedFragments||t===1?t:Math.ceil(e.width/32)*Math.ceil(e.height/8)*Math.ceil(N(e.channels)*4/(t*this.subgroupMatrix.size))<1024?1:t}_gemmForOutput(e){if(this.gemm.tilePolicy!==`output-aligned`||this.gemm.workgroupSize[0]!==8||e<=0||e%16!=0)return this.gemm;let t=this._gemmByOutputBlocks.get(e);if(t)return t;let n=Object.freeze({...this.gemm,workgroupSize:Object.freeze([16,this.gemm.workgroupSize[1]])}),r=R(n),i=rn(n),a=this._device.limits,o=r.workgroupX<=a.maxComputeWorkgroupSizeX&&r.workgroupY<=a.maxComputeWorkgroupSizeY&&r.workgroupX*r.workgroupY<=a.maxComputeInvocationsPerWorkgroup&&(i.input+i.weights)*4*(this.precision===`fp16`?2:4)<=a.maxComputeWorkgroupStorageSize?n:this.gemm;return this._gemmByOutputBlocks.set(e,o),o}_matrixPool(){let e=this.subgroupMatrix;return this.model.spec.family===`oidn-unet-large`&&this.precision===`fp16`&&e?.dialect===`naga`&&e.size===8&&e.subgroupSize===32&&e.componentType===`f16`&&e.resultType===`f32`}convPoolOptions(){return this._matrixPool()?{fuseConvPool:!0}:{fuseConvPool:this._quadConvLayers.size>0,fuseConvPoolLayers:this._quadConvLayers}}_quadTileHeight(e){return this._device.limits.maxComputeWorkgroupStorageSize>=xn(e,8)?8:4}_quadPipelineSpec(e,t,n){let r=this._quadTileHeight(e);return{key:`conv-spatial-quad/in${e}/${t?`pool`:`relu`}/h${r}`,kernel:`spatial`,quad:!0,code:Sn(e,t,r,n),rowTile:n?.rows?{kind:t?`quad-pool`:`quad`,width:16,height:r}:void 0}}_coalescedPool(){return this.gemm.poolLayout===`channels`&&(this.kernelSetting===`auto`||this.kernelSetting===`implicit-gemm`||this.kernelSetting===`subgroup-matrix`)}selectConvKernel(e,t,n){let r=this.precision===`fp16`&&e<=this.maxSpatialInputBlocks;return this.kernelSetting===`direct`?`direct`:this.kernelSetting===`spatial`?r?`spatial`:`direct`:this.kernelSetting===`implicit-gemm`?t?`direct`:`implicit-gemm`:this.kernelSetting===`subgroup`?this.subgroupsAvailable?`subgroup`:`direct`:this.kernelSetting===`subgroup-matrix`?t?this.subgroupMatrix?.dialect===`naga`?`subgroup-matrix`:`direct`:this.subgroupMatrix?`subgroup-matrix`:`implicit-gemm`:t?`direct`:n&&this._quadConvLayers.has(n)?`spatial`:`implicit-gemm`}dispatchGroups(e,t,n,r,i){let a=N(t.channels);if(e.op===`maxPool2d`&&this._coalescedPool()){let e=Math.ceil(t.width*a/8),n=this._device.limits.maxComputeWorkgroupsPerDimension;return[Math.min(e,n),Math.ceil(t.height/8),Math.ceil(e/n)]}if(n===`subgroup-matrix`){let n=e.op===`fusedConvReluMaxPool2d`?2:1;return[Math.ceil(t.width*n/32),Math.ceil(t.height*n/8),Math.ceil(a/(i*this.subgroupMatrix.size/4))]}if(r){let n=e.op===`fusedConvReluMaxPool2d`,r=n?e.conv.id:e.id,i=N(this.model.convChannels.get(r).inputChannels),a=n?2:1,o=e.op===`fusedUpsampleConcatConv2d`?8:this._quadTileHeight(i);return[Math.ceil(t.width*a/16),Math.ceil(t.height*a/o),1]}if(n===`implicit-gemm`){let n=R(this._gemmForOutput(a)),r=e.op===`fusedUpsampleConcatConv2d`&&this.subPixelDecoder(e)!==void 0,i=r?Math.ceil(t.width/2)*Math.ceil(t.height/2):t.width*t.height;return[Math.ceil(i/n.tileM),Math.ceil(a/n.tileNBlocks),r?4:1]}return[Math.ceil(t.width/8),Math.ceil(t.height/8),a]}};function In(e,t){return e.width*e.height*N(e.channels)*4*t}function Ln(e){return e.op===`concat`?e.inputs:e.op===`fusedUpsampleConcatConv2d`?e.inputs.map(e=>e.value):[e.input]}function Rn(e,t){let n=e.nodes.some(e=>e.op===`fusedConvReluMaxPool2d`),r=[],i=new Map;e.nodes.forEach((e,t)=>{for(let n of Ln(e))i.set(n,t)}),i.set(e.spec.output,e.nodes.length);let a=(e,t,a,o)=>{let s=In(t,a),c=r.filter(e=>e.lastUse<o),l=c.filter(e=>e.capacity>=s).sort((e,t)=>e.capacity-t.capacity)[0];!l&&n&&(l=c.sort((e,t)=>t.capacity-e.capacity)[0]),l||(l={capacity:0,lastUse:-2,values:[]},r.push(l)),l.capacity=Math.max(l.capacity,s),l.lastUse=i.get(e)??-1,l.values.push(e)},o=t===`fp16`?2:4;return a(e.spec.input,e.inputShape,o,-1),e.plannedNodes.forEach(({node:t,outputShape:n},r)=>{a(t.id,n,t.id===e.spec.output?4:o,r)}),r}function zn(e,t){let n=P(e),r=Array.from({length:t},(e,t)=>`@group(0) @binding(${t}) var<storage, read> input${t}: array<vec4<f32>>;`).join(`
`),i=Array.from({length:t},(e,t)=>{let n=t*3;return`if (channel < ${n+3}u) { return input${t}[pixel][channel - ${n}u]; }`}).join(`
  `),a=t,o=t+1;return`${F(e)}
struct Params {
  width: u32,
  height: u32,
  outputBlocks: u32,
  inputChannels: u32,
}
${r}
@group(0) @binding(${a}) var<storage, read_write> outputData: array<${n}>;
@group(0) @binding(${o}) var<uniform> params: Params;

fn readChannel(pixel: u32, channel: u32) -> f32 {
  ${i}
  return 0.0;
}

@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height || gid.z >= params.outputBlocks) {
    return;
  }
  let pixel = gid.y * params.width + gid.x;
  let firstChannel = gid.z * 4u;
  let value = vec4<f32>(
    readChannel(pixel, firstChannel),
    readChannel(pixel, firstChannel + 1u),
    readChannel(pixel, firstChannel + 2u),
    readChannel(pixel, firstChannel + 3u)
  );
  outputData[pixel * params.outputBlocks + gid.z] = ${I(`value`,e)};
}
`}var Bn;function Vn(e){let t=e&32768?-1:1,n=e>>>10&31,r=e&1023;return n===0?t*r*2**-24:n===31?r===0?t*(1/0):NaN:t*(1+r/1024)*2**(n-15)}var Hn=new DataView(new ArrayBuffer(4));function Un(e){Hn.setFloat32(0,e);let t=Hn.getUint32(0),n=t>>>16&32768,r=t>>>23&255,i=t&8388607;if(r===255)return n|31744|(i?512:0);let a=r-127+15;if(a>=31)return n|31744;if(a<=0){if(a<-10)return n;let e=i|8388608,t=14-a,r=e>>>t,o=e&(1<<t)-1,s=1<<t-1;return n|(o>s||o===s&&r&1?r+1:r)}let o=a<<10|i>>>13,s=i&8191;return n|(s>4096||s===4096&&o&1?o+1:o)}function Wn(){if(!Bn){Bn=new Float32Array(65536);for(let e=0;e<Bn.length;e++)Bn[e]=Vn(e)}return Bn}function Gn(e){if(e.desc.dataType===`Float32`)return new Float32Array(e.data.buffer,e.data.byteOffset,e.data.byteLength/4);let t=new Uint16Array(e.data.buffer,e.data.byteOffset,e.data.byteLength/2),n=new Float32Array(t.length);if(t.length<4096)for(let e=0;e<t.length;e++)n[e]=Vn(t[e]);else{let e=Wn();for(let r=0;r<t.length;r++)n[r]=e[t[r]]}return n}function Kn(e,t,n,r){let i=qt(n.byteLength,4),a=e.createBuffer({label:t,size:i,usage:r,mappedAtCreation:!0});return new Uint8Array(a.getMappedRange()).set(n),a.unmap(),a}function qn(e,t,n){let r=new Uint32Array(qt(n.length,4));return r.set(n),Kn(e,t,new Uint8Array(r.buffer,r.byteOffset,r.byteLength),M.UNIFORM)}function Jn(e,t,n,r,i){let a=N(n.inputChannels),o=N(n.outputChannels),s=o*n.kernelHeight*n.kernelWidth*a*4*4,c=r===`fp16`&&n.weight.desc.dataType===`Float16`,l=r===`fp16`?new Uint16Array(s):void 0,u=l?void 0:new Float32Array(s),d=c?new Uint16Array(n.weight.data.buffer,n.weight.data.byteOffset,n.weight.data.byteLength/2):void 0,f=d?void 0:Gn(n.weight);for(let e=0;e<o;e++)for(let t=0;t<n.kernelHeight;t++)for(let r=0;r<n.kernelWidth;r++)for(let s=0;s<a;s++)for(let c=0;c<4;c++){let p=e*4+c;for(let m=0;m<4;m++){let h=s*4+m,g=(i===`k-major`?(((t*n.kernelWidth+r)*a+s)*o+e)*16:(((e*n.kernelHeight+t)*n.kernelWidth+r)*a+s)*16)+m*4+c;if(p<n.outputChannels&&h<n.inputChannels){let e=((p*n.inputChannels+h)*n.kernelHeight+t)*n.kernelWidth+r;l?l[g]=d?d[e]:Un(f[e]):u[g]=f[e]}}}let p=new Float32Array(o*4);p.set(Gn(n.bias));let m=Kn(e,`oidn/${t}/weights/${r}/${i}`,l?new Uint8Array(l.buffer):new Uint8Array(u.buffer),M.STORAGE);try{return{weights:m,weightLayout:i,bias:Kn(e,`oidn/${t}/bias`,new Uint8Array(p.buffer),M.STORAGE)}}catch(e){throw m.destroy(),e}}function Yn(e,t,n,r,i,a){let o=N(n.outputChannels),s=i[a],c=i[1-a],l=a===0?0:i[0]*4,u=a===0?i[0]*4:0,d=16*s*o*16,f=new Float32Array(d+9*c*o*16),p=Gn(n.weight),m=(e,t,r,i)=>e<n.outputChannels&&t<n.inputChannels?p[((e*n.inputChannels+t)*3+r)*3+i]:0;for(let e=0;e<o*4;e++){let t=e>>2,n=e&3;for(let r=0;r<s*4;r++)for(let i=0;i<4;i++)for(let a=0;a<4;a++){let c=0;for(let t of Zt[i>>1][a>>1])for(let n of Zt[i&1][a&1])c+=m(e,l+r,t,n);let u=((i*4+a)*s+(r>>2))*o+t;f[u*16+(r&3)*4+n]=c}for(let r=0;r<c*4;r++)for(let i=0;i<9;i++){let a=(i*c+(r>>2))*o+t;f[d+a*16+(r&3)*4+n]=m(e,u+r,i/3|0,i%3)}}let h;if(r===`fp16`){let e=new Uint16Array(f.length);for(let t=0;t<f.length;t++)e[t]=Un(f[t]);h=new Uint8Array(e.buffer)}else h=new Uint8Array(f.buffer);let g=new Float32Array(o*4);g.set(Gn(n.bias));let _=Kn(e,`oidn/${t}/weights/${r}/subpixel`,h,M.STORAGE);try{return{weights:_,weightLayout:`k-major`,bias:Kn(e,`oidn/${t}/bias`,new Uint8Array(g.buffer),M.STORAGE)}}catch(e){throw _.destroy(),e}}var Xn=new WeakMap;function Zn(e){let t=Xn.get(e);return t||(t=new Map,Xn.set(e,t)),t}var Qn=class{_device;usedKernels=new Set;get weightBuffers(){return[...this._packedConvs.values()].flatMap(e=>[e.weights,e.bias])}precision;kernelSetting;gemm;maxSpatialInputBlocks;subgroupsAvailable;subgroupMatrix;subgroupMatrixOutputFragments;subgroupMatrixSubPixel;subgroupMatrixDoubleBuffer;_model;_kernels;_packedConvs=new Map;_pipelineCache;_executionCache=new Map;_retiredExecutions=new Set;_clock=0;_shapeCacheSize;_profileNextExecution=!1;_profileOperations=0;_resources=new Rt;_disposed=!1;constructor(e,t,n={},r=!1){this._device=e,this._pipelineCache=Zn(e);let i=new Fn(e,t,n,r);this._kernels=i,this.precision=i.precision,this.kernelSetting=i.kernelSetting,this.gemm=i.gemm,this.maxSpatialInputBlocks=i.maxSpatialInputBlocks,this.subgroupsAvailable=i.subgroupsAvailable,this.subgroupMatrix=i.subgroupMatrix,this.subgroupMatrixOutputFragments=i.subgroupMatrixOutputFragments,this.subgroupMatrixSubPixel=i.subgroupMatrixSubPixel,this.subgroupMatrixDoubleBuffer=i.subgroupMatrixDoubleBuffer,this._model=i.model,this._shapeCacheSize=Math.max(1,n.shapeCacheSize??2);try{for(let[n,r]of t.convTensors){let a=this._kernels.selectConvKernel(N(r.inputChannels),n===t.spec.output,n),o=a===`implicit-gemm`?this.gemm.weightLayout:a===`subgroup-matrix`?`k-major`:`output-major`,s=i.subPixelDecoders.get(n),c=s?Yn(e,n,r,this.precision,s.sourceBlocks,s.upsampledSource):Jn(e,n,r,this.precision,o);this._resources.track(`gpu-buffer`,c.weights),this._resources.track(`gpu-buffer`,c.bias),this._packedConvs.set(n,c)}}catch(e){for(let e of this._packedConvs.values())this._releaseBuffer(e.weights),this._releaseBuffer(e.bias);throw this._packedConvs.clear(),e}}_pipeline(e,t){let n=this._pipelineCache.get(e);return n||(n=this._device.createComputePipeline({label:`oidn/${e}`,layout:`auto`,compute:{module:this._device.createShaderModule({label:`oidn/${e}`,code:t}),entryPoint:`main`}}),this._pipelineCache.set(e,n)),n}_nodePipelineSpec(e,t,n,r){return this._kernels.pipelineSpec(e,t,n,r)}_convPoolOptions(){return this._kernels.convPoolOptions()}_nodePipeline(e,t){let{key:n,code:r}=this._nodePipelineSpec(e,t);return this._pipeline(n,r)}_planActivationSlots(e){return Rn(e,this.precision)}_createExecution(e,t){let n=at(this._model,e,t,this._convPoolOptions()),r=new Map,i=[],a=this._planActivationSlots(n),o=[],s=e=>(o.push(e),this._resources.track(`gpu-buffer`,e));try{a.forEach((n,a)=>{let o=s(this._device.createBuffer({label:`oidn/activation/${e}x${t}/${a}`,size:qt(n.capacity,4),usage:M.STORAGE|M.COPY_SRC|M.COPY_DST}));i.push({buffer:o,capacity:n.capacity});for(let e of n.values)r.set(e,o)});let o=this._model.inputChannels/3,c=`pack/${this.precision}/${o}`,l=this._pipeline(c,zn(this.precision,o)),u=[],d=[],f=[],p=[],m=[],h=[],g=[];n.plannedNodes.forEach(({node:i,outputShape:a},o)=>{let c=i.id===n.spec.output,l=this.subgroupMatrix?this._kernels.fragmentsFor(a):0,_=this._nodePipelineSpec(i,c,l);_.kernel&&this.usedKernels.add(_.kernel);let v=this._pipeline(_.key,_.code);u.push(v),d.push(_.kernel??`direct`),f.push(_.quad??!1),p.push(_.kernel===`subgroup-matrix`?l:0),m.push(this._nodeDispatchGroups(i,a,d[o],f[o],p[o]));let y=r.get(i.id),b,x,S;if(i.op===`conv2d`){let e=n.valueShapes.get(i.input);S=i.id,x=[e.width,e.height,a.width,a.height,N(e.channels),N(a.channels)];let t=this._packedConvs.get(S);b=[{binding:0,resource:{buffer:r.get(i.input)}},{binding:1,resource:{buffer:t.weights}},{binding:2,resource:{buffer:t.bias}},{binding:3,resource:{buffer:y}}]}else if(i.op===`maxPool2d`){let e=n.valueShapes.get(i.input);x=[e.width,e.height,a.width,a.height,N(a.channels)],b=[{binding:0,resource:{buffer:r.get(i.input)}},{binding:1,resource:{buffer:y}}]}else if(i.op===`fusedConvReluMaxPool2d`){let e=n.valueShapes.get(i.input);S=i.conv.id,x=[e.width,e.height,a.width,a.height,N(e.channels),N(a.channels)];let t=this._packedConvs.get(S);b=[{binding:0,resource:{buffer:r.get(i.input)}},{binding:1,resource:{buffer:t.weights}},{binding:2,resource:{buffer:t.bias}},{binding:3,resource:{buffer:y}}]}else if(i.op===`fusedUpsampleConcatConv2d`){S=i.conv.id;let e=n.valueShapes.get(i.inputs[0].value),t=n.valueShapes.get(i.inputs[1].value);x=[a.width,a.height,N(a.channels),N(this._model.convChannels.get(S).inputChannels),e.width,e.height,t.width,t.height];let o=this._packedConvs.get(S);b=[{binding:0,resource:{buffer:r.get(i.inputs[0].value)}},{binding:1,resource:{buffer:r.get(i.inputs[1].value)}},{binding:2,resource:{buffer:o.weights}},{binding:3,resource:{buffer:o.bias}},{binding:4,resource:{buffer:y}}]}else throw Error(`Unexpected native node ${i.op}`);let C=s(qn(this._device,`oidn/${i.id}/params/${e}x${t}`,x));g.push(C),b.push({binding:b.length,resource:{buffer:C}}),h.push(this._device.createBindGroup({label:`oidn/${i.id}/bindings`,layout:v.getBindGroupLayout(0),entries:b}))});let _=s(qn(this._device,`oidn/input/params/${e}x${t}`,[e,t,N(this._model.inputChannels),this._model.inputChannels]));return g.push(_),{plan:n,valueBuffers:r,slots:i,nodeBindings:h,nodePipelines:u,nodeKernels:d,nodeQuads:f,nodeFragments:p,nodeDispatches:m,inputPipeline:l,inputUniform:_,ownedBuffers:g,lastUsed:++this._clock}}catch(e){for(let e of o)this._releaseBuffer(e);throw e}}_execution(e,t){if(this._disposed)throw Error(`Native OIDN executor is disposed`);let n=`${e}x${t}`,r=this._executionCache.get(n);if(!r&&(r=this._createExecution(e,t),this._executionCache.set(n,r),this._executionCache.size>this._shapeCacheSize)){let e=[...this._executionCache.entries()].filter(([e])=>e!==n).sort((e,t)=>e[1].lastUsed-t[1].lastUsed)[0];e&&(this._executionCache.delete(e[0]),this._retireExecution(e[1]))}return r.lastUsed=++this._clock,r}_retireExecution(e){this._destroyExecution(e)}prewarm(e){for(let t of e)this._execution(t.width,t.height)}profileNextExecution(){return this._device.features.has(`timestamp-query`)?(this._profileNextExecution=!0,!0):!1}packedInputBuffer(e,t){let n=this._execution(e,t);return n.valueBuffers.get(n.plan.spec.input)}executePacked(e,t){return this._execute([],e,t,!0)}execute(e,t,n){return this._execute(e,t,n,!1)}_nodeDispatchGroups(e,t,n,r,i){return this._kernels.dispatchGroups(e,t,n,r,i)}_execute(e,t,n,r,i,a){let o=this._model.inputChannels/3;if(!r&&e.length!==o)throw Error(`Native OIDN expected ${o} input buffers, got ${e.length}`);let s=this._execution(t,n),c=s.valueBuffers.get(s.plan.spec.output),l=[...r?[]:[`input-pack`],...s.plan.nodes.map(e=>e.op===`fusedConvReluMaxPool2d`&&this._kernels.isQuadLayer(e.conv.id)?`${e.conv.id}+${e.id}`:e.id)],u=this._profileNextExecution&&this._device.features.has(`timestamp-query`);this._profileNextExecution=!1;let d=l.length*2,f=u?this._resources.track(`gpu-query-set`,this._device.createQuerySet({type:`timestamp`,count:d})):void 0,p=d*8,m,h;try{m=u?this._resources.track(`gpu-buffer`,this._device.createBuffer({label:`oidn/profile/resolve/${t}x${n}`,size:p,usage:M.QUERY_RESOLVE|M.COPY_SRC})):void 0,h=u?this._resources.track(`gpu-buffer`,this._device.createBuffer({label:`oidn/profile/readback/${t}x${n}`,size:p,usage:M.COPY_DST|M.MAP_READ})):void 0}catch(e){throw this._releaseBuffer(h),this._releaseBuffer(m),this._releaseQuerySet(f),e}let g=(e,t)=>({label:e,...f?{timestampWrites:{querySet:f,beginningOfPassWriteIndex:t*2,endOfPassWriteIndex:t*2+1}}:{}}),_=c;try{let l=i??this._device.createCommandEncoder({label:`oidn/native/${t}x${n}`});if(!r){let r=e.map((e,t)=>({binding:t,resource:{buffer:e}}));r.push({binding:o,resource:{buffer:s.valueBuffers.get(s.plan.spec.input)}}),r.push({binding:o+1,resource:{buffer:s.inputUniform}});let i=this._device.createBindGroup({label:`oidn/input/bindings`,layout:s.inputPipeline.getBindGroupLayout(0),entries:r}),a=l.beginComputePass(g(`oidn/input-pack`,0));a.setPipeline(s.inputPipeline),a.setBindGroup(0,i),a.dispatchWorkgroups(Math.ceil(t/8),Math.ceil(n/8),N(this._model.inputChannels)),a.end()}s.plan.plannedNodes.forEach(({node:e},t)=>{let n=l.beginComputePass(g(`oidn/${e.id}`,t+ +!r));n.setPipeline(s.nodePipelines[t]),n.setBindGroup(0,s.nodeBindings[t]);let i=s.nodeDispatches[t];n.dispatchWorkgroups(i[0],i[1],i[2]),n.end()}),f&&(l.resolveQuerySet(f,0,d,m,0),l.copyBufferToBuffer(m,0,h,0,p)),a&&(_=a(c)),this._device.queue.submit([l.finish()])}catch(e){throw this._releaseBuffer(h),this._releaseBuffer(m),this._releaseQuerySet(f),e}return f&&(this._profileOperations++,this._readProfile(f,m,h,l)),_}_readProfile(e,t,n,r){this._releaseQuerySet(e),this._releaseBuffer(t),this._releaseBuffer(n),this._profileOperations--}_releaseBuffer(e){this._resources.release(`gpu-buffer`,e,()=>e.destroy())}_releaseQuerySet(e){this._resources.release(`gpu-query-set`,e,()=>e.destroy())}_destroyExecution(e){e.slots.forEach(e=>this._releaseBuffer(e.buffer)),e.ownedBuffers.forEach(e=>this._releaseBuffer(e))}getResourceInfo(){return this._resources.snapshot(this._retiredExecutions.size+this._profileOperations)}dispose(){if(!this._disposed){this._disposed=!0;for(let e of this._packedConvs.values())this._releaseBuffer(e.weights),this._releaseBuffer(e.bias);this._packedConvs.clear();for(let e of this._executionCache.values())this._destroyExecution(e);this._executionCache.clear();for(let e of this._retiredExecutions)this._destroyExecution(e);this._retiredExecutions.clear()}}};function $n(e){return e}var er=new WeakMap,tr=class extends Qn{_lastExecutionProfile;_tileKernels;_layered;_layeredMiss;_tileWorkspaceVersion=0;_cpuRun;constructor(e,t,n){super($n(e),t,n,!0)}get tileWorkspaceVersion(){return this._tileWorkspaceVersion}_execution(e,t){let n=this._executionCache.has(`${e}x${t}`),r=super._execution(e,t);return n||this._tileWorkspaceVersion++,r}execute(e,t,n){return super.execute(e,t,n)}executeTile(e,t,n,r,i){return this._execute(t??[],n,r,t===void 0,e,e=>i(e))}get _asyncDevice(){return this._device}get _pipelinePromises(){let e=er.get(this._device);return e||(e=new Map,er.set(this._device,e)),e}getLastExecutionProfile(){return this._lastExecutionProfile}_pipelineAsync(e,t){let n=this._pipelineCache.get(e);if(n)return Promise.resolve(n);let r=this._pipelinePromises.get(e);if(r)return r;let i=this._asyncDevice.createComputePipelineAsync({label:`oidn/${e}`,layout:`auto`,compute:{module:this._device.createShaderModule({label:`oidn/${e}`,code:t}),entryPoint:`main`}}).then(t=>(this._pipelineCache.set(e,t),this._pipelinePromises.delete(e),t),t=>{throw this._pipelinePromises.delete(e),t});return this._pipelinePromises.set(e,i),i}_retireExecution(e){this._retiredExecutions.add(e),this._asyncDevice.queue.onSubmittedWorkDone().catch(()=>void 0).then(()=>{this._retiredExecutions.delete(e),this._destroyExecution(e)})}tileFootprint(e,t){let n=this._tileKernels;if(!n)return;let r=at(this._model,e,t,this._convPoolOptions()),i=this._planActivationSlots(r),a=16+32*r.plannedNodes.length,o=0,s=0;for(let{capacity:e}of i)a+=e,o=Math.max(o,e);for(let{node:e,outputShape:t}of r.plannedNodes){let r=n.get(e.id);if(!r)return;let{kernel:i,quad:a}=r,o=i===`subgroup-matrix`?this._kernels.fragmentsFor(t):0,[c,l,u]=this._nodeDispatchGroups(e,t,i,a,o);s=Math.max(s,c,l,u)}return{bytes:a,largestStorageBuffer:o,maxWorkgroups:s}}currentLayered(e,t){let n=this._layered;return n?.width===e&&n.height===t?n:void 0}_tileWorkspaceBytes(e){let t=0;for(let e of[...this._executionCache.values(),...this._retiredExecutions]){for(let n of e.slots)t+=n.buffer.size;for(let n of e.ownedBuffers)t+=n.size}for(let{width:n,height:r}of e)this._executionCache.has(`${n}x${r}`)||(t+=this.tileFootprint(n,r)?.bytes??1/0);return t}prepareLayered(e,t,n,r,i,a,o,s){let{limits:c}=this._device,l=this._layeredMiss;if(l?.width===e&&l.height===t&&l.band===s)return;let u=this.weightBuffers.reduce((e,t)=>e+t.size,0),d=Math.max(80,e*t*16),f=d>Math.min(c.maxStorageBufferBindingSize,c.maxBufferSize)?[]:this._layeredWindows(e,t,u+d);if(!f.length){this._layeredMiss={width:e,height:t,band:s};return}return this._compileLayered(f,e,t,u,n,r,i,a,o,s)}_layeredWindows(e,t,n){let{limits:r}=this._device,i=Ae(this._model.spec.receptiveField),a=[],o=1/0;for(let s=1;s<=4;s++){let c=je(e,s,i);if(c.inputWidth>=o)continue;o=c.inputWidth;let l=at(this._model,c.inputWidth,Math.ceil(t/16)*16,this._convPoolOptions()),u=ht(l,r.minStorageBufferOffsetAlignment);if(u===void 0)break;u<=r.maxBufferSize&&u+n+262144<=469762048&&a.push({image:l,windows:c.windows,overlap:c.overlap})}return a}async _compileLayered(e,t,n,r,i,a,o,s,c,l){let{limits:u}=this._device,d=It.uniformStride(u),f=[],p=this._model.spec.family===`oidn-unet-large`,m=p&&t*n>=2073600,h=p&&t===1920&&n===1080?ot.slice(1):ot,g=l===void 0?[h.filter(e=>e>=64),h.filter(e=>e<64)]:[[l]],_=0;for(let l of g)for(let[p,{image:h,windows:g,overlap:v}]of e.entries()){if(p<_)continue;let e=f.length;for(let e of l){if(!o()||this._disposed)return;let l=_t(h,t,n,e,u.minStorageBufferOffsetAlignment,g,v);if(!l)return;let p=lt(l,m),_=r+p.arenaBytes+p.outputBytes+Math.max(st,d*p.jobs.length);if(_>469762048||p.arenaBytes>u.maxBufferSize||p.largestBinding>Math.min(u.maxStorageBufferBindingSize,u.maxBufferSize)||d*p.jobs.length>u.maxBufferSize)continue;let y=It.describe(p,t,n,i,a,(e,t)=>{let n=this._nodePipelineSpec(e,e.id===h.spec.output),r=e.op===`fusedConvReluMaxPool2d`||e.op===`fusedUpsampleConcatConv2d`?e.conv.id:e.id,i=this._packedConvs.get(r);return{spec:n,dispatch:this._nodeDispatchGroups(e,t,n.kernel??`direct`,n.quad??!1,0),weights:i?.weights,bias:i?.bias}},(e,t)=>this._nodePipelineSpec(e,e.id===h.spec.output,void 0,t));if(y.some(({groups:e})=>e.some(e=>e>u.maxComputeWorkgroupsPerDimension)))continue;let b=new Map(y.flatMap(({pipeline:e,alpha:t})=>t?[e,t]:[e]).map(e=>[e.key,e])),x=new Map(await Promise.all([...b.values()].map(async({key:e,code:t})=>[e,await this._pipelineAsync(e,t)])));if(!o()||this._disposed)return;let S={plan:p,width:t,height:n,jobs:y,pipelines:x},C=this._layered?.bytes??0;if(!f.length&&_+C+this._tileWorkspaceBytes(s)+c()<=469762048){let e=await this._allocateLayered(S);if(!o()||this._disposed){e?.dispose();return}if(e)return{workspace:e,bands:[S]}}f.push(S)}if(f.length>e){_=p;break}}if(f.length)return{bands:f};this._layeredMiss={width:t,height:n,band:l}}async _allocateLayered({plan:e,width:t,height:n,jobs:r,pipelines:i}){let a=this._device;a.pushErrorScope(`validation`),a.pushErrorScope(`out-of-memory`);let o,s,c;try{o=this._resources.track(`gpu-buffer`,a.createBuffer({label:`oidn/rows/output`,size:e.outputBytes,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC})),s=new It(a,this._resources,e,t,n,o,r,i)}catch(e){c=e}let[l,u]=await Promise.all([a.popErrorScope(),a.popErrorScope()]);if(s&&!l&&!u)return s;if(s?s.dispose():this._releaseBuffer(o),!l&&(c||u))throw c??u}async activateLayered(e,t,n){let r=e.workspace;try{if(await this._asyncDevice.queue.onSubmittedWorkDone(),!t()||this._disposed)return;if(this._destroyLayered(),this._retainTileShapes([]),n(),!r){for(let n of e.bands)if(r=await this._allocateLayered(n),r||!t()||this._disposed)break}return!t()||this._disposed?void 0:(this._layered=r,r=void 0,this._layered)}finally{r?.dispose()}}retireLayered(){if(this._layered)return this._asyncDevice.queue.onSubmittedWorkDone().then(()=>this._destroyLayered())}_destroyLayered(){this._layered?.dispose(),this._layered=void 0}dispose(){this._destroyLayered(),super.dispose()}prepareLargerTileShapes(e,t){if(!(this._retiredExecutions.size===0&&this._executionCache.size===e.length&&e.every(({width:e,height:t})=>this._executionCache.has(`${e}x${t}`))))return this._allocateTileShapes(e,t)}async _allocateTileShapes(e,t){let n=this._device;if(await n.queue.onSubmittedWorkDone(),!t())return!1;this._retainTileShapes(e);try{n.pushErrorScope(`validation`),n.pushErrorScope(`out-of-memory`);let t;try{this.prewarm(e)}catch(e){t=e}let[r,i]=await Promise.all([n.popErrorScope(),n.popErrorScope()]);if(r)return this._retainTileShapes([]),!1;if(t||i)throw t??i;return!0}catch(e){throw this._retainTileShapes([]),e}}_retainTileShapes(e){let t=new Set(e.map(({width:e,height:t})=>`${e}x${t}`));for(let[e,n]of this._executionCache)t.has(e)||(this._executionCache.delete(e),this._destroyExecution(n))}async prepare(){if(this._disposed)throw Error(`Native OIDN executor is disposed`);let e=nt(this._model,this.subgroupMatrix?{fuseConvPool:!1}:this._convPoolOptions()),t=this._model.inputChannels/3,n=e.nodes.map(t=>this._nodePipelineSpec(t,t.id===e.spec.output)),r=[{key:`pack/${this.precision}/${t}`,code:zn(this.precision,t)},...n];await Promise.all(r.map(({key:e,code:t})=>this._pipelineAsync(e,t)));let i=this.subgroupMatrix?nt(this._model,this._convPoolOptions()):e,a=i===e?n:i.nodes.map(e=>this._nodePipelineSpec(e,e.id===i.spec.output));this._tileKernels=new Map(i.nodes.map(({id:e},t)=>{let{kernel:n,quad:r}=a[t];return[e,{kernel:n??`direct`,quad:r??!1}]}))}_readProfile(e,t,n,r){this._lastExecutionProfile=(async()=>{try{await n.mapAsync(Lt.READ);let e=new Uint32Array(n.getMappedRange()),t=t=>e[t*2+1]*4294967296+e[t*2],i=r.map((e,n)=>({id:e,durationMs:(t(n*2+1)-t(n*2))/1e6}));return{totalMs:i.reduce((e,t)=>e+t.durationMs,0),layers:i}}finally{n.mapState===`mapped`&&n.unmap(),this._releaseQuerySet(e),this._releaseBuffer(t),this._releaseBuffer(n),this._profileOperations--}})()}async executeCPU(e,t,n,r){let i=this._cpuRun,a,o=new Promise(e=>{a=e});this._cpuRun=o;try{if(i&&await i,r&&!r.isActive())throw new DOMException(`The CPU run was cancelled`,`AbortError`);let a=(r?.scoped??(e=>e()))(()=>this._submitCPU(e,t,n));return await this._readCPU(a,t*n)}finally{this._cpuRun===o&&(this._cpuRun=void 0),a()}}_submitCPU(e,t,n){let r=t*n*this._model.inputChannels;if(e.length!==r)throw Error(`Native OIDN CPU input has ${e.length} values, expected ${r}`);let i=this._execution(t,n),a=this._model.inputChannels/3,o=t*n;i.cpuInputBuffers||(i.cpuInputBuffers=Array.from({length:a},(e,r)=>{let a=this._device.createBuffer({label:`oidn/cpu-input/${t}x${n}/${r}`,size:o*16,usage:M.STORAGE|M.COPY_DST});return this._resources.track(`gpu-buffer`,a),i.ownedBuffers.push(a),a}),i.cpuReadbackBuffer=this._device.createBuffer({label:`oidn/cpu-readback/${t}x${n}`,size:o*16,usage:M.COPY_DST|M.MAP_READ}),this._resources.track(`gpu-buffer`,i.cpuReadbackBuffer),i.ownedBuffers.push(i.cpuReadbackBuffer));for(let t=0;t<a;t++){let n=new Float32Array(o*4);for(let r=0;r<o;r++){let i=r*this._model.inputChannels+t*3,a=r*4;n[a]=e[i],n[a+1]=e[i+1],n[a+2]=e[i+2]}this._device.queue.writeBuffer(i.cpuInputBuffers[t],0,new Uint8Array(n.buffer,n.byteOffset,n.byteLength))}let s=super.execute(i.cpuInputBuffers,t,n),c=this._device.createCommandEncoder({label:`oidn/cpu-readback/${t}x${n}`});return c.copyBufferToBuffer(s,0,i.cpuReadbackBuffer,0,o*16),this._device.queue.submit([c.finish()]),i.cpuReadbackBuffer}async _readCPU(e,t){await e.mapAsync(Lt.READ);let n=new Float32Array(e.getMappedRange()),r=new Float32Array(t*3);for(let e=0;e<t;e++)r[e*3]=n[e*4],r[e*3+1]=n[e*4+1],r[e*3+2]=n[e*4+2];return e.unmap(),r}},nr=`This is not an object`,rr=`This is not a Float16Array object`,ir=`This constructor is not a subclass of Float16Array`,ar=`The constructor property value is not an object`,or=`Species constructor didn't return TypedArray object`,sr=`Derived constructor created TypedArray object which was too small length`,cr=`Attempting to access detached ArrayBuffer`,lr=`Cannot convert undefined or null to object`,ur=`Cannot mix BigInt and other types, use explicit conversions`,dr=`@@iterator property is not callable`,fr=`Reduce of empty array with no initial value`,pr=`The comparison function must be either a function or undefined`,mr=`Offset is out of bounds`;function z(e){return(t,...n)=>B(e,t,n)}function hr(e,t){return z(yr(e,t).get)}var{apply:B,construct:gr,defineProperty:_r,get:vr,getOwnPropertyDescriptor:yr,getPrototypeOf:br,has:xr,ownKeys:Sr,set:Cr,setPrototypeOf:wr}=Reflect,Tr=Proxy,{EPSILON:Er,MAX_SAFE_INTEGER:Dr,isFinite:Or,isNaN:kr}=Number,{iterator:V,species:Ar,toStringTag:jr,for:Mr}=Symbol,Nr=Object,{create:Pr,defineProperty:Fr,freeze:Ir,is:Lr}=Nr,Rr=Nr.prototype,zr=Rr.__lookupGetter__?z(Rr.__lookupGetter__):(e,t)=>{if(e==null)throw q(lr);let n=Nr(e);do{let e=yr(n,t);if(e!==void 0)return H(e,`get`)?e.get:void 0}while((n=br(n))!==null)},H=Nr.hasOwn||z(Rr.hasOwnProperty),Br=Array,Vr=Br.isArray,Hr=Br.prototype,Ur=z(Hr.join),Wr=z(Hr.push),Gr=z(Hr.toLocaleString),Kr=Hr[V],qr=z(Kr),{abs:Jr,trunc:Yr}=Math,Xr=ArrayBuffer,Zr=Xr.isView,Qr=Xr.prototype,$r=z(Qr.slice),ei=hr(Qr,`byteLength`),ti=typeof SharedArrayBuffer<`u`?SharedArrayBuffer:null,ni=ti&&hr(ti.prototype,`byteLength`),ri=br(Uint8Array),ii=ri.from,U=ri.prototype,ai=U[V],oi=z(U.keys),si=z(U.values),ci=z(U.entries),li=z(U.set),ui=z(U.reverse),di=z(U.fill),fi=z(U.copyWithin),pi=z(U.sort),mi=z(U.slice),hi=z(U.subarray),W=hr(U,`buffer`),gi=hr(U,`byteOffset`),G=hr(U,`length`),_i=hr(U,jr),vi=Uint8Array,K=Uint16Array,yi=(...e)=>B(ii,K,e),bi=Uint32Array,xi=Float32Array,Si=br([][V]()),Ci=z(Si.next),wi=z((function*(){})().next),Ti=br(Si),Ei=DataView.prototype;Ei.getUint16,Ei.setUint16;var q=TypeError,Di=RangeError,Oi=WeakSet,ki=Oi.prototype,Ai=z(ki.add),ji=z(ki.has),Mi=WeakMap,Ni=Mi.prototype,Pi=z(Ni.get),Fi=z(Ni.has),Ii=z(Ni.set),Li=new Mi,Ri=Pr(null,{next:{value:function(){return Ci(Pi(Li,this))}},[V]:{value:function(){return this}}});function zi(e){if(e[V]===Kr&&Si.next===Ci)return e;let t=Pr(Ri);return Ii(Li,t,qr(e)),t}var Bi=new Mi,Vi=Pr(Ti,{next:{value:function(){return wi(Pi(Bi,this))},writable:!0,configurable:!0}});for(let e of Sr(Si))e!==`next`&&Fr(Vi,e,yr(Si,e));function Hi(e){let t=Pr(Vi);return Ii(Bi,t,e),t}function Ui(e){return typeof e==`object`&&!!e||typeof e==`function`}function Wi(e){return typeof e==`object`&&!!e}function Gi(e){return _i(e)!==void 0}function Ki(e){let t=_i(e);return t===`BigInt64Array`||t===`BigUint64Array`}function qi(e){try{return!Vr(e)&&(ei(e),!0)}catch{return!1}}function Ji(e){if(ti===null)return!1;try{return ni(e),!0}catch{return!1}}function Yi(e){return qi(e)||Ji(e)}function Xi(e){return Vr(e)?e[V]===Kr&&Si.next===Ci:!1}function Zi(e){return Gi(e)?e[V]===ai&&Si.next===Ci:!1}function Qi(e){if(typeof e!=`string`)return!1;let t=+e;return e!==t+``||!Or(t)?!1:t===Yr(t)}var $i=Mr(`__Float16Array__`);function ea(e){if(!Wi(e))return!1;let t=br(e);if(!Wi(t))return!1;let n=t.constructor;if(n===void 0)return!1;if(!Ui(n))throw q(ar);return xr(n,$i)}var ta=1/Er;function na(e){return e+ta-ta}var ra=6103515625e-14,ia=65504,aa=.0009765625,oa=aa*ra,sa=aa*ta;function ca(e){let t=+e;if(!Or(t)||t===0)return t;let n=t>0?1:-1,r=Jr(t);if(r<ra)return n*na(r/oa)*oa;let i=(1+sa)*r,a=i-(i-r);return a>ia||kr(a)?n*(1/0):n*a}var la=new Xr(4),ua=new xi(la),da=new bi(la),J=new K(512),Y=new vi(512);for(let e=0;e<256;++e){let t=e-127;t<-24?(J[e]=0,J[e|256]=32768,Y[e]=24,Y[e|256]=24):t<-14?(J[e]=1024>>-t-14,J[e|256]=1024>>-t-14|32768,Y[e]=-t-1,Y[e|256]=-t-1):t<=15?(J[e]=t+15<<10,J[e|256]=t+15<<10|32768,Y[e]=13,Y[e|256]=13):t<128?(J[e]=31744,J[e|256]=64512,Y[e]=24,Y[e|256]=24):(J[e]=31744,J[e|256]=64512,Y[e]=13,Y[e|256]=13)}function X(e){ua[0]=ca(e);let t=da[0],n=t>>23&511;return J[n]+((t&8388607)>>Y[n])}var fa=new bi(2048);for(let e=1;e<1024;++e){let t=e<<13,n=0;for(;!(t&8388608);)t<<=1,n-=8388608;t&=-8388609,n+=947912704,fa[e]=t|n}for(let e=1024;e<2048;++e)fa[e]=939524096+(e-1024<<13);var pa=new bi(64);for(let e=1;e<31;++e)pa[e]=e<<23;pa[31]=1199570944,pa[32]=2147483648;for(let e=33;e<63;++e)pa[e]=2147483648+(e-32<<23);pa[63]=3347054592;var ma=new K(64);for(let e=1;e<64;++e)e!==32&&(ma[e]=1024);function Z(e){let t=e>>10;return da[0]=fa[ma[t]+(e&1023)]+pa[t],ua[0]}function ha(e){let t=+e;return kr(t)||t===0?0:Yr(t)}function ga(e){let t=ha(e);return t<0?0:t<Dr?t:Dr}function _a(e,t){if(!Ui(e))throw q(nr);let n=e.constructor;if(n===void 0)return t;if(!Ui(n))throw q(ar);return n[Ar]??t}function va(e){if(Ji(e))return!1;try{return $r(e,0,0),!1}catch{}return!0}function ya(e,t){let n=kr(e),r=kr(t);if(n&&r)return 0;if(n)return 1;if(r||e<t)return-1;if(e>t)return 1;if(e===0&&t===0){let n=Lr(e,0),r=Lr(t,0);if(!n&&r)return-1;if(n&&!r)return 1}return 0}var ba=2,xa=new Mi;function Sa(e){return Fi(xa,e)||!Zr(e)&&ea(e)}function Q(e){if(!Sa(e))throw q(rr)}function Ca(e,t){let n=Sa(e),r=Gi(e);if(!n&&!r)throw q(or);if(typeof t==`number`){let r;if(r=G(n?$(e):e),r<t)throw q(sr)}if(Ki(e))throw q(ur)}function $(e){let t=Pi(xa,e);if(t!==void 0){if(va(W(t)))throw q(cr);return t}let n=e.buffer;if(va(n))throw q(cr);return Pi(xa,gr(Da,[n,e.byteOffset,e.length],e.constructor))}function wa(e){let t=G(e),n=[];for(let r=0;r<t;++r)n[r]=Z(e[r]);return n}var Ta=new Oi;for(let e of Sr(U)){if(e===jr)continue;let t=yr(U,e);H(t,`get`)&&typeof t.get==`function`&&Ai(Ta,t.get)}var Ea=Ir({get(e,t,n){return Qi(t)&&H(e,t)?Z(vr(e,t)):ji(Ta,zr(e,t))?vr(e,t):vr(e,t,n)},set(e,t,n,r){return Qi(t)&&H(e,t)?Cr(e,t,X(n)):Cr(e,t,n,r)},getOwnPropertyDescriptor(e,t){if(Qi(t)&&H(e,t)){let n=yr(e,t);return n.value=Z(n.value),n}return yr(e,t)},defineProperty(e,t,n){return Qi(t)&&H(e,t)&&H(n,`value`)&&(n.value=X(n.value)),_r(e,t,n)}}),Da=class e{constructor(e,t,n){let r;if(Sa(e))r=gr(K,[$(e)],new.target);else if(Ui(e)&&!Yi(e)){let t,n;if(Gi(e)){if(t=e,n=G(e),va(W(e)))throw q(cr);if(Ki(e))throw q(ur);r=gr(K,[new Xr(n*ba)],new.target)}else{let i=e[V];if(i!=null&&typeof i!=`function`)throw q(dr);i==null?(t=e,n=ga(t.length)):Xi(e)?(t=e,n=e.length):(t=[...e],n=t.length),r=gr(K,[n],new.target)}for(let e=0;e<n;++e)r[e]=X(t[e])}else r=gr(K,arguments,new.target);let i=new Tr(r,Ea);return Ii(xa,i,r),i}static from(t,...n){let r=this;if(!xr(r,$i))throw q(ir);if(r===e){if(Sa(t)&&n.length===0){let n=$(t),r=new K(W(n),gi(n),G(n));return new e(W(mi(r)))}if(n.length===0)return new e(W(yi(t,X)));let r=n[0],i=n[1];return new e(W(yi(t,function(e,...t){return X(B(r,this,[e,...zi(t)]))},i)))}let i,a,o=t[V];if(o!=null&&typeof o!=`function`)throw q(dr);if(o!=null)Xi(t)?(i=t,a=t.length):Zi(t)?(i=t,a=G(t)):(i=[...t],a=i.length);else{if(t==null)throw q(lr);i=Nr(t),a=ga(i.length)}let s=new r(a);if(n.length===0)for(let e=0;e<a;++e)s[e]=i[e];else{let e=n[0],t=n[1];for(let n=0;n<a;++n)s[n]=B(e,t,[i[n],n])}return s}static of(...t){let n=this;if(!xr(n,$i))throw q(ir);let r=t.length;if(n===e){let n=new e(r),i=$(n);for(let e=0;e<r;++e)i[e]=X(t[e]);return n}let i=new n(r);for(let e=0;e<r;++e)i[e]=t[e];return i}keys(){return Q(this),oi($(this))}values(){Q(this);let e=$(this);return Hi((function*(){for(let t of si(e))yield Z(t)})())}entries(){Q(this);let e=$(this);return Hi((function*(){for(let[t,n]of ci(e))yield[t,Z(n)]})())}at(e){Q(this);let t=$(this),n=G(t),r=ha(e),i=r>=0?r:n+r;if(!(i<0||i>=n))return Z(t[i])}with(t,n){Q(this);let r=$(this),i=G(r),a=ha(t),o=a>=0?a:i+a,s=+n;if(o<0||o>=i)throw Di(mr);let c=new K(W(r),gi(r),G(r)),l=new e(W(mi(c))),u=$(l);return u[o]=X(s),l}map(t,...n){Q(this);let r=$(this),i=G(r),a=n[0],o=_a(r,e);if(o===e){let n=new e(i),o=$(n);for(let e=0;e<i;++e){let n=Z(r[e]);o[e]=X(B(t,a,[n,e,this]))}return n}let s=new o(i);Ca(s,i);for(let e=0;e<i;++e){let n=Z(r[e]);s[e]=B(t,a,[n,e,this])}return s}filter(t,...n){Q(this);let r=$(this),i=G(r),a=n[0],o=[];for(let e=0;e<i;++e){let n=Z(r[e]);B(t,a,[n,e,this])&&Wr(o,n)}let s=new(_a(r,e))(o);return Ca(s),s}reduce(e,...t){Q(this);let n=$(this),r=G(n);if(r===0&&t.length===0)throw q(fr);let i,a;t.length===0?(i=Z(n[0]),a=1):(i=t[0],a=0);for(let t=a;t<r;++t)i=e(i,Z(n[t]),t,this);return i}reduceRight(e,...t){Q(this);let n=$(this),r=G(n);if(r===0&&t.length===0)throw q(fr);let i,a;t.length===0?(i=Z(n[r-1]),a=r-2):(i=t[0],a=r-1);for(let t=a;t>=0;--t)i=e(i,Z(n[t]),t,this);return i}forEach(e,...t){Q(this);let n=$(this),r=G(n),i=t[0];for(let t=0;t<r;++t)B(e,i,[Z(n[t]),t,this])}find(e,...t){Q(this);let n=$(this),r=G(n),i=t[0];for(let t=0;t<r;++t){let r=Z(n[t]);if(B(e,i,[r,t,this]))return r}}findIndex(e,...t){Q(this);let n=$(this),r=G(n),i=t[0];for(let t=0;t<r;++t)if(B(e,i,[Z(n[t]),t,this]))return t;return-1}findLast(e,...t){Q(this);let n=$(this),r=G(n),i=t[0];for(let t=r-1;t>=0;--t){let r=Z(n[t]);if(B(e,i,[r,t,this]))return r}}findLastIndex(e,...t){Q(this);let n=$(this),r=G(n),i=t[0];for(let t=r-1;t>=0;--t)if(B(e,i,[Z(n[t]),t,this]))return t;return-1}every(e,...t){Q(this);let n=$(this),r=G(n),i=t[0];for(let t=0;t<r;++t)if(!B(e,i,[Z(n[t]),t,this]))return!1;return!0}some(e,...t){Q(this);let n=$(this),r=G(n),i=t[0];for(let t=0;t<r;++t)if(B(e,i,[Z(n[t]),t,this]))return!0;return!1}set(e,...t){Q(this);let n=$(this),r=ha(t[0]);if(r<0)throw Di(mr);if(e==null)throw q(lr);if(Ki(e))throw q(ur);if(Sa(e))return li($(this),$(e),r);if(Gi(e)&&va(W(e)))throw q(cr);let i=G(n),a=Nr(e),o=ga(a.length);if(r===1/0||o+r>i)throw Di(mr);for(let e=0;e<o;++e)n[e+r]=X(a[e])}reverse(){return Q(this),ui($(this)),this}toReversed(){Q(this);let t=$(this),n=new K(W(t),gi(t),G(t)),r=new e(W(mi(n)));return ui($(r)),r}fill(e,...t){return Q(this),di($(this),X(e),...zi(t)),this}copyWithin(e,t,...n){return Q(this),fi($(this),e,t,...zi(n)),this}sort(e){Q(this);let t=$(this),n=e===void 0?ya:e;return pi(t,(e,t)=>n(Z(e),Z(t))),this}toSorted(t){Q(this);let n=$(this);if(t!==void 0&&typeof t!=`function`)throw new q(pr);let r=t===void 0?ya:t,i=new K(W(n),gi(n),G(n)),a=new e(W(mi(i)));return pi($(a),(e,t)=>r(Z(e),Z(t))),a}slice(t,n){Q(this);let r=$(this),i=_a(r,e);if(i===e){let i=new K(W(r),gi(r),G(r));return new e(W(mi(i,t,n)))}let a=G(r),o=ha(t),s=n===void 0?a:ha(n),c;c=o===-1/0?0:o<0?a+o>0?a+o:0:a<o?a:o;let l;l=s===-1/0?0:s<0?a+s>0?a+s:0:a<s?a:s;let u=l-c>0?l-c:0,d=new i(u);if(Ca(d,u),u===0)return d;if(va(W(r)))throw q(cr);let f=0;for(;c<l;)d[f]=Z(r[c]),++c,++f;return d}subarray(t,n){Q(this);let r=$(this),i=_a(r,e),a=hi(new K(W(r),gi(r),G(r)),t,n),o=new i(W(a),gi(a),G(a));return Ca(o),o}indexOf(e,...t){Q(this);let n=$(this),r=G(n),i=ha(t[0]);if(i===1/0)return-1;i<0&&(i+=r,i<0&&(i=0));for(let t=i;t<r;++t)if(H(n,t)&&Z(n[t])===e)return t;return-1}lastIndexOf(e,...t){Q(this);let n=$(this),r=G(n),i=t.length>=1?ha(t[0]):r-1;if(i===-1/0)return-1;i>=0?i=i<r-1?i:r-1:i+=r;for(let t=i;t>=0;--t)if(H(n,t)&&Z(n[t])===e)return t;return-1}includes(e,...t){Q(this);let n=$(this),r=G(n),i=ha(t[0]);if(i===1/0)return!1;i<0&&(i+=r,i<0&&(i=0));let a=kr(e);for(let t=i;t<r;++t){let r=Z(n[t]);if(a&&kr(r)||r===e)return!0}return!1}join(e){return Q(this),Ur(wa($(this)),e)}toLocaleString(...e){return Q(this),Gr(wa($(this)),...zi(e))}get[jr](){if(Sa(this))return`Float16Array`}};Fr(Da,`BYTES_PER_ELEMENT`,{value:ba}),Fr(Da,$i,{}),wr(Da,ri);var Oa=Da.prototype;Fr(Oa,`BYTES_PER_ELEMENT`,{value:ba}),Fr(Oa,V,{value:Oa.values,writable:!0,configurable:!0}),wr(Oa,U);var ka=new WeakMap;function Aa(e,t){let n=ka.get(e);n||(n=new Map,ka.set(e,n));let r=n.get(t);if(!r){let i=e.createShaderModule({label:`oidn/webnn/input-pack/${t}`,code:La(t)}),a=e.createShaderModule({label:`oidn/webnn/output-unpack`,code:Ra()});r={input:e.createComputePipeline({label:`oidn/webnn/input-pack/${t}`,layout:`auto`,compute:{module:i,entryPoint:`main`}}),output:e.createComputePipeline({label:`oidn/webnn/output-unpack`,layout:`auto`,compute:{module:a,entryPoint:`main`}})},n.set(t,r)}return r}var ja=8;function Ma(e,t){return Math.ceil(e/t)*t}function Na(e,t,n,r){let i=e.createBuffer({label:t,size:Ma(n.byteLength,4),usage:r,mappedAtCreation:!0});return new Uint8Array(i.getMappedRange()).set(new Uint8Array(n.buffer,n.byteOffset,n.byteLength)),i.unmap(),i}function Pa(e,t,n){let r=new Uint32Array(Ma(n.length,4));return r.set(n),Na(e,t,r,GPUBufferUsage.UNIFORM)}function Fa(e,t,n,r){return!!e?.[t]?.[n]?.dataTypes?.includes?.(r)}function Ia(e,t){if(t===`fp16`&&e.desc.dataType===`Float16`||t===`fp32`&&e.desc.dataType===`Float32`)return new Uint8Array(e.data.buffer,e.data.byteOffset,e.data.byteLength);let n=e.desc.dataType===`Float32`?new Float32Array(e.data.buffer,e.data.byteOffset,e.data.byteLength/4):new Da(e.data.buffer,e.data.byteOffset,e.data.byteLength/2),r=t===`fp16`?new Da(n):new Float32Array(n);return new Uint8Array(r.buffer,r.byteOffset,r.byteLength)}function La(e){let t=Array.from({length:e},(e,t)=>`@group(0) @binding(${t}) var<storage, read> input${t}: array<vec4<f32>>;`).join(`
`),n=Array.from({length:e},(e,t)=>{let n=t*3;return`if (channel < ${n+3}u) {
      return input${t}[pixel][channel - ${n}u];
    }`}).join(`
  `);return`enable f16;
struct Params { width: u32, height: u32, channels: u32, padding: u32 }
${t}
@group(0) @binding(${e}) var<storage, read_write> outputData: array<f16>;
@group(0) @binding(${e+1}) var<uniform> params: Params;

fn readChannel(pixel: u32, channel: u32) -> f32 {
  ${n}
  return 0.0;
}

@compute @workgroup_size(${ja}, ${ja}, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height || gid.z >= params.channels) {
    return;
  }
  let pixel = gid.y * params.width + gid.x;
  let outputIndex = (gid.z * params.height + gid.y) * params.width + gid.x;
  outputData[outputIndex] = f16(readChannel(pixel, gid.z));
}
`}function Ra(){return`enable f16;
struct Params { width: u32, height: u32, padding0: u32, padding1: u32 }
@group(0) @binding(0) var<storage, read> inputData: array<f16>;
@group(0) @binding(1) var<storage, read_write> outputData: array<vec4<f32>>;
@group(0) @binding(2) var<uniform> params: Params;

@compute @workgroup_size(${ja}, ${ja}, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height) { return; }
  let pixel = gid.y * params.width + gid.x;
  let plane = params.width * params.height;
  outputData[pixel] = vec4<f32>(
    f32(inputData[pixel]),
    f32(inputData[plane + pixel]),
    f32(inputData[plane * 2u + pixel]),
    0.0
  );
}
`}function za(e,t){if(t===`fp32`)throw Error(`OIDN WebNN GPU interop currently requires FP16 exportable tensors`);if(!e.features.has(`shader-f16`))throw Error(`OIDN WebNN requires shader-f16 on the shared GPUDevice`);return`fp16`}function Ba(e,t,n){return n===`relu`?e.relu(t):t}var Va=class{_device;_model;precision;support;_context;_builderConstructor;_shapeCache=new Map;_shapePromises=new Map;_retiredExecutions=new Set;_pendingCreationCount=0;_shapeCacheSize;_clock=0;_inputPipeline;_outputPipeline;_resources=new Rt;_disposed=!1;constructor(e,t,n={}){this._device=e,this._model=t,this.precision=za(e,n.precision??`auto`),this._shapeCacheSize=Math.max(1,n.shapeCacheSize??2),this.support={available:!1,fp16Conv:!1,gpuInterop:!1};let r=Aa(e,t.inputChannels/3);this._inputPipeline=r.input,this._outputPipeline=r.output}async prepare(){if(this._disposed)throw Error(`OIDN WebNN executor is disposed`);let e=globalThis.navigator?.ml,t=globalThis.MLGraphBuilder;if(!e?.createContext||typeof t!=`function`)throw this.support.reason=`WebNN is not exposed by this browser`,Error(this.support.reason);this._builderConstructor=t;try{try{this._context=await e.createContext({deviceType:`gpu`,powerPreference:`high-performance`})}catch{this._context=await e.createContext({deviceType:`gpu`})}if(this._resources.track(`ml-context`,this._context),this._disposed)throw Error(`OIDN WebNN executor is disposed`);if(typeof this._context.createExportableTensor!=`function`||typeof this._context.exportToGPU!=`function`)throw this.support.reason=`WebNN WebGPU tensor interop is unavailable`,Error(this.support.reason);let t=this._context.opSupportLimits?.()??{};if(this.support.fp16Conv=Fa(t,`conv2d`,`input`,`float16`)&&Fa(t,`conv2d`,`filter`,`float16`)&&Fa(t,`conv2d`,`output`,`float16`),!this.support.fp16Conv)throw this.support.reason=`WebNN does not support FP16 conv2d`,Error(this.support.reason);let n,r;try{n=this._resources.track(`ml-tensor`,await this._context.createExportableTensor({dataType:`float16`,shape:[4]},this._device)),r=this._resources.track(`gpu-buffer`,await this._context.exportToGPU(n)),this.support.gpuInterop=!0}catch(e){throw this.support.reason=`WebNN FP16 WebGPU interop failed: ${String(e)}`,Error(this.support.reason)}finally{this._releaseBuffer(r),this._releaseTensor(n)}this.support.available=!0}catch(e){throw this._releaseContext(),e}}_constant(e,t){return e.constant({dataType:`float16`,shape:[...t.desc.dims]},Ia(t,this.precision))}async _createExecution(e,t){if(this._disposed)throw Error(`OIDN WebNN executor is disposed`);let n=new this._builderConstructor(this._context),r=new Map,i=new Map;r.set(this._model.spec.input,n.input(`input`,{dataType:`float16`,shape:[1,this._model.inputChannels,t,e]})),i.set(this._model.spec.input,[this._model.inputChannels,t,e]);for(let e of this._model.spec.nodes){let t,a;if(e.op===`conv2d`){let o=i.get(e.input),s=this._model.convTensors.get(e.id);t=Ba(n,n.conv2d(r.get(e.input),this._constant(n,s.weight),{bias:this._constant(n,s.bias),padding:[1,1,1,1],inputLayout:`nchw`,filterLayout:`oihw`}),e.activation),a=[s.outputChannels,o[1],o[2]]}else if(e.op===`maxPool2d`){let o=i.get(e.input);t=n.maxPool2d(r.get(e.input),{windowDimensions:[2,2],strides:[2,2],padding:[0,o[1]%2,0,o[2]%2],layout:`nchw`}),a=[o[0],Math.ceil(o[1]/2),Math.ceil(o[2]/2)]}else if(e.op===`upsample2d`){let o=i.get(e.input);t=n.resample2d(r.get(e.input),{mode:`nearest-neighbor`,axes:[2,3],scales:[2,2]}),a=[o[0],o[1]*2,o[2]*2]}else{let o=e.inputs.map(e=>i.get(e));if(o.some(e=>e[1]!==o[0][1]||e[2]!==o[0][2]))throw Error(`WebNN concat ${e.id} has mismatched spatial shapes`);t=n.concat(e.inputs.map(e=>r.get(e)),1),a=[o.reduce((e,t)=>e+t[0],0),o[0][1],o[0][2]]}r.set(e.id,t),i.set(e.id,a)}let a,o,s,c,l,u;try{return a=this._resources.track(`ml-graph`,await n.build({output:r.get(this._model.spec.output)})),o=this._resources.track(`ml-tensor`,await this._context.createExportableTensor({dataType:`float16`,shape:[1,this._model.inputChannels,t,e],writable:!0},this._device)),s=this._resources.track(`ml-tensor`,await this._context.createExportableTensor({dataType:`float16`,shape:[1,this._model.outputChannels,t,e],readable:!0},this._device)),c=this._resources.track(`gpu-buffer`,this._device.createBuffer({label:`oidn/webnn/output/${e}x${t}`,size:e*t*4*4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST})),l=this._resources.track(`gpu-buffer`,Pa(this._device,`oidn/webnn/input/${e}x${t}`,[e,t,this._model.inputChannels])),u=this._resources.track(`gpu-buffer`,Pa(this._device,`oidn/webnn/output/${e}x${t}`,[e,t])),{graph:a,inputTensor:o,outputTensor:s,outputBuffer:c,inputUniform:l,outputUniform:u,width:e,height:t,lastUsed:++this._clock}}catch(e){throw this._releaseBuffer(u),this._releaseBuffer(l),this._releaseBuffer(c),this._releaseTensor(s),this._releaseTensor(o),this._releaseGraph(a),e}}async _execution(e,t){let n=`${e}x${t}`,r=this._shapeCache.get(n);if(!r){let i=this._shapePromises.get(n);i||(i=(async()=>{this._pendingCreationCount++;try{return await this._createExecution(e,t)}finally{this._pendingCreationCount--}})(),this._shapePromises.set(n,i));try{if(r=await i,this._disposed)throw this._destroyExecution(r),Error(`OIDN WebNN executor is disposed`);this._shapeCache.set(n,r)}finally{this._shapePromises.get(n)===i&&this._shapePromises.delete(n)}if(this._shapeCache.size>this._shapeCacheSize){let e=[...this._shapeCache.entries()].filter(([e])=>e!==n).sort((e,t)=>e[1].lastUsed-t[1].lastUsed)[0];e&&(this._shapeCache.delete(e[0]),this._retireExecution(e[1]))}}return r.lastUsed=++this._clock,r}async prewarm(e){for(let t of e)await this._execution(t.width,t.height)}async execute(e,t,n){let r=this._model.inputChannels/3;if(e.length!==r)throw Error(`OIDN WebNN expected ${r} input buffers, got ${e.length}`);let i=await this._execution(t,n),a=this._resources.track(`gpu-buffer`,await this._context.exportToGPU(i.inputTensor));try{let o=e.map((e,t)=>({binding:t,resource:{buffer:e}}));o.push({binding:r,resource:{buffer:a}}),o.push({binding:r+1,resource:{buffer:i.inputUniform}});let s=this._device.createBindGroup({label:`oidn/webnn/input-bindings`,layout:this._inputPipeline.getBindGroupLayout(0),entries:o}),c=this._device.createCommandEncoder({label:`oidn/webnn/input-pack`}),l=c.beginComputePass();l.setPipeline(this._inputPipeline),l.setBindGroup(0,s),l.dispatchWorkgroups(Math.ceil(t/ja),Math.ceil(n/ja),this._model.inputChannels),l.end(),this._device.queue.submit([c.finish()])}finally{this._releaseBuffer(a)}this._context.dispatch(i.graph,{input:i.inputTensor},{output:i.outputTensor});let o=this._resources.track(`gpu-buffer`,await this._context.exportToGPU(i.outputTensor));try{let e=this._device.createBindGroup({label:`oidn/webnn/output-bindings`,layout:this._outputPipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:o}},{binding:1,resource:{buffer:i.outputBuffer}},{binding:2,resource:{buffer:i.outputUniform}}]}),r=this._device.createCommandEncoder({label:`oidn/webnn/output-unpack`}),a=r.beginComputePass();a.setPipeline(this._outputPipeline),a.setBindGroup(0,e),a.dispatchWorkgroups(Math.ceil(t/ja),Math.ceil(n/ja)),a.end(),this._device.queue.submit([r.finish()])}finally{this._releaseBuffer(o)}return i.outputBuffer}async executeCPU(e,t,n){let r=await this._execution(t,n),i=t*n,a=new Da(i*this._model.inputChannels);for(let t=0;t<i;t++)for(let n=0;n<this._model.inputChannels;n++)a[n*i+t]=e[t*this._model.inputChannels+n];this._context.writeTensor(r.inputTensor,a),this._context.dispatch(r.graph,{input:r.inputTensor},{output:r.outputTensor});let o=new Da(await this._context.readTensor(r.outputTensor)),s=new Float32Array(i*this._model.outputChannels);for(let e=0;e<i;e++)for(let t=0;t<this._model.outputChannels;t++)s[e*this._model.outputChannels+t]=o[t*i+e];return s}_destroyExecution(e){this._releaseGraph(e.graph),this._releaseTensor(e.inputTensor),this._releaseTensor(e.outputTensor),this._releaseBuffer(e.outputBuffer),this._releaseBuffer(e.inputUniform),this._releaseBuffer(e.outputUniform)}_retireExecution(e){this._retiredExecutions.add(e),this._device.queue.onSubmittedWorkDone().catch(()=>void 0).then(()=>{this._retiredExecutions.delete(e),this._destroyExecution(e)})}_releaseBuffer(e){this._resources.release(`gpu-buffer`,e,()=>e.destroy())}_releaseTensor(e){this._resources.release(`ml-tensor`,e,()=>e.destroy())}_releaseGraph(e){this._resources.release(`ml-graph`,e,()=>e.destroy?.())}_releaseContext(){this._resources.release(`ml-context`,this._context,()=>this._context.destroy?.())}getResourceInfo(){return this._resources.snapshot(this._pendingCreationCount+this._retiredExecutions.size)}dispose(){if(!this._disposed){this._disposed=!0;for(let e of this._shapeCache.values())this._destroyExecution(e);this._shapeCache.clear();for(let e of this._retiredExecutions)this._destroyExecution(e);this._retiredExecutions.clear(),this._shapePromises.clear(),this._releaseContext()}}},Ha=`https://github.com/pissang/oidn-webgpu/blob/main/docs/migration-0.7.md`,Ua={maxTileSize:"`maxTileSize` is deprecated and has no effect. Remove it.",dynamicTile:"`dynamicTile` is deprecated and has no effect. Remove it; `targetSubmitMs` sets the GPU time per submission.",tileOverlap:"`tileOverlap` is deprecated and has no effect; tiles always use the default overlap. Remove it.",tiling:"`tiling` was removed and has no effect, except that `'none'` still selects `priority: 'throughput'`. Pass `priority: 'throughput'` to `denoise` instead of `tiling: 'none'`, and remove other values.",quality:"`quality` was removed and has no effect. Remove it.",wholeImage:"`wholeImage` is deprecated. Pass `priority: 'throughput'` instead of `wholeImage: true`, and remove `wholeImage: false` (`priority: 'responsive'` is the default).",tileExecute:"`tileExecute` is deprecated. Use `denoise`, which returns a promise and takes an AbortSignal.",initUNetFromURL:"`initUNetFromURL` is deprecated. Use `loadDenoiser(url, { device, ...options })`.",initUNetFromBuffer:"`initUNetFromBuffer` is deprecated. Use `loadDenoiser(buffer, { device, ...options })`.",engine:"The top-level `engine` option is deprecated. Use `experimental.engine`.",kernel:"The top-level `kernel` option is deprecated. Use `experimental.kernel`.",gemm:"The top-level `gemm` option is deprecated. Use `experimental.gemm`.",subgroupMatrix:"The top-level `subgroupMatrix` option is deprecated. Use `experimental.subgroupMatrix`.",aux:"`aux` is deprecated; it is inferred from the weights. Remove it.",profileNextExecution:"`profileNextExecution` is deprecated. Pass `profile: true` to `denoise`; the profile is in its result.",getLastExecutionProfile:"`getLastExecutionProfile` is deprecated. Pass `profile: true` to `denoise`; the profile is in its result."},Wa=e=>console.warn(e),Ga=new Set;function Ka(e){return`oidn-webgpu: ${Ua[e]} See ${Ha}`}function qa(e){Ga.has(e)||(Ga.add(e),Wa(Ka(e)))}var Ja=512;function Ya(e){e.tiling!==void 0&&qa(`tiling`),e.quality!==void 0&&qa(`quality`)}function Xa(e){if(e!==void 0&&e!==`responsive`&&e!==`throughput`)throw Error(`Unsupported priority: ${JSON.stringify(e)}`)}function Za(e){let t=e.experimental??{};for(let t of[`engine`,`kernel`,`gemm`,`subgroupMatrix`,`aux`,`maxTileSize`,`dynamicTile`])e[t]!==void 0&&qa(t);return Ya(e),{aux:e.aux,hdr:e.hdr||!1,hdrTransfer:e.hdrTransfer??`pu`,precision:e.precision,modelSpec:e.modelSpec,engine:t.engine??e.engine??`auto`,kernel:t.kernel??e.kernel,gemm:t.gemm??e.gemm,subgroupMatrix:t.subgroupMatrix??e.subgroupMatrix,targetSubmitMs:e.targetSubmitMs,defaultPriority:e.tiling===`none`?`throughput`:`responsive`}}function Qa(e,t){return Xa(e.priority),Ya(e),e.wholeImage!==void 0&&qa(`wholeImage`),e.tileOverlap!==void 0&&qa(`tileOverlap`),e.priority?e.priority:e.wholeImage===void 0?e.tiling===`none`?`throughput`:t:e.wholeImage?`throughput`:`responsive`}function $a(e,t){return{priority:Qa(e,t),inputScale:no(e.inputScale)}}var eo=2**-126,to=2**126;function no(e){if(e===void 0)return;let t=Math.fround(e);if(!(t>=eo&&t<=to))throw Error(`inputScale must be between 2^-126 and 2^126, got ${e}`);return t}var ro=class{automaticKernels;fixedTileSize;controller;constructor(e,t,n){this.automaticKernels=t,this.fixedTileSize=n,this.controller=n===void 0?new Pe(Ja,e===void 0?{}:{targetTileTimeMs:e}):new Pe(n,!1)}resolve(e,t){return{whole:e===`throughput`&&t(),controller:this.controller,automatic:(this.automaticKernels??!1)&&this.fixedTileSize===void 0}}},io=100;function ao(e,t){return Math.ceil(e/t)*t}function oo(e){return e.data instanceof GPUBuffer||e.data instanceof GPUTexture}var so=()=>typeof performance>`u`?Date.now():performance.now();function co(e){let t=[...e].sort((e,t)=>e-t),n=Math.floor(t.length/2);return{min:t[0],median:t.length%2?t[n]:(t[n-1]+t[n])/2,mean:t.reduce((e,t)=>e+t,0)/t.length,max:t[t.length-1]}}var lo=class{_session;_params;_done;_state=`active`;_scheduledTimer;_scheduledAnimationFrame;_resumeLayered;_unregisterDeviceLoss=()=>!1;_gpuErrors=[];_cpuControl={isActive:()=>this._active,scoped:e=>this._scoped(e)};_width;_height;_imageSize;_route;_fallbackPlan;_plan;_defaultPlanner;_hdr;_rawData;_inputScale=1;_outputImageData;_scheduling;_executionStartTime;_tileTimesMs=[];_profileImage;_layerTimes=new Map;_imageProfile;constructor(e,t,n,r){this._session=e,this._params=t,this._done=r;let i=e,{color:a,albedo:o,normal:s}=t;if(this._scheduling=t.scheduling??`event-loop`,i.aux&&(!o||!s))throw Error(`Normal map and albedo map are both required`);if(!i.aux&&(o||s))throw Error(`Normal map and albedo map are not required`);let c=this._width=a.width,l=this._height=a.height;this._imageSize=`${c}x${l}`;let u=this._route=i.resolveRoute(c,l,t.priority),d=u.whole?ao(Math.max(c,l),16):u.controller.tileSize;this._fallbackPlan=ke(c,l,d,i.defaultTileOverlap),this._plan=this._fallbackPlan;let f;if(u.automatic&&!u.whole){let e=i.device.limits,t=Math.min(e.maxStorageBufferBindingSize,e.maxBufferSize);if([a,o,s].every(e=>e===void 0||e.data instanceof GPUBuffer&&e.data.size<=t)){let e=i.defaultGPUTilePlanner;f=e?.width===c&&e.height===l?e:i.createTilePlanner(c,l)}}this._defaultPlanner=f,i.defaultGPUTilePlanner=f;let p=this._hdr=i.hdr;if(oo(a))p&&t.inputScale!==void 0&&(this._inputScale=t.inputScale);else{let e=this._rawData=i.tiles.processImageData(a,o,s,p);if(p){let n=i.aux?9:3;this._inputScale=t.inputScale??le({data:e.subarray(0,c*l*n),channels:n})}}this._outputImageData=oo(a)?void 0:this._makeImageData(c,l),this._executionStartTime=so(),this._profileImage=i.profileNextImage===!0||n&&i.canProfile(),i.profileNextImage=!1}start(){return this._unregisterDeviceLoss=this._session.deviceLoss.register(this._settleError),this._startExecution().catch(this._settleError),this.abort}abort=()=>{this._state===`active`&&(this._state=`aborted`,this._cancelScheduledTile(),this._unregisterDeviceLoss())};get _active(){return this._state===`active`}_makeImageData(e,t){return this._hdr?{data:new Float32Array(e*t*4),width:e,height:t}:new ImageData(e,t)}_cancelScheduledTile(){this._scheduledTimer!==void 0&&(clearTimeout(this._scheduledTimer),this._scheduledTimer=void 0),this._scheduledAnimationFrame!==void 0&&typeof cancelAnimationFrame<`u`&&(cancelAnimationFrame(this._scheduledAnimationFrame),this._scheduledAnimationFrame=void 0),this._resumeLayered?.(),this._resumeLayered=void 0}_scheduleNextTile(e){if(this._scheduling===`event-loop`||typeof requestAnimationFrame>`u`)this._scheduledTimer=setTimeout(()=>{this._scheduledTimer=void 0,e()},0);else{let t=()=>{this._cancelScheduledTile(),e()};this._scheduledAnimationFrame=requestAnimationFrame(t),this._scheduledTimer=setTimeout(t,io)}}_settleError=e=>{if(this._state!==`active`)return;this._state=`settled`,this._cancelScheduledTile(),this._unregisterDeviceLoss();let{error:t}=this._params;if(t)try{Promise.resolve(t(e)).catch(uo)}catch(e){uo(e)}else console.error(`OIDN execution failed`,e)};_scoped(e){let t=this._session.device;t.pushErrorScope(`out-of-memory`),t.pushErrorScope(`validation`);try{return e()}finally{let e=t.popErrorScope(),n=t.popErrorScope();this._gpuErrors.push(e.catch(()=>null),n.catch(()=>null))}}async _submissionsSucceeded(){let e=await Promise.all(this._gpuErrors.splice(0));if(!this._active)return!1;let t=e.find(e=>e!==null);return t&&this._settleError(t),!t}async _complete(e,t){this._session.lastExecution=t;let{route:n,parts:r,durationMs:i,submitMs:a}=t,o={route:n,parts:r,durationMs:i,submitMs:a};await this._done(e,o,this._imageProfile),this._state===`active`&&(this._state=`settled`)}async _prepare(e){let t=this._session;t.automaticTilePreparation=e;try{return await e}finally{t.automaticTilePreparation===e&&(t.automaticTilePreparation=void 0)}}async _startExecution(){let e=this._session;for(;this._active&&e.automaticTilePreparation;)await e.automaticTilePreparation.catch(()=>void 0);if(!this._active)return;let t=e.native,n=this._defaultPlanner;if(n&&t){let{minTileSize:r,targetTileTimeMs:i}=this._route.controller,a=e.device.limits,o=e.layeredRoutes.get(this._imageSize),s=e.layeredInUse||o===`tiles`?void 0:t.currentLayered?.(this._width,this._height);if(!s&&!e.layeredInUse&&!this._profileImage&&e.layeredKernels(t)&&o!==`tiles`&&this._fallbackPlan.tiles.length>1){if(s=await this._prepare(e.activateLayeredNow(t,this._width,this._height,this._hdr,()=>this._active)),!this._active)return;e.layeredRoutes.set(this._imageSize,s?`strips`:`tiles`)}if(s){await this._runLayered(s);return}let c=e.releaseStagedBuffers();if(c&&await this._prepare(c),!this._active)return;let l=e.layeredInUse?void 0:t.retireLayered?.();if(l&&await this._prepare(l),!this._active)return;if(this._params.denoiseAlpha){this._defaultPlanner=e.defaultGPUTilePlanner=void 0,await this._executeTile(0);return}let u=()=>{let e=t.weightBuffers.reduce((e,t)=>e+t.size,0);return n.select(this._fallbackPlan,r,i,a,e,(e,n)=>t.tileFootprint(e,n))},d=u();for(;d;){let e=Re(d),r=t.prepareLargerTileShapes(e,()=>this._active);if(!r||await this._prepare(r)){this._plan=d;break}if(!this._active)return;n.rejectAllocation(d),d=u()}}else{let n=e.releaseStagedBuffers();if(n&&await this._prepare(n),!this._active)return;let r=e.layeredInUse?void 0:t?.retireLayered?.();r&&await this._prepare(r)}await this._executeTile(0)}async _executeTile(e){if(!this._active)return;let t=this._session,n=this._plan,{color:r,albedo:i,normal:a,progress:o}=this._params,s=this._width,c=this._height,l=n.tiles[e],u=oo(r)?void 0:this._makeImageData(l.output.width,l.output.height),d=so();this._profileImage&&t.native.profileNextExecution();let f=oo(r)?{color:r.data,albedo:i?.data,normal:a?.data}:this._rawData,p=await this._scoped(()=>t.executeTile(f,u,this._outputImageData,l,e===0&&n.tiles.length>1,s,c,this._hdr,this._params.denoiseAlpha,this._inputScale,this._cpuControl));if(!this._active)return;let m=t.device.queue.onSubmittedWorkDone().then(so);if(m.catch(()=>void 0),this._profileImage){let e=await t.native.getLastExecutionProfile();for(let t of e?.layers??[])this._layerTimes.set(t.id,(this._layerTimes.get(t.id)??0)+t.durationMs)}if(!this._active)return;let h=this._outputImageData||{data:p,width:s,height:c};if(o&&await o({output:h,region:{...l.output},data:u,index:e,count:n.tiles.length}),!this._active)return;let g=e+1<n.tiles.length,_=await m;this._tileTimesMs.push(_-d),this._active&&(g?this._scheduleNextTile(()=>{this._active&&this._executeTile(e+1).catch(this._settleError)}):await this._finishTiles(h))}async _finishTiles(e){if(!await this._submissionsSucceeded())return;let t=this._session,n=this._plan,r=this._tileTimesMs,i=this._executionInfo(n.tiles.length===1?`whole`:`tiles`,n),a=!1,o=this._defaultPlanner;if(o&&o===t.defaultGPUTilePlanner){let e=t.native.tileWorkspaceVersion,i=t.tiles.conversion;a=!t.isWarmGPUTileWorkspace(this._imageSize,e),t.defaultGPUWorkspace={size:this._imageSize,version:e,conversion:i},(a||!this._profileImage)&&o.observe(n,r,a)}else t.defaultGPUWorkspace=void 0;let s=this._route.controller;if(!a&&!this._profileImage&&n===this._fallbackPlan&&n.tiles.length>1&&s.enabled&&s.observe(r),this._unregisterDeviceLoss(),this._profileImage){let e=[...this._layerTimes].map(([e,t])=>({id:e,durationMs:t}));this._imageProfile=t.lastImageProfile={totalMs:e.reduce((e,t)=>e+t.durationMs,0),layers:e}}await this._complete(e,i)}_executionInfo(e,t){let n=t.columns*t.rows,r=co(this._tileTimesMs);return{route:e,parts:n,durationMs:so()-this._executionStartTime,submitMs:r,width:this._width,height:this._height,columns:t.columns,rows:t.rows,overlap:t.overlap,inputPixelCount:t.inputPixelCount,inputShapeCount:t.inputShapeCount,tileCount:n,tileTimeMs:r,tileColumns:t.columns,tileRows:t.rows,tileOverlap:t.overlap}}async _runLayered(e){let t=this._session,{color:n,albedo:r,normal:i,progress:a}=this._params,o=this._width,s=this._height,c=[n.data,r?.data,i?.data].filter(e=>e instanceof GPUBuffer);t.layeredInUse=!0;let l={data:e.output,width:o,height:s},u,d;try{e.setInputScale(this._hdr?this._inputScale:1),this._profileImage&&(u=e.createProfile());let n=e.plan.jobs,r=n.filter(({kind:e})=>e===`output`).length,i=0;for(let o=0;o<n.length;){if(!this._active)return;let s=e.nextBatch(o,this._route.controller.targetTileTimeMs),d=so();this._scoped(()=>e.submit(c,o,s.end,o===0&&!!a,!!this._params.denoiseAlpha,u));let f=t.device.queue.onSubmittedWorkDone().then(so);if(f.catch(()=>void 0),a)for(let t of n.slice(o,s.end)){if(!this._active)return;if(t.kind!==`output`)continue;let{start:n,end:o}=t.rows,{outputX:s,outputWidth:c}=e.plan.columns[t.column];await a({output:l,region:{x:s,y:n,width:c,height:o-n},data:void 0,index:i++,count:r})}let p=await f-d;if(!await this._submissionsSucceeded())return;this._tileTimesMs.push(p),!this._profileImage&&this._active&&e.observeBatch(s,p),o=s.end,o<n.length&&this._active&&await new Promise(e=>{this._resumeLayered=e,this._scheduleNextTile(()=>{this._resumeLayered=void 0,e()})})}if(!this._active||(u&&(this._imageProfile=t.lastImageProfile=await u.read()),!this._active))return;let o=e.plan.columns.length;d=this._executionInfo(`strips`,{columns:o,rows:r/o,overlap:e.plan.overlap,inputPixelCount:e.plan.inputPixelCount,inputShapeCount:1}),this._unregisterDeviceLoss()}finally{u?.dispose(),t.layeredInUse=!1}await this._complete(l,d)}};function uo(e){console.error(`OIDN error callback failed`,e)}var fo=class{_device;_aux;_hdrTransfer;_native;_webnn;_conversion;constructor(e,t,n,r,i){this._device=e,this._aux=t,this._hdrTransfer=n,this._native=r,this._webnn=i}get conversion(){return this._conversion}releaseConversion(){this._conversion?.dispose(),this._conversion=void 0}processImageData(e,t,n,r){let i=e.data,a=i.length/4,o=this._aux?9:3,s=new Float32Array(a*o);if(t&&!n||n&&!t)throw Error(`Normal map and albedo map are both required`);if(t&&n&&(t.width!==n.width||t.height!==n.height||e.width!==t.width||e.height!==t.height))throw Error(`Image size mismatch`);let c=t?.data,l=n?.data,u=c instanceof Float32Array?1:255,d=l instanceof Float32Array?1:255;for(let e=0;e<i.length;e+=4){let t=e/4*o;for(let n=0;n<3;n++)r?s[t+n]=i[e+n]:s[t+n]=i[e+n]/255,c&&(s[t+n+3]=c[e+n]/u),l&&(s[t+n+6]=l[e+n]/d)}return s}_processCPUTile(e,t,n,r,i,a,o){let s=Math.min(n.width,r-n.x),c=Math.min(n.height,i-n.y),l=s*t,u=new Float32Array(l*c);for(let i=0;i<c;i++){let a=((i+n.y)*r+n.x)*t;u.set(e.subarray(a,a+l),i*l)}if(a&&(u=se({data:u,channels:t,inputScale:o,transfer:this._hdrTransfer})),s!==n.width||c!==n.height){let e=n.width*t,r=new Float32Array(e*n.height);for(let t=0;t<c;t++){let n=t*l;r.set(u.subarray(n,n+l),t*e)}u=r}return u}_writeTile(e,t,n,r,i,a){let{data:o,width:s}=e,c=n.x-t.x,l=n.y-t.y;for(let t=0;t<n.height;t++)for(let u=0;u<n.width;u++){let d=((t+l)*i+u+c)*3,f=((t+n.y)*s+(u+n.x))*4;for(let e=0;e<3;e++)a?o[f+e]=r[d+e]:o[f+e]=Math.min(Math.max(r[d+e]*255,0),255);e.data[f+3]=a?1:255}}executeTile=async(e,t,n,r,i,a,o,s,c,l,u)=>{let d=this._aux?9:3,f=new pe(r.input.x,r.input.y,r.input.width,r.input.height),p=new pe(r.output.x,r.output.y,r.output.width,r.output.height),m=f.width,h=f.height,g=this._device;if(!(e instanceof Float32Array)){let t=this._conversion??=new ye(g,s,this._hdrTransfer),n=this._native,r=n?g.createCommandEncoder({label:`oidn/tile`}):void 0,{color:u,albedo:d,normal:_}=e;t.setImageSize(a,o),t.setInputScale(s?l:1),t.setInputTile(f),i&&t.copyInputDataToOutput(u,r);let v;if(n&&r&&u instanceof GPUBuffer&&(!this._aux||d instanceof GPUBuffer&&_ instanceof GPUBuffer))t.forwardPacked(r,this._aux?[u,d,_]:[u],n.packedInputBuffer(m,h),n.precision,a,o,f,c);else{let e=t.forward(a,o,f,u,this._aux?d:void 0,this._aux?_:void 0,c,r);v=this._aux?[e.color,e.albedo,e.normal]:[e.color]}if(n&&r)return t.setOutputTile(p,f),n.executeTile(r,v,m,h,e=>t.inverse(e,u,r));let y=await this._webnn.execute(v,m,h);return t.setOutputTile(p,f),t.inverse(y,u)}let _=this._processCPUTile(e,d,f,a,o,s,l),v=await(this._webnn?this._webnn.executeCPU(_,m,h):this._native.executeCPU(_,m,h,u));s&&(v=ce({data:v,channels:3,inputScale:l,transfer:this._hdrTransfer})),this._writeTile(n,f,p,v,f.width,s);for(let e=0;e<p.height;e++)for(let r=0;r<p.width;r++){let i=(e*p.width+r)*4,o=((e+p.y)*a+(r+p.x))*4;for(let e=0;e<4;e++)t.data[i+e]=n.data[o+e]}};dispose(){this.releaseConversion()}};function po(e,t){return Math.ceil(e/t)*t}var mo=class{_active=new Set;_settled=!1;_reason;constructor(e){let t=e.lost;if(!t)return;let n=e=>{if(this._settled)return;this._settled=!0,this._reason=e;let t=[...this._active];this._active.clear();for(let n of t)n(e)};t.then(e=>n(Error(`WebGPU device lost: ${e.message}`)),n)}get lost(){return this._settled}get activeCount(){return this._active.size}register(e){return this._active.add(e),this._settled&&(this._active.delete(e),queueMicrotask(()=>e(this._reason))),()=>this._active.delete(e)}},ho=class{device;modelSpec;inputChannels;deviceLoss;aux;hdr;hdrTransfer;tiling;defaultPriority;tiles;native;webnn;executeTile;createTilePlanner;layeredRoutes=new Map;_staged;_layeredQueue=Promise.resolve();_layeredPending=0;defaultGPUTilePlanner;defaultGPUWorkspace;automaticTilePreparation;layeredInUse=!1;lastExecution;profileNextImage=!1;lastImageProfile;constructor(e,t,n,r,i,a,o,s,c){this.device=e,this.modelSpec=t,this.inputChannels=n,this.deviceLoss=s,this.aux=r,this.hdr=i.hdr,this.hdrTransfer=i.hdrTransfer,this.native=a.native,this.webnn=a.webnn,this.defaultPriority=i.defaultPriority,this.tiling=new ro(i.targetSubmitMs,o,c),this.tiles=new fo(e,r,i.hdrTransfer,a.native,a.webnn),this.executeTile=a.executeTile??this.tiles.executeTile,this.createTilePlanner=a.createTilePlanner??((e,t)=>new Be(e,t))}get defaultTileOverlap(){return Ae(this.modelSpec.receptiveField)}resolveRoute(e,t,n){return this.tiling.resolve(n,()=>this.wholeImageFits(e,t))}wholeImageFits(e,t){let n=this.native;if(!n)return!0;let r=this.device.limits,i=Math.min(r.maxStorageBufferBindingSize,r.maxBufferSize),a=r.maxComputeWorkgroupsPerDimension;if(e*t*16>i)return!1;let o=po(e,16),s=po(t,16);if(Math.ceil(Math.max(o,s)/8)>a)return!1;let c=n.tileFootprint(o,s);return c!==void 0&&c.largestStorageBuffer<=i&&c.maxWorkgroups<=a}layeredKernels(e){return e.subgroupsAvailable||this.modelSpec===Ge}isWarmGPUTileWorkspace(e,t){let n=this.defaultGPUWorkspace;return n?.size===e&&n.version===t&&n.conversion===this.tiles.conversion}stageLayered(e,t,n,r){return this._serializeLayered(()=>this._stageLayered(e,t,n,r))}async _stageLayered(e,t,n,r){let i=`${t}x${n}`;if(this._staged?.size===i)return!0;this._discardStaged();let a=await this._prepareLayered(e,t,n,r,()=>!this.deviceLoss.lost);return a?(this._discardStaged(),this._staged={size:i,prepared:a},!0):!1}activateLayeredNow(e,t,n,r,i){return this._serializeLayered(()=>this._activateLayered(e,t,n,r,i))}_serializeLayered(e){this._layeredPending++;let t=this._layeredQueue.then(e,e).finally(()=>{this._layeredPending--});return this._layeredQueue=t.catch(()=>void 0),t}async _activateLayered(e,t,n,r,i){let a=()=>i()&&!this.deviceLoss.lost,o=this._staged,s;if(o?.size===`${t}x${n}`?(this._staged=void 0,s=o.prepared):(this._discardStaged(),s=await this._prepareLayered(e,t,n,r,a)),s){if(!a()){s.workspace?.dispose();return}return this.defaultGPUWorkspace=void 0,e.activateLayered(s,a,()=>this.tiles.releaseConversion())}}async _prepareLayered(e,t,n,r,i){let a;try{a=await e.prepareLayered(t,n,r,this.hdrTransfer,i,[],()=>this.tiles.conversion?.bufferBytes()??0)}catch{return}if(a&&!i()){a.workspace?.dispose();return}return a}get stagedLayeredSize(){return this._staged?.size}_discardStaged(){let e=this._staged;this._staged=void 0,e?.prepared.workspace?.dispose()}releaseStagedBuffers(){if(!(!this._layeredPending&&!this._staged?.prepared.workspace))return this._serializeLayered(async()=>{let e=this._staged;e?.prepared.workspace&&(e.prepared.workspace.dispose(),this._staged={size:e.size,prepared:{bands:e.prepared.bands}})})}canProfile(){return!!this.native&&!!this.device.features?.has(`timestamp-query`)}dispose(){this._discardStaged(),this.layeredRoutes.clear(),this.tiles.dispose(),this.native?.dispose(),this.webnn?.dispose()}};function go(){return new DOMException(`The denoise operation was aborted.`,`AbortError`)}function _o(e,t,n){return n.engine===`webnn`?{webnn:new Va(e,t,{precision:n.precision})}:{native:new tr(e,t,{precision:n.precision,kernel:n.kernel,gemm:n.gemm,subgroupMatrix:n.subgroupMatrix})}}function vo(e){let{enabled:t,tileSize:n,minTileSize:r,maxTileSize:i,targetTileTimeMs:a}=e.tiling.controller;return{enabled:t,currentTileSize:n,minTileSize:r,maxTileSize:i,targetTileTimeMs:a}}function yo(e){return{configured:e.kernelSetting,gemm:e.gemm,maxSpatialInputBlocks:e.maxSpatialInputBlocks,subgroupsAvailable:e.subgroupsAvailable,subgroupMatrix:e.subgroupMatrix}}var bo=class{_device;_engine;_session;constructor(e,t,n={},r={}){let i=Za(n);this._engine=i.engine;let a=i.modelSpec??Xe(e),o=Qe(e,a),s=i.aux??o.inputChannels===9,c=s?9:3;if(o.inputChannels!==c)throw Error(`OIDN model expects ${o.inputChannels} input channels, but aux=${s} provides ${c}`);this._device=t;let l=new mo(t),u=(r.backend??_o)(t,o,i),d=u.native,f=d?(a===We||a===Ge)&&d.precision===`fp16`&&d.kernelSetting===`auto`&&i.gemm===void 0&&i.subgroupMatrix===void 0:void 0;this._session=new ho(t,o.spec,o.inputChannels,s,i,u,f,l,r.tileSize)}getDevice(){return this._device}async prepare(){let e=this._session;if(e.webnn){await e.webnn.prepare();let t=e.defaultTileOverlap,{tileSize:n,minTileSize:r}=e.tiling.controller;await e.webnn.prewarm([...new Set([n,r])].map(e=>({width:e+2*t,height:e+2*t})));return}await e.native.prepare()}async prepareForImage(e,t,n={}){let r=this._session,i=Qa(n,r.defaultPriority),a=r.resolveRoute(e,t,i),o=ke(e,t,a.whole?Math.ceil(Math.max(e,t)/16)*16:a.controller.tileSize,r.defaultTileOverlap),s=Re(o),c=r.automaticTilePreparation;c&&await c.catch(()=>void 0);let l=`${e}x${t}`,u=r.native,d=r.layeredRoutes.get(l);if(!a.whole&&u&&a.automatic&&d!==`tiles`&&r.layeredKernels(u)&&o.tiles.length>1){if(u.currentLayered(e,t))return;let n=await r.stageLayered(u,e,t,r.hdr);if(r.layeredRoutes.set(l,n?`strips`:`tiles`),n)return}await r.webnn?.prewarm(s),r.native?.prewarm(s)}getRuntimeInfo(){let e=this._session,t=e.native,n=e.webnn??t,r={kernel:t?yo(t):void 0,webnn:e.webnn?.support,tileController:vo(e)};return{configuredEngine:this._engine,gpuEngine:e.webnn?`webnn`:`wgsl`,precision:n.precision,aux:e.aux,hdr:e.hdr,hdrTransfer:e.hdrTransfer,model:e.modelSpec.id,modelFamily:e.modelSpec.family,inputChannels:e.inputChannels,targetSubmitMs:e.tiling.controller.targetTileTimeMs,resources:n.getResourceInfo(),lastExecution:e.lastExecution,activeExecutionCount:e.deviceLoss.activeCount,debug:r,kernel:r.kernel,webnn:r.webnn,dynamicTile:r.tileController}}profileNextExecution(){return qa(`profileNextExecution`),this._session.canProfile()?(this._session.profileNextImage=!0,!0):!1}getLastExecutionProfile(){qa(`getLastExecutionProfile`);let e=this._session.lastImageProfile;return e?Promise.resolve(e):void 0}denoise(e,t={}){let{signal:n,profile:r,progress:i,scheduling:a,denoiseAlpha:o}=t;return new Promise((s,c)=>{if(n?.aborted){c(go());return}let l=!1,u=()=>{l=!0,n?.removeEventListener(`abort`,d)},d=()=>{l||(u(),f.abort(),c(go()))},f=this._createRun({color:e.color,albedo:e.albedo,normal:e.normal,...$a(t,this._session.defaultPriority),progress:i,scheduling:a,denoiseAlpha:o,error:e=>{l||(u(),c(e))}},r===!0,(e,t,n)=>{l||(u(),s(r===!0&&n?{output:e,stats:t,profile:n}:{output:e,stats:t}))});n?.addEventListener(`abort`,d,{once:!0}),f.start()})}tileExecute(e){qa(`tileExecute`);let{color:t,albedo:n,normal:r,denoiseAlpha:i,scheduling:a,progress:o,done:s,error:c}=e;return this._createRun({color:t,albedo:n,normal:r,denoiseAlpha:i,scheduling:a,error:c,...$a(e,this._session.defaultPriority),progress:o&&(({output:e,data:t,region:n,index:r,count:i})=>o(e,t,new pe(n.x,n.y,n.width,n.height),r,i))},!1,e=>s(e)).start()}_createRun(e,t,n){return new lo(this._session,e,t,n)}dispose(){this._session.dispose()}};async function xo(){if(!navigator.gpu)throw Error(`WebGPU is not available`);let e=await navigator.gpu.requestAdapter({powerPreference:`high-performance`});if(!e)throw Error(`No WebGPU adapter is available`);let t={},n=[];e.features.has(`timestamp-query`)&&n.push(`timestamp-query`),e.features.has(`bgra8unorm-storage`)&&n.push(`bgra8unorm-storage`),e.features.has(`shader-f16`)&&n.push(`shader-f16`);for(let t of[`subgroups`,`chromium-experimental-subgroup-matrix`])e.features.has(t)&&n.push(t);t.requiredFeatures=n;let r=e.limits;return t.requiredLimits={maxComputeWorkgroupStorageSize:r.maxComputeWorkgroupStorageSize,maxComputeWorkgroupsPerDimension:r.maxComputeWorkgroupsPerDimension,maxStorageBufferBindingSize:r.maxStorageBufferBindingSize,maxBufferSize:r.maxBufferSize,maxComputeWorkgroupSizeX:r.maxComputeWorkgroupSizeX,maxComputeInvocationsPerWorkgroup:r.maxComputeInvocationsPerWorkgroup},e.requestDevice(t)}var So=class{dims=[];paddedDims=[];layout=`x`;dataType=`Float32`;getByteSize(){let e=1;for(let t of this.paddedDims)e*=t;return this.dataType===`Float32`?e*=4:this.dataType===`Float16`&&(e*=2),e}},Co=class{desc;data;constructor(e,t){this.desc=e,this.data=t}},wo=class{_view;offset=0;constructor(e){this._view=e}read(e){let t=this._view,n=this.offset;switch(this.offset+=e,e){case 1:return t.getUint8(n);case 2:return t.getUint16(n,!0);case 4:return t.getUint32(n,!0);case 8:return Number(t.getBigUint64(n,!0));default:throw Error(`unsupported read size`)}}};function To(e){let t=new Uint8Array(e),n=new wo(new DataView(e));if(n.read(2)!==16855)throw Error(`invalid or corrupted weights blob`);let r=n.read(1);if(n.read(1),r!==2)throw Error(`unsupported weights blob version`);n.offset=n.read(8);let i=n.read(4),a=new Map;for(let e=0;e<i;++e){let e=new So,r=n.read(2),i=new TextDecoder().decode(t.subarray(n.offset,n.offset+r));n.offset+=r;let o=n.read(1);for(let t=0;t<o;++t)e.dims.push(n.read(4));e.paddedDims=[...e.dims],new TextDecoder().decode(t.subarray(n.offset,n.offset+o))===`oihw`&&(e.layout=`oihw`),n.offset+=o;let s=String.fromCharCode(n.read(1));if(s===`f`)e.dataType=`Float32`;else if(s===`h`)e.dataType=`Float16`;else throw Error(`invalid tensor data type`);let c=n.read(8),l=t.slice(c,c+e.getByteSize());a.set(i,new Co(e,l))}return a}async function Eo(e,t={}){let{device:n,...r}=t,i=n??await xo(),a=new bo(To(e),i,r);return await a.prepare(),a}function Do(e){return e.buffer instanceof ArrayBuffer&&e.byteOffset===0&&e.byteLength===e.buffer.byteLength?e.buffer:new Uint8Array(e).buffer}async function Oo(e,t){let n;if(typeof e==`string`||e instanceof URL){let t=await fetch(e);if(!t.ok)throw Error(`Failed to load denoiser weights from ${String(e)}: HTTP ${t.status}`);n=await t.arrayBuffer()}else n=e instanceof Uint8Array?Do(e):e;return Eo(n,t)}export{d as n,Oo as t};
//# sourceMappingURL=main-CBkhO2BS.js.map
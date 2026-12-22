import{o as e}from"./three.module-CnLZSUKT.js";import{$ as t,$t as n,A as r,An as i,At as a,B as o,C as s,Ca as c,Cn as l,Co as u,Cs as d,Ct as f,D as p,E as m,Ei as h,En as g,Et as _,F as v,Fc as y,Ft as b,Gc as x,Gr as S,Gt as C,H as w,Ht as ee,I as te,Ia as ne,Ic as T,It as re,J as ie,L as ae,La as E,Lc as oe,M as se,Mn as ce,Mo as le,N as ue,Nn as D,No as de,Ns as fe,Nt as pe,Oi as me,Ot as he,Pa as ge,Q as _e,R as ve,Ra as ye,S as O,Sn as be,Sr as xe,St as Se,Tn as Ce,Tt as we,U as Te,Us as Ee,V as k,W as De,X as Oe,Xa as ke,Y as Ae,Ya as je,Z as Me,Zt as Ne,_ as Pe,_a as Fe,_i as Ie,_n as A,_t as j,a as Le,an as Re,ar as M,at as ze,b as Be,bn as Ve,br as He,bt as Ue,c as We,co as Ge,ct as Ke,d as qe,di as Je,dn as Ye,en as Xe,et as Ze,f as Qe,fs as $e,ft as et,g as tt,gi as nt,gn as rt,gs as it,gt as at,h as ot,hn as st,hs as ct,i as lt,in as ut,it as dt,j as ft,jc as pt,jt as mt,kn as ht,kt as gt,l as N,ln as _t,lo as vt,lr as yt,lt as bt,m as xt,mc as St,mn as Ct,mt as wt,n as Tt,nn as Et,nt as Dt,o as Ot,oo as kt,ot as At,p as jt,pn as P,ps as Mt,pt as Nt,q as Pt,qr as Ft,qt as It,s as Lt,sn as Rt,st as zt,t as Bt,tn as Vt,tt as Ht,u as Ut,ua as Wt,uc as Gt,un as Kt,ur as qt,ut as Jt,v as Yt,vc as Xt,vn as Zt,vs as Qt,vt as $t,w as en,wn as tn,wr as nn,wt as rn,x as an,xn as on,xs as sn,xt as cn,y as ln,ya as un,yn as dn,ys as fn,yt as pn,z as mn,za as hn}from"./ggx.wgsl-Bktqx7V8.js";var gn=1.25,_n=65535,vn=2**-24,yn=Symbol(`SKIP_GENERATION`),bn={strategy:0,maxDepth:40,targetLeafSize:10,useSharedArrayBuffer:!1,setBoundingBox:!0,onProgress:null,indirect:!1,verbose:!0,range:null,[yn]:!1};function F(e,t,n){return n.min.x=t[e],n.min.y=t[e+1],n.min.z=t[e+2],n.max.x=t[e+3],n.max.y=t[e+4],n.max.z=t[e+5],n}function xn(e){let t=-1,n=-1/0;for(let r=0;r<3;r++){let i=e[r+3]-e[r];i>n&&(n=i,t=r)}return t}function Sn(e,t,n){for(let r=0;r<3;r++){let i=t[e+2*r],a=t[e+2*r+1],o=i-a,s=i+a;o<n[r]&&(n[r]=o),s>n[r+3]&&(n[r+3]=s)}}function Cn(e){let t=e[3]-e[0],n=e[4]-e[1],r=e[5]-e[2];return 2*(t*n+n*r+r*t)}function I(e,t){return t[e+15]===_n}function L(e,t){return t[e+6]}function R(e,t){return t[e+14]}function z(e){return e+8}function B(e,t){return e+t[e+6]*8}function wn(e,t){return t[e+7]}function V(e){return e}function Tn(e,t,n,r,i){let a=1/0,o=1/0,s=1/0,c=-1/0,l=-1/0,u=-1/0,d=1/0,f=1/0,p=1/0,m=-1/0,h=-1/0,g=-1/0,_=e.offset||0;for(let r=(t-_)*6,i=(t+n-_)*6;r<i;r+=6){let t=e[r+0],n=e[r+1],i=t-n,_=t+n;i<a&&(a=i),_>c&&(c=_),t<d&&(d=t),t>m&&(m=t);let v=e[r+2],y=e[r+3],b=v-y,x=v+y;b<o&&(o=b),x>l&&(l=x),v<f&&(f=v),v>h&&(h=v);let S=e[r+4],C=e[r+5],w=S-C,ee=S+C;w<s&&(s=w),ee>u&&(u=ee),S<p&&(p=S),S>g&&(g=S)}r[0]=a,r[1]=o,r[2]=s,r[3]=c,r[4]=l,r[5]=u,i[0]=d,i[1]=f,i[2]=p,i[3]=m,i[4]=h,i[5]=g}var En=8,Dn=8,On=new Int32Array(En),kn=new Float32Array(48),An=new Float32Array(48),jn=new Float32Array(6),Mn=new Float32Array(6),Nn=new Int32Array(Dn),Pn=new Float32Array(48);function Fn(e,t,n,r){for(let i=0;i<3;i++){let a=t[e+2*i],o=t[e+2*i+1],s=a-o,c=a+o;s<n[r+i]&&(n[r+i]=s),c>n[r+i+3]&&(n[r+i+3]=c)}}function In(e,t){let n=e[t+3]-e[t],r=e[t+4]-e[t+1],i=e[t+5]-e[t+2];return 2*(n*r+r*i+i*n)}function Ln(e,t,n,r,i,a){let o=-1,s=0;if(a===0)o=xn(t),o!==-1&&(s=(t[o]+t[o+3])/2);else if(a===1)o=xn(e),o!==-1&&(s=Rn(n,r,i,o));else if(a===2){let a=Cn(e),c=gn*i,l=n.offset||0,u=(r-l)*6,d=(r+i-l)*6;for(let e=0;e<3;e++){let r=t[e],l=(t[e+3]-r)/En;if(i<Dn){for(let t=0;t<i;t++){let r=u+t*6,i=n[r+2*e],a=t;for(;a>0&&n[Nn[a-1]+2*e]>i;)Nn[a]=Nn[a-1],a--;Nn[a]=r}for(let e=0;e<3;e++)jn[e]=1/0,jn[e+3]=-1/0,Mn[e]=1/0,Mn[e+3]=-1/0;for(let e=i-1;e>=0;e--)Sn(Nn[e],n,Mn),Pn.set(Mn,e*6);for(let t=0;t<i-1;t++){Sn(Nn[t],n,jn);let r=n[Nn[t+1]+2*e];if(n[Nn[t]+2*e]===r)continue;let l=t+1,u=i-l,d=Cn(jn)/a,f=In(Pn,l*6)/a,p=1+gn*(d*l+f*u);p<c&&(o=e,c=p,s=r)}}else{for(let e=0;e<En;e++){On[e]=0;for(let t=0;t<3;t++)kn[e*6+t]=1/0,kn[e*6+t+3]=-1/0}for(let t=u;t<d;t+=6){let i=~~((n[t+2*e]-r)/l);i>=En&&(i=7),On[i]++,Fn(t,n,kn,i*6)}for(let e=0;e<6;e++)An[42+e]=kn[42+e];for(let e=6;e>=0;e--){let t=e*6,n=t+6;for(let e=0;e<3;e++)An[t+e]=Math.min(kn[t+e],An[n+e]),An[t+e+3]=Math.max(kn[t+e+3],An[n+e+3])}let t=0;for(let n=0;n<7;n++){let u=n*6,d=On[n];if(d!==0)for(let e=0;e<3;e++)t===0?(jn[e]=kn[u+e],jn[e+3]=kn[u+e+3]):(jn[e]=Math.min(jn[e],kn[u+e]),jn[e+3]=Math.max(jn[e+3],kn[u+e+3]));t+=d;let f=0,p=0;t!==0&&(f=Cn(jn)/a);let m=i-t;m!==0&&(p=In(An,u+6)/a);let h=1+gn*(f*t+p*m);h<c&&(o=e,c=h,s=r+l+n*l)}}}}else typeof a==`function`?{axis:o,pos:s}=a(e,t,n,r,i,n.offset):console.warn(`BVH: Invalid build strategy value ${a} used.`);return{axis:o,pos:s}}function Rn(e,t,n,r){let i=0,a=e.offset;for(let o=t,s=t+n;o<s;o++)i+=e[(o-a)*6+r*2];return i/n}function zn(e,t,n,r,i,a){let o=r,s=r+i-1,c=a.pos,l=a.axis*2,u=n.offset||0;for(;;){for(;o<=s&&n[(o-u)*6+l]<c;)o++;for(;o<=s&&n[(s-u)*6+l]>=c;)s--;if(o<s){for(let n=0;n<t;n++){let r=e[o*t+n];e[o*t+n]=e[s*t+n],e[s*t+n]=r}for(let e=0;e<6;e++){let t=o-u,r=s-u,i=n[t*6+e];n[t*6+e]=n[r*6+e],n[r*6+e]=i}o++,s--}else return o}}var Bn=2**32,Vn=new Float32Array(6),Hn=new Float32Array(6);function Un(e,t,n,r,i,a){let{maxDepth:o,verbose:s,targetLeafSize:c,_strictLeafSize:l=1/0,strategy:u,onProgress:d,useSharedArrayBuffer:f=!1}=i,p=e.primitiveBuffer,m=e.primitiveBufferStride,h=new(f?SharedArrayBuffer:ArrayBuffer)(32*Math.max(1,2*Math.ceil(r)-1)),g=new Float32Array(h),_=new Uint32Array(h),v=new Uint16Array(h),y=0,b=!1;return Tn(t,n,r,Vn,Hn),C(n,r,0),h.slice(0,y*32);function x(e){d&&d((e-a.offset)/a.count)}function S(e,t,n){let r=e*2;_[e+6]=t,v[r+14]=n,v[r+15]=_n,x(t+n)}function C(e,n,r){let i=y++,a=i*8;g.set(Vn,a),!b&&r>=o&&(b=!0,s&&console.warn(`BVH: Max depth of ${o} reached when generating BVH. Consider increasing maxDepth.`));let d=n>l;if(n<=c&&!d||r>=o){S(a,e,n);return}let f=Ln(Vn,Hn,t,e,n,u),h=f.axis===-1?-1:zn(p,m,t,e,n,f);if(f.axis===-1||h===e||h===e+n){if(!d){S(a,e,n);return}f.axis=Math.max(0,xn(Vn)),h=e+Math.max(1,Math.floor(n/2))}_[a+7]=f.axis;let v=h-e;Tn(t,e,v,Vn,Hn),C(e,v,r+1);let x=y-i;if(x>Bn)throw Error(`MeshBVH: Cannot store relative child node offset greater than 32 bits.`);_[a+6]=x;let w=n-v;Tn(t,h,w,Vn,Hn),C(h,w,r+1)}}function Wn(e,t){let n=e.getRootRanges(t.range),r=n[0],i=n[n.length-1],a={offset:r.offset,count:i.offset+i.count-r.offset},o=new Float32Array(6*a.count);o.offset=a.offset,e.computePrimitiveBounds(a.offset,a.count,o),e._roots=n.map(n=>Un(e,o,n.offset,n.count,t,a))}var Gn=class{constructor(e){this._getNewPrimitive=e,this._primitives=[]}getPrimitive(){let e=this._primitives;return e.length===0?this._getNewPrimitive():e.pop()}releasePrimitive(e){this._primitives.push(e)}},H=new class{constructor(){this.float32Array=null,this.uint16Array=null,this.uint32Array=null;let e=[],t=null;this.setBuffer=n=>{t&&e.push(t),t=n,this.float32Array=new Float32Array(n),this.uint16Array=new Uint16Array(n),this.uint32Array=new Uint32Array(n)},this.clearBuffer=()=>{t=null,this.float32Array=null,this.uint16Array=null,this.uint32Array=null,e.length!==0&&this.setBuffer(e.pop())}}},Kn,qn,Jn=[],Yn=new Gn(()=>new M);function Xn(e,t,n,r,i,a){Kn=Yn.getPrimitive(),qn=Yn.getPrimitive(),Jn.push(Kn,qn),H.setBuffer(e._roots[t]);let o=Zn(0,e.geometry,n,r,i,a);H.clearBuffer(),Yn.releasePrimitive(Kn),Yn.releasePrimitive(qn),Jn.pop(),Jn.pop();let s=Jn.length;return s>0&&(qn=Jn[s-1],Kn=Jn[s-2]),o}function Zn(e,t,n,r,i=null,a=0,o=0){let{float32Array:s,uint16Array:c,uint32Array:l}=H,u=e*2;if(I(u,c)){let t=L(e,l),n=R(u,c);return F(V(e),s,Kn),r(t,n,!1,o,a+e/8,Kn)}{let u=z(e),d=B(e,l),f=u,p=d,m,h,g,_;if(i&&(g=Kn,_=qn,F(V(f),s,g),F(V(p),s,_),m=i(g),h=i(_),h<m)){f=d,p=u;let e=m;m=h,h=e,g=_}g||(g=Kn,F(V(f),s,g));let v=I(f*2,c),y=n(g,v,m,o+1,a+f/8),b;if(y===2){let e=w(f);b=r(e,ee(f)-e,!0,o+1,a+f/8,g)}else b=y&&Zn(f,t,n,r,i,a,o+1);if(b)return!0;_=qn,F(V(p),s,_);let x=I(p*2,c),S=n(_,x,h,o+1,a+p/8),C;if(S===2){let e=w(p);C=r(e,ee(p)-e,!0,o+1,a+p/8,_)}else C=S&&Zn(p,t,n,r,i,a,o+1);if(C)return!0;return!1;function w(e){let{uint16Array:t,uint32Array:n}=H,r=e*2;for(;!I(r,t);)e=z(e),r=e*2;return L(e,n)}function ee(e){let{uint16Array:t,uint32Array:n}=H,r=e*2;for(;!I(r,t);)e=B(e,n),r=e*2;return L(e,n)+R(r,t)}}}var Qn=new H.constructor,$n=new H.constructor,er=new Gn(()=>new M),tr=new M,nr=new M,rr=new M,ir=new M,ar=!1;function or(e,t,n,r){if(ar)throw Error(`MeshBVH: Recursive calls to bvhcast not supported.`);ar=!0;let i=e._roots,a=t._roots,o,s=0,c=0,l=new E().copy(n).invert();for(let e=0,t=i.length;e<t;e++){Qn.setBuffer(i[e]),c=0;let t=er.getPrimitive();F(V(0),Qn.float32Array,t),t.applyMatrix4(l);for(let e=0,i=a.length;e<i&&($n.setBuffer(a[e]),o=sr(0,0,n,l,r,s,c,0,0,t),$n.clearBuffer(),c+=a[e].byteLength/32,!o);e++);if(er.releasePrimitive(t),Qn.clearBuffer(),s+=i[e].byteLength/32,o)break}return ar=!1,o}function sr(e,t,n,r,i,a=0,o=0,s=0,c=0,l=null,u=!1){let d,f;u?(d=$n,f=Qn):(d=Qn,f=$n);let p=d.float32Array,m=d.uint32Array,h=d.uint16Array,g=f.float32Array,_=f.uint32Array,v=f.uint16Array,y=e*2,b=t*2,x=I(y,h),S=I(b,v),C=!1;if(S&&x)C=u?i(L(t,_),R(t*2,v),L(e,m),R(e*2,h),c,o+t/8,s,a+e/8):i(L(e,m),R(e*2,h),L(t,_),R(t*2,v),s,a+e/8,c,o+t/8);else if(S){let l=er.getPrimitive();F(V(t),g,l),l.applyMatrix4(n);let d=z(e),f=B(e,m);F(V(d),p,tr),F(V(f),p,nr);let h=l.intersectsBox(tr),_=l.intersectsBox(nr);C=h&&sr(t,d,r,n,i,o,a,c,s+1,l,!u)||_&&sr(t,f,r,n,i,o,a,c,s+1,l,!u),er.releasePrimitive(l)}else{let d=z(t),f=B(t,_);F(V(d),g,rr),F(V(f),g,ir);let h=l.intersectsBox(rr),v=l.intersectsBox(ir);if(h&&v)C=sr(e,d,n,r,i,a,o,s,c+1,l,u)||sr(e,f,n,r,i,a,o,s,c+1,l,u);else if(h){if(x)C=sr(e,d,n,r,i,a,o,s,c+1,l,u);else{let t=er.getPrimitive();t.copy(rr).applyMatrix4(n);let l=z(e),f=B(e,m);F(V(l),p,tr),F(V(f),p,nr);let h=t.intersectsBox(tr),g=t.intersectsBox(nr);C=h&&sr(d,l,r,n,i,o,a,c,s+1,t,!u)||g&&sr(d,f,r,n,i,o,a,c,s+1,t,!u),er.releasePrimitive(t)}}else if(v){if(x)C=sr(e,f,n,r,i,a,o,s,c+1,l,u);else{let t=er.getPrimitive();t.copy(ir).applyMatrix4(n);let l=z(e),d=B(e,m);F(V(l),p,tr),F(V(d),p,nr);let h=t.intersectsBox(tr),g=t.intersectsBox(nr);C=h&&sr(f,l,r,n,i,o,a,c,s+1,t,!u)||g&&sr(f,d,r,n,i,o,a,c,s+1,t,!u),er.releasePrimitive(t)}}}return C}var cr=new class{constructor(){let e=null,t=null,n=null,r=!1;this.root=null,this.buffer=null,this.uint32Array=null,this.uint16Array=null,this.setBVH=(i,a)=>{if(r)throw Error(`BVHTraversalHelper: cannot call setBVH during an active traversal.`);this.root=a,this.buffer=e=i._roots[a],this.uint16Array=n=new Uint16Array(e),this.uint32Array=t=new Uint32Array(e)},this.reset=()=>{this.root=null,this.buffer=e=null,this.uint16Array=n=null,this.uint32Array=t=null},this.getRangeStart=e=>{let r=e*2;for(;!I(r,n);)e=z(e),r=e*2;return L(e,t)},this.getRangeEnd=e=>{let r=e*2;for(;!I(r,n);)e=B(e,t),r=e*2;return L(e,t)+R(r,n)};let i=(e,r,a)=>{let o=I(r*2,n);if(!e(a,o,r)&&!o){let n=z(r),o=B(r,t);i(e,n,a+1),i(e,o,a+1)}};this.traverseBuffer=e=>{if(r)throw Error(`BVHTraversalHelper: cannot start a traversal during an active traversal.`);r=!0;try{i(e,0,0)}finally{r=!1}},this.traverse=r=>{this.traverseBuffer((i,a,o)=>{if(a){let s=o*2,c=t[o+6],l=n[s+14];return r(i,a,new Float32Array(e,o*4,6),c,l)}{let n=wn(o,t);return r(i,a,new Float32Array(e,o*4,6),n)}})}}},lr=`0.10.1`,ur=new M,dr=new Float32Array(6);typeof window<`u`&&(window.__THREE_MESH_BVH__?console.warn(`three-mesh-bvh: Multiple instances of three-mesh-bvh being imported.`):window.__THREE_MESH_BVH__=lr);var fr=class{constructor(){this._roots=null,this.primitiveBuffer=null,this.primitiveBufferStride=null}init(e){e={...bn,...e},Wn(this,e)}getRootRanges(){throw Error(`BVH: getRootRanges() not implemented`)}writePrimitiveBounds(){throw Error(`BVH: writePrimitiveBounds() not implemented`)}writePrimitiveRangeBounds(e,t,n,r){let i=1/0,a=1/0,o=1/0,s=-1/0,c=-1/0,l=-1/0;for(let n=e,r=e+t;n<r;n++){this.writePrimitiveBounds(n,dr,0);let[e,t,r,u,d,f]=dr;e<i&&(i=e),u>s&&(s=u),t<a&&(a=t),d>c&&(c=d),r<o&&(o=r),f>l&&(l=f)}return n[r+0]=i,n[r+1]=a,n[r+2]=o,n[r+3]=s,n[r+4]=c,n[r+5]=l,n}computePrimitiveBounds(e,t,n){let r=n.offset||0;for(let i=e,a=e+t;i<a;i++){this.writePrimitiveBounds(i,dr,0);let[e,t,a,o,s,c]=dr,l=(e+o)/2,u=(t+s)/2,d=(a+c)/2,f=(o-e)/2,p=(s-t)/2,m=(c-a)/2,h=(i-r)*6;n[h+0]=l,n[h+1]=f+(Math.abs(l)+f)*vn,n[h+2]=u,n[h+3]=p+(Math.abs(u)+p)*vn,n[h+4]=d,n[h+5]=m+(Math.abs(d)+m)*vn}return n}shiftPrimitiveOffsets(e){let t=this._indirectBuffer;if(t){if(t.BYTES_PER_ELEMENT===2&&t.some(t=>t+e>=2**16)){let e=t.buffer.constructor;t=new Uint32Array(new e(4*t.length)),t.set(this._indirectBuffer),this._indirectBuffer=t}for(let n=0,r=t.length;n<r;n++)t[n]+=e}else{let t=this._roots;for(let n=0;n<t.length;n++){let r=t[n],i=new Uint32Array(r),a=new Uint16Array(r),o=r.byteLength/32;for(let t=0;t<o;t++){let n=8*t;I(2*n,a)&&(i[n+6]+=e)}}}}traverse(e,t=0){cr.setBVH(this,t),cr.traverse(e),cr.reset()}refit(){let e=this._roots;for(let t=0,n=e.length;t<n;t++){let n=e[t],r=new Uint32Array(n),i=new Uint16Array(n),a=new Float32Array(n),o=n.byteLength/32;for(let e=o-1;e>=0;e--){let t=e*8,n=t*2;if(I(n,i)){let e=L(t,r),o=R(n,i);this.writePrimitiveRangeBounds(e,o,dr,0),a.set(dr,t)}else{let e=z(t),n=B(t,r);for(let r=0;r<3;r++){let i=a[e+r],o=a[e+r+3],s=a[n+r],c=a[n+r+3];a[t+r]=i<s?i:s,a[t+r+3]=o>c?o:c}}}}}getBoundingBox(e){return e.makeEmpty(),this._roots.forEach(t=>{F(0,new Float32Array(t),ur),e.union(ur)}),e}shapecast(e){let{boundsTraverseOrder:t,intersectsBounds:n,intersectsRange:r,intersectsPrimitive:i,scratchPrimitive:a,iterate:o}=e;if(r&&i){let e=r;r=(t,n,r,s,c)=>e(t,n,r,s,c)?!0:o(t,n,this,i,r,s,a)}else r||=i?(e,t,n,r)=>o(e,t,this,i,n,r,a):(e,t,n)=>n;let s=!1,c=0,l=this._roots;for(let e=0,i=l.length;e<i;e++){let i=l[e];if(s=Xn(this,e,n,r,t,c),s)break;c+=i.byteLength/32}return s}bvhcast(e,t,n){let{intersectsRanges:r}=n;return or(this,e,t,r)}};function pr(){return typeof SharedArrayBuffer<`u`}function mr(e,t){for(let n=0,r=e.length;n<r;n++)e[n]+=t}function hr(e,t=ArrayBuffer,n=0,r=e.count){let{itemSize:i}=e,a=e.isInterleavedBufferAttribute,o=a?e.data.array:e.array,s=a?e.data.stride:i,c=n*s+(a?e.offset:0),l=r*i,u=new o.constructor(new t(l*o.BYTES_PER_ELEMENT));if(s===i)u.set(o.subarray(c,c+l));else for(let e=0;e<r;e++)for(let t=0;t<i;t++)u[e*i+t]=o[e*s+c+t];return u}function gr(e,t=ArrayBuffer,n=0,r=e.count){let{array:i,itemSize:a}=e;return!e.isInterleavedBufferAttribute&&i.buffer.constructor===t?i.subarray(n*a,(n+r)*a):hr(e,t,n,r)}function _r(e){return e.index?e.index.count:e.attributes.position.count}function vr(e){return _r(e)/3}function yr(e,t=ArrayBuffer){return e>65535?new Uint32Array(new t(4*e)):new Uint16Array(new t(2*e))}function br(e,t){if(!e.index){let n=e.attributes.position.count,r=yr(n,t.useSharedArrayBuffer?SharedArrayBuffer:ArrayBuffer);e.setIndex(new yt(r,1));for(let e=0;e<n;e++)r[e]=e}}function xr(e,t,n){let r=_r(e)/n,i=t||e.drawRange,a=i.start/n,o=(i.start+i.count)/n,s=Math.max(0,a),c=Math.min(r,o)-s;return{offset:Math.floor(s),count:Math.floor(c)}}function Sr(e,t){return e.groups.map(e=>({offset:e.start/t,count:e.count/t}))}function Cr(e,t,n){let r=xr(e,t,n),i=Sr(e,n);if(!i.length)return[r];let a=[],o=r.offset,s=r.offset+r.count,c=_r(e)/n,l=[];for(let e of i){let{offset:t,count:n}=e,r=t,i=t+(isFinite(n)?n:c-t);r<s&&i>o&&(l.push({pos:Math.max(o,r),isStart:!0}),l.push({pos:Math.min(s,i),isStart:!1}))}l.sort((e,t)=>e.pos===t.pos?e.type===`end`?-1:1:e.pos-t.pos);let u=0,d=null;for(let e of l){let t=e.pos;u!==0&&t!==d&&a.push({offset:d,count:t-d}),u+=e.isStart?1:-1,d=t}return a}function wr(e,t){let n=e[e.length-1],r=n.offset+n.count>2**16,i=e.reduce((e,t)=>e+t.count,0),a=r?4:2,o=t?new SharedArrayBuffer(i*a):new ArrayBuffer(i*a),s=r?new Uint32Array(o):new Uint16Array(o),c=0;for(let t=0;t<e.length;t++){let{offset:n,count:r}=e[t];for(let e=0;e<r;e++)s[c+e]=n+e;c+=r}return s}var Tr=class extends fr{get indirect(){return!!this._indirectBuffer}get primitiveStride(){return null}get primitiveBufferStride(){return this.indirect?1:this.primitiveStride}set primitiveBufferStride(e){}get primitiveBuffer(){return this.indirect?this._indirectBuffer:this.geometry.index.array}set primitiveBuffer(e){}constructor(e,t={}){if(!e.isBufferGeometry)throw Error(`BVH: Only BufferGeometries are supported.`);if(e.index&&e.index.isInterleavedBufferAttribute)throw Error(`BVH: InterleavedBufferAttribute is not supported for the index attribute.`);if(t.useSharedArrayBuffer&&!pr())throw Error(`BVH: SharedArrayBuffer is not available.`);super(),this.geometry=e,this.resolvePrimitiveIndex=t.indirect?e=>this._indirectBuffer[e]:e=>e,this.primitiveBuffer=null,this.primitiveBufferStride=null,this._indirectBuffer=null,t={...bn,...t},t[yn]||this.init(t)}init(e){let{geometry:t,primitiveStride:n}=this;if(e.indirect){let r=wr(Cr(t,e.range,n),e.useSharedArrayBuffer);this._indirectBuffer=r}else br(t,e);super.init(e),!t.boundingBox&&e.setBoundingBox&&(t.boundingBox=this.getBoundingBox(new M))}getRootRanges(e){return this.indirect?[{offset:0,count:this._indirectBuffer.length}]:Cr(this.geometry,e,this.primitiveStride)}raycastObject3D(){throw Error(`BVH: raycastObject3D() not implemented`)}},Er=class{constructor(){this.min=1/0,this.max=-1/0}setFromPointsField(e,t){let n=1/0,r=-1/0;for(let i=0,a=e.length;i<a;i++){let a=e[i][t];n=a<n?a:n,r=a>r?a:r}this.min=n,this.max=r}setFromPoints(e,t){let n=1/0,r=-1/0;for(let i=0,a=t.length;i<a;i++){let a=t[i],o=e.dot(a);n=o<n?o:n,r=o>r?o:r}this.min=n,this.max=r}isSeparated(e){return this.min>e.max||e.min>this.max}};Er.prototype.setFromBox=(function(){let e=new T;return function(t,n){let r=n.min,i=n.max,a=1/0,o=-1/0;for(let n=0;n<=1;n++)for(let s=0;s<=1;s++)for(let c=0;c<=1;c++){e.x=r.x*n+i.x*(1-n),e.y=r.y*s+i.y*(1-s),e.z=r.z*c+i.z*(1-c);let l=t.dot(e);a=Math.min(l,a),o=Math.max(l,o)}this.min=a,this.max=o}})();var Dr=(function(){let e=new T,t=new T,n=new T;return function(r,i,a){let o=r.start,s=e,c=i.start,l=t;n.subVectors(o,c),e.subVectors(r.end,r.start),t.subVectors(i.end,i.start);let u=n.dot(l),d=l.dot(s),f=l.dot(l),p=n.dot(s),m=s.dot(s)*f-d*d,h,g;h=m===0?0:(u*d-p*f)/m,g=(u+h*d)/f,a.x=h,a.y=g}})(),Or=(function(){let e=new y,t=new T,n=new T;return function(r,i,a,o){Dr(r,i,e);let s=e.x,c=e.y;if(s>=0&&s<=1&&c>=0&&c<=1){r.at(s,a),i.at(c,o);return}if(s>=0&&s<=1){c<0?i.at(0,o):i.at(1,o),r.closestPointToPoint(o,!0,a);return}if(c>=0&&c<=1){s<0?r.at(0,a):r.at(1,a),i.closestPointToPoint(a,!0,o);return}{let e;e=s<0?r.start:r.end;let l;l=c<0?i.start:i.end;let u=t,d=n;if(r.closestPointToPoint(l,!0,t),i.closestPointToPoint(e,!0,n),u.distanceToSquared(l)<=d.distanceToSquared(e)){a.copy(u),o.copy(l);return}a.copy(e),o.copy(d);return}}})(),kr=(function(){let e=new T,t=new T,n=new vt,r=new Wt;return function(i,a){let{radius:o,center:s}=i,{a:c,b:l,c:u}=a;if(r.start=c,r.end=l,r.closestPointToPoint(s,!0,e).distanceTo(s)<=o||(r.start=c,r.end=u,r.closestPointToPoint(s,!0,e).distanceTo(s)<=o)||(r.start=l,r.end=u,r.closestPointToPoint(s,!0,e).distanceTo(s)<=o))return!0;let d=a.getPlane(n);if(Math.abs(d.distanceToPoint(s))<=o){let e=d.projectPoint(s,t);if(a.containsPoint(e))return!0}return!1}})(),Ar=[`x`,`y`,`z`],jr=1e-15,Mr=jr*jr;function Nr(e){return Math.abs(e)<jr}var Pr=class extends Xt{constructor(...e){super(...e),this.isExtendedTriangle=!0,this.satAxes=[,,,,].fill().map(()=>new T),this.satBounds=[,,,,].fill().map(()=>new Er),this.points=[this.a,this.b,this.c],this.plane=new vt,this.isDegenerateIntoSegment=!1,this.isDegenerateIntoPoint=!1,this.degenerateSegment=new Wt,this.needsUpdate=!0}intersectsSphere(e){return kr(e,this)}update(){let e=this.a,t=this.b,n=this.c,r=this.points,i=this.satAxes,a=this.satBounds,o=i[0],s=a[0];this.getNormal(o),s.setFromPoints(o,r);let c=i[1],l=a[1];c.subVectors(e,t),l.setFromPoints(c,r);let u=i[2],d=a[2];u.subVectors(t,n),d.setFromPoints(u,r);let f=i[3],p=a[3];f.subVectors(n,e),p.setFromPoints(f,r);let m=c.length(),h=u.length(),g=f.length();this.isDegenerateIntoPoint=!1,this.isDegenerateIntoSegment=!1,m<jr?h<jr||g<jr?this.isDegenerateIntoPoint=!0:(this.isDegenerateIntoSegment=!0,this.degenerateSegment.start.copy(e),this.degenerateSegment.end.copy(n)):h<jr?g<jr?this.isDegenerateIntoPoint=!0:(this.isDegenerateIntoSegment=!0,this.degenerateSegment.start.copy(t),this.degenerateSegment.end.copy(e)):g<jr&&(this.isDegenerateIntoSegment=!0,this.degenerateSegment.start.copy(n),this.degenerateSegment.end.copy(t)),this.plane.setFromNormalAndCoplanarPoint(o,e),this.needsUpdate=!1}};Pr.prototype.closestPointToSegment=(function(){let e=new T,t=new T,n=new Wt;return function(r,i=null,a=null){this.needsUpdate&&this.update();let{start:o,end:s}=r,c=this.points,l,u=1/0;if(this.plane.distanceToPoint(o)*this.plane.distanceToPoint(s)<0&&this.plane.intersectLine(r,e)!==null&&this.containsPoint(e))return i&&i.copy(e),a&&a.copy(e),0;for(let o=0;o<3;o++){let s=(o+1)%3;n.start.copy(c[o]),n.end.copy(c[s]),Or(n,r,e,t),l=e.distanceToSquared(t),l<u&&(u=l,i&&i.copy(e),a&&a.copy(t))}return this.closestPointToPoint(o,e),l=o.distanceToSquared(e),l<u&&(u=l,i&&i.copy(e),a&&a.copy(o)),this.closestPointToPoint(s,e),l=s.distanceToSquared(e),l<u&&(u=l,i&&i.copy(e),a&&a.copy(s)),Math.sqrt(u)}})(),Pr.prototype.intersectsTriangle=(function(){let e=new Pr,t=new Er,n=new Er,r=new T,i=new T,a=new T,o=new T,s=new Wt,c=new Wt,l=new T,u=new y,d=new y;function f(e,i,a,s){let c=r;!e.isDegenerateIntoPoint&&!e.isDegenerateIntoSegment?c.copy(e.plane.normal):c.copy(i.plane.normal);let l=e.satBounds,u=e.satAxes;for(let r=1;r<4;r++){let a=l[r],s=u[r];if(t.setFromPoints(s,i.points),a.isSeparated(t)||(o.copy(c).cross(s),t.setFromPoints(o,e.points),n.setFromPoints(o,i.points),t.isSeparated(n)))return!1}let d=i.satBounds,f=i.satAxes;for(let r=1;r<4;r++){let a=d[r],s=f[r];if(t.setFromPoints(s,e.points),a.isSeparated(t)||(o.crossVectors(c,s),t.setFromPoints(o,e.points),n.setFromPoints(o,i.points),t.isSeparated(n)))return!1}return a&&(s||console.warn(`ExtendedTriangle.intersectsTriangle: Triangles are coplanar which does not support an output edge. Setting edge to 0, 0, 0.`),a.start.set(0,0,0),a.end.set(0,0,0)),!0}function p(e,t,n,r,i,a,o,s,c,l,u){let d=o/(o-s);l.x=r+(i-r)*d,u.start.subVectors(t,e).multiplyScalar(d).add(e),d=o/(o-c),l.y=r+(a-r)*d,u.end.subVectors(n,e).multiplyScalar(d).add(e)}function m(e,t,n,r,i,a,o,s,c,l,u){if(i>0)p(e.c,e.a,e.b,r,t,n,c,o,s,l,u);else if(a>0)p(e.b,e.a,e.c,n,t,r,s,o,c,l,u);else if(s*c>0||o!=0)p(e.a,e.b,e.c,t,n,r,o,s,c,l,u);else if(s!=0)p(e.b,e.a,e.c,n,t,r,s,o,c,l,u);else if(c!=0)p(e.c,e.a,e.b,r,t,n,c,o,s,l,u);else return!0;return!1}function h(e,t,n,i){let a=t.degenerateSegment,o=e.plane.distanceToPoint(a.start),s=e.plane.distanceToPoint(a.end);return Nr(o)?Nr(s)?f(e,t,n,i):(n&&(n.start.copy(a.start),n.end.copy(a.start)),e.containsPoint(a.start)):Nr(s)?(n&&(n.start.copy(a.end),n.end.copy(a.end)),e.containsPoint(a.end)):e.plane.intersectLine(a,r)!=null&&(n&&(n.start.copy(r),n.end.copy(r)),e.containsPoint(r))}function g(e,t,n){let r=t.a;return Nr(e.plane.distanceToPoint(r))&&e.containsPoint(r)?(n&&(n.start.copy(r),n.end.copy(r)),!0):!1}function _(e,t,n){let i=e.degenerateSegment,a=t.a;return i.closestPointToPoint(a,!0,r),a.distanceToSquared(r)<Mr&&(n&&(n.start.copy(a),n.end.copy(a)),!0)}function v(e,t,n,o){if(e.isDegenerateIntoSegment){if(t.isDegenerateIntoSegment){let o=e.degenerateSegment,s=t.degenerateSegment,c=i,l=a;o.delta(c),s.delta(l);let u=r.subVectors(s.start,o.start),d=c.x*l.y-c.y*l.x;if(Nr(d))return!1;let f=(u.x*l.y-u.y*l.x)/d,p=-(c.x*u.y-c.y*u.x)/d;return f<0||f>1||p<0||p>1?!1:Nr(o.start.z+c.z*f-(s.start.z+l.z*p))?(n&&(n.start.copy(o.start).addScaledVector(c,f),n.end.copy(o.start).addScaledVector(c,f)),!0):!1}return t.isDegenerateIntoPoint?_(e,t,n):h(t,e,n,o)}if(e.isDegenerateIntoPoint)return t.isDegenerateIntoPoint?t.a.distanceToSquared(e.a)<Mr&&(n&&(n.start.copy(e.a),n.end.copy(e.a)),!0):t.isDegenerateIntoSegment?_(t,e,n):g(t,e,n);if(t.isDegenerateIntoPoint)return g(e,t,n);if(t.isDegenerateIntoSegment)return h(e,t,n,o)}return function(t,n=null,r=!1){this.needsUpdate&&this.update(),t.isExtendedTriangle?t.needsUpdate&&t.update():(e.copy(t),e.update(),t=e);let o=v(this,t,n,r);if(o!==void 0)return o;let p=this.plane,h=t.plane,g=h.distanceToPoint(this.a),_=h.distanceToPoint(this.b),y=h.distanceToPoint(this.c);Nr(g)&&(g=0),Nr(_)&&(_=0),Nr(y)&&(y=0);let b=g*_,x=g*y;if(b>0&&x>0)return!1;let S=p.distanceToPoint(t.a),C=p.distanceToPoint(t.b),w=p.distanceToPoint(t.c);Nr(S)&&(S=0),Nr(C)&&(C=0),Nr(w)&&(w=0);let ee=S*C,te=S*w;if(ee>0&&te>0)return!1;i.copy(p.normal),a.copy(h.normal);let ne=i.cross(a),T=0,re=Math.abs(ne.x),ie=Math.abs(ne.y);ie>re&&(re=ie,T=1),Math.abs(ne.z)>re&&(T=2);let ae=Ar[T],E=this.a[ae],oe=this.b[ae],se=this.c[ae],ce=t.a[ae],le=t.b[ae],ue=t.c[ae];if(m(this,E,oe,se,b,x,g,_,y,u,s)||m(t,ce,le,ue,ee,te,S,C,w,d,c))return f(this,t,n,r);if(u.y<u.x){let e=u.y;u.y=u.x,u.x=e,l.copy(s.start),s.start.copy(s.end),s.end.copy(l)}if(d.y<d.x){let e=d.y;d.y=d.x,d.x=e,l.copy(c.start),c.start.copy(c.end),c.end.copy(l)}return u.y<d.x||d.y<u.x?!1:(n&&(d.x>u.x?n.start.copy(c.start):n.start.copy(s.start),d.y<u.y?n.end.copy(c.end):n.end.copy(s.end)),!0)}})(),Pr.prototype.distanceToPoint=(function(){let e=new T;return function(t){return this.closestPointToPoint(t,e),t.distanceTo(e)}})(),Pr.prototype.distanceToTriangle=(function(){let e=new T,t=new T,n=[`a`,`b`,`c`],r=new Wt,i=new Wt;return function(a,o=null,s=null){let c=o||s?r:null;if(this.intersectsTriangle(a,c,!0))return(o||s)&&(o&&c.getCenter(o),s&&c.getCenter(s)),0;let l=1/0;for(let t=0;t<3;t++){let r,i=n[t],c=a[i];this.closestPointToPoint(c,e),r=c.distanceToSquared(e),r<l&&(l=r,o&&o.copy(e),s&&s.copy(c));let u=this[i];a.closestPointToPoint(u,e),r=u.distanceToSquared(e),r<l&&(l=r,o&&o.copy(u),s&&s.copy(e))}for(let c=0;c<3;c++){let u=n[c],d=n[(c+1)%3];r.set(this[u],this[d]);for(let c=0;c<3;c++){let u=n[c],d=n[(c+1)%3];i.set(a[u],a[d]),Or(r,i,e,t);let f=e.distanceToSquared(t);f<l&&(l=f,o&&o.copy(e),s&&s.copy(t))}}return Math.sqrt(l)}})();var U=class{constructor(e,t,n){this.isOrientedBox=!0,this.min=new T,this.max=new T,this.matrix=new E,this.invMatrix=new E,this.points=Array(8).fill().map(()=>new T),this.satAxes=[,,,].fill().map(()=>new T),this.satBounds=[,,,].fill().map(()=>new Er),this.alignedSatBounds=[,,,].fill().map(()=>new Er),this.needsUpdate=!1,e&&this.min.copy(e),t&&this.max.copy(t),n&&this.matrix.copy(n)}set(e,t,n){this.min.copy(e),this.max.copy(t),this.matrix.copy(n),this.needsUpdate=!0}copy(e){this.min.copy(e.min),this.max.copy(e.max),this.matrix.copy(e.matrix),this.needsUpdate=!0}};U.prototype.update=(function(){return function(){let e=this.matrix,t=this.min,n=this.max,r=this.points;for(let i=0;i<=1;i++)for(let a=0;a<=1;a++)for(let o=0;o<=1;o++){let s=r[1*i|2*a|4*o];s.x=i?n.x:t.x,s.y=a?n.y:t.y,s.z=o?n.z:t.z,s.applyMatrix4(e)}let i=this.satBounds,a=this.satAxes,o=r[0];for(let e=0;e<3;e++){let t=a[e],n=i[e],s=r[1<<e];t.subVectors(o,s),n.setFromPoints(t,r)}let s=this.alignedSatBounds;s[0].setFromPointsField(r,`x`),s[1].setFromPointsField(r,`y`),s[2].setFromPointsField(r,`z`),this.invMatrix.copy(this.matrix).invert(),this.needsUpdate=!1}})(),U.prototype.intersectsBox=(function(){let e=new Er;return function(t){this.needsUpdate&&this.update();let n=t.min,r=t.max,i=this.satBounds,a=this.satAxes,o=this.alignedSatBounds;if(e.min=n.x,e.max=r.x,o[0].isSeparated(e)||(e.min=n.y,e.max=r.y,o[1].isSeparated(e))||(e.min=n.z,e.max=r.z,o[2].isSeparated(e)))return!1;for(let n=0;n<3;n++){let r=a[n],o=i[n];if(e.setFromBox(r,t),o.isSeparated(e))return!1}return!0}})(),U.prototype.intersectsTriangle=(function(){let e=new Pr,t=[,,,],n=new Er,r=new Er,i=new T;return function(a){this.needsUpdate&&this.update(),a.isExtendedTriangle?a.needsUpdate&&a.update():(e.copy(a),e.update(),a=e);let o=this.satBounds,s=this.satAxes;t[0]=a.a,t[1]=a.b,t[2]=a.c;for(let e=0;e<3;e++){let r=o[e],i=s[e];if(n.setFromPoints(i,t),r.isSeparated(n))return!1}let c=a.satBounds,l=a.satAxes,u=this.points;for(let e=0;e<3;e++){let t=c[e],r=l[e];if(n.setFromPoints(r,u),t.isSeparated(n))return!1}for(let e=0;e<3;e++){let a=s[e];for(let e=0;e<4;e++){let o=l[e];if(i.crossVectors(a,o),n.setFromPoints(i,t),r.setFromPoints(i,u),n.isSeparated(r))return!1}}return!0}})(),U.prototype.closestPointToPoint=(function(){return function(e,t){return this.needsUpdate&&this.update(),t.copy(e).applyMatrix4(this.invMatrix).clamp(this.min,this.max).applyMatrix4(this.matrix),t}})(),U.prototype.distanceToPoint=(function(){let e=new T;return function(t){return this.closestPointToPoint(t,e),t.distanceTo(e)}})(),U.prototype.distanceToBox=(function(){let e=[`x`,`y`,`z`],t=Array(12).fill().map(()=>new Wt),n=Array(12).fill().map(()=>new Wt),r=new T,i=new T;return function(a,o=0,s=null,c=null){if(this.needsUpdate&&this.update(),this.intersectsBox(a))return(s||c)&&(a.getCenter(i),this.closestPointToPoint(i,r),a.clampPoint(r,i),s&&s.copy(r),c&&c.copy(i)),0;let l=o*o,u=a.min,d=a.max,f=this.points,p=1/0;for(let e=0;e<8;e++){let t=f[e];i.copy(t).clamp(u,d);let n=t.distanceToSquared(i);if(n<p&&(p=n,s&&s.copy(t),c&&c.copy(i),n<l))return Math.sqrt(n)}let m=0;for(let r=0;r<3;r++)for(let i=0;i<=1;i++)for(let a=0;a<=1;a++){let o=(r+1)%3,s=(r+2)%3,c=i<<o|a<<s,l=1<<r|i<<o|a<<s,p=f[c],h=f[l];t[m].set(p,h);let g=e[r],_=e[o],v=e[s],y=n[m],b=y.start,x=y.end;b[g]=u[g],b[_]=i?u[_]:d[_],b[v]=a?u[v]:d[v],x[g]=d[g],x[_]=i?u[_]:d[_],x[v]=a?u[v]:d[v],m++}for(let e=0;e<=1;e++)for(let t=0;t<=1;t++)for(let n=0;n<=1;n++){i.x=e?d.x:u.x,i.y=t?d.y:u.y,i.z=n?d.z:u.z,this.closestPointToPoint(i,r);let a=i.distanceToSquared(r);if(a<p&&(p=a,s&&s.copy(r),c&&c.copy(i),a<l))return Math.sqrt(a)}for(let e=0;e<12;e++){let a=t[e];for(let e=0;e<12;e++){let t=n[e];Or(a,t,r,i);let o=r.distanceToSquared(i);if(o<p&&(p=o,s&&s.copy(r),c&&c.copy(i),o<l))return Math.sqrt(o)}}return Math.sqrt(p)}})();var Fr=new class extends Gn{constructor(){super(()=>new Pr)}},Ir=new T,Lr=new T;function Rr(e,t,n={},r=0,i=1/0){let a=r*r,o=i*i,s=1/0,c=null;if(e.shapecast({boundsTraverseOrder:e=>(Ir.copy(t).clamp(e.min,e.max),Ir.distanceToSquared(t)),intersectsBounds:(e,t,n)=>n<s&&n<o,intersectsTriangle:(e,n)=>{e.closestPointToPoint(t,Ir);let r=t.distanceToSquared(Ir);return r<s&&(Lr.copy(Ir),s=r,c=n),r<a}}),s===1/0)return null;let l=Math.sqrt(s);return n.point?n.point.copy(Lr):n.point=Lr.clone(),n.distance=l,n.faceIndex=c,n}var zr=!0,Br=new T,Vr=new T,Hr=new T,Ur=new y,Wr=new y,Gr=new y,Kr=new T,qr=new T,Jr=new T,Yr=new T;function Xr(e,t,n,r,i,a,o,s){let c;if(c=a===1?e.intersectTriangle(r,n,t,!0,i):e.intersectTriangle(t,n,r,a!==2,i),c===null)return null;let l=e.origin.distanceTo(i);return l<o||l>s?null:{distance:l,point:i.clone()}}function Zr(e,t,n,r,i,a,o,s,c,l,u){Br.fromBufferAttribute(t,a),Vr.fromBufferAttribute(t,o),Hr.fromBufferAttribute(t,s);let d=Xr(e,Br,Vr,Hr,Yr,c,l,u);if(d){if(r){Ur.fromBufferAttribute(r,a),Wr.fromBufferAttribute(r,o),Gr.fromBufferAttribute(r,s),d.uv=new y;let e=Xt.getInterpolation(Yr,Br,Vr,Hr,Ur,Wr,Gr,d.uv);zr||(d.uv=e)}if(i){Ur.fromBufferAttribute(i,a),Wr.fromBufferAttribute(i,o),Gr.fromBufferAttribute(i,s),d.uv1=new y;let e=Xt.getInterpolation(Yr,Br,Vr,Hr,Ur,Wr,Gr,d.uv1);zr||(d.uv1=e)}if(n){Kr.fromBufferAttribute(n,a),qr.fromBufferAttribute(n,o),Jr.fromBufferAttribute(n,s),d.normal=new T;let t=Xt.getInterpolation(Yr,Br,Vr,Hr,Kr,qr,Jr,d.normal);d.normal.dot(e.direction)>0&&d.normal.multiplyScalar(-1),zr||(d.normal=t)}let t={a,b:o,c:s,normal:new T,materialIndex:0};if(Xt.getNormal(Br,Vr,Hr,t.normal),d.face=t,d.faceIndex=a,zr){let e=new T;Xt.getBarycoord(Yr,Br,Vr,Hr,e),d.barycoord=e}}return d}function Qr(e){return e&&e.isMaterial?e.side:e}function $r(e,t,n,r,i,a,o){let s=r*3,c=s+0,l=s+1,u=s+2,{index:d,groups:f}=e;e.index&&(c=d.getX(c),l=d.getX(l),u=d.getX(u));let{position:p,normal:m,uv:h,uv1:g}=e.attributes;if(Array.isArray(t)){let e=r*3;for(let s=0,d=f.length;s<d;s++){let{start:d,count:_,materialIndex:v}=f[s];if(e>=d&&e<d+_){let e=Qr(t[v]),s=Zr(n,p,m,h,g,c,l,u,e,a,o);if(s){if(s.faceIndex=r,s.face.materialIndex=v,i)i.push(s);else return s}}}}else{let e=Qr(t),s=Zr(n,p,m,h,g,c,l,u,e,a,o);if(s){if(s.faceIndex=r,s.face.materialIndex=0,i)i.push(s);else return s}}return null}function W(e,t,n,r){let i=e.a,a=e.b,o=e.c,s=t,c=t+1,l=t+2;n&&(s=n.getX(s),c=n.getX(c),l=n.getX(l)),i.x=r.getX(s),i.y=r.getY(s),i.z=r.getZ(s),a.x=r.getX(c),a.y=r.getY(c),a.z=r.getZ(c),o.x=r.getX(l),o.y=r.getY(l),o.z=r.getZ(l)}function ei(e,t,n,r,i,a,o,s){let{geometry:c,_indirectBuffer:l}=e;for(let e=r,l=r+i;e<l;e++)$r(c,t,n,e,a,o,s)}function ti(e,t,n,r,i,a,o){let{geometry:s,_indirectBuffer:c}=e,l=1/0,u=null;for(let e=r,c=r+i;e<c;e++){let r;r=$r(s,t,n,e,null,a,o),r&&r.distance<l&&(u=r,l=r.distance)}return u}function ni(e,t,n,r,i,a,o){let{geometry:s}=n,{index:c}=s,l=s.attributes.position;for(let n=e,s=t+e;n<s;n++){let e;if(e=n,W(o,e*3,c,l),o.needsUpdate=!0,r(o,e,i,a))return!0}return!1}function ri(e,t=null){t&&Array.isArray(t)&&(t=new Set(t));let n=e.geometry,r=n.index?n.index.array:null,i=n.attributes.position,a,o,s,c,l=0,u=e._roots;for(let e=0,t=u.length;e<t;e++)a=u[e],o=new Uint32Array(a),s=new Uint16Array(a),c=new Float32Array(a),d(0,l),l+=a.byteLength;function d(e,n,a=!1){let l=e*2;if(I(l,s)){let t=L(e,o),n=R(l,s),a=1/0,u=1/0,d=1/0,f=-1/0,p=-1/0,m=-1/0;for(let e=3*t,o=3*(t+n);e<o;e++){let t=r[e],n=i.getX(t),o=i.getY(t),s=i.getZ(t);n<a&&(a=n),n>f&&(f=n),o<u&&(u=o),o>p&&(p=o),s<d&&(d=s),s>m&&(m=s)}return c[e+0]!==a||c[e+1]!==u||c[e+2]!==d||c[e+3]!==f||c[e+4]!==p||c[e+5]!==m?(c[e+0]=a,c[e+1]=u,c[e+2]=d,c[e+3]=f,c[e+4]=p,c[e+5]=m,!0):!1}{let r=z(e),i=B(e,o),s=a,l=!1,u=!1;if(t){if(!s){let e=r/8+n/32,a=i/8+n/32;l=t.has(e),u=t.has(a),s=!l&&!u}}else l=!0,u=!0;let f=s||l,p=s||u,m=!1;f&&(m=d(r,n,s));let h=!1;p&&(h=d(i,n,s));let g=m||h;if(g)for(let t=0;t<3;t++){let n=r+t,a=i+t,o=c[n],s=c[n+3],l=c[a],u=c[a+3];c[e+t]=o<l?o:l,c[e+t+3]=s>u?s:u}return g}}}function ii(e,t,n,r,i){let a,o,s,c,l,u,d=1/n.direction.x,f=1/n.direction.y,p=1/n.direction.z,m=n.origin.x,h=n.origin.y,g=n.origin.z,_=t[e],v=t[e+3],y=t[e+1],b=t[e+3+1],x=t[e+2],S=t[e+3+2];return d>=0?(a=(_-m)*d,o=(v-m)*d):(a=(v-m)*d,o=(_-m)*d),f>=0?(s=(y-h)*f,c=(b-h)*f):(s=(b-h)*f,c=(y-h)*f),a>c||s>o||((s>a||isNaN(a))&&(a=s),(c<o||isNaN(o))&&(o=c),p>=0?(l=(x-g)*p,u=(S-g)*p):(l=(S-g)*p,u=(x-g)*p),a>u||l>o)?!1:((l>a||a!==a)&&(a=l),(u<o||o!==o)&&(o=u),a<=i&&o>=r)}function ai(e,t,n,r,i,a,o,s){let{geometry:c,_indirectBuffer:l}=e;for(let e=r,u=r+i;e<u;e++)$r(c,t,n,l?l[e]:e,a,o,s)}function oi(e,t,n,r,i,a,o){let{geometry:s,_indirectBuffer:c}=e,l=1/0,u=null;for(let e=r,d=r+i;e<d;e++){let r;r=$r(s,t,n,c?c[e]:e,null,a,o),r&&r.distance<l&&(u=r,l=r.distance)}return u}function si(e,t,n,r,i,a,o){let{geometry:s}=n,{index:c}=s,l=s.attributes.position;for(let s=e,u=t+e;s<u;s++){let e;if(e=n.resolveTriangleIndex(s),W(o,e*3,c,l),o.needsUpdate=!0,r(o,e,i,a))return!0}return!1}function ci(e,t,n,r,i,a,o){H.setBuffer(e._roots[t]),ii(0,H.float32Array,r,a,o)&&li(0,e,n,r,i,a,o),H.clearBuffer()}function li(e,t,n,r,i,a,o){let{float32Array:s,uint16Array:c,uint32Array:l}=H,u=e*2;if(I(u,c))ei(t,n,r,L(e,l),R(u,c),i,a,o);else{let c=z(e);ii(c,s,r,a,o)&&li(c,t,n,r,i,a,o);let u=B(e,l);ii(u,s,r,a,o)&&li(u,t,n,r,i,a,o)}}var ui=[`x`,`y`,`z`];function di(e,t,n,r,i,a){H.setBuffer(e._roots[t]);let o=null;return ii(0,H.float32Array,r,i,a)&&(o=fi(0,e,n,r,i,a)),H.clearBuffer(),o}function fi(e,t,n,r,i,a){let{float32Array:o,uint16Array:s,uint32Array:c}=H,l=e*2;if(I(l,s))return ti(t,n,r,L(e,c),R(l,s),i,a);{let s=wn(e,c),l=ui[s],u=r.direction[l]>=0,d,f;u?(d=z(e),f=B(e,c)):(d=B(e,c),f=z(e));let p=ii(d,o,r,i,a)?fi(d,t,n,r,i,a):null;if(p){let e=p.point[l];if(u?e<=o[f+s]:e>=o[f+s+3])return p}let m=ii(f,o,r,i,a)?fi(f,t,n,r,i,a):null;return p&&m?p.distance<=m.distance?p:m:p||m||null}}var pi=new M,mi=new Pr,hi=new Pr,gi=new E,_i=new U,vi=new U;function yi(e,t,n,r){H.setBuffer(e._roots[t]);let i=bi(0,e,n,r);return H.clearBuffer(),i}function bi(e,t,n,r,i=null){let{float32Array:a,uint16Array:o,uint32Array:s}=H,c=e*2;if(i===null&&(n.boundingBox||n.computeBoundingBox(),_i.set(n.boundingBox.min,n.boundingBox.max,r),i=_i),I(c,o)){let i=t.geometry,l=i.index,u=i.attributes.position,d=n.index,f=n.attributes.position,p=L(e,s),m=R(c,o);if(gi.copy(r).invert(),n.boundsTree)return F(V(e),a,vi),vi.matrix.copy(gi),vi.needsUpdate=!0,n.boundsTree.shapecast({intersectsBounds:e=>vi.intersectsBox(e),intersectsTriangle:e=>{e.a.applyMatrix4(r),e.b.applyMatrix4(r),e.c.applyMatrix4(r),e.needsUpdate=!0;for(let t=p*3,n=(m+p)*3;t<n;t+=3)if(W(hi,t,l,u),hi.needsUpdate=!0,e.intersectsTriangle(hi))return!0;return!1}});{let e=vr(n);for(let t=p*3,n=(m+p)*3;t<n;t+=3){W(mi,t,l,u),mi.a.applyMatrix4(gi),mi.b.applyMatrix4(gi),mi.c.applyMatrix4(gi),mi.needsUpdate=!0;for(let t=0,n=e*3;t<n;t+=3)if(W(hi,t,d,f),hi.needsUpdate=!0,mi.intersectsTriangle(hi))return!0}}}else{let o=z(e),c=B(e,s);return F(V(o),a,pi),!!(i.intersectsBox(pi)&&bi(o,t,n,r,i)||(F(V(c),a,pi),i.intersectsBox(pi)&&bi(c,t,n,r,i)))}}var xi=new E,Si=new U,Ci=new U,wi=new T,Ti=new T,Ei=new T,Di=new T;function Oi(e,t,n,r={},i={},a=0,o=1/0){t.boundingBox||t.computeBoundingBox(),Si.set(t.boundingBox.min,t.boundingBox.max,n),Si.needsUpdate=!0;let s=e.geometry,c=s.attributes.position,l=s.index,u=t.attributes.position,d=t.index,f=Fr.getPrimitive(),p=Fr.getPrimitive(),m=wi,h=Ti,g=null,_=null;i&&(g=Ei,_=Di);let v=1/0,y=null,b=null;return xi.copy(n).invert(),Ci.matrix.copy(xi),e.shapecast({boundsTraverseOrder:e=>Si.distanceToBox(e),intersectsBounds:(e,t,n)=>n<v&&n<o&&(t&&(Ci.min.copy(e.min),Ci.max.copy(e.max),Ci.needsUpdate=!0),!0),intersectsRange:(e,r)=>{if(t.boundsTree)return t.boundsTree.shapecast({boundsTraverseOrder:e=>Ci.distanceToBox(e),intersectsBounds:(e,t,n)=>n<v&&n<o,intersectsRange:(t,i)=>{for(let o=t,s=t+i;o<s;o++){W(p,3*o,d,u),p.a.applyMatrix4(n),p.b.applyMatrix4(n),p.c.applyMatrix4(n),p.needsUpdate=!0;for(let t=e,n=e+r;t<n;t++){W(f,3*t,l,c),f.needsUpdate=!0;let e=f.distanceToTriangle(p,m,g);if(e<v&&(h.copy(m),_&&_.copy(g),v=e,y=t,b=o),e<a)return!0}}}});{let i=vr(t);for(let t=0,o=i;t<o;t++){W(p,3*t,d,u),p.a.applyMatrix4(n),p.b.applyMatrix4(n),p.c.applyMatrix4(n),p.needsUpdate=!0;for(let n=e,i=e+r;n<i;n++){W(f,3*n,l,c),f.needsUpdate=!0;let e=f.distanceToTriangle(p,m,g);if(e<v&&(h.copy(m),_&&_.copy(g),v=e,y=n,b=t),e<a)return!0}}}}}),Fr.releasePrimitive(f),Fr.releasePrimitive(p),v===1/0?null:(r.point?r.point.copy(h):r.point=h.clone(),r.distance=v,r.faceIndex=y,i&&(i.point?i.point.copy(_):i.point=_.clone(),i.point.applyMatrix4(xi),h.applyMatrix4(xi),i.distance=h.sub(i.point).length(),i.faceIndex=b),r)}function ki(e,t=null){t&&Array.isArray(t)&&(t=new Set(t));let n=e.geometry,r=n.index?n.index.array:null,i=n.attributes.position,a,o,s,c,l=0,u=e._roots;for(let e=0,t=u.length;e<t;e++)a=u[e],o=new Uint32Array(a),s=new Uint16Array(a),c=new Float32Array(a),d(0,l),l+=a.byteLength;function d(n,a,l=!1){let u=n*2;if(I(u,s)){let t=L(n,o),a=R(u,s),l=1/0,d=1/0,f=1/0,p=-1/0,m=-1/0,h=-1/0;for(let n=t,o=t+a;n<o;n++){let t=3*e.resolveTriangleIndex(n);for(let e=0;e<3;e++){let n=t+e;n=r?r[n]:n;let a=i.getX(n),o=i.getY(n),s=i.getZ(n);a<l&&(l=a),a>p&&(p=a),o<d&&(d=o),o>m&&(m=o),s<f&&(f=s),s>h&&(h=s)}}return c[n+0]!==l||c[n+1]!==d||c[n+2]!==f||c[n+3]!==p||c[n+4]!==m||c[n+5]!==h?(c[n+0]=l,c[n+1]=d,c[n+2]=f,c[n+3]=p,c[n+4]=m,c[n+5]=h,!0):!1}{let e=z(n),r=B(n,o),i=l,s=!1,u=!1;if(t){if(!i){let n=e/8+a/32,o=r/8+a/32;s=t.has(n),u=t.has(o),i=!s&&!u}}else s=!0,u=!0;let f=i||s,p=i||u,m=!1;f&&(m=d(e,a,i));let h=!1;p&&(h=d(r,a,i));let g=m||h;if(g)for(let t=0;t<3;t++){let i=e+t,a=r+t,o=c[i],s=c[i+3],l=c[a],u=c[a+3];c[n+t]=o<l?o:l,c[n+t+3]=s>u?s:u}return g}}}function Ai(e,t,n,r,i,a,o){H.setBuffer(e._roots[t]),ii(0,H.float32Array,r,a,o)&&ji(0,e,n,r,i,a,o),H.clearBuffer()}function ji(e,t,n,r,i,a,o){let{float32Array:s,uint16Array:c,uint32Array:l}=H,u=e*2;if(I(u,c))ai(t,n,r,L(e,l),R(u,c),i,a,o);else{let c=z(e);ii(c,s,r,a,o)&&ji(c,t,n,r,i,a,o);let u=B(e,l);ii(u,s,r,a,o)&&ji(u,t,n,r,i,a,o)}}var Mi=[`x`,`y`,`z`];function Ni(e,t,n,r,i,a){H.setBuffer(e._roots[t]);let o=null;return ii(0,H.float32Array,r,i,a)&&(o=Pi(0,e,n,r,i,a)),H.clearBuffer(),o}function Pi(e,t,n,r,i,a){let{float32Array:o,uint16Array:s,uint32Array:c}=H,l=e*2;if(I(l,s))return oi(t,n,r,L(e,c),R(l,s),i,a);{let s=wn(e,c),l=Mi[s],u=r.direction[l]>=0,d,f;u?(d=z(e),f=B(e,c)):(d=B(e,c),f=z(e));let p=ii(d,o,r,i,a)?Pi(d,t,n,r,i,a):null;if(p){let e=p.point[l];if(u?e<=o[f+s]:e>=o[f+s+3])return p}let m=ii(f,o,r,i,a)?Pi(f,t,n,r,i,a):null;return p&&m?p.distance<=m.distance?p:m:p||m||null}}var Fi=new M,Ii=new Pr,Li=new Pr,Ri=new E,zi=new U,Bi=new U;function Vi(e,t,n,r){H.setBuffer(e._roots[t]);let i=Hi(0,e,n,r);return H.clearBuffer(),i}function Hi(e,t,n,r,i=null){let{float32Array:a,uint16Array:o,uint32Array:s}=H,c=e*2;if(i===null&&(n.boundingBox||n.computeBoundingBox(),zi.set(n.boundingBox.min,n.boundingBox.max,r),i=zi),I(c,o)){let i=t.geometry,l=i.index,u=i.attributes.position,d=n.index,f=n.attributes.position,p=L(e,s),m=R(c,o);if(Ri.copy(r).invert(),n.boundsTree)return F(V(e),a,Bi),Bi.matrix.copy(Ri),Bi.needsUpdate=!0,n.boundsTree.shapecast({intersectsBounds:e=>Bi.intersectsBox(e),intersectsTriangle:e=>{e.a.applyMatrix4(r),e.b.applyMatrix4(r),e.c.applyMatrix4(r),e.needsUpdate=!0;for(let n=p,r=m+p;n<r;n++)if(W(Li,3*t.resolveTriangleIndex(n),l,u),Li.needsUpdate=!0,e.intersectsTriangle(Li))return!0;return!1}});{let e=vr(n);for(let n=p,r=m+p;n<r;n++){W(Ii,3*t.resolveTriangleIndex(n),l,u),Ii.a.applyMatrix4(Ri),Ii.b.applyMatrix4(Ri),Ii.c.applyMatrix4(Ri),Ii.needsUpdate=!0;for(let t=0,n=e*3;t<n;t+=3)if(W(Li,t,d,f),Li.needsUpdate=!0,Ii.intersectsTriangle(Li))return!0}}}else{let o=z(e),c=B(e,s);return F(V(o),a,Fi),!!(i.intersectsBox(Fi)&&Hi(o,t,n,r,i)||(F(V(c),a,Fi),i.intersectsBox(Fi)&&Hi(c,t,n,r,i)))}}var Ui=new E,Wi=new U,Gi=new U,Ki=new T,qi=new T,Ji=new T,Yi=new T;function Xi(e,t,n,r={},i={},a=0,o=1/0){t.boundingBox||t.computeBoundingBox(),Wi.set(t.boundingBox.min,t.boundingBox.max,n),Wi.needsUpdate=!0;let s=e.geometry,c=s.attributes.position,l=s.index,u=t.attributes.position,d=t.index,f=Fr.getPrimitive(),p=Fr.getPrimitive(),m=Ki,h=qi,g=null,_=null;i&&(g=Ji,_=Yi);let v=1/0,y=null,b=null;return Ui.copy(n).invert(),Gi.matrix.copy(Ui),e.shapecast({boundsTraverseOrder:e=>Wi.distanceToBox(e),intersectsBounds:(e,t,n)=>n<v&&n<o&&(t&&(Gi.min.copy(e.min),Gi.max.copy(e.max),Gi.needsUpdate=!0),!0),intersectsRange:(r,i)=>{if(t.boundsTree){let s=t.boundsTree;return s.shapecast({boundsTraverseOrder:e=>Gi.distanceToBox(e),intersectsBounds:(e,t,n)=>n<v&&n<o,intersectsRange:(t,o)=>{for(let x=t,S=t+o;x<S;x++){let t=s.resolveTriangleIndex(x);W(p,3*t,d,u),p.a.applyMatrix4(n),p.b.applyMatrix4(n),p.c.applyMatrix4(n),p.needsUpdate=!0;for(let t=r,n=r+i;t<n;t++){let n=e.resolveTriangleIndex(t);W(f,3*n,l,c),f.needsUpdate=!0;let r=f.distanceToTriangle(p,m,g);if(r<v&&(h.copy(m),_&&_.copy(g),v=r,y=t,b=x),r<a)return!0}}}})}{let o=vr(t);for(let t=0,s=o;t<s;t++){W(p,3*t,d,u),p.a.applyMatrix4(n),p.b.applyMatrix4(n),p.c.applyMatrix4(n),p.needsUpdate=!0;for(let n=r,o=r+i;n<o;n++){let r=e.resolveTriangleIndex(n);W(f,3*r,l,c),f.needsUpdate=!0;let i=f.distanceToTriangle(p,m,g);if(i<v&&(h.copy(m),_&&_.copy(g),v=i,y=n,b=t),i<a)return!0}}}}}),Fr.releasePrimitive(f),Fr.releasePrimitive(p),v===1/0?null:(r.point?r.point.copy(h):r.point=h.clone(),r.distance=v,r.faceIndex=y,i&&(i.point?i.point.copy(_):i.point=_.clone(),i.point.applyMatrix4(Ui),h.applyMatrix4(Ui),i.distance=h.sub(i.point).length(),i.faceIndex=b),r)}function Zi(e,t,n){return e===null?null:(e.point.applyMatrix4(t.matrixWorld),e.distance=e.point.distanceTo(n.ray.origin),e.object=t,e)}var Qi=new U,$i=new ct,ea=new T,ta=new E,na=new T,ra=[`getX`,`getY`,`getZ`],ia=class e extends Tr{static serialize(e,t={}){t={cloneBuffers:!0,...t};let n=e.geometry,r=e._roots,i=e._indirectBuffer,a=n.getIndex(),o={version:1,roots:null,index:null,indirectBuffer:null};return t.cloneBuffers?(o.roots=r.map(e=>e.slice()),o.index=a?a.array.slice():null,o.indirectBuffer=i?i.slice():null):(o.roots=r,o.index=a?a.array:null,o.indirectBuffer=i),o}static deserialize(t,n,r={}){r={setIndex:!0,indirect:!!t.indirectBuffer,...r};let{index:i,roots:a,indirectBuffer:o}=t;t.version||(console.warn(`MeshBVH.deserialize: Serialization format has been changed and will be fixed up. It is recommended to regenerate any stored serialized data.`),c(a));let s=new e(n,{...r,[yn]:!0});if(s._roots=a,s._indirectBuffer=o||null,r.setIndex){let e=n.getIndex();if(e===null){let e=new yt(t.index,1,!1);n.setIndex(e)}else e.array!==i&&(e.array.set(i),e.needsUpdate=!0)}return s;function c(e){for(let t=0;t<e.length;t++){let n=e[t],r=new Uint32Array(n),i=new Uint16Array(n);for(let e=0,t=n.byteLength/32;e<t;e++){let t=8*e;I(2*t,i)||(r[t+6]=r[t+6]/8-e)}}}}get primitiveStride(){return 3}get resolveTriangleIndex(){return this.resolvePrimitiveIndex}shiftTriangleOffsets(e){return super.shiftPrimitiveOffsets(e)}writePrimitiveBounds(e,t,n){let r=this.geometry,i=this._indirectBuffer,a=r.attributes.position,o=r.index?r.index.array:null,s=(i?i[e]:e)*3,c=s+0,l=s+1,u=s+2;o&&(c=o[c],l=o[l],u=o[u]);for(let e=0;e<3;e++){let r=a[ra[e]](c),i=a[ra[e]](l),o=a[ra[e]](u),s=r;i<s&&(s=i),o<s&&(s=o);let d=r;i>d&&(d=i),o>d&&(d=o),t[n+e]=s,t[n+e+3]=d}return t}computePrimitiveBounds(e,t,n){let r=this.geometry,i=this._indirectBuffer,a=r.attributes.position,o=r.index?r.index.array:null,s=a.normalized;if(e<0||t+e-n.offset>n.length/6)throw Error(`MeshBVH: compute triangle bounds range is invalid.`);let c=a.array,l=a.offset||0,u=3;a.isInterleavedBufferAttribute&&(u=a.data.stride);let d=[`getX`,`getY`,`getZ`],f=n.offset;for(let r=e,p=e+t;r<p;r++){let e=(i?i[r]:r)*3,t=(r-f)*6,p=e+0,m=e+1,h=e+2;o&&(p=o[p],m=o[m],h=o[h]),s||(p=p*u+l,m=m*u+l,h=h*u+l);for(let e=0;e<3;e++){let r,i,o;s?(r=a[d[e]](p),i=a[d[e]](m),o=a[d[e]](h)):(r=c[p+e],i=c[m+e],o=c[h+e]);let l=r;i<l&&(l=i),o<l&&(l=o);let u=r;i>u&&(u=i),o>u&&(u=o);let f=(u-l)/2,g=e*2;n[t+g+0]=l+f,n[t+g+1]=f+(Math.abs(l)+f)*vn}}return n}raycastObject3D(e,t,n=[]){let{material:r}=e;if(r===void 0)return;ta.copy(e.matrixWorld).invert(),$i.copy(t.ray).applyMatrix4(ta),na.setFromMatrixScale(e.matrixWorld),ea.copy($i.direction).multiply(na);let i=ea.length(),a=t.near/i,o=t.far/i;if(t.firstHitOnly===!0){let i=this.raycastFirst($i,r,a,o);i=Zi(i,e,t),i&&n.push(i)}else{let i=this.raycast($i,r,a,o);for(let r=0,a=i.length;r<a;r++){let a=Zi(i[r],e,t);a&&n.push(a)}}return n}refit(e=null){return(this.indirect?ki:ri)(this,e)}raycast(e,t=0,n=0,r=1/0){let i=this._roots,a=[],o=this.indirect?Ai:ci;for(let s=0,c=i.length;s<c;s++)o(this,s,t,e,a,n,r);return a}raycastFirst(e,t=0,n=0,r=1/0){let i=this._roots,a=null,o=this.indirect?Ni:di;for(let s=0,c=i.length;s<c;s++){let i=o(this,s,t,e,n,r);i!=null&&(a==null||i.distance<a.distance)&&(a=i)}return a}intersectsGeometry(e,t){let n=!1,r=this._roots,i=this.indirect?Vi:yi;for(let a=0,o=r.length;a<o&&(n=i(this,a,e,t),!n);a++);return n}shapecast(e){let t=Fr.getPrimitive(),n=super.shapecast({...e,intersectsPrimitive:e.intersectsTriangle,scratchPrimitive:t,iterate:this.indirect?si:ni});return Fr.releasePrimitive(t),n}bvhcast(t,n,r){let{intersectsRanges:i,intersectsTriangles:a}=r,o=Fr.getPrimitive(),s=this.geometry.index,c=this.geometry.attributes.position,l=Fr.getPrimitive(),u=t.geometry.index,d=t.geometry.attributes.position;if(a){if(!(t instanceof e))throw Error(`MeshBVH: "intersectsTriangles" callback can only be used with another MeshBVH.`);let r=(e,r,i,f,p,m,h,g)=>{for(let _=i,v=i+f;_<v;_++){let i=t.resolveTriangleIndex(_);W(l,i*3,u,d),l.a.applyMatrix4(n),l.b.applyMatrix4(n),l.c.applyMatrix4(n),l.needsUpdate=!0;for(let t=e,n=e+r;t<n;t++){let e=this.resolveTriangleIndex(t);if(W(o,e*3,s,c),o.needsUpdate=!0,a(o,l,e,i,p,m,h,g))return!0}}return!1};if(i){let e=i;i=function(t,n,i,a,o,s,c,l){return e(t,n,i,a,o,s,c,l)?!0:r(t,n,i,a,o,s,c,l)}}else i=r}return super.bvhcast(t,n,{intersectsRanges:i})}intersectsBox(e,t){return Qi.set(e.min,e.max,t),Qi.needsUpdate=!0,this.shapecast({intersectsBounds:e=>Qi.intersectsBox(e),intersectsTriangle:e=>Qi.intersectsTriangle(e)})}intersectsSphere(e){return this.shapecast({intersectsBounds:t=>e.intersectsBox(t),intersectsTriangle:t=>t.intersectsSphere(e)})}closestPointToGeometry(e,t,n={},r={},i=0,a=1/0){return(this.indirect?Xi:Oi)(this,e,t,n,r,i,a)}closestPointToPoint(e,t={},n=0,r=1/0){return Rr(this,e,t,n,r)}};function aa(e,t){if(e.isInstancedMesh)for(let n=0,r=e.count;n<r;n++)t(n);else if(e.isBatchedMesh){let{instanceCount:n,maxInstanceCount:r}=e,i=0;for(let a=0;a<r&&i<n;a++)oa(e,a)&&(t(a),i++)}else t(0)}function oa(e,t){try{return e.getVisibleAt(t),!0}catch{return!1}}var sa=new T,ca=new T,la=new T,ua=new ct,da=new E,fa=new T,pa=new T,ma=[`x`,`y`,`z`],ha=!0,ga=new y,_a=new y,va=new y,ya=new T,ba=new T,xa=new T,Sa=class extends Tr{get primitiveStride(){return 3}constructor(e,t={}){if(!e.isMesh)throw Error(`SkinnedMeshBVH: First argument must be a Mesh.`);super(e.geometry,{...t,[yn]:!0}),this.mesh=e,t[yn]||this.init(t)}writePrimitiveBounds(e,t,n){let{mesh:r,geometry:i}=this,a=this._indirectBuffer,o=i.index?i.index.array:null,s=(a?a[e]:e)*3,c=s+0,l=s+1,u=s+2;o&&(c=o[c],l=o[l],u=o[u]),r.getVertexPosition(c,sa),r.getVertexPosition(l,ca),r.getVertexPosition(u,la);for(let e=0;e<3;e++){let r=ma[e],i=sa[r],a=ca[r],o=la[r],s=i;a<s&&(s=a),o<s&&(s=o);let c=i;a>c&&(c=a),o>c&&(c=o),t[n+e]=s,t[n+e+3]=c}return t}shapecast(e){let t=new Pr;return super.shapecast({...e,intersectsPrimitive:e.intersectsTriangle,scratchPrimitive:t,iterate:Ca})}raycastObject3D(e,t,n=[]){let{material:r}=e;if(r===void 0)return;let{matrixWorld:i}=e,{firstHitOnly:a}=t;da.copy(i).invert(),ua.copy(t.ray).applyMatrix4(da);let o=null,s=1/0;return this.shapecast({boundsTraverseOrder:e=>e.distanceToPoint(ua.origin),intersectsBounds:e=>{if(a){if(!ua.intersectBox(e,pa))return 0;let n;return e.containsPoint(ua.origin)?n=0:(pa.applyMatrix4(i),n=t.ray.origin.distanceTo(pa)),+(n<s)}return+!!ua.intersectsBox(e)},intersectsTriangle:(c,l)=>{let u=null;if(u=r.side===0?ua.intersectTriangle(c.a,c.b,c.c,!0,fa):r.side===1?ua.intersectTriangle(c.c,c.b,c.a,!0,fa):ua.intersectTriangle(c.a,c.b,c.c,!1,fa),!u)return;u=u.clone().applyMatrix4(i);let d=t.ray.origin.distanceTo(u);if(d>=t.near&&d<=t.far){if(a&&d>=s)return;let{geometry:t}=this,{index:r}=t,i=this.resolvePrimitiveIndex(l),f=i*3,p=f+0,m=f+1,h=f+2;r&&(p=r.array[p],m=r.array[m],h=r.array[h]);let g={distance:d,point:u.clone(),object:e,uv:null,uv1:null,normal:null,face:{a:p,b:m,c:h,normal:Xt.getNormal(c.a,c.b,c.c,new T),materialIndex:0},faceIndex:i};if(ha){let e=new T;Xt.getBarycoord(fa,c.a,c.b,c.c,e),g.barycoord=e}let _=t.attributes.uv,v=t.attributes.uv1,b=t.attributes.normal;if(_){ga.fromBufferAttribute(_,p),_a.fromBufferAttribute(_,m),va.fromBufferAttribute(_,h),g.uv=new y;let e=Xt.getInterpolation(fa,c.a,c.b,c.c,ga,_a,va,g.uv);ha||(g.uv=e)}if(v){ga.fromBufferAttribute(v,p),_a.fromBufferAttribute(v,m),va.fromBufferAttribute(v,h),g.uv1=new y;let e=Xt.getInterpolation(fa,c.a,c.b,c.c,ga,_a,va,g.uv1);ha||(g.uv1=e)}if(b){ya.fromBufferAttribute(b,p),ba.fromBufferAttribute(b,m),xa.fromBufferAttribute(b,h),g.normal=new T;let e=Xt.getInterpolation(fa,c.a,c.b,c.c,ya,ba,xa,g.normal);g.normal.dot(ua.direction)>0&&g.normal.multiplyScalar(-1),ha||(g.normal=e)}s=g.distance,o=g,a||n.push(g)}}}),a&&o&&n.push(o),n}};function Ca(e,t,n,r,i,a,o){let{mesh:s,geometry:c}=n,l=c.index?c.index.array:null;for(let c=e,u=t+e;c<u;c++){let e=n.resolvePrimitiveIndex(c),t=3*e+0,u=3*e+1,d=3*e+2;if(l&&(t=l[t],u=l[u],d=l[d]),s.getVertexPosition(t,o.a),s.getVertexPosition(u,o.b),s.getVertexPosition(d,o.c),o.needsUpdate=!0,r(o,c,i,a))return!0}return!1}var wa=class extends ae{static get type(){return`ProxyCallNode`}constructor(e,t){super(),this.proxyNode=e,this.params=t}setup(){return this.proxyNode.proxyNode.call(...this.params)}},Ta=class{get isNode(){return!0}get proxyNode(){let{proxyObject:e,proxyProperty:t}=this,n=t.split(`.`),r=e;for(let e=0,t=n.length;e<t;e++)r=r?.[n[e]];return r&&`functionNode`in r?r.functionNode:r??null}constructor(e,t=null){return this.proxyObject=t,this.proxyProperty=e,new Proxy(this,{get(e,t){if(t in e)return Reflect.get(e,t);{let n=e.proxyNode;if(!n)return;let r=Reflect.get(n,t);return typeof r==`function`?r.bind(n):r}},set(e,t,n){if(t in e)return Reflect.set(e,t,n);throw Error(`NodeProxy: Cannot set members of proxied nodes.`)}})}},Ea=(...e)=>new Ta(...e),G=(...e)=>{let t=new Ta(...e);return Te.nodeProxyConstructor((...e)=>new wa(t,e),t)},Da=class extends Ta{get proxyNode(){return super.proxyNode||this.fallbackNode}constructor(e,t){super(e,null),Object.defineProperty(this,"fallbackNode",{value:t})}setup(e){return this.proxyObject=e.getContext(),this.proxyNode.setup(e)}},K=(...e)=>new Da(...e),q=(...e)=>{let t=new Da(...e);return Te.nodeProxyConstructor((...e)=>new wa(t,e),t)},Oa=new w({min:`array<f32, 3>`,max:`array<f32, 3>`},`BVHBoundingBox`);Oa.getLength=()=>6;var ka=new w({leftBounds:`BVHBoundingBox`,rightBounds:`BVHBoundingBox`,rightChildOrTriangleOffset:`uint`,splitAxisOrTriangleCount:`uint`,_alignment0:`uint`,_alignment1:`uint`},`BVHNode`);ka.getLength=()=>2*Oa.getLength()+4;var Aa=new w({matrixWorld:`mat4x4f`,inverseMatrixWorld:`mat4x4f`,visible:`uint`,indexOffset:`uint`,attributesOffset:`uint`,_alignment0:`uint`},`ObjectRecord`),J=new w({origin:`vec3f`,direction:`vec3f`,maxDist:`float`},`Ray`),ja=new w({indices:`vec4u`,normal:`vec3f`,didHit:`bool`,barycoord:`vec3f`,objectIndex:`uint`,side:`float`,dist:`float`},`IntersectionResult`),Ma=new w({faceIndices:`vec4u`,closestPoint:`vec3f`,found:`bool`,barycoord:`vec3f`,objectIndex:`uint`,faceNormal:`vec3f`,side:`float`,distanceSq:`float`},`PointQueryResult`),Na=new oe,Y=new oe,Pa=new T,Fa=[0,0,0,0],Ia=[0,0,0,0];function La(e,t,n,r){let i=t*8;for(let t=0;t<3;t++){let a=e[i+t],o=e[i+t+3];a>o?(n[r+t]=1,n[r+t+3]=-1):(n[r+t]=a,n[r+t+3]=o)}}function Ra(e,t,n,r,i){let a=n*8;La(e,n+1,r,i),La(e,n+t[a+6],r,i+6)}function za(e,t){let n=e?e.array:null,r=new Uint32Array(t.length*3);for(let e=0,i=t.length;e<i;e++){let i=3*e,a=3*t[e];for(let e=0;e<3;e++)r[i+e]=n?n[a+e]:a+e}return r}function Ba(e,t,n,r){let i=new Uint32Array(r),a=new Float32Array(r);e._roots.forEach(e=>{let r=new Uint16Array(e),o=new Uint32Array(e),s=new Float32Array(e);for(let c=0,l=e.byteLength/32;c<l;c++){let e=c*8,l=e*2,u=n*16,d=I(l,r);if(d||Ra(s,o,c,a,u),t===null){n++;continue}if(d){let n=o[e+6],{objectIndex:a,nodeOffset:s}=r[l+14]===0?{objectIndex:0,nodeOffset:0}:t[n];if(a>16777215)throw Error(`packBVHBufferUtils: object index ${a} exceeds the 24-bit TLAS leaf limit.`);i[u+12]=s,i[u+13]=4278190080|a&16777215}else i[u+12]=o[e+6],i[u+13]=o[e+7];n++}})}function Va(e,t){return Ua(new Uint16Array(e),new Uint32Array(e),t)}function Ha(e){let t=new Uint16Array(e),n=new Uint32Array(e),r=1/0,i=0;for(let e=0,a=n.length;e<a;e+=8)I(e*2,t)&&(r=Math.min(r,n[e+6]),i+=t[e*2+14]);return{offset:i===0?0:r,count:i}}function Ua(e,t,n){if(I(n*8*2,e))return 1;let r=t[n*8+6];return r+Ua(e,t,n+r)}function Wa(e,t=0){let n=new Uint16Array(e),r=new Uint32Array(e),i=0;return a(t*8,1),i;function a(e,t){let o=e;if(I(e*2,n))i=Math.max(t,i);else{let e=B(o,r);a(z(o),t+1),a(e,t+1)}}}function Ga(e,t,n,r,i,a){let o=new Uint16Array(a),s=new Uint32Array(a),c=new Float32Array(a),l=new Uint16Array(e),u=new Uint32Array(e),d=new Float32Array(e);for(let e=0;e<n;e++){let n=t+e,a=n*8,f=a*2,p=i*16,m=p*2;I(f,l)?(s[p+12]=u[a+6]+r,o[m+26]=l[f+14],o[m+27]=_n):(Ra(d,u,n,c,p),s[p+12]=u[a+6],s[p+13]=u[a+7]),i++}}function Ka(e,t,n,r,i){let{geometry:a}=e,{start:o,count:s,vertexStart:c}=t;if(e.indirect){let t=za(a.index,e._indirectBuffer);for(let e=0;e<t.length;e++)i[e+r]=t[e]-c+n}else if(a.index)for(let e=0;e<s;e++)i[e+r]=a.index.getX(e+o)-c+n;else for(let e=0;e<s;e++)i[e+r]=e+o+n}var qa={f32:{size:1,structType:`f32`},vec2f:{size:2,structType:`vec2f`},vec3f:{size:3,structType:`vec3f`},vec4f:{size:4,structType:`vec4f`},oct16:{size:1,structType:`vec4f`},"2x16float":{size:1,structType:`vec2f`},"4x16float":{size:2,structType:`vec4f`}};function Ja(e){let t=[],n=0;for(let r in e){let i=e[r],a=qa[i];if(!a)throw Error(`BVHComputeData: Unsupported attribute type "${i}" for "${r}".`);let{size:o,structType:s}=a;t.push({name:r,type:i,structType:s,offset:n,size:o}),n+=o}return{members:t,stride:n}}function Ya(e,t,n,r){let{morphTargetInfluences:i}=e,{morphTargetsRelative:a}=e.geometry;Ia.fill(0);for(let e=0,o=t.length;e<o;e++){let o=i[e];if(o===0)continue;let s=t[e];for(let e=0,t=s.itemSize;e<t;e++){let t=s.getComponent(n,e),i=a?t:t-r.getComponent(e);Ia[e]+=o*i}}r.x+=Ia[0],r.y+=Ia[1],r.z+=Ia[2],r.w+=Ia[3]}function Xa(e,t,n,r,i,a){let{geometry:o,mesh:s=null}=e,{vertexStart:c,vertexCount:l}=t,{members:u,stride:d}=i,f=new Uint32Array(r.buffer,r.byteOffset,r.length);u.forEach(({name:e,type:t,structType:i,offset:u,size:p})=>{let m=o.attributes[e];a.getDefaultAttributeValue(e,Na);let h=s&&e===`position`,g=s&&s.isSkinnedMesh&&(e===`normal`||e===`tangent`),_=s&&s.morphTargetInfluences&&!h?o.morphAttributes[e]:null;if(m&&!(h||g||_)&&i===t&&!m.normalized&&!m.isFloat16BufferAttribute){let{itemSize:e}=m,t=m.isInterleavedBufferAttribute?m.data.array:m.array,i=m.isInterleavedBufferAttribute?m.data.stride:e,a=m.isInterleavedBufferAttribute?m.offset:0,o=Math.min(e,p);Na.toArray(Fa);for(let e=0;e<l;e++){let s=(e+c)*i+a,l=(n+e)*d+u;for(let e=0;e<p;e++)r[l+e]=e<o?t[s+e]:Fa[e]}return}for(let e=0;e<l;e++){if(m){switch(Y.fromBufferAttribute(m,e+c),m.itemSize){case 1:Y.y=Na.y,Y.z=Na.z,Y.w=Na.w;break;case 2:Y.z=Na.z,Y.w=Na.w;break;case 3:Y.w=Na.w}h?(s.getVertexPosition(e+c,Pa),Y.set(Pa.x,Pa.y,Pa.z,Y.w)):(_&&Ya(s,_,e+c,Y),g&&s.applyBoneTransform(e+c,Y))}else Y.copy(Na);let i=(n+e)*d+u;if(t===`oct16`)f[i]=Qa(Y);else if(t===`2x16float`)f[i]=Za(Y.x)|Za(Y.y)<<16;else if(t===`4x16float`)f[i]=Za(Y.x)|Za(Y.y)<<16,f[i+1]=Za(Y.z)|Za(Y.w)<<16;else for(let e=0;e<p;e++)r[i+e]=Y.getComponent(e)}})}function Za(e){return Ft.toHalfFloat(Math.max(-65504,Math.min(65504,e)))}function Qa(e){let{x:t,y:n,z:r,w:i}=e,a=Math.abs(t)+Math.abs(n)+Math.abs(r),o=a===0?0:t/a,s=a===0?0:n/a;if(r<0){let e=o;o=(1-Math.abs(s))*(e>=0?1:-1),s=(1-Math.abs(e))*(s>=0?1:-1)}let c=Math.round(Math.max(-1,Math.min(1,o))*32767),l=Math.round(Math.max(-1,Math.min(1,s))*16383);return(c&65535|(l&32767)<<16|(i<0?2147483648:0))>>>0}var $a=new v(60,`uint`);function eo(e,t){let{name:n=`bvh_shapecast_fn_${Math.random().toString(36).substring(2,7)}`,shapeStruct:r,resultStruct:i=null,prefixFn:a=null,boundsOrderFn:o=null,intersectsBoundsFn:c,intersectRangeFn:l,transformShapeFn:u=null,transformResultFn:d=null,resetShapeFn:f=null}=t,{nodes:p,objects:m}=e.storage,h=``;a&&(h=O`${a}();`);let g=``;d&&(g=O`${d}( result, objectIndex );`);let _=``;u&&(_=O`enterObject = ${u}( &localShape, objectIndex );`);let v=``;f&&(v=O`${f}( objectIndex );`);let y=``;o&&(y=O`
			let leftToRight = ${o}( localShape, splitAxis, node );
			c1 = select( rightIndex, leftIndex, leftToRight );
			c2 = select( leftIndex, rightIndex, leftToRight );
			hit1 = select( hitRight, hitLeft, leftToRight );
			hit2 = select( hitLeft, hitRight, leftToRight );
		`);let b=i?O`result: ptr<function, ${i}>`:``,x=i?`result`:``,S=s`
		// fn
		fn ${n}( shape: ${r}, ${b} ) -> bool {

			${h}

			var didHit = false;

			var isTLAS = true;
			var pointer: i32 = 0;
			var stack: array<u32, ${$a}>;
			stack[ 0 ] = 0u;

			var blasDidHit: bool = false;
			var objectIndex: u32 = 0;
			var indexOffset: u32 = 0;
			var attributesOffset: u32 = 0;
			var localShape: ${r} = shape;

			// the stack depth the current cluster's BLAS drains back down to once it is complete
			var tlasReset: i32 = 0;

			loop {

				// The cluster's BLAS has drained back to its TLAS leaf. Finalize the cluster that
				// was just traversed and resume the TLAS.
				if ( ! isTLAS && tlasReset == pointer ) {

					if ( blasDidHit ) {

						blasDidHit = false;
						didHit = true;
						${g}

					}

					${v}

					objectIndex = 0;
					isTLAS = true;
					localShape = shape;

				}

				// check if we've finished all nodes on the stack (or overrun the stack)
				if ( pointer < 0 || pointer >= i32( ${$a} ) ) {

					break;

				}

				// a node's bounds were tested by its parent, so the popped node is always entered
				let nodeIndex = stack[ pointer ];
				let node = ${p}[ nodeIndex ];
				pointer = pointer - 1;

				let infoX = node.splitAxisOrTriangleCount;
				let infoY = node.rightChildOrTriangleOffset;
				let isLeaf = ( infoX & 0xffff0000u ) != 0u;

				if ( isLeaf ) {

					if ( isTLAS ) {

						// the leaf encodes the object index in the low 24 bits of infoX
						// and the cluster subtree's absolute node offset in infoY, which is pushed
						// directly as the BLAS entry node. Each TLAS leaf references one cluster.
						objectIndex = infoX & 0x00ffffffu;

						let objectRecord = ${m}[ objectIndex ];
						if ( objectRecord.visible != 0u ) {

							// Transform shape into object local space. A hook that returns false leaves
							// the shape and any per-object state untouched so the TLAS walk continues as is.
							var enterObject = true;
							localShape = shape;
							${_}

							if ( enterObject ) {

								tlasReset = pointer;
								isTLAS = false;
								blasDidHit = false;

								// where the object's geometry starts, passed to the range function
								indexOffset = objectRecord.indexOffset;
								attributesOffset = objectRecord.attributesOffset;

								pointer = pointer + 1;
								stack[ pointer ] = infoY;

							}

						}

					} else {

						let count = infoX & 0x0000ffffu;
						let offset = infoY;
						// Cast bool callbacks to u32 to preserve their existing hit / miss behavior.
						let rangeResult = u32( ${l}( localShape, offset, count, indexOffset, attributesOffset, ${x} ) );
						blasDidHit = rangeResult != ${0}u || blasDidHit;
						if ( rangeResult == ${3}u ) {

							${g}
							${v}
							return true;

						}

					}

				} else {

					// test both children here, pushing the farther one first so the nearer is popped next
					let leftIndex = nodeIndex + 1u;
					let splitAxis = infoX & 0x0000ffffu;
					let rightIndex = nodeIndex + infoY;
					let hitLeft = ${c}( localShape, node.leftBounds, ${x} ) != 0u;
					let hitRight = ${c}( localShape, node.rightBounds, ${x} ) != 0u;

					var c1 = rightIndex;
					var c2 = leftIndex;
					var hit1 = hitRight;
					var hit2 = hitLeft;
					${y}

					if ( hit2 ) {

						pointer = pointer + 1;
						stack[ pointer ] = c2;

					}

					if ( hit1 ) {

						pointer = pointer + 1;
						stack[ pointer ] = c1;

					}

				}

			}

			return didHit;

		}
	`;return S.outputType=i,S.functionName=n,S}var to=s`
	// fn
	fn closestPointToTriangle(
		p: vec3f,
		v0: vec3f,
		v1: vec3f,
		v2: vec3f
	) -> vec3f {

		let v10 = v1 - v0;
		let v21 = v2 - v1;
		let v02 = v0 - v2;
		let p0 = p - v0;
		let p1 = p - v1;
		let p2 = p - v2;

		let nor = cross( v10, v02 );
		let q = cross( nor, p0 );
		let d = 1.0 / dot( nor, nor );
		var u = d * dot( q, v02 );
		var v = d * dot( q, v10 );
		var w = 1.0 - u - v;

		if ( u < 0.0 ) {

			w = clamp( dot( p2, v02 ) / dot( v02, v02 ), 0.0, 1.0 );
			u = 0.0;
			v = 1.0 - w;

		} else if ( v < 0.0 ) {

			u = clamp( dot( p0, v10 ) / dot( v10, v10 ), 0.0, 1.0 );
			v = 0.0;
			w = 1.0 - u;

		} else if ( w < 0.0 ) {

			v = clamp( dot( p1, v21 ) / dot( v21, v21 ), 0.0, 1.0 );
			w = 0.0;
			u = 1.0 - v;

		}

		return vec3f( w, u, v );

	}
`,no=s`
	// fn
	fn intersectRayTriangle( ray: ${J}, a: vec3f, b: vec3f, c: vec3f, threshold: f32 ) -> ${ja} {

		const DET_EPSILON = 1e-15;

		var result: ${ja};
		result.didHit = false;

		let edge1 = b - a;
		let edge2 = c - a;
		let n = cross( edge1, edge2 );

		let det = - dot( ray.direction, n );
		if ( abs( det ) < DET_EPSILON ) {

			return result;

		}

		let invdet = 1.0 / det;

		let AO = ray.origin - a;
		let DAO = cross( AO, ray.direction );

		let u = dot( edge2, DAO ) * invdet;
		if ( u < 0.0 || u > 1.0 ) {

			return result;

		}

		let v = - dot( edge1, DAO ) * invdet;
		if ( v < 0.0 || u + v > 1.0 ) {

			return result;

		}

		let t = dot( AO, n ) * invdet;
		let w = 1.0 - u - v;
		if ( t < threshold ) {

			return result;

		}

		result.didHit = true;
		result.barycoord = vec3f( w, u, v );
		result.dist = t;
		result.side = sign( det );
		result.normal = result.side * normalize( n );

		return result;

	}
`,ro=s`
	// fn
	fn ndcToCameraRay( ndc: vec2f, cameraToWorld: mat4x4f, inverseProjection: mat4x4f ) -> ${J} {

		var homogeneous = vec4f();
		var ray: ${J};

		// unproject in camera space: folding the camera translation into the inverse projection
		// loses the direction to float precision once the camera is far from the world origin
		homogeneous = inverseProjection * vec4f( ndc, 0.0, 1.0 );
		let nearPoint = homogeneous.xyz / homogeneous.w;

		// take the direction from the z = 0.5 point rather than the far plane, whose w loses
		// precision for large far / near ratios
		homogeneous = inverseProjection * vec4f( ndc, 0.5, 1.0 );
		let toMidPoint = ( cameraToWorld * vec4f( ( homogeneous.xyz / homogeneous.w ) - nearPoint, 0.0 ) ).xyz;

		homogeneous = inverseProjection * vec4f( ndc, 1.0, 1.0 );
		let toFarPlane = ( cameraToWorld * vec4f( ( homogeneous.xyz / homogeneous.w ) - nearPoint, 0.0 ) ).xyz;

		ray.origin = ( cameraToWorld * vec4f( nearPoint, 1.0 ) ).xyz;
		ray.direction = normalize( toMidPoint );
		ray.maxDist = length( toFarPlane );

		return ray;

	}
`,io=s`
	fn bvh_rayBoundsDistance( ray: ${J}, bounds: ${Oa} ) -> f32 {

		let boundsMin = vec3( bounds.min[0], bounds.min[1], bounds.min[2] );
		let boundsMax = vec3( bounds.max[0], bounds.max[1], bounds.max[2] );

		// Avoid 0 * infinity for rays parallel to a slab and on its boundary.
		let parallel = ray.direction == vec3f( 0.0 );
		if ( any( parallel & ( ( ray.origin < boundsMin ) | ( ray.origin > boundsMax ) ) ) ) {

			return - 1.0;

		}

		let invDir = 1.0 / select( ray.direction, vec3f( 1.0 ), parallel );
		let tMinPlane = ( boundsMin - ray.origin ) * invDir;
		let tMaxPlane = ( boundsMax - ray.origin ) * invDir;

		// parallel axes never limit the slab interval
		const FLT_MAX = 3.402823e38;
		let tMinHit = select( min( tMinPlane, tMaxPlane ), vec3f( - FLT_MAX ), parallel );
		let tMaxHit = select( max( tMinPlane, tMaxPlane ), vec3f( FLT_MAX ), parallel );

		let t0 = max( max( tMinHit.x, tMinHit.y ), tMinHit.z );
		let t1 = min( min( tMaxHit.x, tMaxHit.y ), tMaxHit.z );

		let dist = max( t0, 0.0 );
		return select( dist, - 1.0, t1 < dist );

	}
`;function ao(e){let{objects:t}=e.storage,{getTriangleIndices:n,getVertexPosition:r}=e.fns,i=wt(1).toVar(`bvh_rayScalarAnyHit`);return e.getShapecastFn({name:`bvh_RaycastAnyHit`,shapeStruct:J,intersectsBoundsFn:s`
			fn rayIntersectsBoundsAnyHit( ray: ${J}, bounds: ${Oa} ) -> u32 {

				let dist = ${io}( ray, bounds ) * ${i};
				return u32( dist >= 0.0 && ( ray.maxDist <= 0.0 || dist < ray.maxDist ) );

			}
		`,intersectRangeFn:s`
			fn intersectRangeAnyHit( ray: ${J}, offset: u32, count: u32, indexOffset: u32, attributesOffset: u32 ) -> u32 {

				for ( var ti = offset; ti < offset + count; ti = ti + 1u ) {

					let indices = ${n}( ti, indexOffset );
					let a = ${r}( indices.x, attributesOffset );
					let b = ${r}( indices.y, attributesOffset );
					let c = ${r}( indices.z, attributesOffset );

					let triResult = ${no}( ray, a, b, c, 0.0 );
					if ( triResult.didHit && ( ray.maxDist <= 0.0 || triResult.dist * ${i} < ray.maxDist ) ) {

						return ${3}u;

					}

				}

				return ${0}u;

			}
		`,transformShapeFn:s`
			fn transformRayAnyHit( ray: ptr<function, ${J}>, objectIndex: u32 ) -> bool {

				let toLocal = ${t}[ objectIndex ].inverseMatrixWorld;
				ray.origin = ( toLocal * vec4f( ray.origin, 1.0 ) ).xyz;
				ray.direction = ( toLocal * vec4f( ray.direction, 0.0 ) ).xyz;

				let len = length( ray.direction );
				ray.direction /= len;
				${i} = 1.0 / len;
				return true;

			}
		`,resetShapeFn:s`
			fn resetRayScalarAnyHit( objectIndex: u32 ) -> void {

				${i} = 1.0;

			}
		`})}function oo(e){let{objects:t}=e.storage,{getTriangleIndices:n,getVertexPosition:r}=e.fns,i=wt(1).toVar(`bvh_rayScalar`);return e.getShapecastFn({name:`bvh_RaycastFirstHit`,shapeStruct:J,resultStruct:ja,boundsOrderFn:s`
			fn getBoundsOrder( ray: ${J}, splitAxis: u32, node: ${ka} ) -> bool {

				return ray.direction[ splitAxis ] >= 0.0;

			}
		`,intersectsBoundsFn:s`
			fn rayIntersectsBounds( ray: ${J}, bounds: ${Oa}, result: ptr<function, ${ja}> ) -> u32 {

				let dist = ${io}( ray, bounds ) * ${i};
				if ( dist < 0.0 ) {

					return 0u;

				} else if ( ray.maxDist > 0.0 && dist >= ray.maxDist ) {

					return 0u;

				} else if ( result.didHit && dist >= result.dist ) {

					return 0u;

				} else {

					return 1u;

				}

			}

		`,intersectRangeFn:s`
			fn intersectRange( ray: ${J}, offset: u32, count: u32, indexOffset: u32, attributesOffset: u32, result: ptr<function, ${ja}> ) -> bool {

				var didHit = false;
				for ( var ti = offset; ti < offset + count; ti = ti + 1u ) {

					let indices = ${n}( ti, indexOffset );
					let a = ${r}( indices.x, attributesOffset );
					let b = ${r}( indices.y, attributesOffset );
					let c = ${r}( indices.z, attributesOffset );

					var triResult = ${no}( ray, a, b, c, 0.0 );
					triResult.dist *= ${i};
					if ( triResult.didHit && ( ray.maxDist <= 0.0 || triResult.dist < ray.maxDist ) && ( ! result.didHit || triResult.dist < result.dist ) ) {

						result.didHit = true;
						result.dist = triResult.dist;
						result.normal = triResult.normal;
						result.side = triResult.side;
						result.barycoord = triResult.barycoord;
						result.indices = vec4u( indices, ti );

						didHit = true;

					}

				}

				return didHit;

			}
		`,transformShapeFn:s`
			fn transformRay( ray: ptr<function, ${J}>, objectIndex: u32 ) -> bool {

				let toLocal = ${t}[ objectIndex ].inverseMatrixWorld;
				ray.origin = ( toLocal * vec4f( ray.origin, 1.0 ) ).xyz;
				ray.direction = ( toLocal * vec4f( ray.direction, 0.0 ) ).xyz;

				let len = length( ray.direction );
				ray.direction /= len;
				${i} = 1.0 / len;
				return true;

			}
		`,transformResultFn:s`
			fn transformResult( hit: ptr<function, ${ja}>, objectIndex: u32 ) -> void {

				let toLocal = ${t}[ objectIndex ].inverseMatrixWorld;
				hit.normal = normalize( ( transpose( toLocal ) * vec4f( hit.normal, 0.0 ) ).xyz );
				hit.objectIndex = objectIndex;

			}
		`,resetShapeFn:s`
			fn resetRayScalar( objectIndex: u32 ) -> void {

				${i} = 1.0;

			}
		`})}function so(e){let{fns:t,structs:n}=e,r=n.attributes.membersLayout.map(({name:e})=>`result.${e} = a0.${e} * barycoord.x + a1.${e} * barycoord.y + a2.${e} * barycoord.z;`).join(`
`);return s`
		// fn
		fn bvh_sampleTrianglePoint( barycoord: vec3f, indices: vec3u, attributesOffset: u32 ) -> ${n.attributes} {

			var result: ${n.attributes};
			var a0 = ${t.getVertex}( indices.x, attributesOffset );
			var a1 = ${t.getVertex}( indices.y, attributesOffset );
			var a2 = ${t.getVertex}( indices.z, attributesOffset );
			${r}
			return result;

		}
	`}function co(e){let{storage:t}=e;return s`
		// fn
		fn bvh_getTriangleIndices( triIndex: u32, indexOffset: u32 ) -> vec3u {

			let base = indexOffset + triIndex * 3u;
			return vec3u(
				${t.geometry}[ base ],
				${t.geometry}[ base + 1u ],
				${t.geometry}[ base + 2u ],
			);

		}
	`}function lo(e,t){let{storage:n,structs:r}=e,i=t.members.map(({name:e,type:t,offset:n,size:r})=>{let i=n,a=n+1,o=n+2,s=n+3;return t===`oct16`?`
					{
						let word = ( *attributes )[ base + ${i}u ];
						let u = unpack2x16snorm( word ).x;
						let v = max( f32( bitcast<i32>( word << 1u ) >> 17u ) / 16383.0, - 1.0 );
						var n = vec3f( u, v, 1.0 - abs( u ) - abs( v ) );
						let t = max( - n.z, 0.0 );
						n.x += select( t, - t, n.x >= 0.0 );
						n.y += select( t, - t, n.y >= 0.0 );
						result.${e} = vec4f( normalize( n ), select( 1.0, - 1.0, ( word & 0x80000000u ) != 0u ) );
					}
				`:t===`2x16float`?`
					result.${e} = unpack2x16float( ( *attributes )[ base + ${i}u ] );
				`:t===`4x16float`?`
					result.${e} = vec4f(
						unpack2x16float( ( *attributes )[ base + ${i}u ] ),
						unpack2x16float( ( *attributes )[ base + ${a}u ] ),
					);
				`:r===1?`
					result.${e} = bitcast<f32>( ( *attributes )[ base + ${i}u ] );
				`:r===2?`
					result.${e} = bitcast<vec2f>( vec2u(
						( *attributes )[ base + ${i}u ],
						( *attributes )[ base + ${a}u ],
					) );
				`:r===3?`
					result.${e} = bitcast<vec3f>( vec3u(
						( *attributes )[ base + ${i}u ],
						( *attributes )[ base + ${a}u ],
						( *attributes )[ base + ${o}u ],
					) );
				`:`
					result.${e} = bitcast<vec4f>( vec4u(
						( *attributes )[ base + ${i}u ],
						( *attributes )[ base + ${a}u ],
						( *attributes )[ base + ${o}u ],
						( *attributes )[ base + ${s}u ],
					) );
				`}).join(`
`);return s`
		// fn
		fn bvh_getVertex( index: u32, attributesOffset: u32 ) -> ${r.attributes} {

			let attributes = &${n.geometry};
			let base = attributesOffset + index * ${t.stride}u;

			var result: ${r.attributes};
			${i}
			return result;

		}
	`}function uo(e,t){let{storage:n}=e,{offset:r}=t.members.find(e=>e.name===`position`);return s`
		// fn
		fn bvh_getVertexPosition( index: u32, attributesOffset: u32 ) -> vec3f {

			let base = attributesOffset + index * ${t.stride}u;
			return bitcast<vec3f>( vec3u(
				${n.geometry}[ base + ${r}u ],
				${n.geometry}[ base + ${r+1}u ],
				${n.geometry}[ base + ${r+2}u ],
			) );

		}
	`}function fo(e){let{objects:t}=e.storage,{getTriangleIndices:n,getVertexPosition:r}=e.fns,i=rn().toVar(`bvh_toWorldMat`);return e.getShapecastFn({name:`bvh_ClosestPointToPoint`,shapeStruct:`vec3f`,resultStruct:Ma,boundsOrderFn:s`
			fn cppBoundsOrder( shape: vec3f, splitAxis: u32, node: ${ka} ) -> bool {

				let toWorld = ${i};
				let absX = abs( toWorld[ 0 ].xyz );
				let absY = abs( toWorld[ 1 ].xyz );
				let absZ = abs( toWorld[ 2 ].xyz );

				// squared distance from the point to each child's bounds in world space
				let lMin = vec3f( node.leftBounds.min[ 0 ], node.leftBounds.min[ 1 ], node.leftBounds.min[ 2 ] );
				let lMax = vec3f( node.leftBounds.max[ 0 ], node.leftBounds.max[ 1 ], node.leftBounds.max[ 2 ] );
				let lHalf = ( lMax - lMin ) * 0.5;
				let lCenter = ( toWorld * vec4f( ( lMin + lMax ) * 0.5, 1.0 ) ).xyz;
				let lExtent = absX * lHalf.x + absY * lHalf.y + absZ * lHalf.z;
				let lDelta = shape - clamp( shape, lCenter - lExtent, lCenter + lExtent );

				let rMin = vec3f( node.rightBounds.min[ 0 ], node.rightBounds.min[ 1 ], node.rightBounds.min[ 2 ] );
				let rMax = vec3f( node.rightBounds.max[ 0 ], node.rightBounds.max[ 1 ], node.rightBounds.max[ 2 ] );
				let rHalf = ( rMax - rMin ) * 0.5;
				let rCenter = ( toWorld * vec4f( ( rMin + rMax ) * 0.5, 1.0 ) ).xyz;
				let rExtent = absX * rHalf.x + absY * rHalf.y + absZ * rHalf.z;
				let rDelta = shape - clamp( shape, rCenter - rExtent, rCenter + rExtent );

				// the nearer child is traversed first
				return dot( lDelta, lDelta ) <= dot( rDelta, rDelta );

			}
		`,intersectsBoundsFn:s`
			fn cppIntersectsBounds( shape: vec3f, bounds: ${Oa}, result: ptr<function, ${Ma}> ) -> u32 {

				// return 1u;
				// we need to check this no matter what if the result has not been found yet
				if ( ! result.found ) {

					return 1u;

				}

				let toWorld = ${i};

				// transform to world space
				let bMin = vec3f( bounds.min[ 0 ], bounds.min[ 1 ], bounds.min[ 2 ] );
				let bMax = vec3f( bounds.max[ 0 ], bounds.max[ 1 ], bounds.max[ 2 ] );
				let center = ( bMin + bMax ) * 0.5;
				let halfExtent = ( bMax - bMin ) * 0.5;
				let worldCenter = ( toWorld * vec4f( center, 1.0 ) ).xyz;
				let worldHalfExtent =
					abs( toWorld[ 0 ].xyz ) * halfExtent.x +
				    abs( toWorld[ 1 ].xyz ) * halfExtent.y +
				    abs( toWorld[ 2 ].xyz ) * halfExtent.z;
				let worldMin = worldCenter - worldHalfExtent;
				let worldMax = worldCenter + worldHalfExtent;

				// intersect if the distance to the bounds is not bigger than the already found
				let d = shape - clamp( shape, worldMin, worldMax );
				return select( 0u, 1u, dot( d, d ) < result.distanceSq );

			}
		`,intersectRangeFn:s`
			fn cppIntersectsRange( shape: vec3f, offset: u32, count: u32, indexOffset: u32, attributesOffset: u32, result: ptr<function, ${Ma}> ) -> bool {

				var didHit = false;
				let toWorld = ${i};

				for ( var i = offset; i < offset + count; i ++ ) {

					// transform the triangle to world space
					let indices = ${n}( i, indexOffset );
					let a = ( toWorld * vec4f( ${r}( indices.x, attributesOffset ), 1.0 ) ).xyz;
					let b = ( toWorld * vec4f( ${r}( indices.y, attributesOffset ), 1.0 ) ).xyz;
					let c = ( toWorld * vec4f( ${r}( indices.z, attributesOffset ), 1.0 ) ).xyz;

					let barycoord = ${to}( shape, a, b, c );
					let closestPoint = barycoord.x * a + barycoord.y * b + barycoord.z * c;
					let delta = shape - closestPoint;
					let distSq = dot( delta, delta );

					// copy the content over
					if ( ! result.found || distSq < result.distanceSq ) {

						let normal = normalize( cross( a - b, b - c ) );

						result.closestPoint = closestPoint;
						result.barycoord = barycoord;
						result.distanceSq = distSq;
						result.faceNormal = normal;
						result.side = sign( dot( normal, delta ) );
						result.faceIndices = vec4u( indices, i );
						result.found = true;
						didHit = true;

					}

				}

				return didHit;

			}
		`,resetShapeFn:s`
				fn cppResetShape( objectIndex: u32 ) -> void {

					// node bounds are transformed by "toWorld" during the bounds tests. Only the
					// object-local BLAS bounds need the object's world matrix - the top-level bounds
					// are already in world space - so restore identity before top-level traversal resumes.
					${i} = mat4x4f(
						1.0, 0.0, 0.0, 0.0,
						0.0, 1.0, 0.0, 0.0,
						0.0, 0.0, 1.0, 0.0,
						0.0, 0.0, 0.0, 1.0
					);

				}
			`,transformShapeFn:s`
			fn cppTransformShape( shape: ptr<function, vec3f>, objectIndex: u32 ) -> bool {

				${i} = ${t}[ objectIndex ].matrixWorld;
				return true;

			}
		`,transformResultFn:s`
			fn cppTransformResult( result: ptr<function, ${Ma}>, objectIndex: u32 ) -> void {

				result.objectIndex = objectIndex;

			}
		`})}var po=24,mo=(1<<po)-1,ho=7,go=127,_o=new E,vo=new M,yo=new E,bo=class extends fr{constructor(e,t){super(),t={getBVH:(e,t)=>{throw Error(`ClusteredBVH: getBVH callback must be provided `)},shouldCluster:e=>e.isSkinnedMesh||e.isInstancedMesh||e.isBatchedMesh,primitiveLimit:64,matrixWorld:Array.isArray(e)?new E:e.matrixWorld,includeInstances:!0,_strictLeafSize:1,...t};let n=Array.from(So(e)),r=Math.ceil(Math.log2(n.length)),i=(1<<r)-1;this.objects=n,this.getBVH=t.getBVH,this.shouldCluster=t.shouldCluster,this.includeInstances=t.includeInstances,this.primitiveLimit=t.primitiveLimit,this.matrixWorld=t.matrixWorld,this.bvhMap=new WeakMap,this.idBits=r,this.idMask=i,this.primitiveBufferStride=2,this.init(t)}init(e){let t=0,{objects:n,bvhMap:r,matrixWorld:i,includeInstances:a}=this;_o.copy(i).invert(),n.forEach(e=>{let n=[],i=r=>{let i=this.getBVH(e,r);n[r]=i,i&&(t+=this.shouldCluster(e)?i._roots.length:this._countRelevantLeafNodes(i))};a?aa(e,i):i(0),r.set(e,n)}),this.primitiveBuffer=new Uint32Array(t*2),this._fillPrimitiveBuffer(this.primitiveBuffer),super.init(e)}getRootRanges(){return[{offset:0,count:this.primitiveBuffer.length/this.primitiveBufferStride}]}refit(...e){_o.copy(this.matrixWorld).invert(),super.refit(...e)}writePrimitiveBounds(e,t,n){let{primitiveBuffer:r,bvhMap:i,objects:a}=this,o=r[2*e+0],s=r[2*e+1],c=a[this.getObjectId(o)],l=this.getInstanceId(o),u=i.get(c)[l],d=this.getBVHRootIndex(s),f=this.getBVHNodeIndex(s);c.isInstancedMesh||c.isBatchedMesh?(c.getMatrixAt(l,yo),yo.premultiply(c.matrixWorld)):yo.copy(c.matrixWorld),yo.premultiply(_o),F(f,new Float32Array(u._roots[d]),vo),vo.applyMatrix4(yo);let{min:p,max:m}=vo;t[n+0]=p.x,t[n+1]=p.y,t[n+2]=p.z,t[n+3]=m.x,t[n+4]=m.y,t[n+5]=m.z}getInstanceId(e){let{idMask:t,idBits:n}=this;return(e&~t)>>>n}getObjectId(e){let{idMask:t}=this;return e&t}getBVHRootIndex(e){return e>>>po}getBVHNodeIndex(e){return(e&mo)*8}_fillPrimitiveBuffer(e){let{objects:t,bvhMap:n,idBits:r,primitiveLimit:i}=this,a=0,o=(t,n,i,o)=>{if(o>mo)throw Error(`ClusteredBVH: cluster node index ${o} exceeds the ${po}-bit packing limit and cannot be represented.`);if(i>go)throw Error(`ClusteredBVH: bvh root index ${i} exceeds the ${ho}-bit packing limit and cannot be represented.`);e[2*a+0]=t<<r|n,e[2*a+1]=i<<po|o&mo,a++};t.forEach((e,t)=>{n.get(e).forEach((n,r)=>{if(n){if(this.shouldCluster(e))for(let e=0,i=n._roots.length;e<i;e++)o(r,t,e,0);else xo(n,i,(e,n)=>{o(r,t,e,n/8)})}})})}_countRelevantLeafNodes(e){let{primitiveLimit:t}=this,n=0;return xo(e,t,(e,r,i,a)=>{n++,a&&i>=t&&console.warn(`ClusteredBVH: a leaf node with ${i} primitives exceeds the cluster primitive limit of ${t} and cannot be subdivided further.`)}),n}};function xo(e,t,n){let r=e._roots.length;for(let i=0;i<r;i++)cr.setBVH(e,i),cr.traverseBuffer((e,r,a)=>{let o=cr.getRangeStart(a),s=cr.getRangeEnd(a)-o;return s<t||r?(n(i,a,s,r),!0):!1});cr.reset()}function So(e,t=new Set){return Array.isArray(e)?e.forEach(e=>So(e,t)):e.traverse(e=>{e.isMesh&&t.add(e)}),t}var Co=new E,wo=new E,To={start:0,count:0,vertexStart:0,vertexCount:0};function Eo(e){let t=e;for(;t;){if(t.visible===!1)return!1;t=t.parent}return!0}function Do(e){return e._roots.reduce((e,t)=>e+t.byteLength/32,0)}function Oo(e,t){return`${e}_${t}`}function ko(e){if(e.isObject3D)return e;if(e.isBufferGeometry)return new ye(e);if(e instanceof Tr){let t=new ye(e.geometry);return t.boundsTree=e,t}throw Error(`BVHComputeData: Objects must be Object3D, BufferGeometry, or GeometryBVH instances.`)}var Ao=class{constructor(e,t={}){let{attributes:n={position:`vec4f`},autogenerateBvh:r=!0}=t;Array.isArray(e)||(e=[e]),e=e.map(ko),this._bvhCache=new Map,this.autogenerateBvh=r,this.attributes=n,this.objects=e,this.bvh=null,this.attributeLayout=null,this.storage=new jo,this.structs=new jo({objectRecord:Aa}),this.fns=new jo({sampleTrianglePoint:null,getTriangleIndices:null,getVertex:null,getVertexPosition:null},G),this._packedObjects=[],this._updateId=0,this.fns.getTriangleIndices=co(this),this.fns.raycastFirstHit=oo(this),this.fns.raycastAnyHit=ao(this),this.fns.closestPointToPoint=fo(this)}getRootObject(){let{objects:e}=this;if(e.isObject3D)return e;Array.isArray(e)||(e=[e]),e=e.map(ko);let t=new h;return t.children=e,t}getShapecastFn(e){return eo(this,e)}async update(){let e=++this._updateId,t=[];if(this.getRootObject().traverse(e=>{e.isMesh&&aa(e,n=>{t.push(this.getBVH(e,n,To))})}),await Promise.all(t),e!==this._updateId)return;let n=this.getRootObject(),r=0;n.traverse(e=>{e.isMesh&&r++}),this.bvh=new bo(n,{strategy:2,getBVH:(e,t)=>this._getBVHSync(e,t,To),primitiveLimit:r<3?1/0:64}),this.dispose();let{attributes:i,structs:a,bvh:o}=this,s=[],c=[],l=new Map,u=Do(o)*64,d=0,f=0,p=[],m=0,h=this._getTransformMap(o),{primitiveBuffer:g,primitiveBufferStride:_}=o;for(let e=0,t=g.length;e<t;e+=_){let t=g[e],n=g[e+1],r=o.objects[o.getObjectId(t)],i=o.getInstanceId(t),a={start:0,count:0,vertexStart:0,vertexCount:0},_=this._getBVHSync(r,i,a);if(!_)throw Error(`BVHComputeData: BVH not found.`);let v=s.find(e=>e.bvh===_);v||(v={index:s.length,bvh:_,range:a,indexOffset:0,attributesOffset:0},d+=v.range.count,f+=v.range.vertexCount,s.push(v));let y=o.getBVHRootIndex(n),b=o.getBVHNodeIndex(n)/8,x=`${v.index}_${y}_${b}`,S=l.get(x);if(S===void 0){let e=Va(_._roots[y],b);S={data:v,root:y,node:b,size:e,base:0},l.set(x,S),c.push(S),u+=e*64,m=Math.max(m,Wa(_._roots[y],b))}p.push({objectIndex:h.get(Oo(t,y)).objectIndex,subtree:S})}if(Wa(o._roots[0])+m-1>$a.value)throw Error(`BVHComputeData: BVH depth overruns the compute stack depth.`);let v=Math.max(h.size,2),y=Ja(i);this.attributeLayout=y;let b=new w(Object.fromEntries(y.members.map(e=>[e.name,e.structType])),`bvh_GeometryStruct`),x=f*y.stride,S=new Uint32Array(Math.max(d+x,2)),C=new ArrayBuffer(u),ee=0;s.forEach(e=>{let{bvh:t,range:n}=e,r=n.vertexCount*y.stride;e.indexOffset=ee,e.attributesOffset=ee+n.count;let i=new Float32Array(S.buffer,e.attributesOffset*4,r);Ka(t,n,0,e.indexOffset,S),Xa(t,n,0,i,y,this),ee+=n.count+r});let te=Do(o);c.forEach(e=>{let{bvh:t,range:n}=e.data,r=t.indirect?0:-n.start/3;e.base=te,Ga(t._roots[e.root],e.node,e.size,r,te,C),te+=e.size}),p.forEach(e=>e.nodeOffset=e.subtree.base),Ba(o,p,0,C);let ne=new ArrayBuffer(a.objectRecord.getLength()*v*4),T=P(new k(new Uint32Array(C),1),ka).toReadOnly().setName(`bvh_nodes`),re=new k(new Uint32Array(ne),1),ie=P(re,a.objectRecord).toReadOnly().setName(`bvh_objects`),ae=P(new k(S,1),`uint`).toReadOnly().setName(`bvh_geometry`);this.storage.objects=ie,this.storage.nodes=T,this.storage.geometry=ae,this.structs.attributes=b;let E=[];h.forEach(({object:e,instanceId:t,group:n,objectIndex:r})=>{E[r]={object:e,instanceId:t,group:n,data:null,primitiveRange:null}}),p.forEach(e=>{E[e.objectIndex].data=e.subtree.data}),this._packedObjects=E,wo.copy(o.matrixWorld).invert(),h.forEach(e=>{this.writeObjectRecord(e,wo,e.objectIndex,ne)}),this.fns.getVertex=lo(this,y),this.fns.getVertexPosition=uo(this,y),this.fns.sampleTrianglePoint=so(this),this._bvhCache.clear()}updateTransforms(){let{bvh:e,storage:t}=this;e.refit();let n=t.nodes.proxyNode.value;Ba(e,null,0,n.array.buffer),n.needsUpdate=!0;let r=t.objects.proxyNode.value,i=r.array.buffer;wo.copy(e.matrixWorld).invert(),this._getTransformMap(e).forEach(e=>{this.writeObjectRecord(e,wo,e.objectIndex,i)}),r.needsUpdate=!0}writeObjectRecord(e,t,n,r){let{structs:i}=this,a=new Float32Array(r),o=new Uint32Array(r),{object:s,instanceId:c}=e;s.isInstancedMesh||s.isBatchedMesh?(s.getMatrixAt(c,Co),Co.premultiply(s.matrixWorld)):Co.copy(s.matrixWorld),Co.premultiply(t),Co.toArray(a,n*i.objectRecord.getLength()),Co.invert(),Co.toArray(a,n*i.objectRecord.getLength()+16);let l=Eo(s);s.isBatchedMesh&&(l&&=s.getVisibleAt(c)),o[n*i.objectRecord.getLength()+32]=+!!l;let{indexOffset:u,attributesOffset:d}=this._packedObjects[n].data;o[n*i.objectRecord.getLength()+33]=u,o[n*i.objectRecord.getLength()+34]=d}getBVH(e,t,n){let{autogenerateBvh:r,_bvhCache:i}=this,a=null;if(e.boundsTree||e.isSkinnedMesh||e.isMesh&&e.morphTargetInfluences){let t=e.geometry;if(n.start=0,n.count=t.index?t.index.count:t.attributes.position.count,n.vertexStart=0,n.vertexCount=t.attributes.position.count,a=e.boundsTree||null,a===null&&r){let t=e.uuid;a=i.get(t)||new Sa(e,{strategy:2}),i.set(t,a)}}else if(e.isBatchedMesh){let o=e.getGeometryIdAt(t),s=e.getGeometryRangeAt(o);if(Object.assign(n,s),a=e.boundsTrees?.[o]||null,a===null&&r){let t=`batched_${e.geometry.uuid}_${s.start}_${s.count}`;a=i.get(t)||new ia(e.geometry,{strategy:2,range:{...n}}),i.set(t,a)}}else{let t=e.geometry;if(n.start=0,n.count=t.index?t.index.count:t.attributes.position.count,n.vertexStart=0,n.vertexCount=t.attributes.position.count,a=e.geometry.boundsTree||null,a===null&&r){let e=t.uuid;a=i.get(e)||new ia(t,{strategy:2}),i.set(e,a)}}return a}getObjectInfo(e,t=0,n=0){let r=this._packedObjects.findIndex(r=>r.object===e&&r.instanceId===t&&r.group===n);return r===-1?null:this._getObjectInfoAt(r)}getAllObjectInfo(){return this._packedObjects.map((e,t)=>this._getObjectInfoAt(t))}_getObjectInfoAt(e){let t=this._packedObjects[e],{object:n,instanceId:r,group:i}=t,{bvh:a,range:o,indexOffset:s,attributesOffset:c}=t.data;t.primitiveRange===null&&(t.primitiveRange=Ha(a._roots[i]));let l=a.indirect?0:-o.start/3;return{object:n,instanceId:r,group:i,objectIndex:e,indexOffset:s,attributesOffset:c,primitiveOffset:t.primitiveRange.offset+l,primitiveCount:t.primitiveRange.count}}getDefaultAttributeValue(e,t){switch(e){case`position`:case`color`:t.set(1,1,1,1);break;default:t.set(0,0,0,0)}return t}dispose(){this._updateId++;let{storage:e}=this;for(let t in e)e[t].value?.dispose()}_getBVHSync(e,t,n){let r=this.getBVH(e,t,n);if(r instanceof Promise)throw Error(`BVHComputeData: "getBVH" returned a promise after it was awaited.`);return r}_getTransformMap(e){let{primitiveBuffer:t,primitiveBufferStride:n}=e,r=new Map;for(let i=0,a=t.length;i<a;i+=n){let n=t[i],a=e.getBVHRootIndex(t[i+1]),o=Oo(n,a);if(r.has(o))continue;let s=r.size,c=e.objects[e.getObjectId(n)],l=e.getInstanceId(n);r.set(o,{object:c,instanceId:l,compositeId:n,group:a,objectIndex:s})}return r}},jo=class{constructor(e={},t=Ea){let n={};return new Proxy({...e},{get(e,r){return n[r]||(n[r]=t(r,e)),n[r]},set(e,t,n){return e[t]=n,!0}})}},Mo=new kt(-1,1,1,-1,0,1),No=new class extends qt{constructor(){super(),this.setAttribute(`position`,new nt([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute(`uv`,new nt([0,2,0,0,2,0],2))}},Po=class{constructor(e){this._mesh=new ye(No,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,Mo)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}},Fo=s`

	fn isAuxSurface( surface: SurfaceRecord, scatterRec: ${ln} ) -> bool {

		let isMirror = surface.roughness <= ${.02} && surface.metalness >= ${.98};
		return scatterRec.scatterType != ${2}u && ! isMirror;

	}

`,Io=s`

	fn unpackAuxAlbedo( packed: vec3u ) -> vec3f {

		return vec3f( unpack2x16float( packed.x ), unpack2x16float( packed.y ).x );

	}

`,Lo=s`

	fn unpackAuxNormal( packed: vec3u ) -> vec3f {

		return vec3f( unpack2x16float( packed.z ), unpack2x16float( packed.y ).y );

	}

`,Ro=s`

	fn blendAux( packed: vec3u, albedo: vec3f, normal: vec3f, weight: f32 ) -> vec3u {

		let meanAlbedo = mix( ${Io}( packed ), albedo, weight );
		let meanNormal = mix( ${Lo}( packed ), normal * 0.5 + 0.5, weight );
		return vec3u(
			pack2x16float( meanAlbedo.rg ),
			pack2x16float( vec2f( meanAlbedo.b, meanNormal.z ) ),
			pack2x16float( meanNormal.xy ),
		);

	}

`;function zo(e=``){let t=new ft(1,1,4);return t.format=Qt,t.type=Ie,t.colorSpace=nn.workingColorSpace,t.name=e,t.generateMipmaps=!1,t}function Bo(e=``){let t=new se(1,1);return t.format=fn,t.type=pt,t.name=e,t.generateMipmaps=!1,t}function Vo(e=``){let t=new ft(1,1,3);return t.format=fn,t.type=pt,t.name=e,t.generateMipmaps=!1,t}function Ho(e=``){let t=new se(1,1);return t.format=le,t.type=me,t.name=e,t.generateMipmaps=!1,t}var Uo=e({rand1:()=>qo,rand2:()=>Jo,rand3:()=>Yo,rand4:()=>Xo,rngInit:()=>Go,rngNextBounce:()=>Zo}),Wo=ce(`

	struct PcgState {
		s0: vec4u,
		s1: vec4u,
	};

	var<private> g_state: PcgState;
`),Go=D(`
	fn pcgInitialize( globalSeed: u32, pixel: vec2u, pathIndex: u32, bounceIndex: u32 ) -> void {

		// white noise seed
		g_state.s0 = vec4u( pixel | vec2( bounceIndex << 16 ), pathIndex, ( pixel.x + pixel.y ) ^ globalSeed );

		// blue noise seed
		g_state.s1 = vec4u( pathIndex, pathIndex * 15843, pathIndex * 31 + 4566, pathIndex * 2345 + 58585 ) ^ vec4u( globalSeed );

	}
`,[Wo]),Ko=D(`
	fn pcg4d( v: ptr<private, vec4u> ) -> void {

		*v = *v * 1664525u + 1013904223u;
		*v = *v + v.yzxy * v.wxyz;
		*v = *v ^ ( *v >> vec4u( 16u ) );
		*v = *v + v.yzxy * v.wxyz;
	}
`),qo=D(`
	fn pcgRand( _id: u32 ) -> f32 {

		pcg4d( &g_state.s0 );
		return abs( f32( g_state.s0.x ) / f32( 0xffffffffu ) );

	}
`,[Ko,Wo]),Jo=D(`
	fn pcgRand2( _id: u32 ) -> vec2f {

		pcg4d( &g_state.s0 );
		return abs( vec2f( g_state.s0.xy ) / f32( 0xffffffffu ) );

	}
`,[Ko,Wo]),Yo=D(`
	fn pcgRand3( _id: u32 ) -> vec3f {

		pcg4d( &g_state.s0 );
		return abs( vec3f( g_state.s0.xyz ) / f32( 0xffffffffu ) );

	}
`,[Ko,Wo]),Xo=D(`
	fn pcgRand4( _id: u32 ) -> vec4f {

		pcg4d( &g_state.s0 );
		return abs( vec4f( g_state.s0 ) / f32( 0xffffffffu ) );

	}
`,[Ko,Wo]),Zo=D(`fn noop() -> void {}`),Qo=e({rand1:()=>ps,rand2:()=>ms,rand3:()=>hs,rand4:()=>gs,rngInit:()=>_s,rngNextBounce:()=>vs}),$o=wt(1/16777216),es=ce(`

	const SOBOL_DIRECTIONS_1 = array<u32, 32>(
		0x80000000u, 0xc0000000u, 0xa0000000u, 0xf0000000u,
		0x88000000u, 0xcc000000u, 0xaa000000u, 0xff000000u,
		0x80800000u, 0xc0c00000u, 0xa0a00000u, 0xf0f00000u,
		0x88880000u, 0xcccc0000u, 0xaaaa0000u, 0xffff0000u,
		0x80008000u, 0xc000c000u, 0xa000a000u, 0xf000f000u,
		0x88008800u, 0xcc00cc00u, 0xaa00aa00u, 0xff00ff00u,
		0x80808080u, 0xc0c0c0c0u, 0xa0a0a0a0u, 0xf0f0f0f0u,
		0x88888888u, 0xccccccccu, 0xaaaaaaaau, 0xffffffffu
	);

	const SOBOL_DIRECTIONS_2 = array<u32, 32>(
		0x80000000u, 0xc0000000u, 0x60000000u, 0x90000000u,
		0xe8000000u, 0x5c000000u, 0x8e000000u, 0xc5000000u,
		0x68800000u, 0x9cc00000u, 0xee600000u, 0x55900000u,
		0x80680000u, 0xc09c0000u, 0x60ee0000u, 0x90550000u,
		0xe8808000u, 0x5cc0c000u, 0x8e606000u, 0xc5909000u,
		0x6868e800u, 0x9c9c5c00u, 0xeeee8e00u, 0x5555c500u,
		0x8000e880u, 0xc0005cc0u, 0x60008e60u, 0x9000c590u,
		0xe8006868u, 0x5c009c9cu, 0x8e00eeeeu, 0xc5005555u
	);

	const SOBOL_DIRECTIONS_3 = array<u32, 32>(
		0x80000000u, 0xc0000000u, 0x20000000u, 0x50000000u,
		0xf8000000u, 0x74000000u, 0xa2000000u, 0x93000000u,
		0xd8800000u, 0x25400000u, 0x59e00000u, 0xe6d00000u,
		0x78080000u, 0xb40c0000u, 0x82020000u, 0xc3050000u,
		0x208f8000u, 0x51474000u, 0xfbea2000u, 0x75d93000u,
		0xa0858800u, 0x914e5400u, 0xdbe79e00u, 0x25db6d00u,
		0x58800080u, 0xe54000c0u, 0x79e00020u, 0xb6d00050u,
		0x800800f8u, 0xc00c0074u, 0x200200a2u, 0x50050093u
	);

	const SOBOL_DIRECTIONS_4 = array<u32, 32>(
		0x80000000u, 0x40000000u, 0x20000000u, 0xb0000000u,
		0xf8000000u, 0xdc000000u, 0x7a000000u, 0x9d000000u,
		0x5a800000u, 0x2fc00000u, 0xa1600000u, 0xf0b00000u,
		0xda880000u, 0x6fc40000u, 0x81620000u, 0x40bb0000u,
		0x22878000u, 0xb3c9c000u, 0xfb65a000u, 0xddb2d000u,
		0x78022800u, 0x9c0b3c00u, 0x5a0fb600u, 0x2d0ddb00u,
		0xa2878080u, 0xf3c9c040u, 0xdb65a020u, 0x6db2d0b0u,
		0x800228f8u, 0x400b3cdcu, 0x200fb67au, 0xb00ddb9du
	);

`),ts=be(0).toVar(`sobolPixelIndex`),ns=be(0).toVar(`sobolPathIndex`),rs=be(0).toVar(`sobolBounceIndex`),is=be(0).toVar(`sobolGlobalSeed`),as=D(`
	fn getMaskedSobol( index: u32, directions: array<u32, 32> ) -> u32 {

		var X = 0u;
		for ( var bit = 0u; bit < 32u; bit ++ ) {

			let mask = ( index >> bit ) & 1u;
			X ^= mask * directions[ bit ];

		}
		return X;

	}
`),os=(e=1)=>{if(e<=0)return;let t=e>1?`vec${e}u`:`u32`,n=D(`
		fn sobolReverseBits_${t}( in: ${t} ) -> ${t} {

			var x = in;
			x = ( ( ( x & ${t}( 0xaaaaaaaau ) ) >> ${t}( 1 ) ) | ( ( x & ${t}( 0x55555555u ) ) << ${t}( 1 ) ) );
			x = ( ( ( x & ${t}( 0xccccccccu ) ) >> ${t}( 2 ) ) | ( ( x & ${t}( 0x33333333u ) ) << ${t}( 2 ) ) );
			x = ( ( ( x & ${t}( 0xf0f0f0f0u ) ) >> ${t}( 4 ) ) | ( ( x & ${t}( 0x0f0f0f0fu ) ) << ${t}( 4 ) ) );
			x = ( ( ( x & ${t}( 0xff00ff00u ) ) >> ${t}( 8 ) ) | ( ( x & ${t}( 0x00ff00ffu ) ) << ${t}( 8 ) ) );
			return ( ( x >> ${t}( 16 ) ) | ( x << ${t}( 16 ) ) );

		}
	`),r=D(`
		fn sobolHashCombine_${t}( seed: u32, v: ${t} ) -> ${t} {

			return ${t}( seed ) ^ ( v + ${t}( ( seed << 6 ) + ( seed >> 2 ) ) );

		}
	`),i=D(`
		fn sobolLaineKarrasPermutation_${t}( in: ${t}, seed: ${t} ) -> ${t} {

			var x = in;
			x += seed;
			x ^= x * 0x6c50b47cu;
			x ^= x * 0xb82f1e52u;
			x ^= x * 0xc7afe638u;
			x ^= x * 0x8d22f6e6u;
			return x;

		}
	`);return{reverseBits:n,hashCombine:r,lkPermutation:i,scramble:s`
		fn nestedUniformScrambleBase2_${t}( x: ${t}, seed: ${t} ) -> ${t} {

			var res = ${i}( x, seed );
			res = ${n}( res );
			return res;

		}
	`}},ss=Array.from({length:5},(e,t)=>os(t)),cs=e=>{let t=e>1?`vec${e}f`:`f32`,n=e=>O`f32( ${ss[1].reverseBits}( ${as}( index, ${e} ) ) & 0x00ffffffu )`,r;return r=e===1?n(`SOBOL_DIRECTIONS_1`):e===2?O`vec2f(
			${n(`SOBOL_DIRECTIONS_1`)},
			${n(`SOBOL_DIRECTIONS_2`)},
		)`:e===3?O`vec3f(
			${n(`SOBOL_DIRECTIONS_1`)},
			${n(`SOBOL_DIRECTIONS_2`)},
			${n(`SOBOL_DIRECTIONS_3`)},
		)`:O`vec4f(
			${n(`SOBOL_DIRECTIONS_1`)},
			${n(`SOBOL_DIRECTIONS_2`)},
			${n(`SOBOL_DIRECTIONS_3`)},
			${n(`SOBOL_DIRECTIONS_4`)},
		)`,s`
		${[es]}
		fn generateSobolPoint${e}( index: u32 ) -> ${t} {

			return ${r} * ${$o};

		}
	`},ls=Array.from({length:5},(e,t)=>t>0?cs(t):null),us=D(`
	fn sobolHash( in: u32 ) -> u32 {

		var x = in;
		// finalizer from murmurhash3
		x ^= x >> 16;
		x *= 0x85ebca6bu;
		x ^= x >> 13;
		x *= 0xc2b2ae35u;
		x ^= x >> 16;
		return x;

	}
`),ds=s`
	fn sobolGetSeed( effect: u32 ) -> u32 {

		return ${us}(
			${ss[1].hashCombine}(
				${ss[1].hashCombine}(
					${ss[1].hashCombine}(
						${us}( ${rs} ),
						${ts}
					),
					${is}
				),
				effect
			)
		);

	}
`,fs=(e=1)=>{if(e<=0)return;let t=e>1?`vec${e}u`:`u32`,n=e>1?`vec${e}f`:`f32`,r=`1u`;return e===2?r=`vec2( 1u, 2u )`:e===3?r=`vec3( 1u, 2u, 3u )`:e===4&&(r=`vec4( 1u, 2u, 3u, 4u )`),s`
		fn sobol${e}( effect: u32 ) -> ${n} {

			let seed = ${ds}( effect );
			let index = ${ns};

			let shuffle_seed = ${ss[1].hashCombine}( seed, 0u );
			let shuffled_index = ${ss[1].scramble}( ${ss[1].reverseBits}( index ), shuffle_seed );
			let sobol_pt = ${ls[e]}( shuffled_index );
			var result = ${t}( sobol_pt * 16777216.0 );

			let seed2 = ${ss[e].hashCombine}( seed, ${r} );
			result = ${ss[e].scramble}( result, seed2 );

			return ${$o} * ${n}( result >> ${t}( 8 ) );

		}
	`},ps=fs(1),ms=fs(2),hs=fs(3),gs=fs(4),_s=s`
	fn sobolInit( globalSeed: u32, pixel: vec2u, pathIndex: u32, bounceIndex: u32 ) -> void {

		${ts} = ( pixel.x << 16 ) | pixel.y;
		${ns} = pathIndex;
		${rs} = bounceIndex;
		${is} = globalSeed;

	}
`,vs=s`
	fn sobolNextBounce() -> void {

		${rs}++;

	}
`;function ys(e,t=Math.random){for(let n=e.length-1;n>0;n--){let r=~~((t()-1e-6)*n),i=e[n];e[n]=e[r],e[r]=i}}function bs(e,t){e.fill(0);for(let n=0;n<t;n++)e[n]=1}var xs=class{constructor(e){this.count=0,this.size=-1,this.sigma=-1,this.radius=-1,this.lookupTable=null,this.score=null,this.binaryPattern=null,this.resize(e),this.setSigma(1.5)}findVoid(){let{score:e,binaryPattern:t}=this,n=1/0,r=-1;for(let i=0,a=t.length;i<a;i++){if(t[i]!==0)continue;let a=e[i];a<n&&(n=a,r=i)}return r}findCluster(){let{score:e,binaryPattern:t}=this,n=-1/0,r=-1;for(let i=0,a=t.length;i<a;i++){if(t[i]!==1)continue;let a=e[i];a>n&&(n=a,r=i)}return r}setSigma(e){if(e===this.sigma)return;let t=~~(Math.sqrt(20*e**2)+1),n=2*t+1,r=new Float32Array(n*n),i=e*e;for(let e=-t;e<=t;e++)for(let a=-t;a<=t;a++){let o=(t+a)*n+e+t,s=e*e+a*a;r[o]=Math.E**(-s/(2*i))}this.lookupTable=r,this.sigma=e,this.radius=t}resize(e){this.size!==e&&(this.size=e,this.score=new Float32Array(e*e),this.binaryPattern=new Uint8Array(e*e))}invert(){let{binaryPattern:e,score:t,size:n}=this;t.fill(0);for(let t=0,r=e.length;t<r;t++)if(e[t]===0){let r=~~(t/n),i=t-r*n;this.updateScore(i,r,1),e[t]=1}else e[t]=0}updateScore(e,t,n){let{size:r,score:i,lookupTable:a}=this,o=this.radius,s=2*o+1;for(let c=-o;c<=o;c++)for(let l=-o;l<=o;l++){let u=a[(o+l)*s+c+o],d=e+c;d=d<0?r+d:d%r;let f=t+l;f=f<0?r+f:f%r;let p=f*r+d;i[p]+=n*u}}addPointIndex(e){this.binaryPattern[e]=1;let t=this.size,n=~~(e/t),r=e-n*t;this.updateScore(r,n,1),this.count++}removePointIndex(e){this.binaryPattern[e]=0;let t=this.size,n=~~(e/t),r=e-n*t;this.updateScore(r,n,-1),this.count--}copy(e){this.resize(e.size),this.score.set(e.score),this.binaryPattern.set(e.binaryPattern),this.setSigma(e.sigma),this.count=e.count}},Ss=class{constructor(){this.random=Math.random,this.sigma=1.5,this.size=64,this.majorityPointsRatio=.1,this.samples=new xs(1),this.savedSamples=new xs(1)}generate(){let{samples:e,savedSamples:t,sigma:n,majorityPointsRatio:r,size:i}=this;e.resize(i),e.setSigma(n);let a=Math.floor(i*i*r),o=e.binaryPattern;bs(o,a),ys(o,this.random);for(let t=0,n=o.length;t<n;t++)o[t]===1&&e.addPointIndex(t);for(;;){let t=e.findCluster();e.removePointIndex(t);let n=e.findVoid();if(t===n){e.addPointIndex(t);break}e.addPointIndex(n)}let s=new Uint32Array(i*i);t.copy(e);let c;for(c=e.count-1;c>=0;){let t=e.findCluster();e.removePointIndex(t),s[t]=c,c--}let l=i*i;for(c=t.count;c<l/2;){let e=t.findVoid();t.addPointIndex(e),s[e]=c,c++}for(t.invert();c<l;){let e=t.findCluster();t.removePointIndex(e),s[e]=c,c++}return{data:s,maxValue:l}}};function Cs(e){return e>=3?4:e}function ws(e){switch(e){case 1:return Qt;case 2:return $e;default:return le}}var Ts=class extends S{constructor(e=64,t=1){super(new Float32Array(4),1,1,le,Ie),this.minFilter=ke,this.magFilter=ke,this.size=e,this.channels=t,this.update()}update(){let e=this.channels,t=this.size,n=new Ss;n.channels=e,n.size=t;let r=Cs(e),i=ws(r);(this.image.width!==t||i!==this.format)&&(this.image.width=t,this.image.height=t,this.image.data=new Float32Array(t**2*r),this.format=i,this.dispose());let a=this.image.data;for(let t=0,i=e;t<i;t++){let e=n.generate(),i=e.data,o=e.maxValue;for(let e=0,n=i.length;e<n;e++){let n=i[e]/o;a[e*r+t]=n}}this.needsUpdate=!0}},Es=e({rand1:()=>Is,rand2:()=>Fs,rand3:()=>Ps,rand4:()=>Ns,rngInit:()=>js,rngNextBounce:()=>Ms}),Ds=64,Os=new Ts(Ds,1),ks=A(Os),As=i(0).toVar(`blueDitherSeed`),js=s`
	fn blueDitherInitialize( globalSeed: u32, pixel: vec2u, pathIndex: u32, bounceIndex: u32 ) -> void {

		let coord = vec2i( pixel % vec2u( ${Ds}u ) );
		${As} = textureLoad( ${ks}, coord, 0 );
		${_s}( globalSeed, vec2u( 0 ), pathIndex, bounceIndex );

	}
`,Ms=s`
	fn blueDitherNextBounce() -> void {

		${vs}();

	}
`,Ns=s`
	fn blueDitherRand4( effect: u32 ) -> vec4f {

		// Get the scrambled sobol stratified sample
		let stratifiedSample = ${gs}( effect );

		// offset it by the blue noise seed and dimension rotation
		return fract( stratifiedSample + ${As}.r );

	}
`,Ps=s`
	fn blueDitherRand3( effect: u32 ) -> vec3f {

		return ${Ns}( effect ).xyz;

	}
`,Fs=s`
	fn blueDitherRand2( effect: u32 ) -> vec2f {

		return ${Ns}( effect ).xy;

	}
`,Is=s`
	fn blueDitherRand1( effect: u32 ) -> f32 {

		return ${Ns}( effect ).x;

	}
`,Ls=Uo,Rs=Qo,zs=Es,Bs=2147483648,Vs=1073741824,Hs=1073741823,Us=1e-6,Ws=D(`
	fn loadArrayTexel( tex: texture_2d_array<f32>, pixel: vec2u ) -> vec4f {

		return vec4f(
			textureLoad( tex, pixel, 0, 0 ).r,
			textureLoad( tex, pixel, 1, 0 ).r,
			textureLoad( tex, pixel, 2, 0 ).r,
			textureLoad( tex, pixel, 3, 0 ).r,
		);

	}
`),Gs=D(`
	fn loadTexel( tex: texture_2d<f32>, pixel: vec2u ) -> vec4f {

		return textureLoad( tex, pixel, 0 );

	}
`);function Ks(e,t,n){return s`
		fn ${e}( tex: ${t}, coord: vec2f, nearest: u32 ) -> vec4f {

			// Manual bilinear filtering using textureLoad to support filterable float32 textures
			// on all devices
			let size = vec2f( textureDimensions( tex ) );

			// the path tracer stores its color rows top down
			let texelCoord = vec2f( coord.x, 1.0 - coord.y ) * size;
			if ( nearest != 0u ) {

				return ${n}( tex, vec2u( clamp( vec2i( floor( texelCoord ) ), vec2i( 0 ), vec2i( size ) - 1 ) ) );

			}

			let pxCoord = texelCoord - 0.5;
			let px = vec2i( floor( pxCoord ) );
			let fr = fract( pxCoord );

			// get the four sibling samples
			let s00 = ${n}( tex, vec2u( clamp( px,                 vec2i( 0 ), vec2i( size ) - 1 ) ) );
			let s10 = ${n}( tex, vec2u( clamp( px + vec2i( 1, 0 ), vec2i( 0 ), vec2i( size ) - 1 ) ) );
			let s01 = ${n}( tex, vec2u( clamp( px + vec2i( 0, 1 ), vec2i( 0 ), vec2i( size ) - 1 ) ) );
			let s11 = ${n}( tex, vec2u( clamp( px + vec2i( 1, 1 ), vec2i( 0 ), vec2i( size ) - 1 ) ) );

			// interpolate on the x axis
			let y0 = mix( s00, s10, fr.x );
			let y1 = mix( s01, s11, fr.x );

			// then y
			return mix( y0, y1, fr.y );

		}
	`}var qs=Ks(`sampleArrayTexel`,`texture_2d_array<f32>`,Ws),Js=Ks(`sampleTexel`,`texture_2d<f32>`,Gs),Ys=D(`
	fn clampColor( color: vec4f, maxValue: f32, clampNegative: u32 ) -> vec4f {

		var result = color;
		if ( maxValue > 0.0 ) {

			result = min( result, vec4f( maxValue ) );

		}

		if ( clampNegative != 0u ) {

			result = max( result, vec4f( 0.0 ) );

		}

		return result;

	}
`),Xs=class extends p{get texture(){return this._texNode.value}set texture(e){!!e.isArrayTexture!=!!this.texture.isArrayTexture&&(this.needsUpdate=!0),this._texNode.value=e}get fromTexture(){return this._fromTexNode.value}set fromTexture(e){this._fromTexNode.value=e}get sampleCountTexture(){return this._sampleCountTexNode.value}set sampleCountTexture(e){this._sampleCountTexNode.value=e}get toneMapping(){return this._toneMapping.toneMapping}set toneMapping(e){this._toneMapping.setToneMapping(e)}get transition(){return this._transitionUniform.value}set transition(e){this._transitionUniform.value=e}get nearest(){return this._nearestUniform.value===1}set nearest(e){this._nearestUniform.value=+!!e}get showPreview(){return this._showPreviewUniform.value===1}set showPreview(e){this._showPreviewUniform.value=+!!e}get blending(){return this._blending}set blending(e){this._blending!==e&&(this._blending=e,this.needsUpdate=!0)}get maxValue(){return this._maxValueUniform.value}set maxValue(e){this._maxValueUniform.value=e}get clampNegative(){return this._clampNegativeUniform.value===1}set clampNegative(e){this._clampNegativeUniform.value=+!!e}get exposure(){return this._toneMapping.exposureNode.value}set exposure(e){this._toneMapping.exposureNode.value=e}customProgramCacheKey(){return super.customProgramCacheKey()+(this.texture.isArrayTexture?`-output`:`-rgba`)}constructor(e){super();let t=A(zo());this._texNode=t;let n=A(zo());this._fromTexNode=n;let r=A(Bo());this._sampleCountTexNode=r;let a=g(Ce()),o=l(1);this._transitionUniform=o;let c=l(0,`uint`);this._nearestUniform=c;let u=l(0,`uint`);this._showPreviewUniform=u;let d=l(0);this._maxValueUniform=d;let f=l(0,`uint`);this._clampNegativeUniform=f;let p=te(()=>this.texture.isArrayTexture?qs(t,a,c):Js(t,a,c)),m=s`
			fn fade( color: vec4f, uv: vec2f ) -> vec4f {

				if ( ${u} == 0u ) {

					return color;

				}

				let preview = ${qs}( ${n}, uv, ${c} );

				// the sample count of the pixel under this uv. The path tracer stores its rows top down
				let countSize = textureDimensions( ${r} );
				let topDownUv = vec2f( uv.x, 1.0 - uv.y );
				let lastPixel = countSize - 1u;
				let pixel = min( vec2u( topDownUv * vec2f( countSize ) ), lastPixel );
				let samples = textureLoad( ${r}, pixel, 0 ).r & ~${Bs}u;

				// the preview alone until the render has a sample here
				let hasSamples = samples > 0u;
				let weight = select( 0.0, ${o}, hasSamples );

				// mix the two as they'd be drawn, each color weighted by its coverage
				let alpha = mix( preview.a, color.a, weight );
				let previewDrawn = preview.rgb * preview.a;
				let colorDrawn = color.rgb * color.a;
				let drawn = mix( previewDrawn, colorDrawn, weight );

				// back to a color the blend multiplies by alpha, none where nothing is covered
				let isCovered = alpha > ${Us};
				let rgb = select( vec3f( 0.0 ), drawn / alpha, isCovered );
				return vec4f( rgb, alpha );

			}
		`,h=Ve(0,1,m(p(),a));this._toneMapping=h,this.transparent=!0,this.colorNode=Ys(i(h.rgb,h.a),d,f),this.outputNode=i(this.colorNode.rgb,this.colorNode.a.mul(we)),this.setValues(e)}},Zs=s`
	fn debugHeatColor( t: f32 ) -> vec3f {

		let r = clamp( 1.5 - abs( 4.0 * t - 3.0 ), 0.0, 1.0 );
		let g = clamp( 1.5 - abs( 4.0 * t - 2.0 ), 0.0, 1.0 );
		let b = clamp( 1.5 - abs( 4.0 * t - 1.0 ), 0.0, 1.0 );
		return vec3f( r, g, b );

	}
`,Qs=new w({tlasCount:`uint`,blasCount:`uint`,didHit:`bool`,dist:`float`},`DebugBoundsResult`);function $s(e,t){let{objects:n}=e.storage,{getTriangleIndices:r,getVertexPosition:i}=e.fns,{materials:a}=t.storage,o=l(new E),c=l(new E),u=l(1),d=l(1),f=l(0),p=l(64),m=be(0).toVar(`bvh_debugBoundsLevel`),h=wt(1).toVar(`bvh_debugRayScalar`),g=wt(0).toVar(`bvh_debugMaterialSide`),_=s`
		fn debugGetBoundsOrder( ray: ${J}, splitAxis: u32, node: ${ka} ) -> bool {

			return ray.direction[ splitAxis ] >= 0.0;

		}
	`,v=s`
		fn debugIntersectsBounds( ray: ${J}, bounds: ${Oa}, result: ptr<function, ${Qs}> ) -> u32 {

			let boundsMin = vec3( bounds.min[ 0 ], bounds.min[ 1 ], bounds.min[ 2 ] );
			let boundsMax = vec3( bounds.max[ 0 ], bounds.max[ 1 ], bounds.max[ 2 ] );

			let invDir = 1.0 / ray.direction;
			let tMinPlane = ( boundsMin - ray.origin ) * invDir;
			let tMaxPlane = ( boundsMax - ray.origin ) * invDir;

			let tMinHit = min( tMinPlane, tMaxPlane );
			let tMaxHit = max( tMinPlane, tMaxPlane );

			let t0 = max( max( tMinHit.x, tMinHit.y ), tMinHit.z );
			let t1 = min( min( tMaxHit.x, tMaxHit.y ), tMaxHit.z );

			let dist = max( t0, 0.0 );
			if ( t1 < dist ) {

				return 0u;

			} else if ( result.didHit && dist * ${h} >= result.dist ) {

				return 0u;

			}

			if ( ${m} == 1u ) {

				result.blasCount = result.blasCount + 1u;

			} else {

				result.tlasCount = result.tlasCount + 1u;

			}

			return 1u;

		}
	`,y=s`
		fn debugIntersectRange( ray: ${J}, offset: u32, count: u32, indexOffset: u32, attributesOffset: u32, result: ptr<function, ${Qs}> ) -> bool {

			var didHit = false;
			if ( ${f} > 0.5 ) {

				for ( var ti = offset; ti < offset + count; ti = ti + 1u ) {

					let indices = ${r}( ti, indexOffset );
					let a = ${i}( indices.x, attributesOffset );
					let b = ${i}( indices.y, attributesOffset );
					let c = ${i}( indices.z, attributesOffset );

					var triResult = ${no}( ray, a, b, c, 0.0 );
					triResult.dist *= ${h};
					if ( triResult.didHit && ( ! result.didHit || triResult.dist < result.dist ) ) {

						// cull faces that don't match the material side
						if ( ${g} != 0.0 && triResult.side != ${g} ) {

							continue;

						}

						result.didHit = true;
						result.dist = triResult.dist;
						didHit = true;

					}

				}

			}

			return didHit;

		}
	`,b=s`
		fn debugTransformRay( ray: ptr<function, ${J}>, objectIndex: u32 ) -> bool {

			let objectInfo = ${n}[ objectIndex ];
			let toLocal = objectInfo.inverseMatrixWorld;
			ray.origin = ( toLocal * vec4f( ray.origin, 1.0 ) ).xyz;
			ray.direction = ( toLocal * vec4f( ray.direction, 0.0 ) ).xyz;

			let len = length( ray.direction );
			ray.direction = ray.direction / len;
			${h} = 1.0 / len;

			${g} = ${a}[ objectInfo.materialIndex ].side;
			${m} = 1u;
			return true;

		}
	`,x=s`
		fn debugResetLevel( objectIndex: u32 ) -> void {

			${h} = 1.0;
			${m} = 0u;

		}
	`,S=e.getShapecastFn({name:`debugBoundsCount`,shapeStruct:J,resultStruct:Qs,boundsOrderFn:_,intersectsBoundsFn:v,intersectRangeFn:y,transformShapeFn:b,resetShapeFn:x}),C=s`
		fn debugBounds( vUv: vec2f ) -> vec4f {

			let ndc = vUv * 2.0 - vec2f( 1.0 );
			var ray = ${ro}( ndc, ${o}, ${c} );

			// count the boxes the ray crosses, pruning those behind the nearest hit surface
			var result: ${Qs};
			${S}( ray, &result );

			let tlas = select( 0u, result.tlasCount, ${u} > 0.5 );
			let blas = select( 0u, result.blasCount, ${d} > 0.5 );
			let count = tlas + blas;

			let t = clamp( f32( count ) / max( ${p}, 1.0 ), 0.0, 1.0 );

			return vec4f( ${Zs}( t ), 1.0 );

		}
	`;return C.uniforms={cameraToModelMatrix:o,inverseProjectionMatrix:c,displayTLAS:u,displayBLAS:d,stopAtSurface:f,saturationCount:p},C}var X=class{get computeNode(){return this.kernel.computeNode}get workgroupSize(){return this.kernel.workgroupSize}set needsUpdate(e){this.setWorkgroupSize(...this.workgroupSize)}constructor(e,t={}){let{workgroupSize:n=[64],context:r={}}=t;this._fn=e,this.kernel=null,this.context=r,this.setWorkgroupSize(...n)}defineUniformAccessors(e){for(let t in e){if(t in this)throw Error(`ComputeNode: Uniform name ${t} is already defined.`);let n=e[t];n.isStorageBufferNode&&!n.name&&n.setName(`kernel_${t}`),`value`in n&&Object.defineProperty(this,t,{get(){return e[t].value},set(n){e[t].value=n}})}}setWorkgroupSize(e=64,t=1,n=1){let r=this._fn.context(this.context);return r.parameters=this._fn.parameters,this.kernel?.dispose(),this.kernel=r.computeKernel([e,t,n]),this}dispose(){this.kernel?.dispose(),this.kernel=null}getDispatchSize(e=1,t=1,n=1,r=[]){let[i,a,o]=this.workgroupSize;return r.length=3,r[0]=Math.ceil(e/i),r[1]=Math.ceil(t/a),r[2]=Math.ceil(n/o),r}},ec=q(`random.rngInit`,_s),tc=q(`random.rngNextBounce`,vs),nc=q(`random.rand1`,ps),rc=q(`random.rand2`,ms),ic=q(`random.rand3`,hs),ac=q(`random.rand4`,gs),oc=D(`

	fn inverse(m: mat3x3f) -> mat3x3f {
		var adj: mat3x3f;
		adj[0][0] =   (m[1][1] * m[2][2] - m[2][1] * m[1][2]);
		adj[1][0] = - (m[1][0] * m[2][2] - m[2][0] * m[1][2]);
		adj[2][0] =   (m[1][0] * m[2][1] - m[2][0] * m[1][1]);
		adj[0][1] = - (m[0][1] * m[2][2] - m[2][1] * m[0][2]);
		adj[1][1] =   (m[0][0] * m[2][2] - m[2][0] * m[0][2]);
		adj[2][1] = - (m[0][0] * m[2][1] - m[2][0] * m[0][1]);
		adj[0][2] =   (m[0][1] * m[1][2] - m[1][1] * m[0][2]);
		adj[1][2] = - (m[0][0] * m[1][2] - m[1][0] * m[0][2]);
		adj[2][2] =   (m[0][0] * m[1][1] - m[1][0] * m[0][1]);

		let det = ( m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1])
			- m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0])
			+ m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]));

		return adj * ( 1.0 / det );
	}

`),sc=D(`

	fn getBasisFromNormal( normal: vec3f ) -> mat3x3f {

		var other: vec3f;
		if ( abs( normal.x ) > 0.5 ) {

			other = vec3f( 0.0, 1.0, 0.0 );

		} else {

			other = vec3f( 1.0, 0.0, 0.0 );

		}

		let ortho = normalize( cross( normal, other ) );
		let ortho2 = normalize( cross( normal, ortho ) );
		return mat3x3f( ortho2, ortho, normal );

	}

`),cc=D(`

	fn iorToF0( ior: f32 ) -> f32 {
		let r = ( 1.0 - ior ) / ( 1.0 + ior );
		return r * r;
	}

`),lc=D(`

	fn iorToF0General( transmittedIor: f32, incidentIor: f32 ) -> f32 {

		let r = ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor );
		return r * r;

	}

`),uc=D(`

	fn iorToF0GeneralVec( transmittedIor: vec3f, incidentIor: vec3f ) -> vec3f {

		let v = ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor );
		return v * v;

	}

`),dc=D(`

	fn fresnel0ToIor( f0: vec3f ) -> vec3f {

		let sqrtF0 = sqrt( f0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );

	}

`),fc=D(`

	fn schlickFresnel( cosine: f32, f0: f32 ) -> f32 {

		return f0 + ( 1.0 - f0 ) * pow( max( 1.0 - cosine, 0.0 ), 5.0 );

	}

`),pc=D(`

	fn schlickFresnelVec( cosine: f32, f0: vec3f, f90: vec3f ) -> vec3f {

		return f0 + ( f90 - f0 ) * pow( max( 1.0 - cosine, 0.0 ), 5.0 );

	}

`),mc=D(`

	fn totalInternalReflection( cosTheta: f32, eta: f32 ) -> bool {

		let sinTheta = sqrt( 1.0 - cosTheta * cosTheta );
		return eta * sinTheta > 1.0;

	}

`),hc=D(`

	fn totalInternalReflectionVec( cosTheta: f32, eta: vec3f ) -> vec3<bool> {

		let sinTheta = sqrt( 1.0 - cosTheta * cosTheta );
		return eta * sinTheta > vec3f( 1.0 );

	}

`);D(`

	fn evaluateFresnel( cosine: f32, eta: f32, f0: vec3f, f90: vec3f ) -> vec3f {

		if ( totalInternalReflection( cosine, eta ) ) {

			return f90;

		}

		return f0 + ( f90 - f0 ) * pow( max( 1.0 - cosine, 0.0 ), 5.0 );
	}

`,[mc]);var gc=D(`

	fn dielectricFresnel( cosThetaI: f32, eta: f32 ) -> f32 {

		// https://schuttejoe.github.io/post/disneybsdf/
		let ni = eta;
		let nt = 1.0;

		// Check for total internal reflection
		let sinThetaISq = 1.0 - cosThetaI * cosThetaI;
		let sinThetaTSq = eta * eta * sinThetaISq;
		if ( sinThetaTSq >= 1.0 ) {

			return 1.0;

		}

		let sinThetaT = sqrt( sinThetaTSq );
		let cosThetaT = sqrt( max( 0.0, 1.0 - sinThetaT * sinThetaT ) );
		let rParallel = ( ( nt * cosThetaI ) - ( ni * cosThetaT ) ) / ( ( nt * cosThetaI ) + ( ni * cosThetaT ) );
		let rPerpendicular = ( ( ni * cosThetaI ) - ( nt * cosThetaT ) ) / ( ( ni * cosThetaI ) + ( nt * cosThetaT ) );
		return ( rParallel * rParallel + rPerpendicular * rPerpendicular ) / 2.0;

	}

`),_c=D(`

	fn disneyFresnel( wo: vec3f, wi: vec3f, wh: vec3f, f0: f32, eta: f32, metalness: f32 ) -> f32 {

		let dotHV = dot( wo, wh );
		if ( totalInternalReflection( dotHV, eta ) ) {

			return 1.0;

		}

		let dotHL = dot( wi, wh );
		let dielectricF = dielectricFresnel( abs( dotHV ), eta );
		let metallicF = schlickFresnel( dotHL, f0 );

		return mix( dielectricF, metallicF, metalness );

	}

`,[mc,gc,fc]),vc=D(`

	fn isTerminatingScatter( scatterRec: ScatterRecord ) -> bool {

		return scatterRec.pdf <= 0;

	}

`,[ln]),yc=s`

	fn clampPathContribution( contribution: vec3f, pathDepth: u32 ) -> vec3f {

		let limit = select( ${K(`clampIndirect`)}, ${K(`clampDirect`)}, pathDepth <= 1u ) * 3.0;
		if ( limit <= 0.0 ) {

			return contribution;

		}

		let strength = dot( abs( contribution ), vec3f( 1.0 ) );
		if ( strength > limit ) {

			return contribution * ( limit / strength );

		}

		return contribution;

	}

`,bc=D(`

	fn applyWrap( v: f32, wrapMode: i32 ) -> f32 {

		var res = v;
		if ( wrapMode == 1 ) {

			// ClampToEdge
			res = clamp( res, 0.0, 1.0 );

		} else if ( wrapMode == 2 ) {

			// MirroredRepeat
			res = 1.0 - abs( 2.0 * fract( res * 0.5 ) - 1.0 );

		} else {

			// Repeat
			res = fract( res );

		}

		return res;

	}

`),xc=D(`

	fn offsetRayOrigin( point: vec3f, direction: vec3f, geometricNormal: vec3f ) -> vec3f {

		let normal = normalize( select( -geometricNormal, geometricNormal, dot( direction, geometricNormal ) >= 0.0 ) );
		let intScale = 256.0;
		let integerOffset = vec3i( intScale * normal );
		let pointBits = bitcast<vec3i>( point );
		let signedOffset = select( integerOffset, -integerOffset, point < vec3f( 0.0 ) );
		let offsetPoint = bitcast<vec3f>( pointBits + signedOffset );
		let origin = 1.0 / 32.0;
		let floatScale = 1.0 / 65536.0;
		return select( offsetPoint, point + floatScale * normal, abs( point ) < vec3f( origin ) );

	}

`),Sc=s`
	fn linearTextureLoad( tex: texture_2d<f32>, index: u32 ) -> vec4f {

		let width = textureDimensions( tex ).x;
		return textureLoad( tex, vec2u( index % width, index / width ), 0 );

	}
`,Cc=s`
	fn linearTextureLoadUint( tex: texture_2d<u32>, index: u32 ) -> vec4u {

		let width = textureDimensions( tex ).x;
		return textureLoad( tex, vec2u( index % width, index / width ), 0 );

	}
`,wc=D(`

	fn wrapTexelIndex( i: i32, size: i32, wrapMode: i32 ) -> i32 {

		if ( wrapMode == 0 ) {

			// Repeat wraps to the opposite edge
			return ( ( i % size ) + size ) % size;

		}

		// ClampToEdge and MirroredRepeat both fold back onto the edge texel
		return clamp( i, 0, size - 1 );

	}

`),Tc=(e,t=`getTextureSize`)=>s`

	fn ${t}( packed: i32 ) -> vec2f {

		let info = textureLoad( ${e}, vec2i( packed & 0x3FFFFF, 0 ), 0 );
		return vec2f( vec2u( info.y & 0xFFFFu, info.y >> 16u ) );

	}
`,Ec=(e,t,n=`sampleTexel`)=>s`

	fn ${n}( uv: vec2f, packed: i32, lod: f32 ) -> vec4f {

		let texIndex = packed & 0x3FFFFF;
		let wrapS    = ( packed >> 25 ) & 0x3;
		let wrapT    = ( packed >> 27 ) & 0x3;
		let nearest  = ( packed >> 29 ) & 0x1;
		let srgb     = ( packed >> 30 ) & 0x1;

		// look up the texture's rect and page within the atlas
		let info   = textureLoad( ${e}, vec2i( texIndex, 0 ), 0 );
		let offset = vec2f( vec2u( info.x & 0xFFFFu, info.x >> 16u ) );
		let size   = vec2f( vec2u( info.y & 0xFFFFu, info.y >> 16u ) );
		let page   = i32( info.z & 0xFFFFu );

		// wrap is applied on the logical uv first, then remapped into the tile
		let wrappedUv = vec2f(
			${bc}( uv.x, wrapS ),
			${bc}( uv.y, wrapT ),
		);

		if ( nearest == 1 ) {

			let tileTexel = clamp( vec2i( wrappedUv * size ), vec2i( 0 ), vec2i( size ) - vec2i( 1 ) );
			var texel = textureLoad( ${t}, vec2i( offset ) + tileTexel, page, 0 );
			if ( srgb == 1 ) {

				texel = vec4f( ${Xe(Nt(`texel.rgb`,`vec3`))}, texel.a );

			}

			return texel;

		} else {

			// The tile's neighbors in the atlas are unrelated textures, so hardware
			// filtering cannot supply the taps that fall outside it. Filter here instead
			// and resolve each tap through the wrap mode.
			let texelPos = wrappedUv * size - vec2f( 0.5 );
			let basePos = floor( texelPos );
			let base = vec2i( basePos );
			let f = texelPos - basePos;

			let intSize = vec2i( size );
			let x0 = ${wc}( base.x,     intSize.x, wrapS );
			let x1 = ${wc}( base.x + 1, intSize.x, wrapS );
			let y0 = ${wc}( base.y,     intSize.y, wrapT );
			let y1 = ${wc}( base.y + 1, intSize.y, wrapT );

			let tile = vec2i( offset );
			var c00 = textureLoad( ${t}, tile + vec2i( x0, y0 ), page, 0 );
			var c10 = textureLoad( ${t}, tile + vec2i( x1, y0 ), page, 0 );
			var c01 = textureLoad( ${t}, tile + vec2i( x0, y1 ), page, 0 );
			var c11 = textureLoad( ${t}, tile + vec2i( x1, y1 ), page, 0 );
			if ( srgb == 1 ) {

				c00 = vec4f( ${Xe(Nt(`c00.rgb`,`vec3`))}, c00.a );
				c10 = vec4f( ${Xe(Nt(`c10.rgb`,`vec3`))}, c10.a );
				c01 = vec4f( ${Xe(Nt(`c01.rgb`,`vec3`))}, c01.a );
				c11 = vec4f( ${Xe(Nt(`c11.rgb`,`vec3`))}, c11.a );

			}

			return mix(
				mix( c00, c10, f.x ),
				mix( c01, c11, f.x ),
				f.y,
			);

		}

	}
`,Z=e=>(t,...n)=>{let r=O(t,...n);return t=>t.getContext().shadingModel.features.isUsed(e)?r:``},Dc=D(`

	fn sampleSphere( uv: vec2f ) -> vec3f {

		let u = ( uv.x - 0.5 ) * 2.0;
		let t = uv.y * PI * 2.0;
		let f = sqrt( 1.0 - u * u );

		return vec3f( f * cos( t ), f * sin( t ), u );

	}

`,[N]),Oc=D(`

	fn diffuseDirection( wo: vec3f, uv: vec2f ) -> vec3f {

		var lightDirection = sampleSphere( uv );
		lightDirection.z += 1.0;
		lightDirection = normalize( lightDirection );

		return lightDirection;

	}

`,[Dc]),kc=s`

	// TODO: replace the fixed clearcoat weight and "woClearcoat" with generic layers, each taking its share of the weight
	// in turn from an array of layers
	fn getLobeWeights( wo: vec3f, wi: vec3f, woClearcoat: vec3f, wh: vec3f, clearcoatIor: f32, surf: SurfaceRecord ) -> ${tt} {

		var weights: ${tt};
		var remaining = 1.0;

		// without clearcoat the weight keeps its zero initial value, so the lobe is never selected
		${Z(`CLEARCOAT`)`
			let clearcoatF0 = ${cc}( clearcoatIor );
			let clearcoatFresnel = ${fc}( saturate( woClearcoat.z ), clearcoatF0 );
			weights.clearcoat = surf.clearcoat * clearcoatFresnel;
			remaining -= weights.clearcoat;
		`}

		// this specular lobe only handles the opaque portion of the specular
		let fEstimate = ${_c}( wo, wi, wh, surf.f0, surf.eta, surf.metalness );
		weights.specular = remaining * ( surf.metalness + ( 1.0 - surf.metalness ) * ( 1.0 - surf.transmission ) * fEstimate );
		remaining -= weights.specular;

		// the transmission lobe covers both the reflected and refracted halves of the transmissive portion
		weights.transmission = remaining * surf.transmission;
		remaining -= weights.transmission;

		weights.diffuse = remaining;

		return weights;

	}

`,Ac=D(`

	fn equirectDirectionToUv(direction: vec3f) -> vec2f {

		// from Spherical.setFromCartesianCoords
		var uv = vec2f( atan2( direction.z, direction.x ), acos( direction.y ) );
		uv /= vec2f( 2.0 * PI, PI );

		// apply adjustments to get values in range [0, 1] and y right side up
		uv.x += 0.5;
		uv.y = 1.0 - uv.y;
		return uv;

	}

`),jc=D(`

	fn sampleHemisphere( n: vec3f, uv: vec2f ) -> vec3f {

		// https://www.rorydriscoll.com/2009/01/07/better-sampling/
		// https://graphics.pixar.com/library/OrthonormalB/paper.pdf
		let sign = select( sign( n.z ), 1.0, n.z == 0.0 );
		let a = - 1.0 / ( sign + n.z );
		let b = n.x * n.y * a;
		let b1 = vec3( 1.0 + sign * n.x * n.x * a, sign * b, - sign * n.x );
		let b2 = vec3( b, sign + n.y * n.y * a, - n.y );

		let r = sqrt( uv.x );
		let theta = 2.0 * PI * uv.y;
		let x = r * cos( theta );
		let y = r * sin( theta );
		return x * b1 + y * b2 + sqrt( 1.0 - uv.x ) * n;

	}

`,[N]),Mc=.001,Nc=D(`

	fn sampleHenyeyGreenstein( d: vec3f, g: f32, uv: vec2f ) -> vec3f {

		var cosTheta = 1.0 - 2.0 * uv.x;
		if ( abs( g ) > ${Mc} ) {

			let sqrTerm = ( 1.0 - g * g ) / ( 1.0 - g + 2.0 * g * uv.x );
			cosTheta = clamp( ( 1.0 + g * g - sqrTerm * sqrTerm ) / ( 2.0 * g ), - 1.0, 1.0 );

		}

		// orthonormal basis around "d", from https://graphics.pixar.com/library/OrthonormalB/paper.pdf
		let sign = select( sign( d.z ), 1.0, d.z == 0.0 );
		let a = - 1.0 / ( sign + d.z );
		let b = d.x * d.y * a;
		let b1 = vec3( 1.0 + sign * d.x * d.x * a, sign * b, - sign * d.x );
		let b2 = vec3( b, sign + d.y * d.y * a, - d.y );

		let sinTheta = sqrt( max( 0.0, 1.0 - cosTheta * cosTheta ) );
		let phi = 2.0 * PI * uv.y;
		return normalize( sinTheta * cos( phi ) * b1 + sinTheta * sin( phi ) * b2 + cosTheta * d );

	}

`,[N]),Pc=D(`

	fn henyeyGreensteinPdf( cosTheta: f32, g: f32 ) -> f32 {

		if ( abs( g ) <= ${Mc} ) {

			return 1.0 / ( 4.0 * PI );

		}

		let denom = 1.0 + g * g - 2.0 * g * cosTheta;
		return ( 1.0 - g * g ) / ( 4.0 * PI * denom * sqrt( denom ) );

	}

`,[N]),Fc=D(`

	fn misHeuristic( a: f32, b: f32 ) -> f32 {

		// computed as a ratio so squaring large pdfs can't overflow to Inf / Inf
		if ( a >= b ) {

			let r = b / a;
			return 1.0 / ( 1.0 + r * r );

		}

		let r = a / b;
		return r * r / ( 1.0 + r * r );

	}

`),Ic=D(`

	fn luminance( color: vec3f ) -> f32 {

		return dot( color, vec3f( 0.2126, 0.7152, 0.0722 ) );

	}

`),Lc=D(`

	fn equirectUvToDirection( uvIn: vec2f ) -> vec3f {

		// undo the adjustments applied in equirectDirectionToUv
		var uv = uvIn;
		uv.x -= 0.5;
		uv.y = 1.0 - uv.y;

		let theta = uv.x * 2.0 * PI;
		let phi = uv.y * PI;
		let sinPhi = sin( phi );

		return vec3f( sinPhi * cos( theta ), cos( phi ), sinPhi * sin( theta ) );

	}

`,[N]);D(`

	fn equirectDirectionPdf( direction: vec3f ) -> f32 {

		let uv = equirectDirectionToUv( direction );
		let theta = uv.y * PI;
		let sinTheta = sin( theta );
		if ( sinTheta == 0.0 ) {

			return 0.0;

		}

		return 1.0 / ( 2.0 * PI * PI * sinTheta );

	}

`,[N,Ac]);var Rc=D(`

	fn weightedAlphaBlend( prevColor: vec4f, newColor: vec4f, weight: f32 ) -> vec4f {

		let invWeight = 1.0 - weight;
		let totalAlpha = prevColor.a * invWeight + newColor.a * weight;
		var blendedColor = vec4f( 0 );
		if ( totalAlpha != 0.0 ) {

			let prevContrib = prevColor.rgb * invWeight * prevColor.a / totalAlpha;
			let resContrib = newColor.rgb * weight * newColor.a / totalAlpha;
			blendedColor = vec4f( prevContrib + resContrib, totalAlpha );

		}

		return blendedColor;

	}

`),zc=1e30,Bc=1/65536,Vc=s`
	fn writeLightPoint( lightRec: ptr<function, ${jt}>, rayOrigin: vec3f, lightPoint: vec3f, lightNormal: vec3f ) -> void {

		let toLight = ${xc}( lightPoint, rayOrigin - lightPoint, lightNormal ) - rayOrigin;
		lightRec.dist = length( toLight );
		lightRec.direction = toLight / max( lightRec.dist, ${1e-5} );

	}
`,Hc=D(`

	fn getShadowRay( hitPoint: vec3f, hitNormal: vec3f, lightDirection: vec3f, lightDist: f32, outRay: ptr<function, Ray> ) -> void {

		var rayStart = hitPoint;
		if ( any( hitNormal != vec3f( 0.0 ) ) ) {

			rayStart = offsetRayOrigin( hitPoint, lightDirection, hitNormal );

		}

		outRay.origin = rayStart;
		outRay.direction = lightDirection;
		outRay.maxDist = lightDist;

		// lights at infinity have no point to end at
		if ( lightDist < ${zc} ) {

			let toLight = hitPoint + lightDirection * lightDist - rayStart;
			let dist = length( toLight );
			outRay.maxDist = dist * ( 1.0 - ${Bc} );
			outRay.direction = toLight / dist;

		}

	}

`,[J,xc]),Uc=D(`

	fn isMISWeightLight( lightType: i32 ) -> bool {

		return lightType == 5 ||
			lightType == 1 ||
			lightType == 0 ||
			lightType == 6;

	}

`),Wc=D(`

	fn getSpotAttenuation( coneCosine: f32, penumbraCosine: f32, angleCosine: f32 ) -> f32 {

		return smoothstep( coneCosine, penumbraCosine, angleCosine );

	}

`),Gc=D(`

	fn getDistanceAttenuation( lightDistance: f32, cutoffDistance: f32, decayExponent: f32 ) -> f32 {

		// based upon Frostbite 3 Moving to Physically-based Rendering
		// https://seblagarde.files.wordpress.com/2015/07/course_notes_moving_frostbite_to_pbr_v32.pdf
		var distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), EPSILON );
		if ( cutoffDistance > 0.0 ) {

			let window = clamp( 1.0 - pow( lightDistance / cutoffDistance, 4.0 ), 0.0, 1.0 );
			distanceFalloff *= window * window;

		}

		return distanceFalloff;

	}

`,[N]),Kc=D(`

	fn intersectsRectangle( center: vec3f, normal: vec3f, u: vec3f, v: vec3f, rayOrigin: vec3f, rayDirection: vec3f ) -> f32 {

		let t = dot( center - rayOrigin, normal ) / dot( rayDirection, normal );
		if ( t > EPSILON ) {

			let p = rayOrigin + rayDirection * t;
			let vi = p - center;

			let a1 = dot( u, vi );
			if ( abs( a1 ) <= 0.5 ) {

				let a2 = dot( v, vi );
				if ( abs( a2 ) <= 0.5 ) {

					return t;

				}

			}

		}

		return - 1.0;

	}

`,[N]),qc=D(`

	fn intersectsCircle( position: vec3f, normal: vec3f, u: vec3f, v: vec3f, rayOrigin: vec3f, rayDirection: vec3f ) -> f32 {

		let t = dot( position - rayOrigin, normal ) / dot( rayDirection, normal );
		if ( t > EPSILON ) {

			let hit = rayOrigin + rayDirection * t;
			let vi = hit - position;

			let a1 = dot( u, vi );
			let a2 = dot( v, vi );
			if ( length( vec2f( a1, a2 ) ) <= 0.5 ) {

				return t;

			}

		}

		return - 1.0;

	}

`,[N]),Jc=D(`

	fn randomAreaLightSample( light: Light, rayOrigin: vec3f, ruv: vec2f ) -> LightRecord {

		var randomPos = vec3f( 0.0 );
		if ( light.lightType == 0 ) {

			randomPos = light.position + light.u * ( ruv.x - 0.5 ) + light.v * ( ruv.y - 0.5 );

		} else if ( light.lightType == 1 ) {

			let r = 0.5 * sqrt( ruv.x );
			let theta = ruv.y * 2.0 * PI;
			randomPos = light.position + light.u * ( r * cos( theta ) ) + light.v * ( r * sin( theta ) );

		}

		let toLight = randomPos - rayOrigin;
		let lightDistSq = dot( toLight, toLight );
		let dist = sqrt( lightDistSq );
		let direction = toLight / dist;
		let lightNormal = normalize( cross( light.u, light.v ) );

		var lightRec: LightRecord;
		lightRec.lightType = light.lightType;
		lightRec.emission = light.color * light.intensity;
		writeLightPoint( &lightRec, rayOrigin, randomPos, lightNormal );

		// points behind or edge-on to the light receive no contribution
		let cosTheta = dot( direction, lightNormal );
		if ( cosTheta <= 0.0 ) {

			lightRec.pdf = 0.0;

		} else {

			lightRec.pdf = lightDistSq / ( light.area * cosTheta );

		}

		return lightRec;

	}

`,[xt,jt,N,Vc]),Yc=D(`

	fn randomSpotLightSample( light: Light, rayOrigin: vec3f, ruv: vec2f ) -> LightRecord {

		let radius = light.radius * sqrt( ruv.x );
		let theta = ruv.y * 2.0 * PI;
		let x = radius * cos( theta );
		let y = radius * sin( theta );

		let u = light.u;
		let v = light.v;
		let normal = normalize( cross( u, v ) );

		let angle = acos( light.coneCos );
		let angleTan = tan( angle );
		let startDistance = light.radius / max( angleTan, EPSILON );

		let randomPos = light.position - normal * startDistance + u * x + v * y;
		let dist = length( randomPos - rayOrigin );
		let distanceAttenuation = getDistanceAttenuation( dist, light.distance, light.decay );

		var lightRec: LightRecord;
		lightRec.lightType = light.lightType;
		writeLightPoint( &lightRec, rayOrigin, randomPos, normal );
		lightRec.emission = light.color * light.intensity * distanceAttenuation;
		lightRec.pdf = 1.0;

		return lightRec;

	}

`,[xt,jt,N,Gc,Vc]),Xc=D(`

	fn getSpotLightNearest( light: Light, position: vec3f ) -> vec2f {

		let normal = normalize( cross( light.u, light.v ) );
		let startDistance = light.radius / max( tan( acos( light.coneCos ) ), EPSILON );
		let discCenter = light.position - normal * startDistance;

		let toPosition = position - discCenter;
		let along = dot( toPosition, - normal );
		let across = max( length( toPosition + normal * along ) - light.radius, 0.0 );
		let dist = length( vec2f( along, across ) );
		return vec2f( along / max( dist, EPSILON ), dist );

	}

`,[xt,N]),Zc=class extends w{constructor(e,t,n=[]){super(e,t),this.dependencies=n}setup(e){for(let t of this.dependencies)t.build(e);super.setup(e)}},Qc=1e-6,$c=1e-6,el=.999,tl=4,nl=4294967295,rl=new w({ids:`array<u32, ${tl}>`},`MediumStack`),il=8,al=.5*zc,ol={extinction:`vec3f`,scatters:`uint`,albedo:`vec3f`,anisotropy:`float`,subsurface:`uint`},sl=new Zc({stack:rl.name,...ol},`Medium`,[rl]),cl={};for(let e=0;e<tl;e++)cl[`stack${e}`]=`uint`;sl.getLength=()=>new w({...cl,...ol}).getLength();var ll=s`

	fn getSingleScatterAlbedo( multiscatterAlbedo: vec3f, anisotropy: f32 ) -> vec3f {

		let a = multiscatterAlbedo;
		let s = clamp( 4.09712 + 4.20863 * a - sqrt( 9.59217 + 41.6808 * a + 17.7126 * a * a ), vec3f( 0.0 ), vec3f( 1.0 ) );
		let s2 = select( s * s, vec3f( 1.0 ), a <= vec3f( 0.0 ) );
		return ( 1.0 - s2 ) / ( 1.0 - anisotropy * s2 );

	}

`,ul=q(`shadingModel.fns.getMaterialMedium`),dl=K(`bvhData.fns.raycastFirstHit.outputType`),fl=K(`bvhData.fns.raycastFirstHit`),pl=s`

	fn getMaterialExtinction( attenuationColor: vec3f, attenuationDistance: f32 ) -> vec3f {

		return - log( max( attenuationColor, vec3f( ${Qc} ) ) ) / attenuationDistance;

	}

`,ml=s`

	fn isSubsurfaceMaterial( materialIndex: u32 ) -> bool {

		let material = ${ul}( materialIndex );
		return material.scatterStrength > 0.0 && any( material.multiscatterColor > vec3f( 0.0 ) ) && any( material.extinction > vec3f( 0.0 ) );

	}

`,hl=s`

	fn getSubsurfaceMedium( materialIndex: u32 ) -> ${sl} {

		let material = ${ul}( materialIndex );
		let anisotropy = clamp( material.scatterAnisotropy, - ${el}, ${el} );

		var medium: ${sl};
		medium.extinction = material.extinction;
		medium.albedo = ${ll}( material.multiscatterColor * material.scatterStrength, anisotropy );
		medium.anisotropy = anisotropy;
		medium.scatters = 1u;
		medium.subsurface = 1u;
		return medium;

	}

`,gl=s`

	fn addToMediumStack( stack: ptr<function, ${rl}>, materialIndex: u32 ) -> void {

		if ( all( ${ul}( materialIndex ).extinction <= vec3f( 0.0 ) ) || ${ml}( materialIndex ) ) {

			return;

		}

		for ( var i = 0u; i < ${tl}u; i ++ ) {

			if ( stack.ids[ i ] == materialIndex ) {

				return;

			}

		}

		for ( var i = 0u; i < ${tl}u; i ++ ) {

			if ( stack.ids[ i ] == ${nl}u ) {

				stack.ids[ i ] = materialIndex;
				return;

			}

		}

	}

`,_l=s`

	fn removeFromMediumStack( stack: ptr<function, ${rl}>, materialIndex: u32 ) -> void {

		for ( var i = 0u; i < ${tl}u; i ++ ) {

			if ( stack.ids[ i ] == materialIndex ) {

				stack.ids[ i ] = ${nl}u;

			}

		}

	}

`,vl=s`

	fn getEmptyMediumStack() -> ${rl} {

		var stack: ${rl};
		for ( var i = 0u; i < ${tl}u; i ++ ) {

			stack.ids[ i ] = ${nl}u;

		}

		return stack;

	}

`,yl=s`

	fn getMediumStackAtPoint( point: vec3f ) -> ${rl} {

		var ray: ${J};
		ray.origin = point;
		ray.direction = vec3f( 0.0, 0.0, 1.0 );
		ray.maxDist = 0.0;

		var stack = ${vl}();

		// the volumes entered along the ray
		var enclosed: ${rl};
		var enclosedCount = 0u;

		// negative so a hit at the point itself counts
		var minDist = - 1.0;
		for ( var step = 0u; step < ${il}u && enclosedCount < ${tl}u; step ++ ) {

			var hit: ${K(`bvhData.fns.raycastVolumeHit.outputType`)};
			hit.didHit = false;
			hit.minDist = minDist;
			${K(`bvhData.fns.raycastVolumeHit`)}( ray, &hit );
			if ( ! hit.didHit ) {

				break;

			}

			if ( hit.side < 0.0 ) {

				// exiting a volume that wasn't entered: the point is inside it
				var wasEntered = false;
				for ( var i = 0u; i < enclosedCount; i ++ ) {

					wasEntered = wasEntered || enclosed.ids[ i ] == hit.materialIndex;

				}

				if ( ! wasEntered ) {

					${gl}( &stack, hit.materialIndex );

				}

			} else {

				enclosed.ids[ enclosedCount ] = hit.materialIndex;
				enclosedCount ++;

			}

			minDist = hit.dist;

		}

		return stack;

	}

`,bl=s`

	fn getCombinedMedium( stack: ${rl} ) -> ${sl} {

		var extinction = vec3f( 0.0 );
		var scattering = vec3f( 0.0 );
		var maxAlbedo = vec3f( 0.0 );
		var anisotropy = 0.0;
		var anisotropyWeight = 0.0;
		var ids = stack.ids;
		for ( var i = 0u; i < ${tl}u; i ++ ) {

			if ( ids[ i ] == ${nl}u ) {

				continue;

			}

			let material = ${ul}( ids[ i ] );
			let entryAnisotropy = clamp( material.scatterAnisotropy, - ${el}, ${el} );
			let entryExtinction = material.extinction;

			// a fog volume's color is its single scatter albedo already
			let entryAlbedo = select( vec3f( 0.0 ), material.multiscatterColor, material.fogVolume );
			let entryScattering = entryAlbedo * entryExtinction;
			let weight = dot( entryScattering, vec3f( 1.0 / 3.0 ) );
			extinction += entryExtinction;
			scattering += entryScattering;
			maxAlbedo = max( maxAlbedo, entryAlbedo );
			anisotropy += entryAnisotropy * weight;
			anisotropyWeight += weight;

		}

		// channels without extinction keep the largest albedo for the channel choice
		var medium: ${sl};
		medium.stack = stack;
		medium.subsurface = 0u;
		medium.extinction = extinction;
		medium.albedo = select( maxAlbedo, scattering / extinction, extinction > vec3f( 0.0 ) );
		medium.anisotropy = select( 0.0, anisotropy / anisotropyWeight, anisotropyWeight > 0.0 );
		medium.scatters = select( 0u, 1u, any( medium.albedo > vec3f( 0.0 ) ) && any( extinction > vec3f( 0.0 ) ) );
		return medium;

	}

`,xl=s`

	fn getShadowMediumStack(
		stack: ${rl}, materialIndex: u32, side: f32, thinWall: bool,
		direction: vec3f, lightDirection: vec3f, normal: vec3f,
	) -> ${rl} {

		var result = stack;
		let crossesSurface = dot( direction, normal ) * dot( lightDirection, normal ) > 0.0;
		if ( crossesSurface && ! thinWall ) {

			if ( side > 0.0 ) {

				${gl}( &result, materialIndex );

			} else {

				${_l}( &result, materialIndex );

			}

		}

		return result;

	}

`,Sl=s`

	fn getFogShadowDistance( maxDist: f32 ) -> f32 {

		return select( maxDist, 0.0, maxDist >= ${al} );

	}

`,Cl=s`

	fn getShadowMediumDepth( stack: ${rl}, maxDist: f32 ) -> vec3f {

		return ${bl}( stack ).extinction * ${Sl}( maxDist );

	}

`,wl=s`

	fn getShadowTransmittance( depth: vec3f, occlusion: f32 ) -> vec3f {

		return ( 1.0 - occlusion ) * exp( - max( depth, vec3f( 0.0 ) ) );

	}

`,Tl=s`

	fn getMediumChannelPdf( throughput: vec3f, albedo: vec3f ) -> vec3f {

		let weights = abs( throughput * albedo );
		let weightSum = weights.r + weights.g + weights.b;
		if ( weightSum > 0.0 ) {

			return weights / weightSum;

		}

		return vec3f( 1.0 / 3.0 );

	}

`,El=s`

	fn sampleMediumDistance( medium: ${sl}, channelPdf: vec3f, u: vec2f ) -> f32 {

		var channel = 2u;
		if ( u.x < channelPdf.r ) {

			channel = 0u;

		} else if ( u.x < channelPdf.r + channelPdf.g ) {

			channel = 1u;

		}

		// a channel with no extinction never scatters, and WGSL doesn't guarantee an infinite quotient
		let extinction = medium.extinction[ channel ];
		if ( extinction <= 0.0 ) {

			return ${zc};

		}

		return - log( 1.0 - u.y ) / extinction;

	}

`,Dl=s`

	fn getMediumDistancePdf( medium: ${sl}, dist: f32, scattered: bool ) -> vec3f {

		let transmittance = exp( - medium.extinction * dist );
		return select( transmittance, medium.extinction * transmittance, scattered );

	}

`,Ol=s`

	fn sampleFogDistance( medium: ${sl}, throughput: vec3f, u: vec2f ) -> f32 {

		if ( medium.scatters == 0u || medium.subsurface != 0u ) {

			return 0.0;

		}

		return ${El}( medium, ${Tl}( throughput, medium.albedo ), u );

	}

`,kl=s`

	fn getMediumSegmentWeight( medium: ${sl}, throughput: vec3f, scatterDist: f32, surfaceDist: f32 ) -> vec3f {

		if ( medium.scatters == 0u ) {

			return exp( - medium.extinction * surfaceDist );

		}

		if ( scatterDist <= 0.0 ) {

			return vec3f( 1.0 );

		}

		let scattered = scatterDist < surfaceDist;
		let segmentDist = select( surfaceDist, scatterDist, scattered );
		let transmittance = exp( - medium.extinction * segmentDist );
		let distancePdf = dot( ${Tl}( throughput, medium.albedo ), ${Dl}( medium, segmentDist, scattered ) );
		if ( distancePdf <= 0.0 ) {

			return vec3f( 0.0 );

		}

		return select( transmittance, medium.albedo * medium.extinction * transmittance, scattered ) / distancePdf;

	}

`,Al=s`

	fn walkMediumStep(
		medium: ${sl}, throughput: vec3f, maxSubsurfaceBounces: u32,
		ray: ptr<function, ${J}>, hitResult: ptr<function, ${dl}>,
		weight: ptr<function, vec3f>, subsurfaceBounces: ptr<function, u32>,
	) -> u32 {

		// only trace up to the sampled scatter event
		let channelPdf = ${Tl}( throughput, medium.albedo );
		let scatterDist = ${El}( medium, channelPdf, ${rc}( ${8} ) );
		ray.maxDist = scatterDist;

		let didHit = ${fl}( *ray, hitResult );
		let surfaceDist = select( ${zc}, hitResult.dist, didHit );

		let scattered = scatterDist < surfaceDist;
		let segmentDist = select( surfaceDist, scatterDist, scattered );
		let transmittance = exp( - medium.extinction * segmentDist );
		let distancePdf = dot( channelPdf, ${Dl}( medium, segmentDist, scattered ) );
		if ( distancePdf <= 0.0 ) {

			return ${2}u;

		}

		if ( ! scattered ) {

			// reaching the surface, weighted by the chance of not scattering before it
			*weight = transmittance / distancePdf;
			return ${1}u;

		}

		*weight = medium.albedo * medium.extinction * transmittance / distancePdf;
		ray.origin += ray.direction * scatterDist;
		ray.direction = ${Nc}( ray.direction, medium.anisotropy, ${rc}( ${9} ) );

		// capped separately from bounces, and ends once the throughput is negligible
		*subsurfaceBounces += 1u;
		let walkThroughput = throughput * ( *weight );
		if ( *subsurfaceBounces >= maxSubsurfaceBounces || max( max( walkThroughput.r, walkThroughput.g ), walkThroughput.b ) < ${$c} ) {

			return ${2}u;

		}

		return ${0}u;

	}

`,jl=8,Ml=255,Nl=s`
	fn countBounce( counts: ptr<function, u32>, scatterType: u32, maxBounces: vec3u ) -> bool {

		let shift = scatterType * ${jl}u;
		var count = ( *counts >> shift ) & ${Ml}u;
		if ( count < ${Ml}u ) {

			count ++;
			*counts += 1u << shift;

		}

		return count > maxBounces[ scatterType ];

	}
`,Pl=q(`shadingModel.materialGraphs.evaluateFn`),Fl=s`

	fn ensureValidReflectionNormal( n: vec3f, ng: vec3f, i: vec3f ) -> vec3f {

		// reflected ray
		let R = 2.0 * dot( n, i ) * n - i;

		let Iz = dot( i, ng );

		// reflection rays may always be at least as shallow as the incoming ray
		let threshold = min( 0.9 * Iz, 0.01 );
		if ( dot( ng, R ) >= threshold ) {

			return n;

		}

		// Form coordinate system with Ng as the Z axis and N inside the X-Z-plane.
   		// The X axis is found by normalizing the component of N that's orthogonal to Ng.
   		// The Y axis isn't actually needed.
		let orthoN = n - dot( n, ng ) * ng;
		let orthoLen = length( orthoN );
		let X = select( n, orthoN / orthoLen, orthoLen != 0.0 );

		// Calculate N.z and N.x in the local coordinate system.
		//
		// The goal of this computation is to find a N' that is rotated towards Ng just enough
   		// to lift R' above the threshold (here called t), therefore dot(R', Ng) = t.
		//
		// See the Blender implementation for a full description of the solution.
		let Ix = dot( i, X );

		let a = Ix * Ix + Iz * Iz;
		let b = 2.0 * ( a + Iz * threshold );
		let c = ( threshold + Iz ) * ( threshold + Iz );

		// only one root is valid; the sign of Ix selects it
		var Nz2: f32;
		if ( Ix < 0.0 ) {

			Nz2 = 0.25 * ( b + sqrt( max( b * b - 4.0 * a * c, 0.0 ) ) ) / a;

		} else {

			Nz2 = 0.25 * ( b - sqrt( max( b * b - 4.0 * a * c, 0.0 ) ) ) / a;

		}

		let Nx = sqrt( max( 1.0 - Nz2, 0.0 ) );
		let Nz = sqrt( max( Nz2, 0.0 ) );

		return Nx * X + Nz * ng;

	}

`,Il=s`

	fn ensureValidViewNormal( n: vec3f, ng: vec3f, view: vec3f ) -> vec3f {

		// ensure the view is at least slightly above the surface normal hemisphere
		const MIN_VIEW_COS = 1e-6;

		// if we're positive already then early out
		let c = dot( n, view );
		if ( c > MIN_VIEW_COS ) {

			return n;

		}

		// perpendicular vector to normal and view
		var perp = n - c * view;
		let perpLen = length( perp );

		// if we reach here that means that he view is nearly the opposite direction and
		// we can't derive plan to rotate on towards the view, so just use the geometry
		// normal. This could likely only really happen with a severe normal map application.
		if ( perpLen <= 1e-6 ) {

			return ng;

		}

		perp = perp / perpLen;

		// rotate the normal to be at larger than the above threshold - pythagorean
		// theorem for generating normal with threshold*view component
		return MIN_VIEW_COS * view + sqrt( 1.0 - MIN_VIEW_COS * MIN_VIEW_COS ) * perp;

	}

`,Ll=3402823466e29,Rl=({surfaceRecordStruct:e,attributesStruct:t,getVertex:n,objectsStorage:r,sampleTexel:i,getTextureSize:a,getUvFromChannel:o,getColor:c})=>s`
	${[N]}
	fn getSurfaceRecord(
		materialIndex: u32,
		objectColor: vec4f,
		vertexData: ${t},
		hit: ${Qe},
		view: vec3f,
		blurRoughness: f32,
	) -> ${e} {

		let material = &${Q}[ materialIndex ];
		let side = hit.side;
		let faceNormal = hit.normal;

		var surf: ${e};

		// "faceNormal" is provided on the hit side so flip it back to the geometric side
		var normal = faceNormal * side;
		if ( material.flatShading == 0 ) {

			normal = normalize( vertexData.normal.xyz );

		}

		var baseNormal = normal;
		if ( material.normalMap != -1 ) {

			// some provided tangents can be malformed (0, 0, 0) causing the normal to be degenerate
			// resulting in NaNs and slow path tracing.
			if ( length( vertexData.tangent.xyz ) > 0.0 && vertexData.tangent.w != 0.0 ) {

				// TODO: consider re-orthonormalizing against the normal here since attribute
				// interpolation could result in drift.
				let tangent = normalize( vertexData.tangent.xyz );
				let bitangent = normalize( cross( baseNormal, tangent ) * vertexData.tangent.w );
				let vTBN = mat3x3f( tangent, bitangent, baseNormal );

				let uvPrime = ${Q}[ materialIndex ].normalMapTransform * vec3( ${o}( vertexData,material.normalMap ), 1.0 );
				var texNormal = ${i}( uvPrime.xy,material.normalMap, 0 ).xyz;
				texNormal = texNormal * 2.0 - 1.0;
				texNormal = texNormal * vec3f( material.normalScale, 1.0 );
				normal = normalize( vTBN * texNormal );

			}

		} else if ( material.bumpMap != -1 ) {

			// "Bump Mapping Unparametrized Surfaces on the GPU" by Morten S. Mikkelsen, as in three.js, with the
			// triangle's edges in place of the screen-space derivatives
			// https://mmikk.github.io/papers3d/mm_sfgrad_bump.pdf
			let objectInfo = ${r}[ hit.objectIndex ];
			let a0 = ${n}( hit.indices.x, objectInfo.attributesOffset );
			let a1 = ${n}( hit.indices.y, objectInfo.attributesOffset );
			let a2 = ${n}( hit.indices.z, objectInfo.attributesOffset );

			// the triangle's edges in world space, and in the bump map's uv space
			let sigmaX = ( objectInfo.matrixWorld * vec4f( a1.position.xyz - a0.position.xyz, 0.0 ) ).xyz;
			let sigmaY = ( objectInfo.matrixWorld * vec4f( a2.position.xyz - a0.position.xyz, 0.0 ) ).xyz;
			let uv0 = ( ${Q}[ materialIndex ].bumpMapTransform * vec3f( ${o}( a0, material.bumpMap ), 1.0 ) ).xy;
			let uv1 = ( ${Q}[ materialIndex ].bumpMapTransform * vec3f( ${o}( a1, material.bumpMap ), 1.0 ) ).xy;
			let uv2 = ( ${Q}[ materialIndex ].bumpMapTransform * vec3f( ${o}( a2, material.bumpMap ), 1.0 ) ).xy;

			// the height gradient in uv space, with central differences one texel apart
			let uv = ( ${Q}[ materialIndex ].bumpMapTransform * vec3f( ${o}( vertexData, material.bumpMap ), 1.0 ) ).xy;
			let texelSize = 1.0 / ${a}( material.bumpMap );
			let dx = vec2f( texelSize.x, 0.0 );
			let dy = vec2f( 0.0, texelSize.y );
			let gradU = ( ${i}( uv + dx, material.bumpMap, 0 ).x - ${i}( uv - dx, material.bumpMap, 0 ).x ) / ( 2.0 * texelSize.x );
			let gradV = ( ${i}( uv + dy, material.bumpMap, 0 ).x - ${i}( uv - dy, material.bumpMap, 0 ).x ) / ( 2.0 * texelSize.y );

			// bumpScale is a height in local units, so it follows the object's scale along the normal
			let scale = material.bumpScale * length( ( transpose( objectInfo.matrixWorld ) * vec4f( baseNormal, 0.0 ) ).xyz );
			let dBx = scale * dot( vec2f( gradU, gradV ), uv1 - uv0 );
			let dBy = scale * dot( vec2f( gradU, gradV ), uv2 - uv0 );

			let R1 = cross( sigmaY, baseNormal );
			let R2 = cross( baseNormal, sigmaX );
			let det = dot( sigmaX, R1 );
			let grad = sign( det ) * ( dBx * R1 + dBy * R2 );
			normal = normalize( abs( det ) * baseNormal - grad );

		}

		normal *= side;

		// the object and vertex colors tint the material's color, applied after the material graphs
		var albedo = vec4( material.color, material.opacity );
		var tint = objectColor;
		if ( material.vertexColors == 1 ) {

			tint *= ${c}( vertexData );

		}

		if ( material.map != -1 ) {

			let uvPrime = ${Q}[ materialIndex ].mapTransform * vec3f( ${o}( vertexData,material.map ), 1 );
			albedo *= ${i}( uvPrime.xy,material.map, 0 );

		}

		if ( material.alphaMap != -1 ) {

			let uvPrime = ${Q}[ materialIndex ].alphaMapTransform * vec3f( ${o}( vertexData,material.alphaMap ), 1 );
			albedo.a *= ${i}( uvPrime.xy,material.alphaMap, 0 ).g;

		}

		var roughness = material.roughness;
		if ( material.roughnessMap != -1 ) {

			let uvPrime = ${Q}[ materialIndex ].roughnessMapTransform * vec3f( ${o}( vertexData,material.roughnessMap ), 1 );
			let texColor = ${i}( uvPrime.xy,material.roughnessMap, 0 );
			roughness *= texColor.g;

		}

		var metalness = material.metalness;
		if ( material.metalnessMap != -1 ) {

			let uvPrime = ${Q}[ materialIndex ].metalnessMapTransform * vec3f( ${o}( vertexData,material.metalnessMap ), 1 );
			let texColor = ${i}( uvPrime.xy,material.metalnessMap, 0 );
			metalness *= texColor.b;

		}

		var emission = material.emissiveIntensity * material.emissive;
		if ( material.emissiveMap != -1 ) {

			let uvPrime = ${Q}[ materialIndex ].emissiveMapTransform * vec3f( ${o}( vertexData,material.emissiveMap ), 1 );
			let texColor = ${i}( uvPrime.xy,material.emissiveMap, 0 );
			emission *= texColor.rgb;

		}

		${Z(`TRANSMISSION`)`
			surf.transmission = material.transmission;
			if ( material.transmissionMap != -1 ) {

				let uvPrime = ${Q}[ materialIndex ].transmissionMapTransform * vec3f( ${o}( vertexData,material.transmissionMap ), 1 );
				let texColor = ${i}( uvPrime.xy,material.transmissionMap, 0 );
				surf.transmission *= texColor.r;

			}

			surf.thinWall = material.thinWall == 1;
			surf.dispersion = material.dispersion;
		`}

		${Z(`CLEARCOAT`)`
			surf.clearcoat = material.clearcoat;
			if ( material.clearcoatMap != -1 ) {

				let uvPrime = ${Q}[ materialIndex ].clearcoatMapTransform * vec3f( ${o}( vertexData,material.clearcoatMap ), 1 );
				let texColor = ${i}( uvPrime.xy,material.clearcoatMap, 0 );
				surf.clearcoat *= texColor.r;

			}

			surf.clearcoatRoughness = material.clearcoatRoughness;
			if ( material.clearcoatRoughnessMap != -1 ) {

				let uvPrime = ${Q}[ materialIndex ].clearcoatRoughnessMapTransform * vec3f( ${o}( vertexData,material.clearcoatRoughnessMap ), 1 );
				let texColor = ${i}( uvPrime.xy,material.clearcoatRoughnessMap, 0 );
				surf.clearcoatRoughness *= texColor.g;

			}

			var clearcoatNormal = baseNormal;
			if ( material.clearcoatNormalMap != -1 ) {

				// some provided tangents can be malformed (0, 0, 0) causing the normal to be degenerate
				// resulting in NaNs and slow path tracing.
				if ( length( vertexData.tangent.xyz ) > 0.0 && vertexData.tangent.w != 0.0 ) {

					// TODO: consider re-orthonormalizing against the normal here since attribute
					// interpolation could result in drift.
					let tangent = normalize( vertexData.tangent.xyz );
					let bitangent = normalize( cross( baseNormal, tangent ) * vertexData.tangent.w );
					let vTBN = mat3x3f( tangent, bitangent, baseNormal );

					let uvPrime = ${Q}[ materialIndex ].clearcoatNormalMapTransform * vec3( ${o}( vertexData,material.clearcoatNormalMap ), 1.0 );
					var texNormal = ${i}( uvPrime.xy,material.clearcoatNormalMap, 0 ).xyz;
					texNormal = texNormal * 2.0 - 1.0;
					texNormal = texNormal * vec3f( material.clearcoatNormalScale, 1.0 );
					clearcoatNormal = normalize( vTBN * texNormal );

				}

			}

			surf.clearcoatNormal = clearcoatNormal * side;
		`}

		${Z(`SHEEN`)`
			surf.sheen = material.sheen;
			surf.sheenColor = material.sheenColor;
			if ( material.sheenColorMap != -1 ) {

				let uvPrime = ${Q}[ materialIndex ].sheenColorMapTransform * vec3f( ${o}( vertexData,material.sheenColorMap ), 1 );
				let texColor = ${i}( uvPrime.xy,material.sheenColorMap, 0 );
				surf.sheenColor *= texColor.rgb;

			}

			surf.sheenRoughness = material.sheenRoughness;
			if ( material.sheenRoughnessMap != -1 ) {

				let uvPrime = ${Q}[ materialIndex ].sheenRoughnessMapTransform * vec3f( ${o}( vertexData,material.sheenRoughnessMap ), 1 );
				let texColor = ${i}( uvPrime.xy,material.sheenRoughnessMap, 0 );
				surf.sheenRoughness *= texColor.a;

			}
		`}

		// without iridescence these stay zero, so the film mix in the specular lobe drops out
		${Z(`IRIDESCENCE`)`
			surf.iridescence = material.iridescence;
			if ( material.iridescenceMap != -1 ) {

				let uvPrime = ${Q}[ materialIndex ].iridescenceMapTransform * vec3f( ${o}( vertexData,material.iridescenceMap ), 1 );
				let texColor = ${i}( uvPrime.xy,material.iridescenceMap, 0 );
				surf.iridescence *= texColor.r;

			}

			surf.iridescenceIor = material.iridescenceIor;
			surf.iridescenceThickness = material.iridescenceThicknessMaximum;
			if ( material.iridescenceThicknessMap != -1 ) {

				let uvPrime = ${Q}[ materialIndex ].iridescenceThicknessMapTransform * vec3f( ${o}( vertexData,material.iridescenceThicknessMap ), 1 );
				let texColor = ${i}( uvPrime.xy,material.iridescenceThicknessMap, 0 );

				surf.iridescenceThickness = mix(
					material.iridescenceThicknessMinimum,
					material.iridescenceThicknessMaximum,
					texColor.g,
				);

			}
		`}

		var specularColor = material.specularColor;
		if ( material.specularColorMap != -1 ) {

			let uvPrime = ${Q}[ materialIndex ].specularColorMapTransform * vec3f( ${o}( vertexData,material.specularColorMap ), 1 );
			let texColor = ${i}( uvPrime.xy,material.specularColorMap, 0 );
			specularColor *= texColor.rgb;

		}

		var specularIntensity = material.specularIntensity;
		if ( material.specularIntensityMap != -1 ) {

			let uvPrime = ${Q}[ materialIndex ].specularIntensityMapTransform * vec3f( ${o}( vertexData,material.specularIntensityMap ), 1 );
			let texColor = ${i}( uvPrime.xy,material.specularIntensityMap, 0 );
			specularIntensity *= texColor.a;

		}

		// without anisotropy the strength stays zero and the frame follows the normal
		${Z(`ANISOTROPY`)`
			// extract the anisotropy magnitude vector in tangent space
			surf.anisotropyVector = material.anisotropy * vec2f( cos( material.anisotropyRotation ), sin( material.anisotropyRotation ) );
			if ( material.anisotropyMap != -1 ) {

				let uvPrime = ${Q}[ materialIndex ].anisotropyMapTransform * vec3f( ${o}( vertexData,material.anisotropyMap ), 1.0 );
				let aniTex = ${i}( uvPrime.xy,material.anisotropyMap, 0 );

				// map rg encode the direction ([-1,1]), b the strength; rotate + scale by the material anisotropy.
				let mapDir = aniTex.rg * 2.0 - vec2f( 1.0 );
				let mapStr = aniTex.b;
				let mapLen = length( mapDir );
				if ( mapLen > EPSILON ) {

					surf.anisotropyVector = mat2x2f(
						surf.anisotropyVector.x, surf.anisotropyVector.y,
						- surf.anisotropyVector.y, surf.anisotropyVector.x
					) * mapStr * mapDir / mapLen;

				}

			}
		`}

		surf.volumeParticle = false;
		surf.faceNormal = faceNormal;
		surf.normal = normal;

		surf.metalness = metalness;
		surf.diffuseRoughness = material.diffuseRoughness;
		surf.color = albedo.rgb;
		surf.emission = emission;
		surf.opacity = albedo.a;
		surf.roughness = roughness;

		surf.ior = material.ior;

		surf.specularColor = specularColor;
		surf.specularIntensity = specularIntensity;

		// node material graphs replace the surface values. A point a graph discards passes through
		// TODO: build three.js' "setupDiffuseColor" in the graphs now that they can discard, so its color cascade applies
		var discarded = false;
		${Z(`MATERIAL_GRAPHS`)`
			${Pl}( hit, vertexData, view, &surf, &discarded );
		`}

		surf.normal = ${Il}( surf.normal, faceNormal, view );
		surf.normal = ${Fl}( surf.normal, faceNormal, view );

		var surfaceBasis = ${sc}( surf.normal );
		${Z(`ANISOTROPY`)`
			// adjust the surface basis to be oriented along the anisotropic vector, after the graphs that may replace it.
			// The strength is saturated as in three.js
			let anisotropyLength = length( surf.anisotropyVector );
			surf.anisotropy = saturate( anisotropyLength );
			if ( anisotropyLength > 0.0 && length( vertexData.tangent.xyz ) > 0.0 && vertexData.tangent.w != 0.0 ) {

				let anisotropyDir = surf.anisotropyVector / anisotropyLength;

				// re-orthonormalize the tangent against the shading normal so the frame stays orthonormal -
				// normal map adjustments will cause the normal and tangent to become non-orthonormal.
				let tangent = normalize( vertexData.tangent.xyz - surf.normal * dot( surf.normal, vertexData.tangent.xyz ) );
				let bitangent = cross( surf.normal, tangent ) * vertexData.tangent.w;

				surfaceBasis = mat3x3f(
					tangent * anisotropyDir.x + bitangent * anisotropyDir.y,
					bitangent * anisotropyDir.x - tangent * anisotropyDir.y,
					surf.normal
				);

			}
		`}

		// discarded and alpha tested surfaces below the cutoff are passed, like in "getHitOpacity"
		surf.color *= tint.rgb;
		let opacity = surf.opacity * tint.a;
		let alphaTested = discarded || opacity < material.alphaTest;
		surf.opacity = select( select( 1.0, opacity, material.transparent != 0 ), 0.0, alphaTested );
		surf.matte = material.matte != 0;

		let minRoughness = max( MIN_ROUGHNESS, blurRoughness );
		surf.roughness = clamp( surf.roughness, minRoughness, 1.0 );
		${Z(`SHEEN`)`
			surf.sheenRoughness = clamp( surf.sheenRoughness, minRoughness, 1.0 );
		`}

		// frontFace is used to determine transmissive properties and PDF. If no transmission is used
		// then we can just always assume this is a front face.
		surf.frontFace = side == 1.0 || surf.transmission == 0.0;
		if ( surf.thinWall || surf.frontFace ) {

			surf.eta = 1.0 / surf.ior;

		} else {

			surf.eta = surf.ior;

		}
		surf.f0 = ${cc}( surf.eta );

		// get the normal frames
		surf.normalBasis = surfaceBasis;
		surf.normalInvBasis = ${oc}( surf.normalBasis );

		// the clearcoat's normal checks, roughness clamp and frame, after the graphs as for the base surface
		${Z(`CLEARCOAT`)`
			surf.clearcoatNormal = ${Il}( surf.clearcoatNormal, faceNormal, view );
			surf.clearcoatNormal = ${Fl}( surf.clearcoatNormal, faceNormal, view );
			surf.clearcoatRoughness = clamp( surf.clearcoatRoughness, minRoughness, 1.0 );
			surf.clearcoatBasis = ${sc}( surf.clearcoatNormal );
			surf.clearcoatInvBasis = ${oc}( surf.clearcoatBasis );
		`}

		return surf;
	}

`;D(`

	fn diffuseBrdf( NdotV: f32, NdotL: f32, VdotH: f32, surf: SurfaceRecord ) -> vec3f {

		// https://blog.selfshadow.com/publications/s2015-shading-course/burley/s2015_pbs_disney_bsdf_notes.pdf
		// See equation (4)

		let fl = schlickFresnel( NdotL, 0.0 );
		let fv = schlickFresnel( NdotV, 0.0 );

		let alpha = surf.roughness * surf.roughness;
		let bias = mix( 0.0, 0.5, alpha ) - 1;
		let energyFactor = mix( 1.0, 1.0 / 1.51, alpha );

		let rr = 2.0 * alpha * VdotH * VdotH;
		let retro = rr * ( fl + fv + fl * fv * ( rr + 2.0 * bias ) );
		let fresnel = ( 1.0 + bias * fl ) * ( 1.0f + bias * fv );

		// TODO: subsurface approx?

		return energyFactor * ( surf.color / PI ) * ( retro + fresnel );

	}

`,[N,fc,Be]),D(`

	fn lambertBrdf( NdotV: f32, NdotL: f32, VdotH: f32, surf: SurfaceRecord ) -> vec3f {

		return surf.color / PI;

	}

`,[N,Be]);var zl=D(`

	fn specularBrdf( V: vec3f, L: vec3f, H: vec3f, alpha: vec2f ) -> vec3f {

		let alphaT = alpha.x;
		let alphaB = alpha.y;

		let Vis = ggxSmithVisibility( V, L, alpha );
		let D = ggxDistribution( H, alpha );

		return vec3f( D * Vis );

	}

`,[Lt,Tt]),Bl=D(`

	fn isMatchedIor( eta: f32 ) -> bool {

		return abs( eta - 1.0 ) < EPSILON;

	}

`,[N]),Vl=D(`

	fn specularBtdf( V: vec3f, L: vec3f, H: vec3f, alpha: vec2f, eta: f32 ) -> vec3f {

		let NdotV = V.z;
		let NdotL = L.z;
		let HdotV = dot( V, H );
		let HdotL = dot( L, H );

		// Heaviside function for G term
		if ( NdotV * HdotV < 0.0 || NdotL * HdotL < 0.0 || HdotV * HdotL > 0.0 ) {

			return vec3f( 0.0 );

		}

		let G1_i = ggxShadowMaskG1( V, alpha );
		let G1_o = ggxShadowMaskG1( L, alpha );

		// separable G2 product, no height correlation
		let denom = eta * HdotV + HdotL;
		let Vis = G1_i * G1_o * abs( HdotV ) * abs( HdotL ) /
			( abs( NdotV ) * abs( NdotL ) * denom * denom );

		let F = dielectricFresnel( abs( HdotV ), eta );

		let D = ggxDistribution( H, alpha );

		return vec3f( ( 1 - F ) * D * Vis );

	}

`,[Ot,Tt,gc]),Hl=D(`

	fn thinWallTransmissionRoughness( alpha: f32, eta: f32 ) -> f32 {

		let t = 3.4 * ( eta - 1.0 ) * ( eta - 0.5 ) * ( eta - 0.5 ) / ( eta * eta * eta );
		return saturate( alpha * sqrt( max( t, 0.0 ) ) );

	}

`),Ul=`
	const WAVELENGTH_FIT_A = 21.71348444564851;
	const WAVELENGTH_FIT_X0 = 0.5554867905834258;
	const WAVELENGTH_FIT_Y0 = 0.021659159132699574;
	const WAVELENGTH_FIT_N = 0.9707633294863183;
`,Wl=D(`

	fn sampleDispersionWavelength( rand: f32 ) -> f32 {

		${Ul}
		let r = WAVELENGTH_FIT_N * rand + WAVELENGTH_FIT_Y0;
		let micrometers = - log( 1.0 / r - 1.0 ) / WAVELENGTH_FIT_A + WAVELENGTH_FIT_X0;
		return clamp( 1000.0 * micrometers, 380.0, 780.0 );

	}

`),Gl=D(`

	fn dispersionWavelengthPdf( wavelength: f32 ) -> f32 {

		${Ul}
		let cdf = 1.0 / ( 1.0 + exp( - WAVELENGTH_FIT_A * ( wavelength / 1000.0 - WAVELENGTH_FIT_X0 ) ) );
		let range = ( 780.0 - 380.0 ) / 1000.0;
		return WAVELENGTH_FIT_A * cdf * ( 1.0 - cdf ) * range / WAVELENGTH_FIT_N;

	}

`),Kl=D(`

	fn dispersionIor( ior: f32, dispersion: f32, wavelength: f32 ) -> f32 {

		let nd = max( ior, 1.0 );
		let scale = ( nd - 1.0 ) * max( dispersion, 0.0 ) / 20.0;
		let lambda = clamp( wavelength, 380.0, 780.0 );
		return max( nd + scale * ( 523655.0 / ( lambda * lambda ) - 1.5168 ), 1.0 );

	}

`),Q=K(`shadingModel.storage.materials`),ql=q(`bvhData.fns.sampleTrianglePoint`),Jl=q(`shadingModel.fns.sampleTexel`),Yl=q(`bvhData.fns.getUvFromChannel`),Xl=q(`bvhData.fns.getColor`),Zl=s`

	fn getHitOpacity( materialIndex: u32, objectAlpha: f32, indices: vec3u, attributesOffset: u32, barycoord: vec3f, side: f32 ) -> f32 {

		let material = &${Q}[ materialIndex ];
		if ( side != 0.0 && material.side != 0.0 && side != material.side ) {

			return 0.0;

		}

		// opaque materials that aren't alpha tested skip the vertex and texture reads
		${Z(`ALPHA_TEST`)`
			if ( material.transparent != 0 || material.alphaTest > 0.0 ) {

				let vertex = ${ql}( barycoord, indices, attributesOffset );
				var opacity = material.opacity * objectAlpha;
				if ( material.vertexColors == 1 ) {

					opacity *= ${Xl}( vertex ).a;

				}

				if ( material.map != - 1 ) {

					let uv = ${Yl}( vertex, material.map );
					// TODO: the transform is read by index to work around a WebKit bug, which fails to compile a
					// matrix read through a storage pointer times a vector. Use "material" once it's fixed.
					let uvPrime = ${Q}[ materialIndex ].mapTransform * vec3f( uv, 1 );
					opacity *= ${Jl}( uvPrime.xy, material.map, 0 ).a;

				}

				if ( material.alphaMap != - 1 ) {

					let uv = ${Yl}( vertex, material.alphaMap );
					let uvPrime = ${Q}[ materialIndex ].alphaMapTransform * vec3f( uv, 1 );
					opacity *= ${Jl}( uvPrime.xy, material.alphaMap, 0 ).g;

				}

				// alpha tested surfaces below the cutoff are passed, and opaque alpha tested surfaces are fully opaque
				if ( opacity < material.alphaTest ) {

					return 0.0;

				}

				return select( 1.0, opacity, material.transparent != 0 );

			}
		`}

		return 1.0;

	}

`,Ql=s`

	fn getHitTransmission( materialIndex: u32, indices: vec3u, attributesOffset: u32, barycoord: vec3f ) -> f32 {

		let material = &${Q}[ materialIndex ];
		if ( material.transmission == 0.0 ) {

			return 0.0;

		}

		let vertex = ${ql}( barycoord, indices, attributesOffset );
		var transmission = material.transmission;
		if ( material.transmissionMap != - 1 ) {

			// the transform is read by index, as in "getHitOpacity"
			let uv = ${Yl}( vertex, material.transmissionMap );
			let uvPrime = ${Q}[ materialIndex ].transmissionMapTransform * vec3f( uv, 1 );
			transmission *= ${Jl}( uvPrime.xy, material.transmissionMap, 0 ).r;

		}

		var metalness = material.metalness;
		if ( material.metalnessMap != - 1 ) {

			let uv = ${Yl}( vertex, material.metalnessMap );
			let uvPrime = ${Q}[ materialIndex ].metalnessMapTransform * vec3f( uv, 1 );
			metalness *= ${Jl}( uvPrime.xy, material.metalnessMap, 0 ).b;

		}

		return transmission * ( 1.0 - metalness );

	}

`,$l=K(`bvhData.storage.objects`),eu=q(`shadingModel.fns.getSurfaceRecord`),tu=q(`shadingModel.materialGraphs.hasEmissionFn`),nu=s`

	fn getHitEmission( objectIndex: u32, indices: vec3u, barycoord: vec3f, side: f32, faceNormal: vec3f, view: vec3f ) -> vec3f {

		let materialIndex = ${$l}[ objectIndex ].materialIndex;
		let attributesOffset = ${$l}[ objectIndex ].attributesOffset;
		let material = &${Q}[ materialIndex ];
		if ( material.side != 0.0 && side != material.side ) {

			return vec3f( 0.0 );

		}

		// an emission graph runs with the rest of the material, at the point as a hit
		// TODO: only evaluate the graph fields the emission uses rather than the full surface record
		${Z(`MATERIAL_GRAPHS`)`
			if ( ${tu}( material.graphIndex ) ) {

				var hit: ${Qe};
				hit.barycoord = barycoord;
				hit.objectIndex = i32( objectIndex );
				hit.normal = faceNormal;
				hit.side = side;
				hit.indices = indices;

				var vertexData = ${ql}( barycoord, indices, attributesOffset );
				let matrixWorld = ${$l}[ objectIndex ].matrixWorld;
				vertexData.normal = normalize( transpose( ${$l}[ objectIndex ].inverseMatrixWorld ) * vec4f( vertexData.normal.xyz, 0.0 ) );
				vertexData.tangent = vec4f( ( matrixWorld * vec4f( vertexData.tangent.xyz, 0.0 ) ).xyz, vertexData.tangent.w );
				vertexData.position = ( matrixWorld * vec4f( vertexData.position, 1.0 ) ).xyz;

				let objectColor = ${$l}[ objectIndex ].color;
				return ${eu}( materialIndex, objectColor, vertexData, hit, view, 0.0 ).emission;

			}
		`}

		var emission = material.emissiveIntensity * material.emissive;
		if ( material.emissiveMap != - 1 ) {

			let vertex = ${ql}( barycoord, indices, attributesOffset );
			let uv = ${Yl}( vertex, material.emissiveMap );
			let uvPrime = ${Q}[ materialIndex ].emissiveMapTransform * vec3f( uv, 1.0 );
			emission *= ${Jl}( uvPrime.xy, material.emissiveMap, 0.0 ).rgb;

		}

		return emission;

	}

`,ru=s`

	fn applyDispersion( surf: ptr<function, SurfaceRecord>, wavelength: f32 ) -> bool {

		if ( surf.dispersion <= 0.0 || surf.ior <= 1.0 || surf.transmission <= 0.0 || surf.thinWall ) {

			return false;

		}

		surf.ior = ${Kl}( surf.ior, surf.dispersion, wavelength );
		surf.eta = select( surf.ior, 1.0 / surf.ior, surf.thinWall || surf.frontFace );
		surf.f0 = ${cc}( surf.eta );
		return true;

	}

`,iu=[[.362,442,.0624,.0374],[1.056,599.8,.0264,.0323],[-.065,501.1,.049,.0382]],au=[[.821,568.8,.0213,.0247],[.286,530.9,.0613,.0322]],ou=[[1.217,437,.0845,.0278],[.681,459,.0385,.0725]],su=f(nn.spaces[c].fromXYZ),cu=[2.2719377,3.4647771,3.6605261],lu=D(`

	fn cieLobe( lambda: f32, center: f32, widthBelow: f32, widthAbove: f32 ) -> f32 {

		let t = ( lambda - center ) * select( widthAbove, widthBelow, lambda < center );
		return exp( - 0.5 * t * t );

	}

`),uu=e=>e.map(([e,t,n,r])=>`${e} * cieLobe( lambda, ${t}, ${n}, ${r} )`).join(` + `),du=s`

	${[lu]}
	fn dispersionColorWeight( wavelength: f32 ) -> vec3f {

		let lambda = clamp( wavelength, ${380}.0, ${780}.0 );
		let xyz = vec3f(
			${uu(iu)},
			${uu(au)},
			${uu(ou)},
		);

		let linearRgb = max( ${su} * xyz, vec3f( 0.0 ) );
		return linearRgb * vec3f( ${cu.join(`, `)} ) / ${Gl}( lambda );

	}

`,fu=D(`

	fn fresnelMix( VdotH: f32, f0Color: vec3f, ior: f32, eta: f32, weight: f32, base: vec3f, layer: vec3f ) -> vec3f {

		var f0 = iorToF0( ior ) * f0Color;
		f0 = min( f0, vec3f( 1.0 ) );

		// reflect all light on total internal reflection, matching the WebGL evaluateFresnel function
		var fr = vec3f( 1.0 );
		if ( ! totalInternalReflection( abs( VdotH ), eta ) ) {

			fr = schlickFresnelVec( abs( VdotH ), f0, vec3f( 1.0 ) );

		}

		let maxFr = max( max( fr.r, fr.g ), fr.b );

		return ( 1.0 - weight * maxFr ) * base + weight * fr * layer;

	}

`,[pc,cc,mc]),pu=s`

	fn evalSensitivity( OPD: f32, shift: vec3f ) -> vec3f {

		let phase = 2.0 * ${Math.PI} * OPD * 1.0e-9;
		const val = vec3(5.4856e-13, 4.4201e-13, 5.2481e-13);
		const pos = vec3(1.6810e+06, 1.7953e+06, 2.2084e+06);
		const _var = vec3(4.3278e+09, 9.3046e+09, 6.6121e+09);

		var xyz = val * sqrt(2.0 * ${Math.PI} * _var) * cos(pos * phase + shift) * exp(-phase * phase * _var);
		xyz.x += 9.7470e-14 * sqrt(2.0 * ${Math.PI} * 4.5282e+09) * cos(2.2399e+06 * phase + shift.x) * exp(-4.5282e+09 * phase * phase);
		xyz /= 1.0685e-7;

		let rgb = ${su} * xyz;
		return rgb;

	}

`,mu=D(`

	fn iridescentFresnel(
		cosTheta1: f32, baseF0: vec3f, iridescenceIor: f32,
		outsideIor: f32, iridescenceThickness: f32,
	) -> vec3f {

		let iorRatio = outsideIor / iridescenceIor;
		let sinTheta2Sq = iorRatio * iorRatio * ( 1.0 - cosTheta1 * cosTheta1 );
		let cosTheta2Sq = 1.0 - sinTheta2Sq;

		// Handle total internal reflection
		if ( cosTheta2Sq < 0.0 ) {

			return vec3( 1.0 );

		}

		let cosTheta2 = sqrt( cosTheta2Sq );

		// First interface: air -> iridescent thin film
		let R0 = iorToF0General( iridescenceIor, outsideIor );
		let R12 = schlickFresnel( cosTheta1, R0 );
		let R21 = R12;
		let T121 = 1.0 - R12;
		let phi12 = select( 0.0, PI, iridescenceIor < outsideIor );
		let phi21 = PI - phi12;

		// Second interface: iridescent thin film -> base material
		let baseIor = fresnel0ToIor( clamp( baseF0, vec3( 0.0 ), vec3( 0.9999 ) ) ); // guard against 1.0
		let R1 = iorToF0GeneralVec( baseIor, vec3( iridescenceIor ) );
		var R23 = schlickFresnelVec( cosTheta2, R1, vec3( 1.0 ) );

		// Handle total internal reflection at the film -> base interface
		// NOTE: Added separately from the original implementation. Is this correct?
		R23 = select( R23, vec3( 1.0 ), totalInternalReflectionVec( cosTheta2, vec3( iridescenceIor ) / baseIor ) );
		let phi23 = select( vec3( 0.0 ), vec3( PI ), baseIor < vec3( iridescenceIor ) );

		// Phase shift
		let OPD = 2.0 * iridescenceIor * iridescenceThickness * cosTheta2;
		let phi = vec3( phi21 ) + phi23;

		// Analytical integration
		// Compound terms
		let R123 = clamp( R12 * R23, vec3( 1e-5 ), vec3( 0.9999 ) );
		let r123 = sqrt( R123 );
		let Rs = T121 * T121 * R23 / ( vec3( 1.0 ) - R123 );

		// Reflectance term for m = 0 (DC term amplitude)
		let C0 = R12 + Rs;
		var I = C0;

		// Reflectance term for m > 0 (pairs of diracs)
		var Cm = Rs - T121;
		for (var m = 1; m <= 2; m += 1) {

			Cm *= r123;
			let Sm = 2.0 * evalSensitivity( f32( m ) * OPD, f32( m ) * phi );
			I += Cm * Sm;

		}

		return max( I, vec3(0.0) );

	}

`,[lc,uc,fc,dc,pu,hc]),hu=(e=mu)=>s`

	fn transmissionFresnel( cosTheta: f32, surf: ${Be} ) -> ${an} {

		var result: ${an};
		let cosine = saturate( abs( cosTheta ) );
		let matchedIor = ${Bl}( surf.eta );
		let airIncident = surf.thinWall || surf.frontFace;
		let dielectricFresnel = ${gc}( cosine, surf.eta );

		// Keep matched media transparent unless a real thin-film layer is present. This avoids
		// introducing the non-physical Schlick F90 reflection produced by KHR_materials_specular
		// when the substrate itself has no IOR boundary.
		var reflectance = vec3f( 0.0 );
		if ( ! matchedIor ) {

			let specularF0 = min( surf.f0 * surf.specularColor, vec3f( 1.0 ) );
			let dielectricReflectance = select(
				vec3f( dielectricFresnel ),
				${pc}( cosine, specularF0, vec3f( 1.0 ) ),
				airIncident,
			);
			reflectance = surf.specularIntensity * dielectricReflectance;

		}

		reflectance = clamp( reflectance, vec3f( 0.0 ), vec3f( 1.0 ) );
		var transmittance = vec3f( 1.0 ) - reflectance;

		${Z(`IRIDESCENCE`)`
			if ( surf.iridescence > 0.0 ) {

				// The media on either side of the film are air outside and the volume interior as
				// the base. Swap them on interior hits so film-interface TIR remains possible.
				let outsideIor = select( surf.ior, 1.0, airIncident );
				let filmBaseIor = select( 1.0, surf.ior, airIncident );
				let filmReflectance = clamp( ${e}(
					cosine,
					vec3f( ${cc}( filmBaseIor ) ),
					surf.iridescenceIor,
					outsideIor,
					surf.iridescenceThickness,
				), vec3f( 0.0 ), vec3f( 1.0 ) );

				reflectance = mix( reflectance, filmReflectance, surf.iridescence );
				transmittance = mix( transmittance, vec3f( 1.0 ) - filmReflectance, surf.iridescence );

			}
		`}

		result.reflectance = reflectance;
		result.transmittance = transmittance;

		// Include the base-color tint in the transmission energy, as Cycles does when it
		// computes the glass reflection probability from its two tinted coefficients.
		let reflectEnergy = dot( reflectance, vec3f( 1.0 / 3.0 ) );
		let transmissionTint = select( sqrt( surf.color ), surf.color, surf.thinWall );
		let transmitEnergy = dot( transmittance * transmissionTint, vec3f( 1.0 / 3.0 ) );
		let totalEnergy = reflectEnergy + transmitEnergy;
		result.reflectProbability = select( 0.0, reflectEnergy / max( totalEnergy, EPSILON ), totalEnergy > EPSILON );

		return result;

	}

`,gu=D(`

	fn conductorFresnel( VdotH: f32, f0: vec3f, specular: vec3f ) -> vec3f {

		return specular * schlickFresnelVec( abs( VdotH ), f0, vec3f( 1 ) );

	}

`,[pc]),_u=D(`

	fn fresnelCoat( VdotNc: f32, ior: f32, base: vec3f, layer: vec3f, weight: f32 ) -> vec3f {

		let f0 = iorToF0( ior );
		let F = schlickFresnel( abs( VdotNc ), f0 );

		return mix( base, layer, weight * F );

	}

`,[cc,fc]),vu=e=>s`

	fn albedo(
		eta: f32,
		includeFresnel: bool,
		includeRefraction: bool,
		globalId: vec3u,
		layer: u32,
	) -> void {

		// The matched-IOR limit is a unit-energy delta transmission event, so it cannot
		// be integrated with the rough BTDF below.
		if ( includeRefraction && ${Bl}( eta ) ) {

			textureStore( ${e}, vec3( globalId.xy, layer ), vec4( 1.0 ) );
			return;

		}

		// sample the brdf directions in a grid pattern
		const GRID_SIZE = 64u;

		// TODO: this sampling means that energy at 0.0 & 1.0 roughness (and 0 and 90deg cos) are never
		// written to the texture due to the half texel inset, resulting in small, though possibly noticeable,
		// error in common cases.
		let dimensions = textureDimensions( ${e} ).xy;
		let uv = ( vec2f( globalId.xy ) + vec2f( 0.5 ) ) / vec2f( dimensions );

		let cosThetaO = uv.x;
		let roughness = uv.y;
		let alpha = roughness * roughness;

		let wo = vec3( sqrt( 1 - cosThetaO * cosThetaO ), 0 , cosThetaO );

		let f0 = ${cc}( eta );

		var result = 0.0;
		for ( var x = 0u; x < GRID_SIZE; x++ ) {

			for ( var y = 0u; y < GRID_SIZE; y++ ) {

				// calculate the half vector to sample
				let gridPoint = vec2f( vec2u( x, y ) ) + vec2f( 0.5 );
				let sampleUv = gridPoint / f32( GRID_SIZE );
				let wh = ${Bt}( wo, vec2( alpha ), sampleUv );

				var f = 1.0;
				if ( includeFresnel ) {

					// use the exact dielectric fresnel so the table agrees with the fresnel used
					// for lobe sampling
					f = ${gc}( dot( wo, wh ), eta );

				}

				// air-incident reflection is evaluated with schlick in bsdfEval - only the
				// volume-incident ( TIR ) glass reflection uses the exact fresnel
				var reflectionF = f;
				if ( eta < 1.0 ) {

					reflectionF = ${fc}( dot( wo, wh ), f0 );

				}

				// reflection lobe - samples landing below the surface are lost
				let wi = - reflect( wo, wh );
				let reflectionPdf = ${lt}( wo, wh, vec2f( alpha ) );
				if ( wi.z > 0.0 && reflectionPdf != 0.0 ) {

					let specular = ${zl}( wo, wi, wh, vec2f( alpha ) );
					result += reflectionF * specular.x * wi.z / reflectionPdf;

				}

				// refraction lobe - the btdf carries its own ( 1 - F ) fresnel weight, and
				// samples landing back above the surface are lost
				if ( includeRefraction ) {

					let wiRefract = refract( - wo, wh, eta );
					if ( wiRefract.z < 0.0 ) {

						let transmission = ${Vl}( wo, wiRefract, wh, vec2f( alpha ), eta );
						let pdf = ${Le}( wo, wiRefract, wh, vec2f( alpha ), eta );
						if ( pdf != 0.0 ) {

							result += transmission.x * abs( wiRefract.z ) / pdf;

						}

					}

				}

			}

		}

		result /= f32( GRID_SIZE * GRID_SIZE );

		textureStore( ${e}, vec3( globalId.xy, layer ), vec4( result ) );

	}

`,yu=class extends X{constructor(){let e={envInfo:{value:null},lightsInfo:{value:null},outputTarget:dn(zo()).toReadWrite(),sampleCountTarget:dn(Bo()).toReadWrite(),offset:l(new y),tileSize:l(new y),globalSeed:l(0,`uint`),maxBounces:l(5,`uint`),maxTransparentBounces:l(5,`uint`),maxDiffuseBounces:l(4,`uint`),maxGlossyBounces:l(4,`uint`),maxTransmissiveBounces:l(12,`uint`),maxSubsurfaceBounces:l(256,`uint`),maxFogBounces:l(0,`uint`),cameraInVolume:l(1,`uint`),misEnabled:l(1,`uint`),maxSamples:l(0,`uint`),filterGlossy:l(1),backgroundInfo:{value:null},transmissiveBackground:l(1),accumulateAux:l(0,`uint`),auxTarget:dn(Vo()).toReadWrite(),textures:A(new S),textureSampler:Et(new S),globalId:j},t=K(`bvhData.fns.raycastFirstHit.outputType`),n=q(`bvhData.fns.raycastFirstHit`),r=q(`bvhData.fns.raycastShadow`),i=q(`bvhData.fns.sampleTrianglePoint`),a=q(`shadingModel.fns.getSurfaceRecord`),o=q(`bvhData.fns.getCameraRay`),c=q(`shadingModel.fns.bsdfSample`),u=q(`shadingModel.fns.bsdfEvalPdf`),d=q(`shadingModel.fns.getMaterialMedium`),f=q(`shadingModel.fns.applyDispersion`),p=q(`shadingModel.fns.isAuxSurface`),m=q(`shadingModel.fns.isMatte`),h=K(`bvhData.storage.objects`),g=Ea(`envInfo.value.getTotalSum`,e),_=Ea(`envInfo.value.intensityNode`,e),v=Ea(`envInfo.value.sampleColor`,e),b=Ea(`envInfo.value.getDirPdf`,e),x=Ea(`backgroundInfo.value.sampleColor`,e),C=G(`lightsInfo.value.getDirectLight`,e),w=G(`lightsInfo.value.getLightHits`,e),ee=G(`lightsInfo.value.getEnvironmentPdf`,e),te=G(`lightsInfo.value.getEmissiveHitWeight`,e),ne=G(`lightsInfo.value.sampleLight`,e),T=s`
			fn getLightContribution(
				lightRec: ${jt}, evalColor: vec3f, evalPdf: f32, hitPoint: vec3f, hitNormal: vec3f, stack: ${rl},
				throughput: vec3f, bounce: u32, maxBounces: u32,
			) -> vec3f {

				if ( evalPdf <= 0.0 ) {

					return vec3f( 0.0 );

				}

				// the shadow ray toward the light
				var shadowRay: ${J};
				${Hc}( hitPoint, hitNormal, lightRec.direction, lightRec.dist, &shadowRay );
				let mediumDepth = ${Cl}( stack, shadowRay.maxDist );

				// opaque occlusion, and the light let through by the partially transparent surfaces and the volumes passed
				var shadowHit: ${t};
				let occluded = ${r}( shadowRay, &shadowHit );
				let transmittance = ${wl}( mediumDepth + shadowHit.fogDepth, shadowHit.occlusion );
				if ( occluded ) {

					return vec3f( 0.0 );

				}

				return ${C}(
					lightRec.pdf, lightRec.emission, lightRec.lightType, evalColor, evalPdf,
					transmittance, shadowHit.skippedOcclusion, throughput, bounce + 1u, maxBounces,
				);

			}
		`,re=s`

			fn compute(

				// indices and target
				globalId: vec3u,

				// tiles
				offset: vec2u,
				tileSize: vec2u,

				// settings
				globalSeed: u32,
				maxBounces: u32,
				maxTransparentBounces: u32,
				maxDiffuseBounces: u32,
				maxGlossyBounces: u32,
				maxTransmissiveBounces: u32,
				maxSubsurfaceBounces: u32,
				maxFogBounces: u32,
				cameraInVolume: u32,
				misEnabled: u32,
				maxSamples: u32,
				filterGlossy: f32,

				transmissiveBackground: u32,
				accumulateAux: u32,

			) -> void {

				// make sure we don't bleed over the edge of our tile
				if ( globalId.x >= tileSize.x || globalId.y >= tileSize.y ) {

					return;

				}

				// to screen coordinates
				let indexUV = offset + globalId.xy;
				let targetDimensions = textureDimensions( ${e.outputTarget} );
				if ( indexUV.x >= targetDimensions.x || indexUV.y >= targetDimensions.y ) {

					return;

				}

				// skip the pixel once it has hit the sample limit
				let sampleCount = textureLoad( ${e.sampleCountTarget}, indexUV ).r & ${Hs}u;
				if ( maxSamples != 0u && sampleCount >= maxSamples ) {

					return;

				}

				// the sample count indexes the pixel's sequence, as in the wavefront, and the global seed gives each render its own
				${ec}( globalSeed, indexUV.xy, sampleCount, 0 );

				// scene ray
				var ray: ${J};
				if ( ! ${o}( indexUV, ${rc}( ${0} ), vec2f( targetDimensions ), &ray ) ) {

					// a declined pixel never takes a sample, so with a cap it counts as finished
					if ( maxSamples != 0u ) {

						textureStore( ${e.sampleCountTarget}, indexUV, vec4( maxSamples ) );

					}

					return;

				}

				ray.direction = normalize( ray.direction );

				// CameraRayKernel
				// path state
				var resultColor = vec4f( 0, 0, 0, 1 );
				var throughputColor = vec3f( 1.0 );
				var scatterPdf = 1.0;
				var minPdf = 1.0;
				var isFullyTransmissive = true;

				// alpha pass throughs move the traversal start, "rayStart" along the ray, and keep the origin for MIS
				var alphaDepth = 0u;
				var rayStart = 0.0;
				var maxDist = ray.maxDist;
				var traceOrigin = ray.origin;

				// negative until the first dispersive hit applies its weight
				${Z(`TRANSMISSION`)`
					var dispersionWavelength = - ${Wl}( ${nc}( ${7} ) );
				`}

				// scatter events in subsurface walks and fog, counted apart from bounces
				var subsurfaceBounces = 0u;
				var fogBounces = 0u;

				// the diffuse, glossy and transmission bounces taken, for their own limits
				var bounceCounts = 0u;

				// set after a subsurface scatter, where no light is sampled
				var mediumScattered = false;

				// the medium the camera ray starts in
				var cameraStack = ${vl}();
				if ( cameraInVolume != 0u ) {

					cameraStack = ${yl}( ray.origin );

				}

				var medium = ${bl}( cameraStack );

				// added last, a camera miss overwrites the pixel with the background
				var lightHitColor = vec3f( 0.0 );
				var cameraHitLight = false;

				// the denoiser's albedo and normal, from the first scatter, or the last mirror or transmission hit
				var auxFound = false;
				var auxAlbedo = vec3f( 0.0 );
				var auxNormal = vec3f( 0.0 );

				for ( var bounce = 0u; bounce < maxBounces; bounce ++ ) {

					// TraceRayKernel
					// trace the queued segment, in fog up to a sampled scatter distance as "queueRay" does
					var traceRay = Ray( traceOrigin, ray.direction, 0.0 );
					// the records declared in this loop are initialized explicitly: Chrome on Linux keeps a struct's values from the
					// previous iteration instead of zeroing it, and a stale hit would cull every surface farther than it
					var hitResult = ${t}();
					var didHitSurface = false;
					var scatterDist = 0.0;
					if ( medium.subsurface == 0u ) {

						${Z(`FOG`)`
							scatterDist = ${Ol}( medium, throughputColor, ${rc}( ${8} ) );
						`}
						traceRay.maxDist = select( maxDist, select( scatterDist, min( maxDist, scatterDist ), maxDist > 0.0 ), scatterDist > 0.0 );
						didHitSurface = ${n}( traceRay, &hitResult );

					}

					// SubsurfaceKernel
					// walk a path inside a subsurface medium, scatter by scatter, until it reaches a surface or ends
					if ( medium.subsurface != 0u ) {

						var isWalkTerminated = false;
						loop {

							var stepWeight = vec3f( 0.0 );
							let walkStep = ${Al}(
								medium, throughputColor, maxSubsurfaceBounces,
								&traceRay, &hitResult, &stepWeight, &subsurfaceBounces,
							);
							throughputColor *= stepWeight;

							if ( walkStep == ${1}u ) {

								didHitSurface = hitResult.didHit;
								break;

							} else if ( walkStep == ${2}u ) {

								isWalkTerminated = true;
								break;

							}

							mediumScattered = true;
							isFullyTransmissive = false;
							${tc}();

						}

						if ( isWalkTerminated ) {

							break;

						}

						// the walk ends with a segment from its last scatter
						ray.origin = traceRay.origin;
						ray.direction = traceRay.direction;
						rayStart = 0.0;
						traceOrigin = ray.origin;

					}

					// LogicKernel
					let surfaceDist = select( ${zc}, hitResult.dist, didHitSurface );

					// the segment's medium weight. In fog it scatters at its sampled distance unless a surface is nearer
					throughputColor *= ${kl}( medium, throughputColor, scatterDist, surfaceDist );
					var segmentDist = surfaceDist;
					var didHit = didHitSurface;
					${Z(`FOG`)`
						let isFogScatter = scatterDist > 0.0 && scatterDist < surfaceDist;
						segmentDist = select( surfaceDist, scatterDist, isFogScatter );
						didHit = didHitSurface || isFogScatter;
					`}

					// MIS against the light sampling at the previous vertex. None for camera segments or subsurface scatters
					let isMISWeighted = misEnabled != 0u && bounce > 0u && ! mediumScattered;

					// area lights crossed along the segment
					let segmentLightHits = ${w}( ray.origin, ray.direction, rayStart, rayStart + segmentDist, throughputColor, scatterPdf, isMISWeighted, bounce );
					lightHitColor += segmentLightHits.rgb;
					cameraHitLight = cameraHitLight || ( bounce == 0u && segmentLightHits.a > 0.0 );

					// next event estimation. The vertex below evaluates the bsdf or phase function toward the light. A fog
					// scatter has no surface, its position is measured along the ray from the origin
					var position = traceOrigin + ray.direction * segmentDist;
					${Z(`FOG`)`
						if ( isFogScatter ) {

							position = ray.origin + ray.direction * ( rayStart + scatterDist );

						}
					`}

					// the MIS weight of the hit's emission against sampling it as a light from the previous vertex
					var emissionWeight = 1.0;
					if ( isMISWeighted && didHitSurface ) {

						emissionWeight = ${te}( ray.origin, position, hitResult.normal, hitResult.objectIndex, hitResult.indices.w, scatterPdf );

					}

					var lightRec = ${jt}();
					if ( didHit ) {

						if ( misEnabled != 0u ) {

							lightRec = ${ne}( position, ${ac}( ${5} ) );

						}

					} else {

						// escaped: the environment, or the background for camera segments and fully transmissive paths
						if ( bounce > 0u && ! isFullyTransmissive ) {

							var misWeight = 1.0;
							if ( isMISWeighted ) {

								// weighted against the light sampling choosing the environment
								let envPdf = ${ee}( ray.origin, ray.direction );
								misWeight = select( 1.0, ${Fc}( scatterPdf, envPdf ), envPdf > 0.0 );

							}

							let environment = ${v}( ray.direction ).rgb * throughputColor * misWeight;
							let environmentLight = ${yc}( environment, bounce );
							resultColor += vec4f( environmentLight, 0.0 );

						} else {

							// the background, blended by the transmissive background mode
							let rng = ${rc}( ${1} );
							let bg = ${x}( ray.direction, rng );
							if ( bounce == 0u ) {

								// camera ray
								let background = ${yc}( bg.a * bg.rgb, bounce );
								resultColor = vec4f( background, bg.a );

							} else {

								// seen through transmissive surfaces
								let env = ${v}( ray.direction );
								let avg = saturate( dot( throughputColor, vec3f( 1.0 / 3.0 ) ) );
								let transparency = ( 1.0 - bg.a ) * avg;

								var misWeight = 1.0;
								if ( misEnabled != 0u && ${g}() > 0.0 && ${_} > 0.0 ) {

									let envPdf = ${b}( ray.direction );
									misWeight = ${Fc}( scatterPdf, envPdf );

								}

								if ( transmissiveBackground == ${0}u ) {

									// display the env map through transmissive surfaces
									let background = ${yc}( env.rgb * throughputColor * misWeight, bounce );
									resultColor = vec4f(
										resultColor.rgb + background,
										1.0,
									);

								} else if ( transmissiveBackground == ${2}u ) {

									// fade the background by the throughput color average
									let background = ${yc}( bg.a * bg.rgb * throughputColor * misWeight, bounce );
									resultColor = vec4f(
										resultColor.rgb + background,
										1.0 - transparency,
									);

								} else {

									// fade the background by the throughput color average, mixing in env lighting
									var light = mix( env.rgb, bg.rgb, bg.a ) * misWeight;
									let background = ${yc}( light * throughputColor, bounce );
									resultColor = vec4f(
										resultColor.rgb + background,
										1.0 - transparency,
									);

								}

							}

						}

						break;

					}

					// MaterialKernel
					// the vertex: its light evaluation, next direction, and where the bounce and shadow rays start. The shadow
					// ray leaves the hit point, offset off the surface along its normal, which stays zero in fog
					var scatterRec = ${ln}();
					var lightEvalColor = vec3f( 0.0 );
					var lightEvalPdf = 0.0;
					var bounceOrigin = position;
					var shadowHitPoint = position;
					var shadowHitNormal = vec3f( 0.0 );
					var shadowStack = medium.stack;
					var keepsScatterPdf = false;
					var emission = vec3f( 0.0 );
					var isTerminated = false;

					// the hit as staged by the wavefront. A fog scatter has no surface
					var hit = ${Qe}();
					hit.bounce = bounce;

					// without fog the surface branch below is a plain block
					${Z(`FOG`)`
						if ( isFogScatter ) {

							// a fog scatter. The phase function is its own pdf. Out of fog bounces the path ends here
							lightEvalPdf = ${Pc}( dot( ray.direction, lightRec.direction ), medium.anisotropy );
							lightEvalColor = vec3f( lightEvalPdf );
							scatterRec.direction = ${Nc}( ray.direction, medium.anisotropy, ${rc}( ${9} ) );
							scatterRec.pdf = ${Pc}( dot( ray.direction, scatterRec.direction ), medium.anisotropy );
							scatterRec.color = vec3f( scatterRec.pdf );
							isTerminated = fogBounces >= maxFogBounces;
							isFullyTransmissive = false;
							fogBounces ++;

						} else
					`} {

						hit.barycoord = hitResult.barycoord;
						hit.objectIndex = i32( hitResult.objectIndex );
						hit.normal = hitResult.normal;
						hit.side = hitResult.side;
						hit.indices = hitResult.indices.xyz;
						hit.dist = hitResult.dist;

						// a whole struct, not a pointer alias, which Safari fails to compile
						let objectInfo = ${h}[ hit.objectIndex ];

						var vertexData = ${i}( hit.barycoord, hit.indices, objectInfo.attributesOffset );
						vertexData.normal = normalize( transpose( objectInfo.inverseMatrixWorld ) * vec4f( vertexData.normal.xyz, 0.0 ) );
						vertexData.tangent = vec4f( ( objectInfo.matrixWorld * vec4f( vertexData.tangent.xyz, 0.0 ) ).xyz, vertexData.tangent.w );
						vertexData.position = ( objectInfo.matrixWorld * vec4f( vertexData.position, 1.0 ) ).xyz;

						let view = - ray.direction;

						// blur glossy surfaces after low pdf bounces, Cycles' filter glossy
						let blurRoughness = sqrt( clamp( 1.0 - filterGlossy * minPdf, 0.0, 1.0 ) ) * 0.5;

						var surface = ${a}( objectInfo.materialIndex, objectInfo.color, vertexData, hit, view, blurRoughness );
						let materialMedium = ${d}( objectInfo.materialIndex );

						// a matte surface hit by the camera renders transparent. Lights passed stay, added after the loop
						let isMatte = ${m}( surface ) && hit.bounce == 0u;
						if ( isMatte ) {

							resultColor = vec4f( 0.0 );
							break;

						}

						// pass through partially transparent surfaces by chance, and fog boundaries always, advancing the
						// alpha depth but not the bounce
						let passesThrough = ${Z(`FOG`)`materialMedium.fogVolume ||`} ${nc}( ${50} ) > surface.opacity;
						if ( passesThrough ) {

							// out of transparent bounces
							if ( alphaDepth >= maxTransparentBounces ) {

								break;

							}

							${Z(`FOG`)`
								if ( materialMedium.fogVolume ) {

									var stack = medium.stack;
									if ( hit.side > 0.0 ) {

										${gl}( &stack, objectInfo.materialIndex );

									} else {

										${_l}( &stack, objectInfo.materialIndex );

									}

									medium = ${bl}( stack );

								}
							`}

							// restart the traversal past the surface. The ray keeps its origin
							traceOrigin = ${xc}( vertexData.position.xyz, ray.direction, hit.normal );
							maxDist = max( maxDist - hit.dist, 0.0 );
							rayStart += hit.dist;
							alphaDepth ++;
							${tc}();
							bounce --;
							continue;

						}

						// dispersion, with the hero wavelength's weight applied at the first dispersive hit
						${Z(`TRANSMISSION`)`
							let wavelength = abs( dispersionWavelength );
							if ( ${f}( &surface, wavelength ) && dispersionWavelength < 0.0 ) {

								dispersionWavelength = wavelength;
								throughputColor *= ${du}( wavelength );

							}
						`}

						// emission, gathered below
						emission = surface.emission * emissionWeight;

						// the previous vertex's light sample already passed a surface hidden from shadow rays, so this one
						// skips lights behind it. Camera rays have no previous light sample
						let isShadowHidden = isMISWeighted && objectInfo.visibleToShadowRays == 0u;
						if ( isShadowHidden && dot( lightRec.direction, hit.normal ) < 0.0 ) {

							lightRec.pdf = 0.0;

						}

						// evaluate the bsdf toward the light. The pdf is 0 without NEE
						if ( lightRec.pdf > 0.0 ) {

							let evalRec = ${u}( hit, surface, view, lightRec.direction );
							lightEvalColor = evalRec.color;
							lightEvalPdf = evalRec.pdf;
							shadowHitPoint = vertexData.position.xyz;
							shadowHitNormal = hit.normal;
							shadowStack = ${xl}(
								medium.stack, objectInfo.materialIndex, hit.side, ! materialMedium.volume,
								ray.direction, lightRec.direction, hit.normal,
							);

						}

						// sample the next bounce direction
						scatterRec = ${c}( hit, surface, view );

						// the denoiser's albedo and normal, from the first scatter
						if ( ! auxFound ) {

							auxFound = ${p}( surface, scatterRec );
							auxAlbedo = saturate( throughputColor * surface.color );
							auxNormal = surface.normal;

						}

						isTerminated = all( scatterRec.color == vec3f( 0.0 ) ) || ${vc}( scatterRec );
						let isTransmissive = scatterRec.scatterType == ${2}u;
						isFullyTransmissive = isFullyTransmissive && isTransmissive;

						// the bounce also counts toward its kind's limit
						let maxTypeBounces = vec3u( maxDiffuseBounces, maxGlossyBounces, maxTransmissiveBounces );
						isTerminated = isTerminated || ${Nl}( &bounceCounts, scatterRec.scatterType, maxTypeBounces );

						// transmitting through a surface hidden from shadow rays keeps the previous vertex's pdf for MIS, like
						// an alpha pass through
						keepsScatterPdf = isShadowHidden && isTransmissive;

						// track the smallest pdf seen along the path for the glossy filter
						minPdf = min( minPdf, scatterRec.pdf );

						// refracting through a volume's surface enters or exits it
						if ( isTransmissive && materialMedium.volume ) {

							var stack = medium.stack;
							if ( hit.side > 0.0 ) {

								${gl}( &stack, objectInfo.materialIndex );

							} else {

								${_l}( &stack, objectInfo.materialIndex );

							}

							// a subsurface volume isn't on the stack, refracting into one starts a walk through it
							medium = ${bl}( stack );
							if ( hit.side > 0.0 && ${ml}( objectInfo.materialIndex ) ) {

								medium = ${hl}( objectInfo.materialIndex );
								medium.stack = stack;

							}

						}

						bounceOrigin = ${xc}( vertexData.position.xyz, scatterRec.direction, hit.normal );

					}

					// finished paths skip the bounce but still gather the vertex's light below
					let newBounce = hit.bounce + 1u;
					isTerminated = isTerminated || newBounce >= maxBounces;

					// Russian roulette from the second vertex on, as in Cycles' path_state_continuation_probability
					if ( ! isTerminated && hit.bounce >= 1u ) {

						let rrThroughput = throughputColor * scatterRec.color / scatterRec.pdf;
						let rrProb = saturate( sqrt( max( max( rrThroughput.r, rrThroughput.g ), rrThroughput.b ) ) );
						isTerminated = rrProb <= 0.0 || ${nc}( ${6} ) > rrProb;
						if ( ! isTerminated ) {

							// fold the survival boost into the scatter color
							scatterRec.color /= rrProb;

						}

					}

					// LogicKernel, resolving the vertex on its next pass
					// the vertex's light sample and emission, with the pre-scatter throughput, clamped at the segment's depth
					if ( lightRec.pdf > 0.0 ) {

						let directLight = ${T}( lightRec, lightEvalColor, lightEvalPdf, shadowHitPoint, shadowHitNormal, shadowStack, throughputColor, bounce, maxBounces );
						resultColor += vec4f( directLight, 0.0 );

					}

					resultColor += vec4f( ${yc}( throughputColor * emission, bounce ), 0.0 );

					if ( isTerminated ) {

						break;

					}

					// apply the scatter across the next segment
					throughputColor *= scatterRec.color / scatterRec.pdf;
					scatterPdf = select( scatterRec.pdf, scatterPdf, keepsScatterPdf );
					mediumScattered = false;
					if ( all( throughputColor == vec3f( 0.0 ) ) ) {

						break;

					}

					// MaterialKernel
					// the next segment starts at the bounce origin
					ray.origin = bounceOrigin;
					ray.direction = scatterRec.direction;
					rayStart = 0.0;
					maxDist = 0.0;
					traceOrigin = ray.origin;

					${tc}();

				}

				// visible lights are opaque against a transparent background
				resultColor += vec4f( lightHitColor, 0.0 );
				if ( cameraHitLight ) {

					resultColor.a = 1.0;

				}

				let nextSampleCount = sampleCount + 1;
				// store the color rows top down to match a rasterized render target
				let colorIndex = vec2u( indexUV.x, targetDimensions.y - 1u - indexUV.y );

				// the color is updated in place, a layer per channel. Firefox doesn't accept storage textures as function
				// arguments, so the binding is accessed directly
				let prevColor = vec4f(
					textureLoad( ${e.outputTarget}, colorIndex, 0 ).r,
					textureLoad( ${e.outputTarget}, colorIndex, 1 ).r,
					textureLoad( ${e.outputTarget}, colorIndex, 2 ).r,
					textureLoad( ${e.outputTarget}, colorIndex, 3 ).r,
				);
				let blendedColor = ${Rc}( prevColor, resultColor, 1.0 / f32( nextSampleCount ) );
				textureStore( ${e.sampleCountTarget}, indexUV, vec4( ${Vs}u | nextSampleCount ) );
				textureStore( ${e.outputTarget}, colorIndex, 0, vec4f( blendedColor.r ) );
				textureStore( ${e.outputTarget}, colorIndex, 1, vec4f( blendedColor.g ) );
				textureStore( ${e.outputTarget}, colorIndex, 2, vec4f( blendedColor.b ) );
				textureStore( ${e.outputTarget}, colorIndex, 3, vec4f( blendedColor.a ) );

				// the auxiliary images are blended the same way, in the same row order
				if ( accumulateAux != 0u ) {

					var auxPacked: vec3u;
					for ( var layer = 0u; layer < ${3}u; layer ++ ) {

						auxPacked[ layer ] = textureLoad( ${e.auxTarget}, colorIndex, layer ).r;

					}

					auxPacked = ${Ro}( auxPacked, auxAlbedo, auxNormal, 1.0 / f32( nextSampleCount ) );
					for ( var layer = 0u; layer < ${3}u; layer ++ ) {

						textureStore( ${e.auxTarget}, colorIndex, layer, vec4u( auxPacked[ layer ] ) );

					}

				}

			}`;super(re(e)),this.defineUniformAccessors(e)}},bu=class extends X{constructor(){let e={globalId:j,outputTarget:dn(new se(1,1)).toWriteOnly()},t=s`
			fn compute( globalId: vec3u ) -> void {

				textureStore( ${e.outputTarget}, ${()=>e.outputTarget.value.isArrayTexture?`globalId.xy, globalId.z`:`globalId.xy`}, vec4( 0, 0, 0, 0 ) );

			}
		`;super(t(e)),this.defineUniformAccessors({target:e.outputTarget})}},xu=4294967296,Su=new w({minSamples:{type:`uint`,atomic:!0},maxSamples:{type:`uint`,atomic:!0},totalLo:{type:`uint`,atomic:!0},totalHi:{type:`uint`,atomic:!0},pixelCount:{type:`uint`,atomic:!0},finishedCount:{type:`uint`,atomic:!0}},`SampleCounters`),Cu=class extends X{constructor(){let e={counters:P(new k(1,1),Su)},t=s`
			fn compute() -> void {

				atomicStore( &${e.counters}[ 0 ].minSamples, 0xFFFFFFFFu );
				atomicStore( &${e.counters}[ 0 ].maxSamples, 0u );
				atomicStore( &${e.counters}[ 0 ].totalLo, 0u );
				atomicStore( &${e.counters}[ 0 ].totalHi, 0u );
				atomicStore( &${e.counters}[ 0 ].pixelCount, 0u );
				atomicStore( &${e.counters}[ 0 ].finishedCount, 0u );

			}
		`;super(t(e)),this.defineUniformAccessors(e)}},wu=class extends X{constructor(){let e={globalId:j,maxSamples:l(0,`uint`),counters:P(new k(1,1),Su),sampleCountTarget:dn(new se(1,1)).toReadOnly()},t=s`
			fn compute( globalId: vec3u, maxSamples: u32 ) -> void {

				let targetDimensions = textureDimensions( ${e.sampleCountTarget} );
				if ( globalId.x >= targetDimensions.x || globalId.y >= targetDimensions.y ) {

					return;

				}

				// pixels without a camera ray aren't part of the image, so skip rather than count zero
				let combinedField = textureLoad( ${e.sampleCountTarget}, globalId.xy ).r;
				if ( ( combinedField & ${Vs}u ) == 0u ) {

					return;

				}

				let samples = combinedField & ${Hs}u;

				atomicMin( &${e.counters}[ 0 ].minSamples, samples );
				atomicMax( &${e.counters}[ 0 ].maxSamples, samples );
				atomicAdd( &${e.counters}[ 0 ].pixelCount, 1u );

				if ( maxSamples != 0u && samples >= maxSamples ) {

					atomicAdd( &${e.counters}[ 0 ].finishedCount, 1u );

				}

				// the sum overflowed if it came out smaller than the value already there, so carry
				// the wrap into "totalHi"
				let previousTotal = atomicAdd( &${e.counters}[ 0 ].totalLo, samples );
				if ( previousTotal + samples < previousTotal ) {

					atomicAdd( &${e.counters}[ 0 ].totalHi, 1u );

				}

			}
		`;super(t(e)),this.defineUniformAccessors(e)}},Tu=0,Eu=1,Du=class{constructor(e){this.renderer=e,this.maxBounces=12,this.frameBudget=25e4,this.maxTransparentBounces=15,this.maxDiffuseBounces=4,this.maxGlossyBounces=4,this.maxTransmissiveBounces=12,this.maxSubsurfaceBounces=256,this.maxFogBounces=0,this.lowResMode=!1,this.stableNoise=!0,this.cameraInVolume=!0,this.clampDirect=l(0),this.clampIndirect=l(10),this.maxSamples=0,this.compiling=!1,this.timing={count:0,frameTime:0,frameBudget:0,frameWork:0},this._renderTask=null,this._compileState=new WeakMap,this._dispatchCount=0,this._timingFrame=!1,this.gpuTimer=new en(e),this.outputTarget=zo(`Output`),this.sampleCountTarget=Bo(`Sample Count`),this.sampleCountClearKernel=new bu().setWorkgroupSize(8,8,1),this.outputTargetClearKernel=new bu().setWorkgroupSize(8,8,1),this.auxTargetClearKernel=new bu().setWorkgroupSize(8,8,1),this.auxTarget=null,this._auxPlaceholder=Vo(),this.sampleCountersStorage=new k(new Uint32Array(6),6),this.sampleCountersStorage.name=`Sample Counters`,this.primeSampleCountersKernel=new Cu().setWorkgroupSize(1,1,1),this.tallySampleCountsKernel=new wu().setWorkgroupSize(8,8,1),this._samplesPromise=null}setAccumulateAux(e){if(!!this.auxTarget!==e){if(this.auxTarget?.dispose(),this.auxTarget=null,e){let{width:e,height:t}=this.outputTarget;this.auxTarget=Vo(`Auxiliary Images`),this.auxTarget.setSize(e,t,3)}this.reset()}}setRandom(e){}setBVHData(e){}setTextures(e){}setShadingModel(e){}setCameraUniforms(e){}setFilterGlossy(e){}setClamping(e,t){this.clampDirect.value=e,this.clampIndirect.value=t,this.reset()}setLightsInfo(e){}setBackgroundInfo(e){}compileKernels(e){let{renderer:t,_compileState:n}=this;if(!t.compileComputeAsync||this._renderTask)return;let r=e.map(e=>e.kernel),i=r.filter(e=>!n.has(e));this.compiling&&i.length>0&&(i.forEach(e=>n.set(e,Tu)),t.compileComputeAsync(i).catch(()=>{}).finally(()=>{i.forEach(e=>n.set(e,Eu))})),this.compiling=r.some(e=>n.get(e)!==Eu)}rebuild(){this._renderTask=null}setSize(e,t){e=Math.ceil(e),t=Math.ceil(t);let{width:n,height:r}=this.outputTarget;return n===e&&r===t?!1:(this.outputTarget.dispose(),this.sampleCountTarget.dispose(),this.outputTarget=this.outputTarget.clone(),this.sampleCountTarget=this.sampleCountTarget.clone(),this.outputTarget.setSize(e,t,this.outputTarget.depth),this.sampleCountTarget.setSize(e,t),this.auxTarget?.setSize(e,t,3),this.reset(),!0)}getSize(e){let{width:t,height:n}=this.outputTarget;return e.x=t,e.y=n,e}getPreviewPixelBudget(){return this.frameBudget}update(){let{renderer:e}=this;if(!e.initialized)return;this._renderTask||=this.createRenderTask();let{gpuTimer:t}=this,n=this.canMeasureFrameTime()&&!this._timingFrame;this._dispatchCount=0,n&&t.begin();let r=this._renderTask.next().value,i=n?t.end():null;n&&this._dispatchCount>0&&this._measureFrameTime(i.then(e=>e?e.delta:null),r)}canMeasureFrameTime(){return this.renderer.hasFeature(`timestamp-query`)}dispatch(e,t){this.renderer.compute(e.kernel,t),this._dispatchCount++}async _measureFrameTime(e,t){let{timing:n,frameBudget:r}=this;this._timingFrame=!0;let i=await e;this._timingFrame=!1,i!==null&&(n.frameTime=i,n.frameBudget=r,n.frameWork=t,n.count++)}*createRenderTask(){}getSampleCountsAsync(){if(this._samplesPromise===null){let e=this._measureSampleCounts().finally(()=>{this._samplesPromise===e&&(this._samplesPromise=null)});this._samplesPromise=e}return this._samplesPromise}async _measureSampleCounts(){let{renderer:e,sampleCountTarget:t,sampleCountersStorage:n,primeSampleCountersKernel:r,tallySampleCountsKernel:i}=this;if(!e.initialized||this.lowResMode)return{min:0,max:0,avg:0,finished:0,unfinishedPixels:1/0};r.counters=n,e.compute(r.kernel,[1,1,1]),i.counters=n,i.sampleCountTarget=t,i.maxSamples=this.maxSamples,e.compute(i.kernel,i.getDispatchSize(t.width,t.height));let a=await e.getArrayBufferAsync(n),o=new Uint32Array(a),s=o[4];if(s===0)return{min:0,max:0,avg:0,finished:0,unfinishedPixels:1/0};let c=o[3]*xu+o[2],l=o[5];return{min:o[0],max:o[1],avg:c/s,finished:l/s,unfinishedPixels:s-l}}reset(){let{renderer:e,outputTargetClearKernel:t,sampleCountClearKernel:n,outputTarget:r,sampleCountTarget:i}=this;if(!e.initialized)return;let{width:a,height:o,depth:s}=r,c=t.getDispatchSize(a,o);if(t.target=r,e.compute(t.kernel,t.getDispatchSize(a,o,s)),n.target=i,e.compute(n.kernel,c),this.auxTarget){let{auxTargetClearKernel:t}=this;t.target=this.auxTarget,e.compute(t.kernel,t.getDispatchSize(a,o,3))}this._renderTask=null,this._samplesPromise=null}dispose(){this.outputTarget.dispose(),this.sampleCountTarget.dispose(),this.sampleCountClearKernel.dispose(),this.outputTargetClearKernel.dispose(),this.auxTargetClearKernel.dispose(),this.auxTarget?.dispose(),this._auxPlaceholder.dispose(),this.sampleCountersStorage.dispose(),this.primeSampleCountersKernel.dispose(),this.tallySampleCountsKernel.dispose(),this._renderTask=null}},Ou=new y,ku=class extends Du{constructor(e){super(e),this.kernel=new yu().setWorkgroupSize(8,8,1),this.kernel.context.clampDirect=this.clampDirect,this.kernel.context.clampIndirect=this.clampIndirect}setBVHData(e){this.kernel.context.bvhData=e,this.rebuild()}rebuild(){super.rebuild(),this.kernel.needsUpdate=!0,this.reset()}setRandom(e){this.kernel.context.random=e,this.rebuild()}setShadingModel(e){this.kernel.context.shadingModel=e,this.rebuild()}setCameraUniforms(e){this.kernel.context.camera=e,this.rebuild()}setFilterGlossy(e){this.kernel.filterGlossy=e===0?Ll:1/e,this.reset()}setLightsInfo(e){this.kernel.lightsInfo=e,this.kernel.envInfo=e.envInfo,this.rebuild()}setMultipleImportanceSampling(e){this.kernel.misEnabled=+!!e,this.reset()}setBackgroundInfo(e){this.kernel.backgroundInfo=e,this.rebuild()}setTransmissiveBackground(e){this.kernel.transmissiveBackground=e,this.reset()}compileKernels(){super.compileKernels([this.kernel])}*createRenderTask(){let{kernel:e,maxBounces:t,maxTransparentBounces:n,maxDiffuseBounces:r,maxGlossyBounces:i,maxTransmissiveBounces:a,maxSubsurfaceBounces:o,maxFogBounces:s,cameraInVolume:c,outputTarget:l,sampleCountTarget:u,lowResMode:d}=this,f=new y;e.outputTarget=l,e.sampleCountTarget=u,e.maxBounces=t,e.maxTransparentBounces=n,e.maxDiffuseBounces=r,e.maxGlossyBounces=i,e.maxTransmissiveBounces=a,e.maxSubsurfaceBounces=o,e.maxFogBounces=s,e.cameraInVolume=Number(c),e.globalSeed=this.stableNoise?0:e.globalSeed+1;let p=0,m=0,h=0;for(;;){if(e.maxSamples=this.maxSamples,e.auxTarget=this.auxTarget??this._auxPlaceholder,e.accumulateAux=+!!this.auxTarget,this.maxSamples!==0&&p>=this.maxSamples){yield h,m=0,h=0;continue}this.getSize(Ou);let t=Math.sqrt(this.frameBudget),n=d||Ou.x*Ou.y<=this.frameBudget;f.x=n?1:Math.ceil(Ou.x/t),f.y=n?1:Math.ceil(Ou.y/t);let r=e.tileSize;this.getSize(r).divide(f).ceil(),f.x=Math.ceil(Ou.x/r.x),f.y=Math.ceil(Ou.y/r.y);let i=f.x*f.y,a=e.getDispatchSize(r.x,r.y),o=1;i===1&&!d&&(o=Math.max(1,Math.floor(this.frameBudget/(Ou.x*Ou.y))));for(let t=0;t<f.x;t++)for(let n=0;n<f.y;n++){e.offset.set(t,n).multiply(r),this.dispatch(e,a);let i=Math.min(r.x,Ou.x-e.offset.x),s=Math.min(r.y,Ou.y-e.offset.y);h+=i*s,m++,m>=o&&(yield h,m=0,h=0)}p++}}dispose(){super.dispose(),this.kernel.dispose()}},Au={throughputColor:`vec3f`,sampleIndex:`uint`,resultColor:`vec4f`,emission:`vec3f`,scatterPdf:`float`,scatterColor:`vec3f`,minPdf:`float`,origin:`vec3f`,isFullyTransmissive:`uint`,direction:`vec3f`,pixelIndex:`uint`,lightDirection:`vec3f`,lightPdf:`float`,lightEmission:`vec3f`,lightDist:`float`,lightEvalColor:`vec3f`,lightEvalPdf:`float`,rayIntersectionIndex:`int`,shadowRayIntersectionIndex:`int`,lightType:`int`,misPdf:`float`,alphaDepth:`uint`,rayStart:`float`,maxDist:`float`,dispersionWavelength:`float`,auxAlbedo:`uint`,auxNormal:`uint`,subsurfaceBounces:`uint`,fogBounces:`uint`,bounceCounts:`uint`,walkPending:`uint`,mediumScattered:`uint`,fogScatter:`uint`,cameraHitLight:`uint`,scatterDist:`float`,emissionWeight:`float`},$=new Zc({hit:Qe.name,...Au,medium:sl.name},`RayData`,[Qe,sl]),ju=new w(Au).getLength();$.getLength=()=>Qe.getLength()+ju+sl.getLength();var Mu=new w({origin:`vec3f`,pixelIndex:`uint`,direction:`vec3f`,rngIndex:`uint`,sampleIndex:`uint`,maxDist:`float`,_alignment0:`uint`,_alignment1:`uint`,mediumDepth:`vec3f`},`TraceQueuedRay`),Nu=new w({barycoord:`vec3f`,objectIndex:`int`,position:`vec3f`,dist:`float`,normal:`vec3f`,side:`float`,indices:`vec4u`},`TraceResult`),Pu=new w({transmittance:`vec3f`,objectIndex:`int`,skippedOcclusion:`float`},`ShadowTraceResult`),Fu=new w({length:{type:`uint`,atomic:!0},rays:`array<TraceQueuedRay>`},`RayQueue`),Iu=new w({length:{type:`uint`,atomic:!0},slots:`array<u32>`},`MediumQueue`),Lu=new w({frontCount:{type:`uint`,atomic:!0},backCount:{type:`uint`,atomic:!0},frontCursor:{type:`uint`,atomic:!0},backCursor:{type:`uint`,atomic:!0},minSamples:{type:`uint`,atomic:!0},maxSamples:{type:`uint`,atomic:!0},sampleCountMidpoint:{type:`uint`,atomic:!0},pixels:`array<u32>`},`PixelQueue`),Ru=4294967295,zu=class extends X{constructor(){let e={rayDataStorage:P(new k(1,1),$),pixelQueue:Ct(new k(1,1),Lu),targetDimensions:l(new y),frameBudget:l(0,`uint`),globalId:j},t=s`
			fn compute( targetDimensions: vec2u, frameBudget: u32, globalId: vec3u ) -> void {

				let rayDataStorage = &${e.rayDataStorage};

				if ( globalId.x >= targetDimensions.x || globalId.y >= targetDimensions.y ) {

					return;

				}

				let rayCount = min( frameBudget, arrayLength( rayDataStorage ) );
				let pixelIndex = globalId.x + globalId.y * targetDimensions.x;
				if ( pixelIndex < rayCount ) {

					rayDataStorage[ pixelIndex ].pixelIndex = ${Ru}u;
					rayDataStorage[ pixelIndex ].resultColor = vec4f( 0.0 );
					rayDataStorage[ pixelIndex ].throughputColor = vec3f( 0.0 );
					rayDataStorage[ pixelIndex ].hit.objectIndex = - 1;
					rayDataStorage[ pixelIndex ].alphaDepth = 0u;
					rayDataStorage[ pixelIndex ].rayIntersectionIndex = - 1;
					rayDataStorage[ pixelIndex ].shadowRayIntersectionIndex = - 1;

				}

				let queueIndex = atomicAdd( &${e.pixelQueue}.frontCount, 1u );
				${e.pixelQueue}.pixels[ queueIndex ] = ( globalId.x << 16 ) | globalId.y;

			}
		`;super(t(e)),this.defineUniformAccessors(e)}},Bu=class extends X{constructor(){let e={envInfo:{value:null},backgroundInfo:{value:null},lightsInfo:{value:null},outputTarget:dn(zo()).toReadWrite(),sampleCountTarget:dn(Bo()).toReadWrite(),auxTarget:dn(Vo()).toReadWrite(),globalSeed:l(0,`uint`),misEnabled:l(1,`uint`),rayCount:l(0,`uint`),maxBounces:l(5,`uint`),transmissiveBackground:l(1),accumulateAux:l(0,`uint`),lowResMode:l(0,`uint`),rayDataStorage:P(new k(1,1),$),rayIntersectionsStorage:P(new k(1,1),Nu),shadowRayIntersectionsStorage:P(new k(1,1),Pu),globalId:j},t=Ea(`envInfo.value.getTotalSum`,e),n=Ea(`envInfo.value.intensityNode`,e),r=Ea(`envInfo.value.sampleColor`,e),i=Ea(`envInfo.value.getDirPdf`,e),a=Ea(`backgroundInfo.value.sampleColor`,e),o=G(`lightsInfo.value.getDirectLight`,e),c=G(`lightsInfo.value.getLightHits`,e),u=G(`lightsInfo.value.getEnvironmentPdf`,e),d=G(`lightsInfo.value.getEmissiveHitWeight`,e),f=G(`lightsInfo.value.sampleLight`,e),p=s`

			fn compute(
				// settings
				globalSeed: u32,
				misEnabled: u32,
				rayCount: u32,
				maxBounces: u32,
				transmissiveBackground: u32,
				accumulateAux: u32,
				lowResMode: u32,

				globalId: vec3u
			) -> void {

				let rayDataStorage = &${e.rayDataStorage};
				let rayIntersectionsStorage = &${e.rayIntersectionsStorage};
				let shadowRayIntersectionsStorage = &${e.shadowRayIntersectionsStorage};

				// bound by "rayCount" rather than the pool length. See MaterialKernel
				let index = globalId.x;
				if ( index >= rayCount ) {

					return;

				}

				// skip slots that have never spawned a ray
				// whole structs are read from the buffer, not the pointer alias, which Safari fails to compile
				let input = ${e.rayDataStorage}[ index ];
				if ( input.rayIntersectionIndex < 0 ) {

					return;

				}

				let indexUV = vec2u( input.pixelIndex >> 16, input.pixelIndex & 0xFFFF );
				${ec}( globalSeed, indexUV, input.sampleIndex, input.hit.bounce + input.alphaDepth + input.subsurfaceBounces );

				var resultColor = input.resultColor;
				var throughputColor = input.throughputColor;

				// added last, since a camera ray miss overwrites the pixel with the background
				var lightHitColor = vec3f( 0.0 );
				var cameraHitLight = input.cameraHitLight != 0u;

				// resolve the previous surface's NEE shadow ray (pre-scatter throughput). The index
				// is negative when no shadow ray was enqueued last frame
				if ( input.shadowRayIntersectionIndex >= 0 && input.lightPdf > 0.0 ) {

					let shadowHit = ${e.shadowRayIntersectionsStorage}[ u32( input.shadowRayIntersectionIndex ) ];
					let occluded = shadowHit.objectIndex >= 0;
					if ( ! occluded ) {

						let directLight = ${o}(
							input.lightPdf, input.lightEmission, input.lightType, input.lightEvalColor, input.lightEvalPdf,
							shadowHit.transmittance, shadowHit.skippedOcclusion, throughputColor, input.hit.bounce, maxBounces,
						);
						resultColor += vec4f( directLight, 0.0 );

					}

				}

				// emission gathered at the previous surface (pre-scatter throughput). Found light clamps
				// at the depth of the segment that found it, as in Cycles, so one less than the current
				let emission = ${yc}( throughputColor * input.emission, max( input.hit.bounce, 1u ) - 1u );
				resultColor += vec4f( emission, 0.0 );

				// reconstruct the scatter record staged by MaterialKernel
				var scatterRec: ${ln};
				scatterRec.color = input.scatterColor;
				scatterRec.pdf = input.scatterPdf;

				// the bounce limit, russian roulette, and terminating scatter checks all ran in
				// MaterialKernel, which stages a zeroed pdf and skips the bounce trace when they fire
				var isTerminated = all( throughputColor == vec3f( 0.0 ) ) || input.hit.bounce >= maxBounces || ${vc}( scatterRec );

				// apply the scatter across the traced segment, including the weight of a medium walk
				if ( ! isTerminated ) {

					throughputColor *= scatterRec.color / scatterRec.pdf;

				}

				let isWalking = ! isTerminated && input.walkPending != 0u;
				if ( isWalking ) {

					// the walk hasn't reached a surface yet, so there's no hit to stage. Clear what was
					// resolved and let SubsurfaceKernel accumulate the walk's weight
					rayDataStorage[ index ].emission = vec3f( 0.0 );
					rayDataStorage[ index ].lightPdf = 0.0;
					rayDataStorage[ index ].shadowRayIntersectionIndex = - 1;
					rayDataStorage[ index ].scatterColor = vec3f( 1.0 );
					rayDataStorage[ index ].scatterPdf = 1.0;

				} else if ( ! isTerminated ) {

					let hitResult = ${e.rayIntersectionsStorage}[ u32( input.rayIntersectionIndex ) ];
					let didHitSurface = hitResult.objectIndex >= 0;
					let surfaceDist = select( ${zc}, hitResult.dist, didHitSurface );

					// the segment's medium weight. In fog it scatters at its sampled distance unless a surface is nearer, a
					// vertex staged like a surface hit
					throughputColor *= ${kl}( input.medium, throughputColor, input.scatterDist, surfaceDist );
					var segmentDist = surfaceDist;
					var didHit = didHitSurface;
					${Z(`FOG`)`
						let isFogScatter = input.scatterDist > 0.0 && input.scatterDist < surfaceDist;
						segmentDist = select( surfaceDist, input.scatterDist, isFogScatter );
						didHit = didHitSurface || isFogScatter;
					`}

					// MIS weights against the light sampling at the vertex this segment left. Camera segments have none,
					// and neither do scatter events in a subsurface walk
					let isMISWeighted = misEnabled != 0u && input.hit.bounce > 0u && input.mediumScattered == 0u;

					// forward hits on area lights along the traced segment, which starts "rayStart" along the ray
					let segmentLightHits = ${c}( input.origin, input.direction, input.rayStart, input.rayStart + segmentDist, throughputColor, input.misPdf, isMISWeighted, input.hit.bounce );
					lightHitColor += segmentLightHits.rgb;
					cameraHitLight = cameraHitLight || ( input.hit.bounce == 0u && segmentLightHits.a > 0.0 );

					if ( didHit ) {

						// stage the hit for MaterialKernel
						rayDataStorage[ index ].hit.barycoord = hitResult.barycoord;
						rayDataStorage[ index ].hit.normal = hitResult.normal;
						rayDataStorage[ index ].hit.side = hitResult.side;
						rayDataStorage[ index ].hit.indices = hitResult.indices.xyz;
						rayDataStorage[ index ].hit.dist = hitResult.dist;
						${Z(`FOG`)`
							rayDataStorage[ index ].fogScatter = select( 0u, 1u, isFogScatter );
						`}

						// a fog scatter has no object, and is staged at "origin". Any non-negative index keeps the slot from
						// being respawned, and MaterialKernel handles the scatter before reading the object
						var position = hitResult.position;
						rayDataStorage[ index ].hit.objectIndex = max( hitResult.objectIndex, 0 );
						${Z(`FOG`)`
							if ( isFogScatter ) {

								position = input.origin + input.direction * ( input.rayStart + input.scatterDist );
								rayDataStorage[ index ].origin = position;

							}
						`}

						// the MIS weight of the hit's emission against sampling it as a light from the previous vertex
						var emissionWeight = 1.0;
						if ( isMISWeighted && didHitSurface ) {

							emissionWeight = ${d}( input.origin, position, hitResult.normal, u32( hitResult.objectIndex ), hitResult.indices.w, input.misPdf );

						}

						rayDataStorage[ index ].emissionWeight = emissionWeight;

						// next event estimation: choose one light or the environment by its estimated
						// contribution. MaterialKernel evaluates the bsdf, or the phase function at a scatter
						// event in fog, and enqueues the shadow ray
						var lightPdf = 0.0;
						if ( misEnabled != 0u ) {

							let lightRec = ${f}( position, ${ac}( ${5} ) );
							if ( lightRec.pdf > 0.0 ) {

								lightPdf = lightRec.pdf;
								rayDataStorage[ index ].lightDirection = lightRec.direction;
								rayDataStorage[ index ].lightEmission = lightRec.emission;
								rayDataStorage[ index ].lightDist = lightRec.dist;
								rayDataStorage[ index ].lightType = lightRec.lightType;

							}

						}

						rayDataStorage[ index ].lightPdf = lightPdf;

					} else {

						// the segment escaped the scene: gather the environment for opaque paths, or
						// the background for camera segments and fully transmissive paths
						if ( input.hit.bounce > 0u && input.isFullyTransmissive == 0u ) {

							var misWeight = 1.0;
							if ( isMISWeighted ) {

								// weighted against the light sampling choosing the environment
								let envPdf = ${u}( input.origin, input.direction );
								misWeight = select( 1.0, ${Fc}( input.misPdf, envPdf ), envPdf > 0.0 );

							}

							let environment = ${r}( input.direction ).rgb * throughputColor * misWeight;
							let environmentLight = ${yc}( environment, input.hit.bounce );
							resultColor += vec4f( environmentLight, 0.0 );

						} else {

							// hit the background
							// support multiple transparent background blending techniques
							let rng = ${rc}( ${1} );
							let bg = ${a}( input.direction, rng );
							if ( input.hit.bounce == 0u ) {

								// sample the background directly if this is the primary ray
								let background = ${yc}( bg.a * bg.rgb, input.hit.bounce );
								resultColor = vec4f( background, bg.a );

							} else {

								// transmissive ray handling
								let env = ${r}( input.direction );
								let avg = saturate( dot( throughputColor, vec3f( 1.0 / 3.0 ) ) );
								let transparency = ( 1.0 - bg.a ) * avg;

								var misWeight = 1.0;
								if ( misEnabled != 0u && ${t}() > 0.0 && ${n} > 0.0 ) {

									let envPdf = ${i}( input.direction );
									misWeight = ${Fc}( input.misPdf, envPdf );

								}

								if ( transmissiveBackground == ${0}u ) {

									// display the env map through transmissive surfaces
									let background = ${yc}( env.rgb * throughputColor * misWeight, input.hit.bounce );
									resultColor = vec4f(
										resultColor.rgb + background,
										1.0,
									);

								} else if ( transmissiveBackground == ${2}u ) {

									// fade the background by the throughput color average
									let background = ${yc}( bg.a * bg.rgb * throughputColor * misWeight, input.hit.bounce );
									resultColor = vec4f(
										resultColor.rgb + background,
										1.0 - transparency,
									);

								} else {

									// fade the background by the throughput color average, mixing in env lighting
									var light = mix( env.rgb, bg.rgb, bg.a ) * misWeight;
									let background = ${yc}( light * throughputColor, input.hit.bounce );
									resultColor = vec4f(
										resultColor.rgb + background,
										1.0 - transparency,
									);

								}

							}

						}

						isTerminated = true;

					}

				}

				// visible lights are opaque against a transparent background
				resultColor += vec4f( lightHitColor, 0.0 );
				if ( cameraHitLight ) {

					resultColor.a = 1.0;

				}

				// the color rows are stored top down to match a rasterized render target
				let colorIndex = vec2u( indexUV.x, textureDimensions( ${e.outputTarget} ).y - 1u - indexUV.y );
				let storedSamples = textureLoad( ${e.sampleCountTarget}, indexUV ).r & ${Hs}u;

				if ( isTerminated ) {

					// blend the finished sample into the output and free the slot for a new camera ray
					// the color is updated in place, a layer per channel. Firefox doesn't accept storage textures as
					// function arguments, so the binding is accessed directly
					let sampleCount = storedSamples + 1;
					let prevColor = vec4f(
						textureLoad( ${e.outputTarget}, colorIndex, 0 ).r,
						textureLoad( ${e.outputTarget}, colorIndex, 1 ).r,
						textureLoad( ${e.outputTarget}, colorIndex, 2 ).r,
						textureLoad( ${e.outputTarget}, colorIndex, 3 ).r,
					);
					let blendedColor = ${Rc}( prevColor, resultColor, 1.0 / f32( sampleCount ) );
					textureStore( ${e.sampleCountTarget}, indexUV, vec4( ${Vs}u | sampleCount ) );
					textureStore( ${e.outputTarget}, colorIndex, 0, vec4f( blendedColor.r ) );
					textureStore( ${e.outputTarget}, colorIndex, 1, vec4f( blendedColor.g ) );
					textureStore( ${e.outputTarget}, colorIndex, 2, vec4f( blendedColor.b ) );
					textureStore( ${e.outputTarget}, colorIndex, 3, vec4f( blendedColor.a ) );

					// the auxiliary images are blended the same way, in the same row order
					if ( accumulateAux != 0u ) {

						var auxPacked: vec3u;
						for ( var layer = 0u; layer < ${3}u; layer ++ ) {

							auxPacked[ layer ] = textureLoad( ${e.auxTarget}, colorIndex, layer ).r;

						}

						let albedo = unpack4x8unorm( input.auxAlbedo ).rgb;
						let normal = unpack4x8snorm( input.auxNormal ).xyz;
						auxPacked = ${Ro}( auxPacked, albedo, normal, 1.0 / f32( sampleCount ) );
						for ( var layer = 0u; layer < ${3}u; layer ++ ) {

							textureStore( ${e.auxTarget}, colorIndex, layer, vec4u( auxPacked[ layer ] ) );

						}

					}

					rayDataStorage[ index ].hit.objectIndex = - 1;
					rayDataStorage[ index ].pixelIndex = ${Ru}u;

				} else {

					// the low res preview shows the path so far, which the first sample overwrites
					if ( lowResMode != 0u && storedSamples == 0u ) {

						textureStore( ${e.outputTarget}, colorIndex, 0, vec4f( resultColor.r ) );
						textureStore( ${e.outputTarget}, colorIndex, 1, vec4f( resultColor.g ) );
						textureStore( ${e.outputTarget}, colorIndex, 2, vec4f( resultColor.b ) );
						textureStore( ${e.outputTarget}, colorIndex, 3, vec4f( resultColor.a ) );

					}

					rayDataStorage[ index ].resultColor = resultColor;
					rayDataStorage[ index ].throughputColor = throughputColor;
					rayDataStorage[ index ].cameraHitLight = select( 0u, 1u, cameraHitLight );

				}

			}
		`;super(p(e)),this.defineUniformAccessors(e)}},Vu=class extends X{constructor(){let e={globalSeed:l(0,`uint`),rayCount:l(0,`uint`),filterGlossy:l(1),maxTransparentBounces:l(5,`uint`),maxDiffuseBounces:l(4,`uint`),maxGlossyBounces:l(4,`uint`),maxTransmissiveBounces:l(12,`uint`),maxBounces:l(5,`uint`),maxFogBounces:l(0,`uint`),rayDataStorage:P(new k(1,1),$),rayQueue:Ct(new k(1,1),Fu),shadowRayQueue:Ct(new k(1,1),Fu),materialSortIndices:P(new k(1,1),`uint`).toReadOnly(),globalId:j},t=q(`bvhData.fns.sampleTrianglePoint`),n=q(`shadingModel.fns.getSurfaceRecord`),r=q(`shadingModel.fns.bsdfSample`),i=q(`shadingModel.fns.bsdfEvalPdf`),a=q(`shadingModel.fns.getMaterialMedium`),o=q(`shadingModel.fns.applyDispersion`),c=q(`shadingModel.fns.isAuxSurface`),u=q(`shadingModel.fns.isMatte`),d=K(`bvhData.storage.objects`),f=s`
			fn queueShadowRay( input: ${$}, hitPoint: vec3f, hitNormal: vec3f, stack: ${rl} ) -> i32 {

				var shadowRay: ${J};
				${Hc}( hitPoint, hitNormal, input.lightDirection, input.lightDist, &shadowRay );

				var queuedRay: ${Mu};
				queuedRay.origin = shadowRay.origin;
				queuedRay.direction = shadowRay.direction;
				queuedRay.maxDist = shadowRay.maxDist;
				queuedRay.pixelIndex = input.pixelIndex;
				queuedRay.rngIndex = input.hit.bounce + input.alphaDepth + input.subsurfaceBounces;
				queuedRay.sampleIndex = input.sampleIndex;
				queuedRay.mediumDepth = ${Cl}( stack, queuedRay.maxDist );

				let shadowIndex = atomicAdd( &${e.shadowRayQueue}.length, 1u );
				${e.shadowRayQueue}.rays[ shadowIndex ] = queuedRay;
				return i32( shadowIndex );

			}
		`,p=s`
			fn queueRay(
				index: u32, input: ${$}, origin: vec3f, direction: vec3f, rngIndex: u32, maxDist: f32,
				medium: ${sl}, throughput: vec3f,
			) -> void {

				let indexUV = vec2u( input.pixelIndex >> 16, input.pixelIndex & 0xFFFF );
				${ec}( ${e.globalSeed}, indexUV, input.sampleIndex, rngIndex );
				var scatterDist = 0.0;
				${Z(`FOG`)`
					scatterDist = ${Ol}( medium, throughput, ${rc}( ${8} ) );
				`}

				var queuedRay: ${Mu};
				queuedRay.origin = origin;
				queuedRay.direction = direction;
				queuedRay.pixelIndex = input.pixelIndex;
				queuedRay.rngIndex = rngIndex;
				queuedRay.sampleIndex = input.sampleIndex;
				queuedRay.maxDist = select( maxDist, select( scatterDist, min( maxDist, scatterDist ), maxDist > 0.0 ), scatterDist > 0.0 );

				let rayIndex = atomicAdd( &${e.rayQueue}.length, 1u );
				${e.rayQueue}.rays[ rayIndex ] = queuedRay;
				${e.rayDataStorage}[ index ].rayIntersectionIndex = i32( rayIndex );
				${e.rayDataStorage}[ index ].scatterDist = scatterDist;

			}
		`,m=s`

			fn compute(
				globalSeed: u32,
				rayCount: u32,
				filterGlossy: f32,
				maxTransparentBounces: u32,
				maxDiffuseBounces: u32,
				maxGlossyBounces: u32,
				maxTransmissiveBounces: u32,
				maxBounces: u32,
				maxFogBounces: u32,

				globalId: vec3u
			) -> void {

				let rayDataStorage = &${e.rayDataStorage};

				// bound by "rayCount" rather than the pool length. The dispatch rounds up to the
				// workgroup size and those extra slots hold a zeroed pixel index
				var index = globalId.x;
				if ( index >= rayCount ) {

					return;

				}

				${Z(`MATERIAL_GRAPHS`)`
					// read the slots in their sorted order
					index = ${e.materialSortIndices}[ index ];
				`}

				// whole structs are read from the buffer, not the pointer alias, which Safari fails to compile
				let input = ${e.rayDataStorage}[ index ];
				if ( input.hit.objectIndex >= 0 && input.walkPending == 0u ) {

					// evaluate the vertex staged by LogicKernel. Paths still walking a medium have none, and
					// CameraRayKernel starts new paths in the free slots
					let indexUV = vec2u( input.pixelIndex >> 16, input.pixelIndex & 0xFFFF );
					${ec}( globalSeed, indexUV, input.sampleIndex, input.hit.bounce + input.alphaDepth + input.subsurfaceBounces );

					// the medium the path is in, which the bsdf sample may enter or exit
					var medium = input.medium;
					var throughputColor = input.throughputColor;

					// The vertex's next direction, its evaluation toward the light LogicKernel selected, and where the
					// bounce and shadow rays start. The shadow ray leaves the hit point, offset off the surface along its
					// normal, which stays zero in fog
					var scatterRec: ${ln};
					var lightEvalColor = vec3f( 0.0 );
					var lightEvalPdf = 0.0;
					var bounceOrigin = input.origin;
					var shadowHitPoint = input.origin;
					var shadowHitNormal = vec3f( 0.0 );
					var shadowStack = medium.stack;
					var emission = vec3f( 0.0 );
					var minPdf = input.minPdf;
					var isFullyTransmissive = 0u;
					var keepsScatterPdf = false;
					var fogBounces = input.fogBounces;
					var bounceCounts = input.bounceCounts;
					var isTerminated = false;

					// without fog the surface branch below is a plain block
					${Z(`FOG`)`
						if ( input.fogScatter != 0u ) {

							// A scatter event in fog, staged at "origin" by LogicKernel. The phase function is its own pdf, so a
							// sample's weight is one. Out of fog bounces the path ends here, keeping the light sampled at it
							lightEvalPdf = ${Pc}( dot( input.direction, input.lightDirection ), medium.anisotropy );
							lightEvalColor = vec3f( lightEvalPdf );
							scatterRec.direction = ${Nc}( input.direction, medium.anisotropy, ${rc}( ${9} ) );
							scatterRec.pdf = ${Pc}( dot( input.direction, scatterRec.direction ), medium.anisotropy );
							scatterRec.color = vec3f( scatterRec.pdf );
							isTerminated = fogBounces >= maxFogBounces;
							fogBounces ++;

						} else
					`} {

						let objectInfo = ${d}[ u32( input.hit.objectIndex ) ];

						var vertexData = ${t}( input.hit.barycoord, input.hit.indices, objectInfo.attributesOffset );
						vertexData.normal = normalize( transpose( objectInfo.inverseMatrixWorld ) * vec4f( vertexData.normal.xyz, 0.0 ) );
						vertexData.tangent = vec4f( ( objectInfo.matrixWorld * vec4f( vertexData.tangent.xyz, 0.0 ) ).xyz, vertexData.tangent.w );
						vertexData.position = ( objectInfo.matrixWorld * vec4f( vertexData.position, 1.0 ) ).xyz;

						let view = - input.direction;

						// blur glossy surfaces after low-probability bounces to suppress fireflies,
						// from the Cycles "filter glossy" approach in integrator/surface_shader.h
						let blurRoughness = sqrt( clamp( 1.0 - filterGlossy * input.minPdf, 0.0, 1.0 ) ) * 0.5;

						var surface = ${n}( objectInfo.materialIndex, objectInfo.color, vertexData, input.hit, view, blurRoughness );
						let materialMedium = ${a}( objectInfo.materialIndex );

						// a matte surface hit by the camera ray renders as a fully transparent, behind the lights its
						// segment passed, which stay opaque: at this point the result holds only those light hits
						let isMatte = ${u}( surface ) && input.hit.bounce == 0u;
						if ( isMatte ) {

							rayDataStorage[ index ].resultColor = vec4f( input.resultColor.rgb, select( 0.0, 1.0, input.cameraHitLight != 0u ) );
							rayDataStorage[ index ].throughputColor = vec3f( 0.0 );
							rayDataStorage[ index ].emission = vec3f( 0.0 );
							rayDataStorage[ index ].lightPdf = 0.0;
							rayDataStorage[ index ].shadowRayIntersectionIndex = - 1;
							return;

						}

						// Stochastically pass through partially transparent surfaces by re-enqueueing
						// the ray at the hit point, advancing the alpha depth but not the bounce count. A
						// fog volume's boundary is always passed, entering or leaving its volume
						let passesThrough = ${Z(`FOG`)`materialMedium.fogVolume ||`} ${nc}( ${50} ) > surface.opacity;
						if ( passesThrough ) {

							// out of transparent bounces, so stop rather than shading a surface that
							// should be invisible. A zeroed throughput terminates in LogicKernel.
							if ( input.alphaDepth >= maxTransparentBounces ) {

								rayDataStorage[ index ].throughputColor = vec3f( 0.0 );
								rayDataStorage[ index ].emission = vec3f( 0.0 );
								rayDataStorage[ index ].lightPdf = 0.0;
								rayDataStorage[ index ].shadowRayIntersectionIndex = - 1;
								return;

							}

							${Z(`FOG`)`
								if ( materialMedium.fogVolume ) {

									var stack = medium.stack;
									if ( input.hit.side > 0.0 ) {

										${gl}( &stack, objectInfo.materialIndex );

									} else {

										${_l}( &stack, objectInfo.materialIndex );

									}

									// a whole struct is written to the buffer, not through the pointer alias, which Safari fails to compile
									medium = ${bl}( stack );
									${e.rayDataStorage}[ index ].medium = medium;

								}
							`}

							let alphaOrigin = ${xc}( vertexData.position.xyz, input.direction, input.hit.normal );
							if ( medium.subsurface != 0u ) {

								// inside a medium, SubsurfaceKernel walks on past the surface, from the surface. No fog
								// distance is sampled for a walked segment
								rayDataStorage[ index ].walkPending = 1u;
								rayDataStorage[ index ].origin = alphaOrigin;
								rayDataStorage[ index ].rayStart = 0.0;
								rayDataStorage[ index ].scatterDist = 0.0;

							} else {

								// the origin advanced to the hit point, so the remaining budget shrinks by the distance already
								// traced. The ray keeps its origin, and only the queued traversal starts past the surface
								let maxDist = max( input.maxDist - input.hit.dist, 0.0 );
								${p}(
									index, input, alphaOrigin, input.direction, input.hit.bounce + input.alphaDepth + 1u + input.subsurfaceBounces,
									maxDist, medium, throughputColor,
								);
								rayDataStorage[ index ].rayStart = input.rayStart + input.hit.dist;
								rayDataStorage[ index ].maxDist = maxDist;

							}

							// the surface is skipped, so no scatter or emission is staged for LogicKernel.
							// "pdf" is left alone so the previous scatter still weights the forward MIS,
							// and "bsdf" matches it so applying the scatter leaves the throughput as is.
							rayDataStorage[ index ].alphaDepth = input.alphaDepth + 1u;
							rayDataStorage[ index ].emission = vec3f( 0.0 );
							rayDataStorage[ index ].scatterColor = vec3f( input.scatterPdf );
							rayDataStorage[ index ].lightPdf = 0.0;
							rayDataStorage[ index ].shadowRayIntersectionIndex = - 1;
							return;

						}

						// apply the hero wavelength to dispersive surfaces, folding the spectral weight
						// into the throughput at the path's first dispersive interaction
						${Z(`TRANSMISSION`)`
							let wavelength = abs( input.dispersionWavelength );
							if ( ${o}( &surface, wavelength ) && input.dispersionWavelength < 0.0 ) {

								rayDataStorage[ index ].dispersionWavelength = wavelength;
								throughputColor *= ${du}( wavelength );
								rayDataStorage[ index ].throughputColor = throughputColor;

							}
						`}

						// emission, resolved by LogicKernel
						emission = surface.emission * input.emissionWeight;

						// the previous vertex's light sample already passed a surface hidden from shadow rays, so this one
						// skips lights behind it. Camera rays have no previous light sample
						let isMISWeighted = input.hit.bounce > 0u && input.mediumScattered == 0u;
						let isShadowHidden = isMISWeighted && objectInfo.visibleToShadowRays == 0u;
						let skipsLight = isShadowHidden && dot( input.lightDirection, input.hit.normal ) < 0.0;

						// evaluate the bsdf toward the light LogicKernel selected. The light pdf is 0 if NEE is disabled
						if ( input.lightPdf > 0.0 && ! skipsLight ) {

							let evalRec = ${i}( input.hit, surface, view, input.lightDirection );
							lightEvalColor = evalRec.color;
							lightEvalPdf = evalRec.pdf;
							shadowHitPoint = vertexData.position.xyz;
							shadowHitNormal = input.hit.normal;
							shadowStack = ${xl}(
								medium.stack, objectInfo.materialIndex, input.hit.side, ! materialMedium.volume,
								input.direction, input.lightDirection, input.hit.normal,
							);

						}

						// sample the next bounce direction
						scatterRec = ${r}( input.hit, surface, view );

						// The first surface the path scatters off fills the denoiser's auxiliary images. Until one is
						// found the last mirror or transmission hit stands in, for paths that reach the environment.
						// The albedo is tinted by the throughput of the surfaces looked past to reach it. The packed
						// albedo's alpha marks the surface found
						let auxFound = unpack4x8unorm( input.auxAlbedo ).a != 0.0;
						if ( ! auxFound ) {

							let isAuxSurface = ${c}( surface, scatterRec );
							let auxAlbedo = saturate( throughputColor * surface.color );
							rayDataStorage[ index ].auxAlbedo = pack4x8unorm( vec4f( auxAlbedo, select( 0.0, 1.0, isAuxSurface ) ) );
							rayDataStorage[ index ].auxNormal = pack4x8snorm( vec4f( surface.normal, 0.0 ) );

						}

						isTerminated = all( scatterRec.color == vec3f( 0.0 ) ) || ${vc}( scatterRec );
						let isTransmissive = scatterRec.scatterType == ${2}u;
						isFullyTransmissive = input.isFullyTransmissive & select( 0u, 1u, isTransmissive );

						// the bounce also counts toward its kind's limit
						let maxTypeBounces = vec3u( maxDiffuseBounces, maxGlossyBounces, maxTransmissiveBounces );
						isTerminated = isTerminated || ${Nl}( &bounceCounts, scatterRec.scatterType, maxTypeBounces );

						// transmitting through a surface hidden from shadow rays keeps the previous vertex's pdf for MIS, like
						// an alpha pass through
						keepsScatterPdf = isShadowHidden && isTransmissive;

						// track the smallest pdf seen along the path for the glossy filter
						minPdf = min( input.minPdf, scatterRec.pdf );

						// refracting through a volume's surface enters or exits it
						if ( isTransmissive && materialMedium.volume ) {

							var stack = medium.stack;
							if ( input.hit.side > 0.0 ) {

								${gl}( &stack, objectInfo.materialIndex );

							} else {

								${_l}( &stack, objectInfo.materialIndex );

							}

							// a subsurface volume isn't on the stack, refracting into one starts a walk through it
							medium = ${bl}( stack );
							if ( input.hit.side > 0.0 && ${ml}( objectInfo.materialIndex ) ) {

								medium = ${hl}( objectInfo.materialIndex );
								medium.stack = stack;

							}

							// a whole struct is written to the buffer, not through the pointer alias, which Safari fails to compile
							${e.rayDataStorage}[ index ].medium = medium;

						}

						bounceOrigin = ${xc}( vertexData.position.xyz, scatterRec.direction, input.hit.normal );

					}

					// decide termination now so finished paths skip the bounce trace entirely - a
					// zeroed pdf reads as a terminating scatter in LogicKernel, which still resolves
					// the vertex's emission and NEE before freeing the slot
					let newBounce = input.hit.bounce + 1u;
					isTerminated = isTerminated || newBounce >= maxBounces;

					// Russian roulette from the second vertex on, as in Cycles' path_state_continuation_probability
					if ( ! isTerminated && input.hit.bounce >= 1u ) {

						let rrThroughput = throughputColor * scatterRec.color / scatterRec.pdf;
						let rrProb = saturate( sqrt( max( max( rrThroughput.r, rrThroughput.g ), rrThroughput.b ) ) );
						isTerminated = rrProb <= 0.0 || ${nc}( ${6} ) > rrProb;
						if ( ! isTerminated ) {

							// fold the survival boost into the scatter color so LogicKernel's
							// throughput update applies it without a separate division
							scatterRec.color /= rrProb;

						}

					}

					// Write the ray storage content here since things like the emissive value is read
					// in the logic kernel on the subsequent frame.
					rayDataStorage[ index ].scatterColor = scatterRec.color;
					rayDataStorage[ index ].scatterPdf = select( scatterRec.pdf, 0.0, isTerminated );
					rayDataStorage[ index ].misPdf = select( scatterRec.pdf, input.misPdf, keepsScatterPdf );
					rayDataStorage[ index ].minPdf = minPdf;
					rayDataStorage[ index ].isFullyTransmissive = isFullyTransmissive;
					rayDataStorage[ index ].emission = emission;
					rayDataStorage[ index ].hit.bounce = newBounce;
					rayDataStorage[ index ].fogBounces = fogBounces;
					rayDataStorage[ index ].bounceCounts = bounceCounts;
					rayDataStorage[ index ].mediumScattered = 0u;
					rayDataStorage[ index ].fogScatter = 0u;

					// the NEE shadow ray below still resolves the vertex's direct light, so only
					// the bounce segment is skipped for finished paths. Inside a medium, SubsurfaceKernel walks it
					if ( ! isTerminated ) {

						rayDataStorage[ index ].origin = bounceOrigin;
						rayDataStorage[ index ].direction = scatterRec.direction;
						rayDataStorage[ index ].rayStart = 0.0;
						rayDataStorage[ index ].maxDist = 0.0;
						if ( medium.subsurface != 0u ) {

							// no fog distance is sampled for a walked segment
							rayDataStorage[ index ].walkPending = 1u;
							rayDataStorage[ index ].scatterDist = 0.0;

						} else {

							${p}(
								index, input, bounceOrigin, scatterRec.direction, newBounce + input.alphaDepth + input.subsurfaceBounces,
								0.0, medium, throughputColor * scatterRec.color / scatterRec.pdf,
							);

						}

					}

					// enqueue the shadow ray toward the light LogicKernel selected
					if ( input.lightPdf > 0.0 && lightEvalPdf > 0.0 ) {

						rayDataStorage[ index ].lightEvalColor = lightEvalColor;
						rayDataStorage[ index ].lightEvalPdf = lightEvalPdf;
						rayDataStorage[ index ].shadowRayIntersectionIndex = ${f}( input, shadowHitPoint, shadowHitNormal, shadowStack );

					} else {

						rayDataStorage[ index ].lightPdf = 0.0;
						rayDataStorage[ index ].shadowRayIntersectionIndex = - 1;

					}

				}

			}
		`;super(m(e)),this.defineUniformAccessors(e)}},Hu=class extends X{constructor(e={}){let{pass:t=`count`}=e,n={rayCount:l(0,`uint`),keyCount:l(1,`uint`),rayDataStorage:P(new k(1,1),$).toReadOnly(),materialSortOffsets:P(new k(1,1),`uint`).toAtomic(),materialSortIndices:P(new k(1,1),`uint`),globalId:j},r=K(`bvhData.storage.objects`),i=K(`shadingModel.storage.materials`),a=O`

			var position = 0u;
			for ( var key = 0u; key < keyCount; key ++ ) {

				let count = atomicLoad( &${n.materialSortOffsets}[ key ] );
				atomicStore( &${n.materialSortOffsets}[ key ], position );
				position += count;

			}

		`,o=O`

			let rayDataStorage = &${n.rayDataStorage};
			let index = globalId.x;
			if ( index >= rayCount ) {

				return;

			}

			// the key is the material's graph, which only shading models with material graphs have
			var key = 0u;
			${Z(`MATERIAL_GRAPHS`)`
				let objectIndex = rayDataStorage[ index ].hit.objectIndex;
				if ( objectIndex >= 0 && rayDataStorage[ index ].walkPending == 0u && rayDataStorage[ index ].fogScatter == 0u ) {

					let materialIndex = ${r}[ u32( objectIndex ) ].materialIndex;
					key = u32( ${i}[ materialIndex ].graphIndex + 1 );

				}
			`}

			${t===`write`?O`

				let position = atomicAdd( &${n.materialSortOffsets}[ key ], 1u );
				${n.materialSortIndices}[ position ] = index;

			`:O`

				atomicAdd( &${n.materialSortOffsets}[ key ], 1u );

			`}

		`,c=s`

			fn compute( rayCount: u32, keyCount: u32, globalId: vec3u ) -> void {

				${t===`offsets`?a:o}

			}
		`;super(c(n)),this.defineUniformAccessors(n)}},Uu=class extends X{constructor(){let e={globalSeed:l(0,`uint`),rayQueue:Ct(new k(1,1),Fu),rayIntersectionsStorage:P(new k(1,1),Nu),globalId:j},t=K(`bvhData.fns.raycastFirstHit.outputType`),n=K(`bvhData.fns.raycastFirstHit`),r=s`

			fn compute( globalSeed: u32, globalId: vec3u ) -> void {

				let rayIntersectionsStorage = &${e.rayIntersectionsStorage};

				let index = globalId.x;
				if ( index >= atomicLoad( &${e.rayQueue}.length ) ) {

					return;

				}

				// whole structs are read from the buffer, not the pointer alias, which Safari fails to compile
				let queuedRay: ${Mu} = ${e.rayQueue}.rays[ index ];
				let indexUV = vec2u( queuedRay.pixelIndex >> 16, queuedRay.pixelIndex & 0xFFFF );
				${ec}( globalSeed, indexUV, queuedRay.sampleIndex, queuedRay.rngIndex );

				let ray = Ray( queuedRay.origin, queuedRay.direction, queuedRay.maxDist );
				var hitResult: ${t};
				if ( ${n}( ray, &hitResult ) ) {

					rayIntersectionsStorage[ index ].barycoord = hitResult.barycoord;
					rayIntersectionsStorage[ index ].objectIndex = i32( hitResult.objectIndex );
					rayIntersectionsStorage[ index ].position = ray.origin + ray.direction * hitResult.dist;
					rayIntersectionsStorage[ index ].dist = hitResult.dist;
					rayIntersectionsStorage[ index ].normal = hitResult.normal.xyz;
					rayIntersectionsStorage[ index ].side = hitResult.side;
					rayIntersectionsStorage[ index ].indices = hitResult.indices;

				} else {

					rayIntersectionsStorage[ index ].objectIndex = - 1;

				}

			}
		`;super(r(e)),this.defineUniformAccessors(e)}},Wu=class extends X{constructor(){let e={globalSeed:l(0,`uint`),shadowRayQueue:Ct(new k(1,1),Fu),shadowRayIntersectionsStorage:P(new k(1,1),Pu),globalId:j},t=K(`bvhData.fns.raycastFirstHit.outputType`),n=K(`bvhData.fns.raycastShadow`),r=s`

			fn compute( globalSeed: u32, globalId: vec3u ) -> void {

				let shadowRayIntersectionsStorage = &${e.shadowRayIntersectionsStorage};

				let index = globalId.x;
				if ( index >= atomicLoad( &${e.shadowRayQueue}.length ) ) {

					return;

				}

				// whole structs are read from the buffer, not the pointer alias, which Safari fails to compile
				let queuedRay: ${Mu} = ${e.shadowRayQueue}.rays[ index ];
				let indexUV = vec2u( queuedRay.pixelIndex >> 16, queuedRay.pixelIndex & 0xFFFF );
				${ec}( globalSeed, indexUV, queuedRay.sampleIndex, queuedRay.rngIndex );

				let ray = Ray( queuedRay.origin, queuedRay.direction, queuedRay.maxDist );
				var hitResult: ${t};
				let occluded = ${n}( ray, &hitResult );
				shadowRayIntersectionsStorage[ index ].objectIndex = select( - 1, i32( hitResult.objectIndex ), occluded );
				shadowRayIntersectionsStorage[ index ].skippedOcclusion = hitResult.skippedOcclusion;
				shadowRayIntersectionsStorage[ index ].transmittance = ${wl}( queuedRay.mediumDepth + hitResult.fogDepth, hitResult.occlusion );

			}
		`;super(r(e)),this.defineUniformAccessors(e)}},Gu=class extends X{constructor(){let e={globalSeed:l(0,`uint`),maxSubsurfaceBounces:l(256,`uint`),stepsPerPass:l(16,`uint`),rayCount:l(0,`uint`),rayDataStorage:P(new k(1,1),$),mediumQueue:Ct(new k(1,1),Iu),rayIntersectionsStorage:P(new k(1,1),Nu),globalId:j},t=K(`bvhData.fns.raycastFirstHit.outputType`),n=s`

			fn compute( globalSeed: u32, maxSubsurfaceBounces: u32, stepsPerPass: u32, rayCount: u32, globalId: vec3u ) -> void {

				let rayDataStorage = &${e.rayDataStorage};
				let rayIntersectionsStorage = &${e.rayIntersectionsStorage};

				if ( globalId.x >= atomicLoad( &${e.mediumQueue}.length ) ) {

					return;

				}

				let index = ${e.mediumQueue}.slots[ globalId.x ];
				// whole structs are read from the buffer, not the pointer alias, which Safari fails to compile
				let input = ${e.rayDataStorage}[ index ];
				let medium = input.medium;

				let indexUV = vec2u( input.pixelIndex >> 16, input.pixelIndex & 0xFFFF );
				${ec}( globalSeed, indexUV, input.sampleIndex, input.hit.bounce + input.alphaDepth + input.subsurfaceBounces );

				var ray = Ray( input.origin, input.direction, 0.0 );
				var hitResult: ${t};
				var weight = input.scatterColor;
				var subsurfaceBounces = input.subsurfaceBounces;
				var hasScattered = false;
				var isFinished = false;
				var isTerminated = false;

				for ( var i = 0u; i < stepsPerPass; i ++ ) {

					var stepWeight = vec3f( 0.0 );
					let walkStep = ${Al}(
						medium, input.throughputColor * weight / input.scatterPdf, maxSubsurfaceBounces,
						&ray, &hitResult, &stepWeight, &subsurfaceBounces,
					);
					weight *= stepWeight;

					if ( walkStep == ${1}u ) {

						// The hit fills the ray results from the back, by the walk's medium queue position, while the
						// traced rays fill them from the front. A path slot walking a medium queued no ray this round,
						// so the two ranges never exceed the slot count or overlap
						let resultIndex = rayCount - 1u - globalId.x;
						rayIntersectionsStorage[ resultIndex ].barycoord = hitResult.barycoord;
						// a walk that leaves without hitting anything is a miss, as in the trace kernel
						rayIntersectionsStorage[ resultIndex ].objectIndex = select( - 1, i32( hitResult.objectIndex ), hitResult.didHit );
						rayIntersectionsStorage[ resultIndex ].position = ray.origin + ray.direction * hitResult.dist;
						rayIntersectionsStorage[ resultIndex ].dist = hitResult.dist;
						rayIntersectionsStorage[ resultIndex ].normal = hitResult.normal.xyz;
						rayIntersectionsStorage[ resultIndex ].side = hitResult.side;
						rayIntersectionsStorage[ resultIndex ].indices = hitResult.indices;
						rayDataStorage[ index ].rayIntersectionIndex = i32( resultIndex );

						isFinished = true;
						break;

					} else if ( walkStep == ${2}u ) {

						isTerminated = true;
						break;

					}

					hasScattered = true;
					${tc}();

				}

				// a zeroed pdf terminates the path in LogicKernel
				rayDataStorage[ index ].scatterColor = weight;
				rayDataStorage[ index ].scatterPdf = select( input.scatterPdf, 0.0, isTerminated );
				rayDataStorage[ index ].origin = ray.origin;
				rayDataStorage[ index ].direction = ray.direction;
				rayDataStorage[ index ].subsurfaceBounces = subsurfaceBounces;
				rayDataStorage[ index ].walkPending = select( 1u, 0u, isFinished || isTerminated );
				if ( hasScattered ) {

					rayDataStorage[ index ].mediumScattered = 1u;
					rayDataStorage[ index ].isFullyTransmissive = 0u;

				}

			}
		`;super(n(e)),this.defineUniformAccessors(e)}},Ku=class extends X{constructor(){let e={rayCount:l(0,`uint`),rayDataStorage:P(new k(1,1),$).toReadOnly(),mediumQueue:Ct(new k(1,1),Iu),globalId:j},t=s`

			fn compute( rayCount: u32, globalId: vec3u ) -> void {

				let rayDataStorage = &${e.rayDataStorage};

				let index = globalId.x;
				if ( index >= rayCount ) {

					return;

				}

				if ( rayDataStorage[ index ].walkPending != 0u && rayDataStorage[ index ].hit.objectIndex >= 0 ) {

					let queueIndex = atomicAdd( &${e.mediumQueue}.length, 1u );
					${e.mediumQueue}.slots[ queueIndex ] = index;

				}

			}
		`;super(t(e)),this.defineUniformAccessors(e)}},qu=4,Ju=class extends X{constructor(){let e={globalSeed:l(0,`uint`),targetDimensions:l(new y),maxSamples:l(0,`uint`),rayCount:l(0,`uint`),cameraInVolume:l(1,`uint`),sampleCountTarget:dn(Bo()).toReadWrite(),rayDataStorage:P(new k(1,1),$),pixelQueue:Ct(new k(1,1),Lu),rayQueue:Ct(new k(1,1),Fu),globalId:j},t=q(`bvhData.fns.getCameraRay`),n=s`

			fn compute(
				globalSeed: u32,
				targetDimensions: vec2u,
				maxSamples: u32,
				rayCount: u32,
				cameraInVolume: u32,

				globalId: vec3u
			) -> void {

				let rayDataStorage = &${e.rayDataStorage};

				// bound by "rayCount" rather than the pool length. The dispatch rounds up to the
				// workgroup size and those extra slots hold a zeroed pixel index
				let index = globalId.x;
				if ( index >= rayCount ) {

					return;

				}

				// whole structs are read from the buffer, not the pointer alias, which Safari fails to compile
				let input = ${e.rayDataStorage}[ index ];
				if ( input.hit.objectIndex >= 0 ) {

					return;

				}

				// pop from the front of the queue, then the back, until a pixel takes a sample
				let frontCount = atomicLoad( &${e.pixelQueue}.frontCount );
				let backCount = atomicLoad( &${e.pixelQueue}.backCount );

				var pixelIndex = 0u;
				var indexUV = vec2u( 0u );
				var samples = 0u;
				var ray: ${J};
				var hasPixel = false;
				for ( var attempt = 0u; attempt < ${qu}u; attempt ++ ) {

					var queueIndex = atomicAdd( &${e.pixelQueue}.frontCursor, 1u );
					if ( queueIndex >= frontCount ) {

						let backIndex = atomicAdd( &${e.pixelQueue}.backCursor, 1u );
						if ( backIndex >= backCount ) {

							break;

						}

						queueIndex = arrayLength( &${e.pixelQueue}.pixels ) - 1u - backIndex;

					}

					pixelIndex = ${e.pixelQueue}.pixels[ queueIndex ];
					indexUV = vec2u( pixelIndex >> 16, pixelIndex & 0xFFFF );

					// skip the pixel if it has hit the sample limit
					let combinedField = textureLoad( ${e.sampleCountTarget}, indexUV ).r;
					samples = ( ${Hs}u & combinedField );
					if ( maxSamples != 0u && samples >= maxSamples ) {

						continue;

					}

					${ec}( globalSeed, indexUV, samples, 0 );

					if ( ${t}( indexUV, ${rc}( ${0} ), vec2f( targetDimensions ), &ray ) ) {

						hasPixel = true;
						break;

					}

					// the camera declined the pixel. With a sample cap the pixel counts as finished, since it
					// will never take a sample
					// TODO: mark declined pixels with their own flag rather than a fake sample count, and let the
					// camera say whether a pixel is declined for good or only for this sample
					if ( maxSamples != 0u ) {

						textureStore( ${e.sampleCountTarget}, indexUV, vec4( ( combinedField & ~${Hs}u ) | maxSamples ) );

					}

				}

				// nothing to sample this round, so the slot stays idle
				if ( ! hasPixel ) {

					rayDataStorage[ index ].pixelIndex = ${Ru}u;
					rayDataStorage[ index ].rayIntersectionIndex = - 1;
					rayDataStorage[ index ].shadowRayIntersectionIndex = - 1;
					return;

				}

				ray.direction = normalize( ray.direction );

				// the new path's record, built locally and written with one store rather than a write per field. Fields not
				// set here start at zero
				var record: ${$};
				record.origin = ray.origin;
				record.direction = ray.direction;
				record.pixelIndex = pixelIndex;
				record.sampleIndex = samples;

				// no surface hit yet
				record.hit.objectIndex = - 1;
				record.throughputColor = vec3f( 1.0 );
				record.resultColor = vec4f( 0.0, 0.0, 0.0, 1.0 );
				record.scatterColor = vec3f( 1.0 );
				record.scatterPdf = 1.0;
				record.minPdf = 1.0;
				record.isFullyTransmissive = 1u;
				record.maxDist = ray.maxDist;
				record.shadowRayIntersectionIndex = - 1;
				record.dispersionWavelength = - ${Wl}( ${nc}( ${7} ) );

				// the medium the camera ray starts in
				var cameraStack = ${vl}();
				if ( cameraInVolume != 0u ) {

					cameraStack = ${yl}( ray.origin );

				}

				record.medium = ${bl}( cameraStack );

				${ec}( globalSeed, indexUV, samples, 0u );

				var scatterDist = 0.0;
				${Z(`FOG`)`
					scatterDist = ${Ol}( record.medium, record.throughputColor, ${rc}( ${8} ) );
				`}
				record.scatterDist = scatterDist;

				// queue the ray to be traced, in fog up to the scatter distance, as a whole struct like MaterialKernel
				var queuedRay: ${Mu};
				queuedRay.origin = ray.origin;
				queuedRay.direction = ray.direction;
				queuedRay.pixelIndex = pixelIndex;
				queuedRay.rngIndex = 0u;
				queuedRay.sampleIndex = samples;
				queuedRay.maxDist = select( ray.maxDist, select( scatterDist, min( ray.maxDist, scatterDist ), ray.maxDist > 0.0 ), scatterDist > 0.0 );

				let rayIndex = atomicAdd( &${e.rayQueue}.length, 1u );
				${e.rayQueue}.rays[ rayIndex ] = queuedRay;
				record.rayIntersectionIndex = i32( rayIndex );

				// a whole struct is written to the buffer, not through the pointer alias, which Safari fails to compile
				${e.rayDataStorage}[ index ] = record;

				// write the active params & dispatched flag
				textureStore( ${e.sampleCountTarget}, indexUV, vec4( ${Bs}u | ${Vs}u | samples ) );

			}
		`;super(n(e)),this.defineUniformAccessors(e)}},Yu=class extends X{constructor(e=64){let t={queue:P(new k(1,1),`uint`).toAtomic(),outputDispatch:P(new m(3,1),`u32`).setName(`outputDispatch`)},n=s`
			fn compute() -> void {

				let outputDispatch = &${t.outputDispatch};

				let queueLength = atomicLoad( &${t.queue}[ 0 ] );
				outputDispatch[ 0 ] = ( queueLength + ${e-1}u ) / ${e}u;
				outputDispatch[ 1 ] = 1u;
				outputDispatch[ 2 ] = 1u;

			}
		`;super(n(t)),this.defineUniformAccessors(t)}},Xu=class extends X{constructor(){let e={rayDataStorage:P(new k(1,1),$),sampleCountTarget:dn(Bo()).toReadWrite(),start:l(0,`uint`),end:l(0,`uint`),addingSlots:l(0,`uint`),globalId:j},t=s`
			fn compute( start: u32, end: u32, addingSlots: u32, globalId: vec3u ) -> void {

				let rayDataStorage = &${e.rayDataStorage};

				let index = start + globalId.x;
				if ( index >= end ) {

					return;

				}

				if ( addingSlots == 0u ) {

					// the path is discarded, so the pixel is no longer active
					let pixelIndex = rayDataStorage[ index ].pixelIndex;
					if ( pixelIndex != ${Ru}u ) {

						let indexUV = vec2u( pixelIndex >> 16, pixelIndex & 0xFFFF );
						let combinedField = textureLoad( ${e.sampleCountTarget}, indexUV ).r;
						textureStore( ${e.sampleCountTarget}, indexUV, vec4( combinedField & ~${Bs}u ) );

					}

				} else {

					rayDataStorage[ index ].pixelIndex = ${Ru}u;
					rayDataStorage[ index ].resultColor = vec4f( 0.0 );
					rayDataStorage[ index ].throughputColor = vec3f( 0.0 );
					rayDataStorage[ index ].hit.objectIndex = - 1;
					rayDataStorage[ index ].alphaDepth = 0u;
					rayDataStorage[ index ].rayIntersectionIndex = - 1;
					rayDataStorage[ index ].shadowRayIntersectionIndex = - 1;

				}

			}
		`;super(t(e)),this.defineUniformAccessors(e)}},Zu=class extends X{constructor(e=8){let t={targetDimensions:l(new y),pixelQueue:Ct(new k(1,1),Lu),outputDispatch:P(new m(3,1),`u32`).setName(`outputDispatch`)},n=s`
			fn compute( targetDimensions: vec2u ) -> void {

				let outputDispatch = &${t.outputDispatch};

				let frontCount = atomicLoad( &${t.pixelQueue}.frontCount );
				let backCount = atomicLoad( &${t.pixelQueue}.backCount );
				let frontCursor = atomicLoad( &${t.pixelQueue}.frontCursor );
				let backCursor = atomicLoad( &${t.pixelQueue}.backCursor );
				let isPassComplete = frontCursor >= frontCount && backCursor >= backCount;

				let groups = ( targetDimensions + vec2u( ${e-1}u ) ) / ${e}u;
				outputDispatch[ 0 ] = select( 0u, groups.x, isPassComplete );
				outputDispatch[ 1 ] = select( 0u, groups.y, isPassComplete );
				outputDispatch[ 2 ] = 1u;

				if ( isPassComplete ) {

					// split at the middle of the sample range the last rebuild recorded, if any
					let minSamples = atomicLoad( &${t.pixelQueue}.minSamples );
					let maxSamples = atomicLoad( &${t.pixelQueue}.maxSamples );
					atomicStore( &${t.pixelQueue}.sampleCountMidpoint, select( ( minSamples + maxSamples ) / 2u, 0u, minSamples > maxSamples ) );

					atomicStore( &${t.pixelQueue}.frontCount, 0u );
					atomicStore( &${t.pixelQueue}.backCount, 0u );
					atomicStore( &${t.pixelQueue}.frontCursor, 0u );
					atomicStore( &${t.pixelQueue}.backCursor, 0u );
					atomicStore( &${t.pixelQueue}.minSamples, 0xFFFFFFFFu );
					atomicStore( &${t.pixelQueue}.maxSamples, 0u );

				}

			}
		`;super(n(t)),this.defineUniformAccessors(t)}},Qu=class extends X{constructor(){let e={maxSamples:l(0,`uint`),targetDimensions:l(new y),sampleCountTarget:dn(Bo()).toReadOnly(),pixelQueue:Ct(new k(1,1),Lu),globalId:j},t=s`
			fn compute( maxSamples: u32, targetDimensions: vec2u, globalId: vec3u ) -> void {

				let uv = globalId.xy;
				if ( uv.x >= targetDimensions.x || uv.y >= targetDimensions.y ) {

					return;

				}

				let combinedField = textureLoad( ${e.sampleCountTarget}, uv ).r;
				let samples = combinedField & ${Hs}u;
				let isActive = ( combinedField & ${Bs}u ) != 0u;
				let isFinished = maxSamples != 0u && samples >= maxSamples;
				if ( isActive || isFinished ) {

					return;

				}

				// TODO: the midpoint comes from the previous rebuild's sample range, a pass late. Measuring the range
				// before the rebuild needs another full resolution pass
				var queueIndex: u32;
				if ( samples <= atomicLoad( &${e.pixelQueue}.sampleCountMidpoint ) ) {

					queueIndex = atomicAdd( &${e.pixelQueue}.frontCount, 1u );

				} else {

					queueIndex = arrayLength( &${e.pixelQueue}.pixels ) - 1u - atomicAdd( &${e.pixelQueue}.backCount, 1u );

				}

				${e.pixelQueue}.pixels[ queueIndex ] = ( uv.x << 16 ) | uv.y;

				// checked first so most threads skip the atomics
				if ( samples < atomicLoad( &${e.pixelQueue}.minSamples ) ) {

					atomicMin( &${e.pixelQueue}.minSamples, samples );

				}

				if ( samples > atomicLoad( &${e.pixelQueue}.maxSamples ) ) {

					atomicMax( &${e.pixelQueue}.maxSamples, samples );

				}

			}
		`;super(t(e)),this.defineUniformAccessors(e)}},$u=class extends X{constructor(e={}){let{type:t=`u32`}=e,n={globalId:j,outputTarget:P(new m(1,1),t)},r=s`
			fn compute( globalId: vec3u ) -> void {

				${n.outputTarget}[ globalId.x ] = 0;

			}
		`;super(r(n)),this.defineUniformAccessors({target:n.outputTarget})}},ed=class extends X{constructor(e){let t={source:P(new k(1,1),e).toReadOnly(),target:P(new k(1,1),e),count:l(0,`uint`),globalId:j},n=s`
			fn compute( count: u32, globalId: vec3u ) -> void {

				let index = globalId.x;
				if ( index >= count ) {

					return;

				}

				${t.target}[ index ] = ${t.source}[ index ];

			}
		`;super(n(t)),this.defineUniformAccessors(t)}},td=Math.floor(134217728/($.getLength()*4)),nd=4,rd=32,id=250,ad=class extends Du{constructor(e){super(e),this.globalSeed=0,this.mediumStepsPerPass=16,this.rayCount=0,this.rayDataStorage=null,this.rayQueue=null,this.shadowRayQueue=null,this.materialSortIndices=null,this.materialSortOffsets=null,this.rayIntersectionsStorage=null,this.shadowRayIntersectionsStorage=null,this.mediumQueue=null,this.pixelQueue=null,this.populatePixelIndicesKernel=new zu().setWorkgroupSize(8,8,1),this.logicKernel=new Bu().setWorkgroupSize(64,1,1),this.materialKernel=new Vu().setWorkgroupSize(64,1,1),this.countSortKeysKernel=new Hu({pass:`count`}).setWorkgroupSize(64,1,1),this.sortKeyOffsetsKernel=new Hu({pass:`offsets`}).setWorkgroupSize(1,1,1),this.writeSortedIndicesKernel=new Hu({pass:`write`}).setWorkgroupSize(64,1,1),this.traceRayKernel=new Uu().setWorkgroupSize(64,1,1),this.traceShadowRayKernel=new Wu().setWorkgroupSize(64,1,1),this.subsurfaceKernel=new Gu().setWorkgroupSize(64,1,1),this.queueMediumWalksKernel=new Ku().setWorkgroupSize(64,1,1),this.cameraRayKernel=new Ju().setWorkgroupSize(64,1,1),this.rayDispatchConverter=new Yu().setWorkgroupSize(1,1,1),this.shadowDispatchConverter=new Yu().setWorkgroupSize(1,1,1),this.mediumDispatchConverter=new Yu().setWorkgroupSize(1,1,1),this.resetSlotsKernel=new Xu().setWorkgroupSize(64,1,1),this.copyRayDataKernel=new ed($).setWorkgroupSize(64,1,1),this.pixelQueueRebuildDispatchKernel=new Zu(8).setWorkgroupSize(1,1,1),this.rebuildPixelQueueKernel=new Qu().setWorkgroupSize(8,8,1),this.logicKernel.context.clampDirect=this.clampDirect,this.logicKernel.context.clampIndirect=this.clampIndirect,this.zeroDispatchKernel=new $u().setWorkgroupSize(1,1,1)}setBVHData(e){this.materialKernel.context.bvhData=e,this.countSortKeysKernel.context.bvhData=e,this.writeSortedIndicesKernel.context.bvhData=e,this.traceRayKernel.context.bvhData=e,this.traceShadowRayKernel.context.bvhData=e,this.subsurfaceKernel.context.bvhData=e,this.cameraRayKernel.context.bvhData=e,this.logicKernel.context.bvhData=e,this.rebuild()}rebuild(){super.rebuild(),this.logicKernel.needsUpdate=!0,this.materialKernel.needsUpdate=!0,this.countSortKeysKernel.needsUpdate=!0,this.writeSortedIndicesKernel.needsUpdate=!0,this.traceRayKernel.needsUpdate=!0,this.traceShadowRayKernel.needsUpdate=!0,this.subsurfaceKernel.needsUpdate=!0,this.cameraRayKernel.needsUpdate=!0,this.reset()}setRandom(e){this.logicKernel.context.random=e,this.materialKernel.context.random=e,this.cameraRayKernel.context.random=e,this.traceRayKernel.context.random=e,this.traceShadowRayKernel.context.random=e,this.subsurfaceKernel.context.random=e,this.rebuild()}setShadingModel(e){this.logicKernel.context.shadingModel=e,this.materialKernel.context.shadingModel=e,this.countSortKeysKernel.context.shadingModel=e,this.writeSortedIndicesKernel.context.shadingModel=e,this.traceRayKernel.context.shadingModel=e,this.traceShadowRayKernel.context.shadingModel=e,this.subsurfaceKernel.context.shadingModel=e,this.cameraRayKernel.context.shadingModel=e,this.logicKernel.context.shadingModel=e,this.rebuild()}setCameraUniforms(e){this.logicKernel.context.camera=e,this.materialKernel.context.camera=e,this.traceRayKernel.context.camera=e,this.traceShadowRayKernel.context.camera=e,this.subsurfaceKernel.context.camera=e,this.cameraRayKernel.context.camera=e,this.rebuild()}setFilterGlossy(e){this.materialKernel.filterGlossy=e===0?Ll:1/e,this.reset()}setTransmissiveBackground(e){this.logicKernel.transmissiveBackground=e,this.reset()}setLightsInfo(e){this.logicKernel.lightsInfo=e,this.logicKernel.envInfo=e.envInfo,this.rebuild()}setMultipleImportanceSampling(e){this.logicKernel.misEnabled=+!!e,this.reset()}setBackgroundInfo(e){this.logicKernel.backgroundInfo=e,this.rebuild()}dispose(){super.dispose(),this.rayDataStorage?.dispose(),this.rayQueue?.dispose(),this.shadowRayQueue?.dispose(),this.materialSortIndices?.dispose(),this.materialSortOffsets?.dispose(),this.rayIntersectionsStorage?.dispose(),this.shadowRayIntersectionsStorage?.dispose(),this.mediumQueue?.dispose(),this.pixelQueue?.dispose(),this.rayDispatchConverter.outputDispatch.dispose(),this.shadowDispatchConverter.outputDispatch.dispose(),this.mediumDispatchConverter.outputDispatch.dispose(),this.pixelQueueRebuildDispatchKernel.outputDispatch.dispose(),this.populatePixelIndicesKernel.dispose(),this.logicKernel.dispose(),this.materialKernel.dispose(),this.countSortKeysKernel.dispose(),this.sortKeyOffsetsKernel.dispose(),this.writeSortedIndicesKernel.dispose(),this.traceRayKernel.dispose(),this.traceShadowRayKernel.dispose(),this.subsurfaceKernel.dispose(),this.queueMediumWalksKernel.dispose(),this.cameraRayKernel.dispose(),this.rayDispatchConverter.dispose(),this.shadowDispatchConverter.dispose(),this.mediumDispatchConverter.dispose(),this.resetSlotsKernel.dispose(),this.copyRayDataKernel.dispose(),this.zeroDispatchKernel.dispose(),this.pixelQueueRebuildDispatchKernel.dispose(),this.rebuildPixelQueueKernel.dispose()}_updatePixelQueue(e,t){let n=7+Math.max(e*t,1),r=this.pixelQueue?this.pixelQueue.array.length:0;(r<n||r!==n&&!this.lowResMode)&&(this.pixelQueue?.dispose(),this.pixelQueue=new k(new Uint32Array(n),n),this.pixelQueue.name=`Pixel Queue`,this.cameraRayKernel.pixelQueue=this.pixelQueue,this.populatePixelIndicesKernel.pixelQueue=this.pixelQueue,this.pixelQueueRebuildDispatchKernel.pixelQueue=this.pixelQueue,this.rebuildPixelQueueKernel.pixelQueue=this.pixelQueue)}_resizePool(e,t){let{resetSlotsKernel:n,copyRayDataKernel:r}=this,i=this.rayCount,a=Math.min(i,t),o=Math.min(e,t);n.sampleCountTarget=this.sampleCountTarget,o<a&&(n.rayDataStorage=this.rayDataStorage,n.start=o,n.end=a,n.addingSlots=!1,this.dispatch(n,n.getDispatchSize(a-o,1,1)));let s=new k(e,$.getLength());s.name=`Ray Data`;let c=4+e*Mu.getLength(),l=new k(new Uint32Array(c),c);l.name=`Ray Queue`;let u=new k(new Uint32Array(c),c);u.name=`Shadow Ray Queue`;let d=new k(e,Nu.getLength());d.name=`Ray Intersections`;let f=new k(e,Pu.getLength());f.name=`Shadow Ray Intersections`;let p=new k(new Uint32Array(e),e);p.name=`Material Sort Indices`;let m=1+e,h=new k(new Uint32Array(m),m);h.name=`Medium Queue`;let g=Math.min(e,i);g>0&&(r.source=this.rayDataStorage,r.target=s,r.count=g,this.dispatch(r,r.getDispatchSize(g,1,1))),this.rayDataStorage?.dispose(),this.rayQueue?.dispose(),this.shadowRayQueue?.dispose(),this.materialSortIndices?.dispose(),this.rayIntersectionsStorage?.dispose(),this.shadowRayIntersectionsStorage?.dispose(),this.mediumQueue?.dispose(),this.rayDataStorage=s,this.rayQueue=l,this.shadowRayQueue=u,this.materialSortIndices=p,this.rayIntersectionsStorage=d,this.shadowRayIntersectionsStorage=f,this.mediumQueue=h,this.rayCount=e,o>a&&(n.rayDataStorage=s,n.start=a,n.end=o,n.addingSlots=!0,this.dispatch(n,n.getDispatchSize(o-a,1,1)))}_getRequestedSlotCount(e){let t=Math.max(1,Math.floor(this.frameBudget)),n=2**Math.ceil(Math.log2(Math.max(e,1)));return Math.min(td,t,n)}_getPreviewIterations(){return Math.max(1,Math.min(this.maxBounces,nd))}getPreviewPixelBudget(){return Math.min(this.frameBudget/this._getPreviewIterations(),td)}_applyBudget(e,t){let n=this._getRequestedSlotCount(t);n!==this.rayCount&&this._resizePool(n,e)}compileKernels(){super.compileKernels([this.logicKernel,this.materialKernel,this.countSortKeysKernel,this.sortKeyOffsetsKernel,this.writeSortedIndicesKernel,this.traceRayKernel,this.traceShadowRayKernel,this.subsurfaceKernel,this.queueMediumWalksKernel,this.cameraRayKernel,this.rayDispatchConverter,this.shadowDispatchConverter,this.mediumDispatchConverter,this.zeroDispatchKernel,this.populatePixelIndicesKernel,this.resetSlotsKernel,this.copyRayDataKernel,this.pixelQueueRebuildDispatchKernel,this.rebuildPixelQueueKernel])}*createRenderTask(){let{maxTransparentBounces:e,logicKernel:t,materialKernel:n,countSortKeysKernel:r,sortKeyOffsetsKernel:i,writeSortedIndicesKernel:a,traceRayKernel:o,traceShadowRayKernel:s,subsurfaceKernel:c,queueMediumWalksKernel:l,cameraRayKernel:u,rayDispatchConverter:d,shadowDispatchConverter:f,mediumDispatchConverter:p,zeroDispatchKernel:m,populatePixelIndicesKernel:h,pixelQueueRebuildDispatchKernel:g,rebuildPixelQueueKernel:_}=this,v=new y;this.getSize(v),this._updatePixelQueue(v.x,v.y);let b=v.x*v.y;this._applyBudget(b,1/0),m.target=this.pixelQueue,this.dispatch(m,[7]),m.target=this.rayQueue,this.dispatch(m,[4]),m.target=this.shadowRayQueue,this.dispatch(m,[4]),h.rayDataStorage=this.rayDataStorage,h.pixelQueue=this.pixelQueue,h.frameBudget=Math.min(this.rayCount,b),h.targetDimensions.copy(v),this.dispatch(h,h.getDispatchSize(v.x,v.y,1)),this.globalSeed=this.stableNoise?0:this.globalSeed+1,t.globalSeed=this.globalSeed,n.globalSeed=this.globalSeed,u.globalSeed=this.globalSeed,o.globalSeed=this.globalSeed,s.globalSeed=this.globalSeed,c.globalSeed=this.globalSeed;let{shadingModel:x}=n.context,S=x.features.isUsed(`MATERIAL_GRAPHS`),C=x.features.isUsed(`SUBSURFACE`),w=S?x.materialGraphs.graphs.length+1:0;S&&(!this.materialSortOffsets||this.materialSortOffsets.count!==w)&&(this.materialSortOffsets?.dispose(),this.materialSortOffsets=new k(new Uint32Array(w),1),this.materialSortOffsets.name=`Material Sort Offsets`);let ee=1/0,te=-1/0;for(;;){let h=Math.max(1,Math.min(this.rayCount,b,ee)),y=this.lowResMode?this._getPreviewIterations():1,x=Math.round(this.frameBudget/h),ne=Math.min(rd,Math.max(y,x)),T=0;for(let y=0;y<ne;y++){T+=h;let y=Math.min(this.rayCount,b);g.targetDimensions.copy(v),this.dispatch(g,[1,1,1]),_.pixelQueue=this.pixelQueue,_.sampleCountTarget=this.sampleCountTarget,_.maxSamples=this.maxSamples,_.targetDimensions.copy(v),this.dispatch(_,g.outputDispatch),u.rayDataStorage=this.rayDataStorage,u.pixelQueue=this.pixelQueue,u.rayQueue=this.rayQueue,u.sampleCountTarget=this.sampleCountTarget,u.maxSamples=this.maxSamples,u.rayCount=y,u.cameraInVolume=Number(this.cameraInVolume),u.targetDimensions.copy(v),this.dispatch(u,u.getDispatchSize(y,1,1)),d.queue=this.rayQueue,this.dispatch(d,[1,1,1]),o.rayQueue=this.rayQueue,o.rayIntersectionsStorage=this.rayIntersectionsStorage,this.dispatch(o,d.outputDispatch),f.queue=this.shadowRayQueue,this.dispatch(f,[1,1,1]),s.shadowRayQueue=this.shadowRayQueue,s.shadowRayIntersectionsStorage=this.shadowRayIntersectionsStorage,this.dispatch(s,f.outputDispatch),C&&(l.rayDataStorage=this.rayDataStorage,l.mediumQueue=this.mediumQueue,l.rayCount=y,this.dispatch(l,l.getDispatchSize(y,1,1)),p.queue=this.mediumQueue,this.dispatch(p,[1,1,1]),c.rayDataStorage=this.rayDataStorage,c.mediumQueue=this.mediumQueue,c.rayIntersectionsStorage=this.rayIntersectionsStorage,c.rayCount=y,c.maxSubsurfaceBounces=this.maxSubsurfaceBounces,c.stepsPerPass=this.mediumStepsPerPass,this.dispatch(c,p.outputDispatch)),t.outputTarget=this.outputTarget,t.sampleCountTarget=this.sampleCountTarget,t.auxTarget=this.auxTarget??this._auxPlaceholder,t.accumulateAux=+!!this.auxTarget,t.lowResMode=+!!this.lowResMode,t.rayDataStorage=this.rayDataStorage,t.rayIntersectionsStorage=this.rayIntersectionsStorage,t.shadowRayIntersectionsStorage=this.shadowRayIntersectionsStorage,t.maxBounces=this.maxBounces,t.rayCount=y,this.dispatch(t,t.getDispatchSize(y,1,1)),this._applyBudget(b,ee);let{rayDataStorage:x,rayQueue:te,shadowRayQueue:ne,materialSortIndices:re,materialSortOffsets:ie,mediumQueue:ae}=this,E=Math.min(this.rayCount,b);m.target=te,this.dispatch(m,[4]),m.target=ne,this.dispatch(m,[4]),C&&(m.target=ae,this.dispatch(m,[1])),S&&(m.target=ie,this.dispatch(m,[w]),r.rayDataStorage=x,r.materialSortOffsets=ie,r.rayCount=E,this.dispatch(r,r.getDispatchSize(E,1,1)),i.materialSortOffsets=ie,i.keyCount=w,this.dispatch(i,[1,1,1]),a.rayDataStorage=x,a.materialSortOffsets=ie,a.materialSortIndices=re,a.rayCount=E,this.dispatch(a,a.getDispatchSize(E,1,1))),n.rayDataStorage=x,n.rayQueue=te,n.shadowRayQueue=ne,n.materialSortIndices=re,n.rayCount=E,n.maxTransparentBounces=e,n.maxDiffuseBounces=this.maxDiffuseBounces,n.maxGlossyBounces=this.maxGlossyBounces,n.maxTransmissiveBounces=this.maxTransmissiveBounces,n.maxBounces=this.maxBounces,n.maxFogBounces=this.maxFogBounces,this.dispatch(n,n.getDispatchSize(E,1,1))}let re=performance.now();re-te>=id&&(te=re,this.getSampleCountsAsync().then(e=>{ee=e.unfinishedPixels}).catch(e=>{if(e.name!==`AbortError`)throw e})),yield T}}};function od(e){return`${e.source.uuid}:${e.source.version}:${e.colorSpace}`}function sd(e){let t=[];return e.traverseVisible(e=>{(e.isRectAreaLight||e.isSpotLight||e.isPointLight||e.isDirectionalLight||e.isSunLight)&&t.push(e)}),t}var cd=new xe,ld=new ne;function ud(e,t,n,r){if(e[t].x+n>r)return-1;let i=n,a=0,o=t;for(;i>0;){if(o>=e.length)return-1;a=Math.max(a,e[o].y),i-=e[o].width,o++}return a}function dd(e,t,n,r){let i=t+r,a=[],o=!1;for(let s=0;s<e.length;s++){let c=e[s],l=c.x+c.width;l<=t?a.push(c):c.x>=i?(o||=(a.push({x:t,y:n,width:r}),!0),a.push(c)):(o||=(a.push({x:t,y:n,width:r}),!0),l>i&&a.push({x:i,y:c.y,width:l-i}))}o||a.push({x:t,y:n,width:r}),e.length=0;for(let t=0;t<a.length;t++){let n=a[t],r=e[e.length-1];r&&r.y===n.y&&r.x+r.width===n.x?r.width+=n.width:e.push(n)}}function fd(e,t,n,r,i){let a=1/0,o=0,s=-1;for(let c=0;c<e.length;c++){let l=ud(e,c,t,r);l>=0&&l+n<=i&&l<a&&(a=l,o=e[c].x,s=c)}return s===-1?null:(dd(e,o,a+n,t),{x:o,y:a})}var pd=class{get width(){return this.renderTarget.width}get height(){return this.renderTarget.height}get pageCount(){return this.renderTarget.depth}get texture(){return this.renderTarget.texture}constructor(e={},t=``){this.renderTarget=new sn(1,1,{depthBuffer:!1,depth:1,...e}),this.texture.isArrayTexture=!0,this.textureInfo=new S(new Uint32Array(4),1,1,de,pt),this.textureInfoNode=A(this.textureInfo),this.sampleTexel=Ec(this.textureInfoNode,A(this.texture),`sample${t}Texel`),this.getTextureSize=Tc(this.textureInfoNode,`get${t}TextureSize`),this.hashes=[],this.placements=[],this.quadMesh=new o(new hn),this.quadMesh.material.blending=0,this.srgbMap=A(new Gt),this.srgbQuadMesh=new o(new p),this.srgbQuadMesh.material.blending=0,this.srgbQuadMesh.material.colorNode=i(Vt(this.srgbMap.rgb),this.srgbMap.a)}setTextures(e,t){let n=t.map((e,t)=>t);if(n.sort((e,n)=>t[e].source.uuid<t[n].source.uuid?-1:1),t=n.map(e=>t[e]),this._hashesMatch(t)){this._buildCallerTextureInfo(n);return}let r=t.reduce((e,t)=>Math.max(e,t.width,t.height),1);r=Math.min(e.backend.device.limits.maxTextureDimension2D,r);let i=r,a=r,{renderTarget:o}=this,{placements:s,pageCount:c}=this._packTextures(t,i,a);o.setSize(i,a,c),this.texture.isArrayTexture=!0,this._renderTextures(e,t,s),this.placements=s;let l=Array(t.length);for(let e=0,n=t.length;e<n;e++){let n=od(t[e]);l[e]=n}this.hashes=l,this._buildCallerTextureInfo(n)}_buildCallerTextureInfo(e){let t=Array(e.length);for(let n=0,r=e.length;n<r;n++)t[e[n]]=this.placements[n];this._buildTextureInfo(t)}dispose(){this.renderTarget.dispose(),this.textureInfo.dispose(),this.quadMesh.material.dispose(),this.srgbQuadMesh.material.dispose()}_hashesMatch(e){let t=this.hashes;if(t.length!==e.length)return!1;for(let n=0,r=e.length;n<r;n++)if(t[n]!==od(e[n]))return!1;return!0}_packTextures(e,t,n){let r=[];for(let i=0,a=e.length;i<a;i++){let a=e[i];r.push({index:i,w:Math.min(a.width,t),h:Math.min(a.height,n)})}let i=r.sort((e,t)=>t.h-e.h),a=Array(e.length),o=[];for(let e=0,r=i.length;e<r;e++){let r=i[e],s=null,c=-1;for(let e=0;e<o.length;e++)if(s=fd(o[e],r.w,r.h,t,n),s){c=e;break}if(!s){let e=[{x:0,y:0,width:t}];s=fd(e,r.w,r.h,t,n),o.push(e),c=o.length-1}a[r.index]={x:s.x,y:s.y,w:r.w,h:r.h,page:c}}return{placements:a,pageCount:Math.max(o.length,1)}}_buildTextureInfo(e){let t=Math.max(e.length,1);this.textureInfo.image.width!==t&&(this.textureInfo.dispose(),this.textureInfo=new S(new Uint32Array(t*4),t,1,de,pt),this.textureInfoNode.value=this.textureInfo);let n=this.textureInfo,{data:r}=n.image;for(let t=0,n=e.length;t<n;t++){let{x:n,y:i,w:a,h:o,page:s}=e[t];r[t*4+0]=n&65535|(i&65535)<<16,r[t*4+1]=a&65535|(o&65535)<<16,r[t*4+2]=s&65535}n.needsUpdate=!0}_renderTextures(e,t,n){let{quadMesh:r,srgbQuadMesh:i,srgbMap:a,renderTarget:o,width:s,height:c}=this,l=e.getRenderTarget(),u=e.toneMapping,d=e.autoClear,f=e.getScissorTest(),p=e.getClearAlpha();e.getClearColor(cd),e.toneMapping=0,e.autoClear=!1,e.setScissorTest(!0),e.setClearColor(0,0);for(let t=0,n=o.depth;t<n;t++)o.viewport.set(0,0,s,c),o.scissor.set(0,0,s,c),e.setRenderTarget(o,t),e.clear();for(let s=0,c=t.length;s<c;s++){let{x:c,y:l,w:u,h:d,page:f}=n[s],p=t[s];if(o.viewport.set(c,l,u,d),o.scissor.set(c,l,u,d),e.setRenderTarget(o,f),p.isRenderTargetTexture){let t=p.matrixAutoUpdate,n=p.channel;ld.copy(p.matrix),p.matrix.identity(),p.matrixAutoUpdate=!1,p.channel=0,p.colorSpace===`srgb`?(a.value=p,i.render(e)):(r.material.map=p,r.render(e)),p.matrixAutoUpdate=t,p.matrix.copy(ld),p.channel=n}else{let t=p.clone();t.matrixAutoUpdate=!1,t.matrix.identity(),t.channel=0,t.colorSpace===`srgb`&&(t.colorSpace=``),r.material.map=t,r.render(e),t.dispose()}}o.viewport.set(0,0,s,c),o.scissor.set(0,0,s,c),r.material.map=null,a.value=null,e.setClearColor(cd,p),e.setScissorTest(f),e.autoClear=d,e.setRenderTarget(l),e.toneMapping=u}},md=s`
	fn readCdf( cdf: texture_2d<f32>, i: u32 ) -> f32 {

		let width = textureDimensions( cdf ).x;
		return textureLoad( cdf, vec2u( i % width, i / width ), 0 ).r;

	}
`,hd=s`
	fn searchCdf( cdf: texture_2d<f32>, r: f32, offset: u32, count: u32, fraction: ptr<function, f32> ) -> u32 {

		var lower = 0u;
		var upper = count - 1u;
		while ( lower < upper ) {

			let mid = ( lower + upper ) >> 1u;
			if ( ${md}( cdf, offset + mid + 1u ) <= r ) {

				lower = mid + 1u;

			} else {

				upper = mid;

			}

		}

		let start = ${md}( cdf, offset + lower );
		let end = ${md}( cdf, offset + lower + 1u );
		*fraction = select( 0.5, saturate( ( r - start ) / ( end - start ) ), end > start );
		return lower;

	}
`,gd=s`
	fn getEnvPatchRowStart( map: texture_2d<f32>, row: u32 ) -> f32 {

		let height = f32( textureDimensions( map ).y );
		return clamp( f32( row ) - 0.5, 0.0, height );

	}
`,_d=s`
	fn getEnvCornerWeight( map: texture_2d<f32>, x: u32, row: u32 ) -> f32 {

		let size = textureDimensions( map );
		let texel = vec2u( x % size.x, u32( clamp( i32( row ) - 1, 0, i32( size.y ) - 1 ) ) );
		let luminance = dot( textureLoad( map, texel, 0 ).rgb, vec3f( 0.2126, 0.7152, 0.0722 ) );
		return luminance * sin( ${mn} * ${gd}( map, row ) / f32( size.y ) );

	}
`,vd=s`
	fn getEnvPatchCorners( map: texture_2d<f32>, cell: vec2u ) -> vec4f {

		return vec4f(
			${_d}( map, cell.x, cell.y ),
			${_d}( map, cell.x + 1u, cell.y ),
			${_d}( map, cell.x, cell.y + 1u ),
			${_d}( map, cell.x + 1u, cell.y + 1u ),
		);

	}
`,yd=8192,bd=class extends se{constructor(){super(8,1),this.format=Qt,this.type=Ie,this.minFilter=ke,this.magFilter=ke,this.generateMipmaps=!1,this._mapNode=null,this._rowKernel=null,this._marginalKernel=null}generate(e,t){let{width:n,height:r}=t.image,i=r+2+(r+1)*(n+1)+1;this.setSize(Math.min(i,yd),Math.ceil(i/yd)),this._rowKernel===null&&this._initKernels(t),this._mapNode.value=t;let{_rowKernel:a,_marginalKernel:o}=this;e.compute(a.kernel,a.getDispatchSize(r+1)),e.compute(o.kernel,[1,1,1])}dispose(){super.dispose(),this._rowKernel?.dispose(),this._marginalKernel?.dispose(),this._rowKernel=null,this._marginalKernel=null}_initKernels(e){let t=A(e),n=st(this).toReadWrite(),r=s`
			fn readCdfEntry( i: u32 ) -> f32 {

				let width = textureDimensions( ${n} ).x;
				return textureLoad( ${n}, vec2u( i % width, i / width ) ).r;

			}
		`,i=s`
			fn writeCdfEntry( i: u32, value: f32 ) -> void {

				let width = textureDimensions( ${n} ).x;
				textureStore( ${n}, vec2u( i % width, i / width ), vec4f( value ) );

			}
		`,a=s`
			fn getPatchWeight( cell: vec2u ) -> f32 {

				let height = ${gd}( ${t}, cell.y + 1u ) - ${gd}( ${t}, cell.y );
				return height * dot( ${vd}( ${t}, cell ), vec4f( 0.25 ) );

			}
		`,o=s`
			fn compute( globalId: vec3u ) -> void {

				let size = textureDimensions( ${t} );
				let row = globalId.x;
				if ( row > size.y ) {

					return;

				}

				var total = 0.0;
				for ( var x = 0u; x < size.x; x ++ ) {

					total += ${a}( vec2u( x, row ) );

				}

				// an all black row is never picked, so its CDF is left at zero
				let rowStart = size.y + 2u + row * ( size.x + 1u );
				var sum = 0.0;
				${i}( rowStart, 0.0 );
				for ( var x = 0u; x < size.x; x ++ ) {

					sum += ${a}( vec2u( x, row ) );
					${i}( rowStart + x + 1u, select( 0.0, sum / total, total > 0.0 ) );

				}

				${i}( row + 1u, total );

			}
		`,c=s`
			fn compute( globalId: vec3u ) -> void {

				if ( globalId.x != 0u ) {

					return;

				}

				let size = textureDimensions( ${t} );
				var total = 0.0;
				for ( var y = 0u; y <= size.y; y ++ ) {

					total += ${r}( y + 1u );

				}

				var sum = 0.0;
				${i}( 0u, 0.0 );
				for ( var y = 0u; y <= size.y; y ++ ) {

					sum += ${r}( y + 1u );
					${i}( y + 1u, select( 0.0, sum / total, total > 0.0 ) );

				}

				${i}( size.y + 2u + ( size.y + 1u ) * ( size.x + 1u ), total );

			}
		`;this._mapNode=t,this._rowKernel=new X(o({globalId:j}),{workgroupSize:[64]}),this._marginalKernel=new X(c({globalId:j}),{workgroupSize:[1]})}},xd=class{constructor(){let e=new S(new Uint8Array(4),1,1);e.minFilter=Fe,e.magFilter=Fe,e.needsUpdate=!0,this.defaultMap=e,this.cdfTexture=new bd,this.mapNode=A(e),this.mapSampler=Et(this.mapNode),this.cdfTextureNode=A(this.cdfTexture).setName(`envCdf`),this.rotationNode=l(new ne),this.intensityNode=l(1),this._initFns()}updateFrom(e,t){this.mapNode.value=t,this.cdfTexture.generate(e,t)}dispose(){this.defaultMap.dispose(),this.cdfTexture.dispose()}_initFns(){let{mapNode:e,mapSampler:t,cdfTextureNode:n,rotationNode:r,intensityNode:i}=this;this.getTotalSum=s`
			fn getEnvTotalSum() -> f32 {

				let resolution = textureDimensions( ${e} );
				return ${md}( ${n}, resolution.y + 2u + ( resolution.y + 1u ) * ( resolution.x + 1u ) );

			}
		`;let a=s`
			${[N]}
			fn sampleEnvLinear( u: f32, a: f32, b: f32 ) -> f32 {

				let denominator = a + sqrt( mix( a * a, b * b, u ) );
				return select( u, min( u * ( a + b ) / denominator, ONE_MINUS_EPSILON ), denominator > 0.0 );

			}
		`,o=s`
			fn getEnvPatchPdf( corners: vec4f, local: vec2f, uv: vec2f ) -> f32 {

				// the bilinear weight over the total is the pdf over the map in texels
				let weight = mix( mix( corners.x, corners.y, local.x ), mix( corners.z, corners.w, local.x ), local.y );
				let total = ${this.getTotalSum}();
				let resolution = vec2f( textureDimensions( ${e} ) );

				// the equirect projection stretches the map by 1 / sin( theta ) over the sphere
				let sinTheta = sin( ${mn} * uv.y );
				let isValid = sinTheta > 0.0 && total > 0.0;
				return select( 0.0, weight * resolution.x * resolution.y / ( total * 2.0 * ${mn} * ${mn} * sinTheta ), isValid );

			}
		`;this.sampleColor=s`
			fn sampleEnv( direction: vec3f ) -> vec4f {

				let sampleDir = ${r} * direction;
				let mapUv = ${Ac}( sampleDir );
				let col = textureSampleLevel( ${e}, ${t}, mapUv, 0 );

				return vec4f( ${i} * col.rgb, col.a );

			}
		`,this.sampleDir=s`
			fn sampleEnvDir( r: vec2f ) -> ${qe} {

				var result: ${qe};

				// pick a patch: the marginal CDF picks its row and that row's CDF picks its column. Where each random
				// value falls between its two CDF entries is kept as a fraction, to place the sample within the patch
				let resolution = textureDimensions( ${e} );
				var rowFraction = 0.0;
				var columnFraction = 0.0;
				let row = ${hd}( ${n}, r.x, 0u, resolution.y + 1u, &rowFraction );
				let column = ${hd}( ${n}, r.y, resolution.y + 2u + row * ( resolution.x + 1u ), resolution.x, &columnFraction );
				let cell = vec2u( column, row );

				// place the sample within the patch in proportion to its bilinear weight, from 0 to 1 on each axis: its
				// height from the summed top and bottom corner weights, then its position across at that height
				let corners = ${vd}( ${e}, cell );
				var local: vec2f;
				local.y = ${a}( rowFraction, corners.x + corners.y, corners.z + corners.w );
				local.x = ${a}( columnFraction, mix( corners.x, corners.z, local.y ), mix( corners.y, corners.w, local.y ) );

				// the sample's position in texels. Patch column "column" starts at texel center "column", so the last
				// column wraps around the seam
				let position = vec2f(
					f32( column ) + 0.5 + local.x,
					mix( ${gd}( ${e}, row ), ${gd}( ${e}, row + 1u ), local.y ),
				);
				let uv = vec2f( fract( position.x / f32( resolution.x ) ), position.y / f32( resolution.y ) );

				let direction = ${Lc}( uv );
				let color = textureSampleLevel( ${e}, ${t}, uv, 0 ).rgb;

				result.direction = transpose( ${r} ) * direction;
				result.color = color * ${i};
				result.pdf = ${o}( corners, local, uv );

				return result;

			}
		`,this.getWeight=s`
			fn getEnvWeight() -> f32 {

				let resolution = textureDimensions( ${e} );
				return ${i} * ${mn} * ${mn} * ${this.getTotalSum}() / ( 2.0 * f32( resolution.x * resolution.y ) );

			}
		`,this.getDirPdf=s`
			fn getEnvDirPdf( direction: vec3f ) -> f32 {

				// the patch holding the direction, and where in it the direction falls from 0 to 1 on each axis. Patch
				// column "x" starts at texel center "x", so directions left of texel center 0 fall in the last column
				let rotatedDir = ${r} * direction;
				let mapUv = ${Ac}( rotatedDir );
				let resolution = textureDimensions( ${e} );
				let x = mapUv.x * f32( resolution.x ) - 0.5;
				let y = mapUv.y * f32( resolution.y );
				let column = u32( floor( x ) + f32( resolution.x ) ) % resolution.x;
				let row = min( u32( y + 0.5 ), resolution.y );
				let start = ${gd}( ${e}, row );
				let end = ${gd}( ${e}, row + 1u );
				let local = vec2f( x - floor( x ), saturate( ( y - start ) / ( end - start ) ) );

				return ${o}( ${vd}( ${e}, vec2u( column, row ) ), local, mapUv );

			}
		`}},Sd=8,Cd=6,wd=15,Td=65535,Ed=8,Dd=3,Od=4,kd=7,Ad=class extends fr{constructor(e,t){super(),this.triangleBounds=e,this.trianglePowers=t,this.primitiveBuffer=new Uint32Array(e.length/6).map((e,t)=>t),this.primitiveBufferStride=1,this.init({strategy:0,targetLeafSize:1,_strictLeafSize:1,maxDepth:1/0,verbose:!1})}getRootRanges(){return[{offset:0,count:this.primitiveBuffer.length}]}writePrimitiveBounds(e,t,n){for(let r=0;r<6;r++)t[n+r]=this.triangleBounds[e*6+r]}packNodesBuffer(){let{trianglePowers:e,primitiveBuffer:t}=this,n=this._roots[0],r=new Float32Array(n),i=new Uint32Array(n),a=new Uint16Array(n),o=r.length/Sd,s=new Float32Array(o*Ed),c=new Uint32Array(e.length);for(let n=o-1;n>=0;n--){let o=n*Sd,l=n*Ed;for(let e=0;e<3;e++)s[l+e]=r[o+e],s[l+Od+e]=r[o+3+e];if(a[o*2+wd]===Td){let r=t[i[o+Cd]];s[l+Dd]=e[r],s[l+kd]=-(r+1),c[r]=n}else{let e=n+1,t=n+i[o+Cd],r=s[e*Ed+Dd],a=s[t*Ed+Dd];s[l+Dd]=r+a,s[l+kd]=t}}return{nodesBuffer:s,leafNodeIndices:c}}},jd=8192,Md=class extends S{constructor(e,t,n,r){let i=e.length/t,a=Math.min(Math.max(i,1),jd),o=Math.max(Math.ceil(i/a),1),s=new e.constructor(a*o*t);s.set(e),super(s,a,o,n,r),this.minFilter=ke,this.magFilter=ke,this.generateMipmaps=!1,this.needsUpdate=!0}},Nd=1e-20,Pd=new M,Fd=class{constructor(){this.triangleCountNode=l(0,`uint`),this.lightTreeTextureNode=A(new Md(new Float32Array,4,le,Ie)).setName(`lightTree`),this.emissiveTrianglesTextureNode=A(new Md(new Uint32Array,4,de,pt)).setName(`emissiveTriangles`),this.firstTrianglesTextureNode=A(new Md(new Uint32Array,2,Mt,pt)).setName(`firstEmissiveTriangles`),this._initFns()}update(e){if(e.bvh===null)return;let t=e.getAllObjectInfo(),n=new Uint32Array(t.length*2),r=[],i=0;t.forEach(t=>{let{objectIndex:a,primitiveOffset:o,primitiveCount:s,visible:c}=t,l=e.shadingModel.getEmissiveLuminance(e.getMaterial(t));l>0&&c&&(n[a*2]=i+1,n[a*2+1]=o,r.push({objectIndex:a,luminance:l}),i+=s)});let a=new Uint32Array(i*4),o=new Float32Array(a.buffer),s=new Float32Array(i*6),c=new Float32Array(i),l=0;r.forEach(({objectIndex:t,luminance:n})=>{e.forEachTriangle(t,(e,r)=>{let i=e.getArea();a[l*4]=t,a[l*4+1]=r,o[l*4+3]=i,c[l]=i*n,Pd.makeEmpty().expandByPoint(e.a).expandByPoint(e.b).expandByPoint(e.c),Pd.min.toArray(s,l*6),Pd.max.toArray(s,l*6+3),l++})});let u=new Float32Array;if(i>0){let{nodesBuffer:e,leafNodeIndices:t}=new Ad(s,c).packNodesBuffer();t.forEach((e,t)=>a[t*4+2]=e),u=e}this.dispose(),this.triangleCountNode.value=i,this.lightTreeTextureNode.value=new Md(u,4,le,Ie),this.emissiveTrianglesTextureNode.value=new Md(a,4,de,pt),this.firstTrianglesTextureNode.value=new Md(n,2,Mt,pt)}dispose(){this.lightTreeTextureNode.value.dispose(),this.emissiveTrianglesTextureNode.value.dispose(),this.firstTrianglesTextureNode.value.dispose()}_initFns(){let{lightTreeTextureNode:e,emissiveTrianglesTextureNode:t,firstTrianglesTextureNode:n,triangleCountNode:r}=this,i=K(`bvhData.storage.objects`),a=q(`bvhData.fns.getTriangleIndices`),o=q(`bvhData.fns.getVertexPosition`),c=q(`shadingModel.fns.getHitEmission`),l=q(`shadingModel.fns.getHitOpacity`),u=s`
			fn readLightTreeNode( nodeIndex: u32 ) -> ${ot} {

				let firstTexel = ${Sc}( ${e}, nodeIndex * 2u );
				let secondTexel = ${Sc}( ${e}, nodeIndex * 2u + 1u );

				// negative for a leaf
				let childOrTriangle = secondTexel.w;

				var node: ${ot};
				node.boundsMin = firstTexel.xyz;
				node.power = firstTexel.w;
				node.boundsMax = secondTexel.xyz;
				node.isLeaf = childOrTriangle < 0.0;
				if ( node.isLeaf ) {

					node.emissiveTriangleIndex = u32( - childOrTriangle - 1.0 );

				} else {

					node.firstChildIndex = nodeIndex + 1u;
					node.secondChildIndex = u32( childOrTriangle );

				}

				return node;

			}
		`,d=s`
			fn readEmissiveTriangle( emissiveTriangleIndex: u32 ) -> ${Ut} {

				let texel = ${Cc}( ${t}, emissiveTriangleIndex );

				var triangle: ${Ut};
				triangle.objectIndex = texel.x;
				triangle.triangleIndex = texel.y;
				triangle.leafNodeIndex = texel.z;
				triangle.area = bitcast<f32>( texel.w );
				return triangle;

			}
		`,f=s`
			fn getEmissiveTriangleIndex( objectIndex: u32, triangleIndex: u32 ) -> i32 {

				let texel = vec2i( ${Cc}( ${n}, objectIndex ).xy );
				let firstEmissiveTriangleIndex = texel.x - 1;
				let firstTriangleIndex = texel.y;
				if ( firstEmissiveTriangleIndex < 0 ) {

					return - 1;

				}

				return firstEmissiveTriangleIndex + i32( triangleIndex ) - firstTriangleIndex;

			}
		`,p=s`
			fn getLightTreeNodeImportance( node: ${ot}, position: vec3f ) -> f32 {

				let toCenter = ( node.boundsMin + node.boundsMax ) * 0.5 - position;
				let boundsSize = node.boundsMax - node.boundsMin;
				let distSq = dot( toCenter, toCenter );
				let radiusSq = dot( boundsSize, boundsSize ) * 0.25;
				return node.power / max( max( distSq, radiusSq ), ${Nd} );

			}
		`,m=s`
			fn getFirstChildChance( firstChild: ${ot}, secondChild: ${ot}, position: vec3f ) -> f32 {

				let firstImportance = ${p}( firstChild, position );
				let secondImportance = ${p}( secondChild, position );
				let totalImportance = firstImportance + secondImportance;
				if ( totalImportance <= 0.0 ) {

					return - 1.0;

				}

				return firstImportance / totalImportance;

			}
		`;this.getWeight=s`
			fn getEmissiveWeight( position: vec3f ) -> f32 {

				if ( ${r} == 0u ) {

					return 0.0;

				}

				return ${p}( ${u}( 0u ), position );

			}
		`,this.sample=s`
			fn sampleEmissiveTriangle( position: vec3f, ruv: vec3f ) -> ${jt} {

				var lightRec: ${jt};

				// pick a leaf by walking down the tree, rescaling the random number to reuse it at each node
				var node = ${u}( 0u );
				var trianglePdf = 1.0;
				var random = ruv.x;
				while ( ! node.isLeaf ) {

					let firstChild = ${u}( node.firstChildIndex );
					let secondChild = ${u}( node.secondChildIndex );
					let firstChildChance = ${m}( firstChild, secondChild, position );
					if ( firstChildChance < 0.0 ) {

						return lightRec;

					}

					if ( random < firstChildChance ) {

						node = firstChild;
						trianglePdf *= firstChildChance;
						random = random / firstChildChance;

					} else {

						node = secondChild;
						trianglePdf *= 1.0 - firstChildChance;
						random = ( random - firstChildChance ) / ( 1.0 - firstChildChance );

					}

				}

				// get the triangle of the leaf
				let triangle = ${d}( node.emissiveTriangleIndex );
				let objectInfo = ${i}[ triangle.objectIndex ];
				let indices = ${a}( triangle.triangleIndex, objectInfo.indexOffset );
				let a = ${o}( indices.x, objectInfo.attributesOffset );
				let b = ${o}( indices.y, objectInfo.attributesOffset );
				let c = ${o}( indices.z, objectInfo.attributesOffset );
				let triangleNormal = normalize( ( transpose( objectInfo.inverseMatrixWorld ) * vec4f( cross( b - a, c - a ), 0.0 ) ).xyz );

				// pick a point uniformly over the triangle's area
				let sqrtRandom = sqrt( ruv.y );
				let barycoord = vec3f( 1.0 - sqrtRandom, ruv.z * sqrtRandom, ( 1.0 - ruv.z ) * sqrtRandom );
				let localPoint = barycoord.x * a + barycoord.y * b + barycoord.z * c;
				let lightPoint = ( objectInfo.matrixWorld * vec4f( localPoint, 1.0 ) ).xyz;

				let toPosition = position - lightPoint;
				let distSq = dot( toPosition, toPosition );
				let cosLight = dot( triangleNormal, toPosition ) * inverseSqrt( distSq );
				let side = select( - 1.0, 1.0, cosLight > 0.0 );

				// get the light emitted toward the position, scaled by the surface's opacity
				let opacity = ${l}( objectInfo.materialIndex, objectInfo.color.a, indices, objectInfo.attributesOffset, barycoord, side );
				let emission = opacity * ${c}(
					triangle.objectIndex, indices, barycoord, side, triangleNormal * side, toPosition * inverseSqrt( distSq ),
				);
				if ( triangle.area <= 0.0 || distSq <= 0.0 || cosLight == 0.0 || all( emission == vec3f( 0.0 ) ) ) {

					return lightRec;

				}

				${Vc}( &lightRec, position, lightPoint, triangleNormal );
				lightRec.emission = emission;
				lightRec.lightType = ${6};

				// convert the pdf from the triangle's area to solid angle
				lightRec.pdf = trianglePdf / triangle.area * distSq / abs( cosLight );
				return lightRec;

			}
		`,this.getPdf=s`
			fn getEmissiveTrianglePdf( position: vec3f, lightPoint: vec3f, triangleNormal: vec3f, objectIndex: u32, triangleIndex: u32 ) -> f32 {

				if ( ${r} == 0u ) {

					return 0.0;

				}

				let emissiveTriangleIndex = ${f}( objectIndex, triangleIndex );
				if ( emissiveTriangleIndex < 0 ) {

					return 0.0;

				}

				let triangle = ${d}( u32( emissiveTriangleIndex ) );
				let toPosition = position - lightPoint;
				let distSq = dot( toPosition, toPosition );
				let cosLight = abs( dot( triangleNormal, toPosition ) ) * inverseSqrt( distSq );
				if ( triangle.area <= 0.0 || distSq <= 0.0 || cosLight <= 0.0 ) {

					return 0.0;

				}

				// walk down the tree to the triangle's leaf. Nodes before the second child are under the first child
				var node = ${u}( 0u );
				var trianglePdf = 1.0;
				while ( ! node.isLeaf ) {

					let firstChild = ${u}( node.firstChildIndex );
					let secondChild = ${u}( node.secondChildIndex );
					let firstChildChance = ${m}( firstChild, secondChild, position );
					if ( firstChildChance < 0.0 ) {

						return 0.0;

					}

					if ( triangle.leafNodeIndex < node.secondChildIndex ) {

						node = firstChild;
						trianglePdf *= firstChildChance;

					} else {

						node = secondChild;
						trianglePdf *= 1.0 - firstChildChance;

					}

				}

				// convert the pdf from the triangle's area to solid angle
				return trianglePdf / triangle.area * distSq / cosLight;

			}
		`}};function Id(e){let t=0;if(e.byteLength!==0){let n=new Uint8Array(e);for(let r=0;r<e.byteLength;r++){let e=n[r];t=(t<<5)-t+e,t|=0}}return t}var Ld=6,Rd=11,zd=0,Bd=1,Vd=2,Hd=3,Ud=4,Wd=new T,Gd=new T,Kd=new E,qd=new u,Jd=new T,Yd=new T,Xd=new T(0,1,0),Zd=class{constructor(){let e=new S(new Float32Array(4),1,1);e.format=le,e.type=Ie,e.wrapS=He,e.wrapT=He,e.generateMipmaps=!1,e.minFilter=ke,e.magFilter=ke,this.tex=e,this.count=0}updateFrom(e,t=[]){let n=this.tex,r=Math.max(e.length*Ld,1),i=Math.ceil(Math.sqrt(r));n.image.width!==i&&(n.dispose(),n.image.data=new Float32Array(i*i*4),n.image.width=i,n.image.height=i);let a=n.image.data;for(let n=0,r=e.length;n<r;n++){let r=e[n],i=n*Ld*4,o=0;for(let e=0;e<24;e++)a[i+e]=0;r.getWorldPosition(Gd),a[i+o++]=Gd.x,a[i+o++]=Gd.y,a[i+o++]=Gd.z;let s=zd;if(r.isRectAreaLight&&r.isCircular?s=Bd:r.isSpotLight?s=Vd:r.isDirectionalLight||r.isSunLight?s=Hd:r.isPointLight&&(s=Ud),a[i+o++]=s,a[i+o++]=r.color.r,a[i+o++]=r.color.g,a[i+o++]=r.color.b,a[i+o++]=r.intensity,r.getWorldQuaternion(qd),r.isRectAreaLight)Wd.set(r.width,0,0).applyQuaternion(qd),a[i+o++]=Wd.x,a[i+o++]=Wd.y,a[i+o++]=Wd.z,o++,Gd.set(0,r.height,0).applyQuaternion(qd),a[i+o++]=Gd.x,a[i+o++]=Gd.y,a[i+o++]=Gd.z,a[i+o++]=Wd.cross(Gd).length()*(r.isCircular?Math.PI/4:1);else if(r.isSpotLight){let e=r.radius||0;Jd.setFromMatrixPosition(r.matrixWorld),Yd.setFromMatrixPosition(r.target.matrixWorld),Kd.lookAt(Jd,Yd,Xd),qd.setFromRotationMatrix(Kd),Wd.set(1,0,0).applyQuaternion(qd),a[i+o++]=Wd.x,a[i+o++]=Wd.y,a[i+o++]=Wd.z,o++,Gd.set(0,1,0).applyQuaternion(qd),a[i+o++]=Gd.x,a[i+o++]=Gd.y,a[i+o++]=Gd.z,a[i+o++]=Math.PI*e*e,a[i+o++]=e,a[i+o++]=r.decay,a[i+o++]=r.distance,a[i+o++]=Math.cos(r.angle),a[i+o++]=Math.cos(r.angle*(1-r.penumbra)),a[i+o++]=r.iesMap?t.indexOf(r.iesMap):-1}else if(r.isPointLight){let e=Wd.setFromMatrixPosition(r.matrixWorld);a[i+o++]=e.x,a[i+o++]=e.y,a[i+o++]=e.z,o++,o+=4,o+=1,a[i+o++]=r.decay,a[i+o++]=r.distance}else if(r.isDirectionalLight){let e=Wd.setFromMatrixPosition(r.matrixWorld),t=Gd.setFromMatrixPosition(r.target.matrixWorld);Yd.subVectors(e,t).normalize(),a[i+o++]=Yd.x,a[i+o++]=Yd.y,a[i+o++]=Yd.z,o++,o+=4,a[i+o++]=r.radius||0}else r.isSunLight&&(Yd.setFromMatrixPosition(r.matrixWorld).normalize(),a[i+o++]=Yd.x,a[i+o++]=Yd.y,a[i+o++]=Yd.z);a[i+Rd]=+!!r.visibleToCameraRays}this.count=e.length;let o=Id(a.buffer);return this.hash!==o&&(this.hash=o,n.needsUpdate=!0,!0)}},Qd=class extends Zd{constructor(){super(),this.envInfo=new xd,this.emissiveTriangles=new Fd,this.countNode=l(this.count,`uint`),this.buffer=new k(new Float32Array(2*xt.getLength()),xt.getLength()),this.bufferNode=P(this.buffer,xt).toReadOnly().setName(`lights`),this.iesAtlas=new pd({type:me},`Ies`),this._initFns()}updateFrom(e,t){let n=Array.from(new Set(t.map(e=>e.iesMap).filter(e=>e)));super.updateFrom(t,n),this.iesAtlas.setTextures(e,n);let r=xt.getLength(),i=this.count,a=Math.max(i,2);this.buffer.array.length!==a*r&&(this.buffer.dispose(),this.buffer=new k(new Float32Array(a*r),r),this.bufferNode.value=this.buffer);let o=this.tex.image.data;this.buffer.array.set(o.subarray(0,i*r));let s=new Int32Array(this.buffer.array.buffer);for(let e=0;e<i;e++){let t=e*r;s[t+3]=Math.round(o[t+3]),s[t+11]=Math.round(o[t+11]),s[t+21]=Math.round(o[t+21])}this.buffer.needsUpdate=!0,this.countNode.value=this.count}_initFns(){let{bufferNode:e,countNode:t,iesAtlas:n,envInfo:r,emissiveTriangles:i}=this;this.isLightVisibleToCamera=s`
			fn isLightVisibleToCamera( index: u32 ) -> bool {

				return ${e}[ index ].visibleToCameraRays != 0;

			}
		`,this.getLightWeight=s`
			fn getLightWeight( index: u32, position: vec3f ) -> f32 {

				let light = ${e}[ index ];
				let power = ${Ic}( light.color * light.intensity );
				if ( light.lightType == ${2} ) {

					// the most any point on the spot's disc lights the position. Ies profiles are not
					// evaluated here
					let nearest = ${Xc}( light, position );
					var attenuation = 1.0;
					if ( light.iesProfile < 0 ) {

						attenuation = ${Wc}( light.coneCos, light.penumbraCos, nearest.x );

					}

					return power * attenuation * ${Gc}( nearest.y, light.distance, light.decay );

				} else if ( light.lightType == ${4} ) {

					// the point light's world position is packed into the u slot
					let dist = length( light.u - position );
					return power * ${Gc}( dist, light.distance, light.decay );

				} else if ( light.lightType == ${3} ) {

					return power;

				} else {

					let toLight = light.position - position;
					let distSq = dot( toLight, toLight );
					if ( distSq == 0.0 ) {

						return 0.0;

					}

					// area lights only emit from their front face, and the distance is held above the size
					// of the light so positions on or near it do not dominate
					let normal = normalize( cross( light.u, light.v ) );
					let cosTheta = dot( toLight, normal ) * inverseSqrt( distSq );
					return power * light.area * max( cosTheta, 0.0 ) / max( distSq, light.area );

				}

			}
		`,this.getLightsWeight=s`
			fn getLightsWeight( position: vec3f ) -> f32 {

				var total = ${r.getWeight}();
				${Z(`EMISSIVE_TRIANGLES`)`total += ${i.getWeight}( position );`}
				for ( var i = 0u; i < ${t}; i ++ ) {

					total += ${this.getLightWeight}( i, position );

				}

				return total;

			}
		`,this.getEnvironmentPdf=s`
			fn getEnvironmentPdf( position: vec3f, direction: vec3f ) -> f32 {

				let envWeight = ${r.getWeight}();
				if ( envWeight <= 0.0 ) {

					return 0.0;

				}

				return ${r.getDirPdf}( direction ) * envWeight / ${this.getLightsWeight}( position );

			}
		`,this.selectLight=s`
			fn selectLight( position: vec3f, r: f32, selectionPdf: ptr<function, f32> ) -> u32 {

				let count = ${t};
				let envWeight = ${r.getWeight}();
				let totalWeight = ${this.getLightsWeight}( position );
				if ( totalWeight <= 0.0 ) {

					*selectionPdf = 0.0;
					return 0u;

				}

				let targetWeight = r * totalWeight;
				var accumulated = 0.0;

				// choose the emissive triangles
				${Z(`EMISSIVE_TRIANGLES`)`
					let emissiveWeight = ${i.getWeight}( position );
					if ( targetWeight < emissiveWeight ) {

						*selectionPdf = emissiveWeight / totalWeight;
						return count + 1u;

					}

					accumulated = emissiveWeight;
				`}

				var lastWeighted = 0u;
				var index = count;
				for ( var i = 0u; i < count; i ++ ) {

					let lightWeight = ${this.getLightWeight}( i, position );
					accumulated += lightWeight;
					if ( lightWeight > 0.0 ) {

						lastWeighted = i;

					}

					if ( targetWeight < accumulated ) {

						index = i;
						break;

					}

				}

				// rounding can carry the target past the last light when there is no environment
				if ( index == count && envWeight <= 0.0 ) {

					index = lastWeighted;

				}

				var weight = envWeight;
				if ( index < count ) {

					weight = ${this.getLightWeight}( index, position );

				}

				*selectionPdf = weight / totalWeight;
				return index;

			}
		`,this.randomLightSample=s`
			fn randomLightSample( lightIndex: u32, rayOrigin: vec3f, ruv: vec2f ) -> ${jt} {

				let light = ${e}[ lightIndex ];

				var result: ${jt};
				if ( light.lightType == ${2} ) {

					result = ${Yc}( light, rayOrigin, ruv );

					let spotNormal = normalize( cross( light.u, light.v ) );
					let cosTheta = dot( result.direction, spotNormal );
					var spotAttenuation: f32;
					if ( light.iesProfile >= 0 ) {

						// half a texel of the profile's tile in the atlas
						let texelInset = 0.5 / ${n.getTextureSize}( light.iesProfile );

						// tilt spans [ 0, 180 ]deg inset to the texel centers, twist covers [ 0, 359 ]deg and wraps
						let tiltAngle = mix( texelInset.x, 1.0 - texelInset.x, acos( cosTheta ) / PI );
						let twistAngle = ( atan2( dot( result.direction, light.v ), dot( result.direction, light.u ) ) + PI ) / ( 2.0 * PI ) + texelInset.y;
						let packedProfile = ( 1 << 25 ) | light.iesProfile;
						spotAttenuation = ${n.sampleTexel}( vec2f( tiltAngle, twistAngle ), packedProfile, 0.0 ).r;

					} else {

						spotAttenuation = ${Wc}( light.coneCos, light.penumbraCos, cosTheta );

					}

					result.emission *= spotAttenuation;

				} else if ( light.lightType == ${4} ) {

					// the point light's world position is packed into the u slot
					let lightRay = light.u - rayOrigin;
					let lightDist = length( lightRay );
					let cutoffDistance = light.distance;
					var distanceFalloff = 1.0 / max( pow( lightDist, light.decay ), 0.01 );
					if ( cutoffDistance > 0.0 ) {

						let window = clamp( 1.0 - pow( lightDist / cutoffDistance, 4.0 ), 0.0, 1.0 );
						distanceFalloff *= window * window;

					}

					${Vc}( &result, rayOrigin, light.u, lightRay );
					result.pdf = 1.0;
					result.emission = light.color * light.intensity * distanceFalloff;
					result.lightType = light.lightType;

				} else if ( light.lightType == ${3} ) {

					// the directional light's direction is packed into the u slot. A radius spreads it uniformly over a cone of
					// that angle, a disk in the sky, for soft shadows
					var direction = light.u;
					if ( light.radius > 0.0 ) {

						let cosTheta = 1.0 - ruv.x * ( 1.0 - cos( light.radius ) );
						let sinTheta = sqrt( max( 0.0, 1.0 - cosTheta * cosTheta ) );
						let phi = 2.0 * PI * ruv.y;
						direction = normalize( ${sc}( direction ) * vec3f( sinTheta * cos( phi ), sinTheta * sin( phi ), cosTheta ) );

					}

					result.dist = ${zc};
					result.direction = direction;
					result.pdf = 1.0;
					result.emission = light.color * light.intensity;
					result.lightType = light.lightType;

				} else {

					result = ${Jc}( light, rayOrigin, ruv );

				}

				return result;

			}
		`,this.sampleLight=s`
			fn sampleLight( position: vec3f, random: vec4f ) -> ${jt} {

				var lightRec: ${jt};
				var selectionPdf = 0.0;
				let lightIndex = ${this.selectLight}( position, random.x, &selectionPdf );
				if ( selectionPdf <= 0.0 ) {

					return lightRec;

				}

				let environmentIndex = ${t};
				${Z(`EMISSIVE_TRIANGLES`)`
					let emissiveTrianglesIndex = ${t} + 1u;
					if ( lightIndex == emissiveTrianglesIndex ) {

						lightRec = ${i.sample}( position, random.yzw );

					} else
				`}
				if ( lightIndex == environmentIndex ) {

					// the environment, sampled from its CDF, as a light of kind ENVIRONMENT
					let envSample = ${r.sampleDir}( random.zw );
					lightRec.direction = envSample.direction;
					lightRec.emission = envSample.color;
					lightRec.pdf = envSample.pdf;
					lightRec.dist = ${zc};
					lightRec.lightType = ${5};

				} else {

					lightRec = ${this.randomLightSample}( lightIndex, position, random.zw );

				}

				lightRec.pdf *= selectionPdf;
				return lightRec;

			}
		`,this.intersectLightAtIndex=s`
			fn intersectLightAtIndex( rayOrigin: vec3f, rayDirection: vec3f, index: u32, lightRec: ptr<function, ${jt}> ) -> bool {

				let light = ${e}[ index ];

				var u = light.u;
				var v = light.v;
				let normal = normalize( cross( u, v ) );

				// only front-facing area lights can be hit
				if ( dot( normal, rayDirection ) > 0.0 ) {

					u *= 1.0 / dot( u, u );
					v *= 1.0 / dot( v, v );

					var dist = - 1.0;
					if ( light.lightType == ${0} ) {

						dist = ${Kc}( light.position, normal, u, v, rayOrigin, rayDirection );

					} else if ( light.lightType == ${1} ) {

						dist = ${qc}( light.position, normal, u, v, rayOrigin, rayDirection );

					}

					if ( dist > 0.0 ) {

						let cosTheta = dot( rayDirection, normal );
						lightRec.dist = dist;
						lightRec.pdf = ( dist * dist ) / ( light.area * cosTheta );
						lightRec.emission = light.color * light.intensity;
						lightRec.direction = rayDirection;
						lightRec.lightType = light.lightType;
						return true;

					}

				}

				return false;

			}
		`,this.getDirectLight=s`
			fn getDirectLight(
				lightPdf: f32, lightEmission: vec3f, lightType: i32, evalColor: vec3f, evalPdf: f32,
				transmittance: vec3f, skippedOcclusion: f32, throughput: vec3f, bounce: u32, maxBounces: u32,
			) -> vec3f {

				let isMISWeighted = ${Uc}( lightType ) && bounce < maxBounces;
				let misWeight = select( 1.0, mix( ${Fc}( lightPdf, evalPdf ), 1.0, skippedOcclusion ), isMISWeighted );
				let directLight = throughput * lightEmission * transmittance * evalColor * misWeight / lightPdf;
				return ${yc}( directLight, bounce );

			}
		`,this.getLightHits=s`
			fn getLightHits(
				origin: vec3f, direction: vec3f, start: f32, end: f32,
				throughput: vec3f, scatterPdf: f32, isMISWeighted: bool, bounce: u32,
			) -> vec4f {

				// NEE's total weight at the ray's origin
				var lightTotalWeight = 0.0;
				if ( isMISWeighted ) {

					lightTotalWeight = ${this.getLightsWeight}( origin );

				}

				var light = vec3f( 0.0 );
				var didHit = false;
				for ( var i = 0u; i < ${t}; i ++ ) {

					if ( bounce == 0u && ! ${this.isLightVisibleToCamera}( i ) ) {

						continue;

					}

					var lightRec: ${jt};
					if ( ${this.intersectLightAtIndex}( origin, direction, i, &lightRec ) && lightRec.dist > start && lightRec.dist < end ) {

						var misWeight = 1.0;
						// nothing can be chosen by the light sampling where no light has any weight
						if ( isMISWeighted && lightTotalWeight > 0.0 ) {

							let selectionPdf = ${this.getLightWeight}( i, origin ) / lightTotalWeight;
							misWeight = ${Fc}( scatterPdf, lightRec.pdf * selectionPdf );

						}

						light += ${yc}( lightRec.emission * throughput * misWeight, bounce );
						didHit = true;

					}

				}

				return vec4f( light, select( 0.0, 1.0, didHit ) );

			}
		`,this.getEmissiveHitWeight=s`
			fn getEmissiveHitWeight(
				origin: vec3f, position: vec3f, normal: vec3f, objectIndex: u32, triangleIndex: u32, scatterPdf: f32,
			) -> f32 {

				${Z(`EMISSIVE_TRIANGLES`)`
					let trianglePdf = ${i.getPdf}( origin, position, normal, objectIndex, triangleIndex );
					if ( trianglePdf > 0.0 ) {

						let selectionPdf = ${i.getWeight}( origin ) / ${this.getLightsWeight}( origin );
						return ${Fc}( scatterPdf, trianglePdf * selectionPdf );

					}
				`}

				return 1.0;

			}
		`}dispose(){this.tex.dispose(),this.buffer.dispose(),this.iesAtlas.dispose(),this.envInfo.dispose(),this.emissiveTriangles.dispose()}},$d=class{get map(){return this.mapNode.value}set map(e){this.mapNode.value=e}get blur(){return this.blurNode.value}set blur(e){this.blurNode.value=e}get rotation(){return this.rotationNode.value}get intensity(){return this.intensityNode.value}set intensity(e){this.intensityNode.value=e}constructor(){let e=new S(new Uint8Array([0,0,0,255]),1,1,le);e.minFilter=Fe,e.magFilter=Fe,e.wrapS=d,e.wrapT=d,e.generateMipmaps=!1,e.needsUpdate=!0,this.mapNode=A(e),this.mapSampler=Et(this.mapNode),this.blurNode=l(0),this.rotationNode=l(new E),this.intensityNode=l(1),this._initFns()}dispose(){this.map.dispose()}_initFns(){let{mapNode:e,mapSampler:t,blurNode:n,rotationNode:r,intensityNode:i}=this;this.sampleColor=s`
			fn sampleBackground( direction: vec3f, uv: vec2f ) -> vec4f {

				let rotatedDir = ( ${r} * vec4f( direction, 0.0 ) ).xyz;
				let offsetDir = ${jc}( rotatedDir, uv ) * 0.5 * ${n};
				let sampleDir = normalize( rotatedDir + offsetDir );

				let mapUv = ${Ac}( sampleDir );
				let col = textureSampleLevel( ${e}, ${t}, mapUv, 0 );

				return vec4f( ${i} * col.rgb, col.a );

			}
		`}},ef=Math.PI,tf=te(([e])=>{let t=e.x.sub(.5),n=wt(1).sub(e.y),r=t.mul(2*ef),i=n.mul(ef),a=Rt(i);return ht(a.mul(ze(r)),ze(i),a.mul(Rt(r)))}),nf=class{constructor(e){this.renderer=e,this._blur=l(0),this._pmremNode=It(null,tf(Ce()),this._blur);let t=new ve;t.colorNode=this._pmremNode,t.toneMapped=!1,this.quad=new o(t),this.renderTarget=new sn(1,1,{type:Ie,format:le,depthBuffer:!1})}dispose(){this._pmremNode.value=null,this._pmremNode.dispose(),this.quad.material.dispose(),this.renderTarget.dispose()}async generate(e,t=0,n=null,r=null){let{renderTarget:i,quad:a,renderer:o}=this,s=e.clone();n??=s.image.width,r??=s.image.height,i.setSize(n,r),i.texture.colorSpace=s.colorSpace,this._pmremNode.value=s,this._blur.value=t;let c=o.getRenderTarget();o.setRenderTarget(i),a.render(o),o.setRenderTarget(c);let l=await o.readRenderTargetPixelsAsync(i,0,0,n,r),u=new Uint16Array(n*r*4);for(let e=0,t=u.length;e<t;e++)u[e]=Ft.toHalfFloat(l[e]);let d=new S(u,n,r,le,me);return d.minFilter=s.minFilter,d.magFilter=s.magFilter,d.wrapS=s.wrapS,d.wrapT=s.wrapT,d.mapping=303,d.colorSpace=s.colorSpace,d.needsUpdate=!0,this._pmremNode.value=null,s.dispose(),d}},rf=class extends ve{constructor(){super(),this.envMapNode=At(null,tf(Ce())),this.colorNode=this.envMapNode,this.toneMapped=!1,this.depthWrite=!1,this.depthTest=!1}},af=class{constructor(e){this._renderer=e,this._quad=new o(new rf)}generate(e,t=null,n=null){if(!e.isCubeTexture)throw Error(`CubeToEquirectMaterial: Source can only be cube textures.`);let r=e.images[0],i=this._renderer,a=this._quad;t===null&&(t=4*r.height),n===null&&(n=2*r.height);let o=new sn(t,n,{type:Ie,colorSpace:r.colorSpace,depthBuffer:!1});a.material.envMapNode.value=e;let s=i.getRenderTarget(),c=i.autoClear;i.autoClear=!0,i.setRenderTarget(o),a.render(i),i.setRenderTarget(s),i.autoClear=c;let l=o.texture;return l.minFilter=un,l.magFilter=Fe,l.wrapS=d,l.wrapT=d,l.mapping=303,o}dispose(){this._quad.material.dispose()}};function of(e){let t=new Uint16Array(e.length);for(let n=0,r=e.length;n<r;++n)t[n]=Ft.toHalfFloat(e[n]);return t}var sf=class{constructor(e){this.onStop=e,this._called=!1,this._frame=null,this._check=()=>{if(!this._called){this._frame=null,this.onStop();return}this._called=!1,this._frame=requestAnimationFrame(this._check)}}markCalled(){this._called=!0,this._frame===null&&typeof requestAnimationFrame<`u`&&(this._frame=requestAnimationFrame(this._check))}dispose(){this._frame!==null&&(cancelAnimationFrame(this._frame),this._frame=null)}},cf=new oe,lf=new E,uf=new E,df=new E,ff=new Xt,pf=new U,mf=new ne,hf=new T,gf=new T(0,0,1),_f=new it,vf={matrixWorld:lf,material:new hn({side:2})},yf=32,bf=35,xf=36,Sf=40,Cf=new w({matrixWorld:`mat4x4f`,inverseMatrixWorld:`mat4x4f`,visible:`uint`,indexOffset:`uint`,attributesOffset:`uint`,materialIndex:`uint`,visibleToShadowRays:`uint`,_alignment0:`uint`,_alignment1:`uint`,_alignment2:`uint`,color:`vec4f`},`PathTracerObjectRecord`);function wf(e,t){if(e.isBatchedMesh&&!e.getVisibleAt(t))return!1;for(let t=e;t;t=t.parent)if(t.visible===!1)return!1;return!0}function Tf(e){let t=new Map;e.forEach(e=>e.traverse(e=>{let n=e.geometry?.index;if(n){let r=t.get(n.array)||new Set;r.add(e.geometry),t.set(n.array,r)}}));let n=new Set;return t.forEach(e=>{e.size>1&&e.forEach(e=>n.add(e))}),n}function Ef(e){let t=new qt;return t.attributes=e.attributes,t.morphAttributes=e.morphAttributes,t.morphTargetsRelative=e.morphTargetsRelative,t.groups=e.groups,e.index&&(t.index=e.index.clone()),t}var Df=new w({indices:`vec4u`,normal:`vec3f`,didHit:`bool`,barycoord:`vec3f`,objectIndex:`uint`,fogDepth:`vec3f`,side:`float`,dist:`float`,skippedOcclusion:`float`,occlusion:`float`},`PathTracerIntersectionResult`),Of=new w({didHit:`bool`,materialIndex:`uint`,dist:`float`,side:`float`,minDist:`float`},`VolumeHit`),kf=class extends Ao{constructor(e,t,n={}){super(e,{attributes:{position:`vec3f`,normal:`oct16`,tangent:`oct16`},...n}),this.shadingModel=t,this.structs.objectRecord=Cf,this.bvhMap=new Map,this.sharedIndexGeometries=new Set}boxIntersectsMesh(e,t,n){let r=this.bvh.bvhMap.get(n)||[];for(let i=0;i<r.length;i++){let a=r[i];if(!a)continue;if(lf.copy(n.matrixWorld),(n.isInstancedMesh||n.isBatchedMesh)&&n.getMatrixAt(i,lf).premultiply(n.matrixWorld),uf.copy(lf).invert().multiply(t),pf.set(e.min,e.max,uf),pf.needsUpdate=!0,a.shapecast({intersectsBounds:e=>pf.intersectsBox(e),intersectsTriangle:e=>pf.intersectsTriangle(e)}))return!0;e.getCenter(hf).applyMatrix4(t),_f.set(hf,gf),_f.firstHitOnly=!0;let o=a.raycastObject3D(vf,_f)[0];if(o&&(mf.getNormalMatrix(lf),o.face.normal.applyMatrix3(mf).dot(gf)>0))return!0}return!1}updateUvAttributesFromScene(){let{attributes:e}=this,t=new Set([`color`]);delete e.color;for(let n=0;n<8;n++){let r=n===0?`uv`:`uv`+n;delete e[r],t.add(r)}this.getRootObject().traverse(n=>{if(n.geometry)for(let r in n.geometry.attributes)t.has(r)&&(r===`color`?e[r]=`4x16float`:/^uv/.test(r)?e[r]=`vec2f`:e[r]=`vec4f`)})}updateUvSampleFunction(){let{structs:e,fns:t}=this,n=[],r=null;e.attributes.membersLayout.forEach(({name:e})=>{if(/^uv/.test(e)){let t=e===`uv`?0:Number(e.replace(/^uv/,``));n.push(`
					case ${t}u: {

						return vertexData.${e}.xy;

					}
				`),r===null&&(r=`vertexData.${e}.xy`)}}),t.getUvFromChannel=s`
			fn getUvFromChannel( vertexData: ${e.attributes}, packed: i32 ) -> vec2f {

				// the uv channel is packed into bits 22-24 of the "*Map" descriptor
				let channel = u32( ( packed >> 22 ) & 0x7 );
				switch ( channel ) {

					${n.join(`
`)}
					default: {

						return ${r??`vec2f( 0.0 )`};

					}

				}

			}
		`}updateColorSampleFn(){let{structs:e,fns:t}=this;t.getColor=e.attributes.membersLayout.find(({name:e})=>e===`color`)?s`
				fn getColor( vertexData: ${e.attributes} ) -> vec4f {

					return vertexData.color;

				}
			`:s`
				fn getColor( vertexData: ${e.attributes} ) -> vec4f {

					return vec4f( 1.0 );

				}
			`}useTransparencyRaycastFn(){let{storage:e,fns:t}=this,n=q(`shadingModel.fns.getHitOpacity`),r=q(`shadingModel.fns.getHitTransmission`),i=q(`shadingModel.fns.getMaterialMedium`),a=be().toVar(`bvh_objectIndex`),o=wt(1).toVar(`bvh_rayScalar`),c=s`
			fn rayBoundsDistance( ray: ${J}, bounds: ${Oa} ) -> f32 {

				let boundsMin = vec3( bounds.min[0], bounds.min[1], bounds.min[2] );
				let boundsMax = vec3( bounds.max[0], bounds.max[1], bounds.max[2] );

				// avoid 0 * infinity for rays parallel to a slab and on its boundary, as in three-mesh-bvh
				let parallel = ray.direction == vec3f( 0.0 );
				if ( any( parallel & ( ( ray.origin < boundsMin ) | ( ray.origin > boundsMax ) ) ) ) {

					return - 1.0;

				}

				let invDir = 1.0 / select( ray.direction, vec3f( 1.0 ), parallel );
				let tMinPlane = ( boundsMin - ray.origin ) * invDir;
				let tMaxPlane = ( boundsMax - ray.origin ) * invDir;

				// parallel axes never limit the slab interval
				const FLT_MAX = 3.402823e38;
				let tMinHit = select( min( tMinPlane, tMaxPlane ), vec3f( - FLT_MAX ), parallel );
				let tMaxHit = select( max( tMinPlane, tMaxPlane ), vec3f( FLT_MAX ), parallel );

				let t0 = max( max( tMinHit.x, tMinHit.y ), tMinHit.z );
				let t1 = min( min( tMaxHit.x, tMaxHit.y ), tMaxHit.z );

				let dist = max( t0, 0.0 );
				if ( t1 < dist ) {

					return - 1.0;

				}

				return dist * ${o};

			}
		`,l={shapeStruct:J,resultStruct:Df,boundsOrderFn:s`
				fn getBoundsOrder( ray: ${J}, splitAxis: u32, node: ${ka} ) -> bool {

					return ray.direction[ splitAxis ] >= 0.0;

				}
			`,intersectsBoundsFn:s`
				fn rayIntersectsBounds( ray: ${J}, bounds: ${Oa}, result: ptr<function, ${Df}> ) -> u32 {

					let dist = ${c}( ray, bounds );
					if ( dist < 0.0 ) {

						return 0u;

					} else if ( ray.maxDist > 0.0 && dist >= ray.maxDist ) {

						return 0u;

					} else if ( result.didHit && dist >= result.dist ) {

						return 0u;

					} else {

						return 1u;

					}

				}

			`,transformShapeFn:s`
				fn transformRay( ray: ptr<function, ${J}>, objectIndex: u32 ) -> bool {

					let toLocal = ${e.objects}[ objectIndex ].inverseMatrixWorld;
					ray.origin = ( toLocal * vec4f( ray.origin, 1.0 ) ).xyz;
					ray.direction = ( toLocal * vec4f( ray.direction, 0.0 ) ).xyz;

					let len = length( ray.direction );
					ray.direction /= len;
					${o} = 1.0 / len;
					${a} = objectIndex;
					return true;

				}
			`,transformResultFn:s`
				fn transformResult( hit: ptr<function, ${Df}>, objectIndex: u32 ) -> void {

					let toLocal = ${e.objects}[ objectIndex ].inverseMatrixWorld;
					hit.normal = normalize( ( transpose( toLocal ) * vec4f( hit.normal, 0.0 ) ).xyz );
					hit.objectIndex = objectIndex;

				}
			`,resetShapeFn:s`
				fn resetRayScalar( objectIndex: u32 ) -> void {

					${o} = 1.0;

				}
			`};t.raycastFirstHit=this.getShapecastFn({...l,name:`raycastFirstHit`,intersectRangeFn:s`
				fn intersectRange( ray: ${J}, offset: u32, count: u32, indexOffset: u32, attributesOffset: u32, result: ptr<function, ${Df}> ) -> u32 {

					var didHit = false;
					for ( var ti = offset; ti < offset + count; ti = ti + 1u ) {

						let indices = ${t.getTriangleIndices}( ti, indexOffset );
						let a = ${t.getVertexPosition}( indices.x, attributesOffset );
						let b = ${t.getVertexPosition}( indices.y, attributesOffset );
						let c = ${t.getVertexPosition}( indices.z, attributesOffset );

						var triResult = ${no}( ray, a, b, c, 0.0 );
						triResult.dist *= ${o};
						if ( triResult.didHit && ( ray.maxDist <= 0.0 || triResult.dist < ray.maxDist ) && ( ! result.didHit || triResult.dist < result.dist ) ) {

							// partial opacity is resolved at surface processing, but faces on the side the material
							// doesn't render, fully transparent and alpha tested surfaces are skipped here
							let object = ${e.objects}[ ${a} ];
							let opacity = ${n}( object.materialIndex, object.color.a, indices, attributesOffset, triResult.barycoord, triResult.side );
							if ( opacity <= 0.0 ) {

								continue;

							}

							result.didHit = true;
							result.dist = triResult.dist;
							result.normal = triResult.normal;
							result.side = triResult.side;
							result.barycoord = triResult.barycoord;
							result.indices = vec4u( indices, ti );

							didHit = true;

						}

					}

					return select( ${0}u, ${1}u, didHit );

				}
			`}),t.raycastShadow=this.getShapecastFn({...l,name:`raycastShadow`,intersectRangeFn:s`
				fn intersectShadowRange( ray: ${J}, offset: u32, count: u32, indexOffset: u32, attributesOffset: u32, result: ptr<function, ${Df}> ) -> u32 {

					for ( var ti = offset; ti < offset + count; ti = ti + 1u ) {

						let indices = ${t.getTriangleIndices}( ti, indexOffset );
						let a = ${t.getVertexPosition}( indices.x, attributesOffset );
						let b = ${t.getVertexPosition}( indices.y, attributesOffset );
						let c = ${t.getVertexPosition}( indices.z, attributesOffset );

						var triResult = ${no}( ray, a, b, c, 0.0 );
						triResult.dist *= ${o};
						if ( triResult.didHit && ( ray.maxDist <= 0.0 || triResult.dist < ray.maxDist ) ) {

							let object = ${e.objects}[ ${a} ];

							// pass fog volume boundaries, in any order: entering adds the fog's optical depth back from
							// the fog shadow distance, and leaving takes it away
							${Z(`FOG`)`
								let medium = ${i}( object.materialIndex );
								if ( medium.fogVolume ) {

									let depth = medium.extinction * ( ${Sl}( ray.maxDist ) - triResult.dist );
									result.fogDepth += select( - depth, depth, triResult.side > 0.0 );
									continue;

								}
							`}

							// faces on either side block the light, past fully transparent and alpha tested surfaces
							let opacity = ${n}( object.materialIndex, object.color.a, indices, attributesOffset, triResult.barycoord, 0.0 );
							if ( opacity <= 0.0 ) {

								continue;

							}

							// skip the objects not visible to shadow rays. Record the share of bsdf rays this face
							// would stop on the side the material renders: all of them if it's opaque, its opacity if
							// it's partially transparent, less the share it transmits, which bsdf rays pass
							if ( object.visibleToShadowRays == 0u ) {

								let sideOpacity = ${n}( object.materialIndex, object.color.a, indices, attributesOffset, triResult.barycoord, triResult.side );
								let transmission = ${r}( object.materialIndex, indices, attributesOffset, triResult.barycoord );
								result.skippedOcclusion += ( 1.0 - result.skippedOcclusion ) * sideOpacity * ( 1.0 - transmission );
								continue;

							}

							// pass partially transparent surfaces, each blocking its opacity's share of the light still
							// getting through, just as bsdf rays pass them by chance
							if ( opacity < 1.0 ) {

								result.occlusion += ( 1.0 - result.occlusion ) * opacity;
								continue;

							}

							// the first opaque hit ends the whole traversal
							result.didHit = true;
							return ${3}u;

						}

					}

					return ${0}u;

				}
			`}),t.raycastVolumeHit=this.getShapecastFn({name:`raycastVolumeHit`,shapeStruct:J,resultStruct:Of,boundsOrderFn:l.boundsOrderFn,intersectsBoundsFn:s`
				fn volumeRayIntersectsBounds( ray: ${J}, bounds: ${Oa}, result: ptr<function, ${Of}> ) -> u32 {

					let dist = ${c}( ray, bounds );
					if ( dist < 0.0 || ( result.didHit && dist >= result.dist ) ) {

						return 0u;

					}

					return 1u;

				}
			`,intersectRangeFn:s`
				fn intersectVolumeRange( ray: ${J}, offset: u32, count: u32, indexOffset: u32, attributesOffset: u32, result: ptr<function, ${Of}> ) -> u32 {

					let object = ${e.objects}[ ${a} ];

					var didHit = false;
					for ( var ti = offset; ti < offset + count; ti = ti + 1u ) {

						let indices = ${t.getTriangleIndices}( ti, indexOffset );
						let a = ${t.getVertexPosition}( indices.x, attributesOffset );
						let b = ${t.getVertexPosition}( indices.y, attributesOffset );
						let c = ${t.getVertexPosition}( indices.z, attributesOffset );

						var triResult = ${no}( ray, a, b, c, 0.0 );
						triResult.dist *= ${o};
						if ( ! triResult.didHit || triResult.dist <= result.minDist || ( result.didHit && triResult.dist >= result.dist ) ) {

							continue;

						}

						// fully transparent and alpha tested surfaces on either side are passed
						let opacity = ${n}( object.materialIndex, object.color.a, indices, attributesOffset, triResult.barycoord, 0.0 );
						if ( opacity <= 0.0 ) {

							continue;

						}

						result.didHit = true;
						result.materialIndex = object.materialIndex;
						result.dist = triResult.dist;
						result.side = triResult.side;

						didHit = true;

					}

					return select( ${0}u, ${1}u, didHit );

				}
			`,transformShapeFn:s`
				fn transformVolumeRay( ray: ptr<function, ${J}>, objectIndex: u32 ) -> bool {

					let isVolume = ${i}( ${e.objects}[ objectIndex ].materialIndex ).volume;
					return isVolume && ${l.transformShapeFn}( ray, objectIndex );

				}
			`,resetShapeFn:l.resetShapeFn})}async update(){this.updateUvAttributesFromScene(),this.sharedIndexGeometries=Tf(this.objects);let{bvh:e}=this;await super.update(),this.bvh!==e&&(this.updateUvSampleFunction(),this.updateColorSampleFn(),this.bvhMap.clear(),this.useTransparencyRaycastFn())}updateTransforms(){this.bvh!==null&&super.updateTransforms()}setShadingModel(e){this.shadingModel=e,this.updateMaterialIndices()}updateMaterialIndices(){let e=this.storage.objects.proxyNode;e!==null&&(this.getAllObjectInfo().forEach(t=>{this.writeMaterialData(t,t.objectIndex,e.value.array.buffer)}),e.value.needsUpdate=!0)}getMaterial({object:e,group:t}){let{material:n,geometry:r}=e;return Array.isArray(n)?n[r.groups[t].materialIndex]:n}_getObjectInfoAt(e){let t=this.storage.objects.proxyNode.value.array;return{...super._getObjectInfoAt(e),visible:t[e*Cf.getLength()+yf]!==0}}forEachTriangle(e,t){let{storage:n,attributeLayout:r}=this,{indexOffset:i,attributesOffset:a,primitiveOffset:o,primitiveCount:s}=this._getObjectInfoAt(e),c=n.geometry.proxyNode.value.array,l=new Float32Array(c.buffer,c.byteOffset,c.length),u=n.objects.proxyNode.value.array;df.fromArray(new Float32Array(u.buffer,u.byteOffset,u.length),e*Cf.getLength());let{stride:d,members:f}=r,p=a+f.find(({name:e})=>e===`position`).offset,{a:m,b:h,c:g}=ff;for(let e=o;e<o+s;e++){let n=i+e*3;m.fromArray(l,p+c[n]*d).applyMatrix4(df),h.fromArray(l,p+c[n+1]*d).applyMatrix4(df),g.fromArray(l,p+c[n+2]*d).applyMatrix4(df),t(ff,e)}}writeMaterialData(e,t,n){let{shadingModel:r}=this,{object:i,instanceId:a}=e,o=t*Cf.getLength(),s=new Uint32Array(n),c=r.getMaterialIndex(this.getMaterial(e));s[o+yf]=c!==-1&&wf(i,a)?1:0,s[o+bf]=c,i.isInstancedMesh&&i.instanceColor?(i.getColorAt(a,cf),cf.w=1):i.isBatchedMesh&&i._colorsTexture?i.getColorAt(a,cf):cf.setScalar(1),cf.toArray(new Float32Array(n),o+Sf)}writeObjectRecord(e,t,n,r){super.writeObjectRecord(e,t,n,r),this.writeMaterialData(e,n,r);let i=new Uint32Array(r);i[n*Cf.getLength()+xf]=e.object.visibleToShadowRays===!1?0:1}getBVH(e,t,n){let{bvhMap:r,sharedIndexGeometries:i}=this,{geometry:a}=e,o=e.isSkinnedMesh||!!e.morphTargetInfluences;if(o?!e.boundsTree:i.has(a)){let t=o?e:a;if(!r.has(t)){let n=Ef(a),i;if(o){let t=e.isSkinnedMesh?new Ee:new ye;t.copy(e,!1),t.geometry=n,i=new Sa(t,{strategy:2,targetLeafSize:5})}else i=new ia(n,{strategy:2,targetLeafSize:5});r.set(t,{bvh:i,range:{start:0,count:n.index.count,vertexStart:0,vertexCount:n.attributes.position.count}})}let i=r.get(t);return Object.assign(n,i.range),i.bvh}let s=super.getBVH(e,t,n);if(r.has(s)){let e=r.get(s);return Object.assign(n,e.range),e.bvh}if(s.indirect){let e=new qt;e.attributes=s.geometry.attributes,e.groups=s.geometry.groups;let t;if(s.geometry.index)t=s.geometry.index.array.slice(n.start,n.count+n.start);else{let{start:e,count:r}=n;t=new Uint32Array(r);for(let r=0,i=n.count;r<i;r++)t[r]=e+r}e.index=new yt(t,1),n.start=0;let i;if(s instanceof Sa){let t=s.mesh,n=new Ee;n.copy(t),n.geometry=e,n.matrixWorld.copy(t.matrixWorld).decompose(n.position,n.quaternion,n.scale),i=new Sa(n,{strategy:2,targetLeafSize:5})}else i=new ia(e,{strategy:2,targetLeafSize:5});return r.set(s,{bvh:i,range:{...n}}),i}return s}},Af=class extends p{set texture(e){this._texNode.value=e}set layer(e){this._layerUniform.value=e}constructor(){super(),this.blending=0,this._texNode=A(new S),this._layerUniform=l(0),this.colorNode=D(`
			fn atlasDebug( tex: texture_2d_array<f32>, coord: vec2f, layer: f32 ) -> vec4f {

				// flip y so texel origin shows at the top-left
				let dims = vec2f( textureDimensions( tex, 0 ).xy );
				let texel = vec2i( vec2f( coord.x, 1.0 - coord.y ) * dims );
				return textureLoad( tex, texel, i32( layer ), 0 );

			}
		`)(this._texNode,g(Ce()),this._layerUniform)}},jf=class extends p{set texture(e){this._texNode.value=e}set minCount(e){this._minUniform.value=e}set maxCount(e){this._maxUniform.value=e}constructor(){super(),this.blending=0,this._texNode=A(new se(1,1)),this._minUniform=l(0),this._maxUniform=l(1);let e=s`
			fn sampleDensity( tex: texture_2d<u32>, coord: vec2f, minCount: f32, maxCount: f32 ) -> vec4f {

				let dims = vec2f( textureDimensions( tex, 0 ) );
				let texel = vec2i( coord * dims );

				// the high bits hold the ray state flags rather than part of the count
				let samples = textureLoad( tex, texel, 0 ).r & ${Hs}u;

				// stretched across the recorded range rather than from zero, otherwise a converged
				// image with counts bunched near the max reads as uniformly hot
				let range = max( maxCount - minCount, 1.0 );
				let t = clamp( ( f32( samples ) - minCount ) / range, 0.0, 1.0 );

				return vec4f( ${Zs}( t ), 1.0 );

			}
		`;this.colorNode=e(this._texNode,g(Ce()),this._minUniform,this._maxUniform)}},Mf=class extends p{set texture(e){this._texNode.value=e}set showNormal(e){this._showNormalUniform.value=+!!e}constructor(){super(),this.blending=0,this._texNode=A(Vo()),this._showNormalUniform=l(0,`uint`);let e=s`
			fn auxDebug( tex: texture_2d_array<u32>, coord: vec2f, showNormal: u32 ) -> vec4f {

				// the rows are stored top down, so the quad's bottom up uv is flipped
				let texel = vec2u( vec2f( coord.x, 1.0 - coord.y ) * vec2f( textureDimensions( tex, 0 ) ) );
				var packed: vec3u;
				for ( var layer = 0u; layer < ${3}u; layer ++ ) {

					packed[ layer ] = textureLoad( tex, texel, layer, 0 ).r;

				}

				let albedo = ${Io}( packed );
				let normal = ${Lo}( packed );
				return vec4f( select( albedo, normal, showNormal == 1u ), 1.0 );

			}
		`;this.colorNode=e(this._texNode,g(Ce()),this._showNormalUniform)}};function Nf(e,t){if(!e.index){let t=e.attributes.position.count,n=Array(t);for(let e=0;e<t;e++)n[e]=e;e.setIndex(n)}if(!e.attributes.normal&&t&&t.includes(`normal`)&&e.computeVertexNormals(),!e.attributes.uv&&t&&t.includes(`uv`)){let t=e.attributes.position.count;e.setAttribute(`uv`,new yt(new Float32Array(t*2),2,!1))}if(!e.attributes.uv2&&t&&t.includes(`uv2`)){let t=e.attributes.position.count;e.setAttribute(`uv2`,new yt(new Float32Array(t*2),2,!1))}if(!e.attributes.tangent&&t&&t.includes(`tangent`)){if(e.attributes.uv&&e.attributes.normal)e.computeTangents();else{let t=e.attributes.position.count;e.setAttribute(`tangent`,new yt(new Float32Array(t*4),4,!1))}}if(!e.attributes.color&&t&&t.includes(`color`)){let t=e.attributes.position.count,n=new Float32Array(t*4);n.fill(1),e.setAttribute(`color`,new yt(n,4))}}var Pf=class{constructor(e={},t=Ea){let n={};return new Proxy({...e},{get(e,r){return n[r]||(n[r]=t(r,e)),n[r]},set(e,t,n){return e[t]=n,!0}})}},Ff=class{constructor(){this._features={}}isUsed(e){return e in this._features}getUsedFeatures(){return Object.keys(this._features)}setUsed(e,t=!0){t===!1?delete this._features[e]:this._features[e]=!0}reset(){this._features={}}};function If(e){switch(e){case d:return 0;case He:return 1;case je:return 2;default:return 0}}var Lf=new w({color:`vec3`},`Material`),Rf=new w({normal:`vec3f`,color:`vec3f`,emission:`vec3f`,opacity:`f32`},`SurfaceRecord`),zf=class{constructor(){this.structs=new Pf({material:null,surfaceRecord:null}),this.storage=new Pf({materials:null}),this.fns=new Pf({sampleTexel:null,getTextureSize:null,getSurfaceRecord:null,bsdfSample:null,bsdfEvalPdf:null,getHitOpacity:null,getHitTransmission:null,getHitEmission:null,getMaterialMedium:null,applyDispersion:null,isAuxSurface:null,isMatte:null},G),this.textureAtlas=new pd,this.features=new Ff,this.materials=[],this.materialsMap=new Map,this.textures=[],this.texturesMap=new Map,this.materialGraphs=null,this.materialGraphOutputs=[],this.materialGraphProperties=[]}init(){}updateFunctions(){let{structs:e,storage:t,fns:n,textureAtlas:r}=this;e.material=Lf,e.surfaceRecord=Rf,n.sampleTexel=r.sampleTexel,n.getTextureSize=r.getTextureSize,n.getSurfaceRecord=s`

			fn getSurfaceRecord(
				materialIndex: u32,
				objectColor: vec4f,
				vertexData: ${K(`bvhData.structs.attributes`)},
				hit: ${Qe},
				view: vec3f,
				blurRoughness: f32,
			) -> ${e.surfaceRecord} {

				var surf: ${e.surfaceRecord};
				surf.normal = hit.normal;
				surf.color = ${t.materials}[ materialIndex ].color * objectColor.rgb;
				surf.opacity = 1.0;
				return surf;

			}

		`,n.bsdfSample=s`

			fn bsdfSample( hit: ${Qe}, surf: ${e.surfaceRecord}, worldWo: vec3f ) -> ${ln} {

				var record: ${ln};

				let basis = ${sc}( surf.normal );
				let wo = normalize( worldWo * basis );
				let wi = ${Oc}( wo, ${rc}( ${3} ) );
				record.color = surf.color * max( wi.z, 0.0 ) / PI;
				record.pdf = max( wi.z, 0.0 ) / PI;
				record.direction = normalize( basis * wi );
				record.scatterType = ${0}u;

				return record;

			}

		`,n.bsdfEvalPdf=s`

			fn bsdfEvalPdf( hit: ${Qe}, surf: ${e.surfaceRecord}, worldWo: vec3f, worldWi: vec3f ) -> ${ln} {

				var record: ${ln};
				record.direction = worldWi;

				let cosine = max( dot( surf.normal, worldWi ), 0.0 );
				record.color = surf.color * cosine / PI;
				record.pdf = cosine / PI;

				return record;

			}

		`,n.getHitOpacity=s`

			fn getHitOpacity( materialIndex: u32, objectAlpha: f32, indices: vec3u, attributesOffset: u32, barycoord: vec3f, side: f32 ) -> f32 {

				return 1.0;

			}

		`,n.getHitTransmission=s`

			fn getHitTransmission( materialIndex: u32, indices: vec3u, attributesOffset: u32, barycoord: vec3f ) -> f32 {

				return 0.0;

			}

		`,n.getHitEmission=s`

			fn getHitEmission( objectIndex: u32, indices: vec3u, barycoord: vec3f, side: f32, faceNormal: vec3f, view: vec3f ) -> vec3f {

				return vec3f( 0.0 );

			}

		`,n.getMaterialMedium=s`

			fn getMaterialMedium( materialIndex: u32 ) -> ${Pe} {

				var medium: ${Pe};
				return medium;

			}

		`,n.applyDispersion=s`

			fn applyDispersion( surf: ptr<function, ${e.surfaceRecord}>, wavelength: f32 ) -> bool {

				return false;

			}

		`,n.isAuxSurface=s`

			fn isAuxSurface( surf: ${e.surfaceRecord}, scatterRec: ${ln} ) -> bool {

				return true;

			}

		`,n.isMatte=s`

			fn isMatte( surf: ${e.surfaceRecord} ) -> bool {

				return false;

			}

		`}updateFeatures(){let{features:e}=this,t=e.getUsedFeatures().sort().join();return e.reset(),this.materials.forEach(t=>this.detectFeatures(t,e)),this.materialGraphs&&this.materialGraphs.graphs.length>0&&e.setUsed(`MATERIAL_GRAPHS`),e.getUsedFeatures().sort().join()!==t}detectFeatures(){}getEmissiveLuminance(){return 0}updateTextures(e){let{materialGraphs:t}=this;t&&t.descriptorUniforms.forEach((e,t)=>{this.addTexture(t),e.value=this.getAtlasDescriptor(t)}),this.textureAtlas.setTextures(e,this.textures)}getTextureDescriptor(e,t){return t in e&&e[t]?(this.addTexture(e[t]),this.getAtlasDescriptor(e[t])):-1}addTexture(e){let{textures:t,texturesMap:n}=this,r=od(e);n.has(r)||(n.set(r,t.length),t.push(e))}getAtlasDescriptor(e){let t=this.texturesMap.get(od(e)),n=e.channel&7,r=If(e.wrapS),i=If(e.wrapT),a=+(e.magFilter===1003);return(e.colorSpace===`srgb`)<<30|a<<29|i<<27|r<<25|n<<22|t&4194303}isVolumeMaterial(){return!1}writeTextureMatrixToArray(e,t,n,r){let i=e[t]&&e[t].isTexture?e[t]:null;if(i){i.matrixAutoUpdate&&i.updateMatrix();let e=i.matrix.elements;for(let t=0;t<3;t++)n[r+4*t+0]=e[3*t+0],n[r+4*t+1]=e[3*t+1],n[r+4*t+2]=e[3*t+2],n[r+4*t+3]=0}return 12}writeMaterialsBuffer(e){let t=this.structs.material.proxyNode.getLength(),n=new Float32Array(Math.max(e.length,2)*t);for(let r=0,i=e.length;r<i;r++){let i=e[r],a=r*t;n[a+0]=`color`in i?i.color.r:1,n[a+1]=`color`in i?i.color.g:1,n[a+2]=`color`in i?i.color.b:1}return{materialData:new Int32Array(n.buffer)}}updateMaterials(e,t){let{materials:n,materialsMap:r,textures:i,texturesMap:a,structs:o}=this;if(r.clear(),n.length=0,a.clear(),i.length=0,e.traverse(e=>{e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e&&m(e)):m(e.material))}),n.forEach((e,t)=>{r.set(e,t)}),this.storage.materials.proxyNode===null){let e=o.material.proxyNode,t=new k(new Uint8Array,e.getLength());this.storage.materials=P(t,e).toReadOnly().setName(`bvh_materials`)}let{materialGraphs:s}=this,c=s?s.update(n,this.materialGraphOutputs):!1,{materialData:l}=this.writeMaterialsBuffer(n),u=o.material.proxyNode,d=this.storage.materials.proxyNode,f=l.length/u.getLength();d.value.count<f&&(d.value.dispose(),d.value=new k(l,u.getLength())),d.value.array.set(l),d.value.needsUpdate=!0;let p=this.updateFeatures();return this.updateTextures(t),c||p;function m(e){r.has(e)||(n.push(e),r.set(e,-1))}}getMaterialIndex(e){let{materialsMap:t}=this;return t.has(e)?t.get(e):-1}dispose(){this.storage.materials.proxyNode?.value.dispose(),this.storage.materials=null,this.textureAtlas.dispose(),this.initialized=!1}},Bf=D(`

	fn eonDirectionalAlbedo( mu: f32, roughness: f32, A: f32 ) -> f32 {

		let muComp = 1.0 - mu;
		let gOverPi = muComp * (
			0.0571085289 + muComp * (
				0.491881867 + muComp * (
					- 0.332181442 + muComp * 0.0714429953
				)
			)
		);
		return A * ( 1.0 + roughness * gOverPi );

	}

`),Vf=D(`

	fn fonSingleScatter( NdotV: f32, NdotL: f32, VdotH: f32, roughness: f32, A: f32, rho: vec3f ) -> vec3f {

		let VdotL = 2.0 * VdotH * VdotH - 1.0;
		let s = VdotL - NdotV * NdotL;
		let sOverT = select( s, s / max( NdotV, NdotL ), s > 0.0 );

		return ( rho / PI ) * A * ( 1.0 + roughness * sOverT );

	}

`,[N]);D(`

	fn fonBrdf( NdotV: f32, NdotL: f32, VdotH: f32, surf: SurfaceRecord ) -> vec3f {

		let roughness = surf.diffuseRoughness;
		if ( roughness < 1e-5 ) {

			return surf.color / PI;

		}

		let rho = saturate( surf.color );
		let A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );

		return fonSingleScatter( NdotV, NdotL, VdotH, roughness, A, rho );

	}

`,[N,Be,Vf]);var Hf=D(`

	fn eonBrdf( NdotV: f32, NdotL: f32, VdotH: f32, surf: SurfaceRecord ) -> vec3f {

		let roughness = surf.diffuseRoughness;
		if ( roughness < 1e-5 ) {

			return surf.color / PI;

		}

		let rho = saturate( surf.color );
		let A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		let singleScatter = fonSingleScatter( NdotV, NdotL, VdotH, roughness, A, rho );

		let averageDirectionalAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		let directionalAlbedoV = eonDirectionalAlbedo( NdotV, roughness, A );
		let directionalAlbedoL = eonDirectionalAlbedo( NdotL, roughness, A );

		let rhoMultiScatter = rho * rho * averageDirectionalAlbedo /
			max( vec3f( 1e-7 ), vec3f( 1.0 ) - rho * ( 1.0 - averageDirectionalAlbedo ) );
		let multiScatter = ( rhoMultiScatter / PI ) *
			max( 1e-7, 1.0 - directionalAlbedoV ) *
			max( 1e-7, 1.0 - directionalAlbedoL ) /
			max( 1e-7, 1.0 - averageDirectionalAlbedo );

		return singleScatter + multiScatter;

	}

`,[N,Be,Bf,Vf]),Uf=D(`

	fn eonLtcCoeffs( mu: f32, roughness: f32 ) -> vec4f {

		let a = 1.0 + roughness * (
			0.303392 + ( - 0.518982 + 0.111709 * mu ) * mu +
			( - 0.276266 + 0.335918 * mu ) * roughness
		);
		let b = roughness * (
			- 1.16407 + 1.15859 * mu + ( 0.150815 - 0.150105 * mu ) * roughness
		) / ( mu * mu * mu - 1.43545 );
		let c = 1.0 + roughness * ( 0.20013 + ( - 0.506373 + 0.261777 * mu ) * mu );
		let d = roughness * (
			0.540852 + ( - 1.01625 + 0.475392 * mu ) * mu
		) / ( - 1.0743 + ( 0.0725628 + mu ) * mu );

		return vec4f( a, b, c, d );

	}

`),Wf=D(`

	fn eonLtcBasis( wo: vec3f ) -> mat3x3f {

		let lenSqr = dot( wo.xy, wo.xy );
		let invLen = inverseSqrt( lenSqr );
		let x = select(
			vec3f( 1.0, 0.0, 0.0 ),
			vec3f( wo.x, wo.y, 0.0 ) * invLen,
			lenSqr > 0.0,
		);
		let y = vec3f( - x.y, x.x, 0.0 );

		return mat3x3f( x, y, vec3f( 0.0, 0.0, 1.0 ) );

	}

`),Gf=D(`

	fn eonCltcPdf( wo: vec3f, wi: vec3f, roughness: f32 ) -> f32 {

		let toLtc = transpose( eonLtcBasis( wo ) );
		let wiLtc = toLtc * wi;
		let coeffs = eonLtcCoeffs( saturate( wo.z ), roughness );
		let a = coeffs.x;
		let b = coeffs.y;
		let c = coeffs.z;
		let d = coeffs.w;
		let detM = c * ( a - b * d );
		let wh = vec3f(
			c * ( wiLtc.x - b * wiLtc.z ),
			( a - b * d ) * wiLtc.y,
			- c * ( d * wiLtc.x - a * wiLtc.z ),
		);
		let lenSqr = max( dot( wh, wh ), 1e-7 );
		let vz = inverseSqrt( d * d + 1.0 );
		let s = 0.5 * ( 1.0 + vz );
		let jacobian = detM * detM / ( lenSqr * lenSqr );

		return jacobian * max( wh.z, 0.0 ) / ( PI * s );

	}

`,[N,Uf,Wf]),Kf=D(`

	fn eonCltcDirection( wo: vec3f, roughness: f32, uv: vec2f ) -> vec3f {

		let coeffs = eonLtcCoeffs( saturate( wo.z ), roughness );
		let a = coeffs.x;
		let b = coeffs.y;
		let c = coeffs.z;
		let d = coeffs.w;
		let radius = sqrt( uv.x );
		let phi = 2.0 * PI * uv.y;
		let y = radius * sin( phi );
		let vz = inverseSqrt( d * d + 1.0 );
		let s = 0.5 * ( 1.0 + vz );
		let x = - mix( sqrt( max( 1.0 - y * y, 0.0 ) ), radius * cos( phi ), s );
		let wh = vec3f( x, y, sqrt( max( 1.0 - x * x - y * y, 0.0 ) ) );
		let wiUnnormalized = vec3f(
			a * wh.x + b * wh.z,
			c * wh.y,
			d * wh.x + wh.z,
		);
		let wi = normalize( eonLtcBasis( wo ) * wiUnnormalized );

		return wi;

	}

`,[N,Uf,Wf]),qf=D(`

	fn eonUniformHemisphereSample( uv: vec2f ) -> vec3f {

		let sinTheta = sqrt( max( 1.0 - uv.x * uv.x, 0.0 ) );
		let phi = 2.0 * PI * uv.y;
		return vec3f( sinTheta * cos( phi ), sinTheta * sin( phi ), uv.x );

	}

`,[N]),Jf=D(`

	fn eonUniformProbability( wo: vec3f, roughness: f32 ) -> f32 {

		let mu = saturate( wo.z );
		return clamp( pow( roughness, 0.1 ), 0.0, 1.0 ) * (
			0.162925 + ( - 0.372058 + ( 0.538233 - 0.290822 * mu ) * mu ) * mu
		);

	}

`),Yf=D(`

	fn eonDirection( wo: vec3f, roughness: f32, uv: vec2f ) -> vec3f {

		let uniformProbability = eonUniformProbability( wo, roughness );
		if ( uv.x <= uniformProbability && uniformProbability > 0.0 ) {

			return eonUniformHemisphereSample( vec2f( uv.x / uniformProbability, uv.y ) );

		}

		let cltcProbability = 1.0 - uniformProbability;
		let cltcUv = vec2f(
			( uv.x - uniformProbability ) / max( cltcProbability, 1e-7 ),
			uv.y,
		);
		return eonCltcDirection( wo, roughness, cltcUv );

	}

`,[Kf,qf,Jf]),Xf=D(`

	fn eonPdf( wo: vec3f, wi: vec3f, roughness: f32 ) -> f32 {

		// The EON proposal is defined over the positive hemisphere.
		if ( wo.z <= 0.0 || wi.z <= 0.0 ) {

			return 0.0;

		}

		let uniformProbability = eonUniformProbability( wo, roughness );
		let cltcProbability = 1.0 - uniformProbability;
		let uniformPdf = 1.0 / ( 2.0 * PI );

		return uniformProbability * uniformPdf +
			cltcProbability * eonCltcPdf( wo, wi, roughness );

	}

`,[N,Gf,Jf]),Zf=s`

	fn velvetD( cosThetaH: f32, roughness: f32 ) -> f32 {

		var alpha = max( roughness, 0.07 );
		alpha = alpha * alpha;

		let invAlpha = 1.0 / alpha;
		let sqrCosThetaH = cosThetaH * cosThetaH;
		let sinThetaH = max( 1.0 - sqrCosThetaH, 0.001 );

		return ( 2.0 + invAlpha ) * pow( sinThetaH, 0.5 * invAlpha ) / ( 2.0 * PI );

	}

`,Qf=s`

	fn velvetParamsInterpolate( i: i32, oneMinusAlphaSquared: f32 ) -> f32 {

		let p0 = array<f32, 5>( 25.3245, 3.32435, 0.16801, - 1.27393, - 4.85967 );
		let p1 = array<f32, 5>( 21.5473, 3.82987, 0.19823, - 1.97760, - 4.32054 );

		return mix( p1[ i ], p0[ i ], oneMinusAlphaSquared );

	}

`,$f=s`

	fn velvetL( x: f32, alpha: f32 ) -> f32 {

		let oneMinusAlpha = 1.0 - alpha;
		let oneMinusAlphaSquared = oneMinusAlpha * oneMinusAlpha;

		let a = ${Qf}( 0, oneMinusAlphaSquared );
		let b = ${Qf}( 1, oneMinusAlphaSquared );
		let c = ${Qf}( 2, oneMinusAlphaSquared );
		let d = ${Qf}( 3, oneMinusAlphaSquared );
		let e = ${Qf}( 4, oneMinusAlphaSquared );

		return a / ( 1.0 + b * pow( abs( x ), c ) ) + d * x + e;

	}

`,ep=s`

	fn velvetLambda( cosTheta: f32, alpha: f32 ) -> f32 {

		if ( abs( cosTheta ) < 0.5 ) {

			return exp( ${$f}( cosTheta, alpha ) );

		} else {

			return exp( 2.0 * ${$f}( 0.5, alpha ) - ${$f}( 1.0 - cosTheta, alpha ) );

		}

	}

`,tp=s`

	fn velvetG( cosThetaO: f32, cosThetaI: f32, roughness: f32 ) -> f32 {

		var alpha = max( roughness, 0.07 );
		alpha = alpha * alpha;

		return 1.0 / ( 1.0 + ${ep}( cosThetaO, alpha ) + ${ep}( cosThetaI, alpha ) );

	}

`,np=s`

	fn directionalAlbedoSheen( cosThetaIn: f32, alpha: f32 ) -> f32 {

		let cosTheta = saturate( cosThetaIn );
		let c = 1.0 - cosTheta;
		let c3 = c * c * c;

		return 0.65584461 * c3 + 1.0 / ( 4.16526551 + exp( -7.97291361 * sqrt( alpha ) + 6.33516894 ) );

	}

`,rp=s`

	fn sheenAlbedoScaling( wo: vec3f, wi: vec3f, surf: ${Be} ) -> f32 {

		var alpha = max( surf.sheenRoughness, 0.07 );
		alpha = alpha * alpha;

		let maxSheenColor = max( max( surf.sheenColor.r, surf.sheenColor.g ), surf.sheenColor.b );

		let eWo = ${np}( clamp( wo.z, 0.001, 1.0 ), alpha );
		let eWi = ${np}( clamp( wi.z, 0.001, 1.0 ), alpha );

		return min( 1.0 - maxSheenColor * eWo, 1.0 - maxSheenColor * eWi );

	}

`,ip=s`

	fn sheenColor( wo: vec3f, wi: vec3f, wh: vec3f, surf: ${Be} ) -> vec3f {

		let cosThetaO = clamp( wo.z, 0.001, 1.0 );
		let cosThetaI = clamp( wi.z, 0.001, 1.0 );
		let cosThetaH = wh.z;

		let D = ${Zf}( cosThetaH, surf.sheenRoughness );
		let G = ${tp}( cosThetaO, cosThetaI, surf.sheenRoughness );

		// See equation (1) in http://www.aconty.com/pdf/s2017_pbs_imageworks_sheen.pdf
		var color = surf.sheenColor;
		color *= D * G / ( 4.0 * abs( cosThetaO * cosThetaI ) );

		return color;

	}

`,ap=32,op=16,sp=class extends r{constructor(){super(ap,ap,31),this.type=me,this.format=le,this.minFilter=Fe,this.magFilter=Fe,this.dielectricLayerCount=10,this.transmissiveLayerCount=10,this.minIoR=1,this.maxIoR=2.5,this.sampleConductorFn=G(`_sampleConductorFn`,this),this.sampleDielectricFn=G(`_sampleDielectricFn`,this),this.sampleTransmissiveFn=G(`_sampleTransmissiveFn`,this)}generate(e){let{dielectricLayerCount:t,transmissiveLayerCount:n,minIoR:r,maxIoR:i}=this,a={outputTarget:rt(this).toWriteOnly(),globalId:j,eta:l(1),layer:l(0,`uint`),includeFresnel:l(0),includeRefraction:l(0)},o=[ap/op,ap/op,1],c=new X(vu(a.outputTarget)(a),{workgroupSize:[op,op,1]});a.layer.value=0,a.eta.value=1,a.includeFresnel.value=0,a.includeRefraction.value=0,e.compute(c.kernel,o);for(let n=0;n<t;n++)a.layer.value++,a.eta.value=1/ge.mapLinear(n,0,t-1,r,i),a.includeFresnel.value=1,e.compute(c.kernel,o);a.includeFresnel.value=1,a.includeRefraction.value=1;for(let s=0;s<n;s++){let l=ge.mapLinear(s,0,n-1,r,i);a.layer.value=1+t+s,a.eta.value=1/l,e.compute(c.kernel,o),a.layer.value=1+t+n+s,a.eta.value=l,e.compute(c.kernel,o)}c.dispose();let u=s`
			fn mapLinearClamped( v: f32, a0: f32, a1: f32, b0: f32, b1: f32 ) -> f32 {

				let mapped = saturate( ( v - a0 ) / ( a1 - a0 ) );
				return mix( b0, b1, mapped );

			}
		`,d=Zt(this).setName(`turquinTexture`),f=Et(this).setName(`turquinSampler`),p=1/(1+t+2*n);this._sampleConductorFn=s`
			fn sampleConductor( cosTheta0: f32, roughness: f32 ) -> f32 {

				let layer = 0.5;
				let uvw = vec3f( cosTheta0, roughness, layer * ${p} );
				return textureSampleLevel( ${d}, ${f}, uvw, 0 ).r;

			}
		`,this._sampleDielectricFn=s`
			fn sampleDielectric( cosTheta0: f32, roughness: f32, ior: f32 ) -> f32 {

				let blockStart = 1.0;
				let layer = ${u}(
					ior,
					f32( ${r} ), f32( ${i} ),
					0.5, f32( ${t} ) - 0.5,
				) + blockStart;

				let uvw = vec3f( cosTheta0, roughness, layer * ${p} );
				return textureSampleLevel( ${d}, ${f}, uvw, 0 ).r;

			}
		`;let m=1+t,h=1+t+n;this._sampleTransmissiveFn=s`
			fn sampleTransmissive( cosTheta0: f32, roughness: f32, ior: f32, entering: bool ) -> f32 {

				let blockStart = select(
					f32( ${h} ),
					f32( ${m} ),
					entering
				);
				let layer = ${u}(
					ior,
					f32( ${r} ), f32( ${i} ),
					0.5, f32( ${n} ) - 0.5,
				) + blockStart;

				let uvw = vec3f( cosTheta0, roughness, layer * ${p} );
				return textureSampleLevel( ${d}, ${f}, uvw, 0 ).r;

			}
		`}};De.prototype.setup=function(e){let t=e.shaderStage===`compute`&&e.renderer.backend.isWebGLBackend!==!0;if(t||e.context.inlineVaryings===!0&&e.shaderStage===`fragment`){let n=this.node;for(;n.isSubBuildNode===!0;)n=n.node;if((t||n.isIndexNode!==!0)&&(n.isAttributeNode!==!0||n.getContextAttribute(e)))return this.node}this.setupVarying(e),e.flowNodeFromShaderStage(`vertex`,this.node)};var cp=K(`bvhData.structs.attributes`),lp=K(`shadingModel.structs.surfaceRecord`),up=K(`bvhData.storage.objects`),dp=q(`bvhData.fns.getVertex`),fp=q(`bvhData.fns.getUvFromChannel`),pp=q(`bvhData.fns.getColor`),mp=O`
	var<private> graphHit: ${Qe};
	var<private> graphVertexData: ${cp};
	var<private> graphMatrixWorld: mat4x4f;
	var<private> graphMatrixWorldInverse: mat4x4f;
	var<private> graphAttributesOffset: u32;
	var<private> graphView: vec3f;
	var<private> graphSurf: ${lp};
	var<private> graphDiscarded: bool;
`,hp=s`
	fn setMaterialGraphHit( hit: ${Qe}, vertexData: ${cp}, view: vec3f, surf: ${lp} ) -> void {

		${[mp]}
		let objectInfo = &${up}[ hit.objectIndex ];
		graphHit = hit;
		graphVertexData = vertexData;
		graphMatrixWorld = objectInfo.matrixWorld;
		graphMatrixWorldInverse = objectInfo.inverseMatrixWorld;
		graphAttributesOffset = objectInfo.attributesOffset;
		graphView = view;
		graphSurf = surf;
		graphDiscarded = false;

	}
`,gp=e=>e.replace(/\bsurf\b/g,`graphSurf`),_p=s`
	fn getGraphPosition() -> vec3f {

		${[mp]}
		return ( graphMatrixWorldInverse * vec4f( graphVertexData.position.xyz, 1.0 ) ).xyz;

	}
`,vp=s`
	fn getGraphNormal() -> vec3f {

		${[mp]}
		return normalize( ( transpose( graphMatrixWorld ) * vec4f( graphVertexData.normal.xyz, 0.0 ) ).xyz );

	}
`,yp=s`
	fn getGraphUv() -> vec2f {

		${[mp]}
		return ${fp}( graphVertexData, 0 );

	}
`,bp=s`
	fn getGraphUv1() -> vec2f {

		${[mp]}
		return ${fp}( graphVertexData, 1 << 22 );

	}
`,xp=s`
	fn getGraphColor() -> vec4f {

		${[mp]}
		return ${pp}( graphVertexData );

	}
`,Sp=s`
	fn getGraphTangent() -> vec4f {

		${[mp]}
		let normal = ${vp}();
		let vertexTangent = vec4f( ( graphMatrixWorldInverse * vec4f( graphVertexData.tangent.xyz, 0.0 ) ).xyz, graphVertexData.tangent.w );
		if ( length( vertexTangent.xyz ) > 0.0 && vertexTangent.w != 0.0 ) {

			return vertexTangent;

		}

		let indices = graphHit.indices;
		let v0 = ${dp}( indices.x, graphAttributesOffset );
		let v1 = ${dp}( indices.y, graphAttributesOffset );
		let v2 = ${dp}( indices.z, graphAttributesOffset );
		let edge1 = v1.position.xyz - v0.position.xyz;
		let edge2 = v2.position.xyz - v0.position.xyz;
		let uvEdge1 = ${fp}( v1, 0 ) - ${fp}( v0, 0 );
		let uvEdge2 = ${fp}( v2, 0 ) - ${fp}( v0, 0 );
		let uvDet = uvEdge1.x * uvEdge2.y - uvEdge2.x * uvEdge1.y;
		let du = ( edge1 * uvEdge2.y - edge2 * uvEdge1.y ) / select( 1.0, uvDet, uvDet != 0.0 );
		let dv = ( edge2 * uvEdge1.x - edge1 * uvEdge2.x ) / select( 1.0, uvDet, uvDet != 0.0 );
		let tangent = du - normal * dot( normal, du );
		if ( uvDet == 0.0 || length( tangent ) == 0.0 ) {

			return vec4f( ${sc}( normal )[ 0 ], 1.0 );

		}

		return vec4f( normalize( tangent ), select( - 1.0, 1.0, dot( cross( normal, tangent ), dv ) >= 0.0 ) );

	}
`;function Cp(e,t,n,r,i){return s`
		fn ${e}() -> ${e=>e.getType(r)} {

			${[mp]}
			${new Tp(t,n,r,i)}

		}
	`}function wp(e){return!!(e&&e.isTexture)&&!e.isCubeTexture&&!e.isData3DTexture&&!e.isDataArrayTexture&&!e.isArrayTexture&&!e.isDepthTexture&&!e.isStorageTexture}var Tp=class extends ae{constructor(e,t,n,r){super(),this.material=e,this.graphType=n,this.materialGraphs=r,this._graphNode=t}build(e){return new Ep(e,this.material,this.materialGraphs).buildGraph(this._graphNode,this.graphType)}},Ep=class extends ue{constructor(e,t,n){super(e.object,e.renderer),this.kernelBuilder=e,this.material=t,this.materialGraphs=n,this.camera=new Ge,this.geometry=new qt,Object.entries({position:3,normal:3,tangent:4,uv:2,uv1:2,color:4}).forEach(([e,t])=>{this.geometry.setAttribute(e,new yt(new Float32Array(t),t))}),this.setShaderStage(`compute`)}getUniformFromNode(e,t,n,r=null){let{kernelBuilder:i}=this,{textureAtlas:a}=i.getContext().shadingModel,o=e.value===a.texture||e.value===a.textureInfo;return e.isTextureNode&&!o&&wp(e.value)?super.getUniformFromNode(e,t,n,r):i.getUniformFromNode(e,t,i.shaderStage,r)}generateTexture(e,t,n,...r){if(!wp(e))return super.generateTexture(e,t,n,...r);let{shadingModel:i}=this.kernelBuilder.getContext(),a=this.materialGraphs.getDescriptorUniform(e);return i.fns.sampleTexel(Nt(n,`vec2`),a,wt(0)).build(this,`vec4`)}generateTextureLevel(e,t,n,...r){return wp(e)?this.generateTexture(e,t,n):super.generateTextureLevel(e,t,n,...r)}generateTextureBias(e,t,n,...r){return wp(e)?this.generateTexture(e,t,n):super.generateTextureBias(e,t,n,...r)}generateTextureGrad(e,t,n,...r){return wp(e)?this.generateTexture(e,t,n):super.generateTextureGrad(e,t,n,...r)}getCodeFromNode(e,t){return this.kernelBuilder.getCodeFromNode(e,t)}addCode(e){this.kernelBuilder.addCode(e)}getStructTypeFromNode(e,t,n=null){let{kernelBuilder:r}=this;return r.getStructTypeFromNode(e,t,n,r.shaderStage)}getNodeFromHash(e){return this.kernelBuilder.getNodeFromHash(e)??super.getNodeFromHash(e)}addLineFlowCode(e,t){return super.addLineFlowCode(e===`discard`?`graphDiscarded = true`:e,t)}buildGraph(e,n){let{kernelBuilder:r,material:o}=this,{camera:s,shadingModel:c}=r.getContext(),l={position:_p().toVar(),normal:vp().toVar(),tangent:Sp().toVar(),uv:yp(),uv1:bp(),color:xp()},u=Nt(`graphMatrixWorld`,`mat4`),d=Nt(`graphMatrixWorldInverse`,`mat4`),{viewMatrix:p}=s,m=u.element(3).xyz,h=[...c.materialGraphProperties.map(({node:e,type:t,read:n})=>[e,Nt(gp(n),t)]),[t,p],[Ze,s.worldMatrix],[Ae,s.normalMatrix],[Oe,s.position],[Me,s.projectionMatrix],[_e,s.projectionMatrixInverse],[ie,s.near],[Pt,s.far],[b,u],[re,d],[gt,f(d).transpose()],[a,m],[mt,ht(u.element(0).xyz.length(),u.element(1).xyz.length(),u.element(2).xyz.length())],[he,u.element(2).xyz.normalize()],[pe,p.mul(i(m,1)).xyz],[at,Nt(`graphHit.side == 1.0`,`bool`)],[ee,Nt(`graphHit.normal`,`vec3`).transformDirection(p)],[Ne,Nt(`graphView`,`vec3`).transformDirection(p)]];this.context={...r.getContext(),getAttribute:e=>l[e]??null,setupNormal:()=>Nt(`graphSurf.normal`,`vec3`).transformDirection(p),setupClearcoatNormal:()=>Nt(`graphSurf.clearcoatNormal`,`vec3`).transformDirection(p),setupPositionView:()=>o.setupPositionView(this)};let g=C(h,dt(e,n)),_=this.flowStagesNode(g,n);return this.nodes.forEach(e=>r.addNode(e)),this.sequentialNodes.forEach(e=>r.addSequentialNode(e)),`${_.vars}\n${_.code}\n\treturn ${_.result};`}},Dp=K(`bvhData.structs.attributes`),Op=K(`shadingModel.structs.surfaceRecord`),kp=K(`bvhData.storage.objects`),Ap=K(`shadingModel.storage.materials`);function jp(e,t){let n=e.map(({material:e,outputs:n},r)=>{let i=n.map(({field:n,type:i,node:a,transform:o,write:s})=>{let c=o?o(a):a,l=Cp(`materialGraph${r}_${n}`,e,c,i,t);return s?O`{ let value = ${l}(); ${gp(s)} }`:O`graphSurf.${n} = ${l}();`});return O`
			case ${r}: {

				${Np(i)}

			}
		`});return s`
		fn evaluateMaterialGraph(
			hit: ${Qe},
			vertexData: ${Dp},
			view: vec3f,
			surf: ptr<function, ${Op}>,
			discarded: ptr<function, bool>,
		) -> void {

			${[mp]}
			${hp}( hit, vertexData, view, *surf );

			let materialIndex = ${kp}[ hit.objectIndex ].materialIndex;
			switch ( ${Ap}[ materialIndex ].graphIndex ) {

				${Np(n)}
				default: {}

			}

			*surf = graphSurf;
			*discarded = graphDiscarded;

		}
	`}function Mp(e){let t=[];e.forEach(({outputs:e},n)=>{e.some(({field:e})=>e===`emission`)&&t.push(n)});let n=t.length===0?``:`
		case ${t.join(`, `)}: {

			return true;

		}
	`;return s`
		fn hasEmissionGraph( graphIndex: i32 ) -> bool {

			switch ( graphIndex ) {

				${n}
				default: {

					return false;

				}

			}

		}
	`}function Np(e){return O([``,...e.map(()=>`
`)],...e)}var Pp=class{constructor(){this.graphs=[],this.graphIndices=new Map,this.descriptorUniforms=new Map,this.evaluateFn=null,this.hasEmissionFn=null}update(e,t){let n=[];this.graphIndices.clear(),e.forEach(e=>{if(!e.isNodeMaterial||e.isFogVolumeMaterial)return;let r=t.filter(({property:t})=>e[t]).map(({property:t,...n})=>({...n,node:e[t]}));r.length>0&&(this.graphIndices.set(e,n.length),n.push({material:e,outputs:r}))});let r=this.evaluateFn===null||!Fp(n,this.graphs);return this.graphs=n,r&&(this.evaluateFn=jp(n,this),this.hasEmissionFn=Mp(n),this.descriptorUniforms.clear()),r}getGraphIndex(e){return this.graphIndices.get(e)??-1}getDescriptorUniform(e){let{descriptorUniforms:t}=this;return t.has(e)||t.set(e,l(0,`int`)),t.get(e)}};function Fp(e,t){if(e.length!==t.length)return!1;for(let n=0;n<e.length;n++){let r=e[n],i=t[n];if(r.material!==i.material||r.outputs.length!==i.outputs.length)return!1;for(let e=0;e<r.outputs.length;e++){let t=r.outputs[e],n=i.outputs[e];if(t.node!==n.node||t.field!==n.field||t.type!==n.type)return!1}}return!0}var Ip=new T,Lp=new T,Rp=wt(1.5),zp=wt(1e6),Bp=class extends zf{constructor(e={}){super();let{specularBrdf:t=zl,specularBtdf:r=Vl,diffuseBrdf:i=Hf,fresnelMix:a=fu,conductorFresnel:o=gu,fresnelCoat:s=_u,iridescentFresnel:c=mu}=e;this.turquinTexture=new sp,this.specularBrdf=t,this.specularBtdf=r,this.diffuseBrdf=i,this.fresnelMix=a,this.conductorFresnel=o,this.fresnelCoat=s,this.iridescentFresnel=c,this.transmissionFresnel=hu(c),this.materialGraphs=new Pp;let l=e=>ht(e).transformDirection(Ze);this.materialGraphOutputs=[{property:`normalNode`,field:`normal`,type:`vec3`,transform:l},{property:`clearcoatNormalNode`,field:`clearcoatNormal`,type:`vec3`,transform:l},{property:`opacityNode`,field:`opacity`,type:`float`},{property:`colorNode`,field:`color`,type:`vec4`,write:`surf.color = value.rgb; surf.opacity *= value.a;`},{property:`metalnessNode`,field:`metalness`,type:`float`},{property:`roughnessNode`,field:`roughness`,type:`float`},{property:`iorNode`,field:`ior`,type:`float`},{property:`specularColorNode`,field:`specularColor`,type:`vec3`},{property:`specularIntensityNode`,field:`specularIntensity`,type:`float`},{property:`diffuseRoughnessNode`,field:`diffuseRoughness`,type:`float`},{property:`clearcoatNode`,field:`clearcoat`,type:`float`},{property:`clearcoatRoughnessNode`,field:`clearcoatRoughness`,type:`float`},{property:`sheenNode`,field:`sheenColor`,type:`vec3`,write:`surf.sheenColor = value; surf.sheen = 1.0;`},{property:`sheenRoughnessNode`,field:`sheenRoughness`,type:`float`},{property:`iridescenceNode`,field:`iridescence`,type:`float`},{property:`iridescenceIORNode`,field:`iridescenceIor`,type:`float`},{property:`iridescenceThicknessNode`,field:`iridescenceThickness`,type:`float`},{property:`anisotropyNode`,field:`anisotropyVector`,type:`vec2`},{property:`transmissionNode`,field:`transmission`,type:`float`},{property:`dispersionNode`,field:`dispersion`,type:`float`},{property:`emissiveNode`,field:`emission`,type:`vec3`}];let u=`( ( surf.ior - 1.0 ) / ( surf.ior + 1.0 ) )`,d=`min( ${u} * ${u} * surf.specularColor, vec3f( 1.0 ) ) * surf.specularIntensity`;this.materialGraphProperties=[{node:zt,type:`vec4`,read:`vec4f( surf.color, surf.opacity )`},{node:Ke,type:`vec3`,read:`surf.color * ( 1.0 - surf.metalness )`},{node:_,type:`float`,read:`surf.metalness`},{node:n,type:`float`,read:`clamp( surf.roughness, 0.045, 1.0 )`},{node:pn,type:`float`,read:`surf.ior`},{node:_t,type:`vec3`,read:d},{node:Kt,type:`vec3`,read:`mix( ${d}, surf.color, surf.metalness )`},{node:Ye,type:`float`,read:`mix( surf.specularIntensity, 1.0, surf.metalness )`},{node:bt,type:`float`,read:`saturate( surf.diffuseRoughness )`},{node:Ht,type:`float`,read:`surf.clearcoat`},{node:Dt,type:`float`,read:`clamp( surf.clearcoatRoughness, 0.045, 1.0 )`},{node:ut,type:`vec3`,read:`surf.sheenColor * surf.sheen`},{node:Re,type:`float`,read:`surf.sheenRoughness`},{node:Ue,type:`float`,read:`surf.iridescence`},{node:cn,type:`float`,read:`surf.iridescenceIor`},{node:Se,type:`float`,read:`surf.iridescenceThickness`},{node:on,type:`float`,read:`surf.transmission`},{node:Jt,type:`float`,read:`surf.dispersion`},{node:et,type:`vec3`,read:`surf.emission`}]}init(e){this.turquinTexture.generate(e)}dispose(){super.dispose(),this.turquinTexture.dispose()}updateFunctions(){super.updateFunctions();let{structs:e,fns:t}=this;e.material=Yt,e.surfaceRecord=Be,t.getSurfaceRecord=Rl({surfaceRecordStruct:e.surfaceRecord,attributesStruct:K(`bvhData.structs.attributes`),getVertex:q(`bvhData.fns.getVertex`),objectsStorage:K(`bvhData.storage.objects`),sampleTexel:t.sampleTexel,getTextureSize:t.getTextureSize,getUvFromChannel:q(`bvhData.fns.getUvFromChannel`),getColor:q(`bvhData.fns.getColor`)});let n=e.surfaceRecord,r=s`

			// The material is organized as one scoped block per lobe in cascade order - clearcoat,
			// sheen, transmission, specular, diffuse - each accumulating into a shared result and
			// guarding its own hemisphere.
			// TODO: energy only cascades downward through front faces, so the layers are always traversed
			// outside-in and cannot reflect energy back into the glass from below.
			fn bsdfEval( ctx: ${We}, surf: ${n} ) -> vec3f {

				let NdotV = ctx.V.z;
				let NdotL = ctx.L.z;

				// Each lobe contributes into "result" within its own scope, evaluated in cascade.
				// "attenuation" carries the fraction of energy each layer passes through to
				// the layers beneath it. Every lobe guards its own hemisphere.
				var result = vec3f( 0.0 );
				var attenuation = vec3f( 1.0 );

				${Z(`CLEARCOAT`)`
					// clearcoat
					if ( NdotL > 0.0 && surf.clearcoat > 0.0 ) {

						// the clearcoat evaluates in its own frame
						let toClearcoatMat = surf.clearcoatInvBasis * surf.normalBasis;
						let Vc = normalize( toClearcoatMat * ctx.V );
						let Lc = normalize( toClearcoatMat * ctx.L );
						let Hc = normalize( toClearcoatMat * ctx.H );
						let NdotVc = Vc.z;

						let clearcoatAlpha = surf.clearcoatRoughness * surf.clearcoatRoughness;

						// reuse the same pattern for energy conservation used in the dielectric layer
						let clearcoatEnergySS = max( ${this.turquinTexture.sampleConductorFn}( NdotVc, surf.clearcoatRoughness ), 1e-5 );
						let clearcoatBoost = 1.0 + ${cc}( 1.5 ) * ( 1.0 - clearcoatEnergySS ) / clearcoatEnergySS;

						let clearcoatSpecular = ${this.specularBrdf}( Vc, Lc, Hc, vec2( clearcoatAlpha ) ) * clearcoatBoost;
						let clearcoatFresnel = ${fc}( abs( dot( Vc, Hc ) ), ${cc}( 1.5 ) );

						// retrieve specular energy reflected by this layer
						let clearcoatFresnelEnergySS = ${this.turquinTexture.sampleDielectricFn}( NdotVc, surf.clearcoatRoughness, 1.5 ) * clearcoatBoost;

						result += surf.clearcoat * clearcoatFresnel * clearcoatSpecular;
						attenuation *= 1.0 - surf.clearcoat * clearcoatFresnelEnergySS;

					}
				`}

				${Z(`SHEEN`)`
					// sheen
					if ( NdotL > 0.0 && surf.sheen > 0.0 ) {

						result += attenuation * surf.sheen * ${ip}( ctx.V, ctx.L, ctx.H, surf );
						attenuation *= mix( 1.0, ${rp}( ctx.V, ctx.L, surf ), surf.sheen );

					}
				`}

				${Z(`TRANSMISSION`)`
					// transmission
					// handles specular reflection and transmission
					if ( surf.transmission > 0.0 ) {

						let matchedIor = ${Bl}( surf.eta );

						// anisotropic roughness along tangent, bitangent
						let alphaB = surf.roughness * surf.roughness;
						let alphaT = mix( alphaB, 1.0, surf.anisotropy * surf.anisotropy );
						let alpha = vec2( alphaT, alphaB );

						// multiscatter compensation, looked up at the RMS alpha as in the specular lobe below
						let compensationRoughness = sqrt( sqrt( 0.5 * dot( alpha, alpha ) ) );
						var glassBoost = 0.0;
						if ( matchedIor ) {

							glassBoost = 1.0;

						} else if ( surf.thinWall ) {

							// thin wall halves are reflection-shaped so each is compensated with the conductor albedo at its own roughness.
							glassBoost = 1.0 / max( ${this.turquinTexture.sampleConductorFn}( NdotV, compensationRoughness ), 1e-5 );

						} else {

							// volumetric bsdf is scaled by its total reflected + refracted energy
							glassBoost = 1.0 / max( ${this.turquinTexture.sampleTransmissiveFn}( NdotV, compensationRoughness, surf.ior, surf.frontFace ), 1e-5 );

						}

						let fresnelCosine = select( ctx.VdotH, NdotV, surf.thinWall );
						let fresnel = ${this.transmissionFresnel}( fresnelCosine, surf );

						if ( NdotL < 0.0 ) {

							var refraction = vec3f( 0.0 );
							if ( surf.thinWall && ! matchedIor ) {

								// evaluate the flipped reflection, compensated at the remapped roughness
								let wiMirror = vec3f( ctx.L.xy, - ctx.L.z );
								let thinWallAlpha = vec2f( ${Hl}( alphaB, surf.ior ) );
								let thinWallEnergySS = max( ${this.turquinTexture.sampleConductorFn}( NdotV, sqrt( thinWallAlpha.x ) ), 1e-5 );
								refraction = fresnel.transmittance * ${this.specularBrdf}( ctx.V, wiMirror, ctx.H, thinWallAlpha ) / thinWallEnergySS;

							} else if ( ! matchedIor ) {

								// The default BTDF contains the plain dielectric Fresnel complement. Replace it
								// with the colored thin-film-aware coefficient shared by sampling and the PDF.
								let dielectricTransmittance = 1.0 - ${gc}( abs( ctx.VdotH ), surf.eta );
								if ( dielectricTransmittance > EPSILON ) {

									refraction = ${this.specularBtdf}( ctx.V, ctx.L, ctx.H, alpha, surf.eta ) *
										fresnel.transmittance / dielectricTransmittance * glassBoost;

								}

							}

							// the refracted half is not attenuated by the layers above. A volume is entered and exited,
							// so each crossing takes the square root of the color, as in Cycles
							let transmissionTint = select( sqrt( surf.color ), surf.color, surf.thinWall );
							result += ( 1.0 - surf.metalness ) * surf.transmission * refraction * transmissionTint;

						} else {

							// the raw single scatter lobe scaled by the glass compensation boost rather
							// than the opaque dielectric boost
							let specular = ${this.specularBrdf}( ctx.V, ctx.L, ctx.H, alpha );
							let dielectricSpecular = specular * glassBoost;

							let reflection = dielectricSpecular * fresnel.reflectance;

							result += attenuation * ( 1.0 - surf.metalness ) * surf.transmission * reflection;

						}

					}
				`}

				// specular
				// metallic + dielectric + iridescence
				if ( NdotL > 0.0 ) {

					// anisotropic roughness along tangent, bitangent
					let alphaB = surf.roughness * surf.roughness;
					let alphaT = mix( alphaB, 1.0, surf.anisotropy * surf.anisotropy );
					let alpha = vec2( alphaT, alphaB );

					// Sample the single scatter energy for specular. Anisotropic lobes are looked up at the root mean square
					// of their projected alpha over the view azimuth, which is the base roughness when isotropic
					let compensationRoughness = sqrt( sqrt( 0.5 * dot( alpha, alpha ) ) );
					let energySS = max( ${this.turquinTexture.sampleConductorFn}( NdotV, compensationRoughness ), 1e-5 );
					let specular = ${this.specularBrdf}( ctx.V, ctx.L, ctx.H, alpha );

					// metallic with the multiscatter comp
					let metallicBoost = 1.0 + surf.color * ( 1.0 - energySS ) / energySS;
					let metallicSpecular = specular * metallicBoost;
					var metallicReflectance = ${this.conductorFresnel}( ctx.VdotH, surf.color, vec3f( 1.0 ) );

					// dielectric with the multiscatter comp
					let dielectricBoost = 1.0 + surf.f0 * ( 1.0 - energySS ) / energySS;
					let dielectricSpecular = specular * dielectricBoost;

					// KHR_materials_specular: fold the specular color and intensity into the dielectric f0.
					// Schlick is used on both hit sides, matching Cycles - the opaque specular carries no
					// TIR so the energy removed from the base always matches the energy paid back
					let dielectricF0 = min( surf.f0 * surf.specularColor, vec3f( 1.0 ) );
					let dielectricFr = ${pc}( ctx.VdotH, dielectricF0, vec3f( 1.0 ) );
					var dielectricReflectance = surf.specularIntensity * dielectricFr;

					// iridescence
					var filmFresnelMax = 0.0;
					${Z(`IRIDESCENCE`)`
						if ( surf.iridescence > 0.0 ) {

							// the media on either side of the film - air outside and the volume interior
							// as the base on front faces, swapped on back faces so TIR can take effect
							let outsideIor = select( surf.ior, 1.0, surf.frontFace );
							let filmBaseIor = select( 1.0, surf.ior, surf.frontFace );

							let metallicFilmFresnel = ${this.iridescentFresnel}( ctx.VdotH, surf.color, surf.iridescenceIor, outsideIor, surf.iridescenceThickness );
							metallicReflectance = mix( metallicReflectance, metallicFilmFresnel, surf.iridescence );

							let dielectricFilmFresnel = ${this.iridescentFresnel}( ctx.VdotH, vec3f( ${cc}( filmBaseIor ) ), surf.iridescenceIor, outsideIor, surf.iridescenceThickness );
							dielectricReflectance = mix( dielectricReflectance, dielectricFilmFresnel, surf.iridescence );
							filmFresnelMax = max( max( dielectricFilmFresnel.r, dielectricFilmFresnel.g ), dielectricFilmFresnel.b );

						}
					`}

					let metallic = metallicSpecular * metallicReflectance;
					let dielectric = dielectricSpecular * dielectricReflectance;

					// The energy the specular interface takes from the layers below, at the lobe's specular color
					// and intensity. The table holds the albedo at the ior's f0, and the Schlick albedo is linear
					// in f0, so the tinted albedo slides from it toward the conductor albedo at f0 = 1
					let iorEnergySS = ${this.turquinTexture.sampleDielectricFn}( NdotV, compensationRoughness, surf.ior );
					let tintedEnergySS = iorEnergySS + ( dielectricF0 - surf.f0 ) * ( energySS - iorEnergySS ) / ( 1.0 - surf.f0 );
					let fresnelEnergySS = surf.specularIntensity * tintedEnergySS * dielectricBoost;

					result += attenuation * mix( ( 1.0 - surf.transmission ) * dielectric, metallic, surf.metalness );
					attenuation *= ( 1.0 - surf.metalness ) * mix( 1.0 - fresnelEnergySS, vec3f( 1.0 - filmFresnelMax ), surf.iridescence );

				}

				// diffuse
				if ( NdotL > 0.0 ) {

					// the dielectric base mixes diffuse with transmission - the transmissive half
					// is carried by the glass lobe above
					let diffuseVdotH = sqrt( saturate( 0.5 * ( 1.0 + dot( ctx.V, ctx.L ) ) ) );
					let reflection = ${this.diffuseBrdf}( NdotV, NdotL, diffuseVdotH, surf );
					let diffuse = ( 1.0 - surf.transmission ) * reflection;

					result += attenuation * diffuse;

				}

				return result;

			}

		`;t.bsdfSample=s`

			fn bsdfSample( hit: ${Qe}, surf: ${n}, worldWo: vec3f ) -> ${ln} {

				var result: ${ln};
				result.color = vec3f( 0.0 );
				result.direction = vec3f( 0.0 );
				result.pdf = 0.0;

				let wo = normalize( surf.normalInvBasis * worldWo );

				// the view direction in the clearcoat's frame, or the base frame's without clearcoat
				var woClearcoat = wo;
				${Z(`CLEARCOAT`)`
					woClearcoat = normalize( surf.clearcoatInvBasis * worldWo );
				`}

				// TODO: mirror bsdfEval's layer structure - the glass layer should own both its
				// reflection and refraction halves
				// lobe selection weights and cumulative bounds in cascade order:
				// clearcoat, specular, transmission, diffuse
				let weights = ${kc}( wo, wo, woClearcoat, vec3( 0, 0, 1 ), ${Rp}, surf );
				let cdfClearcoat = weights.clearcoat;
				let cdfSpecular = cdfClearcoat + weights.specular;
				let cdfTransmission = cdfSpecular + weights.transmission;
				let cdfTotal = cdfTransmission + weights.diffuse;

				// random samples for lobes
				let lobeSample = ${nc}( ${2} ) * cdfTotal;
				let directionUV = ${rc}( ${3} );

				// output
				var wi: vec3f;
				var wh: vec3f;

				// the sampled lobe's kind, for the bounce limits
				var scatterType = ${1}u;

				// TODO: see if we can clean up these flags so they're not necessary
				var isTransmissionLobe = false;
				var isDead = false;
				${Z(`TRANSMISSION`)`
					var isDeltaTransmission = false;
					var deltaTransmittance = vec3f( 1.0 );
					var deltaProbability = 1.0;
				`}

				// without clearcoat the lobe chain starts at the specular lobe, so the gated "else" chains onto its "if"
				${Z(`CLEARCOAT`)`
					if ( lobeSample <= cdfClearcoat ) {

						// clearcoat
						let clearcoatAlpha = surf.clearcoatRoughness * surf.clearcoatRoughness;
						let whCoat = ${Bt}( woClearcoat, vec2( clearcoatAlpha ), directionUV );
						let wiCoat = - normalize( reflect( woClearcoat, whCoat ) );

						wi = normalize( surf.normalInvBasis * surf.clearcoatBasis * wiCoat );
						wh = normalize( surf.normalInvBasis * surf.clearcoatBasis * whCoat );

						// reflected rays must leave above the geometry surface - flip rays that land
						// below it due to the shading normal. Rays below the shading hemisphere are
						// left as is since their loss is refunded by the energy compensation tables
						let faceNormal = normalize( surf.normalInvBasis * surf.faceNormal );
						let geomDotDir = dot( wi, faceNormal );
						if ( wi.z > 0.0 && geomDotDir < 0.0 ) {

							wi = normalize( wi - 2.0 * geomDotDir * faceNormal );

						}

					} else
				`} if ( lobeSample <= cdfSpecular ) {

					// specular
					// anisotropic roughness along tangent, bitangent
					let alphaB = surf.roughness * surf.roughness;
					let alphaT = mix( alphaB, 1.0, surf.anisotropy * surf.anisotropy );
					let alpha = vec2( alphaT, alphaB );

					wh = ${Bt}( wo, alpha, directionUV );
					wi = - normalize( reflect( wo, wh ) );

					// reflected rays must leave above the geometry surface - flip rays that land
					// below it due to the shading normal. Rays below the shading hemisphere are
					// left as is since their loss is refunded by the energy compensation tables
					let faceNormal = normalize( surf.normalInvBasis * surf.faceNormal );
					let geomDotDir = dot( wi, faceNormal );
					if ( wi.z > 0.0 && geomDotDir < 0.0 ) {

						wi = normalize( wi - 2.0 * geomDotDir * faceNormal );

					}

				} else
				// without transmission the specular "else" chains onto the diffuse "if"
				${Z(`TRANSMISSION`)`
					if ( lobeSample <= cdfTransmission ) {

						// transmission
						isTransmissionLobe = true;

						// anisotropic roughness along tangent, bitangent
						let alphaB = surf.roughness * surf.roughness;
						let alphaT = mix( alphaB, 1.0, surf.anisotropy * surf.anisotropy );
						let alpha = vec2( alphaT, alphaB );

						// sample the half vector first and select reflection or refraction by the
						// facet fresnel, matching Cycles - total internal reflection drives the
						// fresnel to 1 so TIR facets always reflect with a matching pdf
						wh = ${Bt}( wo, alpha, directionUV );

						let fresnelCosine = select( dot( wo, wh ), wo.z, surf.thinWall );
						let fresnel = ${this.transmissionFresnel}( fresnelCosine, surf );

						let fresnelSample = ( lobeSample - cdfSpecular ) / ( cdfTransmission - cdfSpecular );
						let doReflect = fresnelSample < fresnel.reflectProbability;
						scatterType = select( ${2}u, ${1}u, doReflect );
						if ( doReflect ) {

							wi = - normalize( reflect( wo, wh ) );

						} else if ( ${Bl}( surf.eta ) ) {

							// With no IOR boundary, rough transmission collapses to straight-through
							// delta transmission independent of the sampled microfacet.
							wi = - wo;
							wh = vec3f( 0.0, 0.0, 1.0 );
							isDeltaTransmission = true;
							deltaTransmittance = fresnel.transmittance;
							deltaProbability = 1.0 - fresnel.reflectProbability;

						} else if ( surf.thinWall ) {

							// model the double refraction as a single reflection flipped through the
							// surface at the remapped thin wall roughness
							let thinWallAlpha = vec2f( ${Hl}( alphaB, surf.ior ) );
							wh = ${Bt}( wo, thinWallAlpha, directionUV );
							wi = - normalize( reflect( wo, wh ) );
							wi = vec3f( wi.xy, - wi.z );

						} else {

							wi = refract( - wo, wh, surf.eta );

							// "refract" returns zero on total internal reflection, so reflect instead and let "isDead" drop it
							if ( dot( wi, wi ) == 0.0 ) {

								wi = - normalize( reflect( wo, wh ) );

							}

						}

						// reflected rays must leave above the geometry surface and transmitted rays below it - flip rays
						// that land on the wrong side of it due to the shading normal, as the other lobes do
						let faceNormal = normalize( surf.normalInvBasis * surf.faceNormal );
						let geomDotDir = dot( wi, faceNormal );
						if ( ( wi.z > 0.0 ) != ( geomDotDir > 0.0 ) ) {

							wi = normalize( wi - 2.0 * geomDotDir * faceNormal );

						}

						// the facet choice must agree with the resulting hemisphere - reflection above,
						// transmission below. Mismatched samples are dropped since their loss is
						// refunded by the energy compensation tables
						isDead = doReflect != ( wi.z > 0.0 );

					} else
				`} if ( lobeSample <= cdfTotal ) {

					// diffuse
					// all diffuse BRDF variants share the EON sampling proposal
					scatterType = ${0}u;
					wi = ${Yf}( wo, surf.diffuseRoughness, directionUV );
					wh = normalize( wi + wo );

					// reflected rays must leave above the geometry surface - flip rays that land
					// below it due to the shading normal. Rays below the shading hemisphere are
					// left as is since their loss is refunded by the energy compensation tables
					let faceNormal = normalize( surf.normalInvBasis * surf.faceNormal );
					let geomDotDir = dot( wi, faceNormal );
					if ( wi.z > 0.0 && geomDotDir < 0.0 ) {

						wi = normalize( wi - 2.0 * geomDotDir * faceNormal );

					}

				}

				let worldWi = normalize( surf.normalBasis * wi );
				${Z(`TRANSMISSION`)`
					if ( isDeltaTransmission ) {

						// Cycles represents a singular event with a large matching BSDF and PDF. Their
						// ratio preserves throughput while forward MIS correctly gives the event full weight.
						let transmissionTint = select( sqrt( surf.color ), surf.color, surf.thinWall );
						result.color = ( 1.0 - surf.metalness ) * surf.transmission * transmissionTint *
							deltaTransmittance * ${zp};
						result.direction = worldWi;
						result.pdf = weights.transmission * deltaProbability * ${zp};

					} else
				`} {

					// evaluate the shared eval / pdf function for the sampled direction so the sample
					// and light-sampling paths can never disagree on color or pdf
					result = ${t.bsdfEvalPdf}( hit, surf, worldWo, worldWi );

				}

				// mismatched glass facets and reflection lobe samples that land below the
				// hemisphere carry no energy - their loss is refunded by the compensation tables
				let invalid = isDead || ( ! isTransmissionLobe && wi.z <= 0.0 );
				result.color *= select( 1.0, 0.0, invalid );
				result.scatterType = scatterType;

				return result;

			}

		`,t.bsdfEvalPdf=s`

			fn bsdfEvalPdf( hit: ${Qe}, surf: ${n}, worldWo: vec3f, worldWi: vec3f ) -> ${ln} {

				var result: ${ln};
				result.color = vec3f( 0.0 );
				result.direction = worldWi;
				result.pdf = 0.0;

				let wo = normalize( surf.normalInvBasis * worldWo );
				let wi = normalize( surf.normalInvBasis * worldWi );

				let isTransmission = wi.z < 0.0;
				if ( isTransmission && ${Bl}( surf.eta ) ) {

					// Delta transmission has no finite solid-angle BSDF or PDF. It is handled
					// explicitly by bsdfSample, matching PBRT-v4's eta == 1 path.
					return result;

				}

				// reconstruct the half vector bsdfSample would have used for this direction -
				// reflections use the standard half vector while refractions use the generalized
				// form scaled by the ior ratio, oriented into the upper hemisphere
				var wh: vec3f;
				if ( ! isTransmission ) {

					wh = normalize( wo + wi );

				} else ${Z(`TRANSMISSION`)`
					if ( surf.thinWall ) {

						// thin wall transmission is modeled as a reflection flipped through the surface
						wh = normalize( wo + vec3f( wi.xy, - wi.z ) );

					} else
				`} {

					wh = normalize( wi + wo * surf.eta );
					wh *= sign( wh.z );

				}

				// the view direction in the clearcoat's frame, or the base frame's without clearcoat
				var woClearcoat = wo;
				${Z(`CLEARCOAT`)`
					woClearcoat = normalize( surf.clearcoatInvBasis * worldWo );
				`}

				let weights = ${kc}( wo, wo, woClearcoat, vec3( 0, 0, 1 ), ${Rp}, surf );

				// TODO: mirror bsdfEval's layer structure - the glass layer should own both its
				// reflection and refraction halves
				// pdf mixture - every lobe that can produce the direction contributes its share,
				// in the same cascade order and with the same terms as bsdfSample

				${Z(`CLEARCOAT`)`
					// clearcoat
					if ( weights.clearcoat > 0.0 ) {

						// the clearcoat lobe evaluates in its own frame
						let toClearcoatMat = surf.clearcoatInvBasis * surf.normalBasis;
						let wiClearcoat = normalize( toClearcoatMat * wi );
						if ( wiClearcoat.z > 0.0 ) {

							let whClearcoat = normalize( toClearcoatMat * wh );
							let clearcoatAlpha = surf.clearcoatRoughness * surf.clearcoatRoughness;
							result.pdf += weights.clearcoat * ${lt}( woClearcoat, whClearcoat, vec2( clearcoatAlpha ) );

						}

					}
				`}

				// specular
				if ( weights.specular > 0.0 && wi.z > 0.0 ) {

					// anisotropic roughness along tangent, bitangent
					let alphaB = surf.roughness * surf.roughness;
					let alphaT = mix( alphaB, 1.0, surf.anisotropy * surf.anisotropy );
					let alpha = vec2( alphaT, alphaB );

					result.pdf += weights.specular * ${lt}( wo, wh, alpha );

				}

				${Z(`TRANSMISSION`)`
					// transmission
					if ( weights.transmission > 0.0 ) {

						// anisotropic roughness along tangent, bitangent
						let alphaB = surf.roughness * surf.roughness;
						let alphaT = mix( alphaB, 1.0, surf.anisotropy * surf.anisotropy );
						let alpha = vec2( alphaT, alphaB );

						// the glass lobe selects reflection or refraction by the facet fresnel so
						// each side carries the corresponding share of the transmission pdf
						let fresnelCosine = select( dot( wo, wh ), wo.z, surf.thinWall );
						let fresnel = ${this.transmissionFresnel}( fresnelCosine, surf );

						if ( wi.z > 0.0 ) {

							result.pdf += weights.transmission * fresnel.reflectProbability * ${lt}( wo, wh, alpha );

						} else if ( surf.thinWall ) {

							// the flipped reflection shares the reflection pdf at the remapped roughness
							let thinWallAlpha = vec2f( ${Hl}( alphaB, surf.ior ) );
							result.pdf += weights.transmission * ( 1.0 - fresnel.reflectProbability ) * ${lt}( wo, wh, thinWallAlpha );

						} else {

							result.pdf += weights.transmission * ( 1.0 - fresnel.reflectProbability ) * ${Le}( wo, wi, wh, alpha, surf.eta );

						}

					}
				`}

				// diffuse
				if ( weights.diffuse > 0.0 ) {

					result.pdf += weights.diffuse * ${Xf}( wo, wi, surf.diffuseRoughness );

				}

				//

				// construct the scatter context
				var ctx: ${We};
				ctx.V = wo;
				ctx.L = wi;
				ctx.H = wh;
				ctx.VdotH = saturate( dot( wo, wh ) );

				// evaluate the bsdf for the direction
				result.color = ${r}( ctx, surf ) * abs( wi.z );

				return result;

			}

		`,t.getHitOpacity=Zl,t.getHitTransmission=Ql,t.getHitEmission=nu;let i=K(`shadingModel.storage.materials`);t.getMaterialMedium=s`

			fn getMaterialMedium( materialIndex: u32 ) -> ${Pe} {

				let material = &${i}[ materialIndex ];
				var medium: ${Pe};
				medium.extinction = ${pl}( material.attenuationColor, material.attenuationDistance );
				medium.fogVolume = material.fogVolume != 0;
				medium.multiscatterColor = material.multiscatterColor;
				medium.scatterStrength = material.scatterStrength;
				medium.scatterAnisotropy = material.scatterAnisotropy;
				medium.volume = medium.fogVolume || ( material.transmission > 0.0 && material.thinWall == 0 );
				return medium;

			}

		`,t.applyDispersion=ru,t.isAuxSurface=Fo,t.isMatte=s`

			fn isMatte( surf: ${n} ) -> bool {

				return surf.matte;

			}

		`}getField(e,t,n){return t in e?e[t]:n}isVolumeMaterial(e){let t=!!e.isFogVolumeMaterial;return(this.getField(e,`thickness`,0)!==0||this.getField(e,`attenuationDistance`,1/0)!==1/0)&&e.transmission>0||t}detectFeatures(e,t){super.detectFeatures(e,t),e.isFogVolumeMaterial&&t.setUsed(`FOG`),(this.getField(e,`clearcoat`,0)>0||e.clearcoatNode)&&t.setUsed(`CLEARCOAT`),(this.getField(e,`sheen`,0)>0||e.sheenNode)&&t.setUsed(`SHEEN`),(this.getField(e,`iridescence`,0)>0||e.iridescenceNode)&&t.setUsed(`IRIDESCENCE`),(this.getField(e,`anisotropy`,0)>0||e.anisotropyNode)&&t.setUsed(`ANISOTROPY`),(this.getField(e,`transmission`,0)>0||e.transmissionNode)&&t.setUsed(`TRANSMISSION`),this.getField(e,`scatterStrength`,0)>0&&t.setUsed(`SUBSURFACE`),this.getEmissiveLuminance(e)>0&&t.setUsed(`EMISSIVE_TRIANGLES`),(e.transparent||e.alphaTest>0)&&t.setUsed(`ALPHA_TEST`)}getEmissiveLuminance(e){return!e||e.isFogVolumeMaterial||!(e.emissive||e.emissiveNode)?0:e.emissiveNode?1:(nn.getLuminanceCoefficients(Lp),Ip.setFromColor(e.emissive).dot(Lp)*this.getField(e,`emissiveIntensity`,1))}writeMaterialsBuffer(e){let t=0,n=Math.max(e.length,2),r=new Float32Array(n*this.structs.material.proxyNode.getLength()),i=new Int32Array(r.buffer);for(let n=0,a=e.length;n<a;n++){let a=e[n],o=!!a.isFogVolumeMaterial;`color`in a?(r[t++]=a.color.r,r[t++]=a.color.g,r[t++]=a.color.b):(r[t++]=1,r[t++]=1,r[t++]=1),i[t++]=this.getTextureDescriptor(a,`map`),r[t++]=this.getField(a,`metalness`,0),i[t++]=this.getTextureDescriptor(a,`metalnessMap`),r[t++]=this.getField(a,`roughness`,0),i[t++]=this.getTextureDescriptor(a,`roughnessMap`),r[t++]=this.getField(a,`ior`,1.5),r[t++]=this.getField(a,`transmission`,0),i[t++]=this.getTextureDescriptor(a,`transmissionMap`),r[t++]=this.getField(a,`emissiveIntensity`,0),`emissive`in a?(r[t++]=a.emissive.r,r[t++]=a.emissive.g,r[t++]=a.emissive.b):(r[t++]=0,r[t++]=0,r[t++]=0),i[t++]=this.getTextureDescriptor(a,`emissiveMap`),i[t++]=a.normalNode?-1:this.getTextureDescriptor(a,`normalMap`),t++,`normalScale`in a?(r[t++]=a.normalScale.x,r[t++]=a.normalScale.y):(r[t++]=1,r[t++]=1),r[t++]=this.getField(a,`clearcoat`,0),i[t++]=this.getTextureDescriptor(a,`clearcoatMap`),i[t++]=a.clearcoatNormalNode?-1:this.getTextureDescriptor(a,`clearcoatNormalMap`),t++,`clearcoatNormalScale`in a?(r[t++]=a.clearcoatNormalScale.x,r[t++]=a.clearcoatNormalScale.y):(r[t++]=1,r[t++]=1),r[t++]=this.getField(a,`clearcoatRoughness`,0),i[t++]=this.getTextureDescriptor(a,`clearcoatRoughnessMap`),i[t++]=this.getTextureDescriptor(a,`iridescenceMap`),i[t++]=this.getTextureDescriptor(a,`iridescenceThicknessMap`),r[t++]=this.getField(a,`iridescence`,0),r[t++]=this.getField(a,`iridescenceIOR`,1.3),r[t++]=this.getField(a,`iridescenceThicknessMinimum`,100),r[t++]=this.getField(a,`iridescenceThicknessMaximum`,400),r[t++]=this.getField(a,`diffuseRoughness`,0),r[t++]=this.getField(a,`dispersion`,0),`specularColor`in a?(r[t++]=a.specularColor.r,r[t++]=a.specularColor.g,r[t++]=a.specularColor.b):(r[t++]=1,r[t++]=1,r[t++]=1),i[t++]=this.getTextureDescriptor(a,`specularColorMap`),r[t++]=this.getField(a,`specularIntensity`,1),i[t++]=this.getTextureDescriptor(a,`specularIntensityMap`);let s=this.getField(a,`thickness`,0)===0&&this.getField(a,`attenuationDistance`,1/0)===1/0;if(i[t++]=Number(s),t++,o?(r[t++]=Math.exp(-1),r[t++]=Math.exp(-1),r[t++]=Math.exp(-1)):`attenuationColor`in a?(r[t++]=a.attenuationColor.r,r[t++]=a.attenuationColor.g,r[t++]=a.attenuationColor.b):(r[t++]=1,r[t++]=1,r[t++]=1),o?r[t++]=a.density>0?1/a.density:1/0:r[t++]=this.getField(a,`attenuationDistance`,1/0),i[t++]=this.getTextureDescriptor(a,`alphaMap`),r[t++]=a.opacity,r[t++]=a.alphaTest,this.isVolumeMaterial(a))r[t++]=0;else switch(a.side){case 0:r[t++]=1;break;case 1:r[t++]=-1;break;case 2:r[t++]=0}i[t++]=Number(this.getField(a,`matte`,!1)),r[t++]=this.getField(a,`sheen`,0),t+=2,`sheenColor`in a?(r[t++]=a.sheenColor.r,r[t++]=a.sheenColor.g,r[t++]=a.sheenColor.b):(r[t++]=0,r[t++]=0,r[t++]=0),i[t++]=this.getTextureDescriptor(a,`sheenColorMap`),r[t++]=this.getField(a,`sheenRoughness`,0),i[t++]=this.getTextureDescriptor(a,`sheenRoughnessMap`),i[t++]=Number(a.vertexColors),i[t++]=Number(a.flatShading),i[t++]=Number(a.transparent),i[t++]=Number(o),r[t++]=this.getField(a,`anisotropy`,0),r[t++]=this.getField(a,`anisotropyRotation`,0),i[t++]=this.getTextureDescriptor(a,`anisotropyMap`),i[t++]=this.getTextureDescriptor(a,`bumpMap`),r[t++]=this.getField(a,`bumpScale`,1),t++,t+=this.writeTextureMatrixToArray(a,`map`,r,t),t+=this.writeTextureMatrixToArray(a,`metalnessMap`,r,t),t+=this.writeTextureMatrixToArray(a,`roughnessMap`,r,t),t+=this.writeTextureMatrixToArray(a,`transmissionMap`,r,t),t+=this.writeTextureMatrixToArray(a,`emissiveMap`,r,t),t+=this.writeTextureMatrixToArray(a,`normalMap`,r,t),t+=this.writeTextureMatrixToArray(a,`clearcoatMap`,r,t),t+=this.writeTextureMatrixToArray(a,`clearcoatNormalMap`,r,t),t+=this.writeTextureMatrixToArray(a,`clearcoatRoughnessMap`,r,t),t+=this.writeTextureMatrixToArray(a,`sheenColorMap`,r,t),t+=this.writeTextureMatrixToArray(a,`sheenRoughnessMap`,r,t),t+=this.writeTextureMatrixToArray(a,`iridescenceMap`,r,t),t+=this.writeTextureMatrixToArray(a,`iridescenceThicknessMap`,r,t),t+=this.writeTextureMatrixToArray(a,`specularColorMap`,r,t),t+=this.writeTextureMatrixToArray(a,`specularIntensityMap`,r,t),t+=this.writeTextureMatrixToArray(a,`alphaMap`,r,t),t+=this.writeTextureMatrixToArray(a,`anisotropyMap`,r,t),t+=this.writeTextureMatrixToArray(a,`bumpMap`,r,t);let c=o?a.color:this.getField(a,`multiscatterColor`,null);r[t++]=c?c.r:1,r[t++]=c?c.g:1,r[t++]=c?c.b:1,r[t++]=this.getField(a,`scatterStrength`,0),r[t++]=this.getField(a,`scatterAnisotropy`,0),i[t++]=this.materialGraphs.getGraphIndex(a),t+=2}return{materialData:i}}},Vp=new T;function Hp(e,t,n=null){for(let r=-1;r<=1;r+=2)for(let i=-1;i<=1;i+=2)Vp.set(r,i,0).applyMatrix4(e.projectionMatrixInverse),n&&Vp.applyMatrix4(n),t.expandByPoint(Vp);return t}var Up=new y,Wp=new xe,Gp=new M,Kp=new E,qp=new E,Jp=new M,Yp=new y,Xp=new E,Zp=new E,Qp=250,$p=16,em=1.15,tm=2,nm=4096,rm={strategy:2,targetLeafSize:5},im=4,am=0,om=1,sm=2;function cm(e){let t=Tf([e]),n=new Map;return e.traverse(e=>{let{geometry:r}=e;e.isBatchedMesh?e._geometryInfo.forEach((t,i)=>{if(t.active&&!e.boundsTrees?.[i]){let a=e.getGeometryRangeAt(i);n.set(t,{geometry:r,options:{...rm,range:a},triangles:a.count/3,setBVH:t=>{e.boundsTrees=e.boundsTrees||[],e.boundsTrees[i]=t}})}}):e.isMesh&&!e.isSkinnedMesh&&!e.morphTargetInfluences&&!r.boundsTree&&!t.has(r)&&n.set(r,{geometry:r,options:rm,triangles:(r.index?r.index.count:r.attributes.position.count)/3,setBVH:e=>{r.boundsTree=e}})}),n}var lm=class{constructor(e,t){this.key=t,this.renderer=e,this.texture=null,this.hash=null;let n=new S(of([1,1,1,1]),1,1);n.type=me,n.minFilter=Fe,n.magFilter=Fe,this.colorTex=n}dispose(){this.colorTex.dispose(),this.texture?.dispose()}setFromScene(e){let{renderer:t,key:n,colorTex:r}=this,i=e[n],a=``;if(!i){let e=t.getClearAlpha();t.getClearColor(Wp),r.image.data.set(of([Wp.r,Wp.g,Wp.b,e])),i=r,a=r.image.data.join(),r.needsUpdate=a!==this.hash}else if(i.isColor)r.image.data.set(of([i.r,i.g,i.b,1])),i=r,a=r.image.data.join(),r.needsUpdate=a!==this.hash;else if(i.isCubeTexture){a=null;let e=new af(t);i=e.generate(i),e.dispose()}else if(i.isRenderTargetTexture){a=null;let{width:e,height:n}=i.image,r=new S(null,e,n,le,i.type);r.colorSpace=i.colorSpace,r.minFilter=Fe,r.magFilter=Fe,r.source.dataReady=!1,r.needsUpdate=!0,t.copyTextureToTexture(i,r),i=r}else a=i.uuid+`_`+i.version,a!==this.hash&&(i=i.clone(),i.minFilter=Fe,i.magFilter=Fe);let o=a===null||a!==this.hash;if(o){let e=i.isRenderTarget?i.texture:i;e.wrapS=d,e.wrapT=He,this.texture?.dispose(),this.texture=i,this.hash=a}return o}};function um(e){let t=$t(0),n=tn([],`mat4`),r=tn([],`mat4`),i=tn([],`vec4`);return{fn:s`
		fn getCameraRay( pixel: vec2u, sample: vec2f, resolution: vec2f, ray: ptr<function, ${J}> ) -> bool {

			let point = vec2f( pixel ) + sample;

			for ( var i = 0u; i < ${t}u; i ++ ) {

				let viewport = ${i}[ i ];
				let viewportMax = viewport.xy + viewport.zw;
				if ( all( point >= viewport.xy ) && all( point < viewportMax ) ) {

					let cameraUv = ( point - viewport.xy ) / viewport.zw;
					let ndc = cameraUv * 2.0 - vec2f( 1.0 );
					*ray = ${ro}( ndc, ${n}[ i ], ${r}[ i ] );
					return true;

				}

			}

			return false;

		}
	`,update:()=>{let{cameras:a}=e,o=t.value!==a.length;for(t.value=a.length;i.array.length<a.length;)i.array.push(new oe),n.array.push(new E),r.array.push(new E);n.array.length=a.length,r.array.length=a.length,i.array.length=a.length;for(let e=0;e<a.length;e++){let t=a[e],o=t.viewport;t.coordinateSystem=x,t.updateMatrixWorld(),t.updateProjectionMatrix(),n.array[e].copy(t.matrixWorld),r.array[e].copy(t.projectionMatrixInverse),i.array[e].copy(o)}return o},getRayOriginBounds:(t,n)=>{n.copy(e.matrixWorld),Xp.copy(e.matrixWorld).invert();for(let n of e.cameras)Zp.multiplyMatrices(Xp,n.matrixWorld),Hp(n,t,Zp);return t}}}var dm=class extends Je{get maxBounces(){return this._pathTracer.maxBounces}set maxBounces(e){this._pathTracer.maxBounces=e,this.reset()}get frameBudget(){return this._pathTracer.frameBudget}set frameBudget(e){this._pathTracer.frameBudget=e}get frameTime(){return this._pathTracer.timing.frameTime}get maxTransparentBounces(){return this._pathTracer.maxTransparentBounces}set maxTransparentBounces(e){this._pathTracer.maxTransparentBounces=e,this.reset()}get maxDiffuseBounces(){return this._pathTracer.maxDiffuseBounces}set maxDiffuseBounces(e){this._pathTracer.maxDiffuseBounces=e,this.reset()}get maxGlossyBounces(){return this._pathTracer.maxGlossyBounces}set maxGlossyBounces(e){this._pathTracer.maxGlossyBounces=e,this.reset()}get maxTransmissiveBounces(){return this._pathTracer.maxTransmissiveBounces}set maxTransmissiveBounces(e){this._pathTracer.maxTransmissiveBounces=e,this.reset()}get maxSubsurfaceBounces(){return this._pathTracer.maxSubsurfaceBounces}set maxSubsurfaceBounces(e){this._pathTracer.maxSubsurfaceBounces=e,this.reset()}get maxFogBounces(){return this._pathTracer.maxFogBounces}set maxFogBounces(e){this._pathTracer.maxFogBounces=e,this.reset()}get maxSamples(){return this._pathTracer.maxSamples}set maxSamples(e){this._pathTracer.maxSamples=e,this._denoiser?.reset(),this._lastSampleCounts.finished=0}get complete(){let e=this._denoiser;return this._lastSampleCounts.finished>=1&&(!e||e.complete)}async getSampleCountsAsync(){let e=this._pathTracer;this._flushReset();let t=this._lastSampleCounts,n=await e.getSampleCountsAsync();return t.min=n.min,t.max=n.max,t.avg=n.avg,t.finished=n.finished,t.renderTime=this.getRenderTime(),t.elapsedTime=Math.max(this._resetTime,0),t.samplesPerSecond=t.renderTime>0?1e3*t.avg/t.renderTime:0,{...t}}get transmissiveBackground(){return this._transmissiveBackground}set transmissiveBackground(e){this._transmissiveBackground!==e&&(this._transmissiveBackground=e,this._pathTracer.setTransmissiveBackground(e),this.reset())}get filterGlossyFactor(){return this._filterGlossyFactor}set filterGlossyFactor(e){this._filterGlossyFactor!==e&&(this._filterGlossyFactor=e,this._pathTracer.setFilterGlossy(e))}get multipleImportanceSampling(){return this._multipleImportanceSampling}set multipleImportanceSampling(e){this._multipleImportanceSampling!==e&&this.setMultipleImportanceSampling(e)}get clampDirect(){return this._clampDirect}set clampDirect(e){e=Math.max(0,e),this._clampDirect!==e&&(this._clampDirect=e,this._pathTracer.setClamping(e,this._clampIndirect))}get clampIndirect(){return this._clampIndirect}set clampIndirect(e){e=Math.max(0,e),this._clampIndirect!==e&&(this._clampIndirect=e,this._pathTracer.setClamping(this._clampDirect,e))}get fadeState(){return this._fadeState}get lowResTarget(){return this._lowResTarget}get lowResMode(){return this._pathTracer.lowResMode}get compiling(){return this._pathTracer.compiling}get textureAtlas(){return this._shadingModel.textureAtlas}useMegakernel(e){let t=this._pathTracer.maxSamples;this._pathTracer.dispose(),this._pathTracer=e?new ku(this._renderer):new ad(this._renderer),this._pathTracer.maxSamples=t,this._timingCount=0,this._pathTracer.setBVHData(this._bvhData),this._pathTracer.setLightsInfo(this._lightsInfo),this._pathTracer.setBackgroundInfo(this._backgroundInfo),this._pathTracer.setShadingModel(this._shadingModel),this._pathTracer.setCameraUniforms(this._cameraUniforms),this._pathTracer.setRandom(this._random),this._pathTracer.setMultipleImportanceSampling(this.multipleImportanceSampling),this._pathTracer.setTransmissiveBackground(this._transmissiveBackground),this._pathTracer.setFilterGlossy(this._filterGlossyFactor),this._pathTracer.setClamping(this._clampDirect,this._clampIndirect),this._pathTracer.setAccumulateAux(!!(this._denoiser&&this._denoiser.useAuxiliaryBuffers)),this.setCamera(this.camera),this.reset()}constructor(e){super(),this._renderer=e,this._timer=new St,typeof document<`u`&&this._timer.connect(document),this._environmentCache=new lm(e,`environment`),this._backgroundCache=new lm(e,`background`),this._resetTime=-1,this._clearPending=!1,this._fadeState=0,this._lastSampleCounts={min:0,max:0,avg:0,finished:0,samplesPerSecond:0,renderTime:0,elapsedTime:0},this._size=new y,this._renderTime=0,this._renderedLastCall=!1,this._renderWatchdog=new sf(()=>{this._timer.update(),this._renderedLastCall&&(this._renderTime+=1e3*this._timer.getDelta()),this._renderedLastCall=!1}),this._blitQuad=new Po(new Xs),this._timingCount=0,this._frameTimeTotal=0,this._frameWorkTotal=0,this._frameTimeCount=0,this._warnedTimestamps=!1,this._fullFrameBudget=null,this._lowResTarget=zo(`Low Res Preview`),this._lightsInfo=new Qd,this._backgroundInfo=new $d,this._cameraUniforms={viewMatrix:l(new E),worldMatrix:l(new E),normalMatrix:l(new ne),position:l(new T),projectionMatrix:l(new E),projectionMatrixInverse:l(new E),near:l(0),far:l(0)},this._pathTracer=new ad(e),this._pathTracer.setLightsInfo(this._lightsInfo),this._pathTracer.setBackgroundInfo(this._backgroundInfo),this._pathTracer.setCameraUniforms(this._cameraUniforms),this._denoiser=null,this._upscaler=null,this._inputTarget=null,this._onDenoiserProgress=e=>this.dispatchEvent({type:`progress`,stage:`denoising`,progress:e.progress}),this._stage=am,this._sceneAbortController=new AbortController,this.minSamples=1,this.renderDelay=16,this.fadeDuration=250,this.dynamicLowRes=!0,this.adaptiveFrameBudget=!0,this.targetFrameTime=16,this.renderScale=1,this.interpolateDisplay=!0,this.synchronizeRenderSize=!0,this.renderToCanvas=!0,this.generateMissingAttributes=!0,this.commonAttributes=[`normal`,`tangent`],this.stableNoise=!0,this.pause=!1,this.filterGlossyFactor=1,this._clampDirect=0,this._clampIndirect=10,this.multipleImportanceSampling=!0,this.transmissiveBackground=1,this._random=Rs,this._shadingModel=new Bp,this._cameraWorldMatrix=l(new E),this._cameraProjectionInverse=l(new E),this._cameraRayFnHandle=null,this._BVHWorker=null,this._lastCompleteCheck=0,this._wasComplete=!1,this.setShadingModel(this._shadingModel),this.setRandom(this._random),this.scene=new fe,this._bvhData=new kf(this.scene,this._shadingModel),this._bvhData.update(),this._pathTracer.setBVHData(this._bvhData),this.setCamera(new Ge)}setMultipleImportanceSampling(e){this._multipleImportanceSampling=e,this._pathTracer.setMultipleImportanceSampling(e),this.reset()}setDenoiser(e){this._denoiser?.reset(),this._denoiser?.removeEventListener(`progress`,this._onDenoiserProgress),this._denoiser=e,e&&(e.init(this._renderer),e.addEventListener(`progress`,this._onDenoiserProgress)),this._pathTracer.setAccumulateAux(!!(e&&e.useAuxiliaryBuffers)),this._updateInputTarget(),this.reset()}setUpscaler(e){this._upscaler=e,e&&e.init(this._renderer),this._updateInputTarget()}_updateInputTarget(){let e=!!(this._denoiser||this._upscaler);e&&!this._inputTarget?this._inputTarget=new sn(1,1,{type:me,depthBuffer:!1}):!e&&this._inputTarget&&(this._inputTarget.dispose(),this._inputTarget=null)}_upscale(e,t){let n=this._denoiser?.texture??this._renderInput();this._upscaler.upscale(n,this.camera,e,t)}_renderInput(){return this.renderTo(this._inputTarget,{output:`accumulated`}),this._inputTarget.texture}async setScene(e,t){this._sceneAbortController.abort(),this._sceneAbortController=new AbortController;let{signal:n}=this._sceneAbortController;this._setStage(am),this._denoiser?.reset();try{let r=cm(e);if(this._BVHWorker&&r.size>0){if(await this._buildBVHsInWorkers(r,n),n.aborted)return}else r.forEach(({geometry:e,options:t,setBVH:n})=>{n(new ia(e,t))});await this._setBuiltScene(e,t,n)}catch(e){throw n.aborted||(this._setStage(om),this.updateMaterials()),e}}setBVHWorker(e){this._BVHWorker=e}async _buildBVHsInWorkers(e,t){let n=[...e.values()],r=[];for(let e=0,t=Math.min(im,n.length);e<t;e++)r.push(new this._BVHWorker);let i=n.reduce((e,t)=>e+t.triangles,0),a=0,o=async e=>{for(;n.length>0;){let{geometry:t,options:r,triangles:o,setBVH:s}=n.shift(),c=0,l=e=>{a+=(e-c)*o,c=e,this.dispatchEvent({type:`progress`,stage:`building`,progress:a/i})};s(await e.generate(t,{...r,onProgress:l})),l(1)}},s=new Promise(e=>t.addEventListener(`abort`,e));try{await Promise.race([s,Promise.all(r.map(o))])}finally{n.length=0,r.forEach(e=>e.dispose())}}async _setBuiltScene(e,t,n){e.updateMatrixWorld(!0),t.updateMatrixWorld(),e.traverse(e=>{this.generateMissingAttributes&&e.geometry?.isBufferGeometry&&Nf(e.geometry,this.commonAttributes),e.isSkinnedMesh&&(e.boundsTree?(e.boundsTree.refit(),e.boundingBox===null&&(e.boundingBox=new M),e.boundsTree.getBoundingBox(e.boundingBox)):e.computeBoundingBox())});let{_shadingModel:r}=this,i=new kf(e,r);if(await i.update(),n.aborted){i.dispose();return}r.updateMaterials(e,this._renderer),i.updateMaterialIndices(),this._setStage(om),this._bvhData&&this._bvhData.dispose(),this.scene=e,this._bvhData=i,this._pathTracer.setBVHData(i),this._updateEmissiveTriangles(),this.setCamera(t),this.updateEnvironment(),this.updateLights()}getShadingModel(){return this._shadingModel}setShadingModel(e){this._shadingModel=e,e.updateFunctions();let{_bvhData:t,_renderer:n,scene:r}=this;t&&(e.updateMaterials(r,n),t.setShadingModel(e),this._updateEmissiveTriangles()),this._pathTracer.setShadingModel(e),this.reset()}setRandom(e){this._random=e,this._pathTracer.setRandom(e),this.reset()}setCamera(e){if(this.camera=e,e.getCameraRayFn)this._cameraRayFnHandle=e.getCameraRayFn();else if(e.isArrayCamera)this._cameraRayFnHandle=um(e);else{let{_cameraWorldMatrix:t,_cameraProjectionInverse:n}=this;this._cameraRayFnHandle={update:()=>(e.coordinateSystem=x,e.updateMatrixWorld(),(e.isOrthographicCamera||e.isPerspectiveCamera)&&e.updateProjectionMatrix(),t.value.copy(e.matrixWorld),n.value.copy(e.projectionMatrixInverse),!1),fn:s`
					fn getCameraRay( pixel: vec2u, sample: vec2f, resolution: vec2f, ray: ptr<function, ${J}> ) -> bool {

						let uv = ( vec2f( pixel ) + sample ) / resolution;
						let ndc = uv * 2.0 - vec2f( 1.0 );
						*ray = ${ro}( ndc, ${t}, ${n} );
						return true;

					}
				`,getRayOriginBounds:e.isPerspectiveCamera||e.isOrthographicCamera?(t,n)=>(n.copy(e.matrixWorld),Hp(e,t)):null}}this._bvhData.fns.getCameraRay=this._cameraRayFnHandle.fn,this._cameraRayFnHandle.update(),this._updateCameraUniforms(),this._updateCameraInVolume(),this._pathTracer.rebuild(),this.reset()}updateMaterials(){let{_bvhData:e,_renderer:t,_shadingModel:n,scene:r}=this,i=n.updateMaterials(r,t);e.updateMaterialIndices(),this._updateEmissiveTriangles(),i&&this._pathTracer.rebuild(),this._updateCameraInVolume(),this.reset()}updateTransforms(){this.scene.updateMatrixWorld(!0),this._bvhData.updateTransforms(),this._updateEmissiveTriangles(),this._updateCameraInVolume(),this.reset()}updateCamera(){let{_cameraRayFnHandle:e,_pathTracer:t}=this;e.update()&&t.rebuild(),this._updateCameraUniforms(),this._updateCameraInVolume(),this.reset()}_updateCameraUniforms(){let{camera:e,_cameraUniforms:t}=this;t.viewMatrix.value.copy(e.matrixWorldInverse),t.worldMatrix.value.copy(e.matrixWorld),t.normalMatrix.value.getNormalMatrix(e.matrixWorldInverse),t.position.value.setFromMatrixPosition(e.matrixWorld),t.projectionMatrix.value.copy(e.projectionMatrix),t.projectionMatrixInverse.value.copy(e.projectionMatrixInverse),t.near.value=e.near??0,t.far.value=e.far??0}_updateEmissiveTriangles(){this._lightsInfo.emissiveTriangles.update(this._bvhData)}_updateCameraInVolume(){let{_cameraRayFnHandle:e,_bvhData:t,_shadingModel:n,_pathTracer:r,scene:i}=this,a=!!e.getRayOriginBounds;a&&e.getRayOriginBounds(Gp.makeEmpty(),Kp);let o=!1;i.traverse(e=>{o||!e.isMesh||(Array.isArray(e.material)?e.material:[e.material]).some(e=>n.isVolumeMaterial(e))&&(o=!a||t.boxIntersectsMesh(Gp,Kp,e))}),r.cameraInVolume=o}updateEnvironment(){let{_lightsInfo:e,_backgroundInfo:t,scene:n,_environmentCache:r,_backgroundCache:i}=this,{envInfo:a}=e;if(r.setFromScene(n)){let{texture:e}=r;a.updateFrom(this._renderer,e.isRenderTarget?e.texture:e)}if(i.setFromScene(n)){t.dispose();let{texture:e}=i;t.map=e.isRenderTarget?e.texture:e}qp.makeRotationFromEuler(n.environmentRotation).invert(),a.rotationNode.value.setFromMatrix4(qp),a.intensityNode.value=n.environmentIntensity,qp.makeRotationFromEuler(n.backgroundRotation).invert(),t.rotationNode.value.copy(qp),t.intensity=n.backgroundIntensity,t.blur=n.backgroundBlurriness,this.reset()}updateLights(){let{_lightsInfo:e,_renderer:t,scene:n}=this;e.updateFrom(t,sd(n)),this.reset()}setSize(e,t){(this._size.x!==e||this._size.y!==t)&&(this._size.set(e,t),this._cameraRayFnHandle?this.updateCamera():this.reset())}reset(){this._denoiser?.reset(),this._clearPending=!0,this._resetTime=-1,this._renderTime=0,this._renderedLastCall=!1,this._fadeState=0,this._timer.update(),this._lastSampleCounts={min:0,max:0,avg:0,finished:0,samplesPerSecond:0,renderTime:0,elapsedTime:0},this._lastCompleteCheck=0,this._wasComplete=!1,this.adaptiveFrameBudget&&this._fullFrameBudget!==null&&(this.frameBudget=this._fullFrameBudget),this._fullFrameBudget=null}_flushReset(){this._clearPending&&this._renderer._initialized&&(this._clearPending=!1,this._pathTracer.reset())}_setStage(e){this._stage!==e&&(this._stage=e,e===am?this.dispatchEvent({type:`progress`,stage:`building`,progress:0}):e===om?this.dispatchEvent({type:`progress`,stage:`compiling`,progress:null}):this._dispatchRenderProgress({min:0,max:0,avg:0,finished:0,samplesPerSecond:0,renderTime:0,elapsedTime:0}))}_measureSamples(){let e=this._lastSampleCounts;this.getSampleCountsAsync().then(t=>{if(e===this._lastSampleCounts&&this._stage===sm){let{maxSamples:e}=this;this.adaptiveFrameBudget&&this._fullFrameBudget===null&&e>0&&t.max>=e&&(this._fullFrameBudget=this.frameBudget),this._dispatchRenderProgress(t)}}).catch(e=>{if(e.name!==`AbortError`)throw e})}_dispatchRenderProgress(e){let{maxSamples:t}=this,n=t>0?Math.min(e.avg/t,1):null;this.dispatchEvent({type:`progress`,stage:`rendering`,progress:n,samples:e})}_readTiming(){let{timing:e}=this._pathTracer;if(this.adaptiveFrameBudget&&!this._pathTracer.canMeasureFrameTime()&&!this._warnedTimestamps&&(console.warn(`WebGPUPathTracer: "adaptiveFrameBudget" needs a device with the "timestamp-query" feature.`),this._warnedTimestamps=!0),e.count===this._timingCount)return;this._timingCount=e.count;let{frameBudget:t}=e;if(!this.adaptiveFrameBudget||t!==this.frameBudget){this._frameTimeTotal=0,this._frameWorkTotal=0,this._frameTimeCount=0;return}let{targetFrameTime:n}=this;if(this._frameTimeTotal+=e.frameTime,this._frameWorkTotal+=e.frameWork,this._frameTimeCount++,this._frameTimeCount<$p&&this._frameTimeTotal<$p*n)return;let r=this._frameTimeTotal/this._frameTimeCount,i=this._frameWorkTotal/this._frameTimeTotal;this._frameTimeTotal=0,this._frameWorkTotal=0,this._frameTimeCount=0;let a=r/n;if(a<em&&a>1/em)return;let o=i*n,s=ge.clamp(o,t/tm,t*tm);this.frameBudget=Math.max(Math.round(s),nm)}renderSample(){let e=this._renderer,t=this._size,n=this._pathTracer,r=this._lowResTarget,i=this._timer,{renderDelay:a,dynamicLowRes:o,synchronizeRenderSize:s,renderScale:c,minSamples:l,maxSamples:u}=this;if(i.update(),this._renderWatchdog.markCalled(),!this._renderer._initialized)return;this._shadingModel.initialized||(this._shadingModel.init(e),this._shadingModel.initialized=!0),!this.pause&&this._stage>am&&(n.compileKernels(),this._setStage(n.compiling?om:sm),this._shadingModel.updateTextures(e));let d=1e3*i.getDelta(),f=this._resetTime===-1;f&&(this._resetTime=0,d=0),this._resetTime+=d;let p=e.getRenderTarget(),m=e.autoClear;if(s){e.getDrawingBufferSize(Up);let t=Math.floor(c*Up.x),n=Math.floor(c*Up.y);this.setSize(t,n)}this._flushReset();let{width:h,height:g}=t,_=this._resetTime<a||f&&o&&l!==0;if(_){let e=Math.min(Math.sqrt(n.getPreviewPixelBudget()/(h*g)),1);h=Math.max(1,Math.floor(e*h)),g=Math.max(1,Math.floor(e*g))}if(n.getSize(Up),!_&&n.lowResMode&&o){let{depth:t}=n.outputTarget;r.setSize(Up.x,Up.y,t),Jp.min.set(0,0,0),Jp.max.set(Up.x,Up.y,t),e.copyTextureToTexture(n.outputTarget,r,Jp)}(Up.x!==h||Up.y!==g)&&n.setSize(h,g);let v=this._lastSampleCounts.finished>=1,y=!1;if(!this.pause&&!v&&this._stage===sm&&(!_||_&&o)&&(n.lowResMode=_,n.stableNoise=this.stableNoise,n.update(),this._readTiming(),y=!0),this._renderedLastCall&&(this._renderTime+=d),this._renderedLastCall=y,this._stage<sm){this._resetTime=-1;return}let b=this._denoiser,x=this._upscaler,S=!!b&&!b.complete&&!b.running&&u>0;_||(!v&&this._fadeState<1&&l>0?this._measureSamples():!v&&this._resetTime-this._lastCompleteCheck>=Qp&&(this._lastCompleteCheck=this._resetTime,this._measureSamples()),this._lastSampleCounts.avg>=l&&(this._fadeState+=d/this.fadeDuration,this._fadeState=Math.min(1,this._fadeState)||1)),_||(S&&v&&b.update(this._renderInput(),n.auxTarget),x&&(e.getDrawingBufferSize(Yp),this._upscale(Yp.x,Yp.y),e.setRenderTarget(p))),this.renderToCanvas&&this._drawOutput(`beauty`),e.autoClear=m,e.setRenderTarget(p);let C=this.complete;C&&!this._wasComplete&&this.dispatchEvent({type:`complete`}),this._wasComplete=C}renderTo(e=null,t={}){let{output:n=`beauty`,resize:r=!0}=t,i=this._renderer,a=i.getRenderTarget(),o=n===`beauty`&&this._upscaler;if(this._flushReset(),e!==null&&r){let t=o?i.getDrawingBufferSize(Yp):this._size;e.setSize(t.x,t.y)}else e!==null&&o&&!this.lowResMode&&this._upscale(e.width,e.height);i.setRenderTarget(e),this._drawOutput(n),i.setRenderTarget(a)}_drawOutput(e){let t=this._renderer,n=this._blitQuad,r=n.material,i=t.autoClear,a=e!==`accumulated`;if(r.blending=+!!a,a){let{lowResMode:e,dynamicLowRes:n,minSamples:i}=this,a=e?null:this._upscaler?.texture??this._denoiser?.texture??null,o=e&&n?1:this._fadeState,s=this._fadeState<1||i===0&&this._lastSampleCounts.min<1;t.autoClear=n?!0:o===1,r.transition=n?o:1,r.showPreview=n&&!e&&s,r.opacity=n?1:o,r.texture=a??this._pathTracer.outputTarget}else r.transition=1,r.showPreview=!1,r.opacity=1,r.texture=this._pathTracer.outputTarget;r.nearest=!this.interpolateDisplay,r.fromTexture=this._lowResTarget,r.sampleCountTexture=this._pathTracer.sampleCountTarget,r.maxValue=t.getRenderTarget()?.texture.type===1016?65504:0,r.clampNegative=a,n.render(t),t.autoClear=i}renderDebugBounds(e={}){let{displayTLAS:t=!0,displayBLAS:n=!0,stopAtSurface:r=!1,saturationCount:i=64}=e,a=this._renderer,o=this.camera;if(!a._initialized)return;o.updateMatrixWorld(),(this._debugBoundsQuad===void 0||this._debugBoundsData!==this._bvhData||this._debugBoundsShadingModel!==this._shadingModel)&&this._buildDebugBoundsQuad();let s=this._debugBoundsUniforms;s.cameraToModelMatrix.value.copy(o.matrixWorld),s.inverseProjectionMatrix.value.copy(o.projectionMatrixInverse),s.displayTLAS.value=+!!t,s.displayBLAS.value=+!!n,s.stopAtSurface.value=+!!r,s.saturationCount.value=i;let c=a.getRenderTarget(),l=a.autoClear,u=a.toneMapping;a.setRenderTarget(null),a.autoClear=!0,a.toneMapping=0,this._debugBoundsQuad.render(a),a.setRenderTarget(c),a.autoClear=l,a.toneMapping=u}_buildDebugBoundsQuad(){let{_bvhData:e,_shadingModel:t}=this,n=$s(e,t),r=new p;r.colorNode=n(g(Ce())).context({bvhData:e,shadingModel:t}),this._debugBoundsQuad===void 0?this._debugBoundsQuad=new Po(r):(this._debugBoundsQuad.material.dispose(),this._debugBoundsQuad.material=r),this._debugBoundsUniforms=n.uniforms,this._debugBoundsData=e,this._debugBoundsShadingModel=t}renderTextureAtlas(e=0){let t=this._renderer;this._atlasDebugQuad||=new Po(new Af);let n=this._atlasDebugQuad;n.material.texture=this.textureAtlas.texture,n.material.layer=e,t.setRenderTarget(null),n.render(t)}renderSampleDensity(){let e=this._renderer;if(!e._initialized)return;this.getSampleCountsAsync(),this._sampleDensityQuad||=new Po(new jf);let t=e.toneMapping;e.toneMapping=0;let n=this._sampleDensityQuad;n.material.texture=this._pathTracer.sampleCountTarget,n.material.minCount=this._lastSampleCounts.min,n.material.maxCount=this._lastSampleCounts.max,e.setRenderTarget(null),n.render(e),e.toneMapping=t}renderAuxBuffer(e=`albedo`){let t=this._renderer,n=this._pathTracer;if(!t._initialized||!n.auxTarget)return;this._flushReset(),this._auxDebugQuad||=new Po(new Mf);let r=t.toneMapping;t.toneMapping=0;let i=this._auxDebugQuad;i.material.texture=n.auxTarget,i.material.showNormal=e===`normal`,t.setRenderTarget(null),i.render(t),t.toneMapping=r}dispose(){this._sceneAbortController.abort(),this._pathTracer.dispose(),this._bvhData.dispose(),this._lightsInfo.dispose(),this._shadingModel.dispose(),this._environmentCache.dispose(),this._backgroundCache.dispose(),this._lowResTarget.dispose(),this._inputTarget?.dispose(),this._blitQuad.dispose(),this._blitQuad.material.dispose(),this._atlasDebugQuad?.dispose(),this._atlasDebugQuad?.material.dispose(),this._sampleDensityQuad?.dispose(),this._sampleDensityQuad?.material.dispose(),this._auxDebugQuad?.dispose(),this._auxDebugQuad?.material.dispose(),this._debugBoundsQuad!==void 0&&(this._debugBoundsQuad.dispose(),this._debugBoundsQuad.material.dispose()),this._timer.dispose(),this._renderWatchdog.dispose()}getRenderTime(){return this._renderTime}};function fm(e){return new Promise((t,n)=>{e.onmessage=({data:n})=>{n.type===`ready`&&(e.onmessage=null,e.onerror=null,t(e))},e.onerror=e=>{e.preventDefault(),n(Error(e.message||`The worker script failed to load.`))}})}var pm=class{constructor(){this.name=`WorkerBase`,this.running=!1,this.worker=null,this._disposed=!1,this._workerPromise=this._loadWorker(),this._workerPromise.catch(()=>{})}async _loadWorker(){try{return this.worker=this.getWorker(),await fm(this.worker)}catch{this.worker&&this.worker.terminate();let e=await this.getFallbackWorker();if(this._disposed)throw e.terminate(),Error(`${this.name}: Worker has been disposed.`);return this.worker=e,fm(e)}}getWorker(){}getFallbackWorker(){}runTask(){}generate(...e){if(this.running)throw Error(`GenerateMeshBVHWorker: Already running job.`);if(this._disposed)throw Error(`GenerateMeshBVHWorker: Worker has been disposed.`);this.running=!0;let t=this._workerPromise.then(t=>this.runTask(t,...e),e=>{throw Error(`${this.name}: Could not create Web Worker with error "${e.message}"`)}),n=()=>{this.running=!1};return t.then(n,n),t}dispose(){this._disposed=!0,this.worker&&=(this.worker.terminate(),null)}};function mm(e,t,n=ArrayBuffer){let r=e.index,{offset:i,count:a}=xr(e,t,3),o=i*3,s=o,c=o+a*3,l=null;if(r){l=hr(r,n,o,a*3),s=a>0?1/0:0,c=0;for(let e=0,t=l.length;e<t;e++)s=Math.min(s,l[e]),c=Math.max(c,l[e]+1);mr(l,-s)}let u=(n===ArrayBuffer?hr:gr)(e.attributes.position,n,s,c-s);return{index:l,position:u,indexStart:o,vertexStart:s}}var hm=null,gm=class extends pm{constructor(){super(),this.name=`GenerateMeshBVHWorker`}getWorker(){return new Worker(new URL(``+new URL(`generateMeshBVH.worker-CGhRvhZA.js`,import.meta.url).href,``+import.meta.url),{type:`module`})}async getFallbackWorker(){return hm||=fetch(new URL(``+new URL(`generateMeshBVH.bundled.worker-Beyi8EA3.js`,import.meta.url).href,``+import.meta.url)).then(e=>{if(!e.ok)throw Error(`GenerateMeshBVHWorker: Could not load the bundled worker.`);return e.blob()}).then(e=>URL.createObjectURL(e)).catch(e=>{throw hm=null,e}),new Worker(await hm)}runTask(e,t,n={}){return n={...bn,transferBuffers:!1,...n},new Promise((r,i)=>{let{range:a}=n,{transferBuffers:o}=n;o&&(a||t.attributes.position.isInterleavedBufferAttribute)&&(console.warn(`GenerateMeshBVHWorker: An interleaved position attribute or a range cannot be transferred. Copying the buffers instead.`),o=!1),a&&!n.indirect&&br(t,n);let s=t.index,c=0,l=0;e.onerror=e=>{i(Error(`GenerateMeshBVHWorker: ${e.message}`))},e.onmessage=u=>{let{data:d}=u;if(d.error)i(Error(d.error)),e.onmessage=null;else if(d.serialized){let{serialized:i,position:u}=d,f=ia.deserialize(i,t,{setIndex:!1});if(a&&f.shiftPrimitiveOffsets(c/3),o&&(t.attributes.position.array=u),i.index){if(s)o?s.array=i.index:f.indirect||(mr(i.index,l),s.array.set(i.index,c));else{let e=new yt(i.index,1,!1);t.setIndex(e)}}n.setBoundingBox&&(t.boundingBox=f.getBoundingBox(new M)),n.onProgress&&n.onProgress(d.progress),r(f),e.onmessage=null}else n.onProgress&&n.onProgress(d.progress)};let u,d;o?(u=t.index?t.index.array:null,d=t.attributes.position.array):a?{index:u,position:d,indexStart:c,vertexStart:l}=mm(t,a):(u=t.index?hr(t.index):null,d=hr(t.attributes.position));let f=[d];u&&f.push(u),e.postMessage({index:u,position:d,normalized:t.attributes.position.normalized,options:{...n,range:null,onProgress:null,includedProgressCallback:!!n.onProgress,groups:t.groups.map(e=>({...e,start:e.start-c}))}},f.map(e=>e.buffer).filter(e=>typeof SharedArrayBuffer>`u`||!(e instanceof SharedArrayBuffer)))})}};export{ic as a,Ls as c,Vo as d,Io as f,J as g,ro as h,nf as i,Rs as l,Po as m,dm as n,X as o,Lo as p,Hp as r,zs as s,gm as t,Ho as u};
//# sourceMappingURL=GenerateMeshBVHWorker-DK3L8Nni.js.map
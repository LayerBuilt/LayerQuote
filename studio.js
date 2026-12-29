/* LayerBuilt Studio: turns an idea's shape list into a real solid, draws it, checks it, prices it and writes STL / 3MF.
   Shape lists are plain data (never code), so nothing that Claude or a paste sends can run. */
{
const N=(v,d=0,lo=-1000,hi=1000)=>{v=parseFloat(v);return isFinite(v)?Math.min(hi,Math.max(lo,v)):d},V3=(a,d=[0,0,0])=>[0,1,2].map(i=>N(a?.[i],d[i]));
const P=(v,d)=>N(v,d,.1,1000);
let eng=null,loading=null;
const load=()=>loading||=new Promise((ok,no)=>{const s=document.createElement('script');s.src='vendor.js';s.onload=async()=>{try{eng=await window.ForgeVendor();ok()}catch(e){loading=null;no(Error('The 3D engine could not start on this device.'))}};s.onerror=()=>{loading=null;no(Error('The 3D engine did not load. Open the app once with signal.'))};document.head.append(s)});

/* ---------- shapes ---------- */
const LIMIT=500;
/* the engine fills outlines that run counter-clockwise, so turn the others round */
const ccw=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1]},0)<0?p.reverse():p;
function compile(n,cx){
 if(!n||typeof n!='object')throw Error('A shape is missing');if(++cx.n>LIMIT)throw Error('Too many shapes');
 const{Manifold:M,CrossSection:C}=eng.w,ext=(c,h,o=n)=>c.extrude(h,o.twist?Math.max(8,Math.ceil(h)):0,N(o.twist,0,-720,720),o.taper==null?[1,1]:[P(o.taper,1),P(o.taper,1)]);
 const kids=k=>{const a=Array.isArray(n[k])?n[k]:n[k]?[n[k]]:[];if(!a.length)throw Error(`"${n.t}" needs "${k}"`);return a.map(x=>compile(x,cx))};
 const pts=a=>{if(!Array.isArray(a)||a.length<3)throw Error('An outline needs 3 or more points');return a.slice(0,600).map(p=>[N(p[0]),N(p[1])])};
 const sq=(x,y,r)=>{r=Math.min(N(r,0,0),x/2-.01,y/2-.01);return r>.05?C.square([x-2*r,y-2*r],true).offset(r,'Round',2,48):C.square([x,y],true)};
 let m;switch(n.t){
 case'box':{const[x,y,z]=[0,1,2].map(i=>P(n.size?.[i],10));m=ext(sq(x,y,n.r),z);break}
 case'cyl':{const d=P(n.d,10);m=M.cylinder(P(n.h,10),d/2,n.d2==null?d/2:N(n.d2,d,0)/2,n.sides?Math.round(N(n.sides,6,3,128)):96);break}
 case'sphere':m=M.sphere(P(n.d,10)/2,72);break;
 case'torus':m=C.circle(P(n.thick,3)/2,32).translate([P(n.d,20)/2,0]).revolve(96);break;
 case'poly':m=ext(new C([ccw(pts(n.points))]),P(n.h,5));break;
 case'lathe':m=new C([ccw(pts(n.points).map(p=>[Math.max(0,p[0]),p[1]]))]).revolve(n.sides?Math.round(N(n.sides,6,3,128)):96);break;
 case'star':{const k=Math.round(N(n.points,5,3,40)),R=P(n.d,20)/2,r=R*N(n.inner,.45,.1,.98);m=ext(new C([Array.from({length:k*2},(_,i)=>{const a=Math.PI*(i/k+.5),q=i%2?r:R;return[q*Math.cos(a),q*Math.sin(a)]})]).offset(N(n.r,0,0,10),'Round',2,32),P(n.h,3));break}
 case'heart':{const d=P(n.d,20);m=ext(new C([Array.from({length:120},(_,i)=>{const a=i/120*2*Math.PI;return[16*Math.sin(a)**3*d/32,(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)+2.5)*d/32]}).reverse()]),P(n.h,3));break}
 case'text':{const s=String(n.text??'').slice(0,40);if(!s.trim())throw Error('Text is empty');const f=eng.fonts[n.font=='script'?'script':'block'],polys=[];let cur=[],x=0,y=0;const add=(X,Y)=>{cur.push([X,-Y]);x=X;y=Y},end=()=>{if(cur.length>2)polys.push(cur);cur=[]};
  let c=null;const flush=()=>{end();if(polys.length){const g=new C(polys.splice(0).map(p=>p.reverse()));c=c?c.add(g):g}};
  for(const g of f.getPaths(s,0,0,100)){for(const o of g.commands){if(o.type=='M'){end();add(o.x,o.y)}else if(o.type=='L')add(o.x,o.y);else if(o.type=='Z')end();else{const x0=x,y0=y;for(let i=1;i<=8;i++){const t=i/8,u=1-t;o.type=='Q'?add(u*u*x0+2*u*t*o.x1+t*t*o.x,u*u*y0+2*u*t*o.y1+t*t*o.y):add(u**3*x0+3*u*u*t*o.x1+3*u*t*t*o.x2+t**3*o.x,u**3*y0+3*u*u*t*o.y1+3*u*t*t*o.y2+t**3*o.y)}}}flush()}
  if(!c||c.isEmpty())throw Error('Those letters are not in the font');let b=c.bounds();let k=P(n.size,12)/70;if(n.fit)k=Math.min(k,P(n.fit,50)/(b.max[0]-b.min[0]));
  c=c.translate([-(b.max[0]+b.min[0])/2,-(b.max[1]+b.min[1])/2]).scale([k,k]);if(n.grow)c=c.offset(N(n.grow,0,0,20),'Round',2,32);m=c.extrude(P(n.h,2));break}
 case'union':m=M.union(kids('of'));break;
 case'cut':m=M.union(kids('from')).subtract(M.union(kids('minus')));break;
 case'intersect':m=kids('of').reduce((a,b)=>a.intersect(b));break;
 case'hull':m=M.hull(kids('of'));break;
 case'grid':{const k=kids('of')[0],[a,b]=[N(n.n?.[0],1,1,40)|0,N(n.n?.[1],1,1,40)|0],[sx,sy]=[N(n.step?.[0]),N(n.step?.[1])],o=[];if(a*b>400)throw Error('Too many copies');for(let i=0;i<a;i++)for(let j=0;j<b;j++)o.push(k.translate([(i-(a-1)/2)*sx+(n.stagger&&j%2?sx/2:0),(j-(b-1)/2)*sy,0]));m=M.union(o);break}
 case'ring':{const k=kids('of')[0],c=N(n.n,6,1,120)|0,R=N(n.radius);m=M.union(Array.from({length:c},(_,i)=>k.translate([R,0,0]).rotate([0,0,i*360/c])));break}
 default:throw Error(`Unknown shape "${String(n.t).slice(0,20)}"`)}
 if(n.scale)m=m.scale(V3(n.scale,[1,1,1]).map(v=>Math.max(.01,v)));if(n.rot)m=m.rotate(V3(n.rot));if(n.at)m=m.translate(V3(n.at));return m}
const HEX=/^#[0-9a-f]{6}$/i,hex=c=>HEX.test(c)?c:'#8d98a3';

/* build(model,scale) -> everything the app needs to show, check and export */
async function build(model,scale=1,upTo=0){
 await load();const src=model?.parts;if(!Array.isArray(src)||!src.length)throw Error('No parts in this model');const cx={n:0};
 let ms=src.slice(0,24).map(p=>compile(p.shape,cx).scale(N(scale,1,.05,20)));
 let all=eng.w.Manifold.union(ms);if(all.isEmpty()||!(all.volume()>1))throw Error('The shape came out empty');
 const b=all.boundingBox(),mv=[-(b.min[0]+b.max[0])/2,-(b.min[1]+b.max[1])/2,-b.min[2]];all=all.translate(mv);ms=ms.map(m=>m.translate(mv));
 if(upTo){const cutOff=m=>m.trimByPlane([0,0,-1],-upTo);all=cutOff(all);ms=ms.map(cutOff)}
 /* later parts win where they overlap, so colors never share the same space */
 ms=ms.map((m,i)=>i<ms.length-1?m.subtract(eng.w.Manifold.union(ms.slice(i+1))):m);
 const soup=m=>{const g=m.getMesh(),o=new Float32Array(g.triVerts.length*3);g.triVerts.forEach((v,i)=>{for(let k=0;k<3;k++)o[i*3+k]=g.vertProperties[v*g.numProp+k]});return o};
 const parts=ms.map((m,i)=>({m,name:String(src[i].name||'Part '+(i+1)),color:hex(src[i].color)})).filter(p=>!p.m.isEmpty()).map(p=>{const q=p.m.boundingBox();return{...p,tri:soup(p.m),mesh:p.m.getMesh(),z:[q.min[2],q.max[2]]}});
 const loose=all.decompose().filter(m=>m.volume()>.5).length;
 return finish({parts,tri:soup(all),loose,from:'model'})}
/* measure any triangle soup */
function finish(r){const t=r.tri;let vol=0,area=0,hang=0;const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<t.length;i++){const k=i%3;if(t[i]<lo[k])lo[k]=t[i];if(t[i]>hi[k])hi[k]=t[i]}
 for(let i=0;i<t.length;i+=9){const[ax,ay,az,bx,by,bz,cx,cy,cz]=t.subarray(i,i+9),ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az,nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz);area+=l/2;vol+=(ax*(by*cz-bz*cy)+ay*(bz*cx-bx*cz)+az*(bx*cy-by*cx))/6;if(l&&nz/l<-.72&&Math.max(az,bz,cz)-lo[2]>.35)hang+=l/2}
 return Object.assign(r,{vol:Math.abs(vol),area,hang,size:hi.map((v,i)=>v-lo[i])})}
async function readSTL(file){if(file.size>60e6)throw Error('That file is over 60 MB. Simplify it first.');const b=await file.arrayBuffer(),d=new DataView(b);let o;const n=b.byteLength>=84?d.getUint32(80,true):0;
 if(n&&b.byteLength>=84+n*50){o=new Float32Array(n*9);for(let i=0;i<n;i++)for(let k=0;k<9;k++)o[i*9+k]=d.getFloat32(84+i*50+12+k*4,true)}
 else{const m=[...new TextDecoder().decode(b).matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g)];if(m.length<3)throw Error("That isn't an STL file.");o=new Float32Array(m.length*3);m.forEach((v,i)=>{for(let k=0;k<3;k++)o[i*3+k]=+v[k+1]})}
 if(!o.every(isFinite))throw Error('That STL is damaged.');
 const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];o.forEach((v,i)=>{const k=i%3;lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v)});for(let i=0;i<o.length;i++){const k=i%3;o[i]-=k==2?lo[2]:(lo[k]+hi[k])/2}
 const r=finish({tri:o,parts:[{name:'Imported',color:'#ff5f1f',tri:o,z:[0,hi[2]-lo[2]]}],loose:0,from:'stl'});return r}

/* ---------- slicing advice and rough grams / time ---------- */
const DENS={PLA:1.24,PETG:1.27,TPU:1.21,ABS:1.04,ASA:1.07,PC:1.2,PA:1.14},dens=n=>{const k=Object.keys(DENS).find(k=>String(n).toUpperCase().includes(k));return DENS[k]||1.24};
const WORN={PLA:[220,55],PETG:[245,70],TPU:[230,35],ABS:[260,95],ASA:[260,95]};
function advise(r,p={}){const mat=String(p.material||'PLA').toUpperCase(),k=Object.keys(WORN).find(k=>mat.includes(k))||'PLA',layer=N(p.layer,.2,.08,.32),walls=Math.round(N(p.walls,3,2,8)),infill=N(p.infill,15,0,100),sup=r.hang>60,slim=r.size[2]>5*Math.min(r.size[0],r.size[1]),brim=slim||['ABS','ASA'].includes(k);
 return{layer,walls,infill,nozzle:WORN[k][0],bed:WORN[k][1],supports:sup,brim}}
function estimate(r,p={}){const s=advise(r,p),n=Math.max(1,Math.ceil(r.size[2]/s.layer)),shell=Math.min(r.vol,r.area*s.walls*.42*.85),solid=shell+(r.vol-shell)*s.infill/100;
 let swaps=0;const cs=r.parts;if(new Set(cs.map(c=>c.color)).size>1)for(let i=0;i<n;i++){const z=(i+.5)*s.layer,k=new Set(cs.filter(c=>z>c.z[0]&&z<c.z[1]).map(c=>c.color)).size;if(k>1)swaps+=k}else swaps=0;
 const colors=new Set(cs.map(c=>c.color)).size;if(colors>1&&!swaps)swaps=colors-1;
 const g=(solid*dens(p.material)+solid*(s.supports?.08:0))/1000+swaps*.5,sec=Math.max(solid/8,n*7)*(s.supports?1.12:1)+n*2+swaps*75+420;
 return{grams:Math.max(1,Math.round(g)),mins:Math.max(5,Math.round(sec/300)*5),swaps,colors,...s}}

/* ---------- files ---------- */
function stl(r){const t=r.tri,n=t.length/9,b=new ArrayBuffer(84+n*50),d=new DataView(b);new Uint8Array(b).set(new TextEncoder().encode('LayerBuilt Labs'));d.setUint32(80,n,true);
 for(let i=0;i<n;i++){const o=84+i*50,q=t.subarray(i*9,i*9+9),u=[q[3]-q[0],q[4]-q[1],q[5]-q[2]],v=[q[6]-q[0],q[7]-q[1],q[8]-q[2]],m=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...m)||1;m.forEach((x,k)=>d.setFloat32(o+k*4,x/l,true));q.forEach((x,k)=>d.setFloat32(o+12+k*4,x,true))}return b}
const CRC=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^n>>>1:n>>>1;return n>>>0});
function zip(files){const te=new TextEncoder(),out=[],cd=[];let off=0;for(const[name,text]of files){const f=te.encode(name),d=te.encode(text);let c=~0;for(const x of d)c=CRC[(c^x)&255]^c>>>8;c=~c>>>0;const h=(sig,extra)=>{const a=new DataView(new ArrayBuffer(extra?46:30));let o=0;const w2=v=>{a.setUint16(o,v,true);o+=2},w4=v=>{a.setUint32(o,v,true);o+=4};w4(sig);if(extra)w2(20);w2(20);w2(0);w2(0);w2(0);w2(33);w4(c);w4(d.length);w4(d.length);w2(f.length);w2(0);if(extra){w2(0);w2(0);w2(0);w4(0);w4(off)}return new Uint8Array(a.buffer)};
  cd.push(h(0x02014b50,1),f);const l=h(0x04034b50);out.push(l,f,d);off+=l.length+f.length+d.length}
 const size=cd.reduce((s,x)=>s+x.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,size,true);e.setUint32(16,off,true);return new Blob([...out,...cd,new Uint8Array(e.buffer)])}
function threeMF(r){const x=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));const f=v=>+v.toFixed(4);
 const objs=r.parts.map((p,i)=>{const g=p.mesh,v=[],t=[];for(let k=0;k<g.vertProperties.length;k+=g.numProp)v.push(`<vertex x="${f(g.vertProperties[k])}" y="${f(g.vertProperties[k+1])}" z="${f(g.vertProperties[k+2])}"/>`);for(let k=0;k<g.triVerts.length;k+=3)t.push(`<triangle v1="${g.triVerts[k]}" v2="${g.triVerts[k+1]}" v3="${g.triVerts[k+2]}"/>`);return`<object id="${i+2}" name="${x(p.name)}" type="model" pid="1" pindex="${i}"><mesh><vertices>${v.join('')}</vertices><triangles>${t.join('')}</triangles></mesh></object>`});
 const top=r.parts.length+2;return zip([['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>'],['_rels/.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'],
 ['3D/3dmodel.model',`<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources><basematerials id="1">${r.parts.map(p=>`<base name="${x(p.name)}" displaycolor="${p.color.toUpperCase()}FF"/>`).join('')}</basematerials>${objs.join('')}<object id="${top}" type="model"><components>${r.parts.map((p,i)=>`<component objectid="${i+2}"/>`).join('')}</components></object></resources><build><item objectid="${top}" transform="1 0 0 0 1 0 0 0 1 128 128 0"/></build></model>`]])}

/* ---------- picture: a small WebGL view of the part sitting on a build plate ---------- */
const canvas=document.createElement('canvas');canvas.style.cssText='width:100%;height:100%;display:block;touch-action:none;cursor:grab';canvas.setAttribute('role','img');canvas.setAttribute('aria-label','3D view of the part on a build plate. Drag to turn it.');
let gl,pg,bufs=[],cur=null,cam={yaw:-.6,pitch:.62,zoom:1},L={};
function init(){if(gl&&!gl.isContextLost())return true;gl=canvas.getContext('webgl',{antialias:true,preserveDrawingBuffer:true});if(!gl)return false;
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(pg,o)};pg=gl.createProgram();
 sh(gl.VERTEX_SHADER,'attribute vec3 p,n;uniform mat4 m;uniform float flat_;varying vec3 vn,vp;void main(){vec3 q=p;if(flat_>.5)q=vec3(p.x+p.z*.42,p.y+p.z*.3,.04);vn=n;vp=q;gl_Position=m*vec4(q,1.);}');
 sh(gl.FRAGMENT_SHADER,'precision highp float;varying vec3 vn,vp;uniform vec3 c,eye;uniform float kind,px;void main(){if(kind>.5){vec3 b=c;if(kind<1.5){vec2 g=abs(fract(vp.xy/10.+.5)-.5)*10.;float l=1.-smoothstep(0.,px*1.6,min(g.x,g.y));b=mix(c,c*1.45,l*.55);}gl_FragColor=vec4(b,1.);return;}vec3 n=normalize(vn),v=normalize(eye-vp);float d=max(dot(n,normalize(vec3(-.55,-.45,.85))),0.),f=max(dot(n,normalize(vec3(.8,-.3,.25))),0.),s=pow(max(dot(n,normalize(v+normalize(vec3(-.55,-.45,.85)))),0.),28.);float w=length(eye-vp);float side=1.-smoothstep(.75,.98,abs(n.z));float ly=side*.06*step(.5,fract(vp.z/1.2))*smoothstep(1.4,.5,px);vec3 col=c*(.34+.62*d+.2*f-ly)+vec3(.16)*s+vec3(.03);gl_FragColor=vec4(col,1.);}');
 for(const[i,k]of['p','n'].entries())gl.bindAttribLocation(pg,i,k);gl.linkProgram(pg);gl.useProgram(pg);for(const k of['m','flat_','c','eye','kind','px'])L[k]=gl.getUniformLocation(pg,k);gl.enable(gl.DEPTH_TEST);bufs=[];cur=null;return true}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null});
function normals(t){const n=t.length/3,o=new Float32Array(t.length),map=new Map(),F=new Float32Array(t.length/3),key=i=>Math.round(t[i]*200)+','+Math.round(t[i+1]*200)+','+Math.round(t[i+2]*200);
 for(let i=0,f=0;i<t.length;i+=9,f+=3){const a=[t[i+3]-t[i],t[i+4]-t[i+1],t[i+5]-t[i+2]],b=[t[i+6]-t[i],t[i+7]-t[i+1],t[i+8]-t[i+2]];F[f]=a[1]*b[2]-a[2]*b[1];F[f+1]=a[2]*b[0]-a[0]*b[2];F[f+2]=a[0]*b[1]-a[1]*b[0]}
 const big=n>4e5;if(!big)for(let i=0;i<n;i++){const k=key(i*3);let l=map.get(k);if(!l)map.set(k,l=[]);l.push((i/3|0)*3)}
 for(let i=0;i<n;i++){const f=(i/3|0)*3,a=F[f],b=F[f+1],c=F[f+2],l=Math.hypot(a,b,c)||1;let x=a,y=b,z=c;if(!big){x=y=z=0;for(const g of map.get(key(i*3))){const q=Math.hypot(F[g],F[g+1],F[g+2])||1;if((F[g]*a+F[g+1]*b+F[g+2]*c)/(q*l)>.86){x+=F[g];y+=F[g+1];z+=F[g+2]}}}const w=Math.hypot(x,y,z)||1;o[i*3]=x/w;o[i*3+1]=y/w;o[i*3+2]=z/w}return o}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
function put(r){if(!init())return false;if(cur===r)return true;bufs.forEach(b=>{gl.deleteBuffer(b.p);gl.deleteBuffer(b.n)});const mk=d=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);return b};
 bufs=r.parts.map(p=>({p:mk(p.tri),n:mk(normals(p.tri)),c:rgb(p.color),k:p.tri.length/3}));const R=Math.max(40,Math.ceil(Math.hypot(r.size[0],r.size[1])*.5/10+2)*10);const q=new Float32Array([-R,-R,0,R,-R,0,R,R,0,-R,-R,0,R,R,0,-R,R,0]);bufs.plate={p:mk(q),n:mk(new Float32Array(18)),k:6};cur=r;return true}
function draw(bg){if(!cur||!gl)return;const W=canvas.width,H=canvas.height,s=cur.size,rad=Math.max(8,Math.hypot(...s)/2),asp=W/H,fov=.5,dist=rad*1.12/Math.sin(fov/2)/Math.min(1,asp)/cam.zoom,t=[0,0,s[2]*.45],cp=Math.cos(cam.pitch),e=[t[0]+dist*cp*Math.sin(cam.yaw),t[1]-dist*cp*Math.cos(cam.yaw),t[2]+dist*Math.sin(cam.pitch)];
 const f=e.map((v,i)=>(v-t[i])/dist),x=[-f[1],f[0],0],xl=Math.hypot(...x)||1;x[0]/=xl;x[1]/=xl;const y=[f[1]*x[2]-f[2]*x[1],f[2]*x[0]-f[0]*x[2],f[0]*x[1]-f[1]*x[0]],d=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],n=dist*.05,z=dist*6,k=1/Math.tan(fov/2),A=(z+n)/(n-z),B=2*z*n/(n-z);
 const m=[];for(let c=0;c<3;c++)m.push(x[c]*k/asp,y[c]*k,f[c]*A,-f[c]);m.push(-d(x,e)*k/asp,-d(y,e)*k,-d(f,e)*A+B,d(f,e));
 gl.viewport(0,0,W,H);gl.clearColor(...rgb(bg||'#c6ccd1'),1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(pg);gl.uniformMatrix4fv(L.m,false,new Float32Array(m));gl.uniform3fv(L.eye,e);gl.uniform1f(L.px,dist*2*Math.tan(fov/2)/H);
 const go=(b,c,kind,fl)=>{gl.uniform3fv(L.c,c);gl.uniform1f(L.kind,kind);gl.uniform1f(L.flat_,fl);for(const[i,q]of[b.p,b.n].entries()){gl.bindBuffer(gl.ARRAY_BUFFER,q);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,0,0)}gl.drawArrays(gl.TRIANGLES,0,b.k)};
 go(bufs.plate,[.23,.25,.275],1,0);bufs.forEach(b=>go(b,[.13,.145,.16],2,1));bufs.forEach(b=>go(b,b.c,0,0))}
/* small still picture for cards and quotes */
function shot(r,w=720,h=540){const keep=cur,cw=canvas.width,ch=canvas.height,c0=cam;canvas.width=w;canvas.height=h;cam={yaw:-.6,pitch:.62,zoom:1};if(!put(r)){cam=c0;return''}draw();const u=canvas.toDataURL('image/jpeg',.82);cam=c0;canvas.width=cw;canvas.height=ch;if(keep){put(keep);draw()}return u}
let pend=0;const redraw=()=>{if(!pend)pend=requestAnimationFrame(()=>{pend=0;const w=canvas.clientWidth,h=canvas.clientHeight,k=Math.min(2,devicePixelRatio||1);if(!w)return;if(canvas.width!=w*k|0||canvas.height!=h*k|0){canvas.width=w*k;canvas.height=h*k}draw()})};
function mount(el,r){el.append(canvas);if(cur!==r)cam={yaw:-.6,pitch:.62,zoom:1};if(!put(r))return false;redraw();return true}
const fingers=new Map();let pinch=0;canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,[e.clientX,e.clientY]);pinch=0});
canvas.addEventListener('pointermove',e=>{const o=fingers.get(e.pointerId);if(!o)return;if(fingers.size==1){cam.yaw-=(e.clientX-o[0])*.01;cam.pitch=Math.min(1.5,Math.max(-.2,cam.pitch+(e.clientY-o[1])*.01))}fingers.set(e.pointerId,[e.clientX,e.clientY]);if(fingers.size==2){const[a,b]=[...fingers.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)cam.zoom=Math.min(5,Math.max(.4,cam.zoom*d/pinch));pinch=d}redraw()});
for(const k of['pointerup','pointercancel'])canvas.addEventListener(k,e=>{fingers.delete(e.pointerId);pinch=0});canvas.addEventListener('wheel',e=>{e.preventDefault();cam.zoom=Math.min(5,Math.max(.4,cam.zoom*Math.exp(-e.deltaY*.0015)));redraw()},{passive:false});addEventListener('resize',redraw);

/* every editable word in a model */
function texts(model){const o=[],w=n=>{if(!n||typeof n!='object')return;if(Array.isArray(n))return n.forEach(w);if(n.t=='text')o.push(n);for(const k of['of','from','minus','shape'])w(n[k])};w(model?.parts);return o}

/* ---------- what Claude is told about shapes ---------- */
const GUIDE=`A model is {"parts":[{"name":"Base","color":"#rrggbb","shape":SHAPE}]}. Units are millimetres, Z is up, and the part must sit flat on the bed in its print orientation. Each part is one filament color; use 1 to 4 colors. Parts must touch or overlap by at least 0.4 mm so that everything is one object; where parts overlap, the later one wins.
SHAPE is one of these (every shape is centered on X and Y with its bottom at Z=0, except sphere and torus, which are centered on all axes, and poly and lathe, which use their own coordinates):
{"t":"box","size":[x,y,z],"r":vertical corner radius}
{"t":"cyl","d":bottom diameter,"d2":top diameter if tapered,"h":height,"sides":optional count for a polygon prism}
{"t":"sphere","d":n} {"t":"torus","d":ring diameter,"thick":n}
{"t":"star","points":5,"d":n,"inner":0.45,"r":rounding,"h":n} {"t":"heart","d":n,"h":n}
{"t":"poly","points":[[x,y],...],"h":n,"twist":degrees,"taper":top scale} for any outline, extruded up (use many points for smooth silhouettes)
{"t":"lathe","points":[[radius,z],...],"sides":optional} for bowls, vases and knobs; a closed outline, radius 0 or more
{"t":"text","text":"HI","size":letter height,"fit":max width,"h":thickness,"font":"block" or "script","grow":optional outline thickness for a backing}
{"t":"union","of":[...]} {"t":"cut","from":SHAPE or list,"minus":[...]} {"t":"intersect","of":[...]} {"t":"hull","of":[...]}
{"t":"grid","of":SHAPE,"n":[nx,ny],"step":[dx,dy],"stagger":true or false} {"t":"ring","of":SHAPE,"n":count,"radius":n}
Any shape may also take "scale":[x,y,z], "rot":[x,y,z] in degrees and "at":[x,y,z], applied in that order.
Printing rules: walls 1.6 mm or more, raised text 1 mm or more thick and strokes over 1 mm, clearance 0.3 mm between moving or mating parts, no floating pieces, few overhangs past 45 degrees, fits in 250 x 250 x 250. Make cuts poke 1 mm past the surface. Design it like a product someone would pay for: rounded corners, real proportions, a clear silhouette, not a bare box.`;

/* ---------- starter designs that work with no signal ---------- */
const pick=a=>a[Math.floor(Math.random()*a.length)],T='text';
const START=[
()=>{const c=pick(['#ff5f1f','#19a884','#4a86e8']);return{title:'Desk name plate',what:'A solid name plate with a raised border and letters. Change the words, print it in two colors.',who:'Offices, teachers, new hires · small and quick',model:{parts:[{name:'Body',color:'#2a2e33',shape:{t:'box',size:[150,42,6],r:7}},{name:'Border',color:c,shape:{t:'cut',from:{t:'box',size:[144,36,1.4],r:5,at:[0,0,5.8]},minus:[{t:'box',size:[140,32,4],r:4,at:[0,0,5]}]}},{name:'Letters',color:c,shape:{t:T,text:'YOUR NAME',size:17,fit:126,h:1.8,at:[0,0,5.6]}}]}}},
()=>({title:'Script name sign',what:'Flowing name on a matching backer, ready for a shelf, a wall or a cake table.',who:'Weddings, nurseries, gifts · prints flat, no supports',model:{parts:[{name:'Backer',color:'#f2f3f4',shape:{t:T,text:'Hello',font:'script',size:46,fit:170,h:3,grow:5}},{name:'Name',color:pick(['#c2185b','#2456a8','#17191c']),shape:{t:T,text:'Hello',font:'script',size:46,fit:170,h:3,at:[0,0,2.6]}}]}}),
()=>({title:'Keychain tag',what:'Thick two-color tag with a proper ring hole. Good for teams, shops and giveaways.',who:'Local teams and small businesses · sells in batches',model:{parts:[{name:'Tag',color:pick(['#ff5f1f','#c2185b','#2456a8']),shape:{t:'cut',from:{t:'union',of:[{t:'box',size:[58,24,3],r:8},{t:'cyl',d:16,h:3,at:[-31,0,0]}]},minus:[{t:'cyl',d:6,h:5,at:[-33,0,-1]}]}},{name:'Words',color:'#f2f3f4',shape:{t:T,text:'GO TEAM',size:11,fit:42,h:1.4,at:[5,0,2.6]}}]}}),
()=>{const s=pick([6,8,10]);return{title:'Twisted planter',what:'A twisted pot with thick walls and drain holes. Fits a small succulent.',who:'Plant people and craft fairs · pretty in silk PLA',model:{parts:[{name:'Pot',color:pick(['#d98b63','#5f8f6b','#e8e3da']),shape:{t:'cut',from:{t:'poly',points:Array.from({length:s*16},(_,i)=>{const a=i/(s*16)*2*Math.PI,r=31+2.6*Math.cos(a*s);return[r*Math.cos(a),r*Math.sin(a)]}),h:72,twist:60,taper:1.28},minus:[{t:'cyl',d:50,d2:68,h:70,at:[0,0,4]},{t:'ring',n:5,radius:14,of:{t:'cyl',d:5,h:8,at:[0,0,-1]}}]}}]}}},
()=>({title:'Honeycomb coaster',what:'Raised rim, open honeycomb and a solid base, so drips stay put.',who:'Housewarming sets of four · about an hour each',model:{parts:[{name:'Base',color:'#f2f3f4',shape:{t:'cyl',d:96,h:2}},{name:'Comb',color:pick(['#ff5f1f','#e0a526','#0b8f8f']),shape:{t:'union',of:[{t:'cut',from:{t:'cyl',d:92,h:2.4,at:[0,0,1.6]},minus:[{t:'grid',n:[9,10],step:[12,10.4],stagger:true,of:{t:'cyl',d:11.6,sides:6,h:6,rot:[0,0,30],at:[-3,0,0]}}]},{t:'cut',from:{t:'cyl',d:96,h:4,at:[0,0,1.6]},minus:[{t:'cyl',d:90,h:8,at:[0,0,0]}]}]}}]}}),
()=>({title:'Bench tool rack',what:'Angled row of holes for drivers, picks and hex keys, with a label on the front.',who:'Garages, makers, shop floors · tough in PETG',print:{material:'PETG',walls:4,infill:20},model:{parts:[{name:'Rack',color:'#3b4148',shape:{t:'cut',from:{t:'box',size:[150,46,34],r:5},minus:[{t:'grid',n:[7,1],step:[20,0],of:{t:'cyl',d:9,h:40,at:[0,8,6]}},{t:'grid',n:[10,1],step:[14,0],of:{t:'cyl',d:5,h:40,at:[0,-10,10]}}]}},{name:'Label',color:'#3b4148',shape:{t:T,text:'DRIVERS',size:13,fit:120,h:2,rot:[90,0,0],at:[0,-22.6,17]}}]}}),
()=>({title:'Phone stand',what:'One-piece stand with a lip and a cable slot. Prints on its side, one color.',who:'Desks and checkout counters · easy impulse buy',model:{parts:[{name:'Stand',color:pick(['#ff5f1f','#2456a8','#3b4148']),shape:{t:'cut',from:{t:'poly',points:[[-42,0],[42,0],[43,1],[43,18],[42,19],[39,19],[38,18],[38,6],[3,7],[-22,78],[-24,79],[-28,78],[-28.5,76],[-7,13],[-8,7],[-42,6],[-43,5],[-43,1]],h:62},minus:[{t:'box',size:[16,40,16],rot:[0,45,0],at:[2,8,20]}]}}]}})
];
function starters(n=3){const a=[...START];const o=[];while(o.length<n&&a.length)o.push(a.splice(Math.floor(Math.random()*a.length),1)[0]());return o}
window.Studio={v:'2026.12.28n',load,build,readSTL,estimate,advise,stl,threeMF,shot,mount,texts,starters,GUIDE,START,hex}
}

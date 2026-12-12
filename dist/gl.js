// One shared WebGL2 drawing surface for the shelf. Static sprites keep only
// their current composited frame. No pre-rendered turntable or WebGPU runtime.
const vs=`#version 300 es
in vec3 p;
in vec2 uv;
in vec3 n;
in float blend;
uniform vec2 yaw, pitch, scale;
uniform highp int multi;
out vec4 atlasUV;
out vec2 light;
out vec2 tex;
out vec3 normal;
out float side;
vec3 rotate3(vec3 v) {
  vec2 xz = vec2(yaw.x*v.x+yaw.y*v.z, -yaw.y*v.x+yaw.x*v.z);
  return vec3(xz.x,pitch.x*v.y+pitch.y*xz.y,-pitch.y*v.y+pitch.x*xz.y);
}
void main(){
  vec3 a=rotate3(p);
  gl_Position=vec4(a.xy*scale,-a.z*.24,1.-a.z*(multi>0?.034:.085));
  normal=rotate3(n);
  tex=uv;
  side=blend;
  if(multi>0){
    // Pixel centers in the four photo tiles. Keep in sync with fusion.js.
    bool back=yaw.x<0., other=yaw.y<0.;
    float t=clamp(p.y+.5,0.,1.);
    atlasUV=(vec4(back?1.-uv.x:uv.x,t,other?1.-uv.y:uv.y,t)*509.+1.5)/1024.
      +vec4(0.,back?.5:0.,.5,other?.5:0.);
    float bias=(abs(yaw.y)-abs(yaw.x))*.82;
    float amt=clamp((blend-.5+bias)*2.65+.5,0.,1.);
    if(multi==1 && !back){
      if(p.y>-.4 && p.y<.35 && uv.y<.19)amt=1.;
      if(uv.y>.84)amt=max(amt,min(1.,(abs(uv.x-.5)-.315)*18.));
      if(uv.y>.83 && abs(uv.x-.5)<.327)amt*=max(0.,1.-abs(yaw.x)*1.6);
    }
    bool inner=multi==2 && (uv.x-.5)*n.x<-.034 && p.y>-.035;
    float pad=length(vec2((p.y-.255)/.168,(uv.y-.5)/.31));
    float inset=inner?clamp((1.-pad)*6.,0.,1.)*.65:0.;
    side=inner?0.:smoothstep(0.,1.,amt);
    float k=.855+.12*max(0.,-.45*normal.x-.4*n.y+.83*normal.z)
      +.048*max(0.,normal.z)-(inner?.13:0.)-inset;
    light=vec2(k,multi==2?6./255.*max(0.,1.-abs(normal.x+.48)*5.):0.);
  }
}`;
const fs=`#version 300 es
precision highp float;
uniform sampler2D img;
uniform vec3 paper, lid;
uniform float gloss;
uniform int metal, flatObj;
uniform highp int multi;
in vec4 atlasUV;
in vec2 light;
in vec2 tex;
in vec3 normal;
in float side;
out vec4 frag;
void main() {
  if(multi>0){
    vec3 col=mix(texture(img,atlasUV.xy).rgb,texture(img,atlasUV.zw).rgb,side);
    frag=vec4(col*light.x+light.y,1.);
    return;
  }
  vec3 N=normalize(normal);
  vec4 src=texture(img,tex);
  if(src.a < .4 && flatObj==1 && side>=0.) discard;
  vec3 color=mix(src.rgb,paper,clamp(side,0.,1.));
  if(side>1.5) {
    color=lid;
    if(metal==1) {
      vec2 q=(tex-.5)*2.;
      float r=length(q);
      float rim=exp(-pow(abs(r-.91)*39.,2.));
      float hole=1.-smoothstep(.68,.88,length((q-vec2(0.,.35))*vec2(2.6,3.2)));
      float tab=1.-smoothstep(.055,.14,abs(length((q+vec2(0.,.15))*vec2(4.,2.3))-.8));
      color=vec3(.76,.77,.78)+.12*q.x+.20*rim-.4*hole+.2*tab;
    }
  } else if(src.a<.35) color=paper;
  vec3 L=normalize(vec3(-.46,-.44,.86));
  float face=max(0.,dot(N,L));
  float k=.73+.29*face+.035*max(N.z,0.);
  float spec=pow(max(0.,dot(N,normalize(vec3(-.36,-.08,.94)))),28.);
  float strip=exp(-pow(abs(N.x+.48)*11.,2.))*max(N.z,0.);
  float bounce=exp(-pow(abs(N.x-.84)*14.,2.))*max(N.z,0.);
  float rim=pow(1.-clamp(N.z,0.,1.),3.);
  if(side>1.5) k=.97;
  if(flatObj==1) {
    if(side<0.) color=paper*.65;
    if(side>.4) color=paper*.85;
    k=.99;
  }
  color=color*k+gloss*(.049*spec+.092*strip+.205*bounce+.078*rim);
  frag=vec4(color,1.);
}`;
function createProgram(gl){
  const program=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,src);gl.compileShader(shader);gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  return program;
}
export function sharedGL(onLoss) {
  const surface=document.createElement('canvas');
  const gl=surface.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:false,depth:true,powerPreference:'low-power'});
  if(!gl) return null;
  surface.addEventListener('webglcontextlost',onLoss,{once:true});
  const program=createProgram(gl);
  gl.useProgram(program);
  const loc={};
  for(const name of ['yaw','pitch','scale','paper','lid','gloss','metal','flatObj','multi']) loc[name]=gl.getUniformLocation(program,name);
  const attribute=['p','uv','n','blend'].map(a=>gl.getAttribLocation(program,a));
  const cache=new Map();
  function dispose(key) {
    const c=cache.get(key);
    if(!c) return;
    gl.deleteVertexArray(c.vao);gl.deleteTexture(c.tex);gl.deleteBuffer(c.vb);gl.deleteBuffer(c.ib);
    cache.delete(key);
  }
  function upload(key) {
    const {mesh,photo}=key;
    const vao=gl.createVertexArray(), vb=gl.createBuffer(),ib=gl.createBuffer(),tex=gl.createTexture();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,mesh.v,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.i,gl.STATIC_DRAW);
    for(const [j,size,off] of [[0,3,0],[1,2,3],[2,3,5],[3,1,8]]) {
      gl.enableVertexAttribArray(attribute[j]);gl.vertexAttribPointer(attribute[j],size,gl.FLOAT,false,36,off*4);
    }
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,photo.W,photo.H,0,gl.RGBA,gl.UNSIGNED_BYTE,photo.crop);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    const asset={vao,vb,ib,tex};cache.set(key,asset);
    return asset;
  }
  gl.clearColor(0,0,0,0);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  function draw(item,ctx,angle,pitch,size) {
    const {width:w,height:h}=ctx.canvas;
    if(surface.width<w || surface.height<h) {
      surface.width=Math.max(w,surface.width);surface.height=Math.max(h,surface.height);
    }
    gl.viewport(0,0,w,h);gl.enable(gl.SCISSOR_TEST);gl.scissor(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const {mesh,photo,kind}=item,c=cache.get(item)||upload(item);
    gl.bindVertexArray(c.vao);gl.bindTexture(gl.TEXTURE_2D,c.tex);
    gl.uniform2f(loc.yaw,Math.cos(angle),Math.sin(angle));
    gl.uniform2f(loc.pitch,Math.cos(pitch),Math.sin(pitch));
    gl.uniform2f(loc.scale,2*size/w,-2*size/h);
    gl.uniform3f(loc.paper,...photo.edge.map(x=>x/255));
    gl.uniform3f(loc.lid,...(kind==='box'?photo.edge:photo.lid).map(x=>x/255));
    gl.uniform1f(loc.gloss,{can:1,bottle:.84,jar:.7,pouch:.31,box:.15,cutout:0}[kind]??0);
    gl.uniform1i(loc.multi,{pack:1,audio:2,hull:3}[kind]||0);
    gl.uniform1i(loc.metal,kind==='can'?1:0);
    gl.uniform1i(loc.flatObj,kind==='cutout'?1:0);
    gl.drawElements(gl.TRIANGLES,mesh.i.length,mesh.i.BYTES_PER_ELEMENT===4?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,0);
    ctx.clearRect(0,0,w,h);ctx.drawImage(surface,0,surface.height-h,w,h,0,0,w,h);
  }
  return {draw,dispose,clear(){for(const item of cache.keys()) dispose(item);}};
}

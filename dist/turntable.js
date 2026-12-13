// Interactive fitted surfaces. The same camera, material coordinates and
// light maps feed the GPU in motion and at rest. No readback on a drag.
import {seamLevel} from './upper-grain.js';
import {studioLight} from './studio-light.js';

export const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 color;
layout(location=3) in vec3 chart;
layout(location=4) in vec4 masking;
layout(location=5) in vec3 rear;
layout(location=6) in vec3 front;
layout(location=7) in float ambient;
uniform vec4 turn; // cos/sin yaw, cos/sin pitch
uniform vec4 frame; // scale, offset in clip units
out vec3 xyz, N, objectN, base, uv, backUV, frontUV;
out vec4 aux;
out float visibility;
flat out int kind;
vec3 rotatePoint(vec3 p){
  float z=turn.x*p.z-turn.y*p.x;
  return vec3(turn.x*p.x+turn.y*p.z,turn.z*p.y+turn.w*z,turn.z*z-turn.w*p.y);
}
void main(){
  vec3 p=rotatePoint(position);
  float w=1.0-.177*p.z;
  gl_Position=vec4(p.xy*frame.xy+frame.zw*w,-.68*p.z,w);
  N=rotatePoint(normal);
  xyz=position;objectN=normal;
  base=color;
  uv=chart;
  kind=chart.x>1.0?int(chart.x):chart.x<0.0?-1:0;
  // The low-detail seam is only useful offline.
  if(kind==0&&all(equal(color,vec3(192.,139.,107.))))kind=8;
  backUV=rear;
  frontUV=front;
  aux=masking;
  visibility=ambient;
}`;

export const fragment=`#version 300 es
precision highp float;
precision highp int;
in vec3 xyz,N,objectN,base,uv,backUV,frontUV;
in vec4 aux;
in float visibility;
flat in int kind;
uniform sampler2D leather,sole,back,front,seams,occlusion,grain,threadMap,braid,nickel,studio,quarter,fibers;
uniform vec4 tread;
uniform bool hasSole;
uniform bool plain;
uniform float seamY;
uniform bool hasSeam;
out vec4 result;
float sat(float f){return clamp(f,0.,1.);}
float sq(float x){return x*x;}
float quarterThread(float x){return seamY+.002*sq(x-690.);}
vec3 paint(vec3 color,vec4 sampleColor,float weight){
  return color*(1.-sampleColor.a*weight)+sampleColor.rgb*weight;
}
vec3 stitches(vec3 color,float d,float across){
  float line=d>32.3?36.:d>22.?28.5:d>13.?16.3:9.;
  vec2 coord=vec2((across+line*.15)*16.8,64.+(d-line)*16.)/128.;
  // Gradients are continuous across the periodic thread and row joins.
  vec2 scale=vec2(16.8,16.)/128.;
  vec2 st=textureGrad(threadMap,coord,dFdx(vec2(across,d))*scale,dFdy(vec2(across,d))*scale).rg;
  float width=max(.1,fwidth(d));
  float edge=1.-smoothstep(.3,3.5+.4*width,abs(d));
  color=color*(1.-.43*edge)+14.*sat(1.-abs(d-2.)*.5);
  return mix(color,color*(1.-st.r)+vec3(st.g*85.),1.-smoothstep(3.,4.,abs(d-line)));
}
void main(){
  vec3 n=normalize(N+vec3(0.,0.,1.e-6));
  n*=n.z<0.?-1.:1.;
  vec2 normalUV=.5+.496*n.xy;
  vec3 lamp=texture(studio,normalUV).rgb*255.;
  float diffuse=lamp.r/180.;
  vec3 spec=(lamp.g+lamp.b)*vec3(1.,.958,.916);
  float dark=1.-texture(occlusion,aux.xy/vec2(320.,544.)).r;
  if(plain)dark=1.-(1.-dark)*aux.w;
  else if(xyz.x>=.39||xyz.x<=-.235||xyz.y>=.155)dark=1.;
  float cavity=1.-visibility;
  float u=uv.y,v=uv.z;
  vec3 rgb;
  float alpha=1.;
  if(kind==8&&hasSole)discard;
  if(kind==-1){
    vec2 st=(uv.yz*(1200./640.))*tread.xy+tread.zw;
    vec4 soleColor=texture(sole,st);
    vec3 rubber=paint(base,vec4(soleColor.rgb*255.,soleColor.a),-uv.x);
    rgb=(rubber*(.61+.39*diffuse)+spec*.115)*(1.-.27*cavity);
  }else if(kind==0||kind==8){
    vec2 st=uv.yz;
    // Re-wrap the cap stitches independently of the profile projection.
    float offset=st.x-679.+.178*max(0.,st.y-403.);
    float delta=offset<17.?-7.-offset-(offset+7.)*.44:45.-offset+(45.-offset)*.42;
    bool cap=!plain&&xyz.x<-.318&&xyz.x>-.506&&xyz.y<.36&&uv.x>0.;
    if(cap&&offset> -7.&&offset<45.)st.x+=delta;
    vec4 c=texture(leather,(st+.5)/vec2(912.,608.));
    if(hasSeam){
      vec2 p=st-vec2(60.,210.);
      vec4 hi=texture(seams,(p+.5)/vec2(552.,310.));
      vec2 fade=smoothstep(vec2(0.),vec2(9.),min(p,vec2(552.,310.)-p));
      c=mix(c,hi,fade.x*fade.y);
    }
    float leatherWeight=uv.x;
    if(seamY>0.&&uv.x>0.){
      float sx=642.-550.*xyz.x,sz=abs(550.*xyz.z);
      float dy=703.+550.*xyz.y-quarterThread(sx);
      float band=smoothstep(642.,691.,sx)*(1.-smoothstep(782.,794.,sx))*smoothstep(65.,92.,sz)
        *smoothstep(-18.,-6.,dy)*(1.-smoothstep(14.,29.,dy));
      leatherWeight=max(leatherWeight,.96*band);
    }
    float panelWeight=backUV.z>640.?backUV.x:0.;
    float panel=textureSize(back,0).y>640?panelWeight:0.;
    leatherWeight*=1.-(panelWeight-panel);
    rgb=paint(base,vec4(c.rgb*255.,c.a),leatherWeight);
    vec4 heel=texture(back,(backUV.yz+.5)/vec2(textureSize(back,0)));
    vec4 tongue=texture(front,(frontUV.yz+.5)/vec2(368.,556.));
    rgb=paint(rgb,vec4(heel.rgb*255.,heel.a),backUV.x);
    rgb=paint(rgb,vec4(tongue.rgb*255.,tongue.a),frontUV.x);
    vec2 pos=vec2(474.-550.*xyz.x,311.+550.*xyz.y);
    float lateral=550.*xyz.z;
    bool across=pos.y<165.&&abs(lateral+17.)<70.&&(pos.x<151.||pos.x>250.);
    vec2 gUV=across?vec2(3.7*lateral,pos.y*3.6):pos*vec2(3.4,3.5)+vec2(2.7,-1.6)*lateral;
    float g=texture(grain,gUV/256.).r*255.-128.;
    if(seamY>0.){
      vec3 w=objectN*objectN;w*=w;
      vec3 coord=vec3(pos,lateral)*(3.5/256.);
      vec3 planes=vec3(texture(grain,coord.zy).r,texture(grain,coord.xz).r,texture(grain,coord.xy).r);
      float local=dot(w,planes)/max(1.e-6,w.x+w.y+w.z)*255.-128.;
      float weight=smoothstep(263.,360.,pos.x)*smoothstep(165.,260.,pos.y)*(1.-smoothstep(462.,526.,pos.y));
      g=mix(g,local*(.35/.39),weight);
      spec*=1.-.52*weight;
    }
    g*=smoothstep(-.56,-.51,xyz.y)*(1.-smoothstep(.30,.35,xyz.y));
    g*=1.-.53*panel;
    spec*=1.-.75*panel;
    vec3 smoothHide=rgb*diffuse+spec+g*(plain?.39:.54);
    vec2 napUV=vec2(lateral*2.12+pos.x*.41,pos.y*2.46)/256.;
    vec2 nx=dFdx(napUV),ny=dFdy(napUV);
    if(plain&&aux.z>0.){
      float tuft=textureGrad(fibers,napUV,nx,ny).r*255.-128.;
      float glancing=sq(1.-sat(n.z));
      vec3 soft=rgb*(diffuse*(1.+tuft*.0064)+glancing*.32)
        +vec3(1.,.76,.49)*(glancing*8.+tuft*.15)+spec*.13;
      smoothHide=mix(smoothHide,soft,sat(aux.z));
    }
    rgb=smoothHide*mix(dark,1.,.8*panel)*(1.-.81*cavity*(1.-.68*panel));
    vec3 sewn=stitches(rgb,aux.z,aux.w);
    if(cap)rgb=sewn;
  }else{
    float key=max(0.,dot(n,vec3(-.24,-.38,.892)));
    float lum=max(0.,dot(n,vec3(-.39,-.56,.73)));
    if(kind==2){
      vec4 t=texture(braid,vec2(u*5.84,v*384.+1.)/128.)*255.;
      rgb=t.rgb*(.52+.68*lum)+vec3(1.,1.,1.06)*(.027+.215*sq(sq(key)))*t.a;
    }else if(kind==3){
      float wear=(texture(grain,n.xy*.863).r*255.-128.)*(plain?.70:.37);
      rgb=texture(nickel,normalUV+vec2(-.215,.275)*wear/256.).rgb*255.*v+wear;
    }else if(kind==5){
      float w=v*104.;
      float pores=texture(grain,vec2(w,u)/64.).r*255.-128.;
      float roll=1.-.4*sat(1.-w*.3);
      rgb=(vec3(128.,70.,54.)+pores*.68+4.*sin(.081*w+.03*u)+2.*sin(.181*u))*diffuse*roll+spec;
      if(plain){
        float level=(40.+pores*.26+2.2*sin(.081*w+.03*u)+1.1*sin(.181*u))*diffuse*roll;
        float raw=max(sat(1.-w*.36),sat((u-699.55)*1.26)*sat((707.2-u)*.26));
        rgb=level+vec3(0.,-2.,1.)+spec*.73+vec3(88.+pores,34.+pores*.62,9.)*raw;
        rgb+=(base-vec3(131.,66.,48.))*diffuse*roll;
      }
      float d=w-(w<36.?9.7:65.5);
      vec2 st=texture(threadMap,vec2(u*17.75,64.+d*16.)/128.).rg;
      st*=1.-smoothstep(3.,4.,abs(d));
      float depth=700.-u;
      vec2 end=texture(quarter,vec2(w/104.,depth/128.)).rg;
      st=mix(end,st,smoothstep(122.,128.,depth));
      rgb=(rgb*(1.-st.x*.797)+st.y*(plain?52.:97.))*dark;
      float bend=plain?836.+.001*sq(642.-550.*xyz.x-735.):775.+.0024*sq(642.-550.*xyz.x-685.);
      alpha=1.-max(smoothstep(.82,.952,v),smoothstep(bend-7.,bend+2.,703.+550.*xyz.y));
      if(seamY>0.){
        float sx=642.-550.*xyz.x;
        float lineY=textureSize(back,0).y>640&&xyz.z>0.?789.+.0017*sq(sx-694.):quarterThread(sx);
        alpha=1.-max(smoothstep(.70,.932,v),smoothstep(lineY-12.,lineY,703.+550.*xyz.y));
      }
      if(alpha<=0.)discard;
    }else if(kind==6){
      float g=texture(grain,vec2(v*82.,u*14.)/256.).r*255.-128.;
      rgb=vec3(230.,196.,148.)*(.72+.43*lum)*(.72+.28*sat(min(v,1.-v)*5.))+g*.95;
    }else rgb=plain?vec3(24.,19.,18.)*v:(kind==4?vec3(39.,30.,27.):vec3(105.,51.,39.))*v;
    rgb*=1.-.68*cavity;
  }
  result=vec4(clamp(rgb/255.,0.,1.)*alpha,alpha);
}`;

function program(gl){
  const prog=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const part=gl.createShader(type);
    gl.shaderSource(part,source);gl.compileShader(part);gl.attachShader(prog,part);gl.deleteShader(part);
  }
  gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){
    const message=gl.getAttachedShaders(prog).map(s=>gl.getShaderInfoLog(s)).join(' ')+gl.getProgramInfoLog(prog);
    gl.deleteProgram(prog);throw Error(message);
  }
  return prog;
}

export function turntable(canvas,model,onLost){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,depth:true,stencil:false});
  if(!gl)return null;
  const buffers=[],maps=[],last=[],empty=new Uint8Array(4);
  let source,prog,closed=false,indices,updated=false,oldW=0,oldH=0;
  const lost=e=>{e.preventDefault();if(!closed)onLost();};
  function dispose(){
    if(closed)return;
    closed=true;canvas.removeEventListener('webglcontextlost',lost);
    for(const b of buffers)gl.deleteBuffer(b);
    for(const t of maps)gl.deleteTexture(t);
    if(prog)gl.deleteProgram(prog);
    if(!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
  try{
    prog=program(gl);gl.useProgram(prog);
    const loc=name=>gl.getUniformLocation(prog,name);
    const turn=loc('turn'),frame=loc('frame'),tread=loc('tread'),sole=loc('hasSole'),seam=loc('hasSeam');
    gl.uniform1i(loc('plain'),!!model.plain);
    gl.uniform1f(loc('seamY'),model.legacyUpper?0:seamLevel[model.spec?.id]||0);
    const ext=gl.getExtension('EXT_texture_filter_anisotropic');
    const limit=ext?Math.min(4,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)):1;
    const samples=gl.getParameter(gl.SAMPLES);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    const names=['leather','sole','back','front','seams','occlusion','grain','threadMap','braid','nickel','studio','quarter','fibers'];
    for(const [n,name] of names.entries()){
      maps.push(gl.createTexture());gl.uniform1i(loc(name),n);
    }
    function map(slot,pixels,w,h,channels=4,repeat=false){
      if(last[slot]===pixels&&slot in last)return;
      updated=true;last[slot]=pixels;
      const data=pixels instanceof Int8Array?Uint8Array.from(pixels,x=>x+128):pixels;
      gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(gl.TEXTURE_2D,maps[slot]);
      const format=[0,gl.RED,gl.RG,gl.RGB,gl.RGBA][channels];
      const internal=[0,gl.R8,gl.RG8,gl.RGB8,gl.RGBA8][channels];
      gl.texImage2D(gl.TEXTURE_2D,0,internal,data?w:1,data?h:1,0,format,gl.UNSIGNED_BYTE,data||empty);
      const param=(k,v)=>gl.texParameteri(gl.TEXTURE_2D,k,v);
      param(gl.TEXTURE_WRAP_S,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
      param(gl.TEXTURE_WRAP_T,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
      param(gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      param(gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      if(ext&&slot<5)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,limit);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    function attribute(slot,n,stride=0,offset=0,byte=false){
      gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(slot,n,byte?gl.UNSIGNED_BYTE:gl.FLOAT,byte,stride,offset);
    }
    function buffer(data,type=gl.ARRAY_BUFFER){
      const b=gl.createBuffer();buffers.push(b);gl.bindBuffer(type,b);gl.bufferData(type,data,gl.STATIC_DRAW);
    }
    function mesh(){
      for(const b of buffers)gl.deleteBuffer(b);
      buffers.length=0;
      const {v,i}=source=model.mesh;
      buffer(v);for(let n=0;n<4;n++)attribute(n,3,48,12*n);
      if(model.finish){buffer(model.finish.uv);attribute(4,4);}
      else{gl.disableVertexAttribArray(4);gl.vertexAttrib4f(4,0,0,0,0);}
      buffer(model.rear);attribute(5,3);
      buffer(model.frontUV);attribute(6,3);
      if(model.light){buffer(model.light);attribute(7,1,0,0,true);}
      else{gl.disableVertexAttribArray(7);gl.vertexAttrib1f(7,1);}
      // Draw the feathered edge after the opaque upper.
      indices=new Uint16Array(i.length);
      let k=0;
      for(const facing of [false,true])for(let j=0;j<i.length;j+=3){
        if((v[12*i[j]+9]===5)!==facing)continue;
        indices[k++]=i[j];indices[k++]=i[j+1];indices[k++]=i[j+2];
      }
      buffer(indices,gl.ELEMENT_ARRAY_BUFFER);
    }
    function render(yaw,pitch,size,x,y){
      if(closed||gl.isContextLost())return false;
      if(source!==model.mesh)mesh();
      const f=model.finish||{},t=model.textures,m=t[1],w=canvas.width,h=canvas.height;
      map(0,t[0],912,608);map(1,m?.data,m?.width,m?.height);
      map(2,t[2],320,t[2]?.length/1280||640);map(3,t[3],368,556);map(4,f.seams,1104,620);
      map(5,f.occlusion,320,544,1);map(6,f.grain,256,256,1,true);
      map(7,f.thread,128,128,2,true);map(8,f.braid,128,128,4,true);
      map(9,f.nickel,256,256,3);map(10,studioLight(),256,256,3);map(11,f.quarter,416,512,2);
      map(12,f.nap,256,256,1,true);
      gl.uniform1i(sole,!!m);gl.uniform1i(seam,!!f.seams);
      if(m)gl.uniform4f(tread,m.scale/m.width,m.scale/m.height,-m.left/m.width,-m.top/m.height);
      const sy=Math.sin(yaw),mag=2*size/(1+.059*sy*sy);
      gl.uniform4f(turn,Math.cos(yaw),sy,Math.cos(pitch),Math.sin(pitch));
      gl.uniform4f(frame,mag/w,-mag/h,2*x/w,-2*y/h);
      gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
      // Check allocation failures when resources change only. Synchronous
      // GL queries on every frame would stall the drawing loop.
      if(updated||oldW!==w||oldH!==h){
        oldW=w;oldH=h;updated=false;
        if(gl.getError()!==gl.NO_ERROR)return false;
      }
      return true;
    }
    canvas.addEventListener('webglcontextlost',lost);
    return {render,dispose,samples,limit};
  }catch(err){dispose();throw err;}
}

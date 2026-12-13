"""Original modeled kitchen miniatures with a common studio rig.
Run Blender 4.3+ with ImageMagick on PATH from the checkout root.
  blender -b -t 4 -P tools/beauty/kitchen.py -- dist/assets [mixer oyster ...]
Skip the key list to regenerate all products. Nimbus Sans is optional for lettering.
Use SPIN_SIZE and SPIN_SAMPLES for quick previews. No image textures required.
"""
import bpy, math, random, os, sys, subprocess, tempfile
from mathutils import Vector, Matrix
from math import pi, cos, sin, radians, sqrt
args = sys.argv[sys.argv.index('--')+1:]
out=args[0]
os.makedirs(out,exist_ok=True)
size=int(os.getenv('SPIN_SIZE',636))
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=int(os.environ.get('SPIN_SAMPLES',24))
scene.cycles.use_denoising=False
scene.cycles.max_bounces=5
scene.cycles.diffuse_bounces=2
scene.cycles.glossy_bounces=4
scene.cycles.transparent_max_bounces=10
scene.cycles.use_adaptive_sampling=True
scene.cycles.adaptive_threshold=.064
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.render.resolution_percentage=100
scene.view_settings.view_transform='Khronos PBR Neutral'
scene.view_settings.look='None'
scene.world=bpy.data.worlds.new('Studio')
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.25,.26,.28,1)


def rgb(h):
    return (*[(int(h[i:i+2],16)/255)**2.2 for i in (0,2,4)],1)


def mat(h,rough=.28,metal=0,coat=.14,bump=0,alpha=1):
    m=bpy.data.materials.new('finish '+h)
    m.use_nodes=True
    tree=m.node_tree
    b=tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=rgb(h)
    b.inputs['Roughness'].default_value=rough
    b.inputs['Metallic'].default_value=metal
    b.inputs['Coat Weight'].default_value=coat
    b.inputs['Coat Roughness'].default_value=rough*.65
    if bump:
        noise=tree.nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value=115
        noise.inputs['Detail'].default_value=2
        tex=tree.nodes.new('ShaderNodeBump')
        tex.inputs['Strength'].default_value=bump
        tex.inputs['Distance'].default_value=.023
        tree.links.new(noise.outputs['Fac'],tex.inputs['Height'])
        tree.links.new(tex.outputs['Normal'],b.inputs['Normal'])
    if alpha<1:
        mx=tree.nodes.new('ShaderNodeMixShader')
        tr=tree.nodes.new('ShaderNodeBsdfTransparent')
        mx.inputs[0].default_value=alpha
        tree.links.new(tr.outputs[0],mx.inputs[1])
        tree.links.new(b.outputs[0],mx.inputs[2])
        tree.links.new(mx.outputs[0],tree.nodes.get('Material Output').inputs[0])
    return m


def enamel(lo,hi):
    m=mat(lo,.20,.01,.56,.12)
    t=m.node_tree
    z=t.nodes.new('ShaderNodeSeparateXYZ')
    t.links.new(t.nodes.new("ShaderNodeTexCoord").outputs['Generated'],z.inputs[0])
    ramp=t.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color=rgb(lo)
    ramp.color_ramp.elements[0].position=.05
    ramp.color_ramp.elements[1].color=rgb(hi)
    ramp.color_ramp.elements[1].position=.925
    t.links.new(z.outputs['Z'],ramp.inputs[0])
    t.links.new(ramp.outputs['Color'],t.nodes.get('Principled BSDF').inputs['Base Color'])
    return m


def point(o,center=(0,0,1.5)):
    o.rotation_euler=(Vector(center)-o.location).to_track_quat('-Z','Y').to_euler()


def card(x,y,z,w,h,e):
    """Reflection card for studio highlights, invisible to the camera and diffuse rays."""
    bpy.ops.mesh.primitive_plane_add(size=1,location=(x,y,z))
    o=bpy.context.object;o.scale=(w,h,1);point(o)
    m=bpy.data.materials.new('bounce')
    m.use_nodes=True
    t=m.node_tree
    n=t.nodes.new('ShaderNodeEmission');n.inputs[1].default_value=e
    t.links.new(n.outputs[0],t.nodes.get('Material Output').inputs[0])
    m.cycles.emission_sampling='NONE'
    o.data.materials.append(m)
    o.visible_camera=o.visible_shadow=o.visible_diffuse=False


def light(x,y,z,w,h,power):
    bpy.ops.object.light_add(type='AREA',location=(x,y,z))
    o=bpy.context.object;point(o)
    o.data.shape='RECTANGLE';o.data.size=w;o.data.size_y=h
    o.data.energy=power
    o.visible_glossy=False
light(-5,-5,10,5,6,880)
light(5,-1.5,5,1.8,7,230)
light(0,4,7,4,3,440)
for x,y,w,h,e in [(-4,-7,4.5,20,2.3),(4,-7,2,22,.06),(7,-6,.5,15,1.9),(-7,2,6,14,.025),(4,6,4,18,.025),(5,5,.26,18,3),(1,-7,1.2,16,.04),(-2.5,6,1,18,1.45)]:
    card(x,y,2,w,h,e)
card(0,1,-5,8,8,.56)
card(-3,-2,8,3,9,1.4)
card(3,0,8,4,10,.064)
card(0,3,8,2,9,.8)
card(0,5,5,6,7,.62)
card(-5,4,8,3,8,2.2)
card(0,4,-6,10,.8,.035)
bpy.ops.object.camera_add()
cam=scene.camera=bpy.context.object
cam.data.type='ORTHO'
studio=set(bpy.data.objects)


def paint(m,o=None):
    o=o or bpy.context.object
    o.data.materials.append(m)
    for p in o.data.polygons:p.use_smooth=True
    return o


def mesh(v,f,m):
    d=bpy.data.meshes.new('part')
    d.from_pydata(v,[],f);d.update()
    ob=bpy.data.objects.new('part',d)
    scene.collection.objects.link(ob)
    return paint(m,ob)


def loft(rows,m,x=0,y=0,n=104):
    """Join cross sections given by (radius, z[, depth, exponent, lateral_offset])."""
    v,f=[],[]
    for i,row in enumerate(rows):
        w,z,*etc=row
        d=etc[0] if etc else w
        exponent=etc[1] if len(etc)>1 else 1
        offset=etc[2] if len(etc)>2 else 0
        def p(k):
            return math.copysign(abs(k)**exponent,k)
        for k in range(n):
            a=k*2*pi/n
            v.append((x+offset+w*p(cos(a)),y+d*p(sin(a)),z))
            if i:
                j=(k+1)%n
                f.append(((i-1)*n+k,(i-1)*n+j,i*n+j,i*n+k))
    f+=[tuple(reversed(range(n))),tuple(range(n*(len(rows)-1),n*len(rows)))]
    return mesh(v,f,m)


def tube(r,z,b,m,f=.028,x=0,y=0,n=96):
    f=min(f,(b-z)*.48,r*.85)
    return loft([(r-f,z),(r-.3*f,z+.1*f),(r,z+f),(r,b-f),(r-.3*f,b-.12*f),(r-f,b)],m,x,y,n)


def bevel(o,r):
    if r>0:
        a=o.modifiers.new('edge','BEVEL');a.width=r;a.segments=5;a.harden_normals=True
    o.modifiers.new('normal','WEIGHTED_NORMAL')
    return o


def box(loc,dims,r,m):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
    o=paint(m)
    for v in o.data.vertices:
        for i in range(3):v.co[i]*=dims[i]
    return bevel(o,r)


def slab(outline,b,t,m,be=.015):
    n=len(outline)
    points=[(x,y,h) for h in (b,t) for x,y in outline]
    f=[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    f+=[tuple(reversed(range(n))),tuple(range(n,2*n))]
    return bevel(mesh(points,f,m),be)


def wire(coords,r,m,rounding=True):
    d=bpy.data.curves.new('stroke','CURVE')
    d.dimensions='3D';d.resolution_u=16;d.bevel_depth=r;d.bevel_resolution=4
    d.use_fill_caps=True
    line=d.splines.new('BEZIER' if rounding else 'POLY')
    if rounding:
        line.bezier_points.add(len(coords)-1)
        for p,co in zip(line.bezier_points,coords):
            p.co=co;p.handle_left_type=p.handle_right_type='AUTO'
    else:
        line.points.add(len(coords)-1)
        for p,co in zip(line.points,coords):p.co=(*co,1)
    o=bpy.data.objects.new('stroke',d);scene.collection.objects.link(o)
    d.materials.append(m)
    return o


def ring(r,z,rr,m,x=0,y=0):
    bpy.ops.mesh.primitive_torus_add(location=(x,y,z),major_radius=r,minor_radius=rr,major_segments=104,minor_segments=12)
    return paint(m)


def ball(x,y,z,a,b,c,m):
    bpy.ops.mesh.primitive_uv_sphere_add(location=(x,y,z),segments=40,ring_count=20)
    o=paint(m);o.scale=(a,b,c)
    return o


def rot(o,ax='X',dg=90,offset=(0,0,0)):
    o.rotation_euler=Matrix.Rotation(radians(dg),3,ax).to_euler()
    o.location=offset
    return o


def label(txt,loc,sz,m,style='Bold',above=False,r=0,spacing=1,raised=0):
    bpy.ops.object.text_add()
    o=bpy.context.object;d=o.data
    d.body=txt;d.size=sz;d.space_character=spacing
    d.align_x='CENTER';d.align_y='CENTER';d.resolution_u=5
    fn='/usr/share/fonts/opentype/urw-base35/NimbusSans-'+style+'.otf'
    if os.path.exists(fn):d.font=bpy.data.fonts.load(fn,check_existing=True)
    d.extrude=raised;d.bevel_depth=.25*raised
    d.materials.append(m)
    bpy.ops.object.convert(target='MESH')
    for p in o.data.vertices:
        a,b,c=p.co
        if r:p.co=((r+c)*sin(a/r),-(r+c)*cos(a/r),b)
        elif not above:p.co=(a,-c,b)
    o.location=loc
    return o

steel=mat('e3e2dd',.235,.95,.08,.025)
chrome=mat('eeecea',.122,.99,.04)
satin=mat('c8c5c2',.326,.92,.06,.082)
iron=mat('383739',.422,.18,.08,.65)
graphite=mat('222325',.248,.06,.1,.08)
black=mat('0c0b0d',.5,0,0)
rubber=mat('222326',.53,0,.018,.2)
glass=mat('b4c7ce',.128,.68,.28,0,.25)
edge=mat('b3c4c7',.13,.74,.35,0,.58)
ivory=mat('f7f3eb',.235,.11,.4)
red=mat('bb1621',.198,.1,.56,.038)
logo=mat('e4202a',.23,.15)
wood=mat('814321',.365,.02,.24,.12)
gold=mat('c59342',.245,.91,.24)
items={}


# Product decorators register a builder and fixed camera elevation and azimuth.
def item(name,elev=34,az=0):
    def add(fn):
        items[name]=(fn,elev,az)
        return fn
    return add


def render():
    """Fit each product to the camera with consistent overscan and a tight alpha crop."""
    with tempfile.TemporaryDirectory() as scratch:
        for k in args[1:] or items:
            for o in set(bpy.data.objects)-studio:bpy.data.objects.remove(o,do_unlink=True)
            fn,elev,az=items[k];fn()
            a,b=radians(elev),radians(az)
            cam.location=Vector((20*sin(b)*cos(a),-20*cos(b)*cos(a),20*sin(a)))
            point(cam,(0,0,0))
            viewport=cam.rotation_euler.to_matrix();inv=viewport.transposed()
            bpy.context.view_layer.update()
            points=[]
            for o in set(bpy.data.objects)-studio:
                if o.type=='MESH':pts=[p.co for p in o.data.vertices]
                elif o.type=='CURVE':pts=[Vector(p) for p in o.bound_box]
                else:continue
                points.extend([inv@(o.matrix_world@p) for p in pts])
            spans=[(min(r[i] for r in points),max(r[i] for r in points)) for i in (0,1)]
            cx,cy=[(a+b)/2 for a,b in spans]
            w,h=[(b-a)*1.06 for a,b in spans]
            cam.location+=viewport@Vector((cx,cy,0))
            cam.data.ortho_scale=max(w,h)
            factor=size*1.06*(1.5 if scene.cycles.samples>=16 else 1.0)/cam.data.ortho_scale
            scene.render.resolution_x=round(w*factor)
            scene.render.resolution_y=round(h*factor)
            file=os.path.join(scratch,'home-'+k+'.png')
            scene.render.filepath=file
            bpy.ops.render.render(write_still=True)
            subprocess.run(['magick',file,'-trim','+repage','-bordercolor','none','-border','3',
                '-channel','RGB','-selective-blur','0x1.1+16%','+channel','-resize',f'{size}x{size}','-define','webp:alpha-quality=96','-quality','91',
                os.path.join(out,'home-'+k+'.webp')],check=True)


def hoop(r,z,m,scale=1):
    # Wide cast handles
    for sign in (-1,1):
        points=[(sign*(r-.18),-.62,z-.11),(sign*(r+.31),-.67,z-.05),(sign*(r+.61),-.55,z+.037),
                (sign*(r+.64),0,z+.052),(sign*(r+.61),.55,z+.037),(sign*(r+.31),.67,z-.05),(sign*(r-.18),.62,z-.11)]
        o=wire([(x,y*scale,z/scale) for x,y,z in points],.12,m);o.scale=(1,1,scale)


def dutch(lo,hi,depth):
    m=enamel(lo,hi);solid=mat(hi,.21,.09,.46,.05)
    r=1.92;z=depth
    loft([(1.42,0),(1.58,.04),(1.71,.14),(1.8,.31),(1.85,.54),(1.899,z-.17),(1.938,z-.08),(1.939,z-.05),(1.922,z-.012),(1.84,z)],m)
    hoop(r,z-.145,solid,.81)
    ring(r-.045,z,.052,black)
    loft([(1.862,z),(1.964,z+.038),(1.972,z+.08),(1.929,z+.14),(1.632,z+.266),(1.31,z+.344),(.89,z+.397),(.46,z+.42),(.37,z+.43)],m)
    for rr,zz in [(1.364,.34),(1.51,.305),(1.662,.254)]:
        ring(rr,z+zz,.031,solid)
    for i,c in enumerate('LE CREUSET'):
        a=(i-4.5)*.116
        o=label(c,(.975*sin(a),.975*cos(a),z+.397),.169,solid,above=True,raised=.016)
        o.rotation_euler=(radians(-6),0,-a)
    tube(.307,z+.427,z+.462,black,.018)
    loft([(.324,z+.44),(.344,z+.462),(.33,z+.492),(.19,z+.567),(.18,z+.64),(.274,z+.7),(.395,z+.755),(.41,z+.808),(.38,z+.841),(.248,z+.853),(.04,z+.856)],steel)
    ring(.299,z+.846,.009,chrome)
    label('LE CREUSET',(0,0,z+.859),.073,graphite,above=True)


@item('oyster',46,9)
def oyster():dutch('45443f','98928a',1.76)


@item('cerise',55,-8)
def cerise():dutch('720317','df1529',1.52)


@item('braise',60,-11)
def braise():dutch('c22904','ff8713',.91)


def handle(x,z,m,hole=True):
    pts=[(x,-.31),(x+.28,-.264),(x+.61,-.14),(x+1.4,-.17),(x+2.19,-.203),(x+2.41,-.188),(x+2.52,-.13),(x+2.555,0)]
    pts+= [(a,-b) for a,b in reversed(pts[:-1])]
    o=slab([(a-x,b) for a,b in pts],0,.16,m,.055)
    rot(o,'Y',-9,(x,0,z))
    if hole:
        rot(ball(0,0,0,.142,.082,.01,black),'Y',-9,(x+2.249,0,z+.519))
    if m!=iron:
        for v in [-.175,.175]:
            ball(x+.026,v,z+.177,.062,.062,.017,chrome)


def pan(m,z,r):
    loft([(r-.48,0),(r-.385,.016),(r-.31,.059),(r-.246,.16),(r-.03,z-.09),(r,z-.04),
        (r,z-.01),(r-.043,z+.016),(r-.081,z),(r-.099,z-.038),(r-.284,.257),(r-.37,.153),(r-.473,.13),(.024,.128)],m)
    handle(r-.05,z-.178,m)
    if m==iron:
        ring(r-.035,z-.019,.023,mat('403f42',.403,.24,.12,.57))
        wire([(-r+.14,-.51,z-.135),(-r-.281,-.414,z-.067),(-r-.32,0,z-.04),(-r-.281,.414,z-.067),(-r+.14,.51,z-.135)],.09,m)
        for s in (-1,1):
            slab([(-.325,s*r-s*.067),(0,s*(r+.125)),(.325,s*r-s*.067)],z-.097,z-.015,iron,.03)
    else:
        ring(r-.03,z-.012,.02,chrome)
        ring(r-.476,.127,.008,satin)
        for sign in (-1,1):ball(1.5,.176*sign,.393,.047,.064,.067,steel)


@item('ironpan',65,-3)
def ironpan():pan(iron,.65,1.79)


@item('steelpan',56,6)
def steelpan():pan(steel,.568,1.7)


def steelPot(z,saute=False):
    r=1.82
    loft([(1.516,0),(1.666,.024),(1.754,.073),(1.804,.175),(1.804,z-.11),(1.827,z-.041),(1.883,z-.02),(1.886,z+.017),(1.751,z+.021)],steel)
    ring(1.828,z+.015,.023,chrome)
    tube(1.69,.0,.066,satin)
    loft([(1.79,z),(1.825,z+.039),(1.812,z+.087),(1.753,z+.118),(1.676,z+.139),(.98,z+.164),(.13,z+.17)],satin)
    ring(1.748,z+.093,.028,steel)
    ring(1.658,z+.132,.015,steel)
    wire([(-.52,0,z+.15),(-.557,0,z+.409),(-.386,0,z+.512),(0,0,z+.531),(.386,0,z+.512),(.557,0,z+.409),(.52,0,z+.15)],.073,chrome)
    for sign in (-1,1):
        if saute and sign>0:
            handle(r-.05,z-.202,steel);continue
        wire([(sign*1.77,-.57,z-.349),(sign*2.12,-.56,z-.22),(sign*2.36,-.416,z-.118),(sign*2.4,0,z-.096),(sign*2.36,.416,z-.118),(sign*2.12,.56,z-.22),(sign*1.77,.57,z-.349)],.086,steel)
        for k in [-.57,.57]:
            ball(sign*1.727,k,z-.34,.074,.127,.139,chrome)


@item('stock',35,-11)
def stock():steelPot(2.73)


@item('saute',45,-6)
def saute():steelPot(.864,True)


def faceTube(x,y,z,r,l,m,b=.015):
    return rot(tube(r,0,l,m,b),'X',90,(x,y,z))


def faceRing(x,y,z,r,k,m):
    return rot(ring(r,0,k,m),'X',90,(x,y,z))


def dial(x,y,z,r):
    faceTube(x,y,z,r,.063,black)
    faceTube(x,y-.044,z,r*.94,.041,chrome)
    faceTube(x,y-.074,z,r*.91,.13,graphite)
    faceTube(x,y-.197,z,r*.79,.027,rubber,.012)
    faceTube(x,y-.217,z,r*.7,.013,graphite,.006)
    box((x,y-.212,z+r*.57),(.022,.042,r*.43),.006,ivory)


def plug(x,y,z):
    w=.127
    box((x,y,z),(w*2,.075,w*2.49),.032,black)
    rot(box((0,0,0),(w*1.49,.108,w*2.07),.026,rubber),'X',14,(x,y-.051,z))
    box((x,y-.11,z+.06),(.012,.022,.055),.004,ivory)
    faceRing(x,y-.13,z-.06,.022,.007,ivory)


@item('blend',13,15)
def blender():
    # Vitamix 5200 inspired study. Mechanical switches and quart marks.
    cream=mat('e7e3da',.2,.01,.375,.045)
    for i in [-.714,.714]:
        for j in [-.86,.86]:
            tube(.136,0,.134,rubber,.028,i,j)
    box((0,0,.187),(2.011,2.32,.185),.075,graphite)
    loft([(1.005,.225,1.156,.18),(1.023,.271,1.167,.17),(1.024,.33,1.164,.167),
          (1.011,1.054,1.15,.213),(.977,1.11,1.09,.227),(.914,1.218,.91,.245),
          (.902,1.701,.86,.263),(.891,1.763,.85,.267),(.813,1.806,.78,.29)],cream)
    box((0,-1.143,.719),(1.891,.061,.789),.046,graphite)
    box((0,-1.173,.719),(1.802,.015,.711),.014,steel)
    box((0,-1.184,.713),(1.784,.019,.693),.013,black)
    dial(0,-1.189,.689,.229)
    for i in range(10):
        a=radians(-132+i*29)
        x,z=.299*sin(a),.678+.299*cos(a)
        label(str(i+1),(x,-1.204,z),.080,ivory,'Regular')
    for x,high,low in [(-.636,'HIGH','VARIABLE'),(.636,'ON','OFF')]:
        plug(x,-1.229,.778)
        label(high,(x,-1.206,.989),.059,ivory)
        label(low,(x,-1.206,.553),.052,ivory)
    label('Vitamix',(0,-.898,1.434),.246,graphite,'BoldItalic')
    label('5200',(0,-1.204,.445),.046,ivory)
    for j in range(6):
        for k in range(2):
            box((1.009,.273+k*.415,.351+j*.064),(.025,.39,.036),.013,rubber)
    box((0,0,1.832),(1.661,1.646,.164),.086,rubber)
    tube(.659,1.894,2.21,rubber,.057)
    for i in [-.697,.697]:
        for j in [-.614,.614]:
            box((i,j,1.99),(.198,.201,.31),.064,graphite)
    tube(.622,2.068,2.247,edge,.036)
    tube(.359,2.198,2.333,satin)
    # The jug is smoke-tinted and ribbed, with a distinct dark grip.
    rows=[(.612,2.17,.612,.366),(.642,2.211,.642,.361),(.65,2.309,.65,.36),
          (.511,2.457,.511,.44),(.49,2.616,.49,.48),(.543,2.793,.543,.532),
          (.785,4.278,.785,.67),(.82,4.526,.82,.7),(.817,4.669,.817,.71)]
    loft(rows,glass)
    for h in [2.334,2.468,2.63]:
        ring(.617 if h<2.4 else .524,h,.0185,edge)
    for i in range(8):
        a=radians(22.5+45*i)
        def p(v,k):
            return math.copysign(abs(v)**k,v)
        wire([((r-.019)*p(sin(a),k),(r-.019)*p(cos(a),k),z) for r,z,d,k in rows],.025,edge)
    for i in range(19):
        r=.549+i*.01388;z=2.83+.084*i
        major=i%3==0
        w=.153 if major else .069
        box((-.136,-r,z),(w,.016,.009),.002,graphite)
        if major:label(str(16+i*3),(.076,-r-.022,z),.079,rubber)
    for j in (-1,1):
        wire([(.698,j*.057,4.494),(1.11,j*.057,4.45),(1.149,j*.057,4.30),
              (1.046,j*.057,2.799),(.555,j*.057,2.687)],.071,edge)
    ret=wire([(.767,0,4.439),(1.101,0,4.407),(1.217,0,4.301),(1.198,0,3.909),
              (1.156,0,3.132),(1.103,0,2.736),(.735,0,2.682)],.135,rubber);ret.scale.y=1.43
    # Upper black lid with translucent removable plug.
    loft([(.854,4.5,.856,.718),(.893,4.543,.895,.728),(.906,4.657,.904,.74),
          (.896,4.704,.891,.764),(.717,4.795,.715,.812),(.566,4.809,.566,.857),
          (.514,4.886),(.453,4.904),(.303,4.916)],graphite)
    tube(.334,4.892,4.992,edge)
    loft([(.352,4.943),(.395,4.987),(.387,5.071),(.321,5.084),(.305,5.056),(.05,5.053)],glass)
    ring(.385,5.037,.019,edge)
    box((-.902,0,4.612),(.392,.374,.113),.041,graphite)


@item('mixer',16,-27)
def standMixer():
    # Foot, lifting arm and mixing bowl.
    scarlet=mat('bd081c',.18,.042,.64,.026)
    base=[(1.907,0,1.047,.79,.016),(1.953,.037,1.082,.775,.018),(1.972,.087,1.09,.779,.020),
          (1.951,.16,1.074,.768,.025),(1.91,.215,1.025,.771,.02),(1.826,.27,.982,.76,.016)]
    loft(base,scarlet)
    bx=-.88
    tube(1.048,.057,.296,scarlet,.062,bx)
    tube(.771,.27,.338,chrome,.039,bx)
    tube(.688,.312,.372,steel,.028,bx)
    # Sculpted red pedestal transitioning into the rear hinge.
    loft([(1.275,.203,.803,.74,.546),(1.124,.276,.724,.74,.613),(.741,.433,.622,.81,.849),
          (.585,.603,.576,.93,.96),(.461,1.054,.472,1,1.045),(.429,1.431,.461,1,1.117),
          (.476,2.235,.504,.85,1.127),(.497,2.371,.547,.85,1.118),(.545,2.419,.572,.82,1.103),
          (.526,2.487,.553,.846,1.103)],scarlet)
    tube(.541,2.462,2.496,graphite,.012,1.116)
    faceTube(1.117,-.418,1.862,.084,.084,chrome)
    faceTube(1.117,-.485,1.86,.033,.021,graphite)
    loft([(.572,.332),(.599,.39),(.59,.496),(.667,.541),(.79,.679),(.94,.881),
            (1.027,1.157),(1.069,1.433),(1.091,2.075),(1.126,2.122),(1.156,2.165),
            (1.159,2.201),(1.136,2.226),(1.085,2.207),(1.074,2.132),(1.019,1.331),
            (.967,1.079),(.824,.803),(.702,.636),(.549,.576),(.124,.568)],steel,bx)
    ring(1.142,2.182,.031,chrome,bx)
    ring(.579,.402,.029,chrome,bx)
    ring(.585,.454,.019,steel,bx)
    # Distinctive bowl handle on the visible side.
    wire([(bx-.32,-1.018,1.916),(bx-.446,-1.42,1.862),(bx-.476,-1.481,1.736),
          (bx-.433,-1.401,1.218),(bx-.371,-1.093,.891),(bx-.29,-.83,.787)],.091,steel)
    for z,y in [(1.916,-1.018),(.788,-.818)]:
        ball(bx-.309,y,z,.151,.082,.154,steel)
    # Whisk head and steel planetary shaft.
    tube(.083,1.831,2.673,satin,.021,bx)
    tube(.216,1.962,2.133,chrome,.03,bx)
    for i in range(10):
        a=i*pi/5
        wire([(bx+r*cos(a),r*sin(a),z) for r,z in [(.13,2.039),(.39,1.972),(.595,1.566),(.47,.921),(.038,.788)]],.023,steel)
    tube(.427,2.474,2.582,chrome,.035,bx)
    tube(.431,2.551,2.627,graphite,.04,bx)
    tube(.603,2.588,2.804,scarlet,.076,bx)
    ring(.546,2.608,.027,steel,bx)
    # Tilting motor casing with inlaid chrome band and speed selector.
    loft([(.651,2.48,.514,.59,1.102),(.685,2.519,.565,.57,1.105),(.713,2.613,.58,.67,1.102),(.647,3.006,.611,.7,1.105)],scarlet)
    xl=-.056
    loft([(1.398,2.704,.431,.485),(1.541,2.738,.52,.46),(1.661,2.809,.552,.44),
        (1.718,2.92,.595,.422),(1.751,3.045,.637,.414),(1.745,3.371,.635,.425),
        (1.713,3.492,.612,.442),(1.65,3.587,.553,.475),(1.506,3.698,.414,.492),
        (1.378,3.76,.285,.515),(1.222,3.798,.091,.568),(1.169,3.799,.019,.586)],scarlet,xl)
    loft([(1.749,3.091,.643,.414),(1.777,3.119,.658,.414),
          (1.766,3.334,.652,.414),(1.741,3.362,.639,.417)],steel,xl)
    for z in (3.113,3.334):
        loft([(1.761,z-.009,.65,.414),(1.772,z+.008,.659,.414)],graphite,xl)
    label('KitchenAid',(-.38,-.673,3.215),.209,black)
    label('A R T I S A N',(.704,-.667,3.212),.071,graphite)
    box((.394,-.606,2.965),(1.093,.029,.073),.024,black)
    box((.396,-.613,2.88),(.012,.014,.05),.004,chrome)
    for i in range(7):
        label(['Off','Stir','2','4','6','8','10'][i],(-.058+.151*i,-.613,2.849),.055,ivory)
    wire([(.154,-.624,2.963),(.081,-.875,2.959)],.033,chrome)
    ball(.053,-.948,2.958,.115,.143,.115,graphite)
    for i in range(5):
        box((1.377,-.525,2.864+i*.042),(.211,.046,.026),.011,graphite)
    # Front attachment hub, retaining cap & screw.
    for r,z,d,m in [(.35,1.744,.265,scarlet),(.367,1.943,.037,steel),(.326,1.966,.108,chrome),(.304,2.058,.037,satin),(.153,2.084,.014,steel)]:
        rot(tube(r,z,z+d,m),'Y',-90,(0,0,3.165))
    ins=label('K',(-2.102,0,3.165),.235,graphite)
    ins.rotation_euler.z=-pi/2
    faceTube(-1.823,-.271,3.104,.045,.192,chrome)
    faceTube(-1.823,-.417,3.104,.122,.139,black)


def simpleappliance(color,w,d,h):
    box((0,0,.13),(w-.151,d-.153,.212),.091,graphite)
    box((0,0,.225),(w+.016,d+.016,.231),.093,steel)
    box((0,0,h*.5+.138),(w,d,h-.082),.308,color)


@item('toaster',25,21)
def toaster():
    sea=mat('64bebc',.197,.038,.503,.035)
    simpleappliance(sea,3.638,1.995,2.292)
    box((0,0,2.299),(3.354,1.682,.134),.076,chrome)
    for y in [-.372,.372]:
        box((0,y,2.366),(2.98,.588,.046),.03,satin)
        box((0,y,2.393),(2.861,.461,.042),.028,black)
        for i in range(13):
            for sign in [-1,1]:
                box((1.315-i*.223,y+sign*.182,2.418),(.027,.058,.012),.006,steel)
        for sign in [-1,1]:
            box((0,y+sign*.244,2.404),(2.84,.023,.021),.009,chrome)
    box((1.816,0,1.402),(.083,.13,1.372),.045,black)
    box((1.98,0,2.003),(.365,.109,.089),.04,steel)
    box((2.127,0,2.054),(.271,.517,.177),.076,chrome)
    label('TOAST',(0,-1.006,1.416),.299,satin,spacing=1.37,raised=.016)
    label('TOAST',(0,-1.023,1.419),.29,ivory,spacing=1.38)
    dial(.904,-.984,.722,.232)
    for x in [-1.021,-.73,-.439]:
        faceTube(x,-.977,.762,.092,.07,chrome)
        faceTube(x,-1.043,.762,.074,.013,ivory)
        faceTube(x,-1.054,.762,.031,.015,steel)


@item('grinder',17,-23)
def grinder():
    green=mat('214744',.218,.128,.385,.055)
    box((0,0,.201),(2.24,2.148,.337),.149,green)
    box((0,0,.092),(2.145,2.055,.176),.077,rubber)
    box((0,.36,1.55),(1.881,1.375,2.686),.244,green)
    box((0,0,2.69),(2.08,2.145,1.195),.253,green)
    faceTube(0,-1.022,2.69,.509,.109,steel)
    faceTube(0,-1.119,2.69,.423,.062,graphite)
    faceTube(0,-1.124,2.69,.352,.349,chrome)
    faceTube(0,-1.467,2.69,.297,.038,gold)
    box((0,-1.517,2.921),(.025,.021,.098),.009,rubber)
    for i in range(13):
        a=radians((i-6)*22)
        label(str(i+1),(.46*sin(a),-1.137,2.699+.464*cos(a)),.084,black)
    tube(.517,1.893,2.192,black,.03,0,-.617)
    tube(.488,1.828,2.067,satin,.03,0,-.617)
    tube(.613,.301,1.738,satin,.047,0,-.596)
    tube(.625,1.677,1.75,chrome,.019,0,-.596)
    label('G R I N D',(0,-1.212,.683),.113,black)
    tube(.839,3.24,3.442,black,.047)
    tube(.879,3.317,3.439,chrome,.041)
    loft([(.792,3.405),(.896,3.553),(.974,4.401),(.971,4.591)],glass)
    tube(.963,4.568,4.617,graphite)
    tube(1.012,4.59,4.717,wood,.056)
    # Whole roasted coffee beans
    brown=mat('512712',.324,0,.145,.61)
    beanMesh=None
    rng=random.Random(13)
    for i in range(147):
        a=rng.uniform(0,2*pi);rad=.775*rng.uniform(0,1)**.5
        p=(rad*sin(a),rad*cos(a),rng.uniform(3.489,4.177))
        if not beanMesh:
            bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=9,location=p)
            bean=paint(brown);beanMesh=bean.data
        else:
            bean=bpy.data.objects.new('beans',beanMesh);scene.collection.objects.link(bean);bean.location=p
        bean.scale=(.155,.103,.086)
        bean.rotation_euler=(rng.uniform(0,pi),rng.uniform(0,pi),rng.uniform(0,pi))


@item('brew',15,24)
def mrCoffee():
    box((0,.065,.241),(2.581,2.726,.409),.156,graphite)
    box((0,.749,2.145),(2.556,1.355,4.047),.239,graphite)
    box((0,.048,3.465),(2.656,2.747,1.654),.288,graphite)
    box((0,.054,4.203),(2.565,2.663,.171),.084,rubber)
    box((0,-1.31,3.634),(2.214,.079,1.098),.188,satin)
    box((0,-1.371,3.355),(1.284,.046,.398),.023,graphite)
    box((0,-1.381,3.355),(.792,.038,.277),.014,black)
    label('8:24',(0,-1.403,3.356),.266,mat('a1ebff',.285,.165))
    label('Mr. Coffee',(0,-1.377,3.798),.331,black,'BoldItalic')
    for x in (-.51,.51):faceTube(x,-1.403,3.365,.075,.021,steel)
    for j in range(7):
        box((1.273,.714,.751+.254*j),(.034,.369,.046),.015,steel)
    tube(.947,.402,.52,satin,.035,0,-.668)
    tube(.887,.49,.546,black,.035,0,-.668)
    # Coffee carafe
    y=-.673
    loft([(.739,.535),(.887,.581),(.958,.761),(.976,1.139),(.89,1.787),(.717,2.109),
          (.715,2.39),(.732,2.484)],glass,0,y)
    coffee=mat('5c2411',.15,.063,.379)
    loft([(.727,.574),(.869,.61),(.933,.761),(.945,1.129),(.905,1.47)],coffee,0,y)
    for i in range(5):
        z=.878+i*.222
        r=.957-.19*max(z-1.15,0)
        box((.089,y-r-.015,z),(.235,.012,.021),.006,ivory)
        label(str((i+1)*2),(-.143,y-r-.019,z),.107,ivory)
    tube(.752,2.147,2.319,graphite,.034,0,y)
    tube(.809,2.326,2.481,graphite,.065,0,y)
    tube(.321,2.4,2.711,black,.069,0,y)
    slab([(-.673,y+.31),(-1.057,y),(-.665,y-.293)],2.33,2.462,graphite,.038)
    grip=wire([(.712,y,2.243),(1.176,y,2.241),(1.41,y,2.136),(1.484,y,1.588),(1.393,y,1.045),(1.113,y,.556)],.146,graphite)
    grip.scale.y=1.24
    box((1.014,y-.153,2.389),(.541,.428,.189),.075,graphite)
    wire([(1.347,y-.305,2.19),(1.444,y-.305,2.028),(1.461,y-.305,1.739)],.031,chrome)


def oak():
    m=mat('623511',.318,.01,.22,.107)
    t=m.node_tree
    noise=t.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value=7
    noise.inputs['Detail'].default_value=4
    noise.inputs['Roughness'].default_value=.529
    scale=t.nodes.new('ShaderNodeVectorMath')
    scale.operation='MULTIPLY'
    scale.inputs[1].default_value=(1.5,7,4)
    t.links.new(t.nodes.new('ShaderNodeTexCoord').outputs['Generated'],scale.inputs[0])
    t.links.new(scale.outputs[0],noise.inputs['Vector'])
    ramp=t.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position=.2
    ramp.color_ramp.elements[0].color=rgb('2b0b06')
    ramp.color_ramp.elements[1].position=.78
    ramp.color_ramp.elements[1].color=rgb('da8853')
    t.links.new(noise.outputs[0],ramp.inputs[0])
    t.links.new(ramp.outputs[0],t.nodes.get('Principled BSDF').inputs['Base Color'])
    return m


def rivetGrip(cx,cy,z,w,l,m):
    box((cx,cy,z),(l,w,.316),.137,m)
    for u in (-.338,.338):
        tube(.061,z+.152,z+.174,steel,.009,cx+u*l,cy)
        tube(.03,z+.171,z+.178,chrome,.003,cx+u*l,cy)


@item('santoku',68,7)
def santoku():
    body=mat('d7d5d1',.344,.909,.034,.079)
    blade=[(-3.78,-.236),(-3.388,-.369),(-2.96,-.442),(-2.467,-.492),(-1.867,-.517),(-1.213,-.534),(.161,-.541),(.158,-.017),(.308,.061),(.461,.053),(.495,.55),(-2.403,.566),(-2.73,.513),(-2.995,.427),(-3.265,.279),(-3.502,.089)]
    slab(blade,-.051,.052,body,.012)
    bevelSteel=[(x,y) for x,y in blade[:7]]
    bevelSteel+= [(x,y+.033) for x,y in reversed(blade[1:7])]
    slab(bevelSteel,.05,.058,chrome,.002)
    for i in range(13):
        x=-2.98+i*.239
        y=-.247+.088*max(0,-x-1.69)
        ball(x,y,.051,.078,.146,.017,steel)
    box((.51,.316,0),(.524,.562,.419),.104,steel)
    box((.736,.316,0),(.092,.573,.42),.03,brass)
    grip=oak()
    box((2.016,.316,.0),(2.518,.59,.497),.155,grip)
    for x in [1.109,1.985,2.892]:
        tube(.078,.24,.262,chrome,.011,x,.315)
        tube(.037,.26,.272,satin,.006,x,.315)
    label('iChef',(-.33,.409,.061),.196,graphite,above=True)
    label('SANTOKU',(-.33,.251,.062),.084,graphite,above=True,spacing=1.2)

brass=mat('cf965f',.215,.87,.09)


@item('spatula',63,7)
def spatula():
    cut=[(-3.415,-.926),(-2.979,-.893),(-1.153,-.716),(-.776,-.534),(-.532,-.245),(-.521,0)]
    slab(cut+[(x,-y) for x,y in reversed(cut[:-1])],0,.073,satin,.024)
    wire([(-3.398,-.91,.03),(-3.411,0,.03),(-3.398,.91,.03)],.03,chrome)
    neck=[(-.773,.059),(-.586,.074),(-.483,.098),(-.335,.164),(.122,.503),(.267,.571),(.475,.594),(1.072,.599)]
    v=[];f=[]
    for j,(x,z) in enumerate(neck):
        w=.238 if j==0 else .164
        v.extend([(x,-w,z-.067),(x,w,z-.067),(x,w,z+.003),(x,-w,z+.003)])
        if j:
            for k in range(4):
                i=j*4+k
                l=j*4+(k+1)%4
                f.append((i-4,l-4,l,i))
    bevel(mesh(v,f,steel),.016)
    rivetGrip(2.00,0,.558,.483,2.969,oak())
    box((2.059,0,.557),(2.813,.492,.067),.023,steel)
    box((.535,0,.558),(.118,.394,.231),.033,chrome)


def oxo(x,y,z,w=.406):
    ball(x,y,z,.5*w,.278*w,.019,logo)
    label('OXO',(x,y,z+.021),.263*w,ivory,above=True,spacing=.942)


def handlegrip(x,y,z,l,w=.341,m=rubber,branding=True):
    # The grip runs along +X, with a shallow rubberized shoulder.
    shape=[(w*.78,0,w*.91,.64),(w,.097,w*1.004,.66),(w,.175,w*1.03,.65),
           (w*.948,.311,w,.78),(w*.969,l*.69,w,1),(w*.882,l-.205,w*.991,1),
           (w*.69,l-.062,.857*w,1),(.295*w,l,.503*w,1)]
    rot(loft(shape,m),'Y',90,(x,y,z))
    if branding:oxo(x+l*.659,y,z+w*.942,w*1.429)
    for j in range(6):
        for s in [-1,1]:
            a=.163+j*.115
            wire([(x+a,y+s*w*.87,z-w*.57),(x+a+.025,y+s*w*1.025,z),(x+a,y+s*w*.833,z+w*.56)],.021,black)


@item('peel',65,6)
def peeler():
    handlegrip(-.083,0,0,3.39,.347)
    rot(tube(.333,0,.133,chrome),'Y',90,(-.145,0,0))
    # Forked Y-peeler frame and floating steel insert
    yoke=[(-.139,-.217),(-.389,-.285),(-.603,-.493),(-.845,-.838),(-1.073,-1.084),(-1.343,-1.117),(-1.478,-1.072),(-1.483,-.91),(-1.134,-.856),(-.934,-.713),(-.7,-.369),(-.453,-.104),(-.123,-.03)]
    for s in (-1,1):
        slab([(a,b*s) for a,b in yoke],-.083,.077,steel,.053)
        tube(.107,.063,.106,chrome,.01,-1.292,s*.99)
    box((-.286,0,.01),(.498,.462,.253),.073,steel)
    box((-1.269,0,0),(.288,1.944,.087),.032,satin)
    box((-1.251,0,.049),(.083,1.594,.018),.008,black)
    box((-1.32,0,.064),(.054,1.625,.035),.017,chrome)
    ring(.118,.017,.046,steel,-1.325,1.214)


@item('opener',61,-7)
def opener():
    # Soft-grip manual can opener with butterfly-shaped turning knob.
    for s in [-1,1]:
        y=s*.422
        handlegrip(-.46,y,0,3.45,.285,branding=s<0)
        pts=[(-2.093,y-.24),(-.489,y-.208),(-.283,y-.177),(-.286,y+.173),(-.444,y+.227),(-1.826,y+.236),(-2.16,y+.173),(-2.218,y)]
        slab(pts,-.133,.133,steel,.061)
    tube(.553,-.403,.168,satin,.037,-1.128)
    tube(.419,.145,.197,chrome,.026,-1.128)
    tube(.325,.187,.254,steel,.027,-1.128)
    tube(.132,.222,.268,chrome,.03,-1.128)
    box((-1.127,0,.268),(.169,.055,.018),.008,rubber)
    tube(.356,-.433,.238,steel,.066,-1.937)
    tube(.267,.217,.428,chrome,.038,-1.937)
    tube(.224,.33,.658,graphite,.038,-1.937)
    pts=[(-1.992,-1.033),(-1.827,-1.02),(-1.618,-.908),(-1.548,-.717),(-1.595,-.419),(-1.675,0),(-1.587,.479),(-1.564,.756),(-1.639,.92),(-1.807,1.009),(-1.949,1.032),(-2.061,1.017),(-2.289,.916),(-2.351,.727),(-2.319,.432),(-2.216,0),(-2.332,-.536),(-2.348,-.751),(-2.258,-.917)]
    slab(pts,.518,.963,graphite,.117)
    tube(.206,.946,.992,steel,.019,-1.942)
    tube(.163,.98,1.01,graphite,.012,-1.942)
    for y in (-.847,.847):
        box((-1.95,y,.981),(.376,.044,.028),.013,rubber)


@item('strain',59,-5)
def strainer():
    # Woven wire bowl from intersecting half-spheres
    x=-1.561;r=1.588
    for i in range(-26,27):
        v=i*r/27
        rr=sqrt(r*r-v*v)
        arcs=[j*pi/30 for j in range(31)]
        wire([(x+rr*cos(t),v,-rr*sin(t)*.798) for t in arcs],.01,steel,False)
        wire([(x+v,rr*cos(t),-.012-rr*sin(t)*.798) for t in arcs],.01,satin,False)
    ring(r,-.016,.075,chrome,x)
    ring(r-.079,-.059,.014,steel,x)
    for s in (-1,1):
        wire([(-.073,s*.623,0),(.077,s*.474,.015),(.156,s*.257,.058),(.363,s*.126,.089),(.881,s*.126,.106)],.057,steel)
    wire([(-3.08,.42,0),(-3.438,.336,.031),(-3.539,0,.052),(-3.438,-.336,.031),(-3.08,-.42,0)],.061,steel)
    rot(tube(.221,0,.46,satin),'Y',90,(.353,0,.105))
    handlegrip(.734,0,.105,2.84,.251)


@item('tongs',67,-6)
def tongs():
    for s in (-1,1):
        # Scalloped spoon edge and long steel arms with rubber insets
        x=-2.641
        rim=[]
        for i in range(152):
            a=2*pi*i/152
            ripple=1+.043*cos(13*a)
            rim.append((x+.939*ripple*cos(a),s*.94+.512*ripple*sin(a)-s*.092*cos(a)))
        slab(rim,-.025,.113,steel,.052)
        ball(x,s*.949,.086,.811,.436,.086,satin)
        pts=[(-2.069,s*.878),(-.84,s*.716),(2.77,s*.126)]
        slab([(x,y-.116) for x,y in pts]+[(x,y+.116) for x,y in reversed(pts)],-.025,.134,steel,.029)
        gr=box((.644,s*.465,.118),(2.59,.251,.123),.076,rubber)
        gr.rotation_euler.z=-s*.163
        for j in range(6):
            o=box((1.192+j*.106,s*(.377-j*.017),.182),(.024,.184,.018),.008,black)
            o.rotation_euler.z=-s*.163
        if s>0:oxo(.273,.529,.177,.316)
    tube(.232,-.15,.193,chrome,.04,2.715)
    tube(.144,.176,.221,steel,.02,2.715)
    box((3.024,0,.061),(.442,.225,.163),.047,steel)
    ring(.241,.063,.069,graphite,3.328)


@item('flask',17,7)
def flask():
    cerulean=mat('216e80',.351,.06,.11,.193)
    loft([(.71,0),(.827,.023),(.879,.079),(.9,.164),(.9,3.163),(.892,3.251),(.86,3.312),(.577,3.748),(.513,3.796),(.485,3.841),(.483,4.114)],cerulean)
    ring(.879,.137,.021,cerulean)
    tube(.518,3.874,3.998,black,.031)
    tube(.561,3.909,4.057,chrome,.028)
    tube(.578,4.036,4.49,steel,.042)
    ring(.519,4.48,.014,chrome)
    label('24',(0,0,2.417),.676,ivory,r=.916)
    label('B O T T L E S',(0,0,2.017),.156,ivory,r=.905)
    label('URBAN',(0,0,.403),.066,ivory,r=.905)


@item('cup',27,7)
def mug():
    coral=mat('d04129',.358,.092,.13,.286)
    tube(1.041,0,.285,steel,.049)
    loft([(1,.205),(1.078,.25),(1.113,.342),(1.136,2.21),(1.144,2.282)],coral)
    tube(1.149,2.242,2.43,steel,.026)
    ring(1.116,2.428,.032,chrome)
    tube(1.07,2.412,2.492,graphite,.029)
    tube(1.018,2.483,2.575,edge,.031)
    tube(.937,2.493,2.545,satin,.031)
    ring(.987,2.569,.037,edge)
    ball(0,-.776,2.57,.393,.117,.031,black)
    box((0,-.182,2.605),(.62,.907,.117),.069,rubber)
    box((0,.179,2.691),(.609,.124,.073),.033,graphite)
    label('YETI',(0,-.17,2.671),.153,steel,above=True)
    wire([(1.071,0,2.064),(1.579,0,2.062),(1.857,0,1.945),(1.898,0,1.41),(1.87,0,.735),(1.578,0,.545),(1.051,0,.546)],.151,coral).scale.y=1.43
    label('YETI',(0,0,.774),.427,steel,r=1.136,spacing=1.051,raised=.012)


@item('pop',21,-15)
def pop():
    # Clear canister with pasta and a contrasting push button lid.
    box((0,0,1.61),(2.253,2.181,3.216),.178,glass)
    box((0,0,.138),(2.164,2.106,.182),.087,edge)
    box((0,0,3.053),(2.164,2.081,.23),.114,graphite)
    box((0,0,3.284),(2.281,2.204,.397),.128,ivory)
    box((0,0,3.453),(2.211,2.118,.098),.055,ivory)
    tube(.644,3.46,3.506,steel,.021)
    tube(.621,3.491,3.564,ivory,.036)
    ball(0,-1.103,3.303,.173,.019,.09,logo)
    label('OXO',(0,-1.124,3.303),.099,ivory,spacing=.942)
    # Colored fusilli represented as nested tubular curls, model set dressing only.
    rng=random.Random(99)
    colors=[mat(c,.51,0,.031,.09) for c in ['e7ad48','f6c46c','ffcf76','de993d']]
    for i in range(398):
        r=rng.uniform(.064,.106)
        ang=rng.uniform(.72,1.19)
        z=.291+1.993*i/398
        a=rng.uniform(-.896,.896);b=rng.uniform(-.837,.837)
        c=[(r*cos(t*.7),r*sin(t*.7),t*.026-.153) for t in range(13)]
        ob=wire(c,.053,colors[i%4])
        ob.rotation_euler=(ang,rng.uniform(-.44,.44),rng.uniform(0,2*pi))
        ob.location=(a,b,z)


render()

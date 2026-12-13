"""Original schematic 3D studies of makeup packaging for Spinshelf.
Run with Blender 4.3+ in background, for example
blender -b -t 5 -P tools/beauty/render.py -- /tmp/objects lip rare
No photos, external textures, or product scans required.
"""
import bpy, math, random, os, sys
from mathutils import Vector
from math import pi, cos, sin, radians, sqrt
args = sys.argv[sys.argv.index('--')+1:]
out=args[0]
os.makedirs(out,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=int(os.environ.get('SPIN_SAMPLES',10))
scene.cycles.use_denoising=False
scene.cycles.max_bounces=4
scene.cycles.diffuse_bounces=1
scene.cycles.glossy_bounces=3
scene.cycles.use_adaptive_sampling=True
scene.cycles.adaptive_threshold=.13
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.render.resolution_percentage=100
scene.view_settings.view_transform='Standard'
scene.view_settings.look='None'
scene.world=bpy.data.worlds.new('studio')
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.20,.21,.23,1)
def mat(name,h,rough=.28,metal=0,coat=.14,bump=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    tree=m.node_tree
    b=tree.nodes.get('Principled BSDF')
    color=[(int(h[k:k+2],16)/255)**2.2 for k in (0,2,4)]
    b.inputs['Base Color'].default_value=(*color,1)
    b.inputs['Roughness'].default_value=rough
    b.inputs['Metallic'].default_value=metal
    b.inputs['Coat Weight'].default_value=coat
    b.inputs['Coat Roughness'].default_value=rough*.68
    if bump:
        noise=tree.nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value=135
        noise.inputs['Detail'].default_value=3
        tex=tree.nodes.new('ShaderNodeBump')
        tex.inputs['Strength'].default_value=bump
        tex.inputs['Distance'].default_value=.015
        tree.links.new(noise.outputs['Fac'],tex.inputs['Height'])
        tree.links.new(tex.outputs['Normal'],b.inputs['Normal'])
    return m
def emission(power):
    m=bpy.data.materials.new('card')
    m.use_nodes=True
    n=m.node_tree.nodes.new('ShaderNodeEmission')
    n.inputs[1].default_value=power
    m.node_tree.links.new(n.outputs[0],m.node_tree.nodes['Material Output'].inputs[0])
    return m
def facing(o,at,axis='-Z'):
    o.rotation_euler=(Vector(at)-o.location).to_track_quat(axis,'Y').to_euler()
def strip(x,y,z,w,h,energy):
    bpy.ops.mesh.primitive_plane_add(size=1,location=(x,y,z))
    p=bpy.context.object
    p.scale=(w,h,1)
    facing(p,(0,0,2),'Z')
    p.data.materials.append(emission(energy))
    p.visible_camera=p.visible_shadow=p.visible_diffuse=False
    p.data.materials[0].cycles.emission_sampling='NONE'
def light(x,y,z,w,h,power):
    bpy.ops.object.light_add(type='AREA',location=(x,y,z))
    o=bpy.context.object
    facing(o,(0,0,2))
    o.data.shape='RECTANGLE'
    o.data.size=w
    o.data.size_y=h
    o.data.energy=power
    o.data.specular_factor=.18
light(-5,-5,10,4,6,815)
light(5,-1.5,5,1.8,7,216)
light(0,4,7,4,3,380)
for x,y,w,h,e in [(-4,-7,4.5,20,1.7),(4,-7,2,22,.03),(7,-6,.5,14,1.9),(-7,2,6,14,.012),(4,6,4,18,.025),(5,5,.26,18,3),(1,-7,1.2,16,.03),(-2.5,6,1,18,1.2)]:
    strip(x,y,2,w,h,e)
bpy.ops.object.camera_add()
cam=scene.camera=bpy.context.object
cam.data.type='ORTHO'
studio=set(bpy.data.objects)
gold=mat('satin gold','e8b96e',.185,.94,.25)
pale=mat('champagne','e6bb80',.27,.88)
ink=mat('ink','211f1f',.36,0,0)
base=mat('dark resin','241719',.21,.34)
white=mat('silkscreen','f6f1ee',.4,0,.04)
blush=mat('porcelain','ebcfbf',.245,.09)
silver=mat('silver','cec9c6',.20,.96)
def paint(m,o=None):
    o=o or bpy.context.object
    o.data.materials.append(m)
    for p in o.data.polygons:p.use_smooth=True
    return o
def mesh(verts,faces,m):
    data=bpy.data.meshes.new('mesh')
    data.from_pydata(verts,[],faces)
    data.update()
    ob=bpy.data.objects.new('surface',data)
    scene.collection.objects.link(ob)
    return paint(m,ob)
def turn(rows,m,x=0,y=0):
    n=144
    verts=[];faces=[]
    for i,row in enumerate(rows):
        r,z,*extra=row
        for k in range(n):
            a=k*2*pi/n
            u=r*cos(a)
            verts.append((x+u,y+sin(a)*(extra[1] if len(extra)>1 else r),z+(extra[0] if extra else 0)*u))
            if i:
                j=(k+1)%n
                faces.append(((i-1)*n+k,(i-1)*n+j,i*n+j,i*n+k))
    faces+=[tuple(reversed(range(n))),tuple(range(n*(len(rows)-1),n*len(rows)))]
    return mesh(verts,faces,m)
def tube(r,z,b,m,bev=.03,x=0,y=0):
    f=min(bev,(b-z)*.49,r*.85)
    return turn([(r-f,z),(r-.3*f,z+.1*f),(r,z+f),(r,b-f),(r-.3*f,b-.12*f),(r-f,b)],m,x,y)
def box(loc,dims,r,m):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
    o=bpy.context.object
    o.dimensions=dims
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o=paint(m)
    a=o.modifiers.new('edge','BEVEL');a.width=r;a.segments=6;a.harden_normals=True
    o.modifiers.new('normal','WEIGHTED_NORMAL')
    return o
fonts={'merit':'/usr/share/fonts/truetype/artifacts/cormorant-garamond/CormorantGaramond_700Bold.ttf','rare':'/usr/share/fonts/truetype/artifacts/cormorant-garamond/CormorantGaramond_400Regular.ttf','rhode':'/usr/share/fonts/opentype/urw-base35/NimbusSans-Bold.otf','reg':'/usr/share/fonts/opentype/urw-base35/NimbusSans-Regular.otf','glos':'/usr/share/fonts/opentype/urw-base35/NimbusSans-BoldItalic.otf'}
def typeface(text,m,at,size,font='reg',r=0,vertical=False,flat=False,spacing=1):
    bpy.ops.object.text_add()
    ob=bpy.context.object
    t=ob.data;t.body=text;t.align_x='CENTER';t.align_y='CENTER';t.size=size;t.space_character=spacing;t.resolution_u=8
    if os.path.exists(fonts[font]):t.font=bpy.data.fonts.load(fonts[font],check_existing=True)
    t.materials.append(m)
    bpy.ops.object.convert(target='MESH')
    for p in ob.data.vertices:
        u,h,_=p.co
        if vertical:u,h=h,-u
        if r:p.co=(r*math.sin(u/r),-r*math.cos(u/r),h)
        elif flat:p.co=(u,h,0)
        else:p.co=(u,0,h)
    ob.location=at
def lip(h):
    m=mat('velvet',h,.42,.03,.11,.29)
    tube(.544,0,.09,base)
    tube(.574,.08,1.84,mat('bronze','ac6b40',.19,.84),.07)
    tube(.572,.13,1.74,gold,.025)
    tube(.54,1.837,1.88,base,.008)
    tube(.516,1.877,1.99,gold,.012)
    tube(.46,1.985,3.14,pale,.014)
    tube(.46,3.133,3.205,gold,.012)
    tube(.404,3.19,3.207,base,.003)
    turn([(.357,3.2),(.353,3.52),(.35,3.75),(.342,4.12,.4),(.331,4.27,.77),(.311,4.39,.83),(.278,4.43,.83),(.154,4.455,.83),(.04,4.46,.83)],m)
    typeface('MERIT',ink,(0,0,1.34),.30,'merit',.575,spacing=1.16)
    return (2.38,5.2,11,-9,1.65)
def rare(h):
    m=mat('tinted frost',h,.44,.05,.31,.06)
    tube(.638,0,.116,mat('edge','bd9990',.21,.25),.045)
    turn([(.57,.026),(.644,.064),(.652,.112),(.652,2.12),(.647,2.18),(.61,2.223),(.52,2.241)],m)
    tube(.491,2.227,2.298,pale,.011)
    tube(.649,2.28,3.64,mat('alabaster','f2ded0',.285,.135,.34),.085)
    tube(.647,2.282,2.332,gold,.015)
    tube(.231,3.61,3.71,pale,.04)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96,ring_count=48,radius=.514,location=(0,0,4.117));paint(gold)
    typeface('Rare Beauty',gold,(0,0,1.17),.345,'rare',.655,vertical=True)
    return (2.305,5.04,9,-8,1.91)
def balm(h):
    m=mat('cheek',h,.36,0,.28,.125)
    tube(1.21,0,.221,mat('base','b7a191',.21,.6),.09)
    tube(1.25,.09,.89,gold,.069)
    tube(1.219,.88,.942,ink,.02)
    tube(1.165,.918,1.048,pale,.045)
    tube(1.11,1.00,1.11,gold,.035)
    turn([(1.04,1.069)]+[(1.04*cos(i*pi/84),1.098+.74*sin(i*pi/84)) for i in range(42)],m)
    typeface('MERIT',ink,(0,0,.5),.515,'merit',1.254,spacing=1.16)
    return (.82,3,25,-10,3)
def tint(h,cloud=False):
    m=mat('squeeze',h,.385,.01,.12,.09)
    r=.508 if cloud else .55
    tube(r*.98,0,1.02,m,.085)
    tube(.452,1.022,1.08,base,.02)
    turn([(.46,1.04),(.53,1.076),(.546,1.14),(.55,1.25),(.571,1.64,0,.55),(.64,2.51,0,.46),(.718,3.48,0,.317),(.79,4.35,0,.126),(.805,4.57,0,.043),(.805,4.69,0,.039)],m)
    if cloud:
        turn([(.566,1.501,0,.554),(.573,1.64,0,.552),(.642,2.51,0,.462),(.72,3.48,0,.319),(.792,4.35,0,.128),(.807,4.56,0,.045)],white)
    box((0,0,4.642),(1.608,.082,.165),.017,m)
    for i in range(-22,23):
        box((i*.034,-.046,4.655),(.013,.011,.12),.005,m)
    if cloud:
        for text,h,size,font in [('Glossier.',2.018,.273,'glos'),('cloud paint',2.42,.17,'reg')]:
            typeface(text,ink,(0,0,h),size,font)
            for p in bpy.context.object.data.vertices:
                z=p.co.z+h
                w,d=(.573+.079*(z-1.64),.552-.103*(z-1.64)) if z<2.51 else (.642+.0804*(z-2.51),.462-.14742*(z-2.51))
                p.co.y=-d*sqrt(max(.01,1-(p.co.x/w)**2))-.008
    else:
        typeface('rhode',white,(0,-.12,2.82),.785,'rhode',.47,vertical=True)
        o=bpy.context.object
        for p in o.data.vertices:
            z=p.co.z+2.82
            w,d=(.571+.079*(z-1.64),.55-.103*(z-1.64)) if z<2.51 else (.64+.0804*(z-2.51),.46-.14742*(z-2.51)) if z<3.48 else (.718+.083*(z-3.48),.317-.21954*(z-3.48))
            p.co.y=-d*sqrt(max(.01,1-(p.co.x/w)**2))+.11
    return (2.35,5,6,-5,2.04)
def shadow(h):
    box((0,0,0),(4.96,1.97,.43),.112,white)
    box((0,0,.185),(4.87,1.88,.11),.032,mat('lip','d9d0c9',.33,.37))
    box((0,0,.235),(4.785,1.80,.08),.026,white)
    for j in range(4):
        x=(j-1.5)*1.142
        box((x,0,.277),(1.071,1.617,.061),.03,silver)
        sparkle=j in (1,2)
        p=mat('powder',h[j],.46 if sparkle else .62,.4 if sparkle else .01,.03,.9 if sparkle else .36)
        box((x,0,.309),(1.006,1.554,.063),.031,p)
    for x in [-1.47,1.47]:box((x,.995,.134),(.95,.118,.166),.036,white)
    typeface('e.l.f.',ink,(0,-.989,0),.178)
    return (.097,2.79,65,-3,5.65)
def lightpan(h):
    tube(1.639,-.065,.46,blush,.201)
    tube(1.587,.444,.525,pale,.036)
    tube(1.523,.49,.558,blush,.031)
    tube(1.37,.518,.575,mat('inner','a28270',.32,.34),.026)
    powder=mat('pressed',h,.45,.37,.08,.82)
    turn([(1.337,.55),(1.326,.611),(1.25,.679),(1,.725),(.5,.764),(.08,.78)],powder)
    box((0,1.476,.411),(.966,.232,.275),.08,blush)
    part=set(bpy.data.objects)
    tube(1.62,-.241,.17,blush,.19)
    tube(1.54,.153,.207,pale,.027)
    tube(1.495,.193,.243,blush,.015)
    tube(1.425,.206,.225,mat('mirror','dbdce1',.143,.973),.006)
    bpy.ops.object.empty_add(location=(0,1.53+1.482*cos(radians(48)),.441+1.482*sin(radians(48))))
    root=bpy.context.object
    for ob in set(bpy.data.objects)-part-{root}:ob.parent=root
    root.rotation_euler=(radians(48),0,0)
    return (1.36,6.19,43,-19,4.46)
def mascara(h):
    m=mat('petal','f5bdc8',.25,0,.24)
    tube(.353,0,5.1,m,.095,-.443)
    tube(.298,5.07,5.412,m,.028,-.443)
    for j in range(3):tube(.318,5.165+.083*j,5.209+.083*j,m,.018,-.443)
    tube(.292,5.415,5.461,ink,.011,-.443)
    typeface('Glossier.',ink,(-.443,0,2.962),.617,'glos',.357,vertical=True)
    tube(.35,.25,3.18,m,.082,.432)
    tube(.278,3.161,3.235,ink,.03,.432)
    tube(.085,3.23,5.5,ink,.013,.432)
    tube(.063,5.49,6.84,ink,.034,.432)
    for j in range(47):
        z=5.45+j*.029
        r=.174-.03*(j/47)-.051*(j/47)**6
        turn([(.067,z),(r,z+.008),(.065,z+.019)],ink,.432)
    return (3.4,7.38,6,-7,2.16)
catalog={
 'lip':(lip,['c03e2d','b87065','822838','9f4128']),
 'rare':(rare,['d2807a','ee6943','e56183','ac4c66']),
 'balm':(balm,['ce7460','8c3344','b35a35']),
 'tint':(tint,['e7adb2','ad7262','60443b','ab4453']),
 'cloud':(lambda h:tint(h,True),['f3a5b9','a34b4c','ef8968']),
 'eye':(shadow,[['eed2b0','f5dbb3','bd8664','684032'],['ce8e8a','b7585f','a55e66','6d2b39'],['ceaacf','a886b0','6867a7','373455']]),
 'glow':(lightpan,['efd2a4','d19c83']),
 'lash':(mascara,['151213'])
}
for key in args[1:] or catalog:
    fn,shades=catalog[key.split('-')[0]]
    for j,h in enumerate(shades):
        if '-' in key and int(key.split('-')[1])!=j:continue
        for ob in list(set(bpy.data.objects)-studio):bpy.data.objects.remove(ob,do_unlink=True)
        z,scale,tilt,yaw,width=fn(h)
        # Look at the center of the product with a long lens.
        a,b=radians(tilt),radians(yaw)
        center=(0,.47 if key.startswith('glow') else 0,z)
        cam.location=Vector(center)+Vector((sin(b)*cos(a),-cos(b)*cos(a),sin(a)))*15
        facing(cam,center)
        cam.data.ortho_scale=max(scale,width)
        fac=int(os.environ.get('SPIN_SIZE',860))/cam.data.ortho_scale
        scene.render.resolution_x=round(width*fac)
        scene.render.resolution_y=round(scale*fac)
        scene.render.filepath=os.path.join(out,key.split('-')[0]+str(j)+'.png')
        bpy.ops.render.render(write_still=True)


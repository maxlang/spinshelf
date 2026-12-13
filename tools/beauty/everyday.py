"""Make all EDC gear cutouts with Blender 4.3.2, e.g.
blender -b -t 3 -P tools/beauty/everyday.py -- dist/assets
Optional product keys can follow the output directory. No input imagery.
"""
import bpy, os, sys, math
from mathutils import Vector, Matrix, Euler
from math import pi, sin, cos, sqrt, radians
args=sys.argv[sys.argv.index('--')+1:]
out=args[0]
os.makedirs(out,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.render.film_transparent=True
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.quality=92
scene.render.resolution_percentage=100
scene.render.use_persistent_data=True
scene.cycles.samples=int(os.environ.get('EDC_SAMPLES',24))
scene.cycles.use_denoising=False
scene.cycles.max_bounces=4
scene.cycles.diffuse_bounces=1
scene.cycles.glossy_bounces=3
scene.cycles.use_adaptive_sampling=True
scene.cycles.adaptive_threshold=.092
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world=bpy.data.worlds.new('sky')
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.165,.183,.205,1)
def look(o,axis='-Z'):
    o.rotation_euler=(Vector((0,0,0))-o.location).to_track_quat(axis,'Y').to_euler()
def light(x,y,z,w,h,power,color=(1,1,1)):
    bpy.ops.object.light_add(type='AREA',location=(x,y,z))
    o=bpy.context.object
    look(o)
    o.data.shape='RECTANGLE';o.data.size=w;o.data.size_y=h
    o.data.energy=power;o.data.color=color
def card(x,y,z,w,h,power):
    bpy.ops.mesh.primitive_plane_add(size=1,location=(x,y,z))
    o=bpy.context.object
    o.scale=(w,h,1)
    look(o,'Z')
    o.visible_camera=o.visible_shadow=o.visible_diffuse=False
    m=bpy.data.materials.new('card')
    m.use_nodes=True
    t=m.node_tree
    a=t.nodes.new('ShaderNodeEmission')
    a.inputs[1].default_value=power
    t.links.new(a.outputs[0],t.nodes.get('Material Output').inputs[0])
    m.cycles.emission_sampling='NONE'
    o.data.materials.append(m)
light(-5,1,8,5,7,1220,(1,.96,.90))
light(6,-4,6,1.8,6,375,(.86,.94,1))
light(3,6,3,2,3.5,660)
for x,y,z,w,h,power in [(-6,-2,2,2,16,.02),(6,-2,2,1,15,3),(4,4,3,2,10,.02),(-4,4,2,.27,14,4),
                         (-1,-6,3,2,14,.035),(2,-7,1,.45,14,4.5),(3,2,8,3,6,.04),(1,-2,-5,5,8,.065)]:
    card(x,y,z,w,h,power)
bpy.ops.object.camera_add()
cam=scene.camera=bpy.context.object
cam.data.type='ORTHO'
studio=set(bpy.data.objects)
cache={}
def mat(hexcolor,rough=.39,metal=0,coat=.12,emboss=0):
    if isinstance(hexcolor,bpy.types.Material):return hexcolor
    key=(hexcolor,rough,metal,coat,emboss)
    if key in cache:return cache[key]
    m=bpy.data.materials.new(str(hexcolor))
    cache[key]=m
    m.use_nodes=True
    t=m.node_tree;b=t.nodes['Principled BSDF']
    rgb=[(int(hexcolor[i:i+2],16)/255)**2.2 for i in (0,2,4)]
    b.inputs['Base Color'].default_value=(*rgb,1)
    b.inputs['Roughness'].default_value=rough
    b.inputs['Metallic'].default_value=metal
    b.inputs['Coat Weight'].default_value=coat
    b.inputs['Coat Roughness'].default_value=rough*.51
    if emboss:
        noise=t.nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value=145
        noise.inputs['Detail'].default_value=2
        bump=t.nodes.new('ShaderNodeBump')
        bump.inputs['Distance'].default_value=.026
        bump.inputs['Strength'].default_value=emboss
        t.links.new(noise.outputs['Fac'],bump.inputs['Height'])
        t.links.new(bump.outputs['Normal'],b.inputs['Normal'])
    return m
chrome=mat('E1E1DC',.18,.97,.08)
nickel=mat('C3C4C6',.31,.78,.08)
brass=mat('DEAB59',.245,.87)
carbon=mat('242426',.48,.06,.032)
ebony=mat('16171A',.31,.05,.12)
rubber=mat('191A1B',.66,0,.03,.15)
dark=mat('0D0D0F',.66,0,.02)
ink=mat('343539',.46)
snow=mat('F6F5F2',.33)
orange=mat('FF6411',.34,.07,.13)
red=mat('DC202A',.31,.26)
steel=mat('7C7D83',.24,.84)
al=mat('C5C6C7',.39,.52,.15,.04)
linen=mat('E0DCCC',.71,.0,.03,.1)
def obj(data,c,name='part'):
    ob=bpy.data.objects.new(name,data)
    scene.collection.objects.link(ob)
    data.materials.append(mat(c))
    return ob
def mesh(v,f,c,smooth=True):
    data=bpy.data.meshes.new('geometry')
    data.from_pydata(v,[],f)
    data.update()
    if smooth:
        for face in data.polygons:face.use_smooth=True
    return obj(data,c)
def group(start,p=(0,0,0),theta=0,scale=1):
    M=Matrix.Translation(p)@Matrix.Rotation(theta,4,'Z')@Matrix.Scale(scale,4)
    for ob in set(bpy.data.objects)-start:
        ob.matrix_world=M@ob.matrix_basis
def rect(w,h,r,n=12):
    c=min(r,w*.5-.0001,h*.5-.0001)
    for i,(x,y) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
        for j in range(n+1):
            a=(i+j/n)*pi/2
            yield (x*(w*.5-c)+c*cos(a),y*(h*.5-c)+c*sin(a))
def rows(rings,c,cap=True):
    n=len(rings[0]);m=len(rings)
    verts=[p for ring in rings for p in ring]
    faces=[(i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k) for i in range(m-1) for k in range(n)]
    if cap:faces.extend([tuple(reversed(range(n))),tuple(range((m-1)*n,m*n))])
    o=mesh(verts,faces,c)
    if cap:o.data.polygons[-1].use_smooth=o.data.polygons[-2].use_smooth=False
    return o
def slab(x,y,z,w,h,d,r,c,bevel=None,tilt=0,n=12):
    b=min(r*.8,min(w,h)*.42,d*.48) if bevel is None else min(bevel,r*.8,d*.48)
    layers=[(b*(1-cos(a)),z-.5*d+b*(1+sin(a))) for a in [-pi/2,-1.45,-.95,-.45,0]]
    layers += [(u,2*z-v) for u,v in reversed(layers)]
    rings=[[(i,j,k)for i,j in rect(w-2*u,h-2*u,r-u,n)]for u,k in layers]
    o=rows(rings,c)
    o.location=(x,y,0);o.rotation_euler.z=tilt
    return o
def path(points,r,c,closed=False,bezier=False):
    data=bpy.data.curves.new('path','CURVE');data.dimensions='3D'
    data.resolution_u=20;data.bevel_resolution=4;data.bevel_depth=r;data.use_fill_caps=True
    s=data.splines.new('BEZIER' if bezier else 'POLY');s.use_cyclic_u=closed
    if bezier:
        s.bezier_points.add(len(points)-1)
        for bp,p in zip(s.bezier_points,points):
            bp.co=p;bp.handle_left_type='AUTO';bp.handle_right_type='AUTO'
    else:
        s.points.add(len(points)-1)
        for bp,p in zip(s.points,points):bp.co=(*p,1)
    return obj(data,c)
def rim(x,y,z,w,h,r,line,c):
    return path([(x+i,y+j,z) for i,j in rect(w,h,r)],line,c,True)
def ring(x,y,z,r,line,c,y_factor=1):
    return path([(x+r*cos(i*pi/48),y+r*y_factor*sin(i*pi/48),z)for i in range(96)],line,c,True)
def axis(center,coords,c,along='y',n=72):
    v=rows([[(r*cos(t*pi*2/n),r*sin(t*pi*2/n),h) for t in range(n)] for h,r in coords],c)
    v.rotation_euler=((-pi/2,0,0) if along=='y' else (0,pi/2,0) if along=='x' else (0,0,0))
    v.location=center
    return v
def cyl(x,y,z,r,d,c,along='z',b=.01):
    b=min(b,.499*d,r*.9)
    half=.5*d
    return axis((x,y,z),[(-half,r-b),(-half+b*.06,r-b*.65),(-half+b*.3,r-b*.27),(-half+b,r),
                          (half-b,r),(half-b*.3,r-b*.27),(half-b*.06,r-b*.65),(half,r-b)],c,along)
def bead(x,y,z,w,h,d,c):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=24,location=(x,y,z))
    o=bpy.context.object;o.scale=(.5*w,.5*h,.5*d);o.data.materials.append(mat(c))
    for f in o.data.polygons:f.use_smooth=True
    return o
fonts={'serif':'NimbusRoman-Regular','roman':'NimbusRoman-Bold','reg':'NimbusSans-Regular','slant':'NimbusSans-BoldItalic','b':'NimbusSans-Bold','mono':'NimbusMonoPS-Bold'}
def text(label,x,y,z,s,c,font='b',a=0,spacing=1,wrap=0):
    t=bpy.data.curves.new('lettering','FONT')
    t.body=label;t.align_x='CENTER';t.align_y='CENTER';t.size=s;t.space_character=spacing;t.resolution_u=6
    name='/usr/share/fonts/opentype/urw-base35/'+fonts[font]+'.otf'
    if os.path.isfile(name):t.font=bpy.data.fonts.load(name,check_existing=True)
    ob=obj(t,c);ob.location=(x,y,z);ob.rotation_euler.z=a
    if wrap:
        data=bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bpy.data.objects.remove(ob,do_unlink=True)
        for v in data.vertices:
            t=v.co.y/wrap;v.co.y=wrap*sin(t);v.co.z=wrap*(cos(t)-1)
        ob=bpy.data.objects.new('wrapped',data);scene.collection.objects.link(ob);ob.location=(x,y,z);ob.rotation_euler.z=a
    return ob
def tag(x,y,z,w,h,c,theta=0):
    return slab(x,y,z,w,h,.012,min(h*.4,w*.4,.025),c,.002,theta,4)
def apple(x,y,z):
    # Raised inlaid fruit and leaf on an aluminium lid.
    c=mat('49484C',.19,.88)
    p=[(.265,.146),(.136,.229),(.013,.208),(-.116,.244),(-.218,.203),(-.269,.082),(-.242,-.077),(-.149,-.211),(-.082,-.231),(.005,-.21),(.099,-.232),(.171,-.213),(.261,-.068),(.181,.018),(.19,.095)]
    def curve(pts):
        d=bpy.data.curves.new('inlay','CURVE');d.dimensions='2D';d.resolution_u=12;d.fill_mode='BOTH'
        s=d.splines.new('BEZIER');s.bezier_points.add(len(pts)-1);s.use_cyclic_u=True
        for point,(i,j) in zip(s.bezier_points,pts):
            point.co=(i,j,0);point.handle_left_type=point.handle_right_type='AUTO'
        ob=obj(d,c);ob.location=(x,y,z)
    curve(p);curve([(.008,.247),(.044,.347),(.156,.42),(.128,.309)])
def laptop(mac=False):
    base=al if mac else mat('B1B7BE',.29,.53,.12,.06)
    w,h,r=5,3.45,.19 if mac else .13
    slab(0,0,-.084,w,h,.154,r,base,.056)
    slab(0,0,.001,w-.018,h-.018,.036,r,ebony,.008)
    slab(0,0,.071,w,h,.121,r,base,.024)
    rim(0,0,.129,w-.051,h-.051,r-.023,.006,chrome)
    if mac:
        apple(0,-.044,.135)
        slab(0,-1.72,-.043,.98,.025,.066,.012,steel,.008)
    else:
        ring(0,0,.137,.431,.015,chrome)
        ring(0,0,.136,.453,.006,steel)
        text('D',-.224,0,.136,.236,steel)
        text('E',-.061,.002,.136,.228,steel,a=.43)
        text('LL',.165,0,.136,.233,steel)
        tag(0,-1.722,-.04,.27,.008,ebony)
        tag(0,-1.728,-.04,.08,.009,snow)
def reader():
    slab(0,0,0,3.44,4.98,.262,.188,carbon,.076)
    slab(0,0,.12,3.31,4.88,.04,.13,ebony)
    slab(0,.134,.139,2.988,4.058,.019,.023,dark)
    slab(0,.134,.15,2.928,3.992,.013,.012,linen)
    text('kindle',0,-2.166,.147,.28,steel,'reg')
    text('W A L D E N',0,1.78,.164,.182,ink,'roman')
    text('Where I Lived, and What I Lived For',0,1.296,.164,.159,carbon,'roman')
    body=('At a certain season of our life we are accustomed to consider every spot as the possible site of a house. I have thus surveyed the country on every side within a dozen miles of where I live. In imagination I have bought all the farms in succession, for all were to be bought, and I knew their price. I walked over each farmer’s premises, tasted his wild apples, discoursed on husbandry with him, took his farm at his price, at any price, mortgaging it to him in my mind; even put a higher price on it, took everything but a deed of it, took his word for his deed, for I dearly love to talk, cultivated it, and him too I trust, in some measure, and withdrew when I had enjoyed it long enough, leaving him to carry it on.').split()
    lines=['']
    for word in body:
        if len(lines[-1])+len(word)>45:lines.append('')
        lines[-1]+=(' ' if lines[-1] else '')+word
    for j,line in enumerate(lines):text(line,-1.23+len(line)*.027,.931-j*.139,.166,.115,ink,'serif')
    text('12%',1.17,-1.67,.164,.09,ink)
    text('5 min left in chapter',-.879,-1.67,.164,.09,ink,'reg')
def bank():
    shell=mat('3562A5',.36,.28,.12,.15)
    edge=mat('213A69',.35)
    slab(0,0,0,3.16,4.67,.64,.55,edge,.1)
    slab(0,0,.147,3.17,4.68,.45,.55,shell,.119)
    rim(0,0,.356,3.04,4.55,.483,.024,edge)
    slab(0,0,.363,2.95,4.45,.07,.47,mat('385D97',.49,.05,.07,.22))
    ring(0,.42,.396,1.11,.074,'9AB4D6')
    slab(0,-1.127,.398,.15,.536,.062,.072,'9AB4D6')
    text('MAGNETIC',0,-1.821,.405,.132,'B6CDEA',spacing=1.32)
    for i in range(4):
        bead(.72+.112*i,-2.339,-.045,.071,.025,.071,snow if i<3 else carbon)
    slab(0,-2.34,-.045,.574,.012,.208,.006,steel)
    slab(0,-2.35,-.045,.5,.012,.159,.006,dark)
    slab(0,-2.36,-.045,.399,.011,.043,.005,nickel)
def usb(x,y,z,t=0,size=1,flavor='A',color=carbon,mold=True):
    start=set(bpy.data.objects)
    a=flavor=='A'
    w,d,r=(.62,.246,.045) if a else (.446,.139,.058)
    if mold:
        slab(0,.34,0,w+.123,.69,d+.11,.101,color,.093)
        cyl(0,-.094,0,.123,.28,color,'y',.028)
        for i in range(3):cyl(0,-.055-.055*i,0,.126,.016,color,'y',.006)
        slab(0,.65,0,w+.137,.088,d+.113,.04,steel,.035)
        text('USB' if a else 'C',0,.35,d*.5+.061,.134,snow if color!=snow else steel)
    length=.56 if a else .349
    offset=.693 if mold else 0
    slab(0,offset+length*.5,0,w,length,d,r,nickel,r*.86)
    if a:
        slab(0,offset+length+.008,0,w*.9,.018,d*.79,.009,dark)
        slab(0,offset+length+.019,.044,w*.854,.008,d*.295,.003,'C8CCC9')
        for i in [-1,1]:
            slab(.156*i,offset+.286,d*.5,.109,.104,.013,.009,dark)
            tag(.156*i,offset+.289,d*.5+.005,.087,.078,'535456')
    else:
        slab(0,offset+length,0,w*.81,.011,d*.657,.005,dark)
    group(start,(x,y,z),t,size)
def dongle():
    body=mat('333E49',.31,.69)
    slab(0,-.49,0,2.34,2.682,1.051,.255,body,.247)
    rim(0,-.49,.514,1.872,2.24,.146,.011,steel)
    slab(0,-1.818,0,2.168,.103,.895,.05,steel)
    slab(0,-1.875,0,1.92,.036,.728,.017,dark)
    slab(0,-1.911,.097,1.669,.029,.18,.013,'3865BC')
    slab(0,.762,0,2.257,.226,.974,.098,ebony)
    usb(0,.852,0,size=3.25,flavor='C',mold=False)
    text('USB',0,-.46,.533,.275,'DFE1E2',spacing=1.2)
    tag(0,-.922,.53,.136,.068,'9ABFFF')
def stick():
    orangeRed=mat('D42932',.264,.18)
    body=mat('25262A',.27,.61)
    slab(0,-.512,0,1.529,3.072,.531,.641,orangeRed,.083)
    slab(0,-.462,0,1.616,2.835,.577,.619,body,.095)
    slab(0,.285,0,1.614,1.648,.578,.129,body,.068)
    usb(0,1.087,0,size=2.25,mold=False)
    slab(0,-1.499,.291,.735,.247,.018,.121,orangeRed,.008)
    slab(0,-1.499,.306,.596,.141,.015,.067,dark)
    text('USB',0,.159,.297,.43,snow,spacing=1.06)
    text('FLASH DRIVE',0,-.342,.297,.132,snow,spacing=1.25)
    cyl(0,.725,.299,.066,.021,red)
def ether():
    c=mat('667686',.31,.65,.09)
    slab(0,-1.107,0,1.125,2.14,.716,.126,c,.093)
    for y in [-2.089,-.155]:
        slab(0,y,0,1.132,.09,.72,.044,carbon,.04)
    slab(0,-2.179,0,.929,.048,.575,.017,dark,.009)
    slab(0,-2.209,0,.821,.018,.431,.008,steel,.008)
    slab(0,-2.218,0,.762,.018,.366,.008,dark,.008)
    text('LAN',0,-1.385,.362,.194,snow,spacing=1.12)
    for i in [-.145,0,.145]:
        tag(i,-.962,.362,.103,.071,snow)
        path([(i,-.939,.364),(i,-.837,.364),(0,-.837,.364)],.011,snow)
    tag(0,-.736,.362,.141,.079,snow)
    for i in range(5):cyl(0,.067*i,.0,.114,.065,carbon,'y')
    path([(0,0,0),(0,.401,0),(-.159,.77,0),(-.411,1.156,0),(-.433,1.57,0)],.085,ebony,False,True)
    usb(-.433,1.574,0,size=.78,flavor='C')
def cord(kind):
    c={'cord':orange,'lead':snow,'wire':carbon}[kind]
    band={'cord':carbon,'lead':'888782','wire':'C57D3C'}[kind]
    radius=1.361
    n=4
    q=lambda t:(radius+.163*t/(2*pi))
    point=lambda t:(q(t)*cos(t),q(t)*sin(t),.018*sin(3*t))
    unit=lambda t:(-sin(t),cos(t),0)
    start=-pi*.5
    end=2*pi*n+pi*.66
    step=(end-start)/1024
    left,right=Vector(point(start)),Vector(point(end))
    a,b=Vector(unit(start)),Vector(unit(end))
    coords=[left]+[point(start+step*i) for i in range(1025)]+[right+b*.26,right+b*.678]
    path(coords,.082,c)
    path([left,(-.36,-1.269,.001),(-.574,-.943,.037),(-.506,-.551,.052)],.082,c,False,True)
    usb(-.482,-.452,.051,t=-.338,size=.937,flavor='C',color=c)
    usb(*(right+b*.738),t=end,size=.851,flavor='A' if kind!='lead' else 'C',color=c)
    for sign in (-1,1):
        slab(1.711*sign,0,0,.944,.431,.26,.12,band,.066)
        slab(1.711*sign,.075,.143,.955,.226,.079,.076,band,.034)
        cyl(1.389*sign,.088,.189,.066,.021,nickel)
        cyl(1.389*sign,.088,.204,.022,.005,steel)
def wired():
    wire=mat('F6F5F3',.34)
    ivory=mat('FFFFFE',.24,.08,.4)
    band=mat('D6D7DA',.33)
    for t in range(5):
        ring(0,-.27,-.06,1.293+t*.091,.048,wire,1.11)
    slab(0,-2.027,-.036,.368,.817,.215,.102,band,.059)
    tag(0,-2.015,.079,.281,.56,snow)
    for i in (-1,1):
        path([(.06,-1.571,-.117),(.88*i,-1.368,-.011),(1.27*i,-.36,.054),(.951*i,.465,.159),
              (.555*i,.566,.22),(.408*i,.831,.22),(.431*i,1.222,.24)],.048,wire,False,True)
        x=.431*i
        cyl(x,1.591,.246,.099,.849,ivory,'y',.029)
        cyl(x,1.122,.246,.069,.212,band,'y',.018)
        text('L' if i<0 else 'R',x,1.463,.351,.091,'99999B')
        bead(.442*i,2.077,.243,.695,.713,.583,ivory)
        bead(.565*i,2.192,.416,.443,.455,.234,ivory)
        bead(.588*i,2.2,.535,.262,.121,.021,carbon).rotation_euler.z=i*.815
        slab(.342*i,1.953,.518,.055,.136,.027,.026,ink,.008,-i*.166)
        slab(.5*i,2.353,.423,.189,.05,.02,.022,steel,.009,i*.16)
    path([(.221,-1.65,.136),(.731,-1.27,.139),(.577,-.411,.17),(-.251,-.289,.168),(-.631,-.396,.18)],.053,wire,False,True)
    start=set(bpy.data.objects)
    cyl(0,.205,0,.073,.234,band,'y')
    slab(0,.522,0,.369,.458,.236,.083,ivory)
    slab(0,.896,0,.283,.295,.085,.041,chrome)
    slab(0,.883,.047,.216,.168,.022,.02,linen)
    for i in range(8):tag(-.082+i*.023,.883,.062,.014,.126,brass)
    group(start,(-.487,-.326,.179),1.97,.801)
def pen(kind):
    start=set(bpy.data.objects)
    mini=kind=='gs';fine=kind=='pencil'
    body=al if mini else mat('303033',.378,.69) if fine else mat('D8242F',.335,.51)
    trim=chrome if mini else steel if fine else nickel
    etched=mat('353331' if fine else 'E62B31' if not mini else 'C2C1C1',.37,.56,.16,.36)
    tip=mat('D9D9DA',.266,.85)
    axis((0,0,0),[(-2.74,.02),(-2.69,.051),(-2.58,.054),(-2.57,.06),(-2.55,.068),
                     (-2.34,.104),(-2.32,.178),(-2.306,.191),(-2.276,.196)],tip,'x')
    cyl(-2.74,0,0,.021,.084,dark if fine else chrome,'x')
    cyl(-1.56,0,0,.205,1.438,body if mini else etched,'x',.019)
    for x in [-2.267,-.88,-.739]:cyl(x,0,0,.206,.036,trim,'x',.007)
    if mini:
        for i in range(12):cyl(-2.229+i*.112,0,0,.21,.021,chrome,'x',.002)
    if not mini:
        for k in (-1,1):
            for j in range(32):
                p=j*pi/16
                path([(-2.26+i*.044,.205*cos(p+.182*k*i),.205*sin(p+.182*k*i)) for i in range(32)],.0058,body)
    cyl(-.814,0,0,.186,.103,ebony,'x')
    axis((0,0,0),[(-.77,.179),(-.75,.204),(-.738,.211),(2.079,.211),(2.093,.195)],body,'x',72)
    cyl(2.106,0,0,.2,.117,trim,'x')
    cyl(2.177,0,0,.177,.044,red,'x')
    cyl(2.254,0,0,.181,.127,body,'x')
    cyl(2.422,0,0,.147,.28,chrome,'x',.038)
    cyl(2.558,0,0,.1,.013,ebony if fine else body,'x')
    slab(1.483,.188,.147,1.37,.094,.086,.045,trim,.038)
    slab(2.113,.154,.123,.097,.168,.119,.026,trim)
    bead(.843,.168,.122,.104,.13,.12,trim)
    txt='OHTO   GS01' if mini else 'rOtring   600' if fine else 'rOtring'
    text(txt,.066,.006,.216,.154 if fine else .185,ink if mini else red if fine else snow,'b',spacing=1.055,wrap=.21)
    group(start,(0,0,0),pi/2)
def bottle():
    ocean=mat('147F98',.29,.49,.21,.04)
    enamel=mat('F48D41',.29,.46)
    axis((0,0,0),[(-2.49,.65),(-2.45,.717),(-2.42,.749),(-2.34,.759),(.931,.759),
      (1.001,.753),(1.071,.728),(1.129,.689),(1.18,.616),(1.221,.506),(1.252,.478)],ocean)
    cyl(0,-2.481,0,.678,.048,chrome,'y')
    cyl(0,1.294,0,.496,.194,steel,'y',.017)
    cyl(0,1.432,0,.544,.326,chrome,'y',.017)
    for i in range(3):cyl(0,1.321+i*.085,0,.55,.018,nickel,'y',.004)
    cyl(0,1.682,0,.315,.199,carbon,'y')
    cyl(0,2.063,0,.457,.639,enamel,'y',.071)
    cyl(0,2.117,.431,.109,.08,carbon)
    cyl(0,2.117,.477,.046,.03,dark)
    for y,s,label,font in [(.435,.157,'O C E A N', 'b'),(-.474,.278,'BODY','b'),(-.769,.266,'MIST','reg'),
                            (-1.797,.093,'T R A V E L   S I Z E','b')]:
        text(label,0,y,.763,s,snow,font,wrap=.759)
    for y,c,r,d in [(-1.41,snow,.763,.026),(-1.344,orange,.764,.072),(-2.192,enamel,.764,.137)]:
        cyl(0,y,0,r,d,c,'y')
def carton():
    box=mat('FAF9F5',.62,0,.016,.042)
    navy='122F59';teal='42B2BA'
    slab(0,0,0,4.72,2.43,.837,.037,box,.021)
    for x in [-2.36,2.36]:
        slab(x,0,0,.025,2.408,.826,.012,box,.009)
    tag(0,.98,.422,4.709,.467,teal)
    text('Paracetamol',-.246,.113,.433,.541,navy,'b')
    text('T A B L E T S',-1.611,-.473,.432,.157,navy)
    tag(0,-.979,.422,4.709,.454,navy)
    cyl(1.959,.981,.438,.184,.024,snow)
    tag(1.96,.981,.457,.243,.079,teal)
    tag(1.96,.981,.458,.079,.243,teal)
    for i in range(12):
        angle=i*pi/6
        x=1.824+.283*cos(angle);y=.013+.283*sin(angle)
        cyl(x,y,.434,.056,.022,teal)
    for j in range(7):
        for i in range(3):
            bead(-2.137+j*.121,-1.216,.231-.095*i,.029,.02,.029,snow)
def wipes():
    shell=mat('F6B531',.345,.02,.238,.119)
    color=mat('064D6B',.245,.01)
    rings=[]
    for i in range(-35,36):
        y=3.6*i/35
        q=min(1,(35-abs(i))/7)
        h=.053+.464*(q**.5)
        w=1.63-.21*q+.011*sin(i*.3)
        ringpts=[]
        for j in range(116):
            a=2*pi*j/116
            x=w*math.copysign(abs(cos(a))**.505,cos(a))
            z=-h*math.copysign(abs(sin(a))**.48,sin(a))
            z+=.024*sin(23*x+.35*i)*((1-q)+abs(x/w)**8)
            ringpts.append((x,y,z))
        rings.append(ringpts)
    rows(rings,shell)
    for k in [-1,1]:
        slab(0,k*3.685,0,3.303,.365,.11,.039,shell,.032)
        for j in range(-32,33):
            slab(.05*j,k*3.694,.049,.021,.359,.032,.009,shell,.008,0,2)
    slab(0,-.41,.5,2.415,2.276,.152,.403,snow,.073)
    slab(0,-.418,.569,2.233,2.082,.071,.39,color,.03)
    slab(0,-.421,.63,2.164,2.006,.127,.365,snow,.044)
    text('WIPES',0,-.32,.708,.444,color,'b',spacing=1.04)
    text('T R A V E L',0,-.798,.708,.162,color)
    for x in (-.672,.672):slab(x,.593,.561,.327,.161,.143,.054,snow,.042)
    cyl(0,-1.321,.703,.11,.026,'E5E1D4')
    text('carry',0,2.128,.533,.774,color,'slant')
    text('soft touch',0,1.383,.533,.286,'15535B')
    for i in range(-4,5):
        cyl(.243*i,-2.479+.153*cos(i*.73),.53,.068,.058,snow)
    text('R E S E A L A B L E',0,-2.85,.537,.137,color)
def stitch(points,r,c,interval=.076,duty=.54):
    verts=[];faces=[]
    used=0
    for a,b in zip(points,points[1:]):
        p=Vector(a);u=Vector(b)-p
        d=u.length
        if d<1e-6:continue
        u.normalize()
        v=u.cross(Vector((0,0,1))).normalized()
        w=u.cross(v)
        k=-used
        while k<d:
            end=min(d,k+interval*duty)
            if end>0:
                idx=len(verts)
                for x in [max(k,0),end]:
                    for j in range(6):verts.append(p+x*u+r*(v*cos(j*pi/3)+w*sin(j*pi/3)))
                for j in range(6):faces.append((idx+j,idx+(j+1)%6,idx+6+(j+1)%6,idx+6+j))
            k+=interval
        used=(used+d)%interval
    return mesh(verts,faces,c)
def pouch():
    fabric=mat('344736',.555,.015,.016,.95)
    seam=mat('243326',.73,.01,.012,.49)
    raised=mat('485942',.55,0,.03,.86)
    web=mat('232824',.742,.01,.04,.83)
    strap=mat('6B7959',.642,.02,.04,.59)
    thread='758364'
    # Main compartment with a raised woven front and perimeter zipper
    slab(0,0,-.174,4.768,3.49,.907,.602,fabric,.297)
    rim(0,0,-.011,4.77,3.49,.616,.056,web)
    rim(0,0,-.139,4.761,3.482,.614,.021,web)
    rim(0,0,.117,4.761,3.482,.614,.021,seam)
    p=[(i,j,-.009) for i,j in rect(4.83,3.55,.618,36)]
    stitch(p+[p[0]],.045,'343734',interval=.065,duty=.68)
    slab(0,0,.237,4.706,3.42,.626,.576,fabric,.283)
    rim(0,0,.429,4.588,3.309,.571,.072,seam)
    rim(0,0,.452,4.589,3.278,.568,.018,'63765F')
    p=[(i,j,.551)for i,j in rect(4.105,2.867,.316,20)]
    stitch(p+[p[0]],.0092,thread)
    # Woven webbing, small carry loop and tacks
    path([(-2.284,.904,-.122),(-2.804,.905,-.126),(-2.874,.964,.178),(-2.721,1.011,.249),(-2.259,1.026,.209)],.067,seam,False,True)
    for x in [-2.414,2.414]:
        slab(x,.963,.01,.294,.401,.168,.064,web,.041)
        for i in range(15):path([(x-.129,.792+.0232*i,.093),(x+.129,.792+.0232*i,.093)],.0054,seam)
    # Zip across the front pocket
    slab(0,.509,.557,4.522,.378,.076,.119,web,.035)
    slab(0,.511,.598,4.416,.062,.04,.03,dark,.013)
    for k in [-1,1]:
        y=.511+.046*k
        stitch([(-2.142+.023*k,y,.608),(2.142,y,.608)],.044,'343432',.072,.74)
        stitch([(-2.146,y+.09*k,.606),(2.146,y+.09*k,.606)],.009,'64645A',.066,.62)
    # Ridge defining the second compartment
    slab(0,-.611,.488,4.522,1.954,.341,.441,raised,.153)
    path([(-2.226,.24,.607),(-2.109,.35,.633),(2.09,.35,.633),(2.227,.234,.607)],.038,raised,False,True)
    p=[(i,j-.611,.66) for i,j in rect(4.168,1.656,.345)]
    stitch(p+[p[0]],.012,thread)
    # Embroidered mark and orange zipper pull
    slab(1.224,-.977,.672,1.127,.404,.063,.049,web,.018)
    rim(1.224,-.977,.707,1.006,.306,.024,.009,'817F68')
    text('FIELD',1.224,-.976,.711,.135,snow,'b',spacing=1.37)
    slab(-1.715,.505,.699,.287,.198,.128,.042,steel,.039)
    slab(-1.683,.446,.765,.188,.139,.065,.032,nickel,.025)
    slab(-1.529,.269,.78,.153,.602,.079,.053,steel,.026,.598)
    path([(-1.419,.146,.827),(-1.44,.025,.838),(-1.3,-.213,.849),(-1.1,-.454,.833),(-.914,-.53,.835),
          (-.932,-.35,.826),(-1.147,-.079,.831),(-1.347,.129,.821)],.046,orange,True,True)
    slab(-1.186,-.201,.872,.308,.236,.086,.074,ink,.034,.537)
    for j in range(3):slab(-1.201+.019*j,-.169-.032*j,.919,.265,.013,.025,.006,ebony,.005,.537)
    cyl(2.089,1.248,.495,.082,.046,brass)
    # Second pull sits above the upper fabric edge
    slab(-1.466,1.68,.168,.224,.311,.179,.064,steel,.032)
    path([(-1.484,1.798,.186),(-1.607,1.831,.263),(-1.868,1.917,.375),(-2.076,1.982,.377),
          (-2.373,2.074,.373),(-2.442,1.969,.35),(-2.316,1.86,.339),(-1.952,1.816,.325),(-1.723,1.765,.223)],.049,orange,True,True)
    slab(-1.868,1.853,.406,.264,.247,.102,.073,carbon,.042,-.191)
def bose():
    tan=mat('BBB2A6',.349,.33,.18,.044)
    leather=mat('6F6A65',.52,0,.021,.527)
    stone=mat('D2CABD',.37,.18,.09,.063)
    metal=mat('B9AC97',.239,.789)
    cloth=mat('55514C',.54,.12,.021,.15)
    def arc(z,r,t0,t1):
        return [(r*cos(t),r*sin(t)+.015,z)for t in [t0+(t1-t0)*i/127 for i in range(128)]]
    # Spring band and padded central strip
    path(arc(.235,1.989,.044,pi-.044),.129,metal)
    path(arc(.247,1.997,.404,pi-.404),.181,tan)
    path(arc(.188,1.92,.456,pi-.456),.158,leather)
    path(arc(.213,1.984,.482,pi-.482),.184,stone)
    path(arc(.372,2.062,.499,pi-.499),.018,tan)
    for k in (-1,1):
        # Soft inner ear cushions with piping
        start=set(bpy.data.objects)
        bead(0,0,-.288,1.928,2.456,.572,leather)
        for j in range(2):
            ring(0,0,-.285+.09*j,.964,.025,cloth,1.267)
        def contour(sx,sy,h):
            return [(sx*cos(i*pi/64),sy*sin(i*pi/64),h) for i in range(128)]
        rows([contour(.787,1.069,-.259),contour(.902,1.183,-.184),contour(.957,1.226,-.109),
              contour(.957,1.226,-.092),contour(.962,1.232,-.042),contour(.95,1.225,.024),
              contour(.901,1.166,.137),contour(.709,.923,.461),contour(.514,.682,.565),contour(.227,.271,.619)],stone)
        ring(0,0,-.089,.963,.019,metal,1.274)
        ring(0,0,-.037,.962,.012,cloth,1.274)
        # Rear top groove and supporting headband
        bead(k*.344,.322,.511,.252,1.206,.095,cloth).rotation_euler.z=-k*.22
        text('BOSE',-.124*k,-.148,.633,.243,steel,'slant',spacing=.88)
        for j in range(8):
            bead(-k*(.722-.015*j),.114+.017*j,.28+.021*j,.024,.023,.02,cloth)
        for j in range(4):bead((.39+j*.054)*k,-.692,.477-.032*j,.035,.073,.024,cloth)
        slab(-k*.49,-.964,.215,.244,.079,.047,.039,metal,.017,k*-.551)
        group(start,(k*1.271,-.997,0),-.162*k)
        path([(k*1.985,.15,.235),(k*1.976,-.013,.316),(k*1.895,-.231,.465),(k*1.742,-.595,.64),(k*1.608,-.984,.66)],.114,metal,False,True)
        bead(k*1.61,-.97,.66,.223,.247,.224,metal)
        for j in range(2):
            t=.396+j*.043;path(arc(.245,1.996,t if k>0 else pi-t,t+.014 if k>0 else pi-t-.014),.183,steel)
def segment(number,x,y,z,scale,color):
    for k,(dx,dy) in enumerate([(0,1),(.5,.5),(.5,-.5),(0,-1),(-.5,-.5),(-.5,.5),(0,0)]):
        if str(k) not in ['012345','12','01643','01623','5612','05623','056432','012','0123456','012365'][number]:continue
        xx=x+scale*dx;yy=y+scale*dy
        h=scale*.97 if dx else scale*.208
        w=scale*.208 if dx else scale*.97
        slab(xx,yy,z,w,h,.008,.45*scale*.208,color,.003,n=3)
def casio():
    face=mat('393C41',.314,.21)
    resin=mat('1B1C1F',.481,.02,.067,.156)
    glass=mat('11171D',.145,.44,.36)
    lcd=mat('A6B1A7',.213,.228,.15)
    digit='162320'
    for sign in [-1,1]:
        # Resin wrist strap folds back under the case
        slab(0,sign*2.103,-.149,1.312,2.74,.226,.205,resin,.097)
        for k in range(3):
            y=sign*(1.374+.232*k)
            slab(0,y,-.046,1.52-.094*k,.182,.224,.062,carbon,.047)
            slab(0,y,.062,1.263-.089*k,.041,.012,.011,ebony,.004)
        for x in (-.57,.57):
            path([(x,sign*2,-.045),(x,sign*3.27,-.045)],.019,carbon)
        for j in range(5):
            y=sign*(2.141+.268*j)
            for x in (-.183,.183):
                slab(x,y,-.035,.255,.119,.023,.054,dark,.008)
                slab(x,y,-.021,.185,.072,.011,.036,ink,.004)
    slab(0,0,.027,2.618,2.415,.59,.503,resin,.173)
    for i in [-1,1]:
        slab(0,i*1.074,.091,1.924,.492,.641,.141,resin,.092)
        for j in [-1,1]:
            x=i*1.228;y=j*.626
            cyl(x,y,.111,.159,.261,nickel,'x')
            for k in [-1,1]:
                slab(x-i*.052,y+.179*k,.12,.342,.107,.422,.041,resin,.029)
            cyl(i*.785,j*1.157,.425,.076,.028,steel)
            slab(i*.785,j*1.157,.446,.108,.024,.009,.009,dark,.002,i*.7)
    slab(0,0,.39,2.45,2.318,.229,.443,resin,.088)
    slab(0,0,.508,2.219,1.888,.155,.299,carbon,.055)
    slab(0,0,.568,2.122,1.801,.111,.273,glass,.022)
    rim(0,0,.633,2.005,1.708,.239,.017,'B83739')
    rim(0,0,.635,1.743,1.127,.123,.012,nickel)
    text('G-SHOCK',0,-1.034,.52,.146,'A3A3A3',spacing=1.13)
    text('PROTECTION',0,1.058,.52,.124,'A3A3A3',spacing=1.08)
    text('CASIO',-.336,.717,.635,.116,snow)
    text('ILLUMINATOR',.293,.72,.635,.068,orange)
    text('WATER   200M   RESIST',0,-.711,.641,.091,'B58543')
    slab(0,0,.636,1.604,1.003,.012,.086,lcd,.006)
    for num,x in [(1,-.686),(0,-.365),(1,-.011),(8,.31)]:segment(num,x,-.123,.647,.236,digit)
    for num,x in [(4,.539),(2,.699)]:segment(num,x,-.244,.647,.111,digit)
    for y in [-.22,-.029]:cyl(-.173,y,.647,.026,.016,digit)
    text('SU',-.48,.299,.648,.198,digit,'mono')
    text('08 - 27',.365,.299,.648,.198,digit,'mono')
    tag(0,.154,.648,1.44,.019,digit)
    for xx in [-1,1]:
        for y in [-.54,.54]:slab(xx*1.176,y,.48,.065,.365,.055,.032,resin)
def beam():
    yellow=mat('E4B738',.239,.22,.13)
    web=mat('2A2D31',.636,0,.024,.757)
    silver=mat('CED2CE',.247,.807)
    # Elastic band, webbing and slider
    for k in [-1,1]:
        slab(1.786*k,0,-.393,1.774,1.227,.22,.277,web,.091)
        slab(2.47*k,0,-.329,.194,1.11,.254,.094,carbon,.091)
        for y in [-.438,.438]:
            path([(1.102*k,y,-.279),(2.372*k,y,-.279)],.026,yellow)
        for i in range(7):
            path([((1.616+.103*i)*k,-.292,-.273),((1.768+.103*i)*k,0,-.273),((1.616+.103*i)*k,.292,-.273)],.021,'505254')
        slab(1.536*k,0,-.216,.147,1.446,.294,.066,ebony,.054)
    slab(0,0,-.274,3.151,1.663,.478,.362,carbon,.147)
    slab(0,0,-.166,2.838,1.883,.331,.266,rubber,.088)
    # Battery housing and front bezel
    slab(0,0,.095,2.827,1.53,.763,.449,yellow,.15)
    slab(0,0,.398,2.741,1.336,.31,.362,ebony,.111)
    for side in [-1,1]:
        for j in range(4):
            slab(1.106*side,(j-1.5)*.199,.589,.23,.068,.105,.031,steel,.025)
        cyl(side*.875,.434,.555,.053,.036,nickel)
        bead(side*.862,-.32,.55,.226,.228,.122,red)
    cyl(0,0,.52,.742,.308,carbon,'z',.053)
    cyl(0,0,.667,.639,.121,steel,'z',.042)
    ring(0,0,.738,.59,.034,yellow)
    cyl(0,0,.719,.555,.037,dark)
    ring(0,0,.745,.484,.043,silver)
    axis((0,0,.766),[(.001,.445),(.107,.478),(.109,.44),(.08,.381),(.034,.192)],chrome,'z')
    ring(0,0,.805,.196,.029,silver)
    cyl(0,0,.804,.169,.036,'ECE9D6')
    tag(0,0,.832,.166,.167,'E7C552')
    for j in range(5):slab((j-2)*.096,.765,.265,.036,.204,.148,.016,carbon,.013)
    text('ARLEC',0,-.864,.057,.169,snow)
def badge():
    resin=mat('333637',.354,.14,.123)
    tangerine=mat('DF693C',.49,.035)
    ring(0,1.86,-.046,.451,.072,chrome,1.236)
    slab(-.405,1.796,-.048,.138,.538,.136,.063,steel,.028,-.135)
    slab(0,1.332,-.048,.351,.69,.174,.044,nickel)
    cyl(0,1.013,.017,.847,.374,resin,'z',.093)
    cyl(0,1.013,.196,.737,.069,rubber)
    cyl(0,1.013,.211,.692,.108,steel,'z',.047)
    cyl(0,1.013,.276,.547,.066,tangerine)
    ring(0,1.013,.312,.489,.018,tangerine)
    for i in range(5):tag(0,1.013+(i-2)*.077,.318,.444,.038,'86371C')
    cyl(0,.124,0,.111,.205,nickel,'y')
    path([(0,0,0),(.026,-.539,0)],.021,carbon)
    ring(.031,-.46,0,.152,.037,chrome)
    slab(0,-1.857,-.077,3.71,2.371,.179,.159,resin,.078)
    slab(0,-1.856,.011,3.527,2.187,.056,.103,'DDE0D8',.027)
    tag(0,-1.189,.058,3.522,.415,tangerine)
    tag(0,-2.752,.058,3.522,.187,tangerine)
    text('W O R K',1.159,-1.21,.067,.147,snow)
    # Neutral silhouette, with no real badge data
    slab(-1.049,-2.018,.057,.806,.998,.026,.034,'A7B7BD')
    cyl(-1.049,-1.87,.082,.221,.019,'DBE8EC')
    slab(-1.049,-2.329,.071,.586,.301,.013,.137,'DBE8EC')
    for j in range(4):
        tag(.489-.103*j,-1.688-.188*j,.062,1.667-.206*j,.065,'76818B')
    slab(0,-.769,.079,.361,.827,.107,.157,steel)
    slab(0,-.811,.127,.286,.698,.052,.105,ebony)
    cyl(0,-.956,.163,.113,.096,nickel,'z',.036)
def keys():
    for i in [-1,1]:
        ring(0,1.55,.05+i*.042,.789,.047,chrome)
    for clr,shade,x,y,z,theta in [(nickel,steel,-.65,1.08,-.17,-.855),(brass,'956226',-.04,.766,.035,-.204)]:
        before=set(bpy.data.objects)
        sh=[(.214,-.91),(-.214,-.91),(-.214,-1.34),(-.16,-1.39),(-.16,-2.87),(-.065,-3),(.062,-3),(.18,-2.85),(.065,-2.7),(.125,-2.59),(.066,-2.47),(.158,-2.36),(.157,-2.23),(.073,-2.112),(.16,-1.979),(.102,-1.873),(.16,-1.81),(.16,-1.41),(.214,-1.36)]
        shaft=rows([[(a,b,h) for a,b in sh] for h in [-.055,.055]],clr)
        for f in shaft.data.polygons:f.use_smooth=False
        bev=shaft.modifiers.new('cut','BEVEL')
        bev.width=.019;bev.segments=3;bev.harden_normals=True
        slab(-.069,-2.04,.055,.048,1.785,.012,.016,shade)
        slab(-.032,-2.04,.06,.027,1.74,.02,.012,clr)
        slab(0,-.46,0,1.133,1.36,.143,.35 if theta<-.5 else .55,clr)
        for p in [-1,1]:
            slab(p*.272,-.51,.072,.045,.484,.012,.018,shade)
            slab(p*.235,-.51,.076,.025,.495,.017,.01,clr)
        ring(0,-.516,.076,.17,.022,clr,1.25)
        text('K',0,-.51,.073,.315,shade,'serif')
        slab(0,0,.071,.375,.191,.014,.088,dark)
        rim(0,0,.076,.39,.216,.088,.021,clr)
        path([(0,.22,-.158),(.005,.014,-.134),(.095,-.05,.13),(.063,.25,.25),(-.051,.41,.075)],.049,chrome,True,True)
        group(before,(x,y,z),theta)
    before=set(bpy.data.objects)
    rim(0,-.19,0,.57,.675,.205,.105,chrome)
    path([(0,.16,-.141),(-.11,-.037,-.111),(-.065,.005,.185),(.082,.229,.201),(.056,.29,.07)],.052,chrome,True,True)
    slab(0,-1.76,0,1.63,2.8,.5,.53,carbon)
    slab(0,-1.76,.123,1.613,2.795,.38,.511,nickel)
    slab(0,-1.76,.215,1.445,2.69,.355,.45,ebony)
    slab(0,-1.64,.391,1.237,2.06,.09,.319,dark)
    for i in range(3):
        v=-1.01-i*.615
        slab(0,v,.442,1.088,.56,.104,.158,rubber)
        if i<2:
            path([(-.098,v+.035,.501),(-.098,v+.153,.501),(-.023,v+.193,.501),(.086,v+.16,.501),(.11,v+(.115 if i else .025),.501)],.024,snow,False,True)
            tag(0,v-.065,.496,.313,.2,snow)
            cyl(0,v-.052,.507,.039,.009,ebony)
            tag(0,v-.091,.507,.023,.056,ebony)
        else:
            path([(-.173,v-.094,.505),(.173,v-.094,.505),(0,v+.139,.505)],.026,red,True)
    tag(0,-2.831,.392,.344,.057,orange)
    group(before,(.501,.916,.08),.407)

def belt():
    dark_leather=mat('6C321A',.49,0,.11,.41)
    wax=mat('4A2216',.39,0,.17,.15)
    thread='DE9354'
    edges=list(rect(.166,1.425,.029,6))
    def point(i,u,v):
        t=(i-800)/800
        a=-pi/2+t*11*pi;r=2.14+1.108*t
        if i>800:return ((i-800)*.05,-2.14-u,-v)
        return ((r+u)*cos(a),(r+u)*sin(a),-v)
    coil=rows([[point(j,u,v) for u,v in edges] for j in range(810)],dark_leather)
    coil.data.materials.append(wax)
    for i,pl in enumerate(coil.data.polygons):
        if abs(edges[i%len(edges)][0])<.069:pl.material_index=1
    for side in [-1,1]:
        line=[point(i,.083,side*.625) for i in range(620,810)]
        path(line,.021,wax)
        stitch([point(i,.103,side*.625) for i in range(620,810)],.014,thread,.112,.63)
        path([point(i,.083,side*.58) for i in range(620,810)],.006,wax)
    before=set(bpy.data.objects)
    # Raised keeper, rivet and folded end of the strap.
    rim(-.306,0,.055,.32,1.45,.095,.063,wax)
    slab(-.306,0,.157,.323,1.51,.118,.106,dark_leather)
    for side in [-1,1]:
        tag(-.306+side*.105,0,.217,.015,1.369,wax)
        slab(.454,side*.391,.022,.41,.633,.272,.109,dark_leather)
        cyl(.098,side*.435,.091,.083,.058,brass,b=.021)
        cyl(.098,side*.435,.121,.029,.009,wax)
    rim(1.193,0,.042,1.267,1.743,.286,.101,brass)
    cyl(1.827,0,.042,.113,.913,brass,along='y',b=.026)
    path([(.545,0,-.063),(.48,0,.031),(.526,0,.139),(.799,0,.165),(1.411,0,.101),(1.76,0,.199),(1.946,0,.163)],.064,brass,False,True)
    for ob in set(bpy.data.objects)-before:
        ob.matrix_world=Matrix.Translation((0,-2.14,0))@Matrix.Rotation(pi/2,4,'X')@ob.matrix_basis

catalog={'dell':laptop,
         'mb':lambda:laptop(True),
         'reader':reader,
         'bank':bank,
         'dongle':dongle,
         'stick':stick,
         'ether':ether,
         'cord':lambda:cord('cord'),
         'lead':lambda:cord('lead'),
         'wire':lambda:cord('wire'),
         'wired':wired,
         'rotring':lambda:pen('rotring'),
         'pencil':lambda:pen('pencil'),
         'gs':lambda:pen('gs'),
         'spray':bottle,
         'carton':carton,
         'wipes':wipes,
         'pouch':pouch,
         'bose':bose,
         'casio':casio,
         'beam':beam,
         'badge':badge,
         'keys':keys,
         'belt':belt}
for name in args[1:] or catalog:
    for ob in list(set(bpy.data.objects)-studio):bpy.data.objects.remove(ob,do_unlink=True)
    catalog[name]()
    # Look down at the label with a long lens. Fit the geometry exactly.
    tilt=radians(53 if name=='belt' else 14 if name not in ['cord','wire','lead','wired'] else 8)
    unit=Euler((tilt,radians(-4),0)).to_matrix()
    cam.rotation_euler=unit.to_euler()
    bpy.context.view_layer.update()
    deps=bpy.context.evaluated_depsgraph_get()
    lo=[1e6]*3;hi=[-1e6]*3
    for ob in set(bpy.data.objects)-studio:
        o=ob.evaluated_get(deps)
        data=o.to_mesh()
        if not data:continue
        matrix=unit.transposed().to_4x4()@o.matrix_world
        for v in data.vertices:
            q=matrix@v.co
            for j in (0,1,2):lo[j]=min(lo[j],q[j]);hi[j]=max(hi[j],q[j])
        o.to_mesh_clear()
    cam.location=unit@((Vector(lo)+Vector(hi))/2+Vector((0,0,15)))
    w,h=hi[0]-lo[0],hi[1]-lo[1];size=int(os.environ.get('EDC_SIZE',580))
    f=(size-6)/max(w,h);cam.data.ortho_scale=size/f
    scene.render.resolution_x=round(w*f)+6
    scene.render.resolution_y=round(h*f)+6
    scene.render.filepath=os.path.join(out,'gear-'+name+'.webp')
    bpy.ops.render.render(write_still=True)


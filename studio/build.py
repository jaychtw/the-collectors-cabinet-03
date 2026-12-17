"""Blender camera studies. Units are illustrative mm. +Z up, front faces -Y."""
import bpy as b, math, json, zlib, base64, struct, sys
from math import sin,cos,pi,radians as rad
from mathutils import Matrix,Vector
from pathlib import Path
from collections import defaultdict
out=Path(__file__).resolve().parent
editing='--export-only' in sys.argv
if not editing:b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
pal={}
def mat(name,color,metal,rough):
 m=b.data.materials.new(name); m.use_nodes=True
 rgb=tuple(int(color[i:i+2],16)/255 for i in (0,2,4))
 c=tuple(((v+.055)/1.055)**2.4 for v in rgb)+(1,)
 bs=m.node_tree.nodes['Principled BSDF'].inputs
 bs['Base Color'].default_value=c;bs['Metallic'].default_value=metal;bs['Roughness'].default_value=rough
 m.diffuse_color=c;pal[name]=(color,metal,rough)
for spec in [] if editing else [('Chrome','d5d3ca',.87,.23),('Steel','999d9e',.84,.31),('Satin','d2d2ce',.68,.38),('Body','202226',.39,.34),('Ebony','131416',.22,.38),('Grip','1e2022',.03,.61),('Leather','242423',.06,.58),('Black','090a0b',.06,.52),('Glass','25475a',.54,.105),('Violet','39224a',.44,.16),('Brass','c99752',.73,.27),('Red','de3921',.1,.32),('Ivory','edead7',.07,.5),('Amber','ffb12b',.12,.4),('Green','48be91',.1,.45),('Film','603823',.25,.46)]:mat(*spec)
C='Chrome';S='Satin';D='Body';E='Ebony';B='Black';L='Leather';G='Grip';I='Ivory';R='Red';T='Steel'
cache={};parts={};meta={};raw=bytearray();manifest=[]
def obj(name,data,loc,parent):
 o=b.data.objects.new(name,data);col.objects.link(o);o.parent=parent
 o.location=Vector(loc)-(Vector(parts[parent]) if parent else Vector((0,0,0)))
 return o
def part(key,loc=(0,0,0),parent='body'):
 p=obj(key,None,loc,groups.get(parent));p['control']=key;p.empty_display_type='PLAIN_AXES';p.empty_display_size=3
 groups[key]=p;parts[p]=loc;meta[key]=[loc,parent if key!='body' else None]
def mesh(name,vs,fs,pos,m,p='body',bev=0,rot=(0,0,0),smooth=False):
 key=(tuple(vs),m,bev,name)
 if key not in cache:
  me=b.data.meshes.new(name);me.from_pydata(vs,[],fs);me.materials.append(b.data.materials[m]);me.update()
  if smooth:
   for poly in me.polygons:poly.use_smooth=True
  cache[key]=me
 o=obj(name,cache[key],pos,groups[p]);o.rotation_euler=rot
 if bev:
  mod=o.modifiers.new('Machined lip','BEVEL');mod.width=bev;mod.segments=3;mod.harden_normals=True
  mod=o.modifiers.new('Weighted flats','WEIGHTED_NORMAL');mod.keep_sharp=True
 return o
def box(x,y,z,w,d,h,m,p='body',be=.32,rot=(0,0,0),name='Plate'):
 vs=[(i*w/2,j*d/2,k*h/2) for k in (-1,1) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 return mesh(name,vs,[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],(x,y,z),m,p,min(be,w*.47,d*.47,h*.47),rot)
def cyl(x,y,z,r,h,m,p='body',axis='z',be=.14,n=48,teeth=0,inner=0):
 if teeth:n=teeth*2
 vs=[];fs=[]
 for a,t in [(r,-h/2),(r,h/2)]+([(inner,h/2),(inner,-h/2)] if inner else []):
  for i in range(n):
   q=a-(min(.45,r*.042) if teeth and i%2 and a==r else 0);vs.append((q*cos(2*pi*i/n),q*sin(2*pi*i/n),t))
 for j in range(4 if inner else 1):
  for i in range(n):
   k=(i+1)%n;u=j*n;v=((j+1)%4)*n;fs.append((u+i,u+k,v+k,v+i))
 if not inner:fs+=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]
 return mesh('Knurl' if teeth else 'Collar' if inner else 'Turned',vs,fs,(x,y,z),m,p,0 if teeth else min(be,h*.42),{'z':(0,0,0),'f':(pi/2,0,0),'x':(0,pi/2,0)}[axis])
def f(x,y,z,r,d,m,p='body',**kw):return cyl(x,y,z,r,d,m,p,'f',**kw)
def txt(s,x,y,z,h,m=I,p='body',side='f',ang=0,bold=False):
 cu=b.data.curves.new('Engraving','FONT');cu.body=s;cu.align_x='CENTER';cu.align_y='CENTER';cu.size=h;cu.resolution_u=3;cu.offset=.018*h if bold else 0
 if bold:cu.shear=.14
 cu.materials.append(b.data.materials[m]);o=obj('Mark '+s,cu,(x,y,z),groups[p])
 rot={'f':(pi/2,0,0),'b':(pi/2,0,pi),'t':(0,0,0),'x':(pi/2,0,pi/2)}[side]
 from mathutils import Euler
 o.rotation_euler=(Euler(rot).to_matrix()@Matrix.Rotation(ang,3,'Z')).to_euler()
def screw(x,y,z,axis='z',p='body',m=C):
 cyl(x,y,z,1.35,.45,m,p,axis,n=20)
 if axis=='z':box(x,y,z+.24,1.9,.28,.06,B,p,0,(0,0,x))
 else:box(x,y-.24,z,1.9,.06,.28,B,p,0,(0,x,0))
def ellipse(x,y,z,w,d,h,m,p='body'):
 n=48;vs=[(w*.5*cos(i*2*pi/n),d*.5*sin(i*2*pi/n),v*h/2)for v in [-1,1] for i in range(n)]
 mesh('Radius',vs,[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]+[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))],(x,y,z),m,p,.4)
def dial(x,y,z,r,h,key,values,metal=D,ink=I):
 part(key,(x,y,z));cyl(x,y,z,r,h,metal,key,teeth=60);cyl(x,y,z+h/2,r-.5,.5,metal,key)
 for j,s in enumerate(values):
  a=2*pi*j/len(values)
  txt(s,x+sin(a)*r*.72,y+cos(a)*r*.72,z+h/2+.31,r*.19,R if s=='250' else ink,key,'t',-a)
 box(x,y+r+1,z-h/2,.55,2,.6,R)
def prism(finish,canon):
 # sloping prism cap
 vs=[]
 for y,w,h in [(-27,24,45),(-21,24,51),(7,21,51),(18,17,42)]:
  vs.extend([(-w,y,26),(-w,y,35),(-10,y,h),(10,y,h),(w,y,35),(w,y,26)])
 fs=[tuple(reversed(range(6))),tuple(range(18,24))]
 for j in range(3):
  for i in range(6):
   k=j*6;u=(i+1)%6;fs.append((k+i,k+u,k+u+6,k+i+6))
 mesh('Pentaprism',vs,fs,(0,0,0),finish,bev=1.3)
 box(0,-27.1,36,41,1,13,finish if not canon else E,be=.48)
 txt('Canon' if canon else 'Nikon',0,-27.68,36,10.6,I if canon else B,bold=True)
 for i in (-1,1):screw(17*i,-27.7,36,'f')
 box(0,-5,51.3,20,21,2,B)
 for i in (-1,1):box(7.8*i,-5,52.8,4,20,2,C)
 cyl(0,-4,52.6,2,.6,'Brass')
def eye(x,y,z):
 part('finder',(x,y,z))
 for a,r,m in [(0,12,D),(2,11.5,G),(3,9,B),(3.3,7,'Glass')]:f(x,y+a,z,r,2,m,'finder')
def controls(canon=False,leica=False):
 top=32;finish=C if leica or canon else D
 dial(-35,1,top+4,10,7,'speed',speeds,finish,B if finish==C else I)
 part('iso',(-35,1,top+8));cyl(-35,1,top+8,4.6,1.3,T,'iso',teeth=36)
 txt('ISO',-35,1,top+8.75,2,B,'iso','t')
 part('wind',(-54,1,top+3))
 cyl(-54,1,top+3,8,4,finish,'wind');cyl(-54,1,top+5,6,1,C,'wind')
 box(-65,6,top+3,25,5,2.6,finish,'wind',1,(0,0,-.42))
 box(-77,11,top+3,14,7,4,G,'wind',1.6,(0,0,-.28))
 cyl(-54,1,top+5.6,4,.5,B,'wind')
 part('release',(-51,-11,top+4));cyl(-51,-11,top+2,5,3,T);cyl(-51,-11,top+5,4,4,C,'release',teeth=40)
 cyl(-51,-11,top+7,1.45,.3,B,'release')
 cyl(-64,-6,top+.4,4.6,1,C);cyl(-64,-6,top+1,3.9,.4,B)
 info['counter']=[-64,-6,top+1.3]
 part('rewind',(52,0,top+4))
 cyl(52,0,top+1,11,2,D,'rewind');cyl(52,0,top+5,10,7,finish,'rewind',teeth=64)
 cyl(52,0,top+8.5,8.8,.55,finish,'rewind')
 box(52,0,top+9.1,14,3.4,1.5,T,'rewind')
 cyl(58,0,top+10,2,2,D,'rewind')
 txt('R',52,5,top+8.87,3,I if finish==D else B,'rewind','t')
 part('latch',(51,11,32));box(51,11,33,9,5,2,D,'latch')
 if leica:
  for side in [-1,1]:
   box(side*68,-19.2,26,6,3,10,S,be=1.4)
  part('timer',(-37,-22,2))
  f(-37,-22,2,5,4,C,'timer');box(-40,-25,-6,4.4,2,22,C,'timer',.95,(0,.36,0));f(-43,-26,-15,2,1,C,'timer')
  part('frame',(35,-22,2))
  f(35,-22,2,5,4,C,'frame');box(37,-25,8,3.6,2,15,C,'frame',.95,(0,.26,0))
  for j in range(7):box(17+j*1.9,-21.6,25,.32,.2,8,T,be=0)
 if not leica:
  part('multi',(-44,9,33));box(-44,10,33,5,8,2,E,'multi');box(-44,14,34,6,3,3,D,'multi')
  part('timer',(-35,-23,2));f(-35,-23,2,5,4,C,'timer');box(-37,-26,-5,4.5,3,17,D,'timer',1,(0,.28,0));f(-39,-28,-12,1.3,.5,R,'timer')
  part('preview',(-28,-25,-11));box(-28,-25,-11,5,5,11,E,'preview')
 part('lens', (28,-25,5));f(28,-25,5,4,5,C,'lens');f(28,-28,5,2,.6,R,'lens')
 for i in [-1,1]:
  for y in [-13,13]:screw(67*i,y,32)
def filmback(w,h,y,leica=False):
 part('door',(-w/2,y,0))
 box(0,y,0,w,3,h,E,'door',1.2);box(0,y+1.6,0,w-5,1,h-5,L,'door')
 cyl(-w/2,y,0,2,h,D,'door')
 box(0,y-2,0,44,1.6,28,T,'door');box(0,y-3,0,39,1,26,B,'door')
 box(0,y+2.5,0,29,1.5,29,D,'door');box(0,y+3.4,0,23,1,22,B,'door')
 txt('FILM',0,y+4,3,3,I,'door','b');txt('35 mm',0,y+4,-3,3,I,'door','b')
 for x in [-52,52]:
  cyl(x,y-14,0,9.5,41,E);cyl(x,y-14,0,6,44,T)
 for z in [-15,15]:box(0,y-8,z,82,2,2,C)
 box(0,y-9,0,37,2,25,B)
 for z in range(-10,11,4):box(0,y-7,z,37,.5,.35,T)
 part('roll',(51,y-14,0));cyl(51,y-14,0,11,41,'Amber','roll')
 for z in [-20,20]:cyl(51,y-14,z,11.5,2,B,'roll')
 txt('400',51,y-2.9,0,6,B,'roll','b')
 for a in [-13,13]:
  cyl(51,y-14,a,11.1,2,B,'roll')
  cyl(51,y-14,a+1.5,11.1,.75,R,'roll')
 txt('135',51,y-2.9,7,3,B,'roll','b')
 part('strip',(0,y-5,0),'roll');box(0,y-5,0,92,.5,34,'Film','strip')
 for i in range(-10,11):
  for z in [-14,14]:box(i*4.2,y-4.69,z,2,.18,2,B,'strip',.03)
 if leica:
  part('plate',(0,0,-28));box(0,0,-28,144,40,5,C,'plate',2)
  cyl(51,0,-31,8,1,E,'plate')
def slr(canon=False,leica=False):
 H=51;W=144;finish=S
 box(0,-10,0,W,20,H,D,be=6)
 for j in [-1,1]:
  box(j*68,7,0,9,26,H,D,be=4)
  box(j*48,-19.5,0,46,3,46,L,be=1.45)
  box(j*71,0,0,2.4,31,45,L,be=1.1)
  cyl(j*74,0,18,3,6,C,axis='x')
  f(j*76,0,18,4,2,C,inner=2.8)
 box(0,0,26,W+1,40,12,finish,be=4)
 if not leica:box(0,0,-26,W+1,40,5,finish,be=2.4)
 for x in [-63,63]:screw(x,-21,17,'f')
 if leica:
  for x,w in [(50,23),(23,12),(-38,9)]:
   box(x,-20,25,w,2,11,C);box(x,-21,25,w-2,1,9,'Glass' if x!=23 else I)
  txt('Leica',6,-21,26,5,B,bold=True);txt('Leica',1,-1,32.2,10,B,'body','t',.22,True);txt('ERNST LEITZ WETZLAR',0,-12,32.3,2.7,B,'body','t');txt('M3',-15,-21,26,4,B);eye(49,21,25)
 else:
  box(0,-21,1,51,9,56,finish if canon else D,be=3)
  if canon:
   for i in [-1,1]:
    box(34*i,-22,0,15,2,39,D,be=.9)
    for j in range(6):box(i*(29+j*2),-23.5,0,.6,1,38,T)
   box(51,-22,7,11,2,18,C);f(51,-24,7,4,3,B)
   box(-36,-22,25,39,4,10,B);txt('QL',-36,-24.1,25,5.2,I)
  prism(finish,canon);eye(0,21,33)
  txt('PELLIX' if canon else 'FM2',38,-20.25,26,5.6,B,bold=True)
  for j in [-1,1]:
   for z in [-22,21]:screw(22*j,-25.65,z,'f')
 cyl(4,0,-29,6,1,T);cyl(4,0,-29.6,3,.4,B)
 filmback(129,45,22,leica);controls(canon,leica)
def lens(y,z,r,brand,tlr=False):
 info['lens']=[y,z,r];k=r/29
 part('optics',(0,y,z))
 def ring(t,a,d,m,p='optics',**kw):f(0,y-t*k,z,a*k,d*k,m,p,n=80,**kw)
 ring(1,31,4,C);ring(4,28.5,3,T)
 part('aperture',(0,y-9*k,z),'optics')
 part('focus',(0,y-32*k,z),'optics')
 part('nose',(0,y-45*k,z),'optics')
 ring(9,27.8,8,E,'aperture',teeth=104)
 ring(10,28,5,D,'aperture')
 ring(16,27,6,D);ring(19,27.4,1.1,C)
 ring(23,27.25,7,D,'focus');ring(33,28.3,14,G,'focus',teeth=134)
 for j in [27,31,35,39]:ring(j,28.4,.48,E,'focus')
 for j in range(30):
  a=2*pi*j/30
  box(27.15*k*sin(a),y-16*k,z+27.15*k*cos(a),.24,2*k,.25,R if j==0 else I,'optics',0,(0,a,0))
 for index,(values,t,a0,p) in enumerate([(apertures,10,28.1,'aperture'),(['∞','10','5','3','2','1.5','1.2','1','0.9','0.8','0.7','0.6','0.5'],23,27.4,'focus')]):
  for j,s in enumerate(values):
   a=(j-(0 if index else 2))*(.29 if index else .34)
   cu=b.data.curves.new('Lens scale','FONT');cu.body=s;cu.align_x='CENTER';cu.align_y='CENTER';cu.size=3.15*k;cu.resolution_u=2;cu.materials.append(b.data.materials['Amber' if index==0 and j==len(values)-1 else I])
   o=obj(s,cu,(sin(a)*a0*k,y-t*k,z+cos(a)*a0*k),groups[p]);o.rotation_euler=(0,a,0)
 ring(41,27,3,E,'nose');ring(43,27.3,1,T,'nose')
 ring(45,27,3,D,'nose');ring(47,26.8,2,E,'nose',inner=25.2*k)
 ring(47,24.8,.7,B,'nose',inner=18*k)
 for i in range(4):ring(47+.12*i,19.5-.46*i,.45,D,'nose',inner=(19.22-.46*i)*k)
 ring(46.63,18,.45,'Glass','nose')
 ring(47,14,.45,B,'nose')
 for j in range(9):
  a=2*pi*j/9;pt=(8*k*sin(a),y-47.18*k,z+8*k*cos(a))
  part('iris'+str(j),pt,'nose')
  box(8*k*sin(a),pt[1]-.015*j,z+8*k*cos(a),9*k,.15,11*k,D if j%2 else E,'iris'+str(j),.04,(0,a+.22,0))
 ring(47.7,2.25,.12,B,'nose')
 info['brand']=brand
 for s,center in [(brand,0),('JAPAN   •   762418',pi)]:
  for j,ch in enumerate(s):
   if ch==' ':continue
   a=center+(j-(len(s)-1)/2)*.108
   txt(ch,22*k*sin(a),y-47.45*k,z+22*k*cos(a),3.12*k,I,'nose','f',-a)
def movie():
 # Editable poses in Blender. Browser controls use the same local axes.
 for key,axis,deg in [('wind',0 if medium else 2,350 if medium else -110),('door',0 if tlr else 2,-105 if tlr else (180 if medium else 114)),('focus',1,58),('aperture',1,-39),('timer',1,60),('hood',0,85)]:
  if key not in groups:continue
  o=groups[key]
  for fr,angle in [(1,0),(24,deg),(50,0)]:
   o.rotation_euler[axis]=rad(angle);o.keyframe_insert(data_path='rotation_euler',frame=fr)
 if 'wings' in groups:
  for fr,scale in [(1,.005),(24,1),(50,.005)]:
   groups['wings'].scale.z=scale;groups['wings'].keyframe_insert(data_path='scale',frame=fr)
 if 'plate' in groups:
  for fr,drop in [(1,0),(7,24),(43,24),(50,0)]:
   groups['plate'].location.z=-28-drop;groups['plate'].keyframe_insert(data_path='location',frame=fr)
 if medium and not tlr:
  for fr,x,y in [(1,0,44),(12,-95,89),(24,-118,89),(38,-95,89),(50,0,44)]:
   groups['door'].location=(x,y,0);groups['door'].keyframe_insert(data_path='location',frame=fr)
def pack():
 sc.frame_set(1);b.context.view_layer.update()
 graph=b.context.evaluated_depsgraph_get();batches=defaultdict(lambda:({},[]))
 lookup={v:k for k,v in groups.items()}
 for ob in col.objects:
  if ob.hide_render or ob.type not in ('MESH','FONT'):continue
  ev=ob.evaluated_get(graph);me=ev.to_mesh();me.calc_loop_triangles()
  matx=ev.parent.matrix_world.inverted()@ev.matrix_world;N=matx.to_3x3().inverted().transposed()
  vs,ix=batches[(lookup[ob.parent],me.materials[0].name)]
  for tri in me.loop_triangles:
   for v,j in zip(tri.vertices,tri.loops):
    u=matx@me.vertices[v].co;n=(N@me.corner_normals[j].vector).normalized()
    key=struct.pack('<3h3b',*[round(t*160) for t in (u.x,u.z,-u.y)],*[round(t*127) for t in (n.x,n.z,-n.y)])
    ix.append(vs.setdefault(key,len(vs)))
  ev.to_mesh_clear()
 info.update(parts=meta,batches=[],speeds=speeds,apertures=apertures)
 for (p,m),(vs,ix) in batches.items():
  info['batches'].append([p,m,len(vs),len(ix)]);raw.extend(b''.join(vs));raw.extend(struct.pack('<%dH'%len(ix),*ix))
 manifest.append(info)
 print('EXPORTED',name,len(col.objects),len(raw),flush=True)
exec((out/'medium.py').read_text())
def main():
 global col,groups,meta,info,speeds,apertures,name,medium,tlr,parts
 for idx,(name,brand) in enumerate([('Nikon FM2','NIKKOR  50mm  1:1.8'),('Canon Pellix','CANON FL  50mm  1:1.8'),('Leica M3','SUMMICRON  50mm  1:2'),('Rolleiflex 2.8F','PLANAR  80mm  1:2.8'),('Hasselblad 500C/M','PLANAR  80mm  1:2.8')]):
  if '--fm2' in sys.argv and idx:break
  tlr=idx==3;medium=idx>=3
  col=b.data.collections.new(name);sc.collection.children.link(col)
  groups={};parts={};meta={};info={'name':name};part('body')
  speeds=['1','2','4','8','15','30','60','125','250','500','1000','2000','4000'][:13 if idx==0 else 10 if medium else 11]
  apertures=(['2.8'] if medium else ['1.8' if idx<2 else '2','2.8'])+['4','5.6','8','11','16']+(['22'] if medium or idx==0 else [])
  if not medium:slr(idx==1,idx==2);lens(-21 if idx==2 else -26,-1,24 if idx==2 else 29,brand)
  else:format6(tlr);lens(-40 if tlr else -43,-25 if tlr else 0,21 if tlr else 36,brand,tlr)
  movie()
  col['camera_info']=json.dumps(dict(info,apertures=apertures,speeds=speeds,parts=meta))
  pack();groups['body'].location.x=idx*280
 data='const palette='+json.dumps(pal)+',models='+json.dumps(manifest,ensure_ascii=False)+',zipped="'+base64.b64encode(zlib.compress(raw,7)).decode()+'";'
 (out/'meshes.js').write_text(data)
 sc.frame_set(1);sc.frame_end=50;sc['palette']=json.dumps(pal)
 world=b.data.worlds.new('Daylight');world.color=(.48,.48,.48);sc.world=world
 for x,y,z,w in [(-220,-210,370,6000),(250,-90,190,3200),(0,210,290,6700)]:
  b.ops.object.light_add(type='AREA',location=(x,y,z));o=b.context.object;o.data.energy=w*120;o.data.shape='DISK';o.data.size=230;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
 b.ops.object.camera_add(location=(-148,-335,137));cam=b.context.object;cam.rotation_euler=(Vector((0,-9,7))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=70;cam.data.clip_end=3000;sc.camera=cam
 for a in b.context.screen.areas:
  if a.type=='VIEW_3D':a.spaces.active.region_3d.view_perspective='CAMERA'
 b.context.preferences.filepaths.save_version=0
 b.ops.wm.save_as_mainfile(filepath=str(out/'Cameras.blend'),compress=True)
 sc.render.engine='CYCLES';sc.cycles.samples=5;sc.render.resolution_x=960;sc.render.resolution_y=650;sc.render.image_settings.file_format='PNG';sc.render.filepath=str(out/'FM2.png')
 b.ops.render.render(write_still=True)
def export_scene():
 global sc,col,name,info,groups,meta,speeds,apertures,pal
 sc=b.context.scene;sc.frame_set(1);b.context.view_layer.update()
 pal=json.loads(sc['palette'])
 for name in ['Nikon FM2','Canon Pellix','Leica M3','Rolleiflex 2.8F','Hasselblad 500C/M']:
  col=b.data.collections[name];info=json.loads(col['camera_info'])
  meta=info['parts'];speeds=info['speeds'];apertures=info['apertures']
  groups={o['control']:o for o in col.objects if 'control' in o}
  for k,(pos,parent) in meta.items():
   if parent:meta[k][0]=list(groups[k].matrix_world.translation-groups['body'].matrix_world.translation)
  pack()
 data='const palette='+json.dumps(pal)+',models='+json.dumps(manifest,ensure_ascii=False)+',zipped="'+base64.b64encode(zlib.compress(raw,7)).decode()+'";'
 (out/'meshes.js').write_text(data)
if __name__=='__main__':
 if editing:export_scene()
 else:main()

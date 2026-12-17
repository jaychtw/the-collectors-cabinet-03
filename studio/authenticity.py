"""Run in Blender on Cameras_fixed.blend. All corrections are in camera-local coordinates."""
from pathlib import Path
import sys
sys.argv.append('--export-only')
src=Path(__file__).with_name('build.py')
ns={'__file__':str(src),'__name__':'parts'}
exec(compile(src.read_text(),str(src),'exec'),ns)
sys.argv.pop()
globals().update({k:v for k,v in ns.items() if not k.startswith('_')})
assert Path(b.data.filepath).name=='Cameras_fixed.blend'
sc.frame_set(1)
def bind(name):
 global col,groups,info,O
 col=b.data.collections[name];O=col.objects
 info=json.loads(col['camera_info'])
 groups={o['control']:o for o in O if 'control' in o}
 ns.update(col=col,groups=groups)
 refresh()
def refresh():
 b.context.view_layer.update()
 for k,o in groups.items():
  parts[o]=o.matrix_world.translation-groups['body'].matrix_world.translation
  if k!='body':info['parts'][k][0]=list(parts[o])
 col['camera_info']=json.dumps(info)
def remove(*obs):
 for o in obs:b.data.objects.remove(o,do_unlink=True)
def finish(o,m):
 o.data=o.data.copy();o.data.materials[0]=b.data.materials[m]
def outline(label,x,y,z,w,h,paths,r=.14):
 cu=b.data.curves.new(label,'CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=1
 cu.materials.append(b.data.materials[B])
 for path in paths:
  pts=list(zip(*[iter(map(float,path.split()))]*2))
  s=cu.splines.new('POLY');s.points.add(len(pts)-1);s.use_cyclic_u=True
  for pt,(u,v) in zip(s.points,pts):pt.co=(w*(u/100-.5),0,h*(.5-v/30),1)
 o=obj(label,cu,(x,y,z),groups['body'])
 b.context.view_layer.update()
 me=b.data.meshes.new_from_object(o.evaluated_get(b.context.evaluated_depsgraph_get()))
 remove(o);obj(label,me,(x,y,z),groups['body'])
def nikon(x,z):
 # Upright prism lettering. Squared terminals and a wide elliptical counter.
 def bar(a,c,u,v):
  box(x+(a+c)/2-14.5,-27.39,z+(u+v)/2-3,c-a,.2,v-u,B,be=.035,name='Nikon enamel')
 bar(0,1.24,0,6);bar(5.05,6.3,0,6)
 bar(8.2,9.55,0,4.3);bar(8.2,9.55,4.8,6);bar(11.4,12.7,0,6)
 def poly(pts):
  vs=[(a-14.5,0,u-3) for a,u in pts]
  from mathutils.geometry import tessellate_polygon
  faces=tessellate_polygon([[Vector(v) for v in vs]])
  mesh('Nikon stroke',vs,faces,(x,-27.44,z),B)
 poly([(0,6),(1.8,6),(6.3,0),(4.55,0)])
 poly([(12.4,2),(15.05,4.3),(16.78,4.3),(14.14,2.28),(16.95,0),(15.1,0),(13.25,1.59),(12.4,.9)])
 ring=f(x+5.56,-27.39,z-.81,2.24,.2,B,inner=1.42,be=.03);ring.scale.x=1.29
 bar(23.95,25.28,0,4.3)
 poly([(25,3.5),(25.9,4.14),(26.65,4.39),(27.55,4.34),(28.3,4.02),(28.8,3.48),(29,2.76),(29,0),(27.65,0),(27.65,2.54),(27.5,3.06),(27.17,3.39),(26.68,3.49),(26,3.36),(25.56,3),(25.18,2.35)])
def face(name,dx,dz):
 bind(name)
 # Move the prism, eyepiece, release and optics as assemblies, preserving the pivots.
 for o in list(O):
  if o.parent!=groups['body'] or o.type!='MESH':continue
  x,y,z=o.location
  if o.name.startswith('Pentaprism') or o.name in ['Plate.012','Plate.160'] or z>48:
   o.location+=Vector((dx,0,dz))
  elif z>=31.9:
   o.location.z+=dz
   if -60<x<-30:o.location.x+=8
  elif o.dimensions.x>140 and z>20:remove(o)
  elif o.active_material.name in [L,D] and o.dimensions.z>=44 and abs(z)<.1:
   extra=dz-(5 if o.active_material.name==L else 0)
   o.dimensions.z+=extra;o.location.z+=extra/2
   if o.active_material.name==L and y<-15:
    o.scale.x*=(46+(dx if x<0 else -dx))/46;o.location.x+=dx/2
  elif abs(x)>=73 and z==18:remove(o)
  elif abs(x)>62 and y<-20 and abs(z-17)<1:remove(o)
 for k in ['speed','iso','release','wind','rewind','multi','latch','finder']:
  groups[k].location+=Vector((dx if k=='finder' else 8 if k in ('wind','speed','iso','release','multi') else 0,0,dz))
 info['counter'][2]+=dz
 groups['optics'].location+=Vector((dx,0,3));info['lens'][1]+=3
 groups['lens'].location=(dx+37,-25,5)
 groups['preview'].location=(dx-35,-25,13)
 groups['timer'].location=(-30,-24,-11)
 for k in ['timer','lens','preview']:remove(*groups[k].children)
 for o in list(O):
  if o.parent==groups['body'] and o.location.y<-25 and abs(abs(o.location.x)-22)<.1:remove(o)
  elif o.parent==groups['body'] and o.type=='FONT' and o.data.body in ('FM2','Nikon','Canon','QL','PELLIX'):remove(o)
 refresh()
 box(0,10,22+(dz-2)/2,142,20,dz-1,D,be=2,name='Upper back')
 box(0,0,25.6+dz,145,41.6,13.2,S,be=2.4,name='Continuous top cover')
 for j in [-1,1]:
  x=j*69
  f(x,-20,22+dz,3.5,6,C);f(x,-23,22+dz,3.1,2,T,inner=1.7);f(x,-23.2,22+dz,1.7,.4,B)
 f(dx+37,-24,5,4.6,5,C,'lens');f(dx+37,-27,5,3.62,2,B,'lens')
 box(dx-35,-25,13,6.2,7,6.8,E,'preview',1)
 for j in range(-2,3):box(dx-35+j,-28.6,13,.45,.4,5.8,D,'preview',.12)
 # Widen the optical assembly radially without changing the helicoid travel.
 k=1.15
 for o in groups['optics'].children_recursive:
  if o.type=='EMPTY':
   o.location.x*=k;o.location.z*=k
  else:o.matrix_basis=Matrix.Diagonal((k,1,k,1)) @ o.matrix_basis
 info['lens'][2]*=k
 refresh()
def rim(strings):
 remove(*(o for o in groups['nose'].children if o.type=='FONT'))
 x,y,z=parts[groups['nose']]
 for s,ang in strings:
  for j,ch in enumerate(s):
   a=rad(ang)+(j-(len(s)-1)/2)*.105
   if ch!=' ':txt(ch,x+25.3*sin(a),y-2.46,z+25.3*cos(a),3.75,I,'nose','f',-a)
face('Nikon FM2',11,10)
remove(O['Plate.011'])
box(11,-21,7,59,9,66,S,be=3.7,name='Mount casting')
for n in ['Knurl.003','Turned.037','Turned.038','Turned.030','Turned.031']:finish(O[n],E)
finish(O['Mark R'],I)
outline('FM2 outline',-45.5,-20.88,34.8,16.3,4.85,[
 '0 0 26 0 26 10 21 10 20 5 10 5 10 13 15 13 15 10 18 10 18 20 15 20 15 17 10 17 10 26 14 26 14 30 0 30 0 26 4 26 4 4 0 4',
 '30 0 44 0 50 19 56 0 70 0 70 4 66 4 66 26 70 26 70 30 56 30 56 26 60 26 60 7 53 30 47 30 40 7 40 26 44 26 44 30 30 30 30 26 34 26 34 4 30 4',
 '75 11 75 4 76 1 79 0 96 0 99 1 100 4 100 14 99 17 96 18 84 21 82 22 82 26 94 26 94 24 100 24 100 30 75 30 75 21 76 18 79 16 92 13 93 12 93 5 92 4 83 4 82 5 82 11'])
nikon(11,44.5)
box(11,-27.5,39.9,42,1,1,S,be=.25,name='Prism lip')
for r,y,d,m in [(4.8,-21,2,E),(4.34,-22,2,C),(3.58,-23,.6,T),(2.92,-23.3,.5,B),(1.7,-23.6,.5,C),(.9,-24,.5,B)]:f(54,y,32.5,r,d,m)
box(-33,-25,-3,6,5,15,E,'timer',1.8)
box(-33,-27.6,-2,1.4,.45,7.7,I,'timer',.21)
f(-30,-25,-11,5.6,6,E,'timer');f(-30,-28,-11,3.5,.6,L,'timer')
rim([('NIKKOR',-119),('50mm',-70),('1:1.8',-33),('Nikon',124)])
face('Canon Pellix',13,9)
remove(*(O['Plate.%03d'%j] for j in range(143,160)),O['Turned.068'])
box(13,-21,6,52,9,65,S,be=2.6,name='Pellix mount')
# Outline capitals cut specifically for the low, wide PELLIX panel.
P='0 0 12 0 14 3 14 14 12 17 6 17 6 26 9 26 9 30 0 30 0 26 2 26 2 4 0 4'
A='17 0 32 0 32 9 29 9 29 4 23 4 23 13 28 13 28 17 23 17 23 26 29 26 29 21 32 21 32 30 17 30 17 26 19 26 19 4 17 4'
ell='35 0 44 0 44 4 41 4 41 26 47 26 47 20 50 20 50 30 35 30 35 26 37 26 37 4 35 4'
ell2=' '.join(str(int(v)+(18 if i%2==0 else 0)) for i,v in enumerate(ell.split()))
outline('PELLIX outline',13,-27.39,43,32,4.35,[P,'6 4 10 4 10 13 6 13',A,ell,ell2,
 '71 0 80 0 80 4 77 4 77 26 80 26 80 30 71 30 71 26 73 26 73 4 71 4',
 '82 0 90 0 90 4 89 4 92 11 95 4 94 4 94 0 100 0 100 4 99 4 94 15 99 26 100 26 100 30 93 30 93 26 95 26 91 19 88 26 89 26 89 30 82 30 82 26 84 26 89 15 84 4 82 4'],.12)
txt('Canon',-37,-20.88,34,8.5,B)
o=O['Mark Canon']
# Convert the serif lettering to geometry. No font dependencies in the saved scene.
font=Path('/System/Library/Fonts/Supplemental/Times New Roman Bold.ttf')
if font.is_file():o.data.font=b.data.fonts.load(str(font))
o.data.resolution_u=8
b.context.view_layer.update()
o.scale.x=25/o.dimensions.x;o.scale.y=5.7/o.dimensions.y
b.context.view_layer.update()
me=b.data.meshes.new_from_object(o.evaluated_get(b.context.evaluated_depsgraph_get()))
mark=obj('Canon insignia',me,tuple(o.location),groups['body']);mark.matrix_basis=o.matrix_basis.copy();remove(o)
box(-53,-22,20,12,2,5.8,C,be=.8);box(-53,-23,20,11,.6,4.8,B);txt('QL',-53,-23.4,20,5,I)
groups['timer'].location.z=2;refresh()
f(-30,-24,2,10,5,C,'timer');f(-30,-27,2,8.6,1,D,'timer');f(-30,-28,2,6,1,S,'timer')
for m,w,y in [(C,10,-26),(L,8,-27.6)]:box(-30,y,17,w,2.8,15,m,'timer',1)
rim([('SUPER-CANOMATIC LENS R',-84),('50mm',2),('1:1.8',32),('Canon Camera Co.',110)])
bind('Leica M3')
# Plain M3 face, engraving on top. Recessed optics with stepped metal frames.
remove(O['Mark Leica'],O['Mark M3'],*(O['Plate.%03d'%j] for j in [*range(290,296),*range(364,371)]))
box(0,-19.65,21.7,137,5.2,20,S,be=1.8)
for o in list(O):
 if o.parent==groups['body'] and o.active_material and o.active_material.name==L and o.location.y<-15:
  o.dimensions.z=35;o.location.z=-6;o.scale.x*=(46+(8 if o.location.x<0 else -8))/46;o.location.x+=4
for x,z,w,h,m in [(-28,24,13,9,'Glass'),(21,23,21,16,T),(49,23,25,18,'Glass')]:
 for i,mat in enumerate([C,E,S,m]):box(x,-21.6-i*.51,z,w-i*1.55,1,h-i*1.45,mat,be=.46)
 if x==21:
  for j in range(-9,10):box(x+j*.8,-23.7,z,.22,.1,11,C,be=.03)
f(49,-23.8,23,4.5,.4,B);f(49,-24,23,3.9,.35,'Glass')
txt('M3',-19,1,32.3,4,B,'body','t')
groups['optics'].location.x=8;groups['lens'].location.x=-23
groups['timer'].location.z=-5;groups['timer'].rotation_euler.y=0
remove(*groups['timer'].children,*groups['frame'].children,*groups['lens'].children)
refresh()
for key in ['timer','frame','lens']:
 x,y,z=parts[groups[key]]
 f(x,-24,z,6,4,C,key);f(x,-26,z,4.8,.9,S,key)
 if key!='lens':
  box(x,-26,z+7,6,2,14,S,key,.95);f(x,-26,z+14,3,2,C,key);f(x,-27,z+14,2,.5,T,key)
 else:box(x,-27,z,1,1,7,E,key)
for o in groups['focus'].children+groups['nose'].children:
 if o.type=='MESH' and o.active_material.name in [G,D] and o.dimensions.x>40:finish(o,S)
bind('Rolleiflex 2.8F')
for n in ['Plate.439','Plate.440','Mark ROLLEIFLEX.001']:O[n].location.y-=10
o=O['Mark ROLLEIFLEX.001'];o.location.z+=2;o.data.shear=0;o.data.offset=0;o.data.space_character=1.25
box(0,-51.6,49,59,1.3,4.5,C,be=.45)
for j in range(-9,10):f(j*2.7,-52.4,49.2-.014*j*j,1.16,1,E,n=18)
for j in [-1,1]:f(j*29,-52.5,49,1.7,1,B);f(j*29,-53,49,1.1,.5,T)
for p in ['speed','apWheel']:
 x,y,z=parts[groups[p]]
 remove(*(o for o in groups[p].children if o.type=='FONT'))
 f(x,-57,z,4.4,1,S,p);f(x,-57.6,z,3,.5,B,p)
for n in ['Turned.204','Turned.205','Turned.206','Turned.207']:remove(O[n])
bind('Hasselblad 500C/M')
# The name is on the hood deck, above the lens.
remove(O['Mark HASSELBLAD.001'])
txt('HASSELBLAD',0,-41.94,45,4.4,I)
o=next(o for o in O if o.type=='FONT' and o.data.body=='HASSELBLAD' and o.parent==groups['body'])
o.data.space_character=1.65
box(0,-41.2,45,65,1.3,7,E,be=.6)
for j in [-1,1]:
 f(j*41,-41,-39,5,5,C);f(j*41,-44,-39,3,2,B);f(j*41,-45,-39,1.5,1,T)
refresh()
sc.frame_set(1)
exec((out/'fm2_lever.py').read_text())
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(out/'Cameras.blend'),compress=True)

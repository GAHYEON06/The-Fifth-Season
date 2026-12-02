"""Prepare compact, self-contained CC0 Poly Haven glTF data for offline browser play.
Dependencies: Python 3, numpy, Pillow. Run from any working directory.
Blender connected collapse retains UV seams and surface topology; source files remain untouched.
"""
import base64,io,json,hashlib,subprocess,os
from pathlib import Path
import numpy as np
from PIL import Image
WORK=Path(__file__).resolve().parents[2]
OUT=WORK/'web/assets';OUT.mkdir(parents=True,exist_ok=True)
SOURCES={'tree':('polyhaven/tree_small_02/tree_small_02_Grove.gltf',1800),'fir':('polyhaven/fir_sapling/fir_sapling_Grove.gltf',1000),'rock':('polyhaven/rock_moss_set_01/rock_moss_set_01_2k.gltf',350),'lantern':('realism/props/Lantern_01/Lantern_01_joined.gltf',1800)}
manifest=[]; models={}
# Blender collapse decimation preserves connected surfaces, split normals and UV seams.
BLENDER=Path(os.environ.get('BLENDER',r'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe'))
if BLENDER.exists():
 script=OUT/'optimize_geometry.py'
 script.write_text("""import bpy,json,sys
from pathlib import Path
work=Path(sys.argv[sys.argv.index('--')+1]);out=work/'web/assets'
sources=json.loads(sys.argv[-1])
for key,(relative,budget) in sources.items():
 target=out/f'optimized_{key}.gltf'
 if target.exists():continue
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=str(work/relative))
 for obj in list(bpy.context.scene.objects):
  if obj.type!='MESH':continue
  bpy.context.view_layer.objects.active=obj;obj.select_set(True)
  triangles=sum(len(p.vertices)-2 for p in obj.data.polygons)
  if key!='lantern' and triangles>budget:
   mod=obj.modifiers.new('Connected UV-preserving collapse','DECIMATE');mod.ratio=min(1,budget/triangles);mod.use_collapse_triangulate=True
   bpy.ops.object.modifier_apply(modifier=mod.name)
  obj.select_set(False)
 bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLTF_SEPARATE',export_image_format='AUTO',export_materials='EXPORT',export_normals=True,export_texcoords=True)
""",encoding='utf-8')
 optimized_budgets={k:(v[0],{'tree':5000,'fir':3500,'rock':600,'lantern':100000}[k]) for k,v in SOURCES.items()}
 subprocess.run([str(BLENDER),'--background','--python',str(script),'--',str(WORK),json.dumps(optimized_budgets)],check=True,stdout=subprocess.DEVNULL)
for key,(relative,budget) in SOURCES.items():
 p=OUT/f'optimized_{key}.gltf';d=json.loads(p.read_text());buffers=[]
 for b in d['buffers']:
  u=b['uri'];buffers.append(base64.b64decode(u.split(',')[1]) if u.startswith('data:') else (p.parent/u).read_bytes())
 oldacc=d['accessors'];oldviews=d['bufferViews'];views=[];acc=[];blob=bytearray();total=0
 def read(i):
  a=oldacc[i];v=oldviews[a['bufferView']];dtype={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']];n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];off=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',np.dtype(dtype).itemsize*n)
  return np.ndarray((a['count'],n),dtype=dtype,buffer=buffers[v['buffer']],offset=off,strides=(stride,np.dtype(dtype).itemsize)).copy()
 def write(array,typ,component):
  while len(blob)%4:blob.append(0)
  start=len(blob);blob.extend(array.tobytes());views.append({'buffer':0,'byteOffset':start,'byteLength':len(blob)-start});a={'bufferView':len(views)-1,'componentType':component,'count':len(array),'type':typ}
  if typ=='VEC3':a.update(min=array.min(axis=0).tolist(),max=array.max(axis=0).tolist())
  acc.append(a);return len(acc)-1
 prims=[a for m in d['meshes'] for a in m['primitives']];share=max(80,budget//len(prims))
 for primitive in prims:
  tri=read(primitive['indices']).reshape(-1,3);unique,inverse=np.unique(tri,return_inverse=True);primitive['indices']=write(inverse.astype('<u4').reshape(-1,1),'SCALAR',5125);total+=len(tri)
  for semantic,index in list(primitive['attributes'].items()):
   a=oldacc[index];primitive['attributes'][semantic]=write(read(index)[unique].astype('<f4'),a['type'],5126)
 d['accessors']=acc;d['bufferViews']=views;d['buffers']=[{'byteLength':len(blob),'uri':'data:application/octet-stream;base64,'+base64.b64encode(blob).decode()}]
 for image in d.get('images',[]):
  u=image['uri'];raw=base64.b64decode(u.split(',')[1]) if u.startswith('data:') else (p.parent/u).read_bytes();im=Image.open(io.BytesIO(raw));im.thumbnail((512,512));b=io.BytesIO()
  leaf=('leaves_diff' in image.get('name','') or 'twigs_diff' in image.get('name','') or 'leaves_diff' in u or 'twigs_diff' in u)
  if leaf and key in ('tree','fir'):
   alpha=Image.open(OUT/('tree_small_02_alpha.png' if key=='tree' else 'fir_sapling_alpha.png')).convert('L').resize(im.size)
   im=im.convert('RGBA');im.putalpha(alpha);im.save(b,'PNG',optimize=True);mime='image/png'
  else:
   im.convert('RGB').save(b,'JPEG',quality=86);mime='image/jpeg'
  image['uri']='data:'+mime+';base64,'+base64.b64encode(b.getvalue()).decode();image['mimeType']=mime
 for material in d.get('materials',[]):
  if any(v in material.get('name','').lower() for v in ['leaves','twigs']):material['alphaMode']='MASK';material['alphaCutoff']=.42;material['doubleSided']=True
 models[key]=d;manifest.append({'id':key,'source':relative,'license':'CC0-1.0','source_url':'https://polyhaven.com/a/'+{'tree':'tree_small_02','fir':'fir_sapling','rock':'rock_moss_set_01','lantern':'Lantern_01'}[key],'triangles':total})
(OUT/'model-data.js').write_text('export const models='+json.dumps(models,separators=(',',':'))+';\n',encoding='utf-8')
manifest.append({'embedded_module_bytes':(OUT/'model-data.js').stat().st_size,'note':'Original scanned models, Blender UV-preserving collapse; original lantern topology; 512px JPEG/PNG alpha; no external runtime URLs.'})
# Original forest ground photographic albedo, compact embedded texture.
p=WORK/'polyhaven/forest_ground_04/forest_ground_04_diff_2k.jpg';im=Image.open(p).convert('RGB');im.thumbnail((512,512));a=np.asarray(im).astype(float);l=a.mean(axis=2);a[:,:,0]=l*.77;a[:,:,1]=l*1.12+17;a[:,:,2]=l*.64+9;im=Image.fromarray(np.clip(a,0,255).astype('uint8'));b=io.BytesIO();im.save(b,'JPEG',quality=82)
(OUT/'ground-data.js').write_text('export const groundURL="data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()+'";')
for item in manifest:
 if 'id' not in item:continue
 assetid={'tree':'tree_small_02','fir':'fir_sapling','rock':'rock_moss_set_01','lantern':'Lantern_01'}[item['id']]
 metadata_path=WORK/f'polyhaven/{assetid}.json'
 if metadata_path.exists():item['authors']=json.loads(metadata_path.read_text()).get('authors',{})
 else:item['authors']=json.loads((WORK/'realism/props/manifest.json').read_text())[assetid].get('authors',{})
 item['source_sha256']=hashlib.sha256((WORK/item['source']).read_bytes()).hexdigest()
 item['asset_id']=assetid
manifest.append({'asset_id':'forest_ground_04','license':'CC0-1.0','source_url':'https://polyhaven.com/a/forest_ground_04','authors':json.loads((WORK/'polyhaven/forest_ground_04.json').read_text()).get('authors',{}),'source_sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'usage':'512px photographic ground albedo, moss-green color grading'})
manifest.append({'outputs':[{ 'file':f.name,'bytes':f.stat().st_size,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()} for f in [OUT/'model-data.js',OUT/'ground-data.js']]})
(OUT/'environment-manifest.json').write_text(json.dumps(manifest,indent=2));print(json.dumps(manifest,indent=2))

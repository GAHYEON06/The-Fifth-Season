import bpy,json,sys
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

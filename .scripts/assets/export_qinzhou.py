"""后台运行 blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P 本脚本 -- 模型目录 [贴图目录] [--container-only]."""
import sys
from pathlib import Path

import bpy

if not bpy.app.background:
    raise RuntimeError("Run Blender in background mode")

args = sys.argv[sys.argv.index("--") + 1:]
container_only = "--container-only" in args
if container_only:
    args.remove("--container-only")
source = Path(args[0])
textures = Path(args[1]) if len(args) > 1 else source / "resources"
target = Path(__file__).resolve().parents[2] / "public" / "models" / "qinzhou"
target.mkdir(parents=True, exist_ok=True)


def export_model(keyword, name, roots):
    path, = source.glob(f"*{keyword}*.blend")
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False)
    # 只导出合并后的设备树, 排除建模时保留的参考盒, 未合并的部件和重复吊具.
    scene = bpy.context.scene
    objects = []
    for key in roots:
        root = scene.objects[key]
        objects.extend([root, *root.children_recursive])
    for obj in list(scene.objects):
        if obj not in objects:
            bpy.data.objects.remove(obj, do_unlink=True)

    # 源文件的合并材质有空图片路径. 从配套资源目录读取颜色图, 保留模型自身 UV.
    # 20 尺和 40 尺箱的 UV 都使用 512 图集. 同名不带 512 的贴图布局不同, 不能混用.
    filename = "Container_BaseColor512.png" if name == "container" else name.upper() + "_BaseColor.png"
    image = bpy.data.images.load(str(textures / filename))
    mat = bpy.data.materials.new(name + "_Web")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    shader = next(node for node in nodes if node.type == "BSDF_PRINCIPLED")
    shader.inputs["Roughness"].default_value = 0.78
    color = nodes.new("ShaderNodeTexImage")
    color.image = image
    mat.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    for obj in objects:
        obj.hide_viewport = False
        obj.hide_set(False)
        if obj.type == 'MESH':
            obj.data.materials.clear()
            obj.data.materials.append(mat)
    if name == "container":
        scene.objects[roots[0]].name = "Box20"
        scene.objects[roots[1]].name = "Box40"
    result = bpy.ops.export_scene.gltf(
        filepath=str(target / (name + ".glb")), export_format='GLB',
        use_active_scene=True, export_apply=True, export_yup=True,
        export_cameras=False, export_lights=False, export_animations=False,
    )
    if 'FINISHED' not in result:
        raise RuntimeError(name)


if not container_only:
    export_model("IGV", "igv", ["IGV"])
    export_model("场桥", "yc", ["YC"])
    export_model("岸桥", "qc", ["QC"])
export_model("集装箱", "container", ["20尺集装箱", "40尺集装箱"])

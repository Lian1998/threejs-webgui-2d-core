import * as THREE from "three";
import { applyContainerShader, containerPaint } from "./containerMaterial";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

export function requiredNode(root: THREE.Object3D, name: string) {
  const node = root.getObjectByName(name);
  if (!node) throw new Error("GLB 缺少节点 " + name);
  return node;
}

// 所有同类设备共享几何和贴图. 卸载时按对象身份释放一次, 包括加载到一半退出的情况.
export class PortAssets {
  private roots: THREE.Group[] = [];
  private cargoMaterials = new Map<THREE.Color, THREE.MeshStandardMaterial>();
  private loader = new GLTFLoader();
  igv: THREE.Group;
  yc: THREE.Group;
  qc: THREE.Group;
  containers: THREE.Group;

  private async load(url: string) {
    const { scene } = await this.loader.loadAsync(url);
    this.roots.push(scene);
    return scene;
  }

  async init() {
    const results = await Promise.allSettled([this.load("/models/qinzhou/igv.glb"), this.load("/models/qinzhou/yc.glb"), this.load("/models/qinzhou/qc.glb"), this.load("/models/qinzhou/container.glb")]);
    const scenes = results.map((result) => {
      if (result.status === "rejected") throw result.reason;
      return result.value;
    });
    [this.igv, this.yc, this.qc, this.containers] = scenes;
    requiredNode(this.igv, "IGV_body");
    requiredNode(this.yc, "YC_MT");
    requiredNode(this.qc, "QC_MT");
    requiredNode(this.qc, "QC_PT");
    // 把箱体几何归一到以底面中心为原点的单位盒. 设备和堆场共用同一份 UV 与顶点.
    for (const name of ["Box20", "Box40"]) {
      const box = requiredNode(this.containers, name) as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
      applyContainerShader(box.material);
      const geometry = box.geometry;
      geometry.computeBoundingBox();
      const bounds = geometry.boundingBox!;
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      geometry.translate(-center.x, -bounds.min.y, -center.z);
      geometry.scale(1 / size.x, 1 / size.y, 1 / size.z);
    }
  }

  box(long: boolean) {
    return requiredNode(this.containers, long ? "Box40" : "Box20") as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  }

  // 两种箱长使用同一张图集. 同色设备箱共享一份材质, 不为每个吊具复制贴图.
  cargoMaterial(slot: string) {
    const paint = containerPaint(slot);
    let material = this.cargoMaterials.get(paint);
    if (!material) {
      material = this.box(false).material.clone();
      material.color.copy(paint);
      // Three.js 克隆材质时不会复制 onBeforeCompile.
      applyContainerShader(material);
      this.cargoMaterials.set(paint, material);
    }
    return material;
  }

  dispose() {
    const materials = new Set(this.cargoMaterials.values());
    this.cargoMaterials.clear();
    const textures = new Set<THREE.Texture>();
    const geometries = new Set<THREE.BufferGeometry>();
    for (const root of this.roots)
      root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        geometries.add(obj.geometry);
        for (const material of [obj.material].flat()) materials.add(material);
      });
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) {
      if (material.map) textures.add(material.map);
      material.dispose();
    }
    for (const texture of textures) {
      texture.dispose();
      texture.image?.close?.();
    }
    this.roots.length = 0;
  }
}

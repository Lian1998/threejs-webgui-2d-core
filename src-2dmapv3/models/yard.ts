import * as THREE from "three";
import { containerPaint } from "./containerMaterial";
import { watchStacks, type Stack } from "../layers/yard/yardContainers";
import type { PortAssets } from "./assets";

// 每个堆场按箱长分别合批. 相机在码头时, Three.js 可直接裁掉视野外的整场箱体.
class YardBlock {
  readonly stacks = new Map<string, Stack>();
  private short?: THREE.InstancedMesh;
  private long?: THREE.InstancedMesh;

  constructor(
    private scene: THREE.Scene,
    private assets: PortAssets,
  ) {}

  private reserve(batch: THREE.InstancedMesh | undefined, count: number, long: boolean) {
    if (count === 0) {
      if (batch) batch.count = 0;
      return batch;
    }
    if (batch && batch.instanceMatrix.count >= count) return batch;
    batch?.removeFromParent();
    batch?.dispose();
    const source = this.assets.box(long);
    const mesh = new THREE.InstancedMesh(source.geometry, source.material, THREE.MathUtils.ceilPowerOfTwo(count));
    this.scene.add(mesh);
    return mesh;
  }

  rebuild() {
    let short = 0,
      long = 0;
    for (const stack of this.stacks.values()) {
      if (stack.length > 7) long += stack.tierCount;
      else short += stack.tierCount;
    }
    this.short = this.reserve(this.short, short, false);
    this.long = this.reserve(this.long, long, true);
    if (this.short) this.short.count = 0;
    if (this.long) this.long.count = 0;
    const matrix = new THREE.Matrix4();
    const rotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
    const position = new THREE.Vector3();
    const size = new THREE.Vector3();
    for (const [id, stack] of this.stacks) {
      const batch = stack.length > 7 ? this.long : this.short;
      if (!batch) continue;
      size.set(stack.length, 2.59, 2.44);
      for (let tier = 0; tier < stack.tierCount; tier++) {
        position.set(stack.x, tier * 2.6, -stack.y);
        const index = batch.count++;
        batch.setMatrixAt(index, matrix.compose(position, rotation, size));
        batch.setColorAt(index, containerPaint(id, tier));
      }
    }
    for (const batch of [this.short, this.long]) {
      if (!batch?.count) continue;
      batch.instanceMatrix.needsUpdate = true;
      batch.instanceColor!.needsUpdate = true;
      batch.computeBoundingSphere();
    }
  }

  dispose() {
    this.short?.removeFromParent();
    this.short?.dispose();
    this.long?.removeFromParent();
    this.long?.dispose();
  }
}

export class YardModels {
  private blocks = new Map<string, YardBlock>();
  private dirty = new Set<YardBlock>();
  private unsubscribe: () => void;

  constructor(scene: THREE.Scene, assets: PortAssets, invalidate: () => void) {
    this.unsubscribe = watchStacks((id, stack) => {
      const name = stack?.blockNo ?? id.split("_")[0];
      let block = this.blocks.get(name);
      if (!block) {
        if (!stack) return;
        block = new YardBlock(scene, assets);
        this.blocks.set(name, block);
      }
      if (stack) block.stacks.set(id, stack);
      else block.stacks.delete(id);
      this.dirty.add(block);
      invalidate();
    });
  }

  // 同一帧收到多个箱位变化时, 每个受影响的堆场只更新一次.
  flush() {
    for (const block of this.dirty) block.rebuild();
    this.dirty.clear();
  }

  dispose() {
    this.unsubscribe();
    for (const block of this.blocks.values()) block.dispose();
    this.blocks.clear();
    this.dirty.clear();
  }
}

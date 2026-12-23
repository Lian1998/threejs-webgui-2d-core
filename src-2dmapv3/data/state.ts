import type { Vec2 } from "@core/index";
import { projected } from "../coordinates";
import { bays } from "./layout";

// 网络只写入业务状态. 视图可以随时接入, 首次同步使用最新值, 无需重新订阅.
export class State<T extends object> {
  private listeners = new Set<(value: Readonly<T>, changed: Readonly<Partial<T>>) => void>();
  constructor(public readonly value: T) {}

  set(patch: Partial<T>) {
    Object.assign(this.value, patch);
    for (const draw of this.listeners) draw(this.value, patch);
  }

  watch(draw: (value: Readonly<T>, changed: Readonly<Partial<T>>) => void) {
    this.listeners.add(draw);
    draw(this.value, this.value);
    return () => this.listeners.delete(draw);
  }
}

export interface Cargo {
  containerSize?: string | number;
  moveKind?: string;
  doorDirection?: string;
  containerId?: string;
}

export interface Device {
  x: number;
  y: number;
  status: string;
  alerts: Record<string, string>;
}
export interface Route {
  points: Vec2[];
  currentIndex: number;
}
export interface Igv extends Device {
  route?: Route;
  locks?: Vec2[][];
  rotation: number;
  energy: number;
  charging: boolean;
  front?: Cargo;
  rear?: Cargo;
}
export interface Yc extends Device {
  trolley: number;
  cargo?: Cargo;
}
export interface Qc extends Device {
  main: number;
  portal: number;
  twin: boolean;
  cargo: Record<string, Cargo>;
  cycle?: string;
  exception?: boolean;
  manualSince?: number;
}
export interface StackMessage {
  blockNo: string;
  bayNo: string;
  rowNo: string;
  tierCount: number;
  unitSizeCode: string;
}

export interface Stack extends StackMessage {
  x: number;
  y: number;
  length: number;
}

// 将堆场总览报文中的贝位和列号换算为箱位中心坐标及箱长.
function projectStack(stack: StackMessage): Stack | undefined {
  const bay = bays.get(stack.blockNo + "_" + stack.bayNo);
  const row = Number(stack.rowNo);
  if (!bay || bay.bayNo === "000" || !Number.isSafeInteger(row) || row < 1) return;
  // 奇偶堆场首列偏移不同, 每列宽 2.44m, 间隔 0.4m.
  const pad = Number(stack.blockNo.slice(1)) % 2 ? 2.4 : 3.2;
  const [x, y] = projected(bay.gposX + pad + (row - 1) * 2.84, bay.gposY);
  return { ...stack, x, y, length: Number(stack.unitSizeCode) >= 40 ? 12.12 : 6.06 };
}

export class PortState {
  readonly igvs = new Map<string, State<Igv>>();
  readonly ycs = new Map<string, State<Yc>>();
  readonly qcs = new Map<string, State<Qc>>();
  readonly stacks = new Map<string, Stack>();
  private stackListeners = new Set<(id: string, stack?: Stack) => void>();

  // 堆场推送是增量, 单个箱位变化无需遍历全场.
  setStack(stack: StackMessage) {
    const id = [stack.blockNo, stack.bayNo, stack.rowNo].join("_");
    const tierCount = Number(stack.tierCount);
    if (!Number.isSafeInteger(tierCount) || tierCount < 0) return;
    const previous = this.stacks.get(id);
    if (previous && previous.tierCount === tierCount && previous.unitSizeCode === stack.unitSizeCode) return;
    if (tierCount > 0) {
      const projectedStack = projectStack({ ...stack, tierCount });
      if (!projectedStack) return;
      this.stacks.set(id, projectedStack);
    } else this.stacks.delete(id);
    for (const draw of this.stackListeners) draw(id, this.stacks.get(id));
  }

  clearStacks() {
    for (const id of this.stacks.keys()) for (const draw of this.stackListeners) draw(id);
    this.stacks.clear();
  }

  watchStacks(draw: (id: string, stack?: Stack) => void) {
    this.stackListeners.add(draw);
    this.stacks.forEach((stack, id) => draw(id, stack));
    return () => this.stackListeners.delete(draw);
  }
}

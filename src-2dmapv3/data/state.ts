// 每台设备只保存自己的显示数据. 按需加载的三维模型接入时先绘制当前值.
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
}

export interface Device {
  x: number;
  y: number;
  status: string;
  alerts: Record<string, string>;
}
export interface Igv extends Device {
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

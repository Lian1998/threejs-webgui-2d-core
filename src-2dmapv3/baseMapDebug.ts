import type { LineDash, LineHandle, PolygonHandle, Viewer2D } from "@core/index";
import type { LayerHandle } from "@core/layers/LayerManager";
import { DebugGUIManager } from "@core/dev/gui/DebugGUIManager";
import { DebugRegistry } from "@core/dev/gui/DebugRegistry";
import { DebugField } from "@core/dev/gui/metadata";

interface LineStyle {
  width: number;
  dash?: LineDash;
  handles: LineHandle[];
}

export type BaseMapLayer = { layer: LayerHandle; color: string } & ({ line: LineStyle; polygon?: never } | { polygon: PolygonHandle; line?: never });

/** 调试一次修改整个底图层的样式, 目录中只登记业务图层. */
class LayerDebugTarget {
  constructor(private readonly style: BaseMapLayer) {}

  @DebugField({ kind: "number", name: "opacity", min: 0, max: 1, step: 0.01 })
  get opacity() {
    return this.style.layer.getOptions().opacity ?? 1;
  }
  set opacity(value: number) {
    this.style.layer.update({ opacity: value });
  }

  @DebugField({ kind: "color", name: "color" })
  get color() {
    return this.style.color;
  }
  set color(value: string) {
    if (this.style.polygon) this.style.polygon.setFill(value);
    else this.style.line.handles.forEach((line) => line.setColor(value));
    this.style.color = value;
  }
}

class LineDebugTarget extends LayerDebugTarget {
  constructor(
    style: BaseMapLayer,
    protected readonly lines: LineStyle,
  ) {
    super(style);
  }

  @DebugField({ kind: "number", name: "line width", min: 0, max: 64, step: 0.1 })
  get width() {
    return this.lines.width;
  }
  set width(value: number) {
    this.lines.handles.forEach((line) => line.setWidth(value));
    this.lines.width = value;
  }
}

class DashedLineDebugTarget extends LineDebugTarget {
  private enabled = true;

  constructor(
    style: BaseMapLayer,
    lines: LineStyle,
    private dash: LineDash,
  ) {
    super(style, lines);
  }

  @DebugField({ kind: "boolean", name: "dash" })
  get dashed() {
    return this.enabled;
  }
  set dashed(value: boolean) {
    this.enabled = value;
    this.applyDash();
  }

  @DebugField({ kind: "vec2", name: "dash length / gap", min: 0, max: 128, step: 0.1 })
  get dashSize(): readonly [number, number] {
    return [this.dash.length, this.dash.gap];
  }
  set dashSize([length, gap]: readonly [number, number]) {
    this.dash = { ...this.dash, length, gap };
    this.applyDash();
  }

  private applyDash(): void {
    this.lines.handles.forEach((line) => line.update({ dash: this.enabled ? this.dash : null }));
  }
}

export function mountBaseMapDebug(viewer: Viewer2D, layers: readonly BaseMapLayer[]): void {
  if (!layers.length) return;
  const registry = new DebugRegistry();
  for (const style of layers) {
    const { layer, line } = style;
    const target = line?.dash ? new DashedLineDebugTarget(style, line, line.dash) : line ? new LineDebugTarget(style, line) : new LayerDebugTarget(style);
    registry.register({ debugId: layer.id, label: layer.id, target });
  }
  const manager = new DebugGUIManager(registry, { title: "WebGUI 2D Debug" });
  manager.gui.close();
  viewer.onDispose(() => {
    manager.destroy();
    registry.dispose();
  });
}

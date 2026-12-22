import GUI, { type Controller } from "three/addons/libs/lil-gui.module.min.js";
import { DebugRegistry } from "./DebugRegistry";
import { getDebugFields, isDebugEnabled, type DebugFieldMetadata } from "./metadata";

export interface DebugGUIOptions {
  container?: HTMLElement;
  title?: string;
  onError?: (error: unknown) => void;
}

/** 记录一个调试字段和面板控件的对应关系. 例如虚线长度和间隔是一个 vec2 字段, 需要两个滑块. */
interface Binding {
  field: DebugFieldMetadata;
  model: Record<string, any>;
  properties: string[];
  controllers: Controller[];
}

/**
 * 调试面板只展示当前选中的对象. 注册表提供可选对象, @DebugField 标出可调的属性.
 * 例如拖动线宽滑块时, 面板先改自己的临时值, 再通过目标对象的 setter 更新线条.
 * 这样控件不用直接修改 getOptions() 返回的只读数据.
 */
export class DebugGUIManager {
  readonly gui: GUI;
  private readonly selectorModel = { search: "", instance: "" };
  private selector: Controller;
  private folder?: GUI;
  // 下拉框会先改变 instance 再触发回调. 单独记住当前面板的 ID, 才知道是否需要重建控件.
  private displayedId = "";
  private readonly bindings: Binding[] = [];
  private readonly unregister: () => void;
  private readonly errorElement: HTMLDivElement;
  private disposed = false;

  constructor(
    private readonly registry: DebugRegistry,
    private readonly options: DebugGUIOptions = {},
  ) {
    if (!isDebugEnabled()) throw new Error("Debug GUI is disabled in this build");
    this.gui = new GUI({ title: options.title ?? "图元调试", container: options.container, width: 340 });
    this.gui
      .add(this.selectorModel, "search")
      .name("搜索 ID/设备")
      .onChange(() => this.refreshChoices());
    this.selector = this.gui
      .add(this.selectorModel, "instance", { 未选择: "" })
      .name("实例")
      .onChange((value) => this.show(String(value)));
    this.errorElement = document.createElement("div");
    this.errorElement.style.cssText = "color:#ff8f8f;white-space:pre-wrap;padding:5px;font-size:11px";
    this.gui.domElement.append(this.errorElement);
    // 图层可能异步加入或移除. 当前对象被移除时, 一并清空它的编辑区.
    this.unregister = registry.onChange(() => {
      this.refreshChoices();
      if (this.selectorModel.instance && !registry.get(this.selectorModel.instance)) this.show(undefined);
    });
    this.refreshChoices();
  }

  get selectedId(): string | undefined {
    return this.selectorModel.instance || undefined;
  }

  /** 选择调试对象. 重选同一对象时只同步值, 保留已展开的分组. 传 undefined 清空选择. */
  show(id: string | undefined): void {
    if (this.disposed) return;
    const inspectable = id ? this.registry.get(id) : undefined;
    const nextId = inspectable?.debugId ?? "";
    if (this.displayedId === nextId && this.folder) {
      this.refresh();
      return;
    }
    this.folder?.destroy();
    this.folder = undefined;
    this.bindings.length = 0;
    this.selectorModel.instance = nextId;
    this.displayedId = nextId;
    this.errorElement.textContent = "";
    this.refreshChoices();
    if (!inspectable) return;
    this.folder = this.gui.addFolder(inspectable.label);
    // 同名分组只建一次. 没有指定分组的字段直接放在当前对象下.
    const folders = new Map<string, GUI>();
    for (const [index, field] of getDebugFields(inspectable.target).entries()) {
      const parent = field.folder
        ? (folders.get(field.folder) ??
          (() => {
            const value = this.folder!.addFolder(field.folder!);
            folders.set(field.folder!, value);
            return value;
          })())
        : this.folder;
      // 控件绑定临时对象上的键. 字段显示名可以重复, 也可以与代码中的属性名不同.
      const key = `field${index}`,
        model: Record<string, any> = {};
      // 优先使用字段自定义的读写方式, 否则直接访问目标对象的属性.
      const read = () => (field.read ? field.read(inspectable.target) : inspectable.target[field.property]);
      const write = (value: unknown) => {
        try {
          if (!this.registry.get(inspectable.debugId)) return;
          if (field.write) field.write(inspectable.target, value);
          else inspectable.target[field.property] = value;
          // 修改一个值可能影响其他字段. 成功后重新读取所有值, 失败时也要还原控件显示.
          this.errorElement.textContent = "";
          this.refresh();
        } catch (error) {
          this.report(error);
          this.refresh();
        }
      };
      try {
        // 操作按钮只在点击时执行, 没有需要持续同步的值.
        if (field.kind === "action") {
          model[key] = () => {
            try {
              if (field.write) field.write(inspectable.target, undefined);
              else (read() as (...args: never[]) => void).call(inspectable.target);
              this.refresh();
            } catch (error) {
              this.report(error);
            }
          };
          parent.add(model, key).name(field.name ?? String(field.property));
          continue;
        }
        const value = read();
        const controllers: Controller[] = [];
        const properties = field.kind === "vec2" ? ["x", "y"] : [key];
        if (field.kind === "vec2") {
          // 任一滑块变化都提交完整的一对值, 避免只改 x 时丢掉 y.
          const pair = value as readonly number[];
          model.x = pair[0];
          model.y = pair[1];
          const vectorFolder = parent.addFolder(field.name ?? String(field.property));
          for (const property of properties) controllers.push(vectorFolder.add(model, property, field.min, field.max, field.step).onChange(() => write([model.x, model.y])));
        } else {
          model[key] = value;
          let controller: Controller;
          if (field.kind === "color") controller = parent.addColor(model, key);
          else if (field.kind === "select") controller = parent.add(model, key, [...(field.choices ?? [])]);
          else if (field.kind === "number") controller = parent.add(model, key, field.min, field.max, field.step);
          else controller = parent.add(model, key);
          controllers.push(controller.name(field.name ?? String(field.property)).onChange(write));
        }
        if (field.readOnly) controllers.forEach((controller) => controller.disable());
        this.bindings.push({ field, model, properties, controllers });
      } catch (error) {
        this.report(error);
      }
    }
    this.folder.open();
  }

  /** 从目标对象读取最新值. updateDisplay 只刷新显示, 不会再次触发写入回调. */
  refresh(): void {
    if (this.disposed) return;
    const inspectable = this.registry.get(this.selectorModel.instance);
    if (!inspectable) return;
    for (const binding of this.bindings) {
      try {
        const value = binding.field.read ? binding.field.read(inspectable.target) : inspectable.target[binding.field.property];
        if (binding.field.kind === "vec2") {
          binding.model.x = (value as readonly number[])[0];
          binding.model.y = (value as readonly number[])[1];
        } else binding.model[binding.properties[0]] = value;
        binding.controllers.forEach((controller) => controller.updateDisplay());
      } catch (error) {
        this.report(error);
      }
    }
  }

  /** 先停止监听注册表, 避免面板销毁后仍响应对象增删. */
  destroy(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.unregister();
    this.bindings.length = 0;
    this.folder = undefined;
    this.gui.destroy();
    this.errorElement.remove();
  }
  dispose(): void {
    this.destroy();
  }

  private refreshChoices(): void {
    if (this.disposed) return;
    const matches = this.registry.list(this.selectorModel.search);
    // 设备很多时限制下拉项数量. 即使搜索条件改变, 也保留当前正在编辑的对象.
    const values = [...matches.slice(0, 500)];
    const selected = this.registry.get(this.selectorModel.instance);
    if (selected && !values.includes(selected)) values.push(selected);
    const choices: Record<string, string> = { 未选择: "" };
    for (const value of values) choices[`${value.debugId} [${value.label}]`] = value.debugId;
    // lil-gui.options 会替换控制器并丢失回调, 必须重新绑定, 保持搜索框之后的位置.
    this.selector = this.selector.options(choices).onChange((value) => this.show(String(value)));
    this.gui.controllers[0]?.domElement.after(this.selector.domElement);
    this.selector.updateDisplay();
  }
  private report(error: unknown): void {
    this.errorElement.textContent = error instanceof Error ? error.message : String(error);
    try {
      this.options.onError?.(error);
    } catch (reportError) {
      console.error(reportError);
    }
  }
}

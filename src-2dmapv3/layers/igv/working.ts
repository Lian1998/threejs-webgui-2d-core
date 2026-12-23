import type { Viewer, TextPrimitive } from "@core/index";
import type { SocketioSubModule } from "@/classes/SocketioHelper";
import { colorPalette } from "@/themes/ColorPaletteManager";
import { projected } from "../../coordinates";
import { yards } from "../../data/layout";
import { Layer, Order } from "../../enums";
import { MAP_FONT } from "../../mapLabels";

interface Work {
  load: string[];
  dsch: string[];
  yard: string[];
}
export function addWorkingInfo(viewer: Viewer, socket: SocketioSubModule) {
  viewer.layers.add({ id: Layer.IgvWork, order: Order.IgvWork });
  const labels = new Map<string, TextPrimitive>();
  const assignments = new Map<string, Work>();
  let selected: string;
  const highlight = (target?: string) => {
    const work = assignments.get(target);
    const ids = new Set([...(work?.load ?? []), ...(work?.yard ?? []), ...(work?.dsch ?? [])]);
    for (const entity of viewer.entities.list()) entity.getPart("workPin")?.setVisible(ids.has(entity.id));
  };
  socket.registerListener<{ name: string; value?: Work }[]>("DF.AhtRequirement", (items) => {
    if (!items?.length) {
      for (const label of labels.values()) label.dispose();
      assignments.clear();
      labels.clear();
      selected = undefined;
      highlight();
      return;
    }
    for (const { name, value } of items) {
      const old = labels.get(name);
      const load = value?.load?.length ?? 0,
        dsch = value?.dsch?.length ?? 0,
        move = value?.yard?.length ?? 0;
      if (!value || !(load + dsch + move)) {
        assignments.delete(name);
        old?.dispose();
        labels.delete(name);
        if (selected === name) {
          selected = undefined;
          highlight();
        }
        continue;
      }
      assignments.set(name, value);
      if (selected === name) highlight(name);
      const yard = yards.get(name);
      const qc = viewer.entities.get(name);
      const text = yard ? `装 ${load} 卸 ${dsch} 移 ${move}` : `装 ${load} 卸 ${dsch}`;
      if (old) {
        old.setText(text);
        continue;
      }
      const normal = colorPalette.color("LABEL.WORKINGIGVS.DEFAULT.TEXT_BACKGROUND");
      const background = { color: normal.hex, opacity: normal.opacity, radius: 0.3 };
      const active = colorPalette.color("LABEL.WORKINGIGVS.DEFAULT.TEXT_BACKGROUND_SELECTED");
      let label: TextPrimitive;
      if (yard) {
        const position = projected((yard.xMin + yard.xMax) / 2 + 3, yard.yMax - (name === "B01" ? 60 : 35));
        label = viewer.primitives.addText({
          layer: Layer.IgvWork,
          font: MAP_FONT,
          fontSize: 2.7,
          text,
          background,
          color: colorPalette.color("LABEL.WORKINGIGVS.YARD.TEXT").hex,
          transform: { position },
        });
      } else if (qc) {
        label = viewer.primitives.addText({
          layer: Layer.IgvWork,
          font: MAP_FONT,
          fontSize: 2.7,
          text,
          background,
          color: colorPalette.color("LABEL.WORKINGIGVS.QC.TEXT").hex,
          transform: { position: [0, 7] },
        });
        qc.addPart("work", label);
      } else continue;
      label.on("pointerenter", () => {
        highlight(name);
        label.update({ fontSize: 3.1 });
      });
      label.on("pointerleave", () => {
        highlight(selected);
        label.update({ fontSize: 2.7 });
      });
      label.on("select", () => {
        selected = name;
        highlight(name);
        label.update({
          background: { color: active.hex, opacity: active.opacity, radius: 0.3 },
          color: colorPalette.color("LABEL.WORKINGIGVS.DEFAULT.TEXT_SELECTED").hex,
        });
      });
      label.on("deselect", () => {
        if (selected === name) selected = undefined;
        highlight(selected);
        label.update({
          background,
          color: colorPalette.color(yard ? "LABEL.WORKINGIGVS.YARD.TEXT" : "LABEL.WORKINGIGVS.QC.TEXT").hex,
        });
      });
      labels.set(name, label);
    }
  });
}

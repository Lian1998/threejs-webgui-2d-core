import earcut from "earcut";
import type { FeatureCollection, LineString } from "geojson";
import type { PolygonRings, Vec2, Viewer2D } from "@core/index";
import { baseMapStyles } from "@/inMap/baseMapStyles";
import { fromLegacyXZ } from "./coordinates";
import tinycolor2 from "tinycolor2";

export async function loadBaseMap(viewer: Viewer2D): Promise<void> {
  const layers = await Promise.all(
    baseMapStyles.map(async ({ id, color, width, dash }, order) => {
      color = tinycolor2(color).toHexString();
      const opacity = tinycolor2(color).getAlpha();
      const layer = viewer.layers.add({ id, order, pickable: false, opacity }); // opacity是设置给layer的
      try {
        const response = await fetch(`/mapshaper-qinzhou/${id}.json`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data: FeatureCollection<LineString> = await response.json();

        const paths = data.features.flatMap(({ geometry }) => (geometry?.type === "LineString" ? [geometry.coordinates.map(([x, y]) => fromLegacyXZ(x, -y))] : []));

        if (width === undefined) {
          const polygons: PolygonRings[] = [];
          // 部分标线在同一路径中含有多个相接的环. 沿用旧版的 Earcut 剖分结果,
          // 把独立三角形交给框架, 通过新框架对每个外环的严格校验.
          for (const path of paths) {
            const triangles = earcut(path.flat(), [], 2);
            for (let i = 0; i < triangles.length; i += 3) {
              const outer: readonly Vec2[] = [path[triangles[i]], path[triangles[i + 1]], path[triangles[i + 2]]];
              const [a, b, c] = outer;
              const twiceArea = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
              if (Math.abs(twiceArea) > 2e-12) polygons.push({ outer });
            }
          }
          const marks = viewer.primitives.addPolygon({ layer: id, fill: color, geometry: { type: "MultiPolygon", polygons } });
          return { layer, color, opacity, setColor: (value: string) => marks.setFill(value) };
        }

        const dashStyle = dash ? { length: dash[0], gap: dash[1], sizeMode: "world" as const } : undefined;
        const lines = paths.filter((points) => points.length > 1).map((points) => viewer.primitives.addLine({ layer: id, points, color, width, widthMode: "screen", dash: dashStyle }));

        return {
          layer,
          color,
          opacity,
          setColor: (value: string) => lines.forEach((line) => line.setColor(value)),
          line: { width, dash: dashStyle, handles: lines },
        };
      } catch (error) {
        console.error(`[BaseMap] ${id}`, error);
      }
    }),
  );

  if (__WEBGUI_DEBUG__) {
    const { mountBaseMapDebug } = await import("./baseMapDebug");

    mountBaseMapDebug(
      viewer,
      layers.filter((layer) => layer !== undefined),
    );
  }
}

declare const __WEBGUI_DEBUG__: boolean;

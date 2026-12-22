import { SVG } from "@svgdotjs/svg.js";
import { BMSMap } from "@2dmapv2/data";
import { YardMap } from "@2dmapv2/data";

// 需要加载的图片资源
const imageResources = [
  // {
  //   father: "#mtTrolley",
  //   replaced: "#mtTrolley_replaced",
  //   url: "/v2/trolley.png",
  //   svgdotjs_image: undefined,
  // },
  // {
  //   father: "#mtContainer",
  //   replaced: "#mtContainer_replaced",
  //   url: "/v2/container.png",
  //   svgdotjs_image: undefined,
  // },
  // {
  //   father: "#ptTrolley",
  //   replaced: "#ptTrolley_replaced",
  //   url: "/v2/trolley.png",
  //   svgdotjs_image: undefined,
  // },
  // {
  //   father: "#ptContainer",
  //   replaced: "#ptContainer_replaced",
  //   url: "/v2/container.png",
  //   svgdotjs_image: undefined,
  // },
];

export const initializeCraneSVGPack = async (domElement: HTMLElement, svgRawContent: string) => {
  return new Promise((resolve, reject) => {
    const draw = SVG().addTo(domElement);
    draw.svg(svgRawContent);

    let _information: Record<string, any> = {
      company: "ZPMC", // TEMIC
      isElecRight: true,
    };

    const onImagesLoaded = () => {
      // 岸桥轨道车
      const mt = draw.find("#MtPosMovement")[0];

      // mt
      const mtRopes = draw.find("#MhRope")[0];
      const mtTrolley = draw.find("#MhPosMovement")[0];
      const mtContainer = draw.find("#MainSprLock")[0];
      const trolleyLeg = draw.find("#trolley_leg")[0];
      const trolleyLegReverse = draw.find("#trolley_leg-reverse")[0];

      const pp = (1165 - 258) / 37.0; // 比例尺(svg单位/m)

      /** 主小车横坐标设置 */
      const setMtPositionX = (movement: number) => {
        const { company, isElecRight, yardItem } = _information;
        const base = 1165; // 右腿
        let axisX = base;
        if (company === "TEMIC") {
          axisX = base - (movement + 4) * pp - 30; // 30是svg错位偏移量
        }
        //
        else if (company === "ZPMC" && !isElecRight) {
          axisX = base + (movement - 40.85) * pp - 30;
        }
        //
        else if (company === "ZPMC" && isElecRight) {
          axisX = base - (movement + 4) * pp - 30;
        }
        mt.x(axisX);
      };

      const groundBaseY = 865; // 地面Y坐标
      const trolleyHeight = 90;

      /** 主小车纵坐标设置 */
      const setMtPositionY = (movement: number) => {
        const { company, isElecRight, yardItem } = _information;

        let axisY = groundBaseY;
        if (company === "TEMIC") {
          axisY = groundBaseY - (22.5 - movement) * pp; // 横梁往下
          mtTrolley.y(axisY);
          mtContainer.y(axisY + trolleyHeight);
        }
        //
        else if (company === "ZPMC") {
          axisY = groundBaseY - trolleyHeight - movement * pp; // 地面往上
          mtTrolley.y(axisY);
          mtContainer.y(axisY + trolleyHeight);
        }
        const ropes = mtRopes.children();
        for (let i = 0; i < ropes.length; i++) {
          const rope = ropes[i];
          const height = axisY + trolleyHeight - 250;
          rope.height(height > 0 ? height : 0);
        }
      };

      /** 主小车集装箱显示设置 */
      const setMtContainerVisiablity = (visiable: boolean) => {
        if (visiable) mtContainer.show();
        else mtContainer.hide();
      };

      /** 复位 */
      const resetStatus = (id?: string) => {
        setMtPositionX(0.0);
        setMtPositionY(0.0);
        setMtContainerVisiablity(false);
        trolleyLeg.show();
        trolleyLegReverse.hide();

        const ycItem = BMSMap.get(id as `YC${string}`);
        _information = ycItem.information;
        const { company, isElecRight, yardItem } = _information;
        console.warn("YC SVG", id, _information);

        // 电气房楼梯(集卡车道在右侧)
        if (!isElecRight) {
          trolleyLeg.hide();
          trolleyLegReverse.show();
        }
      };

      resolve({
        draw,
        setMtPositionX,
        setMtPositionY,
        setMtContainerVisiablity,
        resetStatus,
      });
    };

    let loadedImages = 0;

    // 不需要换图片
    if (imageResources.length <= 0) {
      onImagesLoaded();
    }
    // 需要换图片
    else {
      for (let i = 0; i < imageResources.length; i++) {
        const imageResourcesObject = imageResources[i];
        imageResourcesObject.svgdotjs_image = draw.image(imageResourcesObject.url).on("load", () => {
          const fatherS = draw.find(imageResourcesObject.father)[0];
          const replacedS = draw.find(imageResourcesObject.replaced)[0];
          imageResourcesObject.svgdotjs_image.addTo(fatherS);
          imageResourcesObject.svgdotjs_image.move(replacedS.x(), replacedS.y());
          replacedS.remove();

          loadedImages += 1;
          if (loadedImages === imageResources.length) {
            onImagesLoaded();
          }
        });
      }
    }
  });
};

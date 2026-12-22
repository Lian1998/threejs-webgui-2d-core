import { SVG, Tspan } from "@svgdotjs/svg.js";
import { changeContainerFillByMoveKind } from "@2dmapv2/inMap/projectUtils";
import { getSVGTextColor } from "@2dmapv2/inMap/projectUtils";
import { ContainerDataSlotType } from "@2dmapv2/onMap/InfoCards/ContainerInfoCard";

// 需要加载的图片资源
const imageResources = [
  // {
  //   father: "#container20_front",
  //   replaced: "#container20_front_replaced",
  //   url: "/v2/container20.png",
  //   svgdotjs_image: undefined,
  // },
  // {
  //   father: "#container20_behind",
  //   replaced: "#container20_behind_replaced",
  //   url: "/v2/container20.png",
  //   svgdotjs_image: undefined,
  // },
  // {
  //   father: "#container40",
  //   replaced: "#container40_replaced",
  //   url: "/v2/container4045.png",
  //   svgdotjs_image: undefined,
  // },
];

export const initializeIGVSVGPack = async (domElement: HTMLElement, svgRawContent: string) => {
  return new Promise((resolve, reject) => {
    const draw = SVG().addTo(domElement);
    draw.svg(svgRawContent);

    // let loadedImages = 0;
    // for (let i = 0; i < imageResources.length; i++) {
    //   const imageResourcesObject = imageResources[i];
    //   imageResourcesObject.svgdotjs_image = draw.image(imageResourcesObject.url).on("load", () => {
    //     const fatherS = draw.find(imageResourcesObject.father)[0];
    //     const replacedS = draw.find(imageResourcesObject.replaced)[0];
    //     // console.log(replacedS, replacedS.x(), replacedS.y());
    //     imageResourcesObject.svgdotjs_image.addTo(fatherS);
    //     imageResourcesObject.svgdotjs_image.move(replacedS.x(), replacedS.y());
    //     replacedS.remove();

    //     loadedImages += 1;
    //     if (loadedImages === imageResources.length) {
    //       onImagesLoaded();
    //     }
    // });
    // }

    const onImagesLoaded = () => {
      // 岸桥轨道车
      const container1 = draw.find("#container20_front")[0]; // 前箱(靠近车头)
      const container1_ = draw.find("#container20_front_replaced")[0]; // 前箱(靠近车头)
      const container2 = draw.find("#container20_behind")[0]; // 后箱(远离车头)
      const container2_ = draw.find("#container20_behind_replaced")[0]; // 前箱(靠近车头)
      const container3 = draw.find("#container40")[0]; // 大箱(占用两个箱位的箱)
      const container3_ = draw.find("#container40_replaced")[0]; // 前箱(靠近车头)
      const containerColorsEl = [container1_, container2_, container3_];
      const containerDoor1 = draw.find("#containerDoor1")[0];
      const containerDoor2 = draw.find("#containerDoor2")[0];
      const containerDoor3 = draw.find("#containerDoor3")[0];
      const containerDoor4 = draw.find("#containerDoor4")[0];
      const containers = [container1, container2, container3];
      const containerDoors = [containerDoor1, containerDoor2, containerDoor3, containerDoor4];

      // 箱号 箱尺寸 containerId containerSize
      // 箱起始位 箱目的位 originSlot destSlot

      const texts = [];
      const tspans: Tspan[][] = [[], [], []];
      for (let i = 0; i < 3; i++) {
        const text = draw.text((add) => {
          for (let j = 0; j < 4; j++) {
            const tspan = add.tspan("").newLine();
            tspans[i].push(tspan);
          }
        });
        texts.push(text);
      }
      texts[0].move(260, 38);
      texts[1].move(28, 38);
      texts[2].move(140, 38);
      texts[0].scale(2.2);
      texts[1].scale(2.2);
      texts[2].scale(2.2);

      /** 设置集装箱文字 */
      const setContainerDescritionText = (index: 1 | 2 | 3, dataSlot: ContainerDataSlotType = undefined) => {
        if (!dataSlot) {
          for (let j = 0; j < 4; j++) {
            tspans[index - 1][j].text("");
          }
          return;
        }
        tspans[index - 1][0].text(dataSlot["containerId"]);
        tspans[index - 1][1].text(dataSlot["containerSize"]);
        tspans[index - 1][2].text(dataSlot["originSlot"]);
        tspans[index - 1][3].text(dataSlot["destSlot"]);
        const colorString = changeContainerFillByMoveKind(undefined, dataSlot["moveKind"]);
        const containerEl = containerColorsEl[index - 1];
        if (containerEl) {
          containerColorsEl[index - 1].fill(colorString);
        }

        // 给SVG文字设置上动态颜色 让文字和集装箱两者颜色更有对比度
        const color = getSVGTextColor(colorString);
        for (let j = 0; j < 4; j++) {
          tspans[index - 1][j].fill(color);
        }
      };

      /** 隐藏所有集装箱 */
      const hideAllContainer = () => {
        container1.hide();
        container2.hide();
        container3.hide();
      };

      /** 设置 集装箱 显示, 根据字符串 */
      const setContainerMode = (mode: "Single20_Front" | "Single20_Behind" | "Double20" | "40" | "45" | "") => {
        hideAllContainer();
        if (!mode && mode != "") {
          throw new Error("IGV SVG throw an Error: invalid mode when calling setContainerMode(mode)");
        } else if (mode == "Single20_Front") {
          container1.show();
        } else if (mode == "Single20_Behind") {
          container2.show();
        } else if (mode == "Double20") {
          container1.show();
          container2.show();
        } else if (mode == "40") {
          container3.show();
        } else if (mode == "45") {
          container3.show();
        }
      };

      /** 设置集装箱的点击回调函数 */
      const registerContainerClicked = (callbackArr: [() => void, () => void, () => void]) => {
        if (callbackArr[0]) {
          container1.node.onclick = () => callbackArr[0]();
        }
        if (callbackArr[1]) {
          container2.node.onclick = () => callbackArr[1]();
        }
        if (callbackArr[2]) {
          container3.node.onclick = () => callbackArr[2]();
        }
      };

      /** 设置 集装箱 显示, 根据数组 [前, 后, 大箱] */
      const setContainerByStatus = (statusArr: [boolean, boolean, boolean]) => {
        for (let i = 0; i < statusArr.length; i++) {
          const isShow = statusArr[i];
          if (isShow) containers[i].show();
          else containers[i].hide();
        }
      };

      /** 设置集装箱 箱门方向 显示, 根据数组 [前头, 前屁, 后头, 后屁] */
      const setContainerDoorByStatus = (statusArr: [boolean, boolean, boolean, boolean]) => {
        for (let i = 0; i < statusArr.length; i++) {
          const isShow = statusArr[i];
          if (isShow) containerDoors[i].show();
          else containerDoors[i].hide();
        }
      };

      /** 复位 */
      const resetStatus = () => {
        registerContainerClicked([undefined, undefined, undefined]);
        setContainerByStatus([false, false, false]);
        setContainerDoorByStatus([false, false, false, false]);
      };

      resolve({
        draw,
        setContainerMode,
        resetStatus,
        registerContainerClicked,
        setContainerByStatus,
        setContainerDoorByStatus,

        setContainerDescritionText,
      });
    };

    onImagesLoaded();
  });
};

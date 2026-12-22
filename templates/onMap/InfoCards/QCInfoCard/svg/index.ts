import { SVG } from "@svgdotjs/svg.js";

// 需要加载的图片资源
const imageResources = [
  // 主小车(海测)
  {
    father: "#mtwsTrolley",
    replaced: "#mtwsTrolley_replaced",
    width: 20,
    height: 28,
    url: "/v2/trolley.png",
    svgdotjs_image: undefined,
  },
  {
    father: "#mtwsContainer",
    replaced: "#mtwsContainer_replaced",
    width: 20,
    height: 22,
    url: "/v2/container.png",
    svgdotjs_image: undefined,
  },

  // 主小车(陆侧)
  {
    father: "#mtlsTrolley",
    replaced: "#mtlsTrolley_replaced",
    width: 20,
    height: 28,
    url: "/v2/trolley.png",
    svgdotjs_image: undefined,
  },
  {
    father: "#mtlsContainer",
    replaced: "#mtlsContainer_replaced",
    width: 20,
    height: 22,
    url: "/v2/container.png",
    svgdotjs_image: undefined,
  },

  // 门架小车
  {
    father: "#ptTrolley",
    replaced: "#ptTrolley_replaced",
    width: 20,
    height: 28,
    url: "/v2/trolley.png",
    svgdotjs_image: undefined,
  },
  {
    father: "#ptContainer",
    replaced: "#ptContainer_replaced",
    width: 20,
    height: 22,
    url: "/v2/container.png",
    svgdotjs_image: undefined,
  },

  // 平台箱
  {
    father: "#pfwsContainer",
    replaced: "#pfwsContainer_replaced",
    width: 20,
    height: 22,
    url: "/v2/container.png",
    svgdotjs_image: undefined,
  },
  {
    father: "#pflsContainer",
    replaced: "#pflsContainer_replaced",
    width: 20,
    height: 22,
    url: "/v2/container.png",
    svgdotjs_image: undefined,
  },
];

export const initializeCraneSVGPack = async (domElement: HTMLElement, svgRawContent: string, isMTDoubleSpreader: boolean = false) => {
  const draw = SVG().addTo(domElement);
  draw.svg(svgRawContent);

  return new Promise((resolve, reject) => {
    const onImagesLoaded = () => {
      // 岸桥轨道车
      const mt = draw.find("#mtElement")[0];
      const pt = draw.find("#ptElement")[0];

      // mt
      const mtwsRopes = draw.find("#mtwsRopes")[0];
      const mtwsTrolley = draw.find("#mtwsTrolley")[0];
      const mtwsContainer = draw.find("#mtwsContainer")[0];
      const mtlsRopes = draw.find("#mtlsRopes")[0];
      const mtlsTrolley = draw.find("#mtlsTrolley")[0];
      const mtlsContainer = draw.find("#mtlsContainer")[0];

      // pt
      const ptRopes = draw.find("#ptRopes")[0];
      const ptTrolley = draw.find("#ptTrolley")[0];
      const ptContainer = draw.find("#ptContainer")[0];

      // platform
      const pfwsContainer = draw.find("#pfwsContainer")[0];
      const pflsContainer = draw.find("#pflsContainer")[0];

      const offsetX = 18.0;
      const pp = 1054.3 / 124; // 比例尺(svg单位/m)
      const ppRatioX = 1.0;
      const ppX = pp * ppRatioX;

      /** 主小车集装箱横坐标设置 */
      const setMtPositionX = (dtoX: number) => {
        const axisX = offsetX + dtoX * ppX; // -57.0
        mt.x(axisX);
      };

      /** 门架小车集装箱横坐标设置 */
      const setPtPositionX = (dtoX: number) => {
        const axisX = offsetX + dtoX * ppX; // -57.0
        pt.x(axisX);
      };

      const offsetY = -15.0;
      const groundYBase = 624.6 + offsetY; // 地面Y坐标
      const halfTrolley_Amp_Container_Height = 28; // 294 - 244
      const rail1 = 224; // 主轨道
      const rail2 = 466; // 门架轨道
      const ppY = (rail2 - rail1) / (46 - 15);

      /** 主小车集装箱纵坐标设置 */
      const setMtPositionY = (dtgY: number) => {
        const trolley_Y = groundYBase - dtgY * ppY;

        mtwsTrolley.y(trolley_Y);
        mtwsContainer.y(trolley_Y + halfTrolley_Amp_Container_Height);
        const ropes = mtwsRopes.children();
        for (let i = 0; i < ropes.length; i++) {
          const rope = ropes[i];
          const height = trolley_Y - rail1 + 5;
          rope.height(height > 0 ? height : 0);
        }

        if (isMTDoubleSpreader) {
          mtlsTrolley.y(trolley_Y);
          mtlsContainer.y(trolley_Y + halfTrolley_Amp_Container_Height);
          const ropes = mtlsRopes.children();
          for (let i = 0; i < ropes.length; i++) {
            const rope = ropes[i];
            const height = trolley_Y - rail1 + 5;
            rope.height(height > 0 ? height : 0);
          }
        }
      };

      /** 门架小车集装箱纵坐标设置 */
      const setPtPositionY = (dtgY: number) => {
        const trolley_Y = groundYBase - dtgY * ppY;
        ptTrolley.y(trolley_Y);
        ptContainer.y(trolley_Y + halfTrolley_Amp_Container_Height);

        const ropes = ptRopes.children();
        for (let i = 0; i < ropes.length; i++) {
          const rope = ropes[i];
          const height = trolley_Y - rail2 + 2;
          rope.height(height > 0 ? height : 0);
        }
      };

      /** 主小车(海侧)集装箱显示设置 */
      const setMTWSContainerVisiablity = (visiable: boolean) => {
        if (visiable) mtwsContainer.show();
        else mtwsContainer.hide();
      };
      /** 主小车(陆侧)集装箱显示设置 */
      const setMTLSContainerVisiablity = (visiable: boolean) => {
        if (visiable) mtlsContainer.show();
        else mtlsContainer.hide();
      };
      /** 门架小车集装箱显示设置 */
      const setPtContainerVisiablity = (visiable: boolean) => {
        if (visiable) ptContainer.show();
        else ptContainer.hide();
      };
      /** 集装箱平台海侧集装箱显示设置 */
      const setPFWSContainerVisiablity = (visiable: boolean) => {
        if (visiable) pfwsContainer.show();
        else pfwsContainer.hide();
      };
      /** 集装箱平台陆侧集装箱显示设置 */
      const setPFLSContainerVisiablity = (visiable: boolean) => {
        if (visiable) pflsContainer.show();
        else pflsContainer.hide();
      };

      /** 复位 */
      const resetStatus = () => {
        setMTWSContainerVisiablity(false);
        if (isMTDoubleSpreader) setMTLSContainerVisiablity(false);
        setPtContainerVisiablity(false);
        setPFWSContainerVisiablity(false);
        setPFLSContainerVisiablity(false);
        setMtPositionX(10);
        setMtPositionY(15);
        setPtPositionX(20);
        setPtPositionY(5);
      };

      resolve({
        draw,
        setMtPositionX,
        setPtPositionX,
        setMtPositionY,
        setPtPositionY,
        setMTWSContainerVisiablity,
        setMTLSContainerVisiablity,
        setPtContainerVisiablity,
        setPFWSContainerVisiablity,
        setPFLSContainerVisiablity,
        resetStatus,
      });
    };

    // 不需要换图片
    if (imageResources.length <= 0) {
      onImagesLoaded();
    }
    // 需要换图片
    else {
      let needLoad = 0;
      let loadedImages = 0;
      for (let i = 0; i < imageResources.length; i++) {
        const imageResourcesObject = imageResources[i];
        const fatherS = draw.find(imageResourcesObject.father)[0];
        if (!fatherS) continue;
        needLoad += 1;
        imageResourcesObject.svgdotjs_image = draw.image(imageResourcesObject.url);
        const newS = imageResourcesObject.svgdotjs_image;
        imageResourcesObject.svgdotjs_image.on("load", () => {
          const fatherS = draw.find(imageResourcesObject.father)[0];
          const replacedS = draw.find(imageResourcesObject.replaced)[0]; // 被替换掉的元素
          newS.addTo(fatherS);
          newS.move(replacedS.x(), replacedS.y());
          // 是否预设了图片的大小
          if (imageResourcesObject.width && imageResourcesObject.height) {
            newS.size(imageResourcesObject.width, imageResourcesObject.height);
          }
          replacedS.remove(); // 从dom中去除被替换掉的元素

          loadedImages += 1;
          if (loadedImages >= needLoad) {
            onImagesLoaded();
          }
        });
      }
    }
  });
};

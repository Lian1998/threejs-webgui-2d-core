import { Socket } from "socket.io-client";
import { Manager } from "socket.io-client";
import dayjs from "dayjs";
import { EventDispatcher } from "three";

/**
 * 生成X位随机数
 * @param digits 位数
 * @returns {number} 随机数
 */
export const generateRandomNumber = (digits: number): number => {
  const min = Math.pow(10, digits - 1); // 计算最小值
  const max = Math.pow(10, digits) - 1; // 计算最大值
  return Math.floor(Math.random() * (max - min + 1)) + min; // 生成随机数并返回
};

/**
 * 生成当前后端封装 SocketIO 的请求标识戳
 * {年4}{月2}{日2}{时2}{分2}{秒2}{毫秒3}{随机数3}
 * 此时间戳主要用于socketIO的调试
 */
export const getTimeStampForSocketReq = () => {
  // 2024-03-11 14:22:50
  // `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
  // 2023  06  26  08  43  14  192  989
  // 年    月   日  时  分  秒  毫秒 随机数(3位)
  const dayjsObject = dayjs(Date.now());
  const year = dayjsObject.year();
  const month = dayjsObject.month();
  const day = dayjsObject.day();
  const hours = dayjsObject.hour();
  const minutes = dayjsObject.minute();
  const seconds = dayjsObject.second();
  const milliseconds = dayjsObject.millisecond();
  const randomNumber = generateRandomNumber(3) + "";

  return `${year}${month}${day}${hours}${minutes}${seconds}${milliseconds}${randomNumber}`;
};

export type SocketioDispatchEvent = { type: string; detail: { response: any; itemValue: any } };

/**
 * SocketioEvent赋值
 * @param event 传递的事件对象本体
 * @param response 返回的原生报文
 * @param value itemValue
 */
const patchSocketioEventPayload = (event: SocketioDispatchEvent, response: any, itemValue: any) => {
  if (!event.detail) event.detail = { response: undefined, itemValue: undefined };
  event.detail.response = response;
  event.detail.itemValue = itemValue;
};

/**
 * Socketio封装工具主模块
 * 1. 管理socketIO实例
 * 2. 管理所有子模块<=>订阅点映射
 * 3. 监听messageReal时按订阅事件点发出对应事件
 */
export class SocketioMainModule {
  static manager = new Manager(import.meta.env.VITE_SOCKET_SERVICE, {
    autoConnect: false, // 是否自动连接
    reconnection: true, // 是否自动重新连接
    reconnectionAttempts: 3, // 重新连接尝试次数
    reconnectionDelayMax: 10000, // 重新连接延迟时间(毫秒)
    transports: ["websocket"], // 协议
  });
  static defaultOption = { autoConnect: true, autoListenMessageReal: true };

  /** 所有点位与自定义事件相关内容的映射 */
  mapping: Map<string, { event: SocketioDispatchEvent; eventTargets: SocketioSubModule[] }> = new Map();
  socket: Socket = undefined; // SocketIO Socket 是与服务器交互的基础类
  beforeDispatch: (response: any) => boolean = undefined; // 当消息从后端发送到主模块,主模块准备遍历订阅事件并分发前调用
  beforeWrapperCall: (event: SocketioDispatchEvent) => void = undefined; // (订阅事件分发时)在执行注册的监听器前执行
  afterWrapperCall: (event: SocketioDispatchEvent) => void = undefined; // (订阅事件分发时)在执行注册的监听器后执行

  constructor(option?: typeof SocketioMainModule.defaultOption) {
    const _defaultOption = JSON.parse(JSON.stringify(SocketioMainModule.defaultOption));
    const optionsMerged = Object.assign(_defaultOption, option ?? {});

    this.socket = SocketioMainModule.manager.socket("/"); // 生成连接
    this.socket.on("connect", () => console.log("Data socket connected!"));
    this.socket.on("reconnect", () => console.log("Data socket reconnect!"));
    this.socket.on("connect_error", (reason) => console.error(reason));
    this.socket.on("disconnect", (reason) => {
      console.error(reason);
      if (reason === "io client disconnect") return; // 手动调用
      window.alert("实时推送端口已断开, 请刷新页面后重试~");
      window.location.reload();
    });

    if (optionsMerged.autoConnect) this.connect();
    if (optionsMerged.autoConnect && optionsMerged.autoListenMessageReal) this.listenMessageReal();
  }

  /** 手动开启SocketIO连接 */
  connect() {
    if (!this.socket.connected) this.socket.connect();
  }

  /** 手动关闭SocketIO连接 */
  disconnect() {
    if (this.socket.connected) this.socket.disconnect();
  }

  /** 监听 messageReal 事件 */
  listenMessageReal() {
    // 收到响应订阅的消息时 找到所有订阅此点的事件, 修改其details信息, 并进行分发
    this.socket.on("messageReal", async (response: any) => {
      if (!Array.isArray(response.data)) return;
      if (this.beforeDispatch && this.beforeDispatch(response)) return; // 是否被回调阻塞

      for (let i = 0; i < response.data.length; i++) {
        const element = response.data[i];
        const itemName = element["itemName"];
        const itemValue = element["itemValue"];
        const pointMapping = this.mapping.get(itemName);
        if (!pointMapping) continue;

        patchSocketioEventPayload(pointMapping.event, response, itemValue);
        for (let j = 0; j < pointMapping.eventTargets.length; j++) {
          const socketioSubModule = pointMapping.eventTargets[j];
          socketioSubModule.dispatchEvent(pointMapping.event);
        }
      }
    });
  }

  /** 取消所有主/子模块点位与事件映射 */
  dispose() {
    // 子模块的所有事件订阅全部取消
    for (const [point, pointMapping] of this.mapping) {
      for (let i = 0; i < pointMapping.eventTargets.length; i++) {
        const socketioSubModule = pointMapping.eventTargets[i];
        const callbackWrappeds = socketioSubModule.mapping.get(point);
        if (!Array.isArray(callbackWrappeds)) continue;

        for (let j = 0; j < callbackWrappeds.length; j++) {
          const callbackWrapped = callbackWrappeds[j];
          socketioSubModule.removeEventListener(point, callbackWrapped);
        }
      }
    }

    // 子模块的事件映射全部删除回收
    for (const [, pointMapping] of this.mapping) {
      for (let i = 0; i < pointMapping.eventTargets.length; i++) {
        const socketioSubModule = pointMapping.eventTargets[i];
        socketioSubModule.mapping.clear(); // 清空指针
      }
    }

    // 子模块映射全部删除回收
    this.mapping.clear();
  }
}

type SubModuleCallback<T> = (itemValue: T, response?: any) => void; // 用户传入子模块的回调函数类型
type SubModuleCallbackWrapped = (event: SocketioDispatchEvent) => void; // 子模块内部存储的实际执行回调函数类型

/**
 * 创建一个 threejs EventDispatcher 的回调事件信息模型
 * @param type 回调事件类型字符串
 * @returns 事件信息模型
 */
const createSocketioEvent = (type: string): SocketioDispatchEvent => ({
  type,
  detail: {
    response: undefined,
    itemValue: undefined,
  },
});

/**
 * Socketio封装工具子模块
 * 1. 针对单个事件点订阅并注册回调函数
 * 2. 子模块在注销时
 *    - 清除订阅点监听回调
 *    - 遍历主模块并在无人订阅的点位上发出取消订阅
 */
class SocketioSubModule extends EventDispatcher<any> {
  scope: SocketioSubModule = undefined;
  socketioMainModule: SocketioMainModule = undefined;
  mapping: Map<string, SubModuleCallbackWrapped[]> = undefined;
  afterSubReal: (points: string[]) => boolean;

  constructor(socketioMainModule: SocketioMainModule) {
    super();
    this.scope = this;
    this.socketioMainModule = socketioMainModule;
    this.mapping = new Map();
  }

  /**
   * 注册对某个事件的监听函数
   * @param point 订阅点
   * @param callback 回调函数
   */
  registerListener<T>(point: string, callback: SubModuleCallback<T>) {
    const pointMapping = this.socketioMainModule.mapping.get(point);

    // 如果主模块没有注册过这个事件点
    if (!pointMapping) {
      this.socketioMainModule.mapping.set(point, {
        event: createSocketioEvent(point),
        eventTargets: [this.scope],
      });
    }

    // 如果主模块注册过这个事件点
    else if (!pointMapping.eventTargets.includes(this.scope)) {
      pointMapping.eventTargets.push(this.scope);
    }

    const callbackWrapped = this.generateCallBackMapper(callback);
    const eventTargets = this.mapping.get(point);
    // 如果子模块没有订阅过这个事件点
    if (!eventTargets) this.mapping.set(point, [callbackWrapped]);
    // 如果子模块订阅过这个事件点
    else eventTargets.push(callbackWrapped);

    this.addEventListener(point, callbackWrapped);
  }

  /**
   * 发出订阅事件
   * @param points 订阅点
   */
  subReal(requestId: string, ...points: string[]) {
    if (this.socketioMainModule.socket) {
      if (!points.length) return;
      if (!requestId) requestId = getTimeStampForSocketReq();
      this.socketioMainModule.socket.emit("subReal", { id: requestId, event: "subReal", data: [...points] });
    }

    if (this.afterSubReal) this.afterSubReal(points);
  }

  /** 解除子模块订阅 */
  dispose() {
    this.unsubReal(...this.mapping.keys());
  }

  /** 只释放指定点位, 保留同一子模块的其他实时订阅. */
  unsubReal(...points: string[]) {
    const needDispose: string[] = [];
    for (const point of points) {
      const callbackWrappeds = this.mapping.get(point);
      if (!callbackWrappeds) continue;
      this.mapping.delete(point);
      // 注销子模块中的回调事件表
      for (let i = 0; i < callbackWrappeds.length; i++) {
        const callbackWrapped = callbackWrappeds[i];
        this.removeEventListener(point, callbackWrapped);
      }

      // 判断是否需要发出解除订阅事件
      const pointMapping = this.socketioMainModule.mapping.get(point);
      if (!pointMapping) continue;

      // 如果当前子模块是最后一个订阅此点的子模块
      if (pointMapping.eventTargets.length === 1 && pointMapping.eventTargets.includes(this.scope)) {
        this.socketioMainModule.mapping.delete(point);
        needDispose.push(point);
      }

      // 如果当前模块并不是最后一个订阅此点的子模块
      else {
        const index = pointMapping.eventTargets.findIndex((item) => item === this.scope);
        if (index !== -1) pointMapping.eventTargets.splice(index, 1);
      }
    }

    // 发出解除订阅事件
    if (this.socketioMainModule.socket && needDispose.length) {
      this.socketioMainModule.socket.emit("unsubReal", { event: "unsubReal", data: needDispose });
    }
  }

  /**
   * 给回调函数包裹(前后钩子)提供面像切面编程能力
   * @param callback 用户输入的回调函数
   * @returns 子模块中保存的回调函数
   */
  generateCallBackMapper<T>(callback: SubModuleCallback<T>) {
    return async (event: SocketioDispatchEvent) => {
      const beforeWrapperCall = this.socketioMainModule.beforeWrapperCall; // 前置钩子
      if (beforeWrapperCall) beforeWrapperCall(event);

      const itemValue = event.detail?.itemValue;
      const response = event.detail?.response;
      callback(itemValue, response);

      const afterWrapperCall = this.socketioMainModule.afterWrapperCall; // 后置钩子
      if (afterWrapperCall) afterWrapperCall(event);
    };
  }
}

export const socketioMainModule = new SocketioMainModule();
export { SocketioSubModule };

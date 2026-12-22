declare type MapType<T> = T extends Map<infer K, infer V> ? { key: K; value: V } : never;

declare type MapTypeK<T> = T extends Map<infer K, any> ? K : never;
declare type MapTypeV<T> = T extends Map<any, infer V> ? V : never;

declare type Array4<T> = [T, T, T, T];
declare type Array2<T> = [T, T];

interface Window {}

declare type Findable = {
  title?: string;
  subject?: string; // 订阅点标记索引
  description?: string; // 描述索引
  description_i18n?: string; // 国际化之后的描述
};

declare type BaseStatusLabelItem = {
  index?: number; // 记录索引
  src: string;
  statusStr?: string;
  status: { on?: string; off: string } & Record<string, string>;
  value?: number | string; // 是否需要在图标中显示值
  actived?: boolean; // 是否显示
} & Findable;

declare type BaseInfoTableItem = {
  title: string; // 此row的标题
  value: (string | number) | (string | number)[]; // 此row的值, 可能是个数组
  isTableTitle?: boolean; // 是否为表格标题行
  isColumnCopyable?: boolean; // value是否支持快速复制
  clickEvent?: Function; // 点击事件的回调函数
} & Findable;

declare interface InfoCardReference {
  openInfoCard?: (data?: any, options?: any) => void;
  closeInfoCard?: () => void;
}

declare interface InfoCardDefaultSlot {
  onOpenInfoCard?: (data: any, options?: any) => Promise<any> | any;
  onCloseInfoCard?: () => void;
  setTitle?: () => string;
}

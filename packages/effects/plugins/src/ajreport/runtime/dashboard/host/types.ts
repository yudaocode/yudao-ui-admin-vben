/**
 * AJ 大屏运行时与宿主应用之间的调用合同。
 *
 * 运行时（查看器、设计器、渲染组件）直接复用 Vue3 源的实现，源工程里来自宿主的依赖都收敛到这里：
 * 管理端接口、匿名分享接口、路由 query、权限、提示、上传、数据集、宿主未安装的第三方库。
 * 各 Vben 应用（web-antd、web-ele 等）按自己的 requestClient、路由、权限实现一份 AjDashboardHost，
 * 通过查看器、设计器的 host 属性传入；运行时不直接依赖任何应用的 API 文件。
 */
import type { Component } from 'vue';

import type { createAjShareAccessApi } from '../../../share-access';
import type {
  AjDashboardContentVO,
  AjDashboardDataPageRespVO,
  AjDashboardDataRespVO,
  AjDashboardDesignRespVO,
  AjDashboardGetDataReqVO,
  AjDashboardVO,
  AjDashboardWidgetValueVO,
  AjDashboardWidgetVO,
} from '../../../types';
import type { AjDashboardDesignerUi, AjDashboardUi } from './ui';

// 源工程 @/api/report/ajreport/dashboard 的类型：名字保持不变，渲染组件按原名引用
export type {
  AjDashboardContentVO,
  AjDashboardDataPageRespVO,
  AjDashboardDataRespVO,
  AjDashboardDesignRespVO,
  AjDashboardGetDataReqVO,
  AjDashboardVO,
  AjDashboardWidgetValueVO,
  AjDashboardWidgetVO,
};

/** 保存大屏设计请求（同源 AjDashboardDesignReqVO） */
export interface AjDashboardDesignReqVO {
  content: string; // 设计内容 JSON 串（AjDashboardContentVO）
  reportCode: string;
  reportId: number;
  version: number; // 取自设计详情或上次保存的返回值（乐观锁）
}

/** 数据集精简信息（设计器数据集下拉） */
export interface AjDashboardDataSetSimpleVO {
  [key: string]: any;
  code: string;
  id: number;
  name: string;
}

/** 按编码取数据集：参数、样例字段 */
export interface AjDashboardDataSetByCodeVO {
  [key: string]: any;
  dataSetParams?: any[];
  sampleFields?: string[];
}

/** 文件分页项（设计器图片库） */
export interface AjDashboardFileVO {
  [key: string]: any;
  id?: number;
  name?: string;
  url?: string;
}

/** 匿名分享接口：直接传 createAjShareAccessApi 的返回值即可 */
export type AjDashboardShareApi = Pick<
  ReturnType<typeof createAjShareAccessApi>,
  'getShareDashboard' | 'getShareDashboardData' | 'getShareDashboardDataPage'
>;

/** 管理端接口：查看器只用前三个，其余是设计器用的 */
export interface AjDashboardHostApi {
  /** GET /report/aj/dashboard/get-design */
  getDashboardDesign: (reportCode: string) => Promise<AjDashboardDesignRespVO>;
  /**
   * POST /report/aj/dashboard/get-data：请求体带 reportCode（运行时已放入）。
   * 宿主请求封装失败时通常已提示；需要由运行时按大屏合并提示时，见 AjDashboardHost.isSilentDataError
   */
  getDashboardData: (
    data: AjDashboardGetDataReqVO,
  ) => Promise<AjDashboardDataRespVO>;
  /** POST /report/aj/dashboard/get-data-page：contextData 带 pageNo、pageSize */
  getDashboardDataPage: (
    data: AjDashboardGetDataReqVO,
  ) => Promise<AjDashboardDataPageRespVO>;

  // ---------- 设计器 ----------
  /** PUT /report/aj/dashboard/design：返回新版本号 */
  designDashboard?: (data: AjDashboardDesignReqVO) => Promise<number>;
  /** GET /report/aj/dashboard/export：返回 ZIP 文件 */
  exportDashboard?: (params: {
    reportCode: string;
    showDataSet: number;
  }) => Promise<Blob>;
  /** POST /report/aj/dashboard/import（表单 reportCode、file） */
  importDashboard?: (reportCode: string, file: Blob | File) => Promise<unknown>;
  /** GET /report/aj/data-set/simple-list */
  getSimpleDataSetList?: () => Promise<AjDashboardDataSetSimpleVO[]>;
  /** GET /report/aj/data-set/get-by-code */
  getDataSetByCode?: (setCode: string) => Promise<AjDashboardDataSetByCodeVO>;
  /** GET /infra/file/page（type=image） */
  getFilePage?: (params: {
    pageNo: number;
    pageSize: number;
    type?: string;
  }) => Promise<{ list: AjDashboardFileVO[]; total: number }>;
  /**
   * 上传文件到宿主文件服务，返回可访问的地址。
   * waitForFileRecord：前端直连上传时等文件登记完成再返回（上传后马上刷新文件列表要用）
   */
  uploadFile?: (
    file: File,
    options?: { waitForFileRecord?: boolean },
  ) => Promise<string>;
}

/** 提示：宿主按自己的组件库实现（源为 Element Plus 的 ElMessage、ElMessageBox、ElNotification） */
export interface AjDashboardHostMessage {
  /** 确认框：确定时 resolve，取消时 reject */
  confirm: (content: string, title: string) => Promise<unknown>;
  error: (content: string) => void;
  info: (content: string) => void;
  /** 管理端组件取数失败的合并提示（源为 ElNotification.error） */
  notifyError: (content: string) => void;
  success: (content: string) => void;
  warning: (content: string) => void;
}

/**
 * 按需加载的第三方库（可选）：不提供时用插件依赖的版本（见 shims/modules.ts），提供时用宿主的；
 * 加载失败时对应组件降级显示，不影响其他组件。例如：datav: () => import('@kjgl77/datav-vue3')
 */
export interface AjDashboardHostModules {
  /** DataV 边框、装饰（@kjgl77/datav-vue3@1.7.4）：返回模块，样式由宿主一并加载 */
  datav?: () => Promise<Record<string, any>>;
  /** FLV 直播（mpegts.js@1.8.2）：返回模块（含 default 或 createPlayer） */
  mpegts?: () => Promise<any>;
  /** HLS 播放（video.js）：返回模块，样式由宿主一并加载 */
  videojs?: () => Promise<any>;
  /** 词云系列（echarts-wordcloud@^2.1.0）：加载即注册到 echarts */
  wordCloud?: () => Promise<unknown>;
}

export interface AjDashboardHost {
  api: AjDashboardHostApi;
  /**
   * 设计器的界面（左侧栏、顶部按钮区、右侧配置面板、快捷键帮助），按宿主的组件库实现（见 ui.ts）；
   * 只有设计器页面需要，查看器、匿名分享不传，避免把设计器界面带进查看器的加载块
   */
  designerUi?: AjDashboardDesignerUi;
  /**
   * 当前登录身份（访问令牌、租户、访问租户）：相同身份的同样取数才合并在途请求（源 getDataAccessScope 的管理端分支）
   */
  getAccessScope?: () => unknown[];
  /**
   * 当前页面的路由 query（响应式读取，如 () => route.query）：
   * URL 参数并入组件取数、reportCode 兜底、ajDashboardFit 适配方式
   */
  getRouteQuery: () => Record<string, unknown>;
  /** 是否有任一权限码（同源 checkPermi） */
  hasPermission: (codes: string[]) => boolean;
  /**
   * 取数错误是否由运行时提示：宿主以静默方式发出、交给调用方提示的错误返回 true（源 SilentRequestError）。
   * 不提供时认为宿主请求封装已提示，运行时不再提示
   */
  isSilentDataError?: (error: unknown) => boolean;
  message: AjDashboardHostMessage;
  modules?: AjDashboardHostModules;
  /**
   * 设计器「预览」打开的查看器地址（新窗口），query 含 reportCode 与可选的 ajDashboardFit。
   * 例如 (query) => router.resolve({ path: '/report/aj/dashboard/viewer', query }).href
   */
  resolveViewerHref?: (query: Record<string, string>) => string;
  /** 匿名分享接口：分享页使用；管理端可不传 */
  shareApi?: AjDashboardShareApi;
  /** 设计器 JSON 配置项的编辑器（v-model、mode、height）；不传时用多行文本框 */
  jsonEditor?: Component;
  /** 查看器、设计器共用的宿主界面：渲染组件的交互控件、整页状态、详情弹窗、通知、图片预览（见 ui.ts） */
  ui: AjDashboardUi;
}

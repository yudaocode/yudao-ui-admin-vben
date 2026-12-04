import type { AjDashboardHostModules } from '../host/types';

import { getActiveAjDashboardHost } from '../host/context';

/**
 * 按需加载的第三方库：DataV 边框装饰、mpegts（FLV）、video.js（HLS）、echarts-wordcloud（词云），同源用到时才动态 import，
 * 各自单独分块，不进首屏和大屏入口。宿主在 host.modules 提供了对应加载函数时用宿主的，否则用本包依赖的版本。
 * 同一个库只加载一次；加载失败时抛出，调用方按源的失败分支处理（组件不渲染该部分），下次用到时重试。
 */
export class AjDashboardModuleMissingError extends Error {
  constructor(name: string) {
    super(`AJ 大屏：未能加载第三方库 ${name}（host.modules.${name}）`);
    this.name = 'AjDashboardModuleMissingError';
  }
}

/** 本包依赖的版本（同源）：DataV、video.js 的样式随同一次加载注入 */
const builtinModules: Required<AjDashboardHostModules> = {
  datav: async () => {
    const [mod] = await Promise.all([
      import('@kjgl77/datav-vue3'),
      import('@kjgl77/datav-vue3/dist/style.css'),
    ]);
    return mod;
  },
  mpegts: () => import('mpegts.js'),
  videojs: async () => {
    const [mod] = await Promise.all([
      import('video.js'),
      import('video.js/dist/video-js.css'),
    ]);
    return mod;
  },
  wordCloud: () => import('echarts-wordcloud'),
};

const loaded = new Map<keyof AjDashboardHostModules, Promise<any>>();

export function loadHostModule(
  name: keyof AjDashboardHostModules,
): Promise<any> {
  let pending = loaded.get(name);
  if (!pending) {
    const loader =
      getActiveAjDashboardHost()?.modules?.[name] ?? builtinModules[name];
    pending = loader().catch((error: unknown) => {
      // 加载失败时允许下次重试
      loaded.delete(name);
      console.warn(new AjDashboardModuleMissingError(name).message, error);
      throw error;
    });
    loaded.set(name, pending);
  }
  return pending;
}

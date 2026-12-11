import type { InjectionKey } from 'vue';

import type { Emitter } from '../../../shims/emitt';

/**
 * 大屏组件联动的运行时状态：只是内存里的 Vue reactive，不持久化。
 * 联动配置随各组件的 setup.componentLinkage 保存在大屏数据里；查看器加载大屏时逐个组件登记到这里，设计器、查看器卸载时清空。
 * 联动状态和联动消息的事件总线按查看器、设计器实例各建一份（provideLinkageScope），渲染组件 inject（useLinkageScope），
 * 同页多个大屏实例（含同一大屏的两份）互不串扰；没有提供时用模块内的默认一份
 */
import { inject, provide, reactive } from 'vue';

import { createEmitter } from '../../../shims/emitt';

/** 联动参数映射：源组件的 originKey -> 目标组件取数参数的 targetKey（组件 setup.componentLinkage 里保存的结构） */
export interface LinkageParam {
  originKey: string;
  targetKey: string;
}

/** 组件 setup.componentLinkage 里保存的一条联动：widgetValue 形如「目标 widgetId-$-目标名称-$-目标下标」 */
export interface SavedLinkage {
  widgetValue: string;
  paramsConfig: LinkageParam[];
}

/** 一条联动关系 */
export interface LinkageTarget {
  originId: string;
  targetId: string;
  targetName: string;
  paramsConfig: LinkageParam[];
}

/** 一个源组件的全部联动（按组件在大屏中的下标存放） */
export interface ComponentLinkage {
  index: number;
  widgetId: string;
  linkageArr: LinkageTarget[];
}

/** 一个大屏实例的联动：所有组件之间的联动配置，以及联动消息的事件总线 */
export interface LinkageScope {
  state: { allComponentLinkage: ComponentLinkage[] };
  bus: Emitter;
}

const createLinkageScope = (): LinkageScope => ({
  state: reactive({ allComponentLinkage: [] as ComponentLinkage[] }),
  bus: createEmitter(),
});

/** 没有提供实例联动时的默认一份 */
const defaultScope = createLinkageScope();

const LINKAGE_SCOPE_KEY: InjectionKey<LinkageScope> =
  Symbol('AjDashboardLinkage');

/** 查看器、设计器的 setup 里为本实例新建联动并提供给渲染组件 */
export const provideLinkageScope = () => {
  const scope = createLinkageScope();
  provide(LINKAGE_SCOPE_KEY, scope);
  return scope;
};

/** 渲染组件的 setup 里取所在大屏实例的联动 */
export const useLinkageScope = () => inject(LINKAGE_SCOPE_KEY, defaultScope);

/** 登记一个源组件的联动配置 */
export const setComponentLinkage = (
  params: {
    index?: number;
    widgetId?: string;
    linkageArr: SavedLinkage[];
  },
  scope: LinkageScope = defaultScope,
) => {
  const { index = -1, widgetId = '' } = params;
  let linkageArr: LinkageTarget[];
  try {
    linkageArr = params.linkageArr.map((item) => {
      const arr = item.widgetValue.split('-$-');
      return {
        originId: widgetId,
        targetId: arr[0]!,
        targetName: arr[1]!,
        paramsConfig: item.paramsConfig,
      };
    });
  } catch {
    linkageArr = []; // 兼容异常错误导致页面加载不出来
  }
  scope.state.allComponentLinkage[index] = {
    index,
    widgetId,
    linkageArr,
  };
};

/** 清空联动配置（设计器、查看器卸载时调用，避免串到下一次进入） */
export const resetLinkage = (scope: LinkageScope = defaultScope) => {
  scope.state.allComponentLinkage = [];
};

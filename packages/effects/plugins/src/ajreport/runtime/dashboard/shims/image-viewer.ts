import { createVNode, render } from 'vue';

import { ElImageViewer } from 'element-plus';

import { isClient } from './is';

/** 同源 @/components/ImageViewer 的 ImageViewerProps */
export interface ImageViewerProps {
  hideOnClickModal?: boolean;
  infinite?: boolean;
  initialIndex?: number;
  show?: boolean;
  teleported?: boolean;
  urlList?: string[];
  zIndex?: number;
}

/**
 * 同源 createImageViewer：程序式打开图片预览（Element Plus ElImageViewer）。
 * 每次调用各自管理容器与 VNode，关闭时卸载并移除容器，多个实例互不影响
 *
 * @returns 手动清理函数（幂等，可忽略）；非浏览器环境返回 undefined
 */
export function createImageViewer(
  options: ImageViewerProps,
): (() => void) | undefined {
  if (!isClient) return undefined;
  const {
    urlList,
    initialIndex = 0,
    infinite = true,
    hideOnClickModal = false,
    teleported = false,
    zIndex = 2000,
    show = true,
  } = options;

  const container = document.createElement('div');
  let destroyed = false;
  const destroy = () => {
    if (destroyed) return;
    destroyed = true;
    render(null, container);
    container.remove();
  };
  // 初始不显示时没有可关闭的预览，不挂载，避免残留 DOM
  if (!show) {
    destroyed = true;
    return destroy;
  }

  document.body.append(container);
  // 只处理本次创建的实例：关闭（按钮、ESC、点击遮罩）后卸载并移除自己的容器
  const vnode = createVNode(ElImageViewer, {
    urlList,
    initialIndex,
    infinite,
    hideOnClickModal,
    teleported,
    zIndex,
    onClose: destroy,
  });
  render(vnode, container);
  return destroy;
}

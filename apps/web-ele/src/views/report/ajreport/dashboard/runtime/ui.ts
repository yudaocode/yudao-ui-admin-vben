import type {
  AjDashboardHostMessage,
  AjDashboardImagePreviewOptions,
  AjDashboardNotifyOptions,
  AjDashboardUi,
} from '@vben/plugins/ajreport/dashboard';

import { createVNode, render } from 'vue';

import {
  ElImageViewer,
  ElMessage,
  ElMessageBox,
  ElNotification,
} from 'element-plus';

import ClickActionDialog from '../components/click-action-dialog.vue';
import DashboardResult from '../components/dashboard-result.vue';
import WidgetButton from '../components/widgets/form/widget-button.vue';
import WidgetFormTime from '../components/widgets/form/widget-form-time.vue';
import WidgetInput from '../components/widgets/form/widget-input.vue';
import WidgetSelect from '../components/widgets/form/widget-select.vue';
import TableExportDialog from '../components/widgets/texts/table-export-dialog.vue';
import TablePagination from '../components/widgets/texts/table-pagination.vue';

/** 大屏运行时的提示（同 Vue3 源 useMessage：ElMessage、ElMessageBox、ElNotification） */
export const dashboardMessage: AjDashboardHostMessage = {
  info: (content) => ElMessage.info(content),
  error: (content) => ElMessage.error(content),
  success: (content) => ElMessage.success(content),
  warning: (content) => ElMessage.warning(content),
  notifyError: (content) => ElNotification.error({ title: content }),
  confirm: (content, title) =>
    ElMessageBox.confirm(content, title, {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    }),
};

/** 通知组件弹出一条通知（ElNotification），返回关闭方法 */
function notify(options: AjDashboardNotifyOptions) {
  const handle = ElNotification({
    title: options.title,
    message: options.message,
    type: options.type,
    duration: options.duration,
    position: options.position,
    appendTo: options.appendTo,
    onClose: options.onClose,
  });
  return { close: () => handle.close() };
}

/**
 * 图片组件的点击放大（同源 createImageViewer：ElImageViewer）：点遮罩、关闭按钮或 Esc 关闭，层级在大屏之上。
 * 每次调用各自管理容器与 VNode，关闭时卸载并移除容器；返回的关闭方法幂等
 */
function previewImage(options: AjDashboardImagePreviewOptions) {
  const container = document.createElement('div');
  let destroyed = false;
  const destroy = () => {
    if (destroyed) return;
    destroyed = true;
    render(null, container);
    container.remove();
  };
  document.body.append(container);
  render(
    createVNode(ElImageViewer, {
      urlList: options.urlList,
      initialIndex: options.initialIndex ?? 0,
      infinite: true,
      hideOnClickModal: true,
      teleported: false,
      zIndex: 9999,
      onClose: destroy,
    }),
    container,
  );
  return destroy;
}

/**
 * 大屏查看器、设计器共用的宿主界面（Element Plus），见 @vben/plugins/ajreport/dashboard 的 AjDashboardUi：
 * 渲染组件里的交互控件、整页状态、图表点击详情弹窗、通知、图片预览
 */
export const dashboardUi: AjDashboardUi = {
  ClickActionDialog,
  Result: DashboardResult,
  notify,
  previewImage,
  widgets: {
    Button: WidgetButton,
    FormTime: WidgetFormTime,
    Input: WidgetInput,
    Select: WidgetSelect,
    TableExportDialog,
    TablePagination,
  },
};

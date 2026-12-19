import type {
  AjDashboardHostMessage,
  AjDashboardImagePreviewOptions,
  AjDashboardNotifyOptions,
  AjDashboardUi,
} from '@vben/plugins/ajreport/dashboard';

import { createVNode, defineComponent, nextTick, onMounted, render } from 'vue';

import {
  ImagePreviewGroup,
  message,
  Modal,
  notification,
  useNotification,
} from 'antdv-next';

import ClickActionDialog from '../components/click-action-dialog.vue';
import DashboardResult from '../components/dashboard-result.vue';
import WidgetButton from '../components/widgets/form/widget-button.vue';
import WidgetFormTime from '../components/widgets/form/widget-form-time.vue';
import WidgetInput from '../components/widgets/form/widget-input.vue';
import WidgetSelect from '../components/widgets/form/widget-select.vue';
import TableExportDialog from '../components/widgets/texts/table-export-dialog.vue';
import TablePagination from '../components/widgets/texts/table-pagination.vue';

/** 大屏运行时的提示：消息、取数失败的通知、确认框 */
export const dashboardMessage: AjDashboardHostMessage = {
  info: (content) => void message.info(content),
  error: (content) => void message.error(content),
  success: (content) => void message.success(content),
  warning: (content) => void message.warning(content),
  notifyError: (content) => notification.error({ title: content }),
  // 确定时 resolve、取消时 reject（同源 ElMessageBox.confirm）
  confirm: (content, title) =>
    new Promise((resolve, reject) => {
      Modal.confirm({
        title,
        content,
        okText: '确定',
        cancelText: '取消',
        onOk: () => resolve(undefined),
        onCancel: () => reject(new Error('cancel')),
      });
    }),
};

const NOTIFY_PLACEMENT = {
  'bottom-left': 'bottomLeft',
  'bottom-right': 'bottomRight',
  'top-left': 'topLeft',
  'top-right': 'topRight',
} as const; // 通知位置：运行时按源的 top-right 等写法传入，antdv-next 用 topRight 等

type NotificationApi = ReturnType<typeof useNotification>[0];

/** 大屏自己的通知 holder：按挂载容器（body 或全屏元素）各建一个，不用全局静态通知，也不影响宿主的其他通知 */
interface DashboardNotificationHolder {
  active: number; // 尚未关闭的通知数（含等待 holder 就绪的），为 0 时才收尾
  ready: Promise<NotificationApi>; // holder 挂载完成（holderRef 已建立）后再下一帧可用的通知 API；未就绪时库的 open 会直接丢弃
  teardown: () => void; // 卸载 holder 并移出缓存，可重复调用
}

const notificationHolders = new Map<HTMLElement, DashboardNotificationHolder>();

const NOTIFICATION_LEAVE_MS = 1000; // 通知离场动画的预留时间（毫秒）：主动关闭后等动画结束再收尾

/**
 * 安排一次收尾检查：放到定时器里执行，避开库的渲染回调，执行时重查 active，仍为 0 才卸载 holder。
 * 用于离场完成（onAllRemoved）、就绪前就关闭（从未 open，onAllRemoved 不会触发）、主动关闭后的兜底
 */
function scheduleHolderCleanup(holder: DashboardNotificationHolder, delay = 0) {
  setTimeout(() => {
    if (holder.active === 0) {
      holder.teardown();
    }
  }, delay);
}

/** 为挂载容器创建通知 holder */
function createNotificationHolder(
  container: HTMLElement,
): DashboardNotificationHolder {
  // holder 渲染到不在文档里的节点，通知列表由库按容器传送到 container 里
  const mountPoint = document.createElement('div');
  let resolveReady!: (api: NotificationApi) => void;
  let unmounted = false;
  const holder: DashboardNotificationHolder = {
    active: 0,
    ready: new Promise((resolve) => {
      resolveReady = resolve;
    }),
    teardown: () => {
      if (notificationHolders.get(container) === holder) {
        notificationHolders.delete(container);
      }
      if (unmounted) {
        return;
      }
      unmounted = true;
      render(null, mountPoint);
    },
  };
  const NotificationHolder = defineComponent({
    name: 'AjDashboardNotificationHolder',
    setup() {
      const [api, contextHolder] = useNotification({
        getContainer: () => container,
        // 某个位置的通知全部离场后，没有未关闭的通知就收尾（在库的回调之外执行）
        onAllRemoved: () => scheduleHolderCleanup(holder),
      } as Parameters<typeof useNotification>[0]);
      onMounted(() => {
        void nextTick(() => resolveReady(api));
      });
      return () => contextHolder();
    },
  });
  render(createVNode(NotificationHolder), mountPoint);
  return holder;
}

/** 取容器的 holder：容器已不在文档里（大屏卸载）的 holder 一并收尾 */
function getNotificationHolder(container: HTMLElement) {
  notificationHolders.forEach((holder, element) => {
    if (!element.isConnected) {
      holder.teardown();
    }
  });
  let holder = notificationHolders.get(container);
  if (!holder) {
    holder = createNotificationHolder(container);
    notificationHolders.set(container, holder);
  }
  return holder;
}

let notifySeq = 0;

/**
 * 通知组件弹出一条通知，返回关闭方法（幂等，只关这一条）。停留时间按毫秒传入，antdv-next 按秒；0 表示不自动关闭。
 * 大屏容器全屏时挂到全屏元素里，否则挂到 body
 */
function notify(options: AjDashboardNotifyOptions) {
  const key = `aj-dashboard-notify-${++notifySeq}`;
  const holder = getNotificationHolder(options.appendTo ?? document.body);
  holder.active++;
  let opened = false;
  let closed = false;
  const finish = () => {
    if (closed) {
      return false;
    }
    closed = true;
    holder.active--;
    return true;
  };
  void holder.ready.then((api) => {
    if (closed) {
      return;
    }
    opened = true;
    api.open({
      key,
      title: options.title,
      description: options.message,
      type: options.type,
      duration: options.duration > 0 ? options.duration / 1000 : false,
      placement: NOTIFY_PLACEMENT[options.position],
      onClose: () => {
        if (finish()) {
          options.onClose();
        }
      },
    });
  });
  return {
    close: () => {
      const wasOpened = opened;
      if (!finish()) {
        return;
      }
      if (!wasOpened) {
        // 从未 open：不会有 onAllRemoved，单独安排收尾
        scheduleHolderCleanup(holder);
        return;
      }
      void holder.ready.then((api) => {
        api.destroy(key);
        // destroy 不保证触发 onAllRemoved，离场动画后再检查一次
        scheduleHolderCleanup(holder, NOTIFICATION_LEAVE_MS);
      });
    },
  };
}

/**
 * 图片组件的点击放大（同源 createImageViewer）：点遮罩、关闭按钮或 Esc 关闭，可左右切换。
 * 用 ImagePreviewGroup 的 items 加受控预览渲染到独立容器（不显示缩略图），关闭时卸载并移除容器；返回的关闭方法幂等
 */
function previewImage(options: AjDashboardImagePreviewOptions) {
  const container = document.createElement('div');
  let destroyed = false;
  const destroy = () => {
    if (destroyed) {
      return;
    }
    destroyed = true;
    render(null, container);
    container.remove();
  };
  // 当前下标受控：切换图片时按新下标重新渲染同一容器（同一 VNode 类型，按更新处理）
  let current = options.initialIndex ?? 0;
  const mount = () => {
    if (destroyed) {
      return;
    }
    render(
      createVNode(ImagePreviewGroup, {
        items: options.urlList,
        preview: {
          open: true,
          // 点遮罩关闭（同源 hideOnClickModal）：Vue 的布尔 prop 未传时为 false，需显式开启
          maskClosable: true,
          current,
          onChange: (index: number) => {
            current = index;
            mount();
          },
          onOpenChange: (open: boolean) => {
            if (!open) {
              destroy();
            }
          },
        },
      }),
      container,
    );
  };
  document.body.append(container);
  mount();
  return destroy;
}

/**
 * 大屏查看器、设计器共用的宿主界面（antdv-next），见 @vben/plugins/ajreport/dashboard 的 AjDashboardUi：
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

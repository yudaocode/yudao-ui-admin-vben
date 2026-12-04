import { getCurrentScope, onScopeDispose } from 'vue';

/**
 * 源工程 @/hooks/web/useEmitt、@/hooks/event/useEventBus 的运行时部分：同一个事件总线，两种写法注册、触发的事件互通。
 * 源用 mitt；这里只实现用到的 on、off、emit（同 mitt 语义：按注册顺序同步调用，'*' 接收全部事件），不引入新依赖。
 * 总线只在大屏运行时内部使用，不与宿主应用共用；组件联动按查看器、设计器实例各建一个（createEmitter，见 linkageState.ts），
 * 这里的共用总线只留给源的 useEmitt 写法（地图组件）。
 */
type Handler = (...args: any[]) => void;

interface Option {
  callback: Handler; // 回调
  name: string; // 事件名称
}

/** 新建一个事件总线 */
export function createEmitter() {
  const all = new Map<string, Handler[]>();
  return {
    all,
    on(type: string, handler: Handler) {
      const handlers = all.get(type);
      if (handlers) handlers.push(handler);
      else all.set(type, [handler]);
    },
    off(type: string, handler?: Handler) {
      const handlers = all.get(type);
      if (!handlers) return;
      if (handler) {
        const index = handlers.indexOf(handler);
        if (index !== -1) handlers.splice(index, 1);
      } else {
        all.set(type, []);
      }
    },
    emit(type: string, event?: unknown) {
      [...(all.get(type) || [])].forEach((handler) => handler(event));
      if (type !== '*') {
        [...(all.get('*') || [])].forEach((handler) => handler(type, event));
      }
    },
  };
}

export type Emitter = ReturnType<typeof createEmitter>;

const emitter = createEmitter();

/** 在 bus 上注册回调；组件卸载或 effectScope 停止时只移除本次注册的回调 */
export function onEmitter(bus: Emitter, name: string, callback: Handler) {
  bus.on(name, callback);
  if (getCurrentScope()) {
    onScopeDispose(() => {
      bus.off(name, callback);
    });
  }
}

export const useEmitt = (option?: Option) => {
  if (option) onEmitter(emitter, option.name, option.callback);
  return { emitter };
};

export const useEventBus = (option?: Option) => {
  if (option) onEmitter(emitter, option.name, option.callback);
  return {
    on: emitter.on.bind(emitter),
    off: emitter.off.bind(emitter),
    emit: emitter.emit.bind(emitter),
    all: emitter.all,
  };
};

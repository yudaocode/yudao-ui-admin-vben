<script lang="ts" setup>
import type { HoverCardContentProps } from '@vben-core/shadcn-ui';

import type { MenuItemRegistered, MenuProvider, SubMenuProps } from '../types';

import {
  computed,
  getCurrentInstance,
  nextTick,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
} from 'vue';

import { useNamespace } from '@vben-core/composables';
import { VbenHoverCard } from '@vben-core/shadcn-ui';

import {
  createSubMenuContext,
  useMenu,
  useMenuContext,
  useMenuStyle,
  useSubMenuContext,
} from '../hooks';
import { findComponentUpward } from '../utils';
import CollapseTransition from './collapse-transition.vue';
import SubMenuContent from './sub-menu-content.vue';

interface Props extends SubMenuProps {
  isSubMenuMore?: boolean;
}

defineOptions({ name: 'SubMenu' });

const props = withDefaults(defineProps<Props>(), {
  disabled: false,
  isSubMenuMore: false,
});

const { parentMenu, parentPaths } = useMenu();
const { b, is } = useNamespace('sub-menu');
const nsMenu = useNamespace('menu');
const rootMenu = useMenuContext();
const subMenu = useSubMenuContext();
const subMenuStyle = useMenuStyle(subMenu);

const mouseInChild = ref(false);

const items = ref<MenuProvider['items']>({});
const subMenus = ref<MenuProvider['subMenus']>({});
const timer = ref<null | ReturnType<typeof setTimeout>>(null);

createSubMenuContext({
  addSubMenu,
  handleMouseleave,
  level: (subMenu?.level ?? 0) + 1,
  mouseInChild,
  removeSubMenu,
});

const opened = computed(() => {
  return rootMenu?.openedMenus.includes(props.path);
});
const isTopLevelMenuSubmenu = computed(
  () => parentMenu.value?.type.name === 'MenuUI',
);
const mode = computed(() => rootMenu?.props.mode ?? 'vertical');
const rounded = computed(() => rootMenu?.props.rounded);
const currentLevel = computed(() => subMenu?.level ?? 0);
const isFirstLevel = computed(() => {
  return currentLevel.value === 1;
});

const contentProps = computed((): HoverCardContentProps => {
  const isHorizontal = mode.value === 'horizontal';
  const side = isHorizontal && isFirstLevel.value ? 'bottom' : 'right';
  return {
    collisionPadding: { top: 20 },
    side,
    sideOffset: isHorizontal ? 5 : 10,
  };
});

const active = computed(() => {
  let isActive = false;

  Object.values(items.value).forEach((item) => {
    if (item.active) {
      isActive = true;
    }
  });

  Object.values(subMenus.value).forEach((subItem) => {
    if (subItem.active) {
      isActive = true;
    }
  });
  return isActive;
});

function addSubMenu(subMenu: MenuItemRegistered) {
  subMenus.value[subMenu.path] = subMenu;
}

function removeSubMenu(subMenu: MenuItemRegistered) {
  Reflect.deleteProperty(subMenus.value, subMenu.path);
}

/**
 * 点击submenu展开/关闭
 */
function handleClick() {
  const mode = rootMenu?.props.mode;
  if (
    // 当前菜单禁用时，不展开
    props.disabled ||
    (rootMenu?.props.collapse && mode === 'vertical') ||
    // 水平模式下不展开
    mode === 'horizontal'
  ) {
    return;
  }

  rootMenu?.handleSubMenuClick({
    active: active.value,
    parentPaths: parentPaths.value,
    path: props.path,
  });
}

function handleMouseenter(event: FocusEvent | MouseEvent, showTimeout = 300) {
  if (event.type === 'focus') {
    return;
  }

  if (
    (!rootMenu?.props.collapse && rootMenu?.props.mode === 'vertical') ||
    props.disabled
  ) {
    if (subMenu) {
      subMenu.mouseInChild.value = true;
    }
    return;
  }
  if (subMenu) {
    subMenu.mouseInChild.value = true;
  }

  timer.value && window.clearTimeout(timer.value);
  timer.value = setTimeout(() => {
    rootMenu?.openMenu(props.path, parentPaths.value);
  }, showTimeout);
  parentMenu.value?.vnode.el?.dispatchEvent(new MouseEvent('mouseenter'));
}

function handleMouseleave(deepDispatch = false) {
  if (
    !rootMenu?.props.collapse &&
    rootMenu?.props.mode === 'vertical' &&
    subMenu
  ) {
    subMenu.mouseInChild.value = false;
    return;
  }

  timer.value && window.clearTimeout(timer.value);

  if (subMenu) {
    subMenu.mouseInChild.value = false;
  }
  timer.value = setTimeout(() => {
    !mouseInChild.value && rootMenu?.closeMenu(props.path, parentPaths.value);
  }, 300);

  if (deepDispatch) {
    subMenu?.handleMouseleave?.(true);
  }
}

const menuIcon = computed(() =>
  active.value ? props.activeIcon || props.icon : props.icon,
);

/**
 * 水平弹出菜单的键盘操作：HoverCard 会把弹层里的菜单项设为不可 Tab，
 * 因此由触发器打开弹层并聚焦首项，弹层内用方向键移动、Escape 关闭
 */
const keyboardPopup = computed(
  () => Boolean(rootMenu?.isMenuPopup) && mode.value === 'horizontal',
);
const triggerAttrs = computed(() => {
  if (!keyboardPopup.value) {
    return {};
  }
  return {
    'aria-expanded': opened.value,
    'aria-haspopup': 'menu',
    role: 'menuitem',
    tabindex: isTopLevelMenuSubmenu.value ? 0 : -1,
  };
});
const popupRef = ref<HTMLElement>();
let keyboardTrigger: HTMLElement | undefined;
const instance = getCurrentInstance();

/** 横向菜单里的顶层分组触发器；嵌套弹层渲染在 body 下，沿组件链向上找 */
function getTopLevelTrigger() {
  let current = instance;
  while (current) {
    const parent = findComponentUpward(current, ['MenuUI', 'SubMenu']);
    if (!parent || parent.type.name === 'MenuUI') {
      break;
    }
    current = parent;
  }
  const el = current?.vnode.el as HTMLElement | null | undefined;
  return el?.querySelector<HTMLElement>('[aria-haspopup="menu"]');
}

/** 当前弹层这一级的菜单项；更深一级的弹层渲染在 body 下，不会被选中 */
function getPopupItems(): HTMLElement[] {
  if (!popupRef.value) {
    return [];
  }
  return [...popupRef.value.querySelectorAll<HTMLElement>('[role=menuitem]')];
}

async function handleTriggerKeydown(event: KeyboardEvent) {
  const openKeys = isTopLevelMenuSubmenu.value
    ? ['ArrowDown', 'Enter', ' ']
    : ['ArrowRight', 'Enter', ' '];
  if (!keyboardPopup.value || props.disabled || !openKeys.includes(event.key)) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  keyboardTrigger = event.currentTarget as HTMLElement;
  rootMenu?.openMenu(props.path, parentPaths.value);
  await nextTick();
  getPopupItems()[0]?.focus();
}

function handlePopupKeydown(event: KeyboardEvent) {
  if (!keyboardPopup.value) {
    return;
  }
  if (event.key === 'Tab') {
    // 不阻止默认行为：先由内向外收起整条弹层链并把焦点交还顶层触发器，浏览器再从那里前进或后退
    for (const path of parentPaths.value.toReversed()) {
      rootMenu?.closeMenu(path, parentPaths.value);
    }
    getTopLevelTrigger()?.focus();
    return;
  }
  const items = getPopupItems();
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    const step = event.key === 'ArrowDown' ? 1 : -1;
    const index = items.indexOf(document.activeElement as HTMLElement);
    items[(index + step + items.length) % items.length]?.focus();
    return;
  }
  const closeKeys = isTopLevelMenuSubmenu.value
    ? ['Escape']
    : ['ArrowLeft', 'Escape'];
  if (closeKeys.includes(event.key)) {
    event.preventDefault();
    event.stopPropagation();
    rootMenu?.closeMenu(props.path, parentPaths.value);
    keyboardTrigger?.focus();
  }
}

const item = reactive({
  active,
  parentPaths,
  path: props.path,
});

onMounted(() => {
  subMenu?.addSubMenu?.(item);
  rootMenu?.addSubMenu?.(item);
});

onBeforeUnmount(() => {
  subMenu?.removeSubMenu?.(item);
  rootMenu?.removeSubMenu?.(item);
});
</script>
<template>
  <li
    :class="[
      b(),
      is('opened', opened),
      is('active', active),
      is('disabled', disabled),
    ]"
    @focus="handleMouseenter"
    @mouseenter="handleMouseenter"
    @mouseleave="() => handleMouseleave()"
  >
    <template v-if="rootMenu.isMenuPopup">
      <VbenHoverCard
        :content-class="[
          rootMenu.theme,
          nsMenu.e('popup-container'),
          is(rootMenu.theme, true),
          opened ? '' : 'hidden',
          'overflow-auto',
          'max-h-[calc(var(--reka-hover-card-content-available-height)-20px)]',
          mode === 'horizontal' ? 'is-horizontal' : '',
        ]"
        :content-props="contentProps"
        :open="true"
        :open-delay="0"
      >
        <template #trigger>
          <SubMenuContent
            :class="is('active', active)"
            :icon="menuIcon"
            :is-menu-more="isSubMenuMore"
            :is-top-level-menu-submenu="isTopLevelMenuSubmenu"
            :level="currentLevel"
            :path="path"
            v-bind="triggerAttrs"
            @click.stop="handleClick"
            @keydown="handleTriggerKeydown"
          >
            <template #title>
              <slot name="title"></slot>
            </template>
          </SubMenuContent>
        </template>
        <div
          ref="popupRef"
          :class="[nsMenu.is(mode, true), nsMenu.e('popup')]"
          @keydown="handlePopupKeydown"
          @focus="(e) => handleMouseenter(e, 100)"
          @mouseenter="(e) => handleMouseenter(e, 100)"
          @mouseleave="() => handleMouseleave(true)"
        >
          <ul
            :class="[nsMenu.b(), is('rounded', rounded)]"
            :style="subMenuStyle"
          >
            <slot></slot>
          </ul>
        </div>
      </VbenHoverCard>
    </template>

    <template v-else>
      <SubMenuContent
        :class="is('active', active)"
        :icon="menuIcon"
        :is-menu-more="isSubMenuMore"
        :is-top-level-menu-submenu="isTopLevelMenuSubmenu"
        :level="currentLevel"
        :path="path"
        @click.stop="handleClick"
      >
        <slot name="content"></slot>
        <template #title>
          <slot name="title"></slot>
        </template>
      </SubMenuContent>
      <CollapseTransition>
        <ul
          v-show="opened"
          :class="[nsMenu.b(), is('rounded', rounded)]"
          :style="subMenuStyle"
        >
          <slot></slot>
        </ul>
      </CollapseTransition>
    </template>
  </li>
</template>

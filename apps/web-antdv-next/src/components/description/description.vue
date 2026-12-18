<script lang="tsx">
import type { DescriptionsProps } from 'antdv-next';

import type { CSSProperties, PropType, Slots } from 'vue';

import type { DescriptionItemSchema, DescriptionProps } from './typing';

import { computed, defineComponent, ref, unref, useAttrs } from 'vue';

import { get, getNestedValue, isFunction } from '@vben/utils';

import { Card, Descriptions, DescriptionsItem } from 'antdv-next';

const props = {
  bordered: { default: true, type: Boolean },
  column: {
    default: () => ({ lg: 3, md: 3, sm: 2, xl: 3, xs: 1, xxl: 4 }),
    type: [Number, Object],
  },
  data: { type: Object },
  schema: {
    default: () => [],
    type: Array as PropType<DescriptionItemSchema[]>,
  },
  size: {
    default: 'small',
    type: String,
    validator: (v: string) =>
      ['default', 'middle', 'small', undefined].includes(v),
  },
  title: { default: '', type: String },
  useCard: { default: true, type: Boolean },
};

/** 获取插槽内容 */
function getSlot(slots: Slots, slot: string, data?: any) {
  if (!slots || !Reflect.has(slots, slot)) {
    return null;
  }
  if (!isFunction(slots[slot])) {
    console.error(`${slot} is not a function!`);
    return null;
  }
  const slotFn = slots[slot];
  if (!slotFn) {
    return null;
  }
  return slotFn({ data });
}

export default defineComponent({
  name: 'Description',
  props,
  setup(props, { slots }) {
    const propsRef = ref<null | Partial<DescriptionProps>>(null);

    const prefixCls = 'description';
    const attrs = useAttrs();

    // Custom title component: get title
    const getMergeProps = computed(
      () =>
        ({
          ...props,
          ...(unref(propsRef) as any),
        }) as DescriptionProps,
    );

    const getProps = computed(() => {
      const opt = {
        ...unref(getMergeProps),
        title: undefined,
      };
      return opt as DescriptionProps;
    });

    const useWrapper = computed(() => !!unref(getMergeProps).title);

    const getDescriptionsProps = computed(
      () => ({ ...unref(attrs), ...unref(getProps) }) as DescriptionsProps,
    );

    /** 渲染标签，防止换行 */
    function renderLabel({
      label,
      labelMinWidth,
      labelStyle,
    }: DescriptionItemSchema) {
      if (!labelStyle && !labelMinWidth) {
        return label;
      }

      const labelStyles: CSSProperties = {
        ...labelStyle,
        minWidth: `${labelMinWidth}px `,
      };
      return <div style={labelStyles}>{label}</div>;
    }

    /** 渲染描述项 */
    function renderItem() {
      const { data, schema } = unref(getProps);
      // 弹窗关闭等场景会先清空 data，此时不渲染描述项，避免 show、render、slot 访问空数据
      if (!data) {
        return [];
      }
      return unref(schema)
        .map((item) => {
          const { contentMinWidth, field, render, show, span } = item;

          if (show && isFunction(show) && !show(data)) {
            return null;
          }

          function getContent() {
            const _data = unref(getProps)?.data;
            if (!_data) {
              return null;
            }
            const getField = field.includes('.')
              ? (getNestedValue(_data, field) ?? get(_data, field))
              : get(_data, field);
            // if (
            //   getField &&
            //   !Object.prototype.hasOwnProperty.call(toRefs(_data), field)
            // ) {
            //   return isFunction(render) ? render('', _data) : (getField ?? '');
            // }
            return isFunction(render)
              ? render(getField, _data)
              : (getField ?? '');
          }

          const width = contentMinWidth;
          return (
            <DescriptionsItem key={field} label={renderLabel(item)} span={span}>
              {() => {
                if (item.slot) {
                  return getSlot(slots, item.slot, data);
                }
                if (!contentMinWidth) {
                  return getContent();
                }
                const style: CSSProperties = {
                  minWidth: `${width}px`,
                };
                return <div style={style}>{getContent()}</div>;
              }}
            </DescriptionsItem>
          );
        })
        .filter((item) => !!item);
    }

    /** 渲染描述列表 */
    function renderDesc() {
      // 使用函数插槽：antdv-next 在 computed 中解析默认插槽，需在其中读取 data 才能随异步数据更新
      return (
        <Descriptions
          class={`${prefixCls}`}
          {...(unref(getDescriptionsProps) as any)}
        >
          {{ default: () => renderItem() }}
        </Descriptions>
      );
    }

    /** 渲染卡片 */
    function renderCard() {
      const content = props.useCard ? renderDesc() : <div>{renderDesc()}</div>;
      // Reduce the dom level
      if (!props.useCard) {
        return content;
      }

      const { title } = unref(getMergeProps);
      const extraSlot = getSlot(slots, 'extra');

      return (
        <Card
          style={{ margin: 0 }}
          styles={{
            body: { padding: '8px 0' },
            header: {
              padding: '8px 16px',
              fontSize: '14px',
              minHeight: '24px',
            },
          }}
          title={title}
        >
          {{
            default: () => content,
            extra: () => extraSlot && <div>{extraSlot}</div>,
          }}
        </Card>
      );
    }

    return () => (unref(useWrapper) ? renderCard() : renderDesc());
  },
});
</script>

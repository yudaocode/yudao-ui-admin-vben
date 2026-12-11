<script lang="ts" setup>
//  按钮名、删除、参数配置的静态布局写在模板的 UnoCSS 类上；弹窗标题栏等皮肤由 designer.scss 的 .aj-dashboard-designer-modal 统一提供
//  源 ElTable / ElDialog / ElSelect 等已改为 ant-design-vue 的 Table / Modal / Select
import type { PropType } from 'vue';

import { computed, ref, watch } from 'vue';

import {
  getOneConfigByCode,
  Icon,
  useMessage,
} from '@vben/plugins/ajreport/dashboard/designer-shared';

import { Button, Form, Modal, Select, Table } from 'ant-design-vue';

defineOptions({ name: 'ComponentLinkage' });

const props = defineProps({
  formData: {
    type: Array as PropType<any[]>,
    default: () => [],
  },
  // 当前设计器中所有组件的名称
  layerWidget: {
    type: Array as PropType<any[]>,
    default: () => [],
  },
  // 当前设计器中所有组件的的数据集配置
  widgetParamsConfig: {
    type: Array as PropType<any[]>,
    default: () => [],
  },
  // 当前操作的组件下标
  widgetIndex: {
    type: Number,
    default: -1,
  },
});
const emit = defineEmits(['update:formData', 'change']);
const message = useMessage();

/** 表格列：被联动组件名、操作 */
const columns = [
  { title: '被联动组件名', key: 'widgetValue', align: 'left' as const },
  { title: '操作', key: 'action', align: 'center' as const },
];

const isAddFlag = ref(true); // true 新增， false 编辑
const indexEditor = ref(-1); // 编辑第几个数据
const linkageForm = ref<{ widgetValue: string; paramsConfig: any[] }>({
  widgetValue: '', // 选中的组件的名字
  paramsConfig: [],
});
const dialogVisible = ref(false); // 显示弹窗

/** 当前选择联动的目标组件的下标 */
const targetIndex = computed(() => {
  if (!linkageForm.value.widgetValue) return -1;
  return +linkageForm.value.widgetValue.split('-$-')[2]!;
});

/** 第 index 个组件的数据集参数；没有动态数据集或参数时为空 */
const getWidgetParams = (index: number) => {
  try {
    return Object.keys(props.widgetParamsConfig[index].dynamicData.contextData);
  } catch {
    return [];
  }
};

/** 当前选择联动的目标组件的数据集参数 */
const currentTargetParams = computed(() => getWidgetParams(targetIndex.value));

/** 目标参数下拉选项 */
const targetParamOptions = computed(() =>
  currentTargetParams.value.map((key) => ({ label: key, value: key })),
);

const widgetIdList = computed(() => {
  return props.formData.map((item) => {
    return +item.widgetValue.split('-$-')[0];
  });
});

/** 被联动组件下拉选项：当前组件自己和已联动过的组件禁用 */
const widgetOptions = computed(() =>
  props.layerWidget.map((item, index) => ({
    label: item.label,
    value: `${item.widgetId}-$-${item.label}-$-${index}`,
    disabled: props.widgetIndex === index || widgetIdList.value.includes(index),
    key: item.widgetId,
  })),
);

/** 回传修改后的数组 */
const emitFormData = (list: any[]) => {
  emit('update:formData', list);
  emit('change', list);
};

/** 重置对象 */
const initFormDynamicData = () => {
  let paramsKey: string[];
  const dynamicParamsWidget = ['widgetButtonGroup', 'widget-table'];
  // 监听回调抛错会中断整个表单的更新；删除组件后下标可能暂时越界，先判空
  const currentWidget = props.layerWidget[props.widgetIndex];
  if (!currentWidget) return;
  if (dynamicParamsWidget.includes(currentWidget.code)) {
    // 参数不确定的 通过消息接收
    paramsKey = currentWidget.paramsKeys || [];
  } else if (currentWidget.code === 'widget-button') {
    // 按钮发送的是自己收集的参数（即其他组件联动到按钮时选的按钮数据集参数），再逐个映射到目标参数，名称可以不同
    paramsKey = getWidgetParams(props.widgetIndex);
  } else {
    const widgetConfigTemp = getOneConfigByCode(currentWidget.code);
    if (!widgetConfigTemp) return;
    paramsKey = widgetConfigTemp.paramsKey;
  }
  linkageForm.value = {
    widgetValue: '', // 选中的组件的名字
    paramsConfig: paramsKey.map((item) => {
      return {
        originKey: item,
        targetKey: '',
      };
    }),
  };
};

/** 切换或清空被联动的组件：原来选的目标参数属于上一个组件，全部清掉重选 */
const handleChange = (val: any) => {
  // antd 清空后为 undefined，统一回 ''，保持与 ele 版数据一致
  linkageForm.value.widgetValue = val ?? '';
  linkageForm.value.paramsConfig.forEach((item) => {
    item.targetKey = '';
  });
};

/** 弹出框关闭 */
const handleClose = () => {
  dialogVisible.value = false;
  initFormDynamicData();
};

/** 新增按钮 */
const handleAddClick = () => {
  initFormDynamicData();
  isAddFlag.value = true;
  dialogVisible.value = true;
};

/** 修改按钮 */
const handleEditorClick = (index: number) => {
  isAddFlag.value = false;
  linkageForm.value = JSON.parse(JSON.stringify(props.formData[index]));
  dialogVisible.value = true;
  indexEditor.value = index;
};

/** 删除 */
const handleDeleteClick = (index: number) => {
  emitFormData(props.formData.filter((_item, i) => i !== index));
};

/** 确定 */
const handleSaveClick = () => {
  // 被联动的组件必选：清空后为空串，保存会留下无效行（列表、查看器按它解析目标），这里拦住，原联动列表不变
  if (!linkageForm.value.widgetValue) {
    message.warning('请选择被联动的组件');
    return;
  }
  const obj = JSON.parse(JSON.stringify(linkageForm.value));
  const list = [...props.formData];
  if (isAddFlag.value) {
    // 新增
    list.push(obj);
  } else {
    // 编辑
    list[indexEditor.value] = obj;
  }
  dialogVisible.value = false;
  emitFormData(list);
};

watch(
  () => props.widgetIndex,
  (val) => {
    if (val !== -1) {
      initFormDynamicData();
    }
  },
  { immediate: true },
);
</script>

<template>
  <div class="component-linkage">
    <Button
      type="primary"
      size="small"
      :disabled="formData.length === layerWidget.length - 1"
      ghost
      @click="handleAddClick"
    >
      <Icon icon="ep:plus" />
      新增
    </Button>
    <Table
      class="w-full"
      :columns="columns"
      :data-source="formData"
      :pagination="false"
      :row-key="(_row: any, index?: number) => index!"
      size="small"
    >
      <template #bodyCell="{ column, record, index }">
        <template v-if="column.key === 'widgetValue'">
          <div
            class="h-[30px] w-[80px] border border-[#23466f] rounded-[4px] border-solid text-center leading-[30px] text-[#a9b2bc] [box-shadow:inset_0_0_3px_#23466f]"
            v-text="record.widgetValue.split('-$-')[1]"
          ></div>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button
            class="!px-0"
            size="small"
            type="link"
            @click="handleEditorClick(index)"
          >
            <Icon icon="ep:edit" /> 编辑
          </Button>
          <Button
            class="ml-[10px] !px-0"
            danger
            size="small"
            type="link"
            @click="handleDeleteClick(index)"
          >
            <Icon icon="ep:delete" /> 删除
          </Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="dialogVisible"
      :title="isAddFlag ? '新增' : '修改'"
      width="30%"
      wrap-class-name="aj-dashboard-designer-modal"
      @cancel="handleClose"
    >
      <Form
        :label-col="{ style: { width: '100px' } }"
        :model="linkageForm"
        @submit.prevent
      >
        <Form.Item label="被联动的组件">
          <Select
            allow-clear
            class="w-full"
            :options="widgetOptions"
            placeholder="请选择"
            :value="linkageForm.widgetValue || undefined"
            @change="handleChange"
          />
        </Form.Item>
        <Form.Item
          v-show="linkageForm.widgetValue"
          class="mt-[20px]"
          label="参数配置"
        >
          <div class="w-full">
            <!-- 按钮没有数据集参数时没有可发送的参数 -->
            <div v-if="!linkageForm.paramsConfig.length" class="text-[#a9b2bc]">
              当前组件没有可传递的参数
            </div>
            <div
              v-for="item in linkageForm.paramsConfig"
              :key="item.originKey"
              class="mb-[20px] flex flex-nowrap items-center"
            >
              <div class="mr-[20px] min-w-[56px]">{{ item.originKey }}</div>
              <div class="flex-1">
                <Select
                  allow-clear
                  class="!w-full"
                  not-found-content="被联动组件没有数据集参数"
                  :options="targetParamOptions"
                  placeholder="请选择"
                  :value="item.targetKey || undefined"
                  @change="(val: any) => (item.targetKey = val ?? '')"
                />
              </div>
            </div>
          </div>
        </Form.Item>
      </Form>
      <template #footer>
        <Button size="small" @click="handleClose">取 消</Button>
        <Button size="small" type="primary" @click="handleSaveClick">
          确 定
        </Button>
      </template>
    </Modal>
  </div>
</template>

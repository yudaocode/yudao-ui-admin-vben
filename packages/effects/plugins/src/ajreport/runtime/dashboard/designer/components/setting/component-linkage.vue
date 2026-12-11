<script lang="ts" setup>
//  按钮名、删除、参数配置的静态布局写在模板的 UnoCSS 类上（编辑沿用 designer.scss 共用的 .editor）；
//  下面 <style> 只留弹窗的 Element Plus 内部节点覆盖（蓝色标题栏、内边距、标签颜色）
import type { PropType } from 'vue';

import { computed, ref, watch } from 'vue';

import {
  ElButton,
  ElDialog,
  ElForm,
  ElFormItem,
  ElOption,
  ElSelect,
  ElTable,
  ElTableColumn,
} from 'element-plus';

import { getOneConfigByCode } from '../../../components/core/linkage/linkage-logic';
import Icon from '../../../shims/icon.vue';
import { useMessage } from '../../../shims/message';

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

const widgetIdList = computed(() => {
  return props.formData.map((item) => {
    return +item.widgetValue.split('-$-')[0];
  });
});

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
const handleChange = () => {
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
  // 被联动的组件必选：清空后为 undefined，保存会留下无效行（列表、查看器按它解析目标），这里拦住，原联动列表不变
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
    <ElButton
      type="primary"
      size="small"
      :disabled="formData.length === layerWidget.length - 1"
      plain
      @click="handleAddClick"
    >
      <Icon icon="ep:plus" />
      新增
    </ElButton>
    <ElTable :data="formData" class="w-full">
      <ElTableColumn label="被联动组件名" align="left">
        <template #default="scope">
          <div
            class="h-[30px] w-[80px] border border-[#23466f] rounded-[4px] border-solid text-center leading-[30px] text-[#a9b2bc] [box-shadow:inset_0_0_3px_#23466f]"
            v-text="scope.row.widgetValue.split('-$-')[1]"
          ></div>
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center">
        <template #default="scope">
          <span class="editor" @click="handleEditorClick(scope.$index)">
            <Icon icon="ep:edit" /> 编辑
          </span>
          <span
            class="ml-[10px] cursor-pointer text-[#409eff]"
            @click="handleDeleteClick(scope.$index)"
          >
            <Icon icon="ep:delete" /> 删除
          </span>
        </template>
      </ElTableColumn>
    </ElTable>

    <ElDialog
      :title="isAddFlag ? '新增' : '修改'"
      v-model="dialogVisible"
      width="30%"
      :before-close="handleClose"
    >
      <ElForm :model="linkageForm" label-width="100px" @submit.prevent>
        <ElFormItem label="被联动的组件">
          <ElSelect
            v-model="linkageForm.widgetValue"
            size="small"
            clearable
            placeholder="请选择"
            @change="handleChange"
          >
            <ElOption
              v-for="(item, index) in layerWidget"
              :key="item.widgetId"
              :disabled="widgetIndex === index || widgetIdList.includes(index)"
              :label="item.label"
              :value="`${item.widgetId}-$-${item.label}-$-${index}`"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem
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
                <ElSelect
                  v-model="item.targetKey"
                  class="!w-full"
                  size="small"
                  clearable
                  placeholder="请选择"
                  no-data-text="被联动组件没有数据集参数"
                >
                  <ElOption
                    v-for="paramKey in currentTargetParams"
                    :key="paramKey"
                    :label="paramKey"
                    :value="paramKey"
                  />
                </ElSelect>
              </div>
            </div>
          </div>
        </ElFormItem>
      </ElForm>
      <template #footer>
        <span class="dialog-footer">
          <ElButton size="small" @click="handleClose">取 消</ElButton>
          <ElButton size="small" type="primary" @click="handleSaveClick">
            确 定
          </ElButton>
        </span>
      </template>
    </ElDialog>
  </div>
</template>

<style lang="scss">
.aj-dashboard-designer {
  .component-linkage {
    .el-dialog {
      --el-dialog-padding-primary: 0px;

      padding: 0;
      background: #1b1e25;

      /* 与原版一致：蓝色标题栏、白色标题和关闭按钮 */
      .el-dialog__header {
        padding: 16px;
        margin-right: 0;
        background-color: rgb(48 77 167);
      }

      .el-dialog__title {
        color: #fff;
      }

      .el-dialog__headerbtn .el-dialog__close {
        color: #fff;
      }

      .el-dialog__body {
        padding: 20px;
      }

      .el-dialog__footer {
        padding: 0 20px 20px;
      }

      .el-form-item__label {
        color: #c0c4cc;
      }
    }
  }
}
</style>

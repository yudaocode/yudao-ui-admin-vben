<!--
 * @Descripttion: 大屏设计器-右区动态表单
 * @Author: Devli
 * @Date: 2021-3-13 11:04:24
 * @Last Modified by:   qianlishi
 * @Last Modified time: 2022-3-14 14:04:24
 !-->
<script lang="ts" setup>
//  下面 <style> 保留：不带 scoped、挂在 .aj-dashboard-designer 下，覆盖整个设计器右侧面板里 antdv-next 表单项、单选、折叠面板的紧凑深色样式，
//  其他配置子组件也依赖它们，改成 UnoCSS 只能逐个元素加类且够不到组件内部节点。
//  U2 补（其他配置控件）：ComponentLinkage、CustomColorComponents、MultiIframeManager、ImageSelect 的静态布局改成 UnoCSS 类；
//  弹窗、表格的 antdv-next 内部覆盖仍在各自 <style>，其余控件（CustomUpload、DynamicAddTable、DynamicAddRadar 等）本身没有样式块
import type { PropType } from 'vue';

import { computed, ref, watch } from 'vue';

import {
  cloneDeep,
  JsonEditor,
  useMessage,
} from '@vben/plugins/ajreport/dashboard/designer-shared';

import {
  Button,
  Collapse,
  CollapsePanel,
  Form,
  FormItem,
  Input,
  InputNumber,
  Modal,
  Radio,
  RadioGroup,
  Select,
  Slider,
  Switch,
  TextArea,
} from 'antdv-next';

import ColorPicker from './color-picker.vue';
import componentLinkage from './component-linkage.vue';
import customColorComponents from './custom-color-components.vue';
import customNameComponents from './custom-name-components.vue';
import customUpload from './custom-upload.vue';
import DynamicAddRadar from './dynamic-add-radar.vue';
import DynamicAddTable from './dynamic-add-table.vue';
import dynamicComponents from './dynamic-components.vue';
import imageSelect from './image-select.vue';
import multiIframeManager from './multi-iframe-manager.vue';

defineOptions({ name: 'DynamicForm' });

const props = defineProps({
  options: {
    type: Array as PropType<any[]>,
    default: undefined,
  },
  // 没有调用方传入，保留原来的属性：传入时整体替换表单值
  value: {
    type: [Object],
    default: () => {},
  },
  layerWidget: {
    type: Array as PropType<any[]>,
    default: () => [],
  },
  widgetParamsConfig: {
    type: Array as PropType<any[]>,
    default: () => [],
  },
  widgetIndex: {
    type: Number,
    default: -1,
  },
});
const emit = defineEmits<{
  onChanged: [formData: Record<string, any>];
}>();
const message = useMessage();

const formData = ref<Record<string, any>>({});
const inputShow = ref<Record<string, boolean>>({}); // 控制表单是否显示
const dialogVisibleStaticData = ref(false);
const staticDataError = ref(''); // 静态数据的 JSON 校验错误
const methodsVisible = ref(false);

/** 无论哪个输入框改变 都需要触发事件 将值回传 */
function changed(val: any, key: string) {
  formData.value[key] = val && val.extend ? val.value : val;

  emit('onChanged', formData.value);
  // key为当前用户操作的表单组件
  for (let i = 0; i < props.options!.length; i++) {
    const item = props.options![i];
    if (item.relactiveDom === key) {
      inputShow.value[item.name] = val === item.relactiveDomValue;
      inputShow.value = Object.assign({}, inputShow.value);
    }
  }
}

// 按输入用途去掉首尾空格的文本项：地址、数值范围、行数，以及要和选项编码、数据比较的默认值、条件值。
// 其余文本（标题、文本内容、提示语、坐标名、简介等展示文本）保留用户输入的空格
const TRIMMED_TEXT_NAMES = new Set([
  'conditionValue',
  'defaultValue',
  'linkAdress',
  'textRowsNum',
  'videoAdress',
]);

/**
 * 文本输入提交（change：失焦、回车）时的值。不在输入过程中 trim（v-model.trim 每次输入都去掉首尾空格，
 * 末尾敲的空格会被立即吞掉、只能在中间插入）；需要去空格的项在提交时去一次
 */
function normalizeText(val: any, name: string) {
  return typeof val === 'string' &&
    (TRIMMED_TEXT_NAMES.has(name) || /^(min|max)[XY]/.test(name))
    ? val.trim()
    : val;
}

/**
 * 配置默认值里的数字有不少写成字符串（如 '1920'），数字输入框只接受数字：
 * 显示时转成数字，存储的值在用户改动之前保持原样
 */
function toInputNumber(val: any) {
  if (val === '' || val === null || val === undefined) {
    return undefined;
  }
  const num = Number(val);
  return Number.isNaN(num) ? undefined : num;
}

const imageSlotNames = computed(() =>
  (props.options || [])
    .filter(
      (item) =>
        isShowForm(item, '[object Object]') && item.type === 'image-select',
    )
    .map((item) => item.name),
); // 当前配置项里的图片位（image-select）名称，按配置顺序；多于一个（如轮播图的图片1 ~ 图片6）时图片库可多选

/** 图片库多选：从当前图片位起按选中顺序依次填入后面的图片位，超出图片位个数的不填并提示，填完一次性回传 */
function fillImageSlots(name: string, urls: string[]) {
  const slots = imageSlotNames.value.slice(imageSlotNames.value.indexOf(name));
  urls.slice(0, slots.length).forEach((url, i) => {
    formData.value[slots[i]] = url;
  });
  if (urls.length > slots.length) {
    message.warning(
      `从当前图片位起只有 ${slots.length} 个图片位，其余 ${urls.length - slots.length} 张未填入`,
    );
  }
  emit('onChanged', formData.value);
}

/** 提交配置并关闭弹窗 */
function saveData() {
  emit('onChanged', formData.value);
  dialogVisibleStaticData.value = false;
  methodsVisible.value = false;
}

/** 静态数据：草稿不是合法的 JSON 时提示实际错误，不回写 */
function saveStaticData() {
  if (staticDataError.value) {
    message.error(`JSON 格式错误：${staticDataError.value}`);
    return;
  }
  saveData();
}

/** 静态数据 */
function addStaticData() {
  dialogVisibleStaticData.value = true;
}

/** 关闭弹窗 */
function handleClose() {
  dialogVisibleStaticData.value = false;
  methodsVisible.value = false;
}

/** 组件属性 数据是否展示动态还是静态数据 */
function isShowData() {
  let currentData: any = {};
  const data: any[] = [];
  for (let i = 0; i < props.options!.length; i++) {
    // 添加默认的inputShow值
    inputShow.value[props.options![i].name] = true;
    if (props.options![i].selectValue) {
      currentData = props.options![i];
    } else {
      data.push(props.options![i]);
    }
  }
  data.forEach((el) => {
    if (el.relactiveDomValue !== currentData.value) {
      inputShow.value[el.name] = false;
    }
  });
}

/**
 * 组件拖入、切换时 赋值
 * 每次只按当前配置项重建表单值，不沿用上一个组件的 formData：否则保存时会把上个组件的字段（如文本的 fontSize）混进当前组件。
 * 折叠分组里的值同样复制：颜色、名称等数组在表单里原地修改时，不改到配置项、不与其他组件共用
 */
function setDefaultValue() {
  const data: Record<string, any> = {};
  if (props.options && props.options.length > 0) {
    for (let i = 0; i < props.options.length; i++) {
      const obj = props.options[i];
      if (Object.prototype.toString.call(obj) === '[object Object]') {
        data[props.options[i].name] = cloneDeep(props.options[i].value);
      } else if (Object.prototype.toString.call(obj) === '[object Array]') {
        for (let j = 0; j < obj.length; j++) {
          const list = obj[j].list;
          list.forEach((el: any) => {
            data[el.name] = cloneDeep(el.value);
          });
        }
      }
    }
  }
  formData.value = data;
}

/**
 * 文本框提交（失焦、回车）：源 ElInput 的 change 事件，antd 的 change 每次输入都触发，这里改由 blur、pressEnter 提交；
 * 取值取表单里当前值，trim 后写回
 */
function commitText(name: string) {
  changed(normalizeText(formData.value[name], name), name);
}

/** 点清除图标（事件类型为 click）时立即提交空值 */
function handleTextChange(event: Event, name: string) {
  if (event.type === 'click') {
    commitText(name);
  }
}

/** 下拉框显示值：空串、null 按未选中显示占位符 */
function selectValue(val: any) {
  return val === '' || val === null ? undefined : val;
}

/** 是否显示 那种格式 */
function isShowForm(val: any, type: string) {
  return Object.prototype.toString.call(val) === type;
}

watch(
  () => props.value,
  (newValue) => {
    formData.value = newValue || {};
  },
);
watch(
  () => props.options,
  () => {
    setDefaultValue();
    isShowData();
  },
);

isShowData();
setDefaultValue();
</script>

<template>
  <div class="collapse-input-style">
    <Form
      :colon="false"
      label-align="left"
      :label-col="{ style: { width: '100px' } }"
      @submit.prevent
    >
      <template v-for="(item, index) in options" :key="index">
        <div v-if="isShowForm(item, '[object Object]')">
          <FormItem
            v-if="
              inputShow[item.name] &&
              item.type !== 'dycustComponents' &&
              item.type !== 'dynamic-add-table'
            "
            :label="item.label"
            :required="item.required"
          >
            <InputNumber
              v-if="item.type === 'el-input-number'"
              size="small"
              class="!w-full"
              :value="toInputNumber(formData[item.name])"
              :disabled="item.disabled"
              :min="item.options?.min"
              :max="item.options?.max"
              :precision="item.options?.precision"
              @update:value="formData[item.name] = $event"
              @change="changed($event, item.name)"
            />

            <Input
              v-if="item.type === 'el-input-text'"
              v-model:value="formData[item.name]"
              :disabled="item.disabled"
              size="small"
              placeholder="请输入内容"
              allow-clear
              @blur="commitText(item.name)"
              @change="handleTextChange($event, item.name)"
              @press-enter="commitText(item.name)"
            />

            <TextArea
              v-if="item.type === 'el-input-textarea'"
              v-model:value="formData[item.name]"
              :rows="2"
              :disabled="item.disabled"
              placeholder="请输入内容"
              @blur="commitText(item.name)"
            />

            <Switch
              v-if="item.type === 'el-switch'"
              v-model:checked="formData[item.name]"
              :disabled="item.disabled"
              @change="changed($event, item.name)"
            />
            <ColorPicker
              v-if="item.type === 'vue-color'"
              v-model:value="formData[item.name]"
              @change="(val) => changed(val, item.name)"
            />
            <customUpload
              v-if="item.type === 'custom-upload'"
              v-model:value="formData[item.name]"
              @change="changed($event, item.name)"
            />

            <imageSelect
              v-if="item.type === 'image-select'"
              v-model:value="formData[item.name]"
              :multiple="imageSlotNames.length > 1"
              @change="changed($event, item.name)"
              @select-multiple="(urls) => fillImageSlots(item.name, urls)"
            />
            <RadioGroup
              v-if="item.type === 'el-radio-group'"
              v-model:value="formData[item.name]"
              @change="(e) => changed(e.target.value, item.name)"
            >
              <Radio
                v-for="itemChild in item.selectOptions"
                :key="itemChild.code"
                :value="itemChild.code"
              >
                {{ itemChild.name }}
              </Radio>
            </RadioGroup>

            <Select
              v-if="item.type === 'el-select'"
              class="w-full"
              size="small"
              :disabled="item.disabled"
              :value="selectValue(formData[item.name])"
              :mode="item.multiple ? 'multiple' : undefined"
              allow-clear
              placeholder="请选择"
              :field-names="{ label: 'name', value: 'code' }"
              :options="item.selectOptions"
              @update:value="formData[item.name] = $event"
              @change="(val) => changed(val, item.name)"
            />

            <Slider
              v-if="item.type === 'el-slider'"
              v-model:value="formData[item.name]"
              :step="item.options == null ? 1 : item.options.step"
              :min="item.options == null ? 1 : item.options.min"
              :max="item.options == null ? 100 : item.options.max"
              :dots="item.options == null ? false : !!item.options.showStops"
              @change-complete="(val) => changed(val, item.name)"
            />

            <Button
              v-if="item.type === 'el-button'"
              type="primary"
              ghost
              size="small"
              @click="addStaticData"
            >
              编辑
            </Button>

            <Button
              v-if="item.type === 'methods'"
              type="primary"
              size="small"
              @click="methodsVisible = true"
            >
              添加事件
            </Button>

            <!-- 弹窗 -->
            <Modal
              v-if="item.type === 'el-button'"
              title="代码编辑"
              v-model:open="dialogVisibleStaticData"
              width="50%"
              @cancel="handleClose"
            >
              <JsonEditor
                v-model="formData[item.name]"
                mode="code"
                height="400px"
                @validate="
                  staticDataError = $event.valid ? '' : ($event.message ?? '')
                "
              />
              <template #footer>
                <span class="dialog-footer">
                  <Button @click="dialogVisibleStaticData = false">
                    取 消
                  </Button>
                  <Button type="primary" @click="saveStaticData">确 定</Button>
                </span>
              </template>
            </Modal>

            <Modal
              v-if="item.type === 'methods'"
              title="代码编辑"
              v-model:open="methodsVisible"
              width="50%"
              @cancel="handleClose"
            >
              <TextArea
                v-model:value="formData[item.name]"
                :rows="20"
                spellcheck="false"
              />
              <template #footer>
                <span class="dialog-footer">
                  <Button @click="methodsVisible = false">取 消</Button>
                  <Button type="primary" @click="saveData">确 定</Button>
                </span>
              </template>
            </Modal>
          </FormItem>
          <dynamicComponents
            v-if="item.type === 'dycustComponents' && inputShow[item.name]"
            v-model:form-data="formData[item.name]"
            :chart-type="item.chartType"
            :dict-key="item.dictKey"
            @change="changed($event, item.name)"
          />
          <DynamicAddTable
            v-if="item.type === 'dynamic-add-table' && inputShow[item.name]"
            v-model:form-data="formData[item.name]"
            :chart-type="item.chartType"
            @change="changed($event, item.name)"
          />
          <DynamicAddRadar
            v-if="item.type === 'dynamic-add-radar' && inputShow[item.name]"
            v-model:form-data="formData[item.name]"
            :chart-type="item.chartType"
            @change="changed($event, item.name)"
          />
          <multiIframeManager
            v-if="item.type === 'multiIframeManager'"
            v-model:form-data="formData[item.name]"
            @change="(val) => changed(val, item.name)"
          />
        </div>
        <div v-else-if="isShowForm(item, '[object Array]')">
          <Collapse accordion ghost :bordered="false">
            <CollapsePanel
              v-for="(itemChild, indexChild) in item"
              :key="indexChild"
              :header="itemChild.name"
            >
              <template
                v-for="(itemChildList, idx) in itemChild.list"
                :key="idx"
              >
                <FormItem
                  :label="itemChildList.label"
                  :required="itemChildList.required"
                >
                  <InputNumber
                    v-if="itemChildList.type === 'el-input-number'"
                    size="small"
                    class="!w-full"
                    :value="toInputNumber(formData[itemChildList.name])"
                    :disabled="item.disabled"
                    :min="itemChildList.options?.min"
                    :max="itemChildList.options?.max"
                    :precision="itemChildList.options?.precision"
                    :placeholder="itemChildList.placeholder"
                    @update:value="formData[itemChildList.name] = $event"
                    @change="changed($event, itemChildList.name)"
                  />

                  <Input
                    v-if="itemChildList.type === 'el-input-text'"
                    v-model:value="formData[itemChildList.name]"
                    :disabled="item.disabled"
                    size="small"
                    placeholder="请输入内容"
                    allow-clear
                    @blur="commitText(itemChildList.name)"
                    @change="handleTextChange($event, itemChildList.name)"
                    @press-enter="commitText(itemChildList.name)"
                  />

                  <TextArea
                    v-if="itemChildList.type === 'el-input-textarea'"
                    v-model:value="formData[itemChildList.name]"
                    :disabled="item.disabled"
                    :rows="2"
                    placeholder="请输入内容"
                    @blur="commitText(itemChildList.name)"
                  />

                  <Switch
                    v-if="itemChildList.type === 'el-switch'"
                    v-model:checked="formData[itemChildList.name]"
                    :disabled="item.disabled"
                    @change="changed($event, itemChildList.name)"
                  />

                  <ColorPicker
                    v-if="itemChildList.type === 'vue-color'"
                    v-model:value="formData[itemChildList.name]"
                    @change="(val) => changed(val, itemChildList.name)"
                  />

                  <RadioGroup
                    v-if="itemChildList.type === 'el-radio-group'"
                    v-model:value="formData[itemChildList.name]"
                    @change="(e) => changed(e.target.value, itemChildList.name)"
                  >
                    <Radio
                      v-for="it in itemChildList.selectOptions"
                      :key="it.code"
                      :value="it.code"
                    >
                      {{ it.name }}
                    </Radio>
                  </RadioGroup>

                  <Select
                    v-if="itemChildList.type === 'el-select'"
                    class="w-full"
                    size="small"
                    :value="selectValue(formData[itemChildList.name])"
                    allow-clear
                    placeholder="请选择"
                    :field-names="{ label: 'name', value: 'code' }"
                    :options="itemChildList.selectOptions"
                    @update:value="formData[itemChildList.name] = $event"
                    @change="(val) => changed(val, itemChildList.name)"
                  />

                  <Slider
                    v-if="itemChildList.type === 'el-slider'"
                    v-model:value="formData[itemChildList.name]"
                    @change-complete="(val) => changed(val, itemChildList.name)"
                  />
                </FormItem>
                <customColorComponents
                  v-if="itemChildList.type === 'customColor'"
                  v-model:form-data="formData[itemChildList.name]"
                  @change="changed($event, itemChildList.name)"
                />
                <customNameComponents
                  v-if="itemChildList.type === 'customName'"
                  v-model:form-data="formData[itemChildList.name]"
                  @change="changed($event, itemChildList.name)"
                />
                <componentLinkage
                  v-if="itemChildList.type === 'componentLinkage'"
                  v-model:form-data="formData[itemChildList.name]"
                  :layer-widget="layerWidget"
                  :widget-params-config="widgetParamsConfig"
                  :widget-index="widgetIndex"
                  @change="changed($event, itemChildList.name)"
                />
              </template>
            </CollapsePanel>
          </Collapse>
        </div>
      </template>
    </Form>
  </div>
</template>

<style lang="scss">
.aj-dashboard-designer {
  .collapse-input-style {
    .ant-form-item {
      margin-bottom: 5px;
    }

    /* antd 单选默认行高偏大，右侧配置面板里的单选行距按原版收紧到 18px */
    .ant-radio-wrapper {
      height: 18px;
      line-height: 18px;
    }

    .ant-collapse {
      background: transparent;
      border: none;
    }

    .ant-collapse > .ant-collapse-item {
      border-color: #282e3a;
    }

    .ant-collapse > .ant-collapse-item > .ant-collapse-header {
      align-items: center;
      height: 40px;
      padding: 0 16px 0 0;
      font-size: 12px;
      font-weight: 300;
      line-height: 40px;
      color: #bcc9d4;
      background: transparent;
    }

    .ant-collapse-content {
      background: transparent;
      border: none;
    }

    .ant-collapse-ghost
      > .ant-collapse-item
      > .ant-collapse-content
      > .ant-collapse-content-box {
      padding: 0;
    }
  }
}
</style>

<!-- 数据源新增和编辑表单 -->
<script lang="ts" setup>
import type {
  AjDataSourceRespVO,
  AjDataSourceSaveReqVO,
  AjDataSourceTypeRespVO,
} from '#/api/report/ajreport/data-source';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';
import { getStringDictOptions } from '@vben/hooks';

import { ElAlert, ElButton, ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createDataSource,
  getDataSource,
  getDataSourceTypeList,
  testDataSourceConnection,
  updateDataSource,
} from '#/api/report/ajreport/data-source';
import { $t } from '#/locales';

import {
  AJ_HTTP_DATA_SOURCE_TYPE,
  AUTH_FIELDS,
  getAuthFieldName,
  getConfigFieldName,
  getConnectionDefaultValues,
  useFormSchema,
} from '../data';

defineOptions({ name: 'ReportAjDataSourceForm' });

const emit = defineEmits<{ success: [] }>();
const title = computed(() => `${isUpdate.value ? '编辑' : '新增'}数据源`);
const formData = ref<AjDataSourceRespVO>();
const isUpdate = ref(false); // 打开时即确定，避免修改时详情返回前标题显示为新增

const typeList = ref<AjDataSourceTypeRespVO[]>([]); // 各类型的连接项定义：只按 type 取 fields
const currentType = ref<string>();
const testLoading = ref(false); // 测试连接中
const testPassed = ref(false); // 当前连接配置是否已测试通过：测试成功后方可保存

/** 指定类型的连接项定义 */
function getTypeFields(type?: string) {
  return typeList.value.find((item) => item.type === type)?.fields || [];
}

const showPasswordTip = computed(
  () =>
    isUpdate.value &&
    getTypeFields(currentType.value).some(
      (field) => field.inputType === 'password',
    ),
); // 修改时，当前类型有口令框则提示重新输入

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 100,
  },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
  handleValuesChange(values, fieldsChanged) {
    currentType.value = values.type;
    // 类型、连接项、鉴权项变化后，之前的测试结果作废
    if (
      fieldsChanged.some(
        (field) =>
          field === 'type' ||
          field.startsWith('config__') ||
          field.startsWith('auth__'),
      )
    ) {
      testPassed.value = false;
    }
  },
});

/** 用户切换类型：连接项、第三方鉴权重置为新类型的默认值 */
async function handleTypeChange(type: string) {
  await formApi.setValues(
    getConnectionDefaultValues(type, getTypeFields(type)),
  );
}

/** 把当前类型的连接项拼成 config 的 JSON 字符串；口令之外的文本去掉首尾空格。HTTP 数据源开启鉴权时，另加 auth */
function buildConfig(values: Record<string, any>) {
  const config: Record<string, any> = {};
  for (const field of getTypeFields(values.type)) {
    const value = String(
      values[getConfigFieldName(values.type, field.name)] ?? '',
    );
    config[field.name] = field.inputType === 'password' ? value : value.trim();
  }
  if (
    values.type === AJ_HTTP_DATA_SOURCE_TYPE &&
    values[getAuthFieldName('enabled')]
  ) {
    const auth: Record<string, string> = {};
    for (const name of AUTH_FIELDS) {
      const value = String(values[getAuthFieldName(name)] ?? '');
      // 请求体、令牌前缀原样保留，例如说「Bearer 」的末尾空格
      auth[name] =
        name === 'body' || name === 'tokenPrefix' ? value : value.trim();
    }
    config.auth = auth;
  }
  return JSON.stringify(config);
}

/** 按已保存的数据生成表单值：以类型默认值为底回填已保存的值；口令不回显，一律置空；鉴权请求头、请求体同口令 */
function buildFormValues(data: AjDataSourceRespVO) {
  const saved: Record<string, any> = data.config ? JSON.parse(data.config) : {};
  const { config: _config, ...rest } = data;
  const values: Record<string, any> = {
    ...getConnectionDefaultValues(data.type, getTypeFields(data.type)),
    ...rest,
  };
  for (const field of getTypeFields(data.type)) {
    const value = field.inputType === 'password' ? '' : saved[field.name];
    if (value !== undefined && value !== null) {
      values[getConfigFieldName(data.type, field.name)] = String(value);
    }
  }
  const savedAuth = saved.auth;
  if (savedAuth) {
    values[getAuthFieldName('enabled')] = true;
    for (const name of AUTH_FIELDS) {
      values[getAuthFieldName(name)] =
        name === 'header' || name === 'body' ? '' : (savedAuth[name] ?? '');
    }
  }
  return values;
}

/** 测试连接：只按提交的类型、配置测试 */
async function handleTest() {
  const { valid } = await formApi.validate();
  if (!valid) {
    return;
  }
  const values = await formApi.getValues();
  testLoading.value = true;
  modalApi.lock();
  try {
    await testDataSourceConnection({
      type: values.type,
      config: buildConfig(values),
    });
    testPassed.value = true;
    ElMessage.success('测试成功！');
  } catch {
    testPassed.value = false;
  } finally {
    testLoading.value = false;
    modalApi.unlock();
  }
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    if (!testPassed.value) {
      ElMessage.error('测试结果为成功后方可保存！');
      return;
    }
    modalApi.lock();
    try {
      // 提交表单
      const values = await formApi.getValues();
      const data: AjDataSourceSaveReqVO = {
        id: values.id,
        version: values.version,
        code: values.code,
        name: values.name,
        description: values.description,
        type: values.type,
        status: values.status,
        config: buildConfig(values),
      };
      await (isUpdate.value ? updateDataSource(data) : createDataSource(data));
      // 关闭并提示
      await modalApi.close();
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      isUpdate.value = false;
      testPassed.value = false;
      return;
    }
    const data = modalApi.getData() as AjDataSourceRespVO | null;
    isUpdate.value = !!data?.id;
    modalApi.lock();
    try {
      // 加载各类型的连接项定义，生成连接项的表单
      typeList.value = await getDataSourceTypeList();
      await formApi.setState({
        schema: useFormSchema(typeList.value, isUpdate.value, handleTypeChange),
      });
      if (data?.id) {
        // 修改时，设置数据
        const dataSource = await getDataSource(data.id);
        if (!dataSource) {
          ElMessage.warning('记录不存在或已删除');
          await modalApi.close();
          return;
        }
        formData.value = dataSource;
        await formApi.setValues(buildFormValues(formData.value));
      } else {
        // 新增时，默认选中字典的第一个类型，并设置它的连接项、第三方鉴权默认值
        const type = getStringDictOptions(
          DICT_TYPE.REPORT_AJ_DATA_SOURCE_TYPE,
        )[0]?.value;
        if (type) {
          await formApi.setValues({
            type,
            ...getConnectionDefaultValues(type, getTypeFields(type)),
          });
        }
      }
    } catch (error) {
      await modalApi.close();
      throw error;
    } finally {
      testPassed.value = false;
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-1/2">
    <ElAlert
      v-if="showPasswordTip"
      class="mx-4 mb-4"
      :closable="false"
      title="已保存的密码不回显，修改时请重新输入密码，测试通过后保存；留空表示该数据源不使用密码"
      type="info"
      show-icon
    />
    <Form class="mx-4" />
    <template #prepend-footer>
      <div class="flex flex-auto items-center">
        <ElButton
          type="warning"
          :disabled="!currentType"
          :loading="testLoading"
          @click="handleTest"
        >
          测试
        </ElButton>
      </div>
    </template>
  </Modal>
</template>

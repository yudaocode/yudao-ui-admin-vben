<script lang="ts" setup>
import type { FormField } from './data';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { BpmProcessInstanceApi } from '#/api/bpm/processInstance';

import { h, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { DocAlert, Page, prompt } from '@vben/common-ui';

import { ElInput, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getProcessDefinition } from '#/api/bpm/definition';
import {
  cancelProcessInstanceByAdmin,
  getProcessInstanceManagerPage,
} from '#/api/bpm/processInstance';
import { collectFieldRules, parseFormFields } from '#/components/form-create';

import {
  buildFormFieldsParams,
  getFormFieldQueryOp,
  useGridColumns,
  useGridFormSchema,
} from './data';

defineOptions({ name: 'BpmProcessInstanceReport' });

const router = useRouter();
const { query } = useRoute();
const processDefinitionId = query.processDefinitionId as string;

const formFields = ref<FormField[]>([]);
let latestQuery: Promise<any> | undefined; // 最近一次的列表请求；较早的请求返回时，改为等待它的结果，避免覆盖较新的结果

/** 获取流程定义 */
async function getProcessDefinitionData() {
  const processDefinition = await getProcessDefinition(processDefinitionId);
  if (processDefinition?.formFields) {
    formFields.value = parseFormCreateFields(processDefinition.formFields);
  }
}

/** 解析表单字段，并设置每个字段的查询方式（queryOp） */
function parseFormCreateFields(formFields?: string[]) {
  const result: Array<Record<string, any>> = [];
  const rules: Array<Record<string, any>> = [];
  if (formFields) {
    formFields.forEach((fieldStr: string) => {
      try {
        const rule = JSON.parse(fieldStr);
        parseFormFields(rule, result);
        rules.push(rule);
      } catch (error) {
        console.error('解析表单字段失败', error);
      }
    });
  }
  const ruleMap = new Map<string, Record<string, any>>(
    collectFieldRules(rules).map((rule) => [rule.field, rule]),
  );
  return result.map((item) => {
    const rule = ruleMap.get(item.field);
    return {
      ...item,
      queryOp: rule ? getFormFieldQueryOp(rule) : undefined,
      precision: rule?.props?.precision,
    } as FormField;
  });
}

/** 刷新表格 */
function handleRefresh() {
  gridApi.query();
}

/** 查看详情 */
function handleDetail(row: BpmProcessInstanceApi.ProcessInstance) {
  router.push({
    name: 'BpmProcessInstanceDetail',
    query: { id: row.id },
  });
}

/** 取消流程实例 */
function handleCancel(row: BpmProcessInstanceApi.ProcessInstance) {
  prompt({
    component: () => {
      return h(ElInput, {
        placeholder: '请输入取消原因',
        clearable: true,
        rows: 2,
        type: 'textarea',
      });
    },
    content: '请输入取消原因',
    title: '取消流程',
    modelPropName: 'modelValue',
  }).then(async (reason) => {
    const cancelReason = reason?.trim();
    if (!cancelReason) {
      ElMessage.warning('请输入取消原因');
      return;
    }
    if (cancelReason) {
      await cancelProcessInstanceByAdmin(row.id, cancelReason);
      ElMessage.success('取消成功');
      handleRefresh();
    }
  });
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          const { formFieldsParams = {}, ...restValues } = formValues || {};
          const params = {
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...restValues,
            processDefinitionKey: query.processDefinitionKey,
            formFieldsParams: JSON.stringify(
              buildFormFieldsParams(formFields.value, formFieldsParams),
            ),
          };
          let currentQuery = getProcessInstanceManagerPage(params);
          latestQuery = currentQuery;
          let result = await currentQuery;
          while (latestQuery && currentQuery !== latestQuery) {
            currentQuery = latestQuery;
            result = await currentQuery;
          }
          return result;
        },
      },
    },
  } as VxeTableGridOptions<BpmProcessInstanceApi.ProcessInstance>,
});

/** 初始化 */
onMounted(async () => {
  // 获取流程定义
  await getProcessDefinitionData();
  // 更新表单配置、表格列配置
  gridApi.formApi.setState({
    schema: useGridFormSchema(formFields.value),
  });
  await gridApi.grid.reloadColumn(useGridColumns(formFields.value) as any[]);
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="流程实例报表" url="https://doc.iocoder.cn/bpm/" />
    </template>
    <Grid table-title="流程实例列表">
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '详情',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.VIEW,
              auth: ['bpm:process-instance:query'],
              onClick: handleDetail.bind(null, row),
            },
            {
              label: '取消',
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['bpm:process-instance:cancel-by-admin'],
              ifShow: row.status === 1,
              onClick: handleCancel.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>

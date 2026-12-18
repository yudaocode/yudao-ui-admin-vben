<script lang="ts" setup>
import type { UploadProps } from 'ant-design-vue';

import { computed, reactive, ref, watch } from 'vue';

import {
  DashboardApi as FileApi,
  Icon,
  useMessage,
  useUpload,
} from '@vben/plugins/ajreport/dashboard/designer-shared';

import {
  Button,
  Image,
  Input,
  Modal,
  Pagination,
  Table,
  Upload,
} from 'ant-design-vue';

defineOptions({ name: 'ImageSelect' });

const props = withDefaults(
  defineProps<{
    value?: string;
    // 同一表单里有多个图片位（如轮播图）时为 true：可勾选多张，提交时发出 select-multiple（按勾选顺序的地址列表），
    // 由表单从当前图片位起依次填入；单图参数为 false，仍只选一张
    multiple?: boolean;
  }>(),
  {
    value: '',
    multiple: false,
  },
);
const emit = defineEmits<{
  'update:value': [url: string];
  change: [url: string];
  selectMultiple: [value: any[]];
}>();

const columns = [
  { title: '序号', key: 'index', width: 80, align: 'center' as const },
  { title: '图片缩略图', key: 'url', align: 'center' as const },
]; // 表格列：序号、图片缩略图（id 列不显示）

const message = useMessage();
const imgUrl = ref('');
const isShow = ref(false);
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
});
const currentRow = ref<any>(null); // 表格中当前选中的记录
const checkedKeys = ref<any[]>([]); // 多图位时勾选的记录主键，按勾选顺序
const rowCache = new Map<any, any>(); // 主键到记录，翻页后仍能取到已勾选记录的地址
const records = ref<any[]>([]); // 接口返回的记录列表
const total = ref(0); // 接口返回的总条数
let focusValue = ''; // 输入框获得焦点时的值，失焦、回车时与之比较，有变化才提交

watch(
  () => props.value,
  (val) => {
    imgUrl.value = val || '';
  },
  { immediate: true },
);

/** 回传选中的地址 */
function emitValue(url: string) {
  emit('update:value', url);
  emit('change', url);
}

/** 打开图片选择弹窗 */
function openFileDialog() {
  isShow.value = true;
  handleQueryPageList();
}

/** 每页size改变时 */
function handleSizeChange(size: number) {
  if (size === queryParams.pageSize) {
    return;
  }
  queryParams.pageNo = 1;
  queryParams.pageSize = size;
  handleQueryPageList();
}

/** 页码、页大小改变：change 同时带页大小（页大小变化也只触发这一个事件，不再另听 showSizeChange），页大小变化时交给 handleSizeChange */
function handleCurrentChange(pageNo: number, size?: number) {
  if (size && size !== queryParams.pageSize) {
    handleSizeChange(size);
    return;
  }
  if (pageNo === queryParams.pageNo) {
    return;
  }
  queryParams.pageNo = pageNo;
  handleQueryPageList();
}

/** 列表查询：宿主文件服务的图片分页 */
async function handleQueryPageList() {
  let data;
  try {
    data = await FileApi.getFilePage({
      pageNo: queryParams.pageNo,
      pageSize: queryParams.pageSize,
      type: 'image', // 只查图片（宿主 host.api.getFilePage 的参数）
    });
  } catch {
    return; // 失败时宿主请求封装已提示，列表保持原样
  }
  records.value = data.list;
  total.value = data.total;
  data.list.forEach((row: any) => rowCache.set(row.id, row));
}

/** Upload 的 customRequest：上传走宿主文件服务，成功后刷新列表 */
const handleUploadRequest: UploadProps['customRequest'] = async (options) => {
  const file = options.file as File;
  let uploaded = false;
  try {
    // 上传后马上刷新文件列表：前端直连上传时要等文件登记完成，否则新图还不在列表里
    await useUpload(undefined, { waitForFileRecord: true }).httpRequest(file);
    uploaded = true;
    options.onSuccess?.({}, file as any);
  } catch (error: any) {
    message.error(error?.message || '上传失败！');
    options.onError?.(error);
  }
  if (uploaded) {
    // 触发查询按钮
    handleQueryPageList();
  }
};

const rowSelection = computed(() =>
  props.multiple
    ? {
        selectedRowKeys: checkedKeys.value,
        preserveSelectedRowKeys: true,
        onChange: (keys: any[], rows: any[]) => {
          rows.forEach((row) => rowCache.set(row.id, row));
          checkedKeys.value = keys;
        },
      }
    : undefined,
); // 多图位才可勾选多张；翻页后保留已勾选的

/** 当前行高亮的类名 */
function rowClassName(row: any) {
  return currentRow.value && currentRow.value.id === row.id
    ? 'image-select-current-row'
    : '';
}

/** 行单击选中当前行、双击只选这一张 */
function customRow(row: any) {
  return {
    onClick: () => {
      currentRow.value = row;
    },
    onDblclick: () => handleSelectionDblclick(row),
  };
}

/** 双击：只选这一张填入当前图片位（多图位时也不带上已勾选的） */
function handleSelectionDblclick(row: any) {
  currentRow.value = row;
  submitCurrentRow();
}

/** 提交：多图位且勾选了图片时按勾选顺序整体回传，否则按当前行选一张 */
function submitSelect() {
  if (props.multiple && checkedKeys.value.length > 0) {
    emit(
      'selectMultiple',
      checkedKeys.value.map((key) => rowCache.get(key)?.url),
    );
    closeDialog();
    return;
  }
  submitCurrentRow();
}

/** 选当前行这一张，填入当前图片位 */
function submitCurrentRow() {
  if (!currentRow.value) {
    message.warning('请选择图片');
    return;
  }
  imgUrl.value = currentRow.value.url;
  emitValue(currentRow.value.url);
  closeDialog();
}

/**
 * 输入过程中：去掉首尾空格（同原来的 v-model.trim），只更新表单值，不触发 change（组件在提交时才刷新）；
 * 点清除按钮时（事件类型为 click）按 ele 的 clear 行为立即提交
 */
function inputUrl(e: any) {
  imgUrl.value = (e?.target?.value || '').trim();
  emit('update:value', imgUrl.value);
  if (e?.type === 'click') {
    focusValue = imgUrl.value;
    emit('change', imgUrl.value);
  }
}

/** 聚焦时记下当前地址，失焦时据此判断是否变化 */
function handleFocus() {
  focusValue = imgUrl.value;
}

/** 失焦、回车时提交（值有变化才提交） */
function changeInput() {
  imgUrl.value = imgUrl.value.trim();
  if (imgUrl.value === focusValue) {
    return;
  }
  focusValue = imgUrl.value;
  emitValue(imgUrl.value);
}

/** 弹窗关闭之前需要执行的逻辑 */
function closeDialog() {
  records.value = [];
  total.value = 0;
  isShow.value = false;
  currentRow.value = null;
  checkedKeys.value = [];
  rowCache.clear();
}
</script>

<template>
  <div>
    <!-- 输入时同步回表单值（同表单里的文本输入框），失焦、回车时再提交：切换组件后输入框随表单值换成新组件的地址 -->
    <Input
      allow-clear
      :value="imgUrl"
      @blur="changeInput"
      @change="inputUrl"
      @focus="handleFocus"
      @press-enter="changeInput"
    >
      <template #addonAfter>
        <!-- 文件夹图标用设计器随包加载的 iconfont（同源），原生按钮可键盘操作 -->
        <button
          aria-label="选择图片"
          class="aj-image-select-trigger"
          title="选择图片"
          type="button"
          @click="openFileDialog"
        >
          <i aria-hidden="true" class="iconfont iconfolder-o"></i>
        </button>
      </template>
    </Input>
    <Modal
      v-model:open="isShow"
      destroy-on-close
      :footer="null"
      :mask-closable="false"
      title="图片选择"
      width="60%"
      wrap-class-name="aj-dashboard-designer-modal image-select-dialog"
      @cancel="closeDialog"
    >
      <div v-if="isShow">
        <div class="mb-[20px]">
          <!-- 可一次选多张，每张分别走宿主文件服务上传 -->
          <Upload
            accept="image/*"
            class="mr-[12px] inline-block align-top"
            :custom-request="handleUploadRequest"
            :file-list="[]"
            multiple
            :show-upload-list="false"
          >
            <Button type="primary"> <Icon icon="ep:upload" />文件上传 </Button>
          </Upload>
          <Button class="mr-[8px]" type="primary" @click="submitSelect">
            提交
          </Button>
          <Button @click="closeDialog">取消</Button>
          <span v-if="multiple" class="ml-[12px] text-[12px] text-[#c0c4cc]">
            勾选多张时，从当前图片位起按勾选顺序依次填入后面的图片位
          </span>
        </div>

        <div>
          <div>
            <Table
              bordered
              :columns="columns"
              :custom-row="customRow"
              :data-source="records"
              :pagination="false"
              row-key="id"
              :row-class-name="rowClassName"
              :row-selection="rowSelection"
              size="small"
            >
              <template #bodyCell="{ column, record, index }">
                <template v-if="column.key === 'index'">
                  {{
                    (queryParams.pageNo - 1) * queryParams.pageSize + index + 1
                  }}
                </template>
                <template v-else-if="column.key === 'url'">
                  <Image
                    :height="80"
                    :preview="{ src: record.url }"
                    :src="record.url"
                    style="object-fit: contain"
                    :width="120"
                  />
                </template>
              </template>
            </Table>

            <div class="mt-[20px] text-right">
              <Pagination
                v-show="total > 0"
                :current="queryParams.pageNo"
                :page-size="queryParams.pageSize"
                :page-size-options="['10', '20', '30', '50']"
                show-quick-jumper
                show-size-changer
                :show-total="(count: number) => `共 ${count} 条`"
                :total="total"
                @change="handleCurrentChange"
              />
            </div>
          </div>
        </div>
      </div>
    </Modal>
  </div>
</template>

<style lang="scss">
/* 「图片地址」后缀的选择按钮：去掉原生按钮外观，保留键盘焦点轮廓 */
.aj-dashboard-designer .aj-image-select-trigger {
  display: inline-flex;
  align-items: center;
  padding: 0;
  color: inherit;
  cursor: pointer;
  background: transparent;
  border: 0;
}

/* 弹窗挂在 body 下（Modal 默认 teleport），样式限定在弹窗自己的类名下 */
.image-select-dialog {
  /* 与原版一致：深色弹窗、蓝色标题栏 */
  .ant-modal-content {
    padding: 0;
    background: #1b1e25;
  }

  .ant-modal-header {
    padding: 16px;
    margin-bottom: 0;
    background-color: rgb(48 77 167);
  }

  .ant-modal-title {
    color: #fff;
    background: transparent;
  }

  .ant-modal-close,
  .ant-modal-close:hover {
    color: #fff;
  }

  .ant-modal-body {
    max-height: calc(90vh - 120px);
    padding: 20px;
    overflow-y: auto;
    color: #c0c4cc;
  }

  /* 表格当前行 */
  .ant-table-tbody > tr.image-select-current-row > td {
    color: #fff !important;
    background-color: #409eff !important;
  }
}
</style>

<script lang="ts" setup>
import type { UploadProps, UploadRawFile } from 'element-plus';

import type { Reply } from './types';

import type { MpMaterialUploadRespVO } from '#/api/mp/material';

import { computed, reactive, ref } from 'vue';

import { IconifyIcon } from '@vben/icons';

import { ElButton, ElCol, ElDialog, ElRow, ElUpload } from 'element-plus';

import { uploadTemporaryMaterial } from '#/api/mp/material';
import MaterialSelect from '#/views/mp/components/wx-material-select/wx-material-select.vue';
import { UploadType, useBeforeUpload } from '#/views/mp/hooks/use-upload';

defineOptions({ name: 'TabImage' });

const props = defineProps<{
  modelValue: Reply;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: Reply];
}>();

const reply = computed<Reply>({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val),
});

const showDialog = ref(false);
const fileList = ref([]);
const uploadData = reactive({
  accountId: reply.value.accountId,
  introduction: '',
  title: '',
  type: 'image',
});

/** 图片上传前校验 */
function beforeImageUpload(rawFile: UploadRawFile) {
  return useBeforeUpload(UploadType.Image, 2)(rawFile);
}

/** 自定义上传：上传临时素材 */
const httpRequest: UploadProps['httpRequest'] = (options) =>
  uploadTemporaryMaterial(options.file, uploadData, (e) => {
    const percent = e.total ? Math.trunc((e.loaded / e.total) * 100) : 0;
    options.onProgress(
      Object.assign(
        new ProgressEvent('progress', {
          lengthComputable: true,
          loaded: e.loaded,
          total: e.total ?? 0,
        }),
        { percent },
      ),
    );
  });

/** 上传成功 */
function onUploadSuccess(res: MpMaterialUploadRespVO) {
  // 清空上传时的各种数据
  fileList.value = [];
  uploadData.title = '';
  uploadData.introduction = '';

  // 上传好的文件，本质是个素材，所以可以进行选中
  selectMaterial(res);
}

/** 删除图片 */
function onDelete() {
  reply.value.mediaId = null;
  reply.value.url = null;
  reply.value.name = null;
}

/** 选择素材 */
function selectMaterial(item: any) {
  showDialog.value = false;
  reply.value.mediaId = item.mediaId;
  reply.value.url = item.url;
  reply.value.name = item.name;
}
</script>

<template>
  <div>
    <!-- 情况一：已经选择好素材、或者上传好图片 -->
    <div
      class="mx-auto mb-[10px] w-[280px] border border-[#eaeaea] p-[10px]"
      v-if="reply.url"
    >
      <img class="w-full" :src="reply.url" />
      <p
        class="overflow-hidden text-ellipsis whitespace-nowrap text-center text-xs"
        v-if="reply.name"
      >
        {{ reply.name }}
      </p>
      <ElRow class="pt-[10px] text-center" justify="center">
        <ElButton type="danger" circle @click="onDelete">
          <IconifyIcon icon="lucide:trash-2" />
        </ElButton>
      </ElRow>
    </div>
    <!-- 情况二：未做完上述操作 -->
    <ElRow v-else class="text-center" align="middle">
      <!-- 选择素材 -->
      <ElCol
        :span="12"
        class="h-[160px] w-[49.5%] border border-[rgb(234,234,234)] py-[50px]"
      >
        <ElButton type="success" @click="showDialog = true">
          素材库选择 <IconifyIcon icon="lucide:circle-check" />
        </ElButton>
        <ElDialog
          title="选择图片"
          v-model="showDialog"
          width="90%"
          append-to-body
          destroy-on-close
        >
          <MaterialSelect
            type="image"
            :account-id="reply.accountId"
            @select-material="selectMaterial"
          />
        </ElDialog>
      </ElCol>
      <!-- 文件上传 -->
      <ElCol
        :span="12"
        class="float-right h-[160px] w-[49.5%] border border-[rgb(234,234,234)] py-[50px]"
      >
        <ElUpload
          :http-request="httpRequest"
          multiple
          :limit="1"
          :file-list="fileList"
          :before-upload="beforeImageUpload"
          :on-success="onUploadSuccess"
        >
          <ElButton type="primary">上传图片</ElButton>
          <template #tip>
            <span>
              <div class="text-center leading-[18px]">
                支持 bmp/png/jpeg/jpg/gif 格式，大小不超过 2M
              </div>
            </span>
          </template>
        </ElUpload>
      </ElCol>
    </ElRow>
  </div>
</template>

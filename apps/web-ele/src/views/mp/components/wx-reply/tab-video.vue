<script lang="ts" setup>
import type { UploadProps, UploadRawFile } from 'element-plus';

import type { Reply } from './types';

import type { MpMaterialUploadRespVO } from '#/api/mp/material';

import { computed, reactive, ref } from 'vue';

import { IconifyIcon } from '@vben/icons';

import {
  ElButton,
  ElCol,
  ElDialog,
  ElInput,
  ElRow,
  ElUpload,
} from 'element-plus';

import { uploadTemporaryMaterial } from '#/api/mp/material';
import MaterialSelect from '#/views/mp/components/wx-material-select/wx-material-select.vue';
import VideoPlayer from '#/views/mp/components/wx-video-play/wx-video-play.vue';
import { UploadType, useBeforeUpload } from '#/views/mp/hooks/use-upload';

defineOptions({ name: 'TabVideo' });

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
  type: 'video',
});

/** 视频上传前校验 */
function beforeVideoUpload(rawFile: UploadRawFile) {
  return useBeforeUpload(UploadType.Video, 10)(rawFile);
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

  selectMaterial(res);
}

/** 选择素材后设置 */
function selectMaterial(item: any) {
  showDialog.value = false;

  reply.value.mediaId = item.mediaId;
  reply.value.url = item.url;
  reply.value.name = item.name;

  // title、introduction：从 item 到 tempObjItem，因为素材里有 title、introduction
  if (item.title) {
    reply.value.title = item.title || '';
  }
  if (item.introduction) {
    reply.value.description = item.introduction || '';
  }
}
</script>

<template>
  <div>
    <ElRow>
      <ElInput
        :model-value="reply.title || undefined"
        class="mb-[2%]"
        placeholder="请输入标题"
        @update:model-value="(val) => (reply.title = val || null)"
      />
      <ElInput
        class="mb-[2%]"
        :model-value="reply.description || undefined"
        placeholder="请输入描述"
        @update:model-value="(val) => (reply.description = val || null)"
      />
      <ElRow class="w-full pt-[10px] text-center" justify="center">
        <VideoPlayer v-if="reply.url" :url="reply.url" />
      </ElRow>
      <ElCol>
        <ElRow class="text-center" align="middle">
          <!-- 选择素材 -->
          <ElCol :span="12">
            <ElButton type="success" @click="showDialog = true">
              素材库选择 <IconifyIcon icon="lucide:circle-check" />
            </ElButton>
            <ElDialog
              title="选择视频"
              v-model="showDialog"
              width="90%"
              append-to-body
              destroy-on-close
            >
              <MaterialSelect
                type="video"
                :account-id="reply.accountId"
                @select-material="selectMaterial"
              />
            </ElDialog>
          </ElCol>
          <!-- 文件上传 -->
          <ElCol :span="12">
            <ElUpload
              :http-request="httpRequest"
              multiple
              :limit="1"
              :file-list="fileList"
              :before-upload="beforeVideoUpload"
              :on-success="onUploadSuccess"
            >
              <ElButton type="primary">
                新建视频 <IconifyIcon icon="lucide:upload" />
              </ElButton>
            </ElUpload>
          </ElCol>
        </ElRow>
      </ElCol>
    </ElRow>
  </div>
</template>

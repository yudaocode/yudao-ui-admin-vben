<script lang="ts" setup>
import type { UploadProps, UploadRawFile } from 'element-plus';

import type { Reply } from './types';

import type { MpMaterialUploadRespVO } from '#/api/mp/material';

import { computed, reactive, ref } from 'vue';

import { IconifyIcon } from '@vben/icons';

import { ElButton, ElCol, ElDialog, ElRow, ElUpload } from 'element-plus';

import { uploadTemporaryMaterial } from '#/api/mp/material';
import MaterialSelect from '#/views/mp/components/wx-material-select/wx-material-select.vue';
import VoicePlayer from '#/views/mp/components/wx-voice-play/wx-voice-play.vue';
import { UploadType, useBeforeUpload } from '#/views/mp/hooks/use-upload';

defineOptions({ name: 'TabVoice' });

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
  type: 'voice',
});

/** 语音上传前校验 */
function beforeVoiceUpload(rawFile: UploadRawFile) {
  return useBeforeUpload(UploadType.Voice, 2)(rawFile);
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

/** 删除语音 */
function onDelete() {
  reply.value.mediaId = null;
  reply.value.url = null;
  reply.value.name = null;
}

/** 选择素材 */
function selectMaterial(item: Pick<Reply, 'mediaId' | 'name' | 'url'>) {
  showDialog.value = false;

  // reply.value.type = ReplyType.Voice
  reply.value.mediaId = item.mediaId;
  reply.value.url = item.url;
  reply.value.name = item.name;
}
</script>
<template>
  <div>
    <div
      class="mx-auto mb-[10px] border border-[#eaeaea] p-[10px]"
      v-if="reply.url"
    >
      <p
        class="overflow-hidden text-ellipsis whitespace-nowrap text-center text-xs"
      >
        {{ reply.name }}
      </p>
      <ElRow class="w-full pt-[10px] text-center" justify="center">
        <VoicePlayer :url="reply.url" />
      </ElRow>
      <ElRow class="w-full pt-[10px] text-center" justify="center">
        <ElButton type="danger" circle @click="onDelete">
          <IconifyIcon icon="lucide:trash-2" />
        </ElButton>
      </ElRow>
    </div>
    <ElRow v-else class="text-center">
      <!-- 选择素材 -->
      <ElCol
        :span="12"
        class="h-[160px] w-[49.5%] border border-[rgb(234,234,234)] py-[50px]"
      >
        <ElButton type="success" @click="showDialog = true">
          素材库选择<IconifyIcon icon="lucide:circle-check" />
        </ElButton>
        <ElDialog
          title="选择语音"
          v-model="showDialog"
          width="90%"
          append-to-body
          destroy-on-close
        >
          <MaterialSelect
            type="voice"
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
          :before-upload="beforeVoiceUpload"
          :on-success="onUploadSuccess"
        >
          <ElButton type="primary">点击上传</ElButton>
          <template #tip>
            <div class="text-center leading-[18px]">
              格式支持 mp3/wma/wav/amr，文件大小不超过 2M，播放长度不超过 60s
            </div>
          </template>
        </ElUpload>
      </ElCol>
    </ElRow>
  </div>
</template>

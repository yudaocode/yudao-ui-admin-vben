<script lang="ts" setup>
import { ref } from 'vue';

import {
  useMessage,
  useUpload,
} from '@vben/plugins/ajreport/dashboard/designer-shared';

import { Input } from 'ant-design-vue';

defineOptions({ name: 'CustomUpload' });

const props = defineProps({
  value: {
    type: String,
    default: '',
  },
});
const emit = defineEmits(['update:value', 'change']);

const message = useMessage();
const uploadImgUrl = ref(props.value);
const fileInputRef = ref<HTMLInputElement>();

/** 回传当前地址 */
const emitValue = () => {
  emit('update:value', uploadImgUrl.value);
  emit('change', uploadImgUrl.value);
};

/** 选择文件后：只接受图片 */
const getImages = (event: Event) => {
  const file = (event.target as HTMLInputElement).files![0];
  if (!file) return;
  const type = file.type.split('/')[0];
  if (type === 'image') {
    upload(file);
  } else {
    message.warning('只能上传图片格式');
  }
};

/** 上传走宿主文件服务，直接使用返回的完整地址 */
const upload = async (file: File) => {
  let res;
  try {
    // 只用到 file、filename 两项，源 el-upload 的其余回调这里没有
    res = await useUpload().httpRequest({
      file,
      filename: file.name,
    } as unknown as Parameters<ReturnType<typeof useUpload>['httpRequest']>[0]);
  } catch (error: any) {
    message.error(error?.message || '上传失败！');
    return;
  }
  uploadImgUrl.value = res.data;
  emitValue();
};

/** 手动输入或清空地址（失焦、回车、点清除时提交，输入中不 trim） */
const changeInput = () => {
  const val = (uploadImgUrl.value || '').trim();
  uploadImgUrl.value = val;
  if (!val && fileInputRef.value) {
    fileInputRef.value.value = '';
  }
  emitValue();
};

/** 点清除图标（事件类型为 click）时立即提交空值 */
const handleChange = (event: Event) => {
  if (event.type === 'click' && !uploadImgUrl.value) {
    changeInput();
  }
};
</script>
<template>
  <div>
    <Input
      v-model:value="uploadImgUrl"
      allow-clear
      size="small"
      @blur="changeInput"
      @change="handleChange"
      @press-enter="changeInput"
    >
      <template #addonAfter>
        <span class="aj-upload-addon">
          <i class="iconfont iconfolder-o"></i>
          <input
            type="file"
            class="file"
            ref="fileInputRef"
            @change="getImages"
          />
        </span>
      </template>
    </Input>
  </div>
</template>

<style lang="scss" scoped>
/* 透明文件选择框（.file，全局样式为绝对定位）以此为定位基准，铺满后缀按钮 */
.aj-upload-addon {
  position: relative;
  display: inline-block;
  overflow: hidden;
}
</style>

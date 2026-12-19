<!-- 跟进记录新增表单 -->
<script lang="ts" setup>
import type { CrmBusinessRespVO } from '#/api/crm/business';
import type { CrmContactRespVO } from '#/api/crm/contact';
import type {
  CrmFollowUpRecordRespVO,
  CrmFollowUpRecordSaveReqVO,
} from '#/api/crm/followup';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElButton, ElMessage, ElTag } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { createFollowUpRecord } from '#/api/crm/followup';
import { $t } from '#/locales';
import BusinessListModal from '#/views/crm/business/components/detail-list-modal.vue';
import ContactListModal from '#/views/crm/contact/components/detail-list-modal.vue';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const bizId = ref<number>();
const bizType = ref<number>();
const contacts = ref<Pick<CrmContactRespVO, 'id' | 'name'>[]>([]);
const businesses = ref<Pick<CrmBusinessRespVO, 'id' | 'name'>[]>([]);

const [ContactModal, contactModalApi] = useVbenModal({
  connectedComponent: ContactListModal,
  destroyOnClose: true,
});

const [BusinessModal, businessModalApi] = useVbenModal({
  connectedComponent: BusinessListModal,
  destroyOnClose: true,
});

/** 添加选中的联系人 */
function handleAddContacts(_contactIds: number[], rows: CrmContactRespVO[]) {
  rows.forEach((row) => {
    if (!contacts.value.some((item) => item.id === row.id)) {
      contacts.value.push(row);
    }
  });
}

/** 移除联系人 */
function handleRemoveContact(id: number) {
  contacts.value = contacts.value.filter((item) => item.id !== id);
}

/** 添加选中的商机 */
function handleAddBusinesses(
  _businessIds: number[],
  rows: CrmBusinessRespVO[],
) {
  rows.forEach((row) => {
    if (!businesses.value.some((item) => item.id === row.id)) {
      businesses.value.push(row);
    }
  });
}

/** 移除商机 */
function handleRemoveBusiness(id: number) {
  businesses.value = businesses.value.filter((item) => item.id !== id);
}

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 120,
  },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const data = (await formApi.getValues()) as CrmFollowUpRecordSaveReqVO;
      data.contactIds = contacts.value.map((item) => item.id);
      data.businessIds = businesses.value.map((item) => item.id);
      await createFollowUpRecord(data);
      await modalApi.close();
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const data = modalApi.getData() as CrmFollowUpRecordRespVO;
    if (!data) {
      return;
    }
    if (data.bizId && data.bizType) {
      bizId.value = data.bizId;
      bizType.value = data.bizType;
    }
    contacts.value = data.contacts ?? [];
    businesses.value = data.businesses ?? [];
    modalApi.lock();
    try {
      await formApi.setValues(data);
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal title="添加跟进记录" class="w-2/5">
    <ContactModal :customer-id="bizId" @success="handleAddContacts" />
    <BusinessModal :customer-id="bizId" @success="handleAddBusinesses" />
    <Form class="mx-4">
      <template #contactIds>
        <div class="flex flex-wrap items-center gap-2">
          <ElButton @click="contactModalApi.open()">添加联系人</ElButton>
          <ElTag
            v-for="contact in contacts"
            :key="contact.id"
            closable
            @close="handleRemoveContact(contact.id)"
          >
            {{ contact.name }}
          </ElTag>
        </div>
      </template>
      <template #businessIds>
        <div class="flex flex-wrap items-center gap-2">
          <ElButton @click="businessModalApi.open()">添加商机</ElButton>
          <ElTag
            v-for="business in businesses"
            :key="business.id"
            closable
            @close="handleRemoveBusiness(business.id)"
          >
            {{ business.name }}
          </ElTag>
        </div>
      </template>
    </Form>
  </Modal>
</template>

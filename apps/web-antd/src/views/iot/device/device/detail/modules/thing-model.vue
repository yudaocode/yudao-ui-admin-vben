<!-- 设备物模型：设备属性、事件管理、服务调用 -->
<script lang="ts" setup>
import type { IotThingModelRespVO } from '#/api/iot/thing-model';

import { ref } from 'vue';

import { ContentWrap } from '@vben/common-ui';

import { Tabs } from 'ant-design-vue';

import DeviceDetailsThingModelEvent from './thing-model-event.vue';
import DeviceDetailsThingModelProperty from './thing-model-property.vue';
import DeviceDetailsThingModelService from './thing-model-service.vue';

const props = defineProps<{
  deviceId: number;
  thingModelList: IotThingModelRespVO[];
}>();

const activeTab = ref('property'); // 默认选中设备属性
</script>
<template>
  <ContentWrap>
    <Tabs v-model:active-key="activeTab" class="!h-auto !p-0">
      <Tabs.TabPane key="property" tab="设备属性（运行状态）">
        <DeviceDetailsThingModelProperty
          v-if="activeTab === 'property'"
          :device-id="deviceId"
        />
      </Tabs.TabPane>
      <Tabs.TabPane key="event" tab="设备事件上报">
        <DeviceDetailsThingModelEvent
          v-if="activeTab === 'event'"
          :device-id="props.deviceId"
          :thing-model-list="props.thingModelList"
        />
      </Tabs.TabPane>
      <Tabs.TabPane key="service" tab="设备服务调用">
        <DeviceDetailsThingModelService
          v-if="activeTab === 'service'"
          :device-id="deviceId"
          :thing-model-list="props.thingModelList"
        />
      </Tabs.TabPane>
    </Tabs>
  </ContentWrap>
</template>

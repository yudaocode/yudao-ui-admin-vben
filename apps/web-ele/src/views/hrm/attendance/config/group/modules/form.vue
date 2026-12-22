<!-- 考勤组新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus';

import type {
  HrmAttendanceGroupDeductRule,
  HrmAttendanceGroupPoint,
  HrmAttendanceGroupSaveReqVO,
  HrmAttendanceGroupShift,
  HrmAttendanceGroupSpecialDate,
  HrmAttendanceGroupWifi,
} from '#/api/hrm/attendance/group';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import {
  DICT_TYPE,
  HRM_ATTENDANCE_POINT_RADIUS_OPTIONS,
  HrmAttendanceAbsenteeismDeductMethod,
  HrmAttendanceLateEarlyDeductMethod,
  HrmAttendanceMisscardDeductMethod,
} from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';
import { formatDate } from '@vben/utils';

import {
  ElAlert,
  ElButton,
  ElCheckbox,
  ElCol,
  ElForm,
  ElFormItem,
  ElInputNumber,
  ElMessage,
  ElRow,
  ElSelect,
  ElTable,
  ElTableColumn,
} from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createAttendanceGroup,
  getAttendanceGroup,
  updateAttendanceGroup,
} from '#/api/hrm/attendance/group';
import { $t } from '#/locales';
import {
  formatHrmAttendanceDeductUnit as formatDeductUnit,
  formatHrmAttendanceSpecialDate,
  formatHrmAttendanceWeeks,
} from '#/views/hrm/utils';

import { useGroupBaseFormSchema } from '../data';
import PointForm from './point-form.vue';
import ShiftForm from './shift-form.vue';
import SpecialDateForm from './special-date-form.vue';
import WifiForm from './wifi-form.vue';

defineOptions({ name: 'HrmAttendanceGroupForm' });

const emit = defineEmits<{
  success: [];
}>();

const macPattern = /^((([0-9a-f]{2}:){5})|(([0-9a-f]{2}-){5}))[0-9a-f]{2}$/i;

const deductionFormRef = ref<FormInstance>();

const title = computed(() => `${formData.value.id ? '编辑' : '新增'}考勤组`);
const formData = ref<HrmAttendanceGroupSaveReqVO>(createDefault());

const [BaseForm, baseFormApi] = useVbenForm({
  commonConfig: {
    componentProps: { class: 'w-full' },
    labelWidth: 'auto',
  },
  handleValuesChange(values, changedFields) {
    if (changedFields.includes('name')) {
      formData.value.name = values.name;
    }
    if (changedFields.includes('deptIds')) {
      formData.value.deptIds = values.deptIds || [];
    }
    if (changedFields.includes('employeeIds')) {
      formData.value.employeeIds = values.employeeIds || [];
    }
  },
  layout: 'horizontal',
  schema: useGroupBaseFormSchema(),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-2',
});

const [ShiftModal, shiftModalApi] = useVbenModal({
  connectedComponent: ShiftForm,
  destroyOnClose: true,
});
const [SpecialDateModal, specialDateModalApi] = useVbenModal({
  connectedComponent: SpecialDateForm,
  destroyOnClose: true,
});
const [PointModal, pointModalApi] = useVbenModal({
  connectedComponent: PointForm,
  destroyOnClose: true,
});
const [WifiModal, wifiModalApi] = useVbenModal({
  connectedComponent: WifiForm,
  destroyOnClose: true,
});

const lateEarlyDeductMethodOptions = getIntDictOptions(
  DICT_TYPE.HRM_ATTENDANCE_LATE_EARLY_DEDUCT_METHOD,
);
const absenteeismDeductMethodOptions = getIntDictOptions(
  DICT_TYPE.HRM_ATTENDANCE_ABSENTEEISM_DEDUCT_METHOD,
);
const misscardDeductMethodOptions = getIntDictOptions(
  DICT_TYPE.HRM_ATTENDANCE_MISSCARD_DEDUCT_METHOD,
);

/** 获取扣款单位文本 */
function deductUnitText(method?: number) {
  return method === undefined ? '' : `元/${formatDeductUnit(method)}`;
}

/** 创建默认扣款规则 */
function createDefaultDeductRule(): HrmAttendanceGroupDeductRule {
  return {
    lateMethod: HrmAttendanceLateEarlyDeductMethod.FIXED_MONTH,
    lateDeductMoney: 0,
    earlyMethod: HrmAttendanceLateEarlyDeductMethod.FIXED_MONTH,
    earlyDeductMoney: 0,
    absenteeismMethod: HrmAttendanceAbsenteeismDeductMethod.BY_DAY,
    absenteeismDeductMoney: 0,
    misscardMethod: HrmAttendanceMisscardDeductMethod.BY_COUNT,
    misscardDeductMoney: 0,
  };
}

/** 创建考勤组默认表单数据 */
function createDefault(): HrmAttendanceGroupSaveReqVO {
  return {
    name: '',
    deptIds: [],
    employeeIds: [],
    shifts: [
      {
        weeks: [1, 2, 3, 4, 5],
        startTime: '09:00',
        endTime: '18:00',
        clockInStartTime: '05:00',
        clockInEndTime: '17:59',
        clockOutStartTime: '09:01',
        clockOutEndTime: '04:59',
        restStartTime: '12:00',
        restEndTime: '13:00',
        excludeRestTime: false,
      },
    ],
    specialDates: [],
    points: [],
    wifis: [],
    openPointCard: false,
    openWifiCard: false,
    rest: true,
    deductRule: createDefaultDeductRule(),
  };
}

/** 格式化打卡地点坐标 */
function formatPointCoordinate(point: HrmAttendanceGroupPoint) {
  if (point.longitude === undefined || point.latitude === undefined) {
    return '-';
  }
  return `${point.longitude}, ${point.latitude}`;
}

/** 打开班次表单弹窗 */
function openShiftForm(index?: number) {
  shiftModalApi
    .setData({
      index,
      shift: index === undefined ? undefined : formData.value.shifts?.[index],
    })
    .open();
}

/** 保存班次 */
function handleShiftConfirm(shift: HrmAttendanceGroupShift, index?: number) {
  const duplicatedWeek = formData.value.shifts?.some(
    (item, itemIndex) =>
      itemIndex !== index &&
      item.weeks.some((week) => shift.weeks.includes(week)),
  );
  if (duplicatedWeek) {
    ElMessage.warning('同一个工作日只能配置一个班次');
    return;
  }
  const shifts = [...(formData.value.shifts || [])];
  if (index === undefined) {
    shifts.push(shift);
  } else {
    shifts[index] = shift;
  }
  formData.value.shifts = shifts;
}

/** 删除班次 */
function removeShift(index: number) {
  formData.value.shifts = (formData.value.shifts || []).filter(
    (_, i) => i !== index,
  );
}

/** 打开特殊日期表单弹窗 */
function openSpecialDateForm(index?: number) {
  specialDateModalApi
    .setData({
      index,
      specialDate:
        index === undefined ? undefined : formData.value.specialDates?.[index],
    })
    .open();
}

/** 保存特殊日期 */
function handleSpecialDateConfirm(
  specialDate: HrmAttendanceGroupSpecialDate,
  index?: number,
) {
  const duplicatedDate = formData.value.specialDates?.some(
    (item, itemIndex) =>
      itemIndex !== index && Number(item.date) === Number(specialDate.date),
  );
  if (duplicatedDate) {
    ElMessage.warning('特殊日期不能重复');
    return;
  }
  const specialDates = [...(formData.value.specialDates || [])];
  if (index === undefined) {
    specialDates.push(specialDate);
  } else {
    specialDates[index] = specialDate;
  }
  formData.value.specialDates = specialDates;
}

/** 删除特殊日期 */
function removeSpecialDate(index: number) {
  formData.value.specialDates = (formData.value.specialDates || []).filter(
    (_, i) => i !== index,
  );
}

/** 打开打卡地点表单弹窗 */
function openPointForm(index?: number) {
  pointModalApi
    .setData({
      index,
      point: index === undefined ? undefined : formData.value.points?.[index],
    })
    .open();
}

/** 保存打卡地点 */
function handlePointConfirm(point: HrmAttendanceGroupPoint, index?: number) {
  const points = [...(formData.value.points || [])];
  if (index === undefined) {
    points.push(point);
  } else {
    points[index] = point;
  }
  formData.value.points = points;
}

/** 删除打卡地点 */
function removePoint(index: number) {
  formData.value.points = (formData.value.points || []).filter(
    (_, i) => i !== index,
  );
}

/** 打开打卡 WiFi 表单弹窗 */
function openWifiForm(index?: number) {
  wifiModalApi
    .setData({
      index,
      wifi: index === undefined ? undefined : formData.value.wifis?.[index],
    })
    .open();
}

/** 保存打卡 WiFi */
function handleWifiConfirm(wifi: HrmAttendanceGroupWifi, index?: number) {
  const wifis = [...(formData.value.wifis || [])];
  if (index === undefined) {
    wifis.push(wifi);
  } else {
    wifis[index] = wifi;
  }
  formData.value.wifis = wifis;
}

/** 删除打卡 WiFi */
function removeWifi(index: number) {
  formData.value.wifis = (formData.value.wifis || []).filter(
    (_, i) => i !== index,
  );
}

/** 校验打卡方式设置 */
function validateCardSettings() {
  if (!formData.value.openPointCard && !formData.value.openWifiCard) {
    ElMessage.warning('请至少启用定位打卡或 WiFi 打卡');
    return false;
  }
  if (formData.value.openPointCard) {
    const points = formData.value.points || [];
    const invalidPoint =
      points.length === 0 ||
      points.some(
        (point) =>
          !point.name?.trim() ||
          !point.address?.trim() ||
          point.latitude === undefined ||
          point.longitude === undefined ||
          !Number.isFinite(point.latitude) ||
          point.latitude < -90 ||
          point.latitude > 90 ||
          !Number.isFinite(point.longitude) ||
          point.longitude < -180 ||
          point.longitude > 180 ||
          !point.radius ||
          !HRM_ATTENDANCE_POINT_RADIUS_OPTIONS.some(
            (radius) => radius === point.radius,
          ),
      );
    if (invalidPoint) {
      ElMessage.warning('请完整填写定位地点、地址、有效经纬度和打卡范围');
      return false;
    }
  }
  if (formData.value.openWifiCard) {
    const wifis = formData.value.wifis || [];
    if (
      wifis.length === 0 ||
      wifis.some(
        (wifi) => !wifi.ssid?.trim() || !wifi.mac || !macPattern.test(wifi.mac),
      )
    ) {
      ElMessage.warning('请完整填写 WiFi 名称和正确的 MAC 地址');
      return false;
    }
  }
  return true;
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await baseFormApi.validate();
    if (!valid) {
      return;
    }
    const deductionValid = await deductionFormRef.value?.validate(
      () => undefined,
    );
    if (!deductionValid) {
      return;
    }
    if (
      !formData.value.deptIds?.length &&
      !formData.value.employeeIds?.length
    ) {
      ElMessage.warning('至少选择一个适用部门或员工');
      return;
    }
    if (!formData.value.shifts?.length) {
      ElMessage.warning('请至少新增一个班次');
      return;
    }
    if (!validateCardSettings()) {
      return;
    }
    modalApi.lock();
    try {
      const payload = {
        ...formData.value,
        points: formData.value.openPointCard ? formData.value.points : [],
        wifis: formData.value.openWifiCard ? formData.value.wifis : [],
      };
      await (payload.id
        ? updateAttendanceGroup(payload)
        : createAttendanceGroup(payload));
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
      await modalApi.close();
      emit('success');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = createDefault();
      await baseFormApi.resetForm();
      return;
    }
    const data = modalApi.getData() as { id?: number };
    formData.value = { ...createDefault(), id: data?.id };
    if (data?.id) {
      modalApi.lock();
      try {
        formData.value = {
          ...createDefault(),
          ...(await getAttendanceGroup(data.id)),
        };
      } catch (error) {
        await modalApi.close();
        throw error;
      } finally {
        modalApi.unlock();
      }
    }
    await baseFormApi.setValues({
      deptIds: formData.value.deptIds,
      employeeIds: formData.value.employeeIds,
      name: formData.value.name,
      ruleType: 1,
    });
  },
});
</script>

<template>
  <Modal :title="title" class="w-[1120px]">
    <ElForm
      ref="deductionFormRef"
      :model="formData"
      class="mx-4"
      label-width="120px"
    >
      <div class="section-title">基本信息</div>
      <BaseForm />

      <div class="section-title">考勤规则</div>
      <ElFormItem label="班次">
        <div class="w-full">
          <div class="mb-3 text-right">
            <ElButton @click="openShiftForm()">新增班次</ElButton>
          </div>
          <ElTable :data="formData.shifts" border size="small">
            <ElTableColumn label="工作日" min-width="220">
              <template #default="{ row }">
                {{ formatHrmAttendanceWeeks(row.weeks) }}
              </template>
            </ElTableColumn>
            <ElTableColumn label="上下班时间" min-width="180">
              <template #default="{ row }">
                {{ row.startTime }} - {{ row.endTime }}
              </template>
            </ElTableColumn>
            <ElTableColumn label="打卡时间段" min-width="310">
              <template #default="{ row }">
                {{ row.clockInStartTime }} - {{ row.clockInEndTime }} /
                {{ row.clockOutStartTime }} - {{ row.clockOutEndTime }}
              </template>
            </ElTableColumn>
            <ElTableColumn label="操作" width="120" align="center">
              <template #default="{ $index }">
                <ElButton link type="primary" @click="openShiftForm($index)">
                  编辑
                </ElButton>
                <ElButton link type="danger" @click="removeShift($index)">
                  删除
                </ElButton>
              </template>
            </ElTableColumn>
          </ElTable>
        </div>
      </ElFormItem>
      <ElFormItem label="节假日">
        <ElCheckbox v-model="formData.rest"> 法定节假日休息 </ElCheckbox>
      </ElFormItem>
      <ElFormItem label="特殊日期">
        <div class="w-full">
          <div class="mb-3 text-right">
            <ElButton @click="openSpecialDateForm()">添加日期</ElButton>
          </div>
          <ElTable :data="formData.specialDates" border size="small">
            <ElTableColumn label="日期" min-width="180">
              <template #default="{ row }">
                {{ formatDate(row.date, 'YYYY-MM-DD') }}
              </template>
            </ElTableColumn>
            <ElTableColumn label="上下班时间" min-width="220">
              <template #default="{ row }">
                {{ formatHrmAttendanceSpecialDate(row, formData.shifts) }}
              </template>
            </ElTableColumn>
            <ElTableColumn label="操作" width="120" align="center">
              <template #default="{ $index }">
                <ElButton
                  link
                  type="primary"
                  @click="openSpecialDateForm($index)"
                >
                  编辑
                </ElButton>
                <ElButton link type="danger" @click="removeSpecialDate($index)">
                  删除
                </ElButton>
              </template>
            </ElTableColumn>
          </ElTable>
        </div>
      </ElFormItem>

      <div class="section-title">打卡方式</div>
      <ElFormItem label="定位打卡">
        <div class="w-full">
          <div class="mb-3 flex items-center gap-4">
            <ElCheckbox v-model="formData.openPointCard">
              关联打卡地址
            </ElCheckbox>
            <ElButton
              :disabled="!formData.openPointCard"
              @click="openPointForm()"
            >
              新增打卡地址
            </ElButton>
          </div>
          <ElTable
            v-if="formData.openPointCard"
            :data="formData.points"
            border
            size="small"
          >
            <ElTableColumn label="地点名称" prop="name" min-width="150" />
            <ElTableColumn
              label="打卡地址"
              prop="address"
              min-width="260"
              show-overflow-tooltip
            />
            <ElTableColumn label="经纬度" min-width="220">
              <template #default="{ row }">
                {{ formatPointCoordinate(row as HrmAttendanceGroupPoint) }}
              </template>
            </ElTableColumn>
            <ElTableColumn label="范围(米)" prop="radius" width="110" />
            <ElTableColumn label="操作" width="120" align="center">
              <template #default="{ $index }">
                <ElButton link type="primary" @click="openPointForm($index)">
                  编辑
                </ElButton>
                <ElButton link type="danger" @click="removePoint($index)">
                  删除
                </ElButton>
              </template>
            </ElTableColumn>
          </ElTable>
        </div>
      </ElFormItem>
      <ElFormItem label="WiFi 打卡">
        <div class="w-full">
          <div class="mb-3 flex items-center gap-4">
            <ElCheckbox v-model="formData.openWifiCard">
              关联打卡 WiFi
            </ElCheckbox>
            <ElButton
              :disabled="!formData.openWifiCard"
              @click="openWifiForm()"
            >
              新增打卡 WiFi
            </ElButton>
          </div>
          <ElTable
            v-if="formData.openWifiCard"
            :data="formData.wifis"
            border
            size="small"
          >
            <ElTableColumn label="WiFi 名称" prop="ssid" min-width="220" />
            <ElTableColumn label="MAC 地址" prop="mac" min-width="220" />
            <ElTableColumn label="操作" width="120" align="center">
              <template #default="{ $index }">
                <ElButton link type="primary" @click="openWifiForm($index)">
                  编辑
                </ElButton>
                <ElButton link type="danger" @click="removeWifi($index)">
                  删除
                </ElButton>
              </template>
            </ElTableColumn>
          </ElTable>
        </div>
      </ElFormItem>

      <div class="section-title">扣款规则</div>
      <ElAlert
        :closable="false"
        class="mb-4"
        show-icon
        title="扣款金额右侧单位随规则变化：按分钟为元/分钟，按次数为元/次，每月固定为元/月，旷工按元/天。"
        type="info"
      />
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem
            label="迟到规则"
            :prop="['deductRule', 'lateMethod']"
            :rules="[
              { required: true, message: '请选择迟到规则', trigger: 'change' },
            ]"
          >
            <ElSelect
              v-model="formData.deductRule!.lateMethod"
              :options="lateEarlyDeductMethodOptions"
              class="w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem
            label="迟到计算方式"
            :prop="['deductRule', 'lateDeductMoney']"
            :rules="[
              {
                required: true,
                message: '请输入迟到扣款金额',
                trigger: 'blur',
              },
            ]"
          >
            <div class="flex w-full items-center gap-2">
              <ElInputNumber
                v-model="formData.deductRule!.lateDeductMoney"
                :controls="false"
                :min="0"
                :precision="2"
                class="!flex-1"
              />
              <span>{{ deductUnitText(formData.deductRule!.lateMethod) }}</span>
            </div>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem
            label="早退规则"
            :prop="['deductRule', 'earlyMethod']"
            :rules="[
              { required: true, message: '请选择早退规则', trigger: 'change' },
            ]"
          >
            <ElSelect
              v-model="formData.deductRule!.earlyMethod"
              :options="lateEarlyDeductMethodOptions"
              class="w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem
            label="早退计算方式"
            :prop="['deductRule', 'earlyDeductMoney']"
            :rules="[
              {
                required: true,
                message: '请输入早退扣款金额',
                trigger: 'blur',
              },
            ]"
          >
            <div class="flex w-full items-center gap-2">
              <ElInputNumber
                v-model="formData.deductRule!.earlyDeductMoney"
                :controls="false"
                :min="0"
                :precision="2"
                class="!flex-1"
              />
              <span>
                {{ deductUnitText(formData.deductRule!.earlyMethod) }}
              </span>
            </div>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem
            label="旷工规则"
            :prop="['deductRule', 'absenteeismMethod']"
            :rules="[
              { required: true, message: '请选择旷工规则', trigger: 'change' },
            ]"
          >
            <ElSelect
              v-model="formData.deductRule!.absenteeismMethod"
              :options="absenteeismDeductMethodOptions"
              class="w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem
            label="旷工计算方式"
            :prop="['deductRule', 'absenteeismDeductMoney']"
            :rules="[
              {
                required: true,
                message: '请输入旷工扣款金额',
                trigger: 'blur',
              },
            ]"
          >
            <div class="flex w-full items-center gap-2">
              <ElInputNumber
                v-model="formData.deductRule!.absenteeismDeductMoney"
                :controls="false"
                :min="0"
                :precision="2"
                class="!flex-1"
              />
              <span>元/天</span>
            </div>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem
            label="缺卡规则"
            :prop="['deductRule', 'misscardMethod']"
            :rules="[
              { required: true, message: '请选择缺卡规则', trigger: 'change' },
            ]"
          >
            <ElSelect
              v-model="formData.deductRule!.misscardMethod"
              :options="misscardDeductMethodOptions"
              class="w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem
            label="缺卡计算方式"
            :prop="['deductRule', 'misscardDeductMoney']"
            :rules="[
              {
                required: true,
                message: '请输入缺卡扣款金额',
                trigger: 'blur',
              },
            ]"
          >
            <div class="flex w-full items-center gap-2">
              <ElInputNumber
                v-model="formData.deductRule!.misscardDeductMoney"
                :controls="false"
                :min="0"
                :precision="2"
                class="!flex-1"
              />
              <span>元/次</span>
            </div>
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <ShiftModal @confirm="handleShiftConfirm" />
    <SpecialDateModal @confirm="handleSpecialDateConfirm" />
    <PointModal @confirm="handlePointConfirm" />
    <WifiModal @confirm="handleWifiConfirm" />
  </Modal>
</template>

<style scoped>
.section-title {
  display: flex;
  align-items: center;
  margin: 8px 0 20px;
  font-size: 16px;
  font-weight: 600;
}

.section-title::before {
  width: 4px;
  height: 18px;
  margin-right: 10px;
  content: '';
  background: var(--el-color-primary);
  border-radius: 2px;
}
</style>

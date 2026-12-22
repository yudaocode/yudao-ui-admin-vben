<!-- 考勤组新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, TableColumnsType } from 'antdv-next';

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
  Alert,
  Button,
  Checkbox,
  Col,
  Form,
  FormItem,
  InputNumber,
  message,
  Row,
  Select,
  Table,
} from 'antdv-next';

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
const shiftColumns: TableColumnsType<any> = [
  { key: 'weeks', minWidth: 220, title: '工作日' },
  { key: 'workTime', minWidth: 180, title: '上下班时间' },
  { key: 'clockTime', minWidth: 310, title: '打卡时间段' },
  { align: 'center', key: 'actions', title: '操作', width: 120 },
];
const specialDateColumns: TableColumnsType<any> = [
  { key: 'date', minWidth: 180, title: '日期' },
  { key: 'workTime', minWidth: 220, title: '上下班时间' },
  { align: 'center', key: 'actions', title: '操作', width: 120 },
];
const pointColumns: TableColumnsType<any> = [
  { dataIndex: 'name', key: 'name', minWidth: 150, title: '地点名称' },
  { dataIndex: 'address', key: 'address', minWidth: 260, title: '打卡地址' },
  { key: 'coordinate', minWidth: 220, title: '经纬度' },
  { dataIndex: 'radius', key: 'radius', title: '范围(米)', width: 110 },
  { align: 'center', key: 'actions', title: '操作', width: 120 },
];
const wifiColumns: TableColumnsType<any> = [
  { dataIndex: 'ssid', key: 'ssid', minWidth: 220, title: 'WiFi 名称' },
  { dataIndex: 'mac', key: 'mac', minWidth: 220, title: 'MAC 地址' },
  { align: 'center', key: 'actions', title: '操作', width: 120 },
];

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
    message.warning('同一个工作日只能配置一个班次');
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
    message.warning('特殊日期不能重复');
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
    message.warning('请至少启用定位打卡或 WiFi 打卡');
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
      message.warning('请完整填写定位地点、地址、有效经纬度和打卡范围');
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
      message.warning('请完整填写 WiFi 名称和正确的 MAC 地址');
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
    try {
      await deductionFormRef.value!.validate();
    } catch {
      return;
    }
    if (
      !formData.value.deptIds?.length &&
      !formData.value.employeeIds?.length
    ) {
      message.warning('至少选择一个适用部门或员工');
      return;
    }
    if (!formData.value.shifts?.length) {
      message.warning('请至少新增一个班次');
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
      message.success($t('ui.actionMessage.operationSuccess'));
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
    <Form
      ref="deductionFormRef"
      :model="formData"
      class="mx-4"
      label-width="120px"
    >
      <div class="section-title">基本信息</div>
      <BaseForm />

      <div class="section-title">考勤规则</div>
      <FormItem label="班次">
        <div class="w-full">
          <div class="mb-3 text-right">
            <Button @click="openShiftForm()">新增班次</Button>
          </div>
          <Table
            :columns="shiftColumns"
            :data-source="formData.shifts"
            :pagination="false"
            bordered
            size="small"
          >
            <template #bodyCell="{ column, record, index }">
              <template v-if="column.key === 'weeks'">
                {{ formatHrmAttendanceWeeks(record.weeks) }}
              </template>
              <template v-else-if="column.key === 'workTime'">
                {{ record.startTime }} - {{ record.endTime }}
              </template>
              <template v-else-if="column.key === 'clockTime'">
                {{ record.clockInStartTime }} - {{ record.clockInEndTime }} /
                {{ record.clockOutStartTime }} - {{ record.clockOutEndTime }}
              </template>
              <template v-else-if="column.key === 'actions'">
                <Button type="link" @click="openShiftForm(index)">编辑</Button>
                <Button danger type="link" @click="removeShift(index)">
                  删除
                </Button>
              </template>
            </template>
          </Table>
        </div>
      </FormItem>
      <FormItem label="节假日">
        <Checkbox v-model:checked="formData.rest"> 法定节假日休息 </Checkbox>
      </FormItem>
      <FormItem label="特殊日期">
        <div class="w-full">
          <div class="mb-3 text-right">
            <Button @click="openSpecialDateForm()">添加日期</Button>
          </div>
          <Table
            :columns="specialDateColumns"
            :data-source="formData.specialDates"
            :pagination="false"
            bordered
            size="small"
          >
            <template #bodyCell="{ column, record, index }">
              <template v-if="column.key === 'date'">
                {{ formatDate(record.date, 'YYYY-MM-DD') }}
              </template>
              <template v-else-if="column.key === 'workTime'">
                {{ formatHrmAttendanceSpecialDate(record, formData.shifts) }}
              </template>
              <template v-else-if="column.key === 'actions'">
                <Button type="link" @click="openSpecialDateForm(index)">
                  编辑
                </Button>
                <Button danger type="link" @click="removeSpecialDate(index)">
                  删除
                </Button>
              </template>
            </template>
          </Table>
        </div>
      </FormItem>

      <div class="section-title">打卡方式</div>
      <FormItem label="定位打卡">
        <div class="w-full">
          <div class="mb-3 flex items-center gap-4">
            <Checkbox v-model:checked="formData.openPointCard">
              关联打卡地址
            </Checkbox>
            <Button
              :disabled="!formData.openPointCard"
              @click="openPointForm()"
            >
              新增打卡地址
            </Button>
          </div>
          <Table
            v-if="formData.openPointCard"
            :columns="pointColumns"
            :data-source="formData.points"
            :pagination="false"
            bordered
            size="small"
          >
            <template #bodyCell="{ column, record, index }">
              <template v-if="column.key === 'coordinate'">
                {{ formatPointCoordinate(record) }}
              </template>
              <template v-else-if="column.key === 'actions'">
                <Button type="link" @click="openPointForm(index)">编辑</Button>
                <Button danger type="link" @click="removePoint(index)">
                  删除
                </Button>
              </template>
            </template>
          </Table>
        </div>
      </FormItem>
      <FormItem label="WiFi 打卡">
        <div class="w-full">
          <div class="mb-3 flex items-center gap-4">
            <Checkbox v-model:checked="formData.openWifiCard">
              关联打卡 WiFi
            </Checkbox>
            <Button :disabled="!formData.openWifiCard" @click="openWifiForm()">
              新增打卡 WiFi
            </Button>
          </div>
          <Table
            v-if="formData.openWifiCard"
            :columns="wifiColumns"
            :data-source="formData.wifis"
            :pagination="false"
            bordered
            size="small"
          >
            <template #bodyCell="{ column, index }">
              <template v-if="column.key === 'actions'">
                <Button type="link" @click="openWifiForm(index)">编辑</Button>
                <Button danger type="link" @click="removeWifi(index)">
                  删除
                </Button>
              </template>
            </template>
          </Table>
        </div>
      </FormItem>

      <div class="section-title">扣款规则</div>
      <Alert
        class="mb-4"
        title="扣款金额右侧单位随规则变化：按分钟为元/分钟，按次数为元/次，每月固定为元/月，旷工按元/天。"
        show-icon
        type="info"
      />
      <Row :gutter="20">
        <Col :span="12">
          <FormItem
            label="迟到规则"
            :name="['deductRule', 'lateMethod']"
            :rules="[
              { required: true, message: '请选择迟到规则', trigger: 'change' },
            ]"
          >
            <Select
              v-model:value="formData.deductRule!.lateMethod"
              :options="lateEarlyDeductMethodOptions"
              class="w-full"
            />
          </FormItem>
        </Col>
        <Col :span="12">
          <FormItem
            label="迟到计算方式"
            :name="['deductRule', 'lateDeductMoney']"
            :rules="[
              {
                required: true,
                message: '请输入迟到扣款金额',
                trigger: 'blur',
              },
            ]"
          >
            <div class="flex w-full items-center gap-2">
              <InputNumber
                v-model:value="formData.deductRule!.lateDeductMoney"
                :controls="false"
                :min="0"
                :precision="2"
                class="flex-1"
              />
              <span>{{ deductUnitText(formData.deductRule!.lateMethod) }}</span>
            </div>
          </FormItem>
        </Col>
        <Col :span="12">
          <FormItem
            label="早退规则"
            :name="['deductRule', 'earlyMethod']"
            :rules="[
              { required: true, message: '请选择早退规则', trigger: 'change' },
            ]"
          >
            <Select
              v-model:value="formData.deductRule!.earlyMethod"
              :options="lateEarlyDeductMethodOptions"
              class="w-full"
            />
          </FormItem>
        </Col>
        <Col :span="12">
          <FormItem
            label="早退计算方式"
            :name="['deductRule', 'earlyDeductMoney']"
            :rules="[
              {
                required: true,
                message: '请输入早退扣款金额',
                trigger: 'blur',
              },
            ]"
          >
            <div class="flex w-full items-center gap-2">
              <InputNumber
                v-model:value="formData.deductRule!.earlyDeductMoney"
                :controls="false"
                :min="0"
                :precision="2"
                class="flex-1"
              />
              <span>
                {{ deductUnitText(formData.deductRule!.earlyMethod) }}
              </span>
            </div>
          </FormItem>
        </Col>
        <Col :span="12">
          <FormItem
            label="旷工规则"
            :name="['deductRule', 'absenteeismMethod']"
            :rules="[
              { required: true, message: '请选择旷工规则', trigger: 'change' },
            ]"
          >
            <Select
              v-model:value="formData.deductRule!.absenteeismMethod"
              :options="absenteeismDeductMethodOptions"
              class="w-full"
            />
          </FormItem>
        </Col>
        <Col :span="12">
          <FormItem
            label="旷工计算方式"
            :name="['deductRule', 'absenteeismDeductMoney']"
            :rules="[
              {
                required: true,
                message: '请输入旷工扣款金额',
                trigger: 'blur',
              },
            ]"
          >
            <div class="flex w-full items-center gap-2">
              <InputNumber
                v-model:value="formData.deductRule!.absenteeismDeductMoney"
                :controls="false"
                :min="0"
                :precision="2"
                class="flex-1"
              />
              <span>元/天</span>
            </div>
          </FormItem>
        </Col>
        <Col :span="12">
          <FormItem
            label="缺卡规则"
            :name="['deductRule', 'misscardMethod']"
            :rules="[
              { required: true, message: '请选择缺卡规则', trigger: 'change' },
            ]"
          >
            <Select
              v-model:value="formData.deductRule!.misscardMethod"
              :options="misscardDeductMethodOptions"
              class="w-full"
            />
          </FormItem>
        </Col>
        <Col :span="12">
          <FormItem
            label="缺卡计算方式"
            :name="['deductRule', 'misscardDeductMoney']"
            :rules="[
              {
                required: true,
                message: '请输入缺卡扣款金额',
                trigger: 'blur',
              },
            ]"
          >
            <div class="flex w-full items-center gap-2">
              <InputNumber
                v-model:value="formData.deductRule!.misscardDeductMoney"
                :controls="false"
                :min="0"
                :precision="2"
                class="flex-1"
              />
              <span>元/次</span>
            </div>
          </FormItem>
        </Col>
      </Row>
    </Form>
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
  background: hsl(var(--primary));
  border-radius: 2px;
}
</style>

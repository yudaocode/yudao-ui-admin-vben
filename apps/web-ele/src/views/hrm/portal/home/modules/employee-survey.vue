<script lang="ts" setup>
import type { HrmPortalEmployeeRespVO } from '#/api/hrm/portal/employee';
import type { HrmPortalSalarySlipUnreadSummaryRespVO } from '#/api/hrm/portal/salary/slip';

import { computed } from 'vue';
import { useRouter } from 'vue-router';

import dayjs from 'dayjs';
import { ElAvatar, ElButton, ElCard, ElEmpty } from 'element-plus';

import { formatHrmDate } from '#/views/hrm/utils';

defineOptions({ name: 'HrmPortalEmployeeSurvey' });

const props = defineProps<{
  employee?: HrmPortalEmployeeRespVO;
  salarySlipSummary?: HrmPortalSalarySlipUnreadSummaryRespVO;
}>();

const router = useRouter();

const showRegularDate = computed(() => {
  const regularTime = props.employee?.regularTime;
  return regularTime ? dayjs().isBefore(dayjs(regularTime)) : false;
});

/** 前往我的工资条 */
function goSalarySlip() {
  router.push({ name: 'HrmPortalSalarySlip' });
}
</script>

<template>
  <ElCard class="min-h-[130px]" shadow="never">
    <template v-if="employee">
      <div class="flex items-start gap-8 px-5 py-4">
        <ElAvatar :size="64" :src="employee.avatar">
          {{ employee.name?.slice(0, 1) }}
        </ElAvatar>
        <div class="min-w-0 pt-1">
          <div class="text-xl font-bold">Hi，{{ employee.name }}</div>
          <div class="text-muted-foreground mt-3">
            这是你在{{ employee.deptName || '部门' }}的第
            <b class="text-foreground font-bold">
              {{ employee.entryDay || 0 }}
            </b>
            天
          </div>
          <div class="text-muted-foreground mt-5 leading-8">
            <span>
              部门
              <b class="text-foreground font-bold">
                {{ employee.deptName || '未设置' }}
              </b>
              ，
            </span>
            <span>
              岗位
              <b class="text-foreground font-bold">
                {{ employee.postName || '未设置' }}
              </b>
              ，
            </span>
            <span>
              工号
              <b class="text-foreground font-bold">
                {{ employee.jobNumber || '未设置' }}
              </b>
              ，
            </span>
            <span v-if="employee.entryTime">
              <b class="text-foreground font-bold">
                {{ formatHrmDate(+employee.entryTime) }}
              </b>
              入职
            </span>
            <span v-if="showRegularDate">
              ，将于
              <b class="text-foreground font-bold">
                {{
                  formatHrmDate(
                    employee.regularTime ? +employee.regularTime : undefined,
                  )
                }}
              </b>
              转正
            </span>
          </div>
          <ElButton
            v-if="salarySlipSummary?.reminder"
            class="mt-2 h-auto whitespace-normal p-0"
            link
            type="primary"
            @click="goSalarySlip"
          >
            {{ salarySlipSummary.reminder }} &gt;&gt;
          </ElButton>
        </div>
      </div>
    </template>
    <ElEmpty v-else description="当前账号未绑定员工档案" />
  </ElCard>
</template>

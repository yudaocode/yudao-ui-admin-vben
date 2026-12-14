<script lang="ts" setup>
import type { MemberUserRespVO } from '#/api/member/user';
import type { PayWalletRespVO } from '#/api/pay/wallet/balance';

import { formatFenToYuan } from '@vben/utils';

import { Card } from 'ant-design-vue';

import { useDescription } from '#/components/description';

const props = withDefaults(
  defineProps<{
    mode?: 'kefu' | 'member';
    user: MemberUserRespVO;
    wallet: PayWalletRespVO;
  }>(),
  {
    mode: 'member',
  },
);

const [Descriptions] = useDescription({
  bordered: false,
  column: props.mode === 'member' ? 2 : 1,
  schema: [
    {
      field: 'levelName',
      label: '等级',
      render: (val) => val || '-',
    },
    {
      field: 'experience',
      label: '成长值',
      render: (val) => val || 0,
    },
    {
      field: 'point',
      label: '当前积分',
      render: (val) => val || 0,
    },
    {
      field: 'totalPoint',
      label: '总积分',
      render: (val) => val || 0,
    },
    {
      field: 'balance',
      label: '当前余额',
      render: (val) => formatFenToYuan(val || 0),
    },
    {
      field: 'totalExpense',
      label: '支出金额',
      render: (val) => formatFenToYuan(val || 0),
    },
    {
      field: 'totalRecharge',
      label: '充值金额',
      render: (val) => formatFenToYuan(val || 0),
    },
  ],
});
</script>

<template>
  <Card>
    <template #title>
      <slot name="title"></slot>
    </template>
    <template #extra>
      <slot name="extra"></slot>
    </template>
    <Descriptions
      :column="mode === 'member' ? 2 : 1"
      :data="{
        ...user,
        ...wallet,
      }"
    />
  </Card>
</template>

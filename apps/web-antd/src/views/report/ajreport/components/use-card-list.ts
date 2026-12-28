import type { PageResult } from '@vben/request';

import type {
  AjReportPageReqVO,
  AjReportRespVO,
} from '#/api/report/ajreport/report';

import { ref } from 'vue';

/**
 * 卡片列表（大屏、数据报表、打印模板）的分页状态：搜索条件由页面的搜索表单提供
 *
 * @param fetchPage 分页接口
 * @param getQuery 读取搜索表单的条件（首次加载、查询、重置时读取）
 * @param defaultPageSize 每页条数（大屏同源为 8，其余为 10）
 */
export function useReportCardList(
  fetchPage: (params: AjReportPageReqVO) => Promise<PageResult<AjReportRespVO>>,
  getQuery: () => Promise<Record<string, any>>,
  defaultPageSize = 10,
) {
  const loading = ref(true);
  const total = ref(0);
  const list = ref<AjReportRespVO[]>([]);
  const pageNo = ref(1);
  const pageSize = ref(defaultPageSize);
  let queryParams: Record<string, any> | undefined; // 最后一次提交的搜索条件

  /** 刷新列表：翻页、刷新沿用已提交的搜索条件，不读输入框里未提交的内容 */
  async function handleRefresh() {
    loading.value = true;
    try {
      queryParams ??= await getQuery();
      const data = await fetchPage({
        ...queryParams,
        pageNo: pageNo.value,
        pageSize: pageSize.value,
      });
      list.value = data.list;
      total.value = data.total;
    } finally {
      loading.value = false;
    }
  }

  /** 搜索：记下搜索条件，回到第一页 */
  async function handleQuery() {
    queryParams = await getQuery();
    pageNo.value = 1;
    await handleRefresh();
  }

  /** 翻页、切换每页条数 */
  async function handlePageChange(page: number, size: number) {
    if (size !== pageSize.value) {
      page = 1;
    }
    pageNo.value = page;
    pageSize.value = size;
    await handleRefresh();
  }

  /** 删除后刷新：删除当前页最后一张卡片时，回到上一页 */
  async function refreshAfterDelete(count = 1) {
    if (list.value.length <= count && pageNo.value > 1) {
      pageNo.value--;
    }
    await handleRefresh();
  }

  return {
    handlePageChange,
    handleQuery,
    handleRefresh,
    list,
    loading,
    pageNo,
    pageSize,
    refreshAfterDelete,
    total,
  };
}

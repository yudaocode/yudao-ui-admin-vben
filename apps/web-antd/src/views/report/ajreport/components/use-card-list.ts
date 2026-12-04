import type { PageResult } from '@vben/request';

import type { ReportAjReportApi } from '#/api/report/ajreport/report';

import { ref } from 'vue';

/**
 * 卡片列表（大屏、数据报表、打印模板）的分页状态：搜索条件由页面的搜索表单提供
 *
 * @param fetchPage 分页接口
 * @param getQuery 读取搜索表单的条件（首次加载、查询、重置时读取）
 * @param defaultPageSize 每页条数（大屏同源为 8，其余为 10）
 */
export function useReportCardList(
  fetchPage: (
    params: ReportAjReportApi.ReportPageReq,
  ) => Promise<PageResult<ReportAjReportApi.Report>>,
  getQuery: () => Promise<Record<string, any>>,
  defaultPageSize = 10,
) {
  const loading = ref(true); // 列表的加载中
  const total = ref(0); // 列表的总条数
  const list = ref<ReportAjReportApi.Report[]>([]); // 列表的数据
  const pageNo = ref(1);
  const pageSize = ref(defaultPageSize);
  let queryParams: Record<string, any> | undefined; // 最后一次提交的搜索条件

  /** 查询列表：翻页、刷新沿用已提交的搜索条件，不读输入框里未提交的内容 */
  async function getList() {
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
    await getList();
  }

  /** 翻页、切换每页条数 */
  async function handlePageChange(page: number, size: number) {
    if (size !== pageSize.value) {
      page = 1;
    }
    pageNo.value = page;
    pageSize.value = size;
    await getList();
  }

  /** 删除后刷新：删除当前页最后一张卡片时，回到上一页 */
  async function refreshAfterDelete(count = 1) {
    if (list.value.length <= count && pageNo.value > 1) {
      pageNo.value--;
    }
    await getList();
  }

  return {
    getList,
    handlePageChange,
    handleQuery,
    list,
    loading,
    pageNo,
    pageSize,
    refreshAfterDelete,
    total,
  };
}

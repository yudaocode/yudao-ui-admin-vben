const DEFAULT_PAGE_SIZE = 200;

/** 自动翻页加载完整列表；requestPage 的返回结构与 @vben/request 的 PageResult 一致 */
export async function getAllPageItems<T>(
  requestPage: (
    pageNo: number,
    pageSize: number,
  ) => Promise<{ list: T[]; total: number }>,
  pageSize = DEFAULT_PAGE_SIZE,
): Promise<T[]> {
  const result: T[] = [];
  let pageNo = 1;
  let total: number;

  do {
    const page = await requestPage(pageNo, pageSize);
    result.push(...page.list);
    total = page.total;
    if (page.list.length === 0) {
      break;
    }
    pageNo++;
  } while (result.length < total);

  return result;
}

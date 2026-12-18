/** 版本弹窗的打开参数 */
export interface WorkflowVersionListData {
  workflowId: number | string; // 工作流编号
  workflowName?: string; // 工作流名称，展示在标题中
  onlineVersion?: null | number; // 线上版本号
  restorable?: boolean; // 是否可以恢复为草稿：只有所有者可以，控制台只读
}

/** 发布弹窗的打开参数 */
export interface WorkflowPublishFormData {
  workflowId: number | string; // 工作流编号；发布的是已保存的草稿
}

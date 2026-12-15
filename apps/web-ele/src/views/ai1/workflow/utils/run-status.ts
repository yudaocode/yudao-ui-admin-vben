import { DICT_TYPE } from '@vben/constants';
import { getDictObj } from '@vben/hooks';

/** 运行状态字典颜色对应的边框；类名需写全，供 Tailwind 静态提取 */
const RUN_BORDER_CLASSES: Record<string, string> = {
  primary: 'border-primary',
  success: 'border-success',
  danger: 'border-destructive',
  warning: 'border-warning',
  info: 'border-muted-foreground',
};

/** 节点运行状态对应的边框类名；没有运行状态或字典无颜色时为空 */
export function getRunBorderClass(runStatus?: number) {
  if (runStatus === undefined) {
    return '';
  }
  const colorType = getDictObj(
    DICT_TYPE.AI_WORKFLOW_NODE_RUN_STATUS,
    runStatus,
  )?.colorType;
  return RUN_BORDER_CLASSES[colorType || ''] || '';
}

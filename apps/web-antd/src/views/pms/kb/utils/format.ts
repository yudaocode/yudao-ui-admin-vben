import {
  PmsKnowledgeDocumentStatus,
  PmsKnowledgeObjectType,
} from '@vben/constants';

/** 获得知识对象图标 */
export function getKnowledgeObjectIcon(type: number) {
  return (
    {
      [PmsKnowledgeObjectType.LIBRARY]: 'lucide:notebook',
      [PmsKnowledgeObjectType.FOLDER]: 'lucide:folder',
      [PmsKnowledgeObjectType.DOCUMENT]: 'lucide:file-text',
      [PmsKnowledgeObjectType.FILE]: 'lucide:paperclip',
    }[type] || 'lucide:circle-help'
  );
}

/** 知识库文档状态对应的标签类型 */
export function getKnowledgeDocumentStatusTagType(status: number) {
  return status === PmsKnowledgeDocumentStatus.NORMAL ? 'success' : 'info';
}

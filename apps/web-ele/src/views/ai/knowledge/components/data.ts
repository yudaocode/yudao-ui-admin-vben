import type { VbenFormSchema } from '#/adapter/form';

import {
  AiModelTypeEnum,
  DICT_TYPE,
  KnowledgeDedupStrategyEnum,
  KnowledgeFusionStrategyEnum,
  KnowledgeParseEngineEnum,
  KnowledgeRetrievalModeEnum,
} from '@vben/constants';
import { getIntDictOptions, getStringDictOptions } from '@vben/hooks';

import { getSimpleModelList } from '#/api/ai/model';

/** 知识库表单：基本信息 */
export function useBasicFormSchema(): VbenFormSchema[] {
  return [
    {
      component: 'Input',
      fieldName: 'id',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      fieldName: 'avatar',
      label: '头像',
      component: 'ImageUpload',
    },
    {
      fieldName: 'name',
      label: '名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入知识库名称',
      },
      rules: 'required',
    },
    {
      fieldName: 'description',
      label: '描述',
      component: 'Textarea',
      componentProps: {
        rows: 3,
        placeholder: '请输入知识库描述',
      },
    },
    {
      fieldName: 'status',
      label: '状态',
      component: 'RadioGroup',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.COMMON_STATUS),
      },
      rules: 'required',
    },
    {
      component: 'Divider',
      fieldName: 'dedupDivider',
      label: '',
      hideLabel: true,
      renderComponentContent: () => ({
        default: () => ['文档上传／排重'],
      }),
    },
    {
      fieldName: 'dedupConfig.strategy',
      label: '去重策略',
      help: '只影响之后的导入；导入预览和提交复查都读这份设置。',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.AI_KNOWLEDGE_DEDUP_STRATEGY),
      },
    },
    {
      fieldName: 'dedupConfig.action',
      label: '冲突动作',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.AI_KNOWLEDGE_DEDUP_ACTION),
      },
      dependencies: {
        triggerFields: ['dedupConfig.strategy'],
        show: (values) =>
          values.dedupConfig?.strategy !== KnowledgeDedupStrategyEnum.NONE,
      },
    },
  ];
}

/** 知识库表单：检索 */
export function useSearchFormSchema(): VbenFormSchema[] {
  const isHybrid = (values: Record<string, any>) =>
    values.retrievalMode === KnowledgeRetrievalModeEnum.HYBRID;
  return [
    {
      fieldName: 'retrievalMode',
      label: '检索模式',
      component: 'RadioGroup',
      componentProps: {
        options: getStringDictOptions(DICT_TYPE.AI_KNOWLEDGE_RETRIEVAL_MODE),
        isButton: true,
      },
    },
    {
      fieldName: 'embeddingModelId',
      label: '向量模型',
      component: 'ApiSelect',
      componentProps: {
        api: () => getSimpleModelList(AiModelTypeEnum.EMBEDDING),
        labelField: 'name',
        valueField: 'id',
        clearable: true,
        placeholder: '请选择向量模型',
      },
      rules: 'selectRequired',
    },
    {
      fieldName: 'rerankModelId',
      label: '重排模型',
      component: 'ApiSelect',
      componentProps: {
        api: () => getSimpleModelList(AiModelTypeEnum.RERANK),
        labelField: 'name',
        valueField: 'id',
        clearable: true,
        placeholder: '不使用重排',
      },
    },
    {
      fieldName: 'searchConfig.topK',
      label: 'Top K',
      component: 'InputNumber',
      componentProps: { min: 1, max: 100, controlsPosition: 'right' },
    },
    {
      fieldName: 'searchConfig.similarityThreshold',
      label: '相似度阈值',
      help: '0 为不过滤',
      component: 'InputNumber',
      componentProps: {
        min: 0,
        max: 1,
        step: 0.05,
        precision: 2,
        controlsPosition: 'right',
      },
      dependencies: {
        triggerFields: ['retrievalMode'],
        show: (values) =>
          values.retrievalMode !== KnowledgeRetrievalModeEnum.KEYWORD,
      },
    },
    {
      fieldName: 'searchConfig.neighborChunkCount',
      label: '相邻段数',
      help: '相邻上下文段数：命中分段的前后各 N 段',
      component: 'InputNumber',
      componentProps: { min: 0, max: 3, controlsPosition: 'right' },
    },
    {
      fieldName: 'searchConfig.recallCandidateCount',
      label: '召回候选上限',
      help: '每路召回的候选上限',
      component: 'InputNumber',
      componentProps: { min: 1, max: 500, controlsPosition: 'right' },
    },
    {
      fieldName: 'searchConfig.fusionStrategy',
      label: '融合策略',
      component: 'Select',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.AI_KNOWLEDGE_FUSION_STRATEGY),
      },
      dependencies: {
        triggerFields: ['retrievalMode'],
        show: isHybrid,
      },
    },
    {
      fieldName: 'searchConfig.rrfK',
      label: 'RRF K',
      component: 'InputNumber',
      componentProps: { min: 1, max: 200, controlsPosition: 'right' },
      dependencies: {
        triggerFields: ['retrievalMode', 'searchConfig.fusionStrategy'],
        show: (values) =>
          isHybrid(values) &&
          values.searchConfig?.fusionStrategy ===
            KnowledgeFusionStrategyEnum.RRF,
      },
    },
    {
      fieldName: 'searchConfig.denseWeight',
      label: '向量权重',
      component: 'InputNumber',
      componentProps: {
        min: 0,
        max: 1,
        step: 0.1,
        precision: 2,
        controlsPosition: 'right',
      },
      dependencies: {
        triggerFields: ['retrievalMode', 'searchConfig.fusionStrategy'],
        show: (values) =>
          isHybrid(values) &&
          values.searchConfig?.fusionStrategy !==
            KnowledgeFusionStrategyEnum.RRF,
      },
    },
    {
      fieldName: 'searchConfig.rerankCandidateCount',
      label: '重排候选数',
      component: 'InputNumber',
      componentProps: { min: 1, max: 200, controlsPosition: 'right' },
      dependencies: {
        triggerFields: ['rerankModelId'],
        show: (values) => !!values.rerankModelId,
      },
    },
  ];
}

/** 知识库表单：解析 */
export function useParseFormSchema(): VbenFormSchema[] {
  const needOcrModel = (values: Record<string, any>) =>
    !!values.parseConfig?.imageExtractEnabled &&
    !!values.parseConfig?.imageOcrEnabled;
  const isDocling = (values: Record<string, any>) =>
    values.parseConfig?.engine === KnowledgeParseEngineEnum.DOCLING;
  return [
    {
      fieldName: 'parseConfig.engine',
      label: '解析引擎',
      help: 'Tika：直接读取文档正文，无需独立服务；PDF 内图片可由 PDFBox 提取。Docling：独立解析服务，可配置扫描页 OCR 与表格结构识别；服务地址、超时等由部署配置管理，此处不可编辑。',
      component: 'RadioGroup',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.AI_KNOWLEDGE_PARSE_ENGINE).map(
          (item) =>
            item.value === KnowledgeParseEngineEnum.BUILTIN
              ? { ...item, label: 'Tika' }
              : item,
        ),
        isButton: true,
      },
    },
    {
      fieldName: 'parseConfig.imageExtractEnabled',
      label: '提取图片',
      component: 'Switch',
    },
    {
      fieldName: 'parseConfig.imageOcrEnabled',
      label: '图片文字识别',
      help: '对提取出的图片调用下方 OCR 模型识别文字，Tika 与 Docling 都适用',
      component: 'Switch',
      dependencies: {
        triggerFields: ['parseConfig.imageExtractEnabled'],
        disabled: (values) => !values.parseConfig?.imageExtractEnabled,
      },
    },
    {
      fieldName: 'ocrModelId',
      label: '图片 OCR 模型',
      component: 'ApiSelect',
      componentProps: {
        api: () => getSimpleModelList(AiModelTypeEnum.OCR),
        labelField: 'name',
        valueField: 'id',
        clearable: true,
        placeholder: '请选择图片 OCR 模型',
      },
      dependencies: {
        triggerFields: [
          'parseConfig.imageExtractEnabled',
          'parseConfig.imageOcrEnabled',
        ],
        disabled: (values) => !needOcrModel(values),
        rules: (values) => (needOcrModel(values) ? 'selectRequired' : null),
      },
    },
    {
      fieldName: 'parseConfig.ocrEnabled',
      label: '扫描页 OCR',
      help: '由 Docling 识别扫描版 PDF、图片页面中的文字',
      component: 'Switch',
      dependencies: {
        triggerFields: ['parseConfig.engine'],
        show: isDocling,
      },
    },
    {
      fieldName: 'parseConfig.tableStructureEnabled',
      label: '表格结构识别',
      component: 'Switch',
      dependencies: {
        triggerFields: ['parseConfig.engine'],
        show: isDocling,
      },
    },
  ];
}

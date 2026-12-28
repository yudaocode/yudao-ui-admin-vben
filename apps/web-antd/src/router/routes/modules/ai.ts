import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/ai',
    name: 'Ai',
    meta: {
      title: 'Ai',
      hideInMenu: true,
    },
    children: [
      {
        path: 'knowledge/document',
        component: () => import('#/views/ai/knowledge/my/document/index.vue'),
        name: 'AiKnowledgeDocument',
        meta: {
          hideInMenu: true,
          canTo: true,
          title: '知识库文档',
          activePath: '/ai/knowledge',
        },
      },
      {
        path: 'knowledge/document/create',
        component: () =>
          import('#/views/ai/knowledge/my/document/form/index.vue'),
        name: 'AiKnowledgeDocumentCreate',
        meta: {
          noCache: true,
          hideInMenu: true,
          canTo: true,
          title: '创建文档',
          activePath: '/ai/knowledge',
        },
      },
      {
        path: 'knowledge/document/update',
        component: () =>
          import('#/views/ai/knowledge/my/document/form/index.vue'),
        name: 'AiKnowledgeDocumentUpdate',
        meta: {
          noCache: true,
          hideInMenu: true,
          canTo: true,
          title: '修改文档',
          activePath: '/ai/knowledge',
        },
      },
      {
        path: 'knowledge/retrieval',
        component: () => import('#/views/ai/knowledge/my/retrieval/index.vue'),
        name: 'AiKnowledgeRetrieval',
        meta: {
          noCache: true,
          hideInMenu: true,
          canTo: true,
          title: '文档召回测试',
          activePath: '/ai/knowledge',
        },
      },
      {
        path: 'knowledge/chunk',
        component: () => import('#/views/ai/knowledge/my/chunk/index.vue'),
        name: 'AiKnowledgeChunk',
        meta: {
          noCache: true,
          hideInMenu: true,
          canTo: true,
          title: '知识库分段',
          activePath: '/ai/knowledge',
        },
      },
      {
        path: 'workflow/create',
        component: () => import('#/views/ai/workflow/form/index.vue'),
        name: 'AiWorkflowCreate',
        meta: {
          noCache: true,
          hideInMenu: true,
          canTo: true,
          title: '设计 AI 工作流',
          activePath: '/ai/workflow',
        },
      },
      {
        path: 'workflow/:type/:id',
        component: () => import('#/views/ai/workflow/form/index.vue'),
        name: 'AiWorkflowUpdate',
        meta: {
          noCache: true,
          hideInMenu: true,
          canTo: true,
          title: '设计 AI 工作流',
          activePath: '/ai/workflow',
        },
      },
      {
        path: 'skill/file/:skillId',
        component: () => import('#/views/ai/skill/file/index.vue'),
        name: 'AiSkillFile',
        meta: {
          noCache: true,
          hideInMenu: true,
          canTo: true,
          title: '技能文件',
          activePath: '/ai/skill',
        },
      },
      {
        path: 'agent/design',
        component: () => import('#/views/ai/agent/form/index.vue'),
        name: 'AiAgentDesignCreate',
        meta: {
          noCache: true,
          hideInMenu: true,
          canTo: true,
          title: '编排 Agent',
          activePath: '/ai/agent',
        },
      },
      {
        path: 'agent/design/:id',
        component: () => import('#/views/ai/agent/form/index.vue'),
        name: 'AiAgentDesign',
        meta: {
          noCache: true,
          hideInMenu: true,
          canTo: true,
          title: '编排 Agent',
          activePath: '/ai/agent',
        },
      },
      // 市场：独立隐藏路由 {x}/market（创作类为 creation/{x}/market），入口为个人列表、创作页的右上按钮；
      // 页内不放返回按钮，activePath 指向实际入口菜单。管理页由后端菜单 {x}/manager 提供，这里不重复注册
      {
        path: 'agent/market',
        component: () => import('#/views/ai/agent/market/index.vue'),
        name: 'AiAgentMarket',
        meta: {
          noCache: true,
          hideInMenu: true,
          title: 'Agent 市场',
          activePath: '/ai/agent',
        },
      },
      {
        path: 'skill/market',
        component: () => import('#/views/ai/skill/market/index.vue'),
        name: 'AiSkillMarket',
        meta: {
          noCache: true,
          hideInMenu: true,
          title: 'Skills 市场',
          activePath: '/ai/skill',
        },
      },
      {
        path: 'mcp/market',
        component: () => import('#/views/ai/mcp/market/index.vue'),
        name: 'AiMcpMarket',
        meta: {
          noCache: true,
          hideInMenu: true,
          title: 'MCP 市场',
          activePath: '/ai/mcp',
        },
      },
      {
        path: 'workflow/market',
        component: () => import('#/views/ai/workflow/market/index.vue'),
        name: 'AiWorkflowMarket',
        meta: {
          noCache: true,
          hideInMenu: true,
          title: '工作流广场',
          activePath: '/ai/workflow',
        },
      },
      {
        path: 'tool/market',
        component: () => import('#/views/ai/tool/market/index.vue'),
        name: 'AiToolMarket',
        meta: {
          noCache: true,
          hideInMenu: true,
          title: '工具市场',
          activePath: '/ai/tool',
        },
      },
      {
        path: 'knowledge/market',
        component: () => import('#/views/ai/knowledge/market/index.vue'),
        name: 'AiKnowledgeMarket',
        meta: {
          noCache: true,
          hideInMenu: true,
          title: '知识库市场',
          activePath: '/ai/knowledge',
        },
      },
      {
        path: 'creation/image/market',
        component: () => import('#/views/ai/creation/image/market/index.vue'),
        name: 'AiImageMarket',
        meta: {
          noCache: true,
          hideInMenu: true,
          title: '图片市场',
          activePath: '/ai/creation/image',
        },
      },
      {
        path: 'creation/music/market',
        component: () => import('#/views/ai/creation/music/market/index.vue'),
        name: 'AiMusicMarket',
        meta: {
          noCache: true,
          hideInMenu: true,
          title: '音乐市场',
          activePath: '/ai/creation/music',
        },
      },
      {
        path: 'creation/video/market',
        component: () => import('#/views/ai/creation/video/market/index.vue'),
        name: 'AiVideoMarket',
        meta: {
          noCache: true,
          hideInMenu: true,
          title: '视频市场',
          activePath: '/ai/creation/video',
        },
      },
      {
        path: 'creation/drama/market',
        component: () => import('#/views/ai/creation/drama/market/index.vue'),
        name: 'AiDramaMarket',
        meta: {
          noCache: true,
          hideInMenu: true,
          title: '短剧市场',
          activePath: '/ai/creation/drama',
        },
      },
      // AI 创作：短剧项目表单（新建、编辑），可刷新、返回
      {
        path: 'creation/drama/project/create',
        component: () =>
          import('#/views/ai/creation/drama/project/form/index.vue'),
        name: 'AiDramaProjectCreate',
        meta: {
          noCache: true,
          hideInMenu: true,
          canTo: true,
          title: '新建短剧',
          activePath: '/ai/creation/drama',
        },
      },
      {
        path: 'creation/drama/project/:id',
        component: () =>
          import('#/views/ai/creation/drama/project/form/index.vue'),
        name: 'AiDramaProject',
        meta: {
          noCache: true,
          hideInMenu: true,
          canTo: true,
          title: '短剧项目',
          activePath: '/ai/creation/drama',
        },
      },
    ],
  },
];

export default routes;

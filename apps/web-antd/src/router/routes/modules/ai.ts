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
        component: () => import('#/views/ai/knowledge/document/index.vue'),
        name: 'AiKnowledgeDocument',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          title: '知识库文档',
          activePath: '/ai/knowledge',
        },
      },
      {
        path: 'knowledge/document/create',
        component: () => import('#/views/ai/knowledge/document/form/index.vue'),
        name: 'AiKnowledgeDocumentCreate',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          title: '创建文档',
          activePath: '/ai/knowledge',
        },
      },
      {
        path: 'knowledge/document/update',
        component: () => import('#/views/ai/knowledge/document/form/index.vue'),
        name: 'AiKnowledgeDocumentUpdate',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          title: '修改文档',
          activePath: '/ai/knowledge',
        },
      },
      {
        path: 'knowledge/retrieval',
        component: () =>
          import('#/views/ai/knowledge/knowledge/retrieval/index.vue'),
        name: 'AiKnowledgeRetrieval',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          title: '文档召回测试',
          activePath: '/ai/knowledge',
        },
      },
      {
        path: 'knowledge/segment',
        component: () => import('#/views/ai/knowledge/segment/index.vue'),
        name: 'AiKnowledgeSegment',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          title: '知识库分段',
          activePath: '/ai/knowledge',
        },
      },
      {
        path: String.raw`workflow/create/:id(\d+)?/:type(update|create)?`,
        component: () => import('#/views/ai/workflow/form/index.vue'),
        name: 'AiWorkflowCreate',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          title: '设计 AI 工作流',
          activePath: '/ai/workflow',
        },
      },
      {
        path: 'console/workflow/:type/:id',
        component: () => import('#/views/ai/workflow/form/index.vue'),
        name: 'AiWorkflowUpdate',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          title: '设计 AI 工作流',
          activePath: '/ai/workflow',
        },
      },
      {
        path: 'console/skill/file/:skillId',
        component: () => import('#/views/ai/skill/file/index.vue'),
        name: 'AiSkillFile',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          title: '技能文件',
          activePath: '/ai/console/skill',
        },
      },
      {
        path: 'image/market',
        component: () => import('#/views/ai/creation/image/market/index.vue'),
        name: 'AiImageMarket',
        meta: {
          noCache: true,
          hidden: true,
          title: '图片市场',
          activePath: '/ai/creation/image',
        },
      },
      {
        path: 'music/market',
        component: () => import('#/views/ai/creation/music/market/index.vue'),
        name: 'AiMusicMarket',
        meta: {
          noCache: true,
          hidden: true,
          title: '音乐市场',
          activePath: '/ai/creation/music',
        },
      },
      {
        path: 'video/market',
        component: () => import('#/views/ai/creation/video/market/index.vue'),
        name: 'AiVideoMarket',
        meta: {
          noCache: true,
          hidden: true,
          title: '视频市场',
          activePath: '/ai/creation/video',
        },
      },
      {
        path: 'drama/market',
        component: () => import('#/views/ai/creation/drama/market/index.vue'),
        name: 'AiDramaMarket',
        meta: {
          noCache: true,
          hidden: true,
          title: '短剧市场',
          activePath: '/ai/creation/drama',
        },
      },
      {
        path: 'creation/drama/project/create',
        component: () => import('#/views/ai/creation/drama/project/form/index.vue'),
        name: 'AiDramaProjectCreate',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          title: '新建短剧',
          activePath: '/ai/creation/drama',
        },
      },
      {
        path: 'creation/drama/project/:id',
        component: () => import('#/views/ai/creation/drama/project/form/index.vue'),
        name: 'AiDramaProject',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          title: '短剧项目',
          activePath: '/ai/creation/drama',
        },
      },
    ],
  },
];

export default routes;

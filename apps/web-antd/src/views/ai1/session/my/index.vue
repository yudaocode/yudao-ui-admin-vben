<script lang="ts" setup>
import type { AiAgentApi } from '#/api/ai1/agent';
import type { AiModelApi } from '#/api/ai1/model';
import type { AiSessionApi } from '#/api/ai1/session';
import type { AiSessionMessageApi } from '#/api/ai1/session/message';
import type { AiSessionMessageItem } from '#/views/ai1/utils/session';

import {
  computed,
  nextTick,
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  onMounted,
  ref,
  shallowRef,
  watch,
} from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { confirm, DocAlert, Page, useVbenDrawer } from '@vben/common-ui';
import {
  AiModelTypeEnum,
  AiSessionMessagePartTypeEnum,
  AiSessionMessageRoleEnum,
  AiSessionMessageStatusEnum,
  AiSessionSourceTypeEnum,
  AiSessionStreamEventEnum,
} from '@vben/constants';
import { IconifyIcon } from '@vben/icons';
import { getTabKey } from '@vben/stores';
import { getFileNameFromUrl, parseId } from '@vben/utils';

import { useFullscreen } from '@vueuse/core';
import {
  Avatar,
  Button,
  Dropdown,
  Empty,
  Menu,
  message,
  Select,
  Spin,
  Tooltip,
} from 'ant-design-vue';

import { getAgentSimpleList } from '#/api/ai1/agent';
import { getModelSimpleList } from '#/api/ai1/model';
import {
  createSessionMy,
  deleteSessionMy,
  getSessionMyList,
  updateSessionModelMy,
  updateSessionMy,
} from '#/api/ai1/session';
import {
  getSessionMessageMyList,
  resumeSessionMessageStream,
  sendSessionMessageStream,
  stopSessionMessageMy,
} from '#/api/ai1/session/message';
import { $t } from '#/locales';
import { getReasoningLevels } from '#/views/ai1/utils/reasoning';
import {
  cachedSessionViewKeys,
  getSessionMessageText,
} from '#/views/ai1/utils/session';

import SessionMemoryDrawer from '../components/memory-drawer.vue';
import SessionMessageInput from '../components/message-input.vue';
import SessionMessageSources from '../components/message-sources.vue';
import SessionMessageList from '../modules/message-list.vue';
import SessionList from '../modules/session-list.vue';

/** AI Agent 会话 */
defineOptions({ name: 'AiSession' });

const route = useRoute(); // 路由
const { beforeEach, resolve } = useRouter(); // 路由

const AGENT_ID_CACHE_KEY = 'AI_SESSION_AGENT_ID'; // 缓存 Key：上次选择的 Agent 编号
const DEFAULT_AGENT_CODE = 'default'; // 内置默认 Agent（通用助手）的标识，新会话空白页默认使用
const DEFAULT_WELCOME_MESSAGE = '你好，有什么可以帮你的？'; // Agent 未配置欢迎语时的兜底文案
const MAX_RESUME_ATTEMPTS = 3; // 断线后最多自动续传的次数
const RESUME_DELAY_MS = 500; // 续传的等待基数，单位：毫秒
const STOP_CONFIRM_DELAY_MS = 30_000; // 停止后等待终态的时长，超时回读确认，单位：毫秒

// ==================== 页面布局 ====================

const collapsed = ref(document.body.clientWidth < 768); // 会话列表是否收起；窄窗口默认收起
const { isFullscreen, enter, exit } = useFullscreen(); // 浏览器全屏
const pageFullscreen = ref(false); // 会话页是否全屏

/** 切换全屏：浏览器全屏，同时会话页铺满视口 */
async function toggleFullscreen() {
  if (pageFullscreen.value) {
    await exit();
    return;
  }
  await enter();
  pageFullscreen.value = true;
}

/** 退出浏览器全屏（含 Esc）时，会话页同步退出全屏 */
watch(isFullscreen, (value) => {
  if (!value) {
    pageFullscreen.value = false;
  }
});

// ==================== Agent ====================

const agentList = ref<AiAgentApi.Agent[]>([]); // Agent 列表
const agentLoading = ref(false); // Agent 列表加载中
const activeAgentId = ref<number>(); // 当前选中的 Agent 编号
const activeAgent = computed(() =>
  agentList.value.find((item) => item.id === activeAgentId.value),
); // 当前选中的 Agent

/** 加载 Agent 精简列表 */
async function getAgentList() {
  agentLoading.value = true;
  try {
    agentList.value = await getAgentSimpleList();
  } finally {
    agentLoading.value = false;
  }
}

/** 读取缓存的 Agent 编号 */
function getCachedAgentId() {
  return parseId(localStorage.getItem(AGENT_ID_CACHE_KEY));
}

/** 新会话空白页选中 Agent：保留输入框内容，发出第一条消息后会话绑定该 Agent */
function selectAgent(agentId: number) {
  resetSession();
  activeAgentId.value = agentId;
  localStorage.setItem(AGENT_ID_CACHE_KEY, String(agentId));
}

/** Agent 是否已固定：首条消息开始发送（含创建会话中）或已有会话时，不再允许切换 */
const agentLocked = computed(() => !!activeSessionId.value || streaming.value);

/** 右上角选择器切换 Agent：只在新会话、未开始发送时生效，避免会话绑错 Agent */
function handleAgentChange(agentId: any) {
  if (agentLocked.value) {
    return;
  }
  selectAgent(agentId as number);
  nextTick(() => messageInputRef.value?.focus());
}

/** Agent 下拉的名称过滤 */
function filterAgentOption(input: string, option: any) {
  const agent = agentList.value.find((item) => item.id === option?.value);
  return (agent?.name || '').toLowerCase().includes(input.toLowerCase());
}

/** 获得初始 Agent：优先路由参数，其次内置通用助手，再次缓存，最后第一个 */
function resolveInitialAgentId(
  rawAgentId = route.query.agentId,
): number | undefined {
  const exists = (id?: number) =>
    !!id && agentList.value.some((item) => item.id === id);
  const queryAgentId = parseId(rawAgentId);
  if (exists(queryAgentId)) {
    return queryAgentId;
  }
  if (rawAgentId && isCurrentInstanceActive()) {
    message.warning('指定的 Agent 不存在、已关闭或已被删除');
  }
  const defaultAgent = agentList.value.find(
    (item) => item.code === DEFAULT_AGENT_CODE,
  );
  if (defaultAgent) {
    return defaultAgent.id;
  }
  const cacheAgentId = getCachedAgentId();
  if (exists(cacheAgentId)) {
    return cacheAgentId;
  }
  return agentList.value[0]?.id;
}

// ==================== 会话 ====================

const sessionList = ref<AiSessionApi.Session[]>([]); // 会话列表
const sessionLoading = ref(false); // 会话列表加载中
const activeSessionId = ref<number>(); // 当前选中的会话编号，为空表示新会话
const activeSession = computed(() =>
  sessionList.value.find((item) => item.id === activeSessionId.value),
); // 当前选中的会话

/** 加载会话列表 */
async function getSessionList() {
  sessionLoading.value = true;
  try {
    sessionList.value = await getSessionMyList();
  } finally {
    sessionLoading.value = false;
  }
}

/** 回到新会话：断开接收，清空当前会话、新会话选择的模型与消息 */
function resetSession() {
  stopStream();
  activeSessionId.value = undefined;
  draftModelId.value = undefined;
  messageList.value = [];
}

/** 新会话：首次发送时才创建会话 */
function handleNewSession() {
  if (activeSessionId.value) {
    resetSession();
  } else {
    message.warning('已经是新会话');
  }
  nextTick(() => messageInputRef.value?.focus());
}

/** 选中会话：直接加载它的 Agent */
async function selectSession(sessionId: number) {
  // 断线后允许重开当前会话；接收或加载中避免重复请求
  if (
    sessionId === activeSessionId.value &&
    (streaming.value || messageLoading.value || !hasInterruptedMessage())
  ) {
    return;
  }
  stopStream();
  const session = sessionList.value.find((item) => item.id === sessionId);
  if (session) {
    activeAgentId.value = session.agentId;
  }
  activeSessionId.value = sessionId;
  messageList.value = [];
  await getSessionMessageList();
}

/** 修改会话标题 */
async function handleSessionRename(
  session: AiSessionApi.Session,
  title: string,
) {
  await updateSessionMy({ id: session.id, title });
  session.title = title;
  message.success($t('ui.actionMessage.operationSuccess'));
}

/** 置顶、取消置顶会话 */
async function handleSessionPin(session: AiSessionApi.Session) {
  const pinned = !session.pinned;
  await updateSessionMy({ id: session.id, pinned });
  message.success(pinned ? '已置顶' : '已取消置顶');
  await getSessionList();
}

/** 右上角菜单 */
function handleMenuCommand(command: string) {
  if (command === 'memory') {
    if (activeAgentId.value) {
      memoryDrawerApi.setData({ agentId: activeAgentId.value }).open();
    }
  } else if (command === 'pin' && activeSession.value) {
    handleSessionPin(activeSession.value);
  } else if (command === 'delete' && activeSession.value) {
    handleSessionDelete(activeSession.value);
  }
}

/** 删除会话 */
async function handleSessionDelete(session: AiSessionApi.Session) {
  try {
    await confirm(`确认删除会话「${session.title}」？`);
    await deleteSessionMy(session.id);
    if (session.id === activeSessionId.value) {
      resetSession();
    }
    message.success($t('ui.actionMessage.deleteSuccess', [session.title]));
    await getSessionList();
  } catch {}
}

// ==================== 输入区：模型、思考档位、联网、附件 ====================

const prompt = ref(''); // 输入框内容
const attachmentUrls = ref<string[]>([]); // 本轮附件
const webSearch = ref(false); // 是否联网搜索
const messageInputRef = ref(); // 输入区
const draftModelId = ref<number>(); // 新会话（尚未创建）选择的模型
const currentModelId = computed(() =>
  activeSessionId.value ? activeSession.value?.modelId : draftModelId.value,
); // 当前选中的会话模型

const [MemoryDrawer, memoryDrawerApi] = useVbenDrawer({
  connectedComponent: SessionMemoryDrawer,
  destroyOnClose: true,
}); // 长期记忆抽屉

const chatModelList = ref<AiModelApi.Model[]>([]); // 对话模型列表，用于读取思考档位
const reasoningLevel = ref<string>(); // 本轮思考档位
const effectiveModel = computed(() => {
  const modelId = currentModelId.value || activeAgent.value?.modelId;
  return chatModelList.value.find((item) => item.id === modelId);
}); // 生效模型：会话改选的模型优先，否则 Agent 默认模型
const reasoningLevels = computed(() =>
  getReasoningLevels(effectiveModel.value?.reasoningConfig),
); // 生效模型可选的思考档位
watch(
  effectiveModel,
  (model) => {
    reasoningLevel.value = model?.reasoningConfig?.defaultLevel;
  },
  { immediate: true },
);

/** 修改会话模型：已有会话立即保存，新会话在创建时一并保存 */
async function handleModelChange(modelId?: number) {
  if (!activeSessionId.value || !activeSession.value) {
    draftModelId.value = modelId;
    return;
  }
  const session = activeSession.value;
  await updateSessionModelMy({ id: session.id, modelId });
  session.modelId = modelId;
  message.success($t('ui.actionMessage.operationSuccess'));
}

// ==================== 消息 ====================

const messageList = ref<AiSessionMessageItem[]>([]); // 消息列表
const messageLoading = ref(false); // 消息列表加载中
const messageListRef = ref(); // 消息列表 Ref
const welcomeVisible = computed(
  () =>
    agentList.value.length > 0 &&
    !messageLoading.value &&
    !(activeSessionId.value && messageList.value.length > 0) &&
    !!activeAgent.value,
); // 是否展示新会话欢迎区：与模板分支一致，欢迎区与输入框成组居中
let pageActive = true; // 页面是否处于激活状态

/** 加载消息列表，自动续传生成中的助手消息 */
async function getSessionMessageList() {
  const sessionId = activeSessionId.value;
  if (!sessionId || !pageActive) {
    return;
  }
  messageLoading.value = true;
  try {
    const list = await getSessionMessageMyList(sessionId);
    // 加载期间切换了会话、离开了页面或已在接收，丢弃结果
    if (sessionId !== activeSessionId.value || !pageActive || streaming.value) {
      return;
    }
    messageList.value = list;
  } finally {
    // 只复位本会话的加载状态，避免旧会话的响应结束新会话的加载
    if (sessionId === activeSessionId.value) {
      messageLoading.value = false;
    }
  }
  scrollToBottom(true);
  // 续传生成中的助手消息
  const generatingMessage = messageList.value.find(
    (item) =>
      item.role === AiSessionMessageRoleEnum.ASSISTANT &&
      item.status === AiSessionMessageStatusEnum.GENERATING,
  );
  if (generatingMessage) {
    // 后台续传，不等待流结束，避免阻塞会话切换和页面初始化
    resumeMessage(generatingMessage).catch(() => {});
  }
}

/** 是否有已中断接收、仍在生成的助手消息 */
function hasInterruptedMessage() {
  return messageList.value.some(
    (item) =>
      item.role === AiSessionMessageRoleEnum.ASSISTANT &&
      item.status === AiSessionMessageStatusEnum.GENERATING &&
      item.interrupted,
  );
}

// ==================== 来源栏 ====================

const sourceTarget = shallowRef<AiSessionMessageItem>(); // 来源栏查看的消息
const sourceType = ref<string>(AiSessionSourceTypeEnum.WEB); // 来源栏查看的来源类型
let sourceTrigger: HTMLElement | undefined; // 打开来源栏的入口，关闭后把焦点还给它
const sourceMessage = computed(() =>
  messageList.value.find((item) => item.id === sourceTarget.value?.id),
); // 来源栏实际展示的消息：消息不在当前列表（切换会话、新会话）时不展示

/** 打开来源栏；再次点击同一入口时收起 */
function handleSourceToggle(item: AiSessionMessageItem, type: string) {
  if (sourceMessage.value?.id === item.id && sourceType.value === type) {
    closeSource();
    return;
  }
  sourceTrigger =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : undefined;
  sourceTarget.value = item;
  sourceType.value = type;
}

/** 关闭来源栏 */
function closeSource() {
  sourceTarget.value = undefined;
  sourceTrigger?.focus({ preventScroll: true });
  sourceTrigger = undefined;
}

/** 滚动到底部 */
async function scrollToBottom(force = false) {
  await nextTick();
  messageListRef.value?.scrollToBottom(force);
}

// ==================== 发送与流式接收 ====================

const streaming = ref(false); // 是否正在接收流
const stopRequested = ref(false); // 是否已点击停止，等待服务端终态
let stopSubmitted = false; // 停止请求是否已提交
let stopTimer: ReturnType<typeof setTimeout> | undefined; // 停止等待的定时器
let streamController: AbortController | undefined; // SSE 中止控制器
let streamingMessage: AiSessionMessageItem | undefined; // 当前接收的助手消息
let streamSeq = 0; // 流序号，用于丢弃过期流的事件

/** 流状态 */
interface StreamState {
  messageId?: number; // 助手消息编号
  lastEventId?: string; // 最后的事件编号，用于续传
  finished: boolean; // 是否已收到终态
}

/** 打开流的方法 */
type StreamOpener = (
  controller: AbortController,
  handlers: AiSessionMessageApi.SessionStreamHandlers,
) => Promise<void>;

/** 发送预设问题 */
function sendPresetQuestion(question: string) {
  prompt.value = question;
  sendMessage();
}

/** 取用户消息附件的地址（后端返回的是临时地址，发送时由后端校验并规范化）；没有可用地址的附件不重发 */
function getAttachmentUrls(
  userMessage: AiSessionMessageItem,
): string[] | undefined {
  const urls = (userMessage.attachments || [])
    .map((item) => item.url)
    .filter((url): url is string => !!url);
  return urls.length > 0 ? urls : undefined;
}

/** 重新生成：用上一条用户消息的内容追加新一轮 */
function handleRegenerate(assistantMessage: AiSessionMessageItem) {
  const index = messageList.value.findIndex(
    (item) => item.id === assistantMessage.id,
  );
  const userMessage = messageList.value
    .slice(0, index)
    .findLast((item) => item.role === AiSessionMessageRoleEnum.USER);
  if (!userMessage) {
    return;
  }
  sendMessage({
    content: getSessionMessageText(userMessage),
    attachments: getAttachmentUrls(userMessage),
  });
}

/** 编辑后重发：内容与附件回填输入框，修改后发送，追加新一轮 */
function handleEditResend(userMessage: AiSessionMessageItem) {
  prompt.value = getSessionMessageText(userMessage);
  attachmentUrls.value = getAttachmentUrls(userMessage) || [];
  nextTick(() => messageInputRef.value?.focus());
}

/** 发送消息：输入区提交、预设问题、重新生成的统一入口；override 用于重新生成，使用指定的内容与附件 */
async function sendMessage(override?: {
  attachments?: string[];
  content: string;
}) {
  // 1. 校验
  const content = (override ? override.content : prompt.value).trim();
  if (!content) {
    message.warning('请输入你的问题');
    return;
  }
  if (streaming.value || !activeAgentId.value) {
    return;
  }
  // 附件仍在上传时不发送，避免本轮漏带、下一轮误带
  if (!override && messageInputRef.value?.uploading) {
    message.warning('附件上传中，请稍候再发送');
    return;
  }

  // 2. 新会话时，先创建会话
  if (!activeSessionId.value) {
    const seq = streamSeq; // 切换 Agent、会话时序号会变化
    streaming.value = true; // 防止重复发送
    try {
      const sessionId = await createSessionMy(activeAgentId.value);
      // 创建期间切换了 Agent 或会话，不再发送
      if (seq !== streamSeq) {
        return;
      }
      activeSessionId.value = sessionId;
      await getSessionList();
      // 新会话选择了模型时，保存到会话
      if (seq === streamSeq && draftModelId.value && activeSession.value) {
        const session = activeSession.value;
        await updateSessionModelMy({
          id: session.id,
          modelId: draftModelId.value,
        });
        session.modelId = draftModelId.value;
      }
    } catch {
      return;
    } finally {
      // 已切换时，接收状态归新的 Agent、会话所有，不再复位
      if (seq === streamSeq) {
        streaming.value = false;
      }
    }
    if (seq !== streamSeq) {
      return;
    }
  }
  const sessionId = activeSessionId.value!;

  // 3. 追加用户消息、助手消息；编号为临时值，由 stream 事件回填
  let attachments: string[] | undefined;
  if (override) {
    attachments = override.attachments?.length
      ? [...override.attachments]
      : undefined;
  } else {
    prompt.value = '';
    attachments =
      attachmentUrls.value.length > 0 ? [...attachmentUrls.value] : undefined;
    attachmentUrls.value = [];
  }
  const now = new Date();
  messageList.value.push(
    {
      id: -now.getTime(),
      sessionId,
      role: AiSessionMessageRoleEnum.USER,
      parts: [
        { id: 'p1', type: AiSessionMessagePartTypeEnum.TEXT, text: content },
      ],
      status: AiSessionMessageStatusEnum.SUCCESS,
      attachments: attachments?.map((url) => ({
        name: getFileNameFromUrl(url),
        url,
      })),
      createTime: now,
    },
    {
      id: -now.getTime() - 1,
      sessionId,
      role: AiSessionMessageRoleEnum.ASSISTANT,
      parts: [],
      status: AiSessionMessageStatusEnum.GENERATING,
      createTime: now,
    },
  );
  // 取回响应式对象，保证视图更新
  const assistantMessage = messageList.value[messageList.value.length - 1]!;
  scrollToBottom(true);

  // 4. 流式接收
  await runStream(assistantMessage, (controller, handlers) =>
    sendSessionMessageStream(
      {
        sessionId,
        content,
        webSearch: webSearch.value && !!activeAgent.value?.webSearchEnabled,
        attachmentUrls: attachments,
        reasoningLevel:
          reasoningLevels.value.length > 0 ? reasoningLevel.value : undefined,
      },
      controller,
      handlers,
    ),
  );
}

/** 续传助手消息 */
async function resumeMessage(assistantMessage: AiSessionMessageItem) {
  assistantMessage.parts = [];
  assistantMessage.chunks = undefined;
  assistantMessage.webSearchPages = undefined;
  assistantMessage.interrupted = false;
  await runStream(assistantMessage, (controller, handlers) =>
    resumeSessionMessageStream(
      assistantMessage.id,
      undefined,
      controller,
      handlers,
    ),
  );
}

/** 执行流式接收，意外断线时自动续传 */
async function runStream(
  assistantMessage: AiSessionMessageItem,
  open: StreamOpener,
) {
  const seq = ++streamSeq;
  resetStop();
  streaming.value = true;
  streamingMessage = assistantMessage;
  const state: StreamState = {
    messageId: assistantMessage.id > 0 ? assistantMessage.id : undefined,
    lastEventId: undefined,
    finished: false,
  };
  const handlers = createStreamHandlers(assistantMessage, state, seq);
  let opener = open;
  let attempts = 0;
  let confirmed = false; // 数据库是否已确认终态
  try {
    while (true) {
      const controller = new AbortController();
      streamController = controller;
      try {
        // 异常交给下方续传判断
        await opener(controller, handlers);
      } catch {}
      // 已切换会话或离开页面
      if (seq !== streamSeq) {
        break;
      }
      // 已收到终态，或已请求停止：不再续传
      if (state.finished || stopRequested.value) {
        break;
      }
      // 无法续传，或已达上限
      if (!state.messageId || attempts >= MAX_RESUME_ATTEMPTS) {
        assistantMessage.interrupted = true;
        message.warning('连接已中断，可稍后重新打开该会话继续查看');
        break;
      }
      attempts++;
      await new Promise((resolve) =>
        setTimeout(resolve, RESUME_DELAY_MS * attempts),
      );
      // 等待期间被停止
      if (seq !== streamSeq) {
        break;
      }
      const messageId = state.messageId;
      opener = (controller, handlers) =>
        resumeSessionMessageStream(
          messageId,
          state.lastEventId,
          controller,
          handlers,
        );
    }
    // 回读数据库终态，避免把连接关闭当作停止或完成
    if (seq === streamSeq && (state.finished || stopRequested.value)) {
      confirmed = await reconcileMessage(assistantMessage, seq);
      if (
        !confirmed &&
        seq === streamSeq &&
        assistantMessage.status === AiSessionMessageStatusEnum.GENERATING
      ) {
        assistantMessage.interrupted = true;
        message.warning(
          stopRequested.value
            ? '连接已中断，停止结果尚未确认，请稍后重新打开该会话查看'
            : '连接已中断，服务端可能仍在生成，请稍后重新打开该会话查看',
        );
      }
    }
  } finally {
    // 仍是当前流时才复位
    if (seq === streamSeq) {
      resetStop();
      streaming.value = false;
      streamController = undefined;
      streamingMessage = undefined;
    }
  }
  if ((state.finished || confirmed) && seq === streamSeq) {
    await scrollToBottom();
    await getSessionList();
  }
}

/** 创建 SSE 回调 */
function createStreamHandlers(
  assistantMessage: AiSessionMessageItem,
  state: StreamState,
  seq: number,
): AiSessionMessageApi.SessionStreamHandlers {
  return {
    onEvent: (event) => {
      if (seq !== streamSeq) {
        return;
      }
      // 记录事件编号，用于续传
      if (event.id) {
        state.lastEventId = event.id;
      }
      switch (event.event) {
        // 终态：生成结束
        case AiSessionStreamEventEnum.DONE: {
          state.finished = true;
          clearStopTimer();
          // 已请求停止时，终态以数据库为准
          if (
            !stopRequested.value &&
            assistantMessage.status === AiSessionMessageStatusEnum.GENERATING
          ) {
            assistantMessage.status =
              event.data?.status ?? AiSessionMessageStatusEnum.SUCCESS;
          }
          break;
        }
        // 片段文本增量：按 partId 追加，没有就新建
        case AiSessionStreamEventEnum.DELTA: {
          const { partId, partType, text } = event.data || {};
          if (!partId) {
            break;
          }
          const part = assistantMessage.parts.find(
            (item) => item.id === partId,
          );
          if (part) {
            part.text = (part.text || '') + (text || '');
          } else {
            assistantMessage.parts.push({
              id: partId,
              type: partType,
              text: text || '',
            });
          }
          scrollToBottom();
          break;
        }
        // 终态：生成失败
        case AiSessionStreamEventEnum.ERROR: {
          state.finished = true;
          clearStopTimer();
          assistantMessage.status = AiSessionMessageStatusEnum.FAILED;
          assistantMessage.errorMessage = event.data
            ? String(event.data)
            : undefined;
          break;
        }
        // 完整片段（工具调用）：按编号替换，没有就追加
        case AiSessionStreamEventEnum.PART: {
          const part = event.data;
          if (!part?.id) {
            break;
          }
          const index = assistantMessage.parts.findIndex(
            (item) => item.id === part.id,
          );
          if (index === -1) {
            assistantMessage.parts.push(part);
          } else {
            assistantMessage.parts[index] = part;
          }
          scrollToBottom();
          break;
        }
        // 引用：整体替换
        case AiSessionStreamEventEnum.REFS: {
          assistantMessage.chunks = event.data?.chunks;
          assistantMessage.webSearchPages = event.data?.webSearchPages;
          break;
        }
        // 助手消息编号
        case AiSessionStreamEventEnum.STREAM: {
          state.messageId = parseId(event.data) as number;
          assistantMessage.id = state.messageId;
          // 消息落库前点击了停止，此时再提交
          if (stopRequested.value) {
            submitStop(seq);
          }
          break;
        }
        // Token 用量
        case AiSessionStreamEventEnum.USAGE: {
          Object.assign(assistantMessage, event.data);
          break;
        }
        // 其它事件：忽略
      }
    },
    onError: (error) => {
      // 抛出异常，终止 fetch-event-source 的自动重试
      throw error;
    },
    onClose: () => {},
  };
}

/** 回读数据库中的助手消息：已终态时以数据库为准；仍在生成时只同步状态，保留已收到的内容 */
async function reconcileMessage(
  assistantMessage: AiSessionMessageItem,
  seq: number,
) {
  const list = await getSessionMessageMyList(assistantMessage.sessionId).catch(
    () => undefined,
  );
  const saved = list?.find((item) => item.id === assistantMessage.id);
  if (seq !== streamSeq || !saved) {
    return false;
  }
  if (saved.status === AiSessionMessageStatusEnum.GENERATING) {
    // 例如传输层 ERROR：服务端仍在生成，恢复为可续传
    assistantMessage.status = saved.status;
    assistantMessage.errorMessage = undefined;
    return false;
  }
  Object.assign(assistantMessage, saved, {
    interrupted: false,
    errorMessage: undefined,
  });
  return true;
}

/** 停止接收：切换会话、离开页面时使用，服务端继续生成 */
function stopStream() {
  messageLoading.value = false;
  if (streamingMessage?.status === AiSessionMessageStatusEnum.GENERATING) {
    streamingMessage.interrupted = true;
  }
  streamSeq++;
  resetStop();
  streamController?.abort();
  streamController = undefined;
  streamingMessage = undefined;
  streaming.value = false;
}

/** 停止生成：消息落库前点击时先记录，收到 stream 事件后再提交 */
function handleStop() {
  const assistantMessage = streamingMessage;
  if (
    stopRequested.value ||
    !assistantMessage ||
    assistantMessage.status !== AiSessionMessageStatusEnum.GENERATING
  ) {
    return;
  }
  stopRequested.value = true;
  const seq = streamSeq;
  if (assistantMessage.id > 0) {
    submitStop(seq);
    return;
  }
  stopTimer = setTimeout(() => {
    stopTimer = undefined;
    if (seq === streamSeq && stopRequested.value && !stopSubmitted) {
      message.warning('消息尚未提交，停止请求等待中，请勿重复发送');
    }
  }, STOP_CONFIRM_DELAY_MS);
}

/** 提交停止请求，继续接收 SSE 直到服务端终态 */
async function submitStop(seq: number) {
  const assistantMessage = streamingMessage;
  if (seq !== streamSeq || !assistantMessage || stopSubmitted) {
    return;
  }
  stopSubmitted = true;
  clearStopTimer();
  try {
    await stopSessionMessageMy(assistantMessage.sessionId);
  } catch {
    if (seq === streamSeq && stopRequested.value) {
      resetStop();
      message.error('停止失败，本次生成仍在继续，请重试');
    }
    return;
  }
  if (seq !== streamSeq || !stopRequested.value) {
    return;
  }
  // 长时间未收到终态时，回读确认
  stopTimer = setTimeout(
    () => confirmStop(assistantMessage, seq),
    STOP_CONFIRM_DELAY_MS,
  );
}

/** 确认停止结果：数据库已终态时关闭连接，由 runStream 收尾 */
async function confirmStop(
  assistantMessage: AiSessionMessageItem,
  seq: number,
) {
  stopTimer = undefined;
  const confirmed = await reconcileMessage(assistantMessage, seq);
  if (seq !== streamSeq || !stopRequested.value) {
    return;
  }
  if (confirmed) {
    streamController?.abort();
  } else {
    message.warning(
      '停止请求已提交，仍在等待服务端确认，可稍后重新打开该会话查看',
    );
  }
}

/** 复位停止状态 */
function resetStop() {
  stopRequested.value = false;
  stopSubmitted = false;
  clearStopTimer();
}

/** 清除停止等待的定时器 */
function clearStopTimer() {
  if (stopTimer) {
    clearTimeout(stopTimer);
    stopTimer = undefined;
  }
}

// ==================== 初始化 ====================

let initialized = false; // 是否已初始化

/** 初始化 */
onMounted(async () => {
  const initialSessionId = parseId(route.query.id);
  const initialRawAgentId = route.query.agentId;
  getModelSimpleList(AiModelTypeEnum.CHAT).then(
    (list) => (chatModelList.value = list),
  );
  await Promise.all([getAgentList(), getSessionList()]);
  if (initialSessionId) {
    // URL 带会话编号时，回到该会话，并加载它的 Agent
    if (sessionList.value.some((item) => item.id === initialSessionId)) {
      await selectSession(initialSessionId);
    } else if (isCurrentInstanceActive()) {
      message.warning('指定的会话不存在或已被删除');
    }
  }
  // 否则是新会话空白页：路由指定的 Agent，默认使用通用助手
  if (!activeSessionId.value && !activeAgent.value) {
    const agentId = resolveInitialAgentId(initialRawAgentId);
    if (agentId) {
      selectAgent(agentId);
    }
  }
  initialized = true;
  syncUrl();
});

/** 再次激活：首页明确打开时，重新定位到目标；否则恢复失活时断开的接收 */
onActivated(() => {
  pageActive = true;
  const open = pendingOpen;
  pendingOpen = false;
  // 首次挂载由 onMounted 按 query 初始化，不重复处理
  if (!initialized) {
    return;
  }
  if (open) {
    handleOpen();
    return;
  }
  syncUrl();
  // 失活时丢弃了加载结果或断开了接收，重新加载并续传
  if (
    activeSessionId.value &&
    !streaming.value &&
    !messageLoading.value &&
    (messageList.value.length === 0 || hasInterruptedMessage())
  ) {
    getSessionMessageList();
  }
});

// ==================== 首页明确打开 ====================

const OPEN_QUERY_KEY = 'open'; // 一次性参数：首页「新建会话」「继续会话」「从 Agent 开始」时携带
const sessionRoutePath = route.path; // 本会话实例挂载时的固定路由路径，避免全局 useRoute 切页后变化
const viewKey = getTabKey(route); // 本实例的缓存 key
let pendingOpen = false; // 是否有待处理的明确打开
cachedSessionViewKeys.add(viewKey);

/** 当前是否仍停留在本缓存实例（区分已切往其它页面或同路径的另一缓存会话标签） */
function isCurrentInstanceActive() {
  return pageActive && getTabKey(route) === viewKey;
}

/**
 * 进入会话页前去掉一次性参数，标签页与缓存 key 保持不变：
 * 1. 目标正是本实例：记下待处理，激活后由 handleOpen 重新定位
 * 2. 目标是其它已缓存实例：交给该实例的守卫处理
 * 3. 目标未缓存：直接进入，由新实例在 onMounted 中按 query 初始化
 */
const removeOpenGuard = beforeEach((to) => {
  const isSessionRoute =
    to.name === 'AiSession' ||
    to.path === sessionRoutePath ||
    to.path === '/ai1/session';
  if (!isSessionRoute || to.query[OPEN_QUERY_KEY] === undefined) {
    return true;
  }
  const query = { ...to.query };
  Reflect.deleteProperty(query, OPEN_QUERY_KEY);
  const target = { path: to.path, query, hash: to.hash };
  const targetKey = getTabKey({
    ...to,
    fullPath: resolve(target).fullPath,
    query,
  });
  if (targetKey === viewKey) {
    pendingOpen = true;
    return target;
  }
  return cachedSessionViewKeys.has(targetKey) ? true : target;
});

/** 明确打开：按本页 query 定位到指定会话、指定 Agent 的新会话；都没有时进入新会话 */
async function handleOpen() {
  if (!isCurrentInstanceActive()) {
    return;
  }
  const sessionId = parseId(route.query.id);
  const agentId = parseId(route.query.agentId);
  if (sessionId) {
    await getSessionList(); // 会话可能已在其它页面新建或删除
    if (!isCurrentInstanceActive()) {
      return;
    }
    if (sessionList.value.some((item) => item.id === sessionId)) {
      await selectSession(sessionId);
    } else {
      message.warning('指定的会话不存在或已被删除');
    }
    syncUrl();
    return;
  }
  if (agentId) {
    await getAgentList(); // Agent 可能已新建、关闭或删除
    if (!isCurrentInstanceActive()) {
      return;
    }
    if (agentList.value.some((item) => item.id === agentId)) {
      selectAgent(agentId);
    } else {
      message.warning('指定的 Agent 不存在、已关闭或已被删除');
    }
    syncUrl();
    return;
  }
  if (activeSessionId.value) {
    handleNewSession();
  }
  syncUrl();
}

/** 同步当前 Agent、会话到 URL：仅在本实例处于当前激活标签时修改地址栏，避免覆盖其它页面或其它缓存标签查询参数 */
function syncUrl() {
  if (!isCurrentInstanceActive()) {
    return;
  }
  const url = resolve({
    path: sessionRoutePath,
    query: {
      ...(activeAgentId.value ? { agentId: String(activeAgentId.value) } : {}),
      ...(activeSessionId.value ? { id: String(activeSessionId.value) } : {}),
    },
  }).href;
  window.history.replaceState(window.history.state, '', url);
}
watch([activeAgentId, activeSessionId], () => {
  if (initialized) {
    syncUrl();
  }
});

/** 切换会话：清空来源栏；首次发送创建会话时保留 */
watch(activeSessionId, (_, oldValue) => {
  if (oldValue) {
    sourceTarget.value = undefined;
    sourceTrigger = undefined;
  }
});

/** 切换标签页：只断开接收，不终止生成 */
onDeactivated(() => {
  pageActive = false;
  stopStream();
});

/** 离开页面 */
onBeforeUnmount(() => {
  pageActive = false;
  stopStream();
  removeOpenGuard();
  cachedSessionViewKeys.delete(viewKey);
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="Agent 对话" url="https://doc.iocoder.cn/ai/session/" />
    </template>
    <div
      class="flex overflow-hidden bg-card"
      :class="
        pageFullscreen
          ? 'fixed left-0 top-0 z-[1000] h-screen w-screen'
          : 'relative h-full w-full rounded-md'
      "
    >
      <!-- 左侧：会话列表 -->
      <SessionList
        v-show="!collapsed"
        :session-list="sessionList"
        :loading="sessionLoading"
        :active-id="activeSessionId"
        :fullscreen="pageFullscreen"
        @create="handleNewSession"
        @select="(item) => selectSession(item.id)"
        @rename="handleSessionRename"
        @pin="handleSessionPin"
        @delete="handleSessionDelete"
        @toggle-fullscreen="toggleFullscreen"
      />

      <!-- 右侧：会话 -->
      <div class="flex min-w-0 flex-1 flex-col bg-card">
        <div
          class="flex h-[52px] flex-shrink-0 items-center gap-2 border-b border-border px-4"
        >
          <Tooltip :title="collapsed ? '展开会话列表' : '收起会话列表'">
            <Button
              type="text"
              shape="circle"
              class="flex flex-shrink-0 items-center justify-center"
              :aria-label="collapsed ? '展开会话列表' : '收起会话列表'"
              @click="collapsed = !collapsed"
            >
              <IconifyIcon
                :icon="
                  collapsed
                    ? 'lucide:panel-left-open'
                    : 'lucide:panel-left-close'
                "
                class="size-[17px]"
              />
            </Button>
          </Tooltip>
          <!-- 左上角：会话标题 -->
          <div class="min-w-0 flex-1 truncate text-[15px] font-semibold">
            {{ activeSession?.title || '新会话' }}
          </div>
          <!-- 右上角：新会话可选 Agent；首条消息开始发送后固定，只展示当前 Agent 名称 -->
          <div
            v-if="!agentLocked && agentList.length > 0"
            class="flex min-w-0 flex-shrink-0 items-center gap-2"
          >
            <Avatar
              v-if="activeAgent"
              :size="20"
              :src="activeAgent.avatar || undefined"
              class="flex-shrink-0 !bg-primary/10 !text-primary"
            >
              <template #icon>
                <IconifyIcon
                  icon="lucide:bot"
                  class="inline-block size-3 align-[-0.125em]"
                />
              </template>
            </Avatar>
            <Tooltip
              title="发出首条消息后，会话固定使用该 Agent"
              placement="bottom"
              :mouse-enter-delay="0.6"
            >
              <Select
                :value="activeAgent?.id"
                show-search
                :filter-option="filterAgentOption"
                option-label-prop="label"
                placeholder="选择 Agent"
                not-found-content="没有匹配的 Agent"
                aria-label="选择 Agent"
                class="max-w-full !w-[240px]"
                :dropdown-match-select-width="320"
                @change="handleAgentChange"
              >
                <!-- 带描述的选项为两行 -->
                <Select.Option
                  v-for="item in agentList"
                  :key="item.id"
                  :value="item.id"
                  :label="item.name"
                >
                  <div class="flex items-center gap-2 overflow-hidden">
                    <Avatar
                      :size="24"
                      :src="item.avatar || undefined"
                      class="flex-shrink-0 !bg-primary/10 !text-primary"
                    >
                      <template #icon>
                        <IconifyIcon
                          icon="lucide:bot"
                          class="inline-block size-3.5 align-[-0.125em]"
                        />
                      </template>
                    </Avatar>
                    <div class="min-w-0 flex-1 overflow-hidden">
                      <div class="truncate leading-[18px]">{{ item.name }}</div>
                      <div
                        v-if="item.description"
                        class="truncate text-xs leading-4 text-muted-foreground"
                        :title="item.description"
                      >
                        {{ item.description }}
                      </div>
                    </div>
                  </div>
                </Select.Option>
              </Select>
            </Tooltip>
          </div>
          <div
            v-else-if="activeSession?.agentName || activeAgent"
            class="flex max-w-[240px] min-w-0 flex-shrink-0 items-center gap-1.5 text-[13px] text-foreground/80"
          >
            <Avatar
              :size="20"
              :src="activeAgent?.avatar || undefined"
              class="flex-shrink-0 !bg-primary/10 !text-primary"
            >
              <template #icon>
                <IconifyIcon
                  icon="lucide:bot"
                  class="inline-block size-3 align-[-0.125em]"
                />
              </template>
            </Avatar>
            <span class="truncate">
              {{ activeSession?.agentName || activeAgent?.name }}
            </span>
          </div>
          <!-- 右上角菜单：我的记忆、置顶、删除 -->
          <Dropdown :trigger="['click']">
            <Button
              type="text"
              shape="circle"
              class="flex items-center justify-center"
              aria-label="更多操作"
            >
              <IconifyIcon icon="lucide:ellipsis" class="size-4" />
            </Button>
            <template #overlay>
              <Menu @click="({ key }) => handleMenuCommand(String(key))">
                <Menu.Item v-if="activeAgent?.memoryEnabled" key="memory">
                  <div class="flex items-center">
                    <IconifyIcon icon="lucide:brain" class="mr-1 size-4" />
                    我的记忆
                  </div>
                </Menu.Item>
                <Menu.Item v-if="activeSession" key="pin">
                  <div class="flex items-center">
                    <IconifyIcon
                      :icon="
                        activeSession.pinned
                          ? 'ant-design:star-filled'
                          : 'lucide:star'
                      "
                      class="mr-1 size-4"
                    />
                    {{ activeSession.pinned ? '取消置顶' : '置顶会话' }}
                  </div>
                </Menu.Item>
                <Menu.Divider v-if="activeSession" />
                <Menu.Item v-if="activeSession" key="delete" danger>
                  <div class="flex items-center">
                    <IconifyIcon icon="lucide:trash-2" class="mr-1 size-4" />
                    删除会话
                  </div>
                </Menu.Item>
                <Menu.Item
                  v-if="!activeSession && !activeAgent?.memoryEnabled"
                  key="none"
                  disabled
                >
                  暂无可用操作
                </Menu.Item>
              </Menu>
            </template>
          </Dropdown>
        </div>

        <!-- 主体：新会话时欢迎区与输入框成组居中，可整体滚动；有消息时消息区滚动、输入框贴底 -->
        <div
          class="relative flex min-h-0 flex-1 flex-col"
          :class="welcomeVisible ? 'overflow-y-auto' : 'overflow-hidden'"
        >
          <!-- 情况一：没有可用的 Agent -->
          <div
            v-if="!agentLoading && agentList.length === 0"
            class="flex flex-1 items-center justify-center"
          >
            <Empty
              description="暂无可用的 Agent，请先在「Agent 配置」中创建，或到市场挑选"
            />
          </div>
          <!-- 情况二：消息加载中 -->
          <div
            v-else-if="messageLoading"
            class="flex flex-1 items-center justify-center"
          >
            <Spin />
          </div>
          <!-- 情况三：已选中会话，展示消息列表 -->
          <SessionMessageList
            v-else-if="activeSessionId && messageList.length > 0"
            ref="messageListRef"
            class="min-h-0 flex-1"
            :list="messageList"
            :streaming="streaming"
            :source-message="sourceMessage"
            :source-type="sourceType"
            @toggle-source="handleSourceToggle"
            @regenerate="handleRegenerate"
            @edit-resend="handleEditResend"
          />
          <!-- 情况四：新会话，纵向展示 Agent 头像、名称、欢迎语、预设问题 -->
          <div
            v-else-if="activeAgent"
            class="mx-auto mt-auto box-border flex w-full max-w-[800px] flex-col items-center px-5 pb-5 pt-8 text-center"
          >
            <Avatar
              :size="56"
              :src="activeAgent.avatar || undefined"
              class="flex-shrink-0 !bg-primary/10 !text-primary"
            >
              <template #icon>
                <IconifyIcon
                  icon="lucide:bot"
                  class="inline-block size-7 align-[-0.125em]"
                />
              </template>
            </Avatar>
            <div class="mt-3 max-w-full truncate text-[22px] font-semibold">
              {{ activeAgent.name }}
            </div>
            <div
              class="mt-2 max-w-[600px] whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground"
            >
              {{ activeAgent.welcomeMessage || DEFAULT_WELCOME_MESSAGE }}
            </div>
            <!-- 预设问题：有才展示，放在输入框上方 -->
            <div
              v-if="activeAgent.presetQuestions?.length"
              class="mt-5 flex max-w-full flex-wrap justify-center gap-2"
            >
              <Button
                v-for="question in activeAgent.presetQuestions"
                :key="question"
                shape="round"
                size="small"
                class="max-w-full"
                @click="sendPresetQuestion(question)"
              >
                <span class="truncate">{{ question }}</span>
              </Button>
            </div>
          </div>
          <!-- 兜底占位：Agent 加载中等 -->
          <div v-else class="flex-1"></div>

          <!-- 输入框：与消息阅读列同轴、限宽 -->
          <div
            class="box-border w-full flex-shrink-0 px-5"
            :class="welcomeVisible ? '' : 'pb-4 pt-1'"
          >
            <SessionMessageInput
              ref="messageInputRef"
              v-model="prompt"
              v-model:attachment-urls="attachmentUrls"
              v-model:web-search="webSearch"
              v-model:reasoning-level="reasoningLevel"
              :disabled="!activeAgent"
              :streaming="streaming"
              :stop-requested="stopRequested"
              :web-search-enabled="activeAgent?.webSearchEnabled"
              :reasoning-levels="reasoningLevels"
              :model-id="currentModelId"
              @update:model-id="handleModelChange"
              @send="sendMessage()"
              @stop="handleStop"
            />
          </div>

          <!-- 新会话：底部留白，欢迎区与输入框整组略偏上 -->
          <div
            v-if="welcomeVisible"
            class="mb-auto flex-shrink-0 pb-[12vh]"
          ></div>
        </div>
      </div>

      <!-- 来源栏：整个会话共用一个，展示单条消息的网页、知识引用 -->
      <SessionMessageSources
        v-model:type="sourceType"
        :message="sourceMessage"
        @close="closeSource"
      />
    </div>

    <!-- 我的记忆 -->
    <MemoryDrawer />
  </Page>
</template>

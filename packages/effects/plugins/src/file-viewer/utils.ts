/**
 * 文件预览纯工具：预览参数类型、文件类型与文件名解析、错误脱敏、受限格式、提示文案
 *
 * 引擎加载（注入脚本、超时重试、Promise 缓存）有副作用，单独放在 file-viewer.ts；
 * 组件内的挂载、清理、加载状态与 viewer 配置放在 use-file-viewer.ts
 */

// ========== 错误脱敏 ==========

/** 生成可写入控制台的错误描述：去掉其中的地址，避免泄露带签名或 token 的文件链接 */
export function describeErrorSafely(error: unknown) {
  const text =
    error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  return text
    .replaceAll(/\b(?:https?|blob|data):[^\s"'()<>]+/gi, '[url]')
    .slice(0, 300);
}

// ========== 预览参数与文件类型 ==========

/** 自定义下载：由调用方重新校验权限并发起下载，viewer 不再下载内存中的副本 */
export type FilePreviewDownloadHandler = () => Promise<void> | void;

/** 文件预览公共参数，供各端 FilePreview 组件与预览弹窗使用 */
export interface FilePreviewOptions {
  /** 是否允许下载、打印、导出 HTML，缺省不允许 */
  downloadable?: boolean;
  /** 自定义下载，仅在 downloadable 为 true 时生效；缺省使用 viewer 内置下载 */
  downloadHandler?: FilePreviewDownloadHandler;
  /** 文件名称，用于弹窗标题、类型识别和下载文件名 */
  fileName?: string;
  /** 文件类型，支持扩展名（如 docx）或 MIME（如 application/pdf） */
  fileType?: string;
  /** 文件地址，需可被浏览器直接 fetch（公开地址或后端签发的临时地址） */
  url: string;
}

/**
 * 受限预览（不可下载，或下载需由调用方重新校验）时不渲染的格式
 *
 * 邮件（eml、msg、mbox）预览内的附件下载不受下载权限控制，受限时与原组件一样展示不支持在线预览；
 * 可直接下载的场景（如文件管理）仍可预览邮件
 */
export const RESTRICTED_UNSUPPORTED_EXTENSIONS: ReadonlySet<string> = new Set([
  'eml',
  'mbox',
  'msg',
]);

/** 常见 MIME 与扩展名的对应关系；viewer 的 type 只接受扩展名 */
const MIME_EXTENSIONS: Record<string, string> = {
  'application/epub+zip': 'epub',
  'application/gzip': 'gz',
  'application/json': 'json',
  'application/msword': 'doc',
  'application/ofd': 'ofd',
  'application/pdf': 'pdf',
  'application/rtf': 'rtf',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.oasis.opendocument.presentation': 'odp',
  'application/vnd.oasis.opendocument.spreadsheet': 'ods',
  'application/vnd.oasis.opendocument.text': 'odt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation':
    'pptx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
    'docx',
  'application/vnd.rar': 'rar',
  'application/x-7z-compressed': '7z',
  'application/x-rar-compressed': 'rar',
  'application/x-zip-compressed': 'zip',
  'application/xml': 'xml',
  'application/zip': 'zip',
  'audio/aac': 'aac',
  'audio/flac': 'flac',
  'audio/mp4': 'm4a',
  'audio/mpeg': 'mp3',
  'audio/ogg': 'ogg',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'image/avif': 'avif',
  'image/bmp': 'bmp',
  'image/gif': 'gif',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/svg+xml': 'svg',
  'image/tiff': 'tiff',
  'image/vnd.microsoft.icon': 'ico',
  'image/webp': 'webp',
  'image/x-icon': 'ico',
  'message/rfc822': 'eml',
  'text/csv': 'csv',
  'text/html': 'html',
  'text/markdown': 'md',
  'text/plain': 'txt',
  'text/xml': 'xml',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};

/** 从文件名或地址中截取扩展名，忽略查询参数和锚点 */
function getExtension(value?: string) {
  const path = (value || '').split(/[?#]/)[0] || '';
  const name = path.slice(
    Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\')) + 1,
  );
  const index = name.lastIndexOf('.');
  return index > 0
    ? name
        .slice(index + 1)
        .trim()
        .toLowerCase()
    : '';
}

/**
 * 解析文件扩展名
 *
 * 优先级：扩展名形式的 fileType > 文件名 > MIME 映射 > 地址。
 * 都无法识别时返回空字符串，交给 viewer 自行识别并展示不支持提示。
 */
export function resolveFileExtension(
  fileName?: string,
  fileType?: string,
  url?: string,
) {
  const declaredType = (fileType || '').trim().toLowerCase().replace(/^\./, '');
  if (declaredType && !declaredType.includes('/')) {
    return declaredType;
  }
  const mimeType = (declaredType.split(';')[0] || '').trim();
  return (
    getExtension(fileName) || MIME_EXTENSIONS[mimeType] || getExtension(url)
  );
}

/** 解析展示和下载使用的文件名：缺少扩展名时补齐，避免下载文件无法打开 */
export function resolveFileName(
  extension: string,
  fileName?: string,
  url?: string,
) {
  const urlPath = (url || '').split(/[?#]/)[0] || '';
  let name = (fileName || '').trim();
  if (!name) {
    const urlName = urlPath.slice(urlPath.lastIndexOf('/') + 1);
    try {
      name = decodeURIComponent(urlName);
    } catch {
      name = urlName;
    }
  }
  if (!name) {
    name = 'file';
  }
  return extension && !getExtension(name) ? `${name}.${extension}` : name;
}

// ========== 提示文案 ==========

/** 预览组件自身的提示文案，跟随偏好设置语言（zh-CN / en-US） */
export const FILE_PREVIEW_MESSAGES = {
  'en-US': {
    dialogTitle: 'File Preview',
    empty: 'No file to preview',
    engineErrorInit:
      'Failed to initialize the preview component. Retry, or refresh the page if it keeps failing.',
    engineErrorInvalid:
      'The preview component assets are incomplete. Check the static asset configuration and retry.',
    engineErrorNetwork:
      'Unable to fetch the preview component. Check the network or static asset configuration and retry.',
    engineErrorTimeout:
      'Loading the preview component timed out. Check the network and retry.',
    engineErrorTitle: 'Failed to load the preview component',
    engineLoading: 'Loading the preview component…',
    loadErrorMessage:
      'The file link may have expired or the network is unavailable. Please retry.',
    loadErrorTitle: 'Failed to load the file',
    retry: 'Retry',
    unsupportedDownloadable: 'Use the download option on this page to view it.',
    unsupportedNoPermission: 'Your account does not have download permission.',
    unsupportedTitle: 'Online preview is not available for this file format',
  },
  'zh-CN': {
    dialogTitle: '文件预览',
    empty: '暂无可预览的文件',
    engineErrorInit: '预览组件初始化失败，请重试；仍失败时请刷新页面',
    engineErrorInvalid: '预览组件资源不完整，请检查静态资源配置后重试',
    engineErrorNetwork: '无法获取预览组件，请检查网络或静态资源配置后重试',
    engineErrorTimeout: '预览组件加载超时，请检查网络后重试',
    engineErrorTitle: '预览组件加载失败',
    engineLoading: '正在加载预览组件…',
    loadErrorMessage: '文件地址可能已失效或网络异常，请重试',
    loadErrorTitle: '文件加载失败',
    retry: '重试',
    unsupportedDownloadable: '可使用页面提供的下载功能查看',
    unsupportedNoPermission: '当前账号没有下载权限',
    unsupportedTitle: '当前文件格式暂不支持在线预览',
  },
};

export type FilePreviewMessages = (typeof FILE_PREVIEW_MESSAGES)['zh-CN'];

/** 是否为英文界面：Vben 语言为 en-US 等 en 开头的值 */
export function isEnglishLocale(locale?: string) {
  return !!locale && locale.toLowerCase().startsWith('en');
}

/** 按偏好设置语言获取提示文案 */
export function getFilePreviewMessages(locale?: string): FilePreviewMessages {
  return isEnglishLocale(locale)
    ? FILE_PREVIEW_MESSAGES['en-US']
    : FILE_PREVIEW_MESSAGES['zh-CN'];
}

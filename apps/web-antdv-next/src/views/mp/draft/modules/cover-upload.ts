interface UploadChangeInfo {
  file: {
    error?: unknown;
    response?: unknown;
    status?: string;
  };
}

interface UploadChangeResult<T> {
  error?: Error;
  response?: T;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** 解析封面上传的 change 事件：只在完成或失败时返回结果，中间状态不更新草稿封面 */
export function parseCoverUploadChange<T>(
  info: UploadChangeInfo,
): UploadChangeResult<T> {
  if (info.file.status === 'done' || info.file.status === 'success') {
    if (!isRecord(info.file.response)) {
      return {
        error: new Error('上传响应格式错误'),
      };
    }
    return {
      response: info.file.response as T,
    };
  }
  if (info.file.status === 'error') {
    return {
      error:
        info.file.error instanceof Error
          ? info.file.error
          : new Error('上传失败'),
    };
  }
  return {};
}

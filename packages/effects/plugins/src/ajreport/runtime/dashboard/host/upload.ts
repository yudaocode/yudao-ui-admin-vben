import { getCurrentInstance } from 'vue';

import { getActiveAjDashboardHost } from './context';

/**
 * 同源 @/components/UploadFile/src/useUpload 在设计器里的用法：httpRequest 上传文件，返回 { data: 文件地址 }。
 * 上传由宿主文件服务完成（host.api.uploadFile）；没有提供时 reject，调用方按上传失败提示。
 *
 * @param _directory 源的上传目录参数，设计器不传
 * @param options waitForFileRecord：前端直连上传时等文件登记完成再返回
 */
export function useUpload(
  _directory?: string,
  options?: { waitForFileRecord?: boolean },
) {
  // setup 里调用时绑定本实例注入的宿主，否则上传时取当前活动的宿主
  const bound = getCurrentInstance() ? getActiveAjDashboardHost() : null;
  const httpRequest = async (request: {
    file: File;
    filename?: string;
  }): Promise<{ data: string }> => {
    const upload = (bound ?? getActiveAjDashboardHost())?.api.uploadFile;
    if (!upload) {
      throw new Error('宿主未提供文件上传（host.api.uploadFile）');
    }
    return { data: await upload(request.file, options) };
  };
  return { httpRequest };
}

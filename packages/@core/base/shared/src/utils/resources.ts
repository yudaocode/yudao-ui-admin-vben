/** 加载中的脚本：同一 src 的并发调用复用同一个 Promise，结束后移除 */
const loadingScripts = new Map<string, Promise<void>>();

/**
 * 加载js文件
 * @param src js文件地址
 */
function loadScript(src: string) {
  const loading = loadingScripts.get(src);
  if (loading) {
    return loading;
  }
  if (document.querySelector(`script[src="${src}"]`)) {
    // 如果已经加载过，直接 resolve
    return Promise.resolve();
  }
  const script = document.createElement('script');
  script.src = src;
  const promise = new Promise<void>((resolve, reject) => {
    script.addEventListener('load', () => {
      loadingScripts.delete(src);
      resolve();
    });
    script.addEventListener('error', () => {
      loadingScripts.delete(src);
      // 移除失败的标签，否则重试时会被当成已加载
      script.remove();
      reject(new Error(`Failed to load script: ${src}`));
    });
  });
  loadingScripts.set(src, promise);
  document.head.append(script);
  return promise;
}

export { loadScript };

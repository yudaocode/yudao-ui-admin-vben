/** 源工程 @/utils/download 里运行时用到的 file：按指定类型把 Blob 存成文件 */
const download0 = (data: Blob, fileName: string, mineType: string) => {
  const blob = new Blob([data], { type: mineType });
  const href = URL.createObjectURL(blob);
  const downA = document.createElement('a');
  downA.href = href;
  downA.download = fileName;
  downA.click();
  URL.revokeObjectURL(href);
};

const download = {
  file: (
    data: Blob,
    fileName: string,
    mineType = 'application/octet-stream',
  ) => {
    download0(data, fileName, mineType);
  },
};

export default download;

// video.js 7 不带类型声明（8 起自带）；只在 hlsPlayer.ts 按需加载，按 any 使用
declare module 'video.js' {
  const videojs: any;
  export default videojs;
}

import 'element-plus/es/components/button/style/css';
import 'element-plus/es/components/date-picker/style/css';
import 'element-plus/es/components/dialog/style/css';
import 'element-plus/es/components/form/style/css';
import 'element-plus/es/components/form-item/style/css';
import 'element-plus/es/components/icon/style/css';
import 'element-plus/es/components/image-viewer/style/css';
import 'element-plus/es/components/input/style/css';
import 'element-plus/es/components/loading/style/css';
import 'element-plus/es/components/message/style/css';
import 'element-plus/es/components/message-box/style/css';
import 'element-plus/es/components/notification/style/css';
import 'element-plus/es/components/option/style/css';
import 'element-plus/es/components/pagination/style/css';
import 'element-plus/es/components/radio/style/css';
import 'element-plus/es/components/radio-button/style/css';
import 'element-plus/es/components/radio-group/style/css';
import 'element-plus/es/components/result/style/css';
import 'element-plus/es/components/scrollbar/style/css';
import 'element-plus/es/components/select/style/css';

/**
 * 查看器（含渲染组件）用到的 Element Plus 组件样式，按组件引入（同源 ElementPlusResolver 的 importStyle: 'css'）。
 * 只由查看器、设计器的懒加载入口引入，不进 @vben/plugins 的主入口；web-ele 已加载的同名样式由构建去重。
 * 列表由 output/ajreport-dashboard-runtime/scripts/ep-styles.mjs 按实际导入生成，组件有增减时重新生成。
 *
 * 暗色变量同源 styles/index.scss：宿主切到暗色（html.dark，Vben 偏好设置的明暗）时，弹窗、下拉、提示等跟随暗色；
 * 只定义 --el-* 变量，不改宿主自己的主题。
 */
import 'element-plus/theme-chalk/dark/css-vars.css';

import { createApp } from 'vue';
import Antd, { Modal } from 'antdv-next';
import App from './App.vue';

const app = createApp(App);
app.use(Antd);
app.mount('#app');

app.config.globalProperties.$modal = Modal;
app.config.globalProperties.window = window;

// 在控制台中提示用户如何使用 DevInspector
console.log(
  '%c[Demo App]%c @vite-dev-inspector/core 已集成\n' +
    '按 Alt+Shift+I 开启审查模式，鼠标悬停高亮元素，单击选中，双击编辑代码，右键打开菜单。',
  'color:#10b981;font-weight:bold',
  'color:inherit',
);

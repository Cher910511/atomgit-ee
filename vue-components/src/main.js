import { createApp } from 'vue'
import App from './App.vue'
// 样式引入顺序不可变：tokens → ds 组件类 → tailwind + 旧类兼容层（工具类优先级最高）
import './styles/tokens.css'
import './styles/ds-base.css'
import './styles/main.css'
import { useTheme } from './composables/useTheme'

// 首屏渲染前恢复主题，避免闪烁
const { initTheme } = useTheme()
initTheme()

const app = createApp(App)
app.mount('#app')

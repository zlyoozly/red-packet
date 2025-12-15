import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import App from './App.vue'

// Vant 样式
import 'vant/lib/index.css'
// 自定义样式
import './styles/main.css'

// Vant 组件
import {
  Button,
  NavBar,
  Tabbar,
  TabbarItem,
  Cell,
  CellGroup,
  Field,
  Form,
  Picker,
  Popup,
  DatePicker,
  TimePicker,
  Search,
  List,
  PullRefresh,
  SwipeCell,
  Dialog,
  Toast,
  Empty,
  Tag,
  Icon,
  ActionSheet,
  Uploader,
  Loading,
  Overlay,
  ConfigProvider
} from 'vant'

const app = createApp(App)

// 注册 Vant 组件
const vantComponents = [
  Button, NavBar, Tabbar, TabbarItem, Cell, CellGroup,
  Field, Form, Picker, Popup, DatePicker, TimePicker,
  Search, List, PullRefresh, SwipeCell, Dialog, Toast,
  Empty, Tag, Icon, ActionSheet, Uploader, Loading, Overlay,
  ConfigProvider
]

vantComponents.forEach(component => {
  app.use(component)
})

app.use(createPinia())
app.use(router)

app.mount('#app')

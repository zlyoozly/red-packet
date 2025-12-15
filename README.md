# 红包往来 APP

记录收发红包的时间、人员、往来说明以及统计情况，方便用户根据指定对象搜索定位到相应的红包往来，确定需要归还的人情。

## 功能特性

- **红包记录管理**：记录红包类型（收/发）、往来对象、金额、日期时间、情况说明
- **Excel导入**：支持批量导入红包记录
- **多条件搜索**：按类型、对象、金额、日期搜索
- **统计分析**：按类型统计总额/数量，按对象统计往来情况及差额
- **数据备份**：支持导出JSON/Excel备份，支持从备份恢复
- **PWA支持**：可添加到手机桌面，离线使用

## 技术栈

- Vue 3 + Vite
- Vant 4 (移动端UI组件库)
- IndexedDB (Dexie.js)
- ECharts (图表)
- SheetJS (Excel处理)

## 快速开始

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

访问 http://localhost:3000

### 生产构建

```bash
npm run build
```

构建产物在 `dist` 目录

### 预览生产版本

```bash
npm run preview
```

## 部署

### 部署到 Vercel（推荐）

1. 将代码推送到 GitHub/GitLab
2. 在 [Vercel](https://vercel.com) 导入项目
3. 自动部署完成

### 部署到 Gitee Pages

1. 将代码推送到 Gitee
2. 进入仓库设置 -> Pages
3. 选择分支和目录，开启服务
4. 每次更新需手动触发部署

### 本地使用

直接用浏览器打开 `dist/index.html`

## 数据存储

- 数据存储在浏览器的 IndexedDB 中
- 更换浏览器或清除浏览器数据会导致数据丢失
- 建议定期使用"设置-导出数据"进行备份

## 添加到手机桌面

### iOS (Safari)

1. 用 Safari 打开应用
2. 点击分享按钮
3. 选择"添加到主屏幕"

### Android (Chrome)

1. 用 Chrome 打开应用
2. 点击菜单(三个点)
3. 选择"添加到主屏幕"或"安装应用"

## 目录结构

```
red-packet/
├── public/              # 静态资源
├── src/
│   ├── components/      # 公共组件
│   ├── db/              # 数据库操作
│   ├── router/          # 路由配置
│   ├── stores/          # Pinia状态管理
│   ├── styles/          # 全局样式
│   ├── utils/           # 工具函数
│   ├── views/           # 页面组件
│   ├── App.vue          # 根组件
│   └── main.js          # 入口文件
├── index.html           # HTML模板
├── vite.config.js       # Vite配置
└── package.json         # 项目配置
```

## License

MIT

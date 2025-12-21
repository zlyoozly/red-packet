import { createRouter, createWebHashHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    name: 'Home',
    component: () => import('@/views/Home.vue'),
    meta: { title: '首页' }
  },
  {
    path: '/records',
    name: 'Records',
    component: () => import('@/views/Records.vue'),
    meta: { title: '记录' }
  },
  {
    path: '/search',
    name: 'Search',
    component: () => import('@/views/Search.vue'),
    meta: { title: '搜索' }
  },
  {
    path: '/stats',
    name: 'Stats',
    component: () => import('@/views/Stats.vue'),
    meta: { title: '统计' }
  },
  {
    path: '/record/add',
    name: 'AddRecord',
    component: () => import('@/views/RecordForm.vue'),
    meta: { title: '新增红包' }
  },
  {
    path: '/record/edit/:id',
    name: 'EditRecord',
    component: () => import('@/views/RecordForm.vue'),
    meta: { title: '编辑红包' }
  },
  {
    path: '/import',
    name: 'Import',
    component: () => import('@/views/Import.vue'),
    meta: { title: '导入数据' }
  },
  {
    path: '/import/text',
    name: 'TextImport',
    component: () => import('@/views/TextImport.vue'),
    meta: { title: '文本导入' }
  },
  {
    path: '/settings',
    name: 'Settings',
    component: () => import('@/views/Settings.vue'),
    meta: { title: '设置' }
  }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  document.title = to.meta.title ? `${to.meta.title} - 红包往来` : '红包往来'
  next()
})

export default router

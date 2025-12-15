<template>
  <van-config-provider :theme-vars="themeVars">
    <div class="app-container">
      <router-view v-slot="{ Component }">
        <keep-alive>
          <component :is="Component" />
        </keep-alive>
      </router-view>

      <van-tabbar v-model="activeTab" route>
        <van-tabbar-item to="/" icon="home-o">首页</van-tabbar-item>
        <van-tabbar-item to="/records" icon="orders-o">记录</van-tabbar-item>
        <van-tabbar-item to="/search" icon="search">搜索</van-tabbar-item>
        <van-tabbar-item to="/stats" icon="chart-trending-o">统计</van-tabbar-item>
      </van-tabbar>
    </div>
  </van-config-provider>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const activeTab = ref(0)

const themeVars = {
  // 主题色 - 红包红
  primaryColor: '#e54d42',
  // 导航栏
  navBarBackgroundColor: '#e54d42',
  navBarTitleTextColor: '#ffffff',
  navBarIconColor: '#ffffff',
  // 标签栏
  tabbarItemActiveColor: '#e54d42',
  // 按钮
  buttonPrimaryBackgroundColor: '#e54d42',
  buttonPrimaryBorderColor: '#e54d42',
  // 标签
  tagPrimaryColor: '#e54d42',
}
</script>

<style scoped>
.app-container {
  min-height: 100vh;
  padding-bottom: 50px;
  background-color: #f7f8fa;
}
</style>

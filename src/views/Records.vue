<template>
  <div class="records-page">
    <!-- 导航栏 -->
    <van-nav-bar title="红包记录" />

    <!-- 筛选栏 -->
    <div class="filter-bar">
      <div
        class="filter-tag"
        :class="{ active: filterType === 'all' }"
        @click="filterType = 'all'"
      >
        全部
      </div>
      <div
        class="filter-tag"
        :class="{ active: filterType === 'receive' }"
        @click="filterType = 'receive'"
      >
        收红包
      </div>
      <div
        class="filter-tag"
        :class="{ active: filterType === 'send' }"
        @click="filterType = 'send'"
      >
        发红包
      </div>
    </div>

    <!-- 记录列表 -->
    <van-pull-refresh v-model="refreshing" @refresh="onRefresh">
      <van-list
        v-model:loading="loading"
        :finished="finished"
        finished-text="没有更多了"
        @load="onLoad"
      >
        <div class="card" style="margin-top: 0;">
          <van-empty v-if="!loading && records.length === 0" description="暂无记录" />

          <van-swipe-cell
            v-for="record in filteredRecords"
            :key="record.id"
          >
            <div class="record-item" @click="editRecord(record.id)">
              <div class="record-icon" :class="'record-icon-' + record.type">
                {{ record.type === 'receive' ? '收' : '发' }}
              </div>
              <div class="record-info">
                <div class="record-person">{{ record.person }}</div>
                <div class="record-meta">{{ formatDate(record.date, 'YYYY-MM-DD HH:mm') }}</div>
              </div>
              <div class="record-amount">
                <div class="amount" :class="'amount-' + record.type">
                  {{ record.type === 'receive' ? '+' : '-' }}{{ formatAmount(record.amount) }}
                </div>
                <div v-if="record.remark" class="record-remark">{{ record.remark }}</div>
              </div>
            </div>

            <template #right>
              <div class="swipe-action-wrapper">
                <van-button
                  square
                  type="danger"
                  text="删除"
                  class="delete-btn"
                  @click="deleteRecord(record)"
                />
              </div>
            </template>
          </van-swipe-cell>
        </div>
      </van-list>
    </van-pull-refresh>

    <!-- 浮动按钮 -->
    <div class="fab" @click="$router.push('/record/add')">
      <van-icon name="plus" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onActivated } from 'vue'
import { useRouter } from 'vue-router'
import { showConfirmDialog, showToast } from 'vant'
import { recordsDB } from '@/db'
import { formatAmount, formatDate } from '@/utils/format'

const router = useRouter()
const records = ref([])
const filterType = ref('all')
const loading = ref(false)
const finished = ref(false)
const refreshing = ref(false)
const page = ref(1)
const pageSize = 20

const filteredRecords = computed(() => {
  if (filterType.value === 'all') {
    return records.value
  }
  return records.value.filter(r => r.type === filterType.value)
})

async function loadRecords() {
  const data = await recordsDB.getPage(page.value, pageSize)
  if (page.value === 1) {
    records.value = data
  } else {
    records.value.push(...data)
  }

  if (data.length < pageSize) {
    finished.value = true
  }
}

async function onLoad() {
  await loadRecords()
  loading.value = false
  page.value++
}

async function onRefresh() {
  page.value = 1
  finished.value = false
  await loadRecords()
  refreshing.value = false
  page.value++
}

function editRecord(id) {
  router.push(`/record/edit/${id}`)
}

async function deleteRecord(record) {
  try {
    await showConfirmDialog({
      title: '确认删除',
      message: `确定要删除与"${record.person}"的这条红包记录吗？`
    })

    await recordsDB.delete(record.id)
    records.value = records.value.filter(r => r.id !== record.id)
    showToast('删除成功')
  } catch {
    // 取消删除
  }
}

onActivated(() => {
  page.value = 1
  finished.value = false
  loading.value = true
  onLoad()
})
</script>

<style scoped>
.records-page {
  min-height: 100vh;
  background: var(--bg-color);
}

.swipe-action-wrapper {
  height: 100%;
  display: flex;
  align-items: center;
}

.delete-btn {
  height: 100%;
  min-height: 72px;
}

:deep(.van-swipe-cell__right) {
  display: flex;
  align-items: center;
}

.record-item {
  cursor: pointer;
}
</style>

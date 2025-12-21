<template>
  <div class="home">
    <!-- 头部 -->
    <div class="page-header">
      <div class="page-title">红包往来</div>
      <div class="page-subtitle">记录人情往来，不忘感恩之心</div>
    </div>

    <!-- 统计卡片 -->
    <div class="stat-card">
      <div class="stat-item">
        <div class="stat-value amount-receive">{{ formatAmount(stats.totalReceive) }}</div>
        <div class="stat-label">收红包(元)</div>
      </div>
      <div class="stat-item">
        <div class="stat-value amount-send">{{ formatAmount(stats.totalSend) }}</div>
        <div class="stat-label">发红包(元)</div>
      </div>
      <div class="stat-item">
        <div class="stat-value" :class="stats.balance >= 0 ? 'amount-receive' : 'amount-send'">
          {{ stats.balance >= 0 ? '+' : '' }}{{ formatAmount(stats.balance) }}
        </div>
        <div class="stat-label">差额(元)</div>
      </div>
    </div>

    <!-- 快捷操作 -->
    <div class="card">
      <div class="quick-actions">
        <div class="action-item" @click="$router.push('/record/add?type=receive')">
          <div class="action-icon receive">收</div>
          <span>收红包</span>
        </div>
        <div class="action-item" @click="$router.push('/record/add?type=send')">
          <div class="action-icon send">发</div>
          <span>发红包</span>
        </div>
        <div class="action-item" @click="$router.push('/import')">
          <div class="action-icon import">
            <van-icon name="description" />
          </div>
          <span>导入</span>
        </div>
        <div class="action-item" @click="$router.push('/settings')">
          <div class="action-icon settings">
            <van-icon name="setting-o" />
          </div>
          <span>设置</span>
        </div>
      </div>
    </div>

    <!-- 最近记录 -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">最近记录</span>
        <span class="card-link" @click="$router.push('/records')">查看全部</span>
      </div>

      <div v-if="recentRecords.length === 0" class="empty-tip">
        暂无记录，点击上方按钮添加
      </div>

      <div v-else class="record-list">
        <van-swipe-cell
          v-for="record in recentRecords"
          :key="record.id"
        >
          <div
            class="record-item"
            @click="$router.push(`/record/edit/${record.id}`)"
          >
            <div class="record-icon" :class="'record-icon-' + record.type">
              {{ record.type === 'receive' ? '收' : '发' }}
            </div>
            <div class="record-info">
              <div class="record-person">{{ record.person }}</div>
              <div class="record-meta">{{ formatDate(record.date, 'MM-DD HH:mm') }}</div>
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
    </div>

    <!-- 浮动按钮 -->
    <div class="fab" @click="$router.push('/record/add')">
      <van-icon name="plus" />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onActivated } from 'vue'
import { showConfirmDialog, showToast } from 'vant'
import { recordsDB } from '@/db'
import { formatAmount, formatDate } from '@/utils/format'

const stats = ref({
  totalReceive: 0,
  totalSend: 0,
  balance: 0
})

const recentRecords = ref([])

async function loadData() {
  stats.value = await recordsDB.getStats()
  const records = await recordsDB.getPage(1, 5)
  recentRecords.value = records
}

async function deleteRecord(record) {
  try {
    await showConfirmDialog({
      title: '确认删除',
      message: `确定要删除与"${record.person}"的这条红包记录吗？`
    })

    await recordsDB.delete(record.id)
    recentRecords.value = recentRecords.value.filter(r => r.id !== record.id)
    stats.value = await recordsDB.getStats()
    showToast('删除成功')
  } catch {
    // 取消删除
  }
}

onMounted(loadData)
onActivated(loadData)
</script>

<style scoped>
.home {
  min-height: 100vh;
  background: var(--bg-color);
}

.quick-actions {
  display: flex;
  justify-content: space-around;
  padding: 8px 0;
}

.action-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
}

.action-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 8px;
}

.action-icon.receive {
  background: linear-gradient(135deg, #e54d42 0%, #f37b73 100%);
  color: #fff;
}

.action-icon.send {
  background: linear-gradient(135deg, #07c160 0%, #38d882 100%);
  color: #fff;
}

.action-icon.import {
  background: linear-gradient(135deg, #1989fa 0%, #4ba5fc 100%);
  color: #fff;
}

.action-icon.settings {
  background: linear-gradient(135deg, #909399 0%, #b0b3b8 100%);
  color: #fff;
}

.action-item span {
  font-size: 12px;
  color: var(--text-secondary);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.card-link {
  font-size: 14px;
  color: var(--red-packet-primary);
  cursor: pointer;
}

.empty-tip {
  text-align: center;
  padding: 40px 0;
  color: var(--text-secondary);
  font-size: 14px;
}

.record-list {
  margin: 0 -16px;
  padding: 0 16px;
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
</style>

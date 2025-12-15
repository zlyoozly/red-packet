<template>
  <div class="stats-page">
    <!-- 导航栏 -->
    <van-nav-bar title="统计" />

    <!-- 总览统计 -->
    <div class="card">
      <div class="card-title">总览统计</div>
      <div class="overview-stats">
        <div class="overview-item">
          <div class="overview-icon receive">
            <van-icon name="down" />
          </div>
          <div class="overview-info">
            <div class="overview-label">收红包</div>
            <div class="overview-value amount-receive">{{ formatAmount(stats.totalReceive) }} 元</div>
            <div class="overview-count">共 {{ stats.countReceive }} 笔</div>
          </div>
        </div>
        <div class="overview-item">
          <div class="overview-icon send">
            <van-icon name="upgrade" />
          </div>
          <div class="overview-info">
            <div class="overview-label">发红包</div>
            <div class="overview-value amount-send">{{ formatAmount(stats.totalSend) }} 元</div>
            <div class="overview-count">共 {{ stats.countSend }} 笔</div>
          </div>
        </div>
      </div>
      <div class="balance-bar">
        <span>差额（收 - 发）</span>
        <span class="balance-value" :class="stats.balance >= 0 ? 'amount-receive' : 'amount-send'">
          {{ stats.balance >= 0 ? '+' : '' }}{{ formatAmount(stats.balance) }} 元
        </span>
      </div>
    </div>

    <!-- 月度趋势图 -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">月度趋势</span>
        <div class="year-selector" @click="showYearPicker = true">
          {{ selectedYear }}年 <van-icon name="arrow-down" />
        </div>
      </div>
      <div ref="chartRef" class="chart-container"></div>
    </div>

    <!-- 往来对象统计 -->
    <div class="card">
      <div class="card-title">往来对象统计</div>
      <van-empty v-if="personStats.length === 0" description="暂无数据" />

      <div v-else class="person-list">
        <div
          v-for="person in personStats"
          :key="person.person"
          class="person-item"
          @click="viewPersonDetail(person)"
        >
          <div class="person-avatar">
            {{ person.person.substring(0, 1) }}
          </div>
          <div class="person-info">
            <div class="person-name">{{ person.person }}</div>
            <div class="person-meta">
              收 {{ person.countReceive }} 笔 / 发 {{ person.countSend }} 笔
            </div>
          </div>
          <div class="person-balance">
            <div
              class="balance-amount"
              :class="person.balance >= 0 ? 'amount-receive' : 'amount-send'"
            >
              {{ person.balance >= 0 ? '+' : '' }}{{ formatAmount(person.balance) }}
            </div>
            <div class="balance-label">
              {{ person.balance >= 0 ? '对方欠我' : '我欠对方' }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 年份选择器 -->
    <van-popup v-model:show="showYearPicker" position="bottom" round>
      <van-picker
        :columns="yearColumns"
        @confirm="onYearConfirm"
        @cancel="showYearPicker = false"
      />
    </van-popup>

    <!-- 往来详情弹出层 -->
    <van-popup
      v-model:show="showPersonDetail"
      position="bottom"
      :style="{ height: '70%' }"
      round
    >
      <div class="person-detail">
        <div class="detail-header">
          <span>与「{{ currentPerson?.person }}」的往来</span>
          <van-icon name="cross" @click="showPersonDetail = false" />
        </div>
        <div class="detail-summary">
          <div class="summary-item">
            <span>收红包</span>
            <span class="amount-receive">{{ formatAmount(currentPerson?.totalReceive) }} 元</span>
          </div>
          <div class="summary-item">
            <span>发红包</span>
            <span class="amount-send">{{ formatAmount(currentPerson?.totalSend) }} 元</span>
          </div>
          <div class="summary-item">
            <span>差额</span>
            <span :class="currentPerson?.balance >= 0 ? 'amount-receive' : 'amount-send'">
              {{ currentPerson?.balance >= 0 ? '+' : '' }}{{ formatAmount(currentPerson?.balance) }} 元
            </span>
          </div>
        </div>
        <div class="detail-records">
          <div
            v-for="record in personRecords"
            :key="record.id"
            class="record-item"
          >
            <div class="record-icon" :class="'record-icon-' + record.type">
              <van-icon :name="record.type === 'receive' ? 'down' : 'upgrade'" />
            </div>
            <div class="record-info">
              <div class="record-person">{{ record.type === 'receive' ? '收红包' : '发红包' }}</div>
              <div class="record-meta">{{ formatDate(record.date, 'YYYY-MM-DD HH:mm') }}</div>
            </div>
            <div class="record-amount">
              <div class="amount" :class="'amount-' + record.type">
                {{ record.type === 'receive' ? '+' : '-' }}{{ formatAmount(record.amount) }}
              </div>
              <div v-if="record.remark" class="record-remark">{{ record.remark }}</div>
            </div>
          </div>
        </div>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { ref, onMounted, onActivated, watch, nextTick } from 'vue'
import * as echarts from 'echarts'
import { recordsDB } from '@/db'
import { formatAmount, formatDate } from '@/utils/format'

// 统计数据
const stats = ref({
  totalReceive: 0,
  totalSend: 0,
  countReceive: 0,
  countSend: 0,
  balance: 0
})

// 往来对象统计
const personStats = ref([])

// 月度统计
const selectedYear = ref(new Date().getFullYear())
const showYearPicker = ref(false)
const yearColumns = Array.from({ length: 10 }, (_, i) => ({
  text: `${new Date().getFullYear() - i}年`,
  value: new Date().getFullYear() - i
}))

// 图表
const chartRef = ref(null)
let chart = null

// 往来详情
const showPersonDetail = ref(false)
const currentPerson = ref(null)
const personRecords = ref([])

async function loadStats() {
  stats.value = await recordsDB.getStats()
  personStats.value = await recordsDB.getStatsByPerson()
}

async function loadMonthlyStats() {
  const monthlyData = await recordsDB.getStatsByMonth(selectedYear.value)
  updateChart(monthlyData)
}

function updateChart(data) {
  if (!chart) {
    chart = echarts.init(chartRef.value)
  }

  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      }
    },
    legend: {
      data: ['收红包', '发红包'],
      bottom: 0
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '15%',
      top: '10%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
    },
    yAxis: {
      type: 'value',
      axisLabel: {
        formatter: '{value}'
      }
    },
    series: [
      {
        name: '收红包',
        type: 'bar',
        data: data.map(d => d.receive),
        itemStyle: {
          color: '#e54d42'
        }
      },
      {
        name: '发红包',
        type: 'bar',
        data: data.map(d => d.send),
        itemStyle: {
          color: '#07c160'
        }
      }
    ]
  }

  chart.setOption(option)
}

function onYearConfirm({ selectedValues }) {
  selectedYear.value = selectedValues[0]
  showYearPicker.value = false
  loadMonthlyStats()
}

async function viewPersonDetail(person) {
  currentPerson.value = person
  showPersonDetail.value = true

  // 加载该对象的所有记录
  const records = await recordsDB.search({ person: person.person })
  personRecords.value = records
}

watch(selectedYear, () => {
  loadMonthlyStats()
})

onMounted(async () => {
  await loadStats()
  await nextTick()
  await loadMonthlyStats()
})

onActivated(async () => {
  await loadStats()
  if (chart) {
    chart.resize()
  }
  await loadMonthlyStats()
})
</script>

<style scoped>
.stats-page {
  min-height: 100vh;
  background: var(--bg-color);
  padding-bottom: 60px;
}

/* 总览统计 */
.overview-stats {
  display: flex;
  gap: 16px;
  margin-bottom: 16px;
}

.overview-item {
  flex: 1;
  display: flex;
  align-items: center;
  padding: 12px;
  background: #f7f8fa;
  border-radius: 8px;
}

.overview-icon {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  margin-right: 12px;
}

.overview-icon.receive {
  background: linear-gradient(135deg, #e54d42 0%, #f37b73 100%);
  color: #fff;
}

.overview-icon.send {
  background: linear-gradient(135deg, #07c160 0%, #38d882 100%);
  color: #fff;
}

.overview-label {
  font-size: 12px;
  color: var(--text-secondary);
}

.overview-value {
  font-size: 18px;
  font-weight: 600;
  margin: 4px 0;
}

.overview-count {
  font-size: 12px;
  color: var(--text-secondary);
}

.balance-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  background: #f7f8fa;
  border-radius: 8px;
  font-size: 14px;
}

.balance-value {
  font-weight: 600;
}

/* 图表 */
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.year-selector {
  font-size: 14px;
  color: var(--red-packet-primary);
  cursor: pointer;
}

.chart-container {
  width: 100%;
  height: 250px;
}

/* 往来对象 */
.person-list {
  margin: 0 -16px;
}

.person-item {
  display: flex;
  align-items: center;
  padding: 14px 16px;
  border-bottom: 1px solid var(--border-color);
  cursor: pointer;
}

.person-item:active {
  background: #f5f5f5;
}

.person-avatar {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: linear-gradient(135deg, #e54d42 0%, #f37b73 100%);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  font-weight: 500;
  margin-right: 12px;
}

.person-info {
  flex: 1;
  min-width: 0;
}

.person-name {
  font-size: 16px;
  font-weight: 500;
}

.person-meta {
  font-size: 12px;
  color: var(--text-secondary);
  margin-top: 2px;
}

.person-balance {
  text-align: right;
}

.balance-amount {
  font-size: 16px;
  font-weight: 600;
}

.balance-label {
  font-size: 12px;
  color: var(--text-secondary);
  margin-top: 2px;
}

/* 往来详情 */
.person-detail {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  font-size: 16px;
  font-weight: 500;
  border-bottom: 1px solid var(--border-color);
}

.detail-summary {
  display: flex;
  padding: 16px;
  background: #f7f8fa;
}

.summary-item {
  flex: 1;
  text-align: center;
}

.summary-item span:first-child {
  display: block;
  font-size: 12px;
  color: var(--text-secondary);
  margin-bottom: 4px;
}

.summary-item span:last-child {
  font-size: 16px;
  font-weight: 600;
}

.detail-records {
  flex: 1;
  overflow-y: auto;
  padding: 0 16px;
}
</style>

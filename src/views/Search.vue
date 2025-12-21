<template>
  <div class="search-page">
    <!-- 导航栏 -->
    <van-nav-bar title="搜索" />

    <!-- 搜索框 -->
    <van-search
      v-model="searchPerson"
      placeholder="搜索往来对象"
      show-action
      @search="onSearch"
      @clear="onClear"
    >
      <template #action>
        <div @click="showFilter = true">筛选</div>
      </template>
    </van-search>

    <!-- 筛选标签 -->
    <div v-if="hasFilter" class="active-filters">
      <van-tag
        v-if="filterType !== 'all'"
        closeable
        type="primary"
        @close="filterType = 'all'; onSearch()"
      >
        {{ filterType === 'receive' ? '收红包' : '发红包' }}
      </van-tag>
      <van-tag
        v-if="filterStartDate"
        closeable
        type="primary"
        @close="filterStartDate = ''; onSearch()"
      >
        从 {{ filterStartDate }}
      </van-tag>
      <van-tag
        v-if="filterEndDate"
        closeable
        type="primary"
        @close="filterEndDate = ''; onSearch()"
      >
        至 {{ filterEndDate }}
      </van-tag>
      <van-tag
        v-if="filterMinAmount"
        closeable
        type="primary"
        @close="filterMinAmount = ''; onSearch()"
      >
        ≥ {{ filterMinAmount }}元
      </van-tag>
      <van-tag
        v-if="filterMaxAmount"
        closeable
        type="primary"
        @close="filterMaxAmount = ''; onSearch()"
      >
        ≤ {{ filterMaxAmount }}元
      </van-tag>
    </div>

    <!-- 搜索结果 -->
    <div class="search-results">
      <div v-if="searched && results.length === 0" class="empty-state">
        <van-empty description="未找到相关记录" />
      </div>

      <div v-else-if="results.length > 0" class="card">
        <div class="result-header">
          <span>找到 {{ results.length }} 条记录</span>
          <span class="result-amount" :class="netAmount >= 0 ? 'amount-receive' : 'amount-send'">
            轧差：{{ netAmount >= 0 ? '+' : '' }}{{ formatAmount(netAmount) }} 元
          </span>
        </div>

        <div
          v-for="record in results"
          :key="record.id"
          class="record-item"
          @click="$router.push(`/record/edit/${record.id}`)"
        >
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
      </div>

      <div v-else class="search-tip">
        <van-icon name="search" size="48" color="#ddd" />
        <p>输入对象名称或点击筛选搜索</p>
      </div>
    </div>

    <!-- 筛选弹出层 -->
    <van-popup
      v-model:show="showFilter"
      position="right"
      :style="{ width: '80%', height: '100%' }"
    >
      <div class="filter-panel">
        <div class="filter-header">
          <span>筛选条件</span>
          <van-icon name="cross" @click="showFilter = false" />
        </div>

        <van-cell-group>
          <van-cell title="红包类型">
            <template #value>
              <div class="filter-tags">
                <span
                  class="filter-tag"
                  :class="{ active: filterType === 'all' }"
                  @click="filterType = 'all'"
                >全部</span>
                <span
                  class="filter-tag"
                  :class="{ active: filterType === 'receive' }"
                  @click="filterType = 'receive'"
                >收红包</span>
                <span
                  class="filter-tag"
                  :class="{ active: filterType === 'send' }"
                  @click="filterType = 'send'"
                >发红包</span>
              </div>
            </template>
          </van-cell>
        </van-cell-group>

        <van-cell-group title="日期范围">
          <van-field
            v-model="filterStartDate"
            label="开始日期"
            placeholder="选择开始日期"
            readonly
            is-link
            @click="openDatePicker('start')"
          />
          <van-field
            v-model="filterEndDate"
            label="结束日期"
            placeholder="选择结束日期"
            readonly
            is-link
            @click="openDatePicker('end')"
          />
        </van-cell-group>

        <van-cell-group title="金额范围">
          <van-field
            v-model="filterMinAmount"
            label="最小金额"
            type="number"
            placeholder="输入最小金额"
          />
          <van-field
            v-model="filterMaxAmount"
            label="最大金额"
            type="number"
            placeholder="输入最大金额"
          />
        </van-cell-group>

        <div class="filter-actions">
          <van-button plain @click="resetFilter">重置</van-button>
          <van-button type="primary" @click="applyFilter">应用筛选</van-button>
        </div>
      </div>
    </van-popup>

    <!-- 日期选择器 -->
    <van-popup v-model:show="showDatePicker" position="bottom" round>
      <van-date-picker
        v-model="pickerDate"
        title="选择日期"
        :min-date="minDate"
        :max-date="maxDate"
        @confirm="onDateConfirm"
        @cancel="showDatePicker = false"
      />
    </van-popup>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { recordsDB } from '@/db'
import { formatAmount, formatDate } from '@/utils/format'

// 搜索状态
const searchPerson = ref('')
const searched = ref(false)
const results = ref([])
const showFilter = ref(false)

// 筛选条件
const filterType = ref('all')
const filterStartDate = ref('')
const filterEndDate = ref('')
const filterMinAmount = ref('')
const filterMaxAmount = ref('')

// 日期选择器
const showDatePicker = ref(false)
const datePickerTarget = ref('start')
const minDate = new Date(2000, 0, 1)
const maxDate = new Date(2100, 11, 31)
const pickerDate = ref([
  String(new Date().getFullYear()),
  String(new Date().getMonth() + 1).padStart(2, '0'),
  String(new Date().getDate()).padStart(2, '0')
])

const hasFilter = computed(() => {
  return filterType.value !== 'all' ||
    filterStartDate.value ||
    filterEndDate.value ||
    filterMinAmount.value ||
    filterMaxAmount.value
})

const netAmount = computed(() => {
  return results.value.reduce((sum, r) => {
    // 收红包为正，发红包为负
    return sum + (r.type === 'receive' ? r.amount : -r.amount)
  }, 0)
})

function openDatePicker(target) {
  datePickerTarget.value = target
  showDatePicker.value = true
}

function onDateConfirm({ selectedValues }) {
  const dateStr = selectedValues.join('-')
  if (datePickerTarget.value === 'start') {
    filterStartDate.value = dateStr
  } else {
    filterEndDate.value = dateStr
  }
  showDatePicker.value = false
}

async function onSearch() {
  searched.value = true
  results.value = await recordsDB.search({
    type: filterType.value,
    person: searchPerson.value,
    minAmount: filterMinAmount.value ? Number(filterMinAmount.value) : undefined,
    maxAmount: filterMaxAmount.value ? Number(filterMaxAmount.value) : undefined,
    startDate: filterStartDate.value,
    endDate: filterEndDate.value
  })
}

function onClear() {
  searched.value = false
  results.value = []
}

function resetFilter() {
  filterType.value = 'all'
  filterStartDate.value = ''
  filterEndDate.value = ''
  filterMinAmount.value = ''
  filterMaxAmount.value = ''
}

function applyFilter() {
  showFilter.value = false
  onSearch()
}
</script>

<style scoped>
.search-page {
  min-height: 100vh;
  background: var(--bg-color);
}

.active-filters {
  padding: 8px 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.search-results {
  padding: 12px;
}

.search-tip {
  text-align: center;
  padding: 60px 20px;
  color: var(--text-secondary);
}

.search-tip p {
  margin-top: 16px;
}

.result-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border-color);
  margin-bottom: 8px;
  font-size: 14px;
  color: var(--text-secondary);
}

.result-amount {
  font-weight: 500;
}

/* 筛选面板 */
.filter-panel {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--bg-color);
}

.filter-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  font-size: 16px;
  font-weight: 500;
  background: #fff;
  border-bottom: 1px solid var(--border-color);
}

.filter-tags {
  display: flex;
  gap: 8px;
}

.filter-tag {
  padding: 4px 12px;
  border-radius: 4px;
  font-size: 12px;
  background: #f2f3f5;
  cursor: pointer;
}

.filter-tag.active {
  background: var(--red-packet-primary);
  color: #fff;
}

.filter-actions {
  margin-top: auto;
  padding: 16px;
  display: flex;
  gap: 12px;
  background: #fff;
}

.filter-actions .van-button {
  flex: 1;
}
</style>

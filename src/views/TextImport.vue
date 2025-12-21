<template>
  <div class="text-import-page">
    <!-- 导航栏 -->
    <van-nav-bar title="文本导入" left-arrow @click-left="$router.back()" />

    <!-- 导入说明 -->
    <div class="card">
      <div class="card-title">自然语言导入说明</div>
      <div class="import-tips">
        <p>支持两种输入格式：</p>
        <p><b>格式一：</b>每行一条完整记录</p>
        <ul>
          <li>春节收到爸爸200元红包</li>
          <li>发给小王100元结婚红包</li>
        </ul>
        <p><b>格式二：</b>标题行 + 批量记录（推荐）</p>
        <ul>
          <li>第一行写事由，后面每行写「人名：金额」</li>
        </ul>
      </div>
    </div>

    <!-- 示例 -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">输入示例</span>
        <div class="example-tabs">
          <span
            class="example-tab"
            :class="{ active: exampleType === 'batch' }"
            @click="exampleType = 'batch'"
          >批量格式</span>
          <span
            class="example-tab"
            :class="{ active: exampleType === 'single' }"
            @click="exampleType = 'single'"
          >单条格式</span>
        </div>
      </div>
      <div v-if="exampleType === 'batch'" class="example-list">
        <div class="example-item">宝宝第一次回千岛湖/衢州</div>
        <div class="example-item">公公：880</div>
        <div class="example-item">阿姨：200</div>
        <div class="example-item">舅妈：200</div>
        <div class="example-item">外婆：500</div>
        <div class="example-item">奶奶：400</div>
      </div>
      <div v-else class="example-list">
        <div class="example-item">春节收到爸爸200元红包</div>
        <div class="example-item">发给小王100元结婚红包</div>
        <div class="example-item">昨天张三给我500块生日红包</div>
      </div>
      <van-button size="small" plain @click="fillExample">
        使用示例填充
      </van-button>
    </div>

    <!-- 输入区域 -->
    <div class="card">
      <div class="card-title">输入记录</div>
      <van-field
        v-model="inputText"
        type="textarea"
        placeholder="请输入红包记录，每行一条..."
        rows="8"
        :autosize="{ minHeight: 150, maxHeight: 300 }"
        class="input-area"
      />
      <div class="input-actions">
        <van-button plain size="small" @click="inputText = ''">清空</van-button>
        <van-button type="primary" size="small" @click="parseInput">解析</van-button>
      </div>
    </div>

    <!-- 解析结果 -->
    <div v-if="parsedResults.success.length > 0 || parsedResults.failed.length > 0" class="card">
      <div class="card-header">
        <span class="card-title">解析结果</span>
        <span class="result-count">
          成功 {{ parsedResults.success.length }} 条
          <template v-if="parsedResults.failed.length > 0">
            ，失败 {{ parsedResults.failed.length }} 条
          </template>
        </span>
      </div>

      <!-- 成功列表 -->
      <div v-if="parsedResults.success.length > 0" class="result-section">
        <div class="section-label success-label">可导入</div>
        <div class="preview-list">
          <div
            v-for="(item, index) in parsedResults.success"
            :key="'s' + index"
            class="preview-item"
          >
            <span class="preview-type" :class="item.data.type">
              {{ item.data.type === 'receive' ? '收' : '发' }}
            </span>
            <span class="preview-person">{{ item.data.person }}</span>
            <span class="preview-amount">{{ item.data.amount }}元</span>
            <span class="preview-date">{{ formatDate(item.data.date, 'MM-DD') }}</span>
            <van-icon
              name="cross"
              class="remove-icon"
              @click="removeSuccess(index)"
            />
          </div>
        </div>
      </div>

      <!-- 失败列表 -->
      <div v-if="parsedResults.failed.length > 0" class="result-section">
        <div class="section-label error-label">需修正</div>
        <div class="error-list">
          <div
            v-for="(item, index) in parsedResults.failed"
            :key="'f' + index"
            class="error-item"
          >
            <div class="error-original">{{ item.original }}</div>
            <div class="error-message">{{ item.error }}</div>
          </div>
        </div>
      </div>

      <!-- 操作按钮 -->
      <div class="import-actions">
        <van-button plain @click="clearResults">取消</van-button>
        <van-button
          type="primary"
          :loading="importing"
          :disabled="parsedResults.success.length === 0"
          @click="doImport"
        >
          导入 {{ parsedResults.success.length }} 条
        </van-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showSuccessToast } from 'vant'
import { recordsDB } from '@/db'
import { formatDate } from '@/utils/format'
import { parseText, formatForImport } from '@/utils/textParser'

const router = useRouter()
const inputText = ref('')
const parsedResults = ref({ success: [], failed: [] })
const importing = ref(false)
const exampleType = ref('batch')

const batchExampleText = `宝宝第一次回千岛湖/衢州
公公：880
阿姨：200
舅妈：200
外婆：500
奶奶：400
爸爸：1000
妈妈：600`

const singleExampleText = `春节收到爸爸200元红包
发给小王100元结婚红包
昨天张三给我500块生日红包`

function fillExample() {
  inputText.value = exampleType.value === 'batch' ? batchExampleText : singleExampleText
}

function parseInput() {
  if (!inputText.value.trim()) {
    showToast('请输入红包记录')
    return
  }

  parsedResults.value = parseText(inputText.value)

  if (parsedResults.value.success.length === 0 && parsedResults.value.failed.length === 0) {
    showToast('未识别到有效记录')
    return
  }

  if (parsedResults.value.success.length > 0) {
    showToast(`成功解析 ${parsedResults.value.success.length} 条记录`)
  }
}

function removeSuccess(index) {
  parsedResults.value.success.splice(index, 1)
}

function clearResults() {
  parsedResults.value = { success: [], failed: [] }
}

async function doImport() {
  if (parsedResults.value.success.length === 0) {
    showToast('没有可导入的数据')
    return
  }

  importing.value = true

  try {
    const records = formatForImport(parsedResults.value)
    await recordsDB.bulkAdd(records)
    showSuccessToast(`成功导入 ${records.length} 条记录`)
    clearResults()
    inputText.value = ''
    router.back()
  } catch (error) {
    showToast('导入失败：' + error.message)
  } finally {
    importing.value = false
  }
}
</script>

<style scoped>
.text-import-page {
  min-height: 100vh;
  background: var(--bg-color);
  padding-bottom: 20px;
}

.import-tips {
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.8;
}

.import-tips ul {
  margin: 8px 0;
  padding-left: 20px;
}

.import-tips li {
  margin: 4px 0;
}

.example-tabs {
  display: flex;
  gap: 8px;
}

.example-tab {
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 12px;
  background: #f2f3f5;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.2s;
}

.example-tab.active {
  background: var(--red-packet-primary);
  color: #fff;
}

.example-list {
  margin-bottom: 12px;
}

.example-item {
  padding: 8px 12px;
  margin: 6px 0;
  background: #f7f8fa;
  border-radius: 4px;
  font-size: 13px;
  color: var(--text-secondary);
  font-family: monospace;
}

.input-area {
  background: #f7f8fa;
  border-radius: 8px;
  margin-bottom: 12px;
}

.input-area :deep(.van-field__control) {
  font-size: 14px;
  line-height: 1.6;
}

.input-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.result-count {
  font-size: 13px;
  color: var(--text-secondary);
}

.result-section {
  margin-bottom: 16px;
}

.section-label {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 4px;
  display: inline-block;
  margin-bottom: 8px;
}

.success-label {
  background: #e8f7e8;
  color: var(--red-packet-success);
}

.error-label {
  background: #fff2f0;
  color: #ff4d4f;
}

.preview-list {
  border: 1px solid var(--border-color);
  border-radius: 8px;
  overflow: hidden;
}

.preview-item {
  display: flex;
  align-items: center;
  padding: 10px 12px;
  border-bottom: 1px solid var(--border-color);
  font-size: 14px;
}

.preview-item:last-child {
  border-bottom: none;
}

.preview-type {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: #fff;
  margin-right: 8px;
  flex-shrink: 0;
}

.preview-type.receive {
  background: var(--red-packet-primary);
}

.preview-type.send {
  background: var(--red-packet-success);
}

.preview-person {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.preview-amount {
  margin: 0 8px;
  color: var(--text-primary);
  font-weight: 500;
}

.preview-date {
  color: var(--text-secondary);
  font-size: 12px;
  margin-right: 8px;
}

.remove-icon {
  color: var(--text-secondary);
  cursor: pointer;
  padding: 4px;
}

.remove-icon:hover {
  color: #ff4d4f;
}

.error-list {
  border: 1px solid #ffccc7;
  border-radius: 8px;
  overflow: hidden;
  background: #fff2f0;
}

.error-item {
  padding: 10px 12px;
  border-bottom: 1px solid #ffccc7;
}

.error-item:last-child {
  border-bottom: none;
}

.error-original {
  font-size: 14px;
  color: var(--text-primary);
  margin-bottom: 4px;
}

.error-message {
  font-size: 12px;
  color: #ff4d4f;
}

.import-actions {
  display: flex;
  gap: 12px;
  margin-top: 16px;
}

.import-actions .van-button {
  flex: 1;
}
</style>

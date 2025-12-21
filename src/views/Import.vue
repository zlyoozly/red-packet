<template>
  <div class="import-page">
    <!-- 导航栏 -->
    <van-nav-bar title="导入数据" left-arrow @click-left="$router.back()" />

    <!-- 导入方式选择 -->
    <div class="card">
      <div class="card-title">选择导入方式</div>
      <div class="import-methods">
        <div class="method-item" @click="currentMethod = 'excel'">
          <div class="method-icon excel" :class="{ active: currentMethod === 'excel' }">
            <van-icon name="description" />
          </div>
          <div class="method-info">
            <div class="method-name">Excel导入</div>
            <div class="method-desc">从Excel表格导入数据</div>
          </div>
          <van-icon v-if="currentMethod === 'excel'" name="success" class="method-check" />
        </div>
        <div class="method-item" @click="goTextImport">
          <div class="method-icon text">
            <van-icon name="edit" />
          </div>
          <div class="method-info">
            <div class="method-name">文本导入</div>
            <div class="method-desc">自然语言输入红包记录</div>
          </div>
          <van-icon name="arrow" class="method-arrow" />
        </div>
      </div>
    </div>

    <!-- 导入说明 -->
    <div class="card">
      <div class="card-title">Excel导入说明</div>
      <div class="import-tips">
        <p>1. 支持 .xlsx 和 .xls 格式的Excel文件</p>
        <p>2. Excel表格需包含以下列：</p>
        <ul>
          <li><b>类型</b>：收红包 或 发红包（或收/发）</li>
          <li><b>对象</b>：往来对象姓名</li>
          <li><b>金额</b>：红包金额（数字）</li>
          <li><b>日期</b>：红包日期（如 2024-01-15）</li>
          <li><b>备注</b>：情况说明（可选）</li>
        </ul>
        <p>3. 第一行为表头，从第二行开始读取数据</p>
      </div>

      <van-button
        type="primary"
        block
        @click="downloadTemplate"
      >
        下载导入模板
      </van-button>
    </div>

    <!-- 上传区域 -->
    <div class="card">
      <div class="card-title">选择文件</div>
      <van-uploader
        v-model="fileList"
        :max-count="1"
        accept=".xlsx,.xls"
        :before-read="beforeRead"
        :after-read="afterRead"
      >
        <div class="upload-area">
          <van-icon name="description" size="48" color="#ddd" />
          <p>点击选择Excel文件</p>
        </div>
      </van-uploader>
    </div>

    <!-- 预览数据 -->
    <div v-if="previewData.length > 0" class="card">
      <div class="card-header">
        <span class="card-title">数据预览</span>
        <span class="preview-count">共 {{ previewData.length }} 条</span>
      </div>

      <div class="preview-list">
        <div
          v-for="(item, index) in previewData.slice(0, 10)"
          :key="index"
          class="preview-item"
        >
          <span class="preview-type" :class="item.type">
            {{ item.type === 'receive' ? '收' : '发' }}
          </span>
          <span class="preview-person">{{ item.person }}</span>
          <span class="preview-amount">{{ item.amount }}元</span>
          <span class="preview-date">{{ formatDate(item.date, 'MM-DD') }}</span>
        </div>
        <div v-if="previewData.length > 10" class="preview-more">
          还有 {{ previewData.length - 10 }} 条数据...
        </div>
      </div>

      <div class="import-actions">
        <van-button plain @click="clearPreview">取消</van-button>
        <van-button type="primary" :loading="importing" @click="doImport">
          确认导入
        </van-button>
      </div>
    </div>

    <!-- 错误提示 -->
    <div v-if="errors.length > 0" class="card error-card">
      <div class="card-title">导入错误</div>
      <div class="error-list">
        <p v-for="(error, index) in errors" :key="index">{{ error }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showSuccessToast } from 'vant'
import * as XLSX from 'xlsx'
import { recordsDB } from '@/db'
import { formatDate } from '@/utils/format'

const router = useRouter()
const fileList = ref([])
const previewData = ref([])
const errors = ref([])
const importing = ref(false)
const currentMethod = ref('excel')

function goTextImport() {
  router.push('/import/text')
}

// 下载模板
function downloadTemplate() {
  const template = [
    ['类型', '对象', '金额', '日期', '备注'],
    ['收红包', '张三', '200', '2024-01-15', '春节红包'],
    ['发红包', '李四', '100', '2024-01-16', '回礼'],
  ]

  const ws = XLSX.utils.aoa_to_sheet(template)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, '红包记录')

  // 设置列宽
  ws['!cols'] = [
    { wch: 10 },
    { wch: 15 },
    { wch: 10 },
    { wch: 15 },
    { wch: 30 }
  ]

  XLSX.writeFile(wb, '红包往来导入模板.xlsx')
}

function beforeRead(file) {
  const isExcel = /\.(xlsx|xls)$/i.test(file.name)
  if (!isExcel) {
    showToast('请选择Excel文件')
    return false
  }
  return true
}

async function afterRead(file) {
  errors.value = []
  previewData.value = []

  try {
    const data = await readExcel(file.file)
    previewData.value = data
  } catch (error) {
    errors.value = [error.message || '文件解析失败']
    fileList.value = []
  }
}

function readExcel(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result)
        const workbook = XLSX.read(data, { type: 'array' })
        const sheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[sheetName]
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 })

        if (jsonData.length < 2) {
          reject(new Error('文件中没有数据'))
          return
        }

        // 解析数据
        const headers = jsonData[0]
        const records = []
        const parseErrors = []

        for (let i = 1; i < jsonData.length; i++) {
          const row = jsonData[i]
          if (!row || row.length === 0 || !row.some(cell => cell !== undefined && cell !== '')) {
            continue // 跳过空行
          }

          const record = parseRow(row, headers, i + 1)
          if (record.error) {
            parseErrors.push(record.error)
          } else {
            records.push(record.data)
          }
        }

        if (parseErrors.length > 0) {
          errors.value = parseErrors.slice(0, 5) // 最多显示5个错误
          if (parseErrors.length > 5) {
            errors.value.push(`...还有 ${parseErrors.length - 5} 个错误`)
          }
        }

        if (records.length === 0) {
          reject(new Error('没有有效的数据'))
          return
        }

        resolve(records)
      } catch (error) {
        reject(new Error('文件解析失败：' + error.message))
      }
    }

    reader.onerror = () => {
      reject(new Error('文件读取失败'))
    }

    reader.readAsArrayBuffer(file)
  })
}

function parseRow(row, headers, rowNum) {
  // 查找列索引
  const typeCol = findColumn(headers, ['类型', 'type'])
  const personCol = findColumn(headers, ['对象', '往来对象', 'person', '姓名', '名字'])
  const amountCol = findColumn(headers, ['金额', 'amount', '红包金额'])
  const dateCol = findColumn(headers, ['日期', 'date', '时间', '红包日期'])
  const remarkCol = findColumn(headers, ['备注', 'remark', '说明', '情况说明'])

  if (typeCol === -1 || personCol === -1 || amountCol === -1 || dateCol === -1) {
    return { error: `第${rowNum}行：缺少必要的列（类型、对象、金额、日期）` }
  }

  const typeValue = String(row[typeCol] || '').trim()
  const person = String(row[personCol] || '').trim()
  const amountValue = row[amountCol]
  const dateValue = row[dateCol]
  const remark = remarkCol !== -1 ? String(row[remarkCol] || '').trim() : ''

  // 解析类型
  let type = null
  if (['收红包', '收', 'receive', '收入'].includes(typeValue)) {
    type = 'receive'
  } else if (['发红包', '发', 'send', '支出'].includes(typeValue)) {
    type = 'send'
  } else {
    return { error: `第${rowNum}行：类型"${typeValue}"无效，应为"收红包"或"发红包"` }
  }

  // 验证对象
  if (!person) {
    return { error: `第${rowNum}行：往来对象不能为空` }
  }

  // 解析金额
  const amount = parseFloat(amountValue)
  if (isNaN(amount) || amount <= 0) {
    return { error: `第${rowNum}行：金额"${amountValue}"无效` }
  }

  // 解析日期
  let date = parseDate(dateValue)
  if (!date) {
    return { error: `第${rowNum}行：日期"${dateValue}"无效` }
  }

  return {
    data: { type, person, amount, date, remark }
  }
}

function findColumn(headers, names) {
  for (let i = 0; i < headers.length; i++) {
    const header = String(headers[i] || '').toLowerCase().trim()
    if (names.some(name => header.includes(name.toLowerCase()))) {
      return i
    }
  }
  return -1
}

function parseDate(value) {
  if (!value) return null

  // Excel日期序列号
  if (typeof value === 'number') {
    const date = XLSX.SSF.parse_date_code(value)
    if (date) {
      return new Date(date.y, date.m - 1, date.d, date.H || 0, date.M || 0)
    }
  }

  // 字符串日期
  const dateStr = String(value).trim()
  const formats = [
    /^(\d{4})-(\d{1,2})-(\d{1,2})$/,           // 2024-01-15
    /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/,         // 2024/01/15
    /^(\d{4})\.(\d{1,2})\.(\d{1,2})$/,         // 2024.01.15
    /^(\d{4})年(\d{1,2})月(\d{1,2})日?$/       // 2024年01月15日
  ]

  for (const regex of formats) {
    const match = dateStr.match(regex)
    if (match) {
      return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    }
  }

  // 尝试直接解析
  const parsed = new Date(dateStr)
  if (!isNaN(parsed.getTime())) {
    return parsed
  }

  return null
}

function clearPreview() {
  previewData.value = []
  errors.value = []
  fileList.value = []
}

async function doImport() {
  if (previewData.value.length === 0) {
    showToast('没有可导入的数据')
    return
  }

  importing.value = true

  try {
    await recordsDB.bulkAdd(previewData.value)
    showSuccessToast(`成功导入 ${previewData.value.length} 条记录`)
    clearPreview()
    router.back()
  } catch (error) {
    showToast('导入失败：' + error.message)
  } finally {
    importing.value = false
  }
}
</script>

<style scoped>
.import-page {
  min-height: 100vh;
  background: var(--bg-color);
}

.import-tips {
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.8;
  margin-bottom: 16px;
}

.import-tips ul {
  margin: 8px 0;
  padding-left: 20px;
}

.import-tips li {
  margin: 4px 0;
}

.upload-area {
  width: 100%;
  padding: 40px;
  border: 2px dashed var(--border-color);
  border-radius: 8px;
  text-align: center;
  cursor: pointer;
}

.upload-area p {
  margin-top: 12px;
  color: var(--text-secondary);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.preview-count {
  font-size: 14px;
  color: var(--text-secondary);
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
  color: var(--text-secondary);
}

.preview-date {
  color: var(--text-secondary);
}

.preview-more {
  padding: 12px;
  text-align: center;
  color: var(--text-secondary);
  font-size: 14px;
}

.import-actions {
  display: flex;
  gap: 12px;
  margin-top: 16px;
}

.import-actions .van-button {
  flex: 1;
}

.error-card {
  background: #fff2f0;
  border: 1px solid #ffccc7;
}

.error-list {
  font-size: 14px;
  color: #ff4d4f;
}

.error-list p {
  margin: 4px 0;
}

.import-methods {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.method-item {
  display: flex;
  align-items: center;
  padding: 12px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.method-item:hover {
  border-color: var(--red-packet-primary);
}

.method-icon {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  margin-right: 12px;
}

.method-icon.excel {
  background: linear-gradient(135deg, #07c160 0%, #38d882 100%);
  color: #fff;
}

.method-icon.excel.active {
  box-shadow: 0 2px 8px rgba(7, 193, 96, 0.4);
}

.method-icon.text {
  background: linear-gradient(135deg, #1989fa 0%, #4ba5fc 100%);
  color: #fff;
}

.method-info {
  flex: 1;
}

.method-name {
  font-size: 15px;
  font-weight: 500;
  color: var(--text-primary);
  margin-bottom: 2px;
}

.method-desc {
  font-size: 12px;
  color: var(--text-secondary);
}

.method-check {
  color: var(--red-packet-success);
  font-size: 20px;
}

.method-arrow {
  color: var(--text-secondary);
  font-size: 16px;
}
</style>

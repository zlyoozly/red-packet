<template>
  <div class="settings-page">
    <!-- 导航栏 -->
    <van-nav-bar title="设置" left-arrow @click-left="$router.back()" />

    <!-- 数据管理 -->
    <van-cell-group title="数据管理" inset>
      <van-cell
        title="导出数据"
        label="导出所有红包记录到文件"
        is-link
        @click="showExportOptions = true"
      >
        <template #icon>
          <van-icon name="down" class="cell-icon" />
        </template>
      </van-cell>

      <van-cell
        title="导入数据"
        label="从Excel文件导入红包记录"
        is-link
        to="/import"
      >
        <template #icon>
          <van-icon name="upgrade" class="cell-icon" />
        </template>
      </van-cell>

      <van-cell
        title="恢复备份"
        label="从JSON备份文件恢复数据"
        is-link
        @click="triggerRestore"
      >
        <template #icon>
          <van-icon name="replay" class="cell-icon" />
        </template>
      </van-cell>

      <van-cell
        title="清空数据"
        label="删除所有红包记录（不可恢复）"
        is-link
        @click="confirmClear"
      >
        <template #icon>
          <van-icon name="delete-o" class="cell-icon danger" />
        </template>
      </van-cell>
    </van-cell-group>

    <!-- 关于 -->
    <van-cell-group title="关于" inset>
      <van-cell title="版本" :value="version" />
      <van-cell
        title="数据统计"
        :value="`${recordCount} 条记录`"
      />
    </van-cell-group>

    <!-- 使用说明 -->
    <van-cell-group title="使用说明" inset>
      <van-cell>
        <div class="usage-tips">
          <p><b>数据存储：</b>所有数据存储在浏览器本地，更换浏览器或清除浏览器数据会导致数据丢失。建议定期导出备份。</p>
          <p><b>添加到桌面：</b>在浏览器菜单中选择"添加到主屏幕"，可以像APP一样使用。</p>
          <p><b>多设备同步：</b>可通过导出JSON文件，在另一设备导入来手动同步数据。</p>
        </div>
      </van-cell>
    </van-cell-group>

    <!-- 导出选项 -->
    <van-action-sheet
      v-model:show="showExportOptions"
      :actions="exportActions"
      cancel-text="取消"
      @select="onExportSelect"
    />

    <!-- 隐藏的文件输入 -->
    <input
      ref="fileInput"
      type="file"
      accept=".json"
      style="display: none"
      @change="onRestoreFileSelect"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { showConfirmDialog, showToast, showSuccessToast } from 'vant'
import * as XLSX from 'xlsx'
import { recordsDB } from '@/db'
import { formatDate } from '@/utils/format'

const version = '1.0.0'
const recordCount = ref(0)
const showExportOptions = ref(false)
const fileInput = ref(null)

const exportActions = [
  { name: '导出为JSON（推荐备份）', value: 'json' },
  { name: '导出为Excel', value: 'excel' }
]

onMounted(async () => {
  recordCount.value = await recordsDB.count()
})

async function onExportSelect(action) {
  showExportOptions.value = false

  const records = await recordsDB.exportAll()

  if (records.length === 0) {
    showToast('暂无数据可导出')
    return
  }

  if (action.value === 'json') {
    exportJSON(records)
  } else {
    exportExcel(records)
  }
}

function exportJSON(records) {
  const data = {
    version: '1.0',
    exportTime: new Date().toISOString(),
    count: records.length,
    records: records
  }

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  downloadFile(blob, `红包往来备份_${formatDate(new Date(), 'YYYY-MM-DD')}.json`)
  showSuccessToast('导出成功')
}

function exportExcel(records) {
  const data = records.map(r => ({
    '类型': r.type === 'receive' ? '收红包' : '发红包',
    '对象': r.person,
    '金额': r.amount,
    '日期': formatDate(r.date, 'YYYY-MM-DD HH:mm'),
    '备注': r.remark || ''
  }))

  const ws = XLSX.utils.json_to_sheet(data)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, '红包记录')

  // 设置列宽
  ws['!cols'] = [
    { wch: 10 },
    { wch: 15 },
    { wch: 10 },
    { wch: 20 },
    { wch: 30 }
  ]

  XLSX.writeFile(wb, `红包往来_${formatDate(new Date(), 'YYYY-MM-DD')}.xlsx`)
  showSuccessToast('导出成功')
}

function downloadFile(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function triggerRestore() {
  fileInput.value.click()
}

async function onRestoreFileSelect(e) {
  const file = e.target.files[0]
  if (!file) return

  try {
    const text = await file.text()
    const data = JSON.parse(text)

    if (!data.records || !Array.isArray(data.records)) {
      showToast('无效的备份文件')
      return
    }

    await showConfirmDialog({
      title: '恢复数据',
      message: `确定要恢复 ${data.records.length} 条记录吗？\n\n注意：这将在现有数据基础上添加，不会删除现有数据。`
    })

    // 处理日期格式
    const records = data.records.map(r => ({
      ...r,
      date: new Date(r.date)
    }))

    await recordsDB.bulkAdd(records)
    recordCount.value = await recordsDB.count()
    showSuccessToast(`成功恢复 ${records.length} 条记录`)
  } catch (error) {
    if (error.message !== 'cancel') {
      showToast('恢复失败：' + error.message)
    }
  }

  // 清空输入
  e.target.value = ''
}

async function confirmClear() {
  try {
    await showConfirmDialog({
      title: '清空数据',
      message: '确定要删除所有红包记录吗？此操作不可恢复！\n\n建议先导出备份。'
    })

    await showConfirmDialog({
      title: '再次确认',
      message: '真的要删除所有数据吗？'
    })

    await recordsDB.clear()
    recordCount.value = 0
    showSuccessToast('已清空所有数据')
  } catch {
    // 取消
  }
}
</script>

<style scoped>
.settings-page {
  min-height: 100vh;
  background: var(--bg-color);
  padding-bottom: 60px;
}

.cell-icon {
  margin-right: 8px;
  font-size: 18px;
  color: var(--red-packet-primary);
}

.cell-icon.danger {
  color: #ee0a24;
}

.usage-tips {
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.8;
}

.usage-tips p {
  margin: 8px 0;
}

:deep(.van-cell-group--inset) {
  margin: 12px;
}
</style>

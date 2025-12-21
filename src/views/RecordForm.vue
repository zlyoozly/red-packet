<template>
  <div class="record-form-page">
    <!-- 导航栏 -->
    <van-nav-bar
      :title="isEdit ? '编辑红包' : '新增红包'"
      left-arrow
      @click-left="$router.back()"
    />

    <!-- 表单 -->
    <van-form @submit="onSubmit">
      <van-cell-group inset>
        <!-- 类型选择 -->
        <van-field name="type" label="红包类型">
          <template #input>
            <van-radio-group v-model="form.type" direction="horizontal">
              <van-radio name="receive" checked-color="#e54d42">
                <span class="type-label receive">收红包</span>
              </van-radio>
              <van-radio name="send" checked-color="#07c160">
                <span class="type-label send">发红包</span>
              </van-radio>
            </van-radio-group>
          </template>
        </van-field>

        <!-- 往来对象 -->
        <van-field
          v-model="form.person"
          name="person"
          label="往来对象"
          placeholder="请输入往来对象"
          :rules="[{ required: true, message: '请输入往来对象' }]"
          @focus="showPersonSuggestion = true"
          @blur="onPersonBlur"
        />

        <!-- 对象建议列表 -->
        <div v-if="showPersonSuggestion && personSuggestions.length > 0" class="suggestion-list">
          <div
            v-for="p in personSuggestions"
            :key="p.id"
            class="suggestion-item"
            @mousedown.prevent="selectPerson(p.name)"
          >
            {{ p.name }}
          </div>
        </div>

        <!-- 金额 -->
        <van-field
          v-model="form.amount"
          name="amount"
          label="红包金额"
          type="number"
          placeholder="请输入金额"
          :rules="[
            { required: true, message: '请输入金额' },
            { validator: validateAmount, message: '请输入正确的金额' }
          ]"
        >
          <template #button>
            <span class="unit">元</span>
          </template>
        </van-field>

        <!-- 日期 -->
        <van-field
          v-model="displayDate"
          name="date"
          label="日期"
          placeholder="请选择日期"
          readonly
          is-link
          @click="showDatePicker = true"
          :rules="[{ required: true, message: '请选择日期' }]"
        />

        <!-- 时间 -->
        <van-field
          v-model="displayTime"
          name="time"
          label="时间"
          placeholder="请选择时间"
          readonly
          is-link
          @click="showTimePicker = true"
        />

        <!-- 备注 -->
        <van-field
          v-model="form.remark"
          name="remark"
          label="情况说明"
          type="textarea"
          placeholder="请输入红包往来情况说明（选填）"
          rows="3"
          autosize
          maxlength="200"
          show-word-limit
        />
      </van-cell-group>

      <!-- 提交按钮 -->
      <div class="submit-bar">
        <van-button round block type="primary" native-type="submit">
          {{ isEdit ? '保存修改' : '添加记录' }}
        </van-button>
      </div>
    </van-form>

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

    <!-- 时间选择器 -->
    <van-popup v-model:show="showTimePicker" position="bottom" round>
      <van-time-picker
        v-model="pickerTime"
        title="选择时间"
        @confirm="onTimeConfirm"
        @cancel="showTimePicker = false"
      />
    </van-popup>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onActivated, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showToast } from 'vant'
import { RadioGroup as VanRadioGroup, Radio as VanRadio } from 'vant'
import { recordsDB, personsDB } from '@/db'
import { formatDate as formatDateUtil } from '@/utils/format'

const route = useRoute()
const router = useRouter()

const isEdit = computed(() => !!route.params.id)
const recordId = computed(() => route.params.id ? Number(route.params.id) : null)

// 记录上次加载的ID，避免重复加载
let lastLoadedId = null

// 表单数据
const form = ref({
  type: 'receive',
  person: '',
  amount: '',
  date: new Date(),
  remark: ''
})

// 日期时间选择器
const showDatePicker = ref(false)
const showTimePicker = ref(false)
const minDate = new Date(2000, 0, 1)
const maxDate = new Date(2100, 11, 31)

const pickerDate = ref([
  String(new Date().getFullYear()),
  String(new Date().getMonth() + 1).padStart(2, '0'),
  String(new Date().getDate()).padStart(2, '0')
])

const pickerTime = ref([
  String(new Date().getHours()).padStart(2, '0'),
  String(new Date().getMinutes()).padStart(2, '0')
])

const displayDate = computed(() => {
  return formatDateUtil(form.value.date, 'YYYY-MM-DD')
})

const displayTime = computed(() => {
  return formatDateUtil(form.value.date, 'HH:mm')
})

// 往来对象建议
const showPersonSuggestion = ref(false)
const personSuggestions = ref([])

watch(() => form.value.person, async (val) => {
  if (val) {
    personSuggestions.value = await personsDB.search(val)
  } else {
    personSuggestions.value = await personsDB.getAll()
  }
})

function selectPerson(name) {
  form.value.person = name
  showPersonSuggestion.value = false
}

function onPersonBlur() {
  setTimeout(() => {
    showPersonSuggestion.value = false
  }, 200)
}

// 日期时间确认
function onDateConfirm({ selectedValues }) {
  const [year, month, day] = selectedValues
  const d = form.value.date ? new Date(form.value.date) : new Date()
  d.setFullYear(Number(year), Number(month) - 1, Number(day))
  form.value.date = d
  showDatePicker.value = false
}

function onTimeConfirm({ selectedValues }) {
  const [hours, minutes] = selectedValues
  const d = form.value.date ? new Date(form.value.date) : new Date()
  d.setHours(Number(hours), Number(minutes))
  form.value.date = d
  showTimePicker.value = false
}

// 金额验证
function validateAmount(val) {
  const num = parseFloat(val)
  return !isNaN(num) && num > 0
}

// 提交表单
async function onSubmit() {
  const data = {
    type: form.value.type,
    person: form.value.person.trim(),
    amount: parseFloat(form.value.amount),
    date: form.value.date,
    remark: form.value.remark.trim()
  }

  try {
    if (isEdit.value) {
      await recordsDB.update(recordId.value, data)
      showToast('修改成功')
    } else {
      await recordsDB.add(data)
      showToast('添加成功')
    }
    router.back()
  } catch (error) {
    showToast('操作失败')
    console.error(error)
  }
}

// 重置表单为默认值
function resetForm() {
  const now = new Date()
  form.value = {
    type: 'receive',
    person: '',
    amount: '',
    date: now,
    remark: ''
  }
  pickerDate.value = [
    String(now.getFullYear()),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0')
  ]
  pickerTime.value = [
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0')
  ]
}

// 加载记录数据
async function loadRecord() {
  // 从URL参数获取默认类型
  const typeParam = route.query.type
  if (typeParam && ['receive', 'send'].includes(typeParam)) {
    form.value.type = typeParam
  }

  // 加载往来对象建议
  personSuggestions.value = await personsDB.getAll()

  // 编辑模式加载数据
  if (isEdit.value && recordId.value) {
    // 如果ID没变，不重复加载
    if (lastLoadedId === recordId.value) {
      return
    }
    lastLoadedId = recordId.value

    const record = await recordsDB.get(recordId.value)
    if (record) {
      form.value = {
        type: record.type,
        person: record.person,
        amount: String(record.amount),
        date: new Date(record.date),
        remark: record.remark || ''
      }

      // 更新选择器值
      const d = new Date(record.date)
      pickerDate.value = [
        String(d.getFullYear()),
        String(d.getMonth() + 1).padStart(2, '0'),
        String(d.getDate()).padStart(2, '0')
      ]
      pickerTime.value = [
        String(d.getHours()).padStart(2, '0'),
        String(d.getMinutes()).padStart(2, '0')
      ]
    }
  } else {
    // 新增模式，重置表单
    if (lastLoadedId !== null) {
      resetForm()
    }
    lastLoadedId = null
  }
}

// 监听路由参数变化
watch(() => route.params.id, (newId, oldId) => {
  if (newId !== oldId) {
    lastLoadedId = null // 重置，强制重新加载
    loadRecord()
  }
})

onMounted(loadRecord)
onActivated(loadRecord)
</script>

<style scoped>
.record-form-page {
  min-height: 100vh;
  background: var(--bg-color);
}

.type-label {
  font-weight: 500;
}

.type-label.receive {
  color: var(--red-packet-primary);
}

.type-label.send {
  color: var(--red-packet-success);
}

.unit {
  color: var(--text-secondary);
}

.suggestion-list {
  background: #fff;
  border-top: 1px solid var(--border-color);
  max-height: 200px;
  overflow-y: auto;
}

.suggestion-item {
  padding: 12px 16px;
  border-bottom: 1px solid var(--border-color);
  cursor: pointer;
}

.suggestion-item:active {
  background: #f5f5f5;
}

.submit-bar {
  padding: 16px;
  margin-top: 24px;
}

:deep(.van-cell-group--inset) {
  margin: 12px;
}
</style>

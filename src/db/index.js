import Dexie from 'dexie'

// 创建数据库实例
const db = new Dexie('RedPacketDB')

// 定义数据库结构
db.version(1).stores({
  // 红包记录表
  // id: 自增主键
  // type: 类型 (receive/send)
  // person: 往来对象
  // amount: 金额(分)
  // date: 日期时间
  // remark: 备注
  // createdAt: 创建时间
  // updatedAt: 更新时间
  records: '++id, type, person, amount, date, createdAt',

  // 往来对象表(用于快速联想)
  persons: '++id, &name, lastUsed'
})

// 红包记录操作
export const recordsDB = {
  // 添加记录
  async add(record) {
    const now = new Date()
    const data = {
      ...record,
      amount: Math.round(record.amount * 100), // 转换为分
      createdAt: now,
      updatedAt: now
    }
    const id = await db.records.add(data)
    // 更新往来对象列表
    await personsDB.addOrUpdate(record.person)
    return id
  },

  // 更新记录
  async update(id, record) {
    const data = {
      ...record,
      amount: Math.round(record.amount * 100),
      updatedAt: new Date()
    }
    await db.records.update(id, data)
    await personsDB.addOrUpdate(record.person)
  },

  // 删除记录
  async delete(id) {
    await db.records.delete(id)
  },

  // 获取单条记录
  async get(id) {
    const record = await db.records.get(id)
    if (record) {
      record.amount = record.amount / 100 // 转换为元
    }
    return record
  },

  // 获取所有记录(按日期倒序)
  async getAll() {
    const records = await db.records.orderBy('date').reverse().toArray()
    return records.map(r => ({
      ...r,
      amount: r.amount / 100
    }))
  },

  // 分页获取记录
  async getPage(page = 1, pageSize = 20) {
    const offset = (page - 1) * pageSize
    const records = await db.records
      .orderBy('date')
      .reverse()
      .offset(offset)
      .limit(pageSize)
      .toArray()

    return records.map(r => ({
      ...r,
      amount: r.amount / 100
    }))
  },

  // 获取记录总数
  async count() {
    return await db.records.count()
  },

  // 搜索记录
  async search({ type, person, minAmount, maxAmount, startDate, endDate }) {
    let collection = db.records.toCollection()

    const records = await collection.toArray()

    let filtered = records

    if (type && type !== 'all') {
      filtered = filtered.filter(r => r.type === type)
    }

    if (person) {
      const keyword = person.toLowerCase()
      filtered = filtered.filter(r => r.person.toLowerCase().includes(keyword))
    }

    if (minAmount !== undefined && minAmount !== '') {
      const min = Math.round(minAmount * 100)
      filtered = filtered.filter(r => r.amount >= min)
    }

    if (maxAmount !== undefined && maxAmount !== '') {
      const max = Math.round(maxAmount * 100)
      filtered = filtered.filter(r => r.amount <= max)
    }

    if (startDate) {
      const start = new Date(startDate)
      start.setHours(0, 0, 0, 0)
      filtered = filtered.filter(r => new Date(r.date) >= start)
    }

    if (endDate) {
      const end = new Date(endDate)
      end.setHours(23, 59, 59, 999)
      filtered = filtered.filter(r => new Date(r.date) <= end)
    }

    // 按日期倒序
    filtered.sort((a, b) => new Date(b.date) - new Date(a.date))

    return filtered.map(r => ({
      ...r,
      amount: r.amount / 100
    }))
  },

  // 获取统计数据
  async getStats() {
    const records = await db.records.toArray()

    const stats = {
      totalReceive: 0,
      totalSend: 0,
      countReceive: 0,
      countSend: 0,
      balance: 0
    }

    records.forEach(r => {
      if (r.type === 'receive') {
        stats.totalReceive += r.amount
        stats.countReceive++
      } else {
        stats.totalSend += r.amount
        stats.countSend++
      }
    })

    stats.balance = stats.totalReceive - stats.totalSend

    // 转换为元
    stats.totalReceive = stats.totalReceive / 100
    stats.totalSend = stats.totalSend / 100
    stats.balance = stats.balance / 100

    return stats
  },

  // 按对象统计
  async getStatsByPerson() {
    const records = await db.records.toArray()
    const personMap = new Map()

    records.forEach(r => {
      if (!personMap.has(r.person)) {
        personMap.set(r.person, {
          person: r.person,
          totalReceive: 0,
          totalSend: 0,
          countReceive: 0,
          countSend: 0,
          balance: 0
        })
      }

      const stat = personMap.get(r.person)
      if (r.type === 'receive') {
        stat.totalReceive += r.amount
        stat.countReceive++
      } else {
        stat.totalSend += r.amount
        stat.countSend++
      }
    })

    const result = Array.from(personMap.values()).map(s => ({
      ...s,
      totalReceive: s.totalReceive / 100,
      totalSend: s.totalSend / 100,
      balance: (s.totalReceive - s.totalSend) / 100
    }))

    // 按往来金额总和排序
    result.sort((a, b) =>
      (b.totalReceive + b.totalSend) - (a.totalReceive + a.totalSend)
    )

    return result
  },

  // 按月份统计
  async getStatsByMonth(year) {
    const records = await db.records.toArray()
    const monthStats = Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      receive: 0,
      send: 0
    }))

    records.forEach(r => {
      const date = new Date(r.date)
      if (date.getFullYear() === year) {
        const month = date.getMonth()
        if (r.type === 'receive') {
          monthStats[month].receive += r.amount
        } else {
          monthStats[month].send += r.amount
        }
      }
    })

    return monthStats.map(s => ({
      ...s,
      receive: s.receive / 100,
      send: s.send / 100
    }))
  },

  // 批量导入
  async bulkAdd(records) {
    const now = new Date()
    const data = records.map(r => ({
      ...r,
      amount: Math.round(r.amount * 100),
      createdAt: now,
      updatedAt: now
    }))

    await db.records.bulkAdd(data)

    // 更新往来对象
    const persons = [...new Set(records.map(r => r.person))]
    for (const person of persons) {
      await personsDB.addOrUpdate(person)
    }
  },

  // 导出所有数据
  async exportAll() {
    const records = await db.records.toArray()
    return records.map(r => ({
      ...r,
      amount: r.amount / 100
    }))
  },

  // 清空所有数据
  async clear() {
    await db.records.clear()
  }
}

// 往来对象操作
export const personsDB = {
  // 添加或更新
  async addOrUpdate(name) {
    const existing = await db.persons.where('name').equals(name).first()
    if (existing) {
      await db.persons.update(existing.id, { lastUsed: new Date() })
    } else {
      await db.persons.add({ name, lastUsed: new Date() })
    }
  },

  // 获取所有(按最近使用排序)
  async getAll() {
    return await db.persons.orderBy('lastUsed').reverse().toArray()
  },

  // 搜索
  async search(keyword) {
    if (!keyword) {
      return await this.getAll()
    }
    const all = await db.persons.toArray()
    return all.filter(p =>
      p.name.toLowerCase().includes(keyword.toLowerCase())
    ).sort((a, b) => new Date(b.lastUsed) - new Date(a.lastUsed))
  }
}

export default db

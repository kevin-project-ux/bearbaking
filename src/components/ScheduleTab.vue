<template>
    <div class="schedule-page">
        <!-- 頂部精簡工具列 -->
        <div class="schedule-topbar">
            <div class="title-group">
                <h2 class="page-title">我的行程</h2>
                <span class="hint">{{ viewMode === 'history' ? '篩選過往行程或一鍵沿用' : '點選日期查看或新增' }}</span>
            </div>

            <div class="topbar-actions">
                <div class="view-switcher">
                    <button
                        type="button"
                        :class="['switch-btn', { active: viewMode === 'month' }]"
                        @click="changeViewMode('dayGridMonth')"
                    >
                        月曆
                    </button>
                    <button
                        type="button"
                        :class="['switch-btn', { active: viewMode === 'week' }]"
                        @click="changeViewMode('dayGridWeek')"
                    >
                        本週
                    </button>
                    <button
                        type="button"
                        :class="['switch-btn', { active: viewMode === 'history' }]"
                        @click="changeViewMode('history')"
                    >
                        歷史
                    </button>
                </div>

                <button
                    type="button"
                    class="btn-add-schedule"
                    @click="openCreateModal(selectedDate)"
                >
                    ＋ 新增
                </button>
            </div>
        </div>

        <!-- ==================== 模式 A：月曆 / 本週 ==================== -->
        <template v-if="viewMode !== 'history'">
            <!-- 導覽列：上一期 / 目前區間標題 / 今天 / 下一期 -->
            <div class="calendar-nav-bar">
                <button type="button" class="nav-btn" @click="goPrev" aria-label="上一期">
                    ‹
                </button>
                <div class="nav-center">
                    <span class="current-period-title">{{ currentPeriodTitle }}</span>
                    <button type="button" class="btn-today-pill" @click="goToday">
                        今天
                    </button>
                </div>
                <button type="button" class="nav-btn" @click="goNext" aria-label="下一期">
                    ›
                </button>
            </div>

            <!-- 日曆卡片 -->
            <div class="calendar-card">
                <div ref="calendarEl"></div>
            </div>

            <!-- 選中日期的行程明細卡片區 -->
            <div class="agenda-card">
                <div class="agenda-header">
                    <div class="agenda-date-wrap">
                        <span class="agenda-date-badge">{{ formatShortDate(selectedDate) }}</span>
                        <span class="agenda-weekday">{{ formatWeekday(selectedDate) }}</span>
                    </div>
                    <span class="agenda-count">{{ selectedDayItems.length }} 筆行程</span>
                </div>

                <div v-if="selectedDayItems.length === 0" class="agenda-empty">
                    <p>這天還沒有安排行程</p>
                    <button
                        type="button"
                        class="btn-empty-add"
                        @click="openCreateModal(selectedDate)"
                    >
                        ＋ 為這天新增行程
                    </button>
                </div>

                <div v-else class="agenda-list">
                    <div
                        v-for="item in selectedDayItems"
                        :key="item.id"
                        class="agenda-item"
                        :class="{ 'is-highlighted': String(item.id) === String(highlightedEventId) }"
                    >
                        <div class="agenda-bar" :style="{ backgroundColor: getCategoryColor(item.name) }"></div>

                        <div class="agenda-info">
                            <div class="agenda-title-row">
                                <span
                                    class="category-chip"
                                    :style="getCategoryChipStyle(item.name)"
                                >
                                    {{ item.name || '行程' }}
                                </span>
                                <span class="agenda-span-text">
                                    {{ formatSpanText(item.start, item.end) }}
                                </span>
                            </div>
                            <div class="agenda-content-text">
                                {{ item.content || '（無備註內容）' }}
                            </div>
                        </div>

                        <div class="agenda-actions">
                            <button
                                type="button"
                                class="btn-item-edit"
                                :disabled="isSaving"
                                @click="openEditModal(item)"
                                title="編輯行程"
                            >
                                編輯
                            </button>
                            <button
                                type="button"
                                class="btn-item-del"
                                :disabled="isSaving"
                                @click="deleteScheduleItem(item)"
                                title="刪除行程"
                            >
                                刪除
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </template>

        <!-- ==================== 模式 B：行程歷史查詢 ==================== -->
        <template v-else>
            <div class="history-filter-card">
                <!-- 類別快選膠囊 -->
                <div class="filter-chip-row">
                    <button
                        v-for="cat in categoryFilterOptions"
                        :key="cat.key"
                        type="button"
                        :class="['filter-chip', { active: historyCategory === cat.key }]"
                        @click="historyCategory = cat.key"
                    >
                        {{ cat.label }}
                    </button>
                </div>

                <!-- 關鍵字搜尋列 -->
                <div class="search-input-wrap">
                    <input
                        v-model.trim="historyKeyword"
                        type="text"
                        class="history-search-input"
                        placeholder="搜尋行程名稱或內容關鍵字..."
                    />
                    <button
                        v-if="historyKeyword"
                        type="button"
                        class="btn-clear-text"
                        @click="historyKeyword = ''"
                        aria-label="清除關鍵字"
                    >
                        ✕
                    </button>
                </div>

                <!-- 時間區間快選 + 重設 -->
                <div class="range-quick-row">
                    <div class="range-pills">
                        <button
                            v-for="preset in rangePresets"
                            :key="preset.key"
                            type="button"
                            :class="['range-pill', { active: historyRangePreset === preset.key }]"
                            @click="applyRangePreset(preset.key)"
                        >
                            {{ preset.label }}
                        </button>
                    </div>
                    <button
                        type="button"
                        class="btn-reset-filter"
                        @click="resetHistoryFilters"
                    >
                        重設
                    </button>
                </div>

                <!-- 自訂起訖日期 -->
                <div class="date-range-inputs">
                    <div class="date-field">
                        <span class="date-label">起始日期</span>
                        <input
                            v-model="historyStartDate"
                            type="date"
                            class="history-date-input"
                            @change="historyRangePreset = 'custom'"
                        />
                    </div>
                    <div class="date-field">
                        <span class="date-label">結束日期</span>
                        <input
                            v-model="historyEndDate"
                            type="date"
                            class="history-date-input"
                            @change="historyRangePreset = 'custom'"
                        />
                    </div>
                </div>

                <!-- 目前區間與類別統計摘要 -->
                <div class="history-summary-bar">
                    <span class="history-range-note">{{ activeRangeSummaryText }}</span>
                    <span v-if="filteredHistoryItems.length > 0" class="history-cat-stats">
                        {{ historyCategoryStatsText }}
                    </span>
                </div>
            </div>

            <!-- 查詢結果摘要與卡片列表 -->
            <div class="agenda-card">
                <div class="agenda-header">
                    <span class="history-result-title">歷史查詢結果</span>
                    <span class="agenda-count">{{ filteredHistoryItems.length }} 筆行程</span>
                </div>

                <div v-if="filteredHistoryItems.length === 0" class="agenda-empty">
                    <p>目前條件（{{ activeFilterConditionLabel }}）查無符合的行程紀錄</p>
                    <button
                        type="button"
                        class="btn-empty-add"
                        @click="resetHistoryFilters"
                    >
                        清除篩選條件
                    </button>
                </div>

                <div v-else class="agenda-list">
                    <div
                        v-for="item in filteredHistoryItems"
                        :key="item.id"
                        class="agenda-item"
                    >
                        <div class="agenda-bar" :style="{ backgroundColor: getCategoryColor(item.name) }"></div>

                        <div class="agenda-info">
                            <div class="agenda-title-row">
                                <span class="history-date-tag">
                                    {{ formatFullDateWithWeek(item.start) }}
                                </span>
                                <span
                                    class="category-chip"
                                    :style="getCategoryChipStyle(item.name)"
                                >
                                    {{ item.name || '行程' }}
                                </span>
                                <span v-if="item.end && item.end !== item.start" class="agenda-span-text">
                                    至 {{ formatShortDate(item.end) }}
                                </span>
                            </div>
                            <div class="agenda-content-text">
                                {{ item.content || '（無備註內容）' }}
                            </div>
                        </div>

                        <div class="agenda-actions">
                            <button
                                type="button"
                                class="btn-item-locate"
                                @click="jumpToScheduleDate(item)"
                                title="切回日曆查看該日"
                            >
                                定位
                            </button>
                            <button
                                type="button"
                                class="btn-item-reuse"
                                @click="reuseScheduleItem(item)"
                                title="以此內容帶入新增行程"
                            >
                                沿用
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </template>
    </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import Swal from 'sweetalert2'
import { Calendar } from '@fullcalendar/core'
import dayGridPlugin from '@fullcalendar/daygrid'
import interactionPlugin from '@fullcalendar/interaction'
import zhLocale from '@fullcalendar/core/locales/zh-tw'

const props = defineProps({
    userId: {
        type: String,
        default: 'test'
    }
})

const activeUid = computed(() => props.userId || 'test')
const calendarEl = ref(null)
const schedulesPayload = ref({ data: [] })
const isSaving = ref(false)

let calendarInstance = null
let dbRef = null

// ==================== 安全與文字工具 ====================
const escapeHtml = (val = '') => {
    return String(val)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
}

// ==================== 日期工具函式 ====================
const toLocalDateStr = (dateInput) => {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput)
    if (Number.isNaN(d.getTime())) return ''
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${y}-${m}-${day}`
}

const addDaysToDateStr = (dateStr, deltaDays) => {
    const [y, m, d] = String(dateStr).split('-').map(Number)
    if (!y || !m || !d) return dateStr
    const dt = new Date(y, m - 1, d + deltaDays)
    return toLocalDateStr(dt)
}

const getMonthStartStr = (dateInput = new Date(), monthOffset = 0) => {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput)
    const dt = new Date(d.getFullYear(), d.getMonth() + monthOffset, 1)
    return toLocalDateStr(dt)
}

const getMonthEndStr = (dateInput = new Date(), monthOffset = 0) => {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput)
    const dt = new Date(d.getFullYear(), d.getMonth() + monthOffset + 1, 0)
    return toLocalDateStr(dt)
}

const formatShortDate = (dateStr) => {
    if (!dateStr) return ''
    const parts = String(dateStr).split('-')
    if (parts.length !== 3) return dateStr
    return `${Number(parts[1])}/${Number(parts[2])}`
}

const formatWeekday = (dateStr) => {
    if (!dateStr) return ''
    const [y, m, d] = String(dateStr).split('-').map(Number)
    const dt = new Date(y, m - 1, d)
    if (Number.isNaN(dt.getTime())) return ''
    const weekNames = ['週日', '週一', '週二', '週三', '週四', '週五', '週六']
    return weekNames[dt.getDay()]
}

const formatFullDateWithWeek = (dateStr) => {
    if (!dateStr) return ''
    return `${formatShortDate(dateStr)} (${formatWeekday(dateStr)})`
}

const formatSpanText = (startStr, endStr) => {
    if (!startStr) return ''
    const s = formatShortDate(startStr)
    const e = endStr && endStr !== startStr ? formatShortDate(endStr) : ''
    return e ? `${s} ~ ${e}` : s
}

// ==================== 分類色彩樣式 ====================
const QUICK_CATEGORY_NAMES = ['備料', '開團', '出貨', '烘烤']

const getCategoryColor = (name = '') => {
    const n = String(name)
    if (n.includes('備料') || n.includes('採買')) return '#d97706'
    if (n.includes('開團') || n.includes('預購')) return '#16a34a'
    if (n.includes('出貨') || n.includes('配送')) return '#2563eb'
    if (n.includes('烘烤') || n.includes('製作')) return '#8c5a3c'
    return '#475569'
}

const getCategoryChipStyle = (name = '') => {
    const color = getCategoryColor(name)
    return {
        backgroundColor: `${color}18`,
        color,
        borderColor: `${color}40`
    }
}

const matchCategoryFilter = (name = '', filterKey = 'all') => {
    const n = String(name)
    if (filterKey === 'all') return true
    if (filterKey === 'prep') return n.includes('備料') || n.includes('採買')
    if (filterKey === 'open') return n.includes('開團') || n.includes('預購')
    if (filterKey === 'ship') return n.includes('出貨') || n.includes('配送')
    if (filterKey === 'bake') return n.includes('烘烤') || n.includes('製作')
    return true
}

// ==================== 狀態管理 ====================
const selectedDate = ref(toLocalDateStr(new Date()))
const highlightedEventId = ref('')
const currentPeriodTitle = ref('')
const viewMode = ref('month') // 'month' | 'week' | 'history'

const selectedDayItems = computed(() => {
    const target = selectedDate.value
    if (!target) return []
    return (schedulesPayload.value.data || []).filter((item) => {
        const start = item.start
        const end = item.end || item.start
        if (!start) return false
        return target >= start && target <= end
    })
})

// ==================== 歷史查詢篩選狀態 ====================
const categoryFilterOptions = [
    { key: 'all', label: '全部' },
    { key: 'prep', label: '備料/採買' },
    { key: 'open', label: '開團/預購' },
    { key: 'ship', label: '出貨/配送' },
    { key: 'bake', label: '烘烤/製作' }
]

const rangePresets = [
    { key: 'thisMonth', label: '本月' },
    { key: 'lastMonth', label: '上月' },
    { key: '30d', label: '近30天' },
    { key: '90d', label: '近3個月' },
    { key: 'all', label: '全部' }
]

const historyCategory = ref('all')
const historyKeyword = ref('')
const historyRangePreset = ref('90d')
const historyStartDate = ref(addDaysToDateStr(toLocalDateStr(new Date()), -90))
const historyEndDate = ref(toLocalDateStr(new Date()))

const applyRangePreset = (presetKey) => {
    historyRangePreset.value = presetKey
    const now = new Date()
    const todayStr = toLocalDateStr(now)

    if (presetKey === 'thisMonth') {
        historyStartDate.value = getMonthStartStr(now, 0)
        historyEndDate.value = getMonthEndStr(now, 0)
    } else if (presetKey === 'lastMonth') {
        historyStartDate.value = getMonthStartStr(now, -1)
        historyEndDate.value = getMonthEndStr(now, -1)
    } else if (presetKey === '30d') {
        historyStartDate.value = addDaysToDateStr(todayStr, -30)
        historyEndDate.value = todayStr
    } else if (presetKey === '90d') {
        historyStartDate.value = addDaysToDateStr(todayStr, -90)
        historyEndDate.value = todayStr
    } else {
        historyStartDate.value = ''
        historyEndDate.value = ''
    }
}

const resetHistoryFilters = () => {
    historyCategory.value = 'all'
    historyKeyword.value = ''
    applyRangePreset('90d')
}

const normalizedDateRange = computed(() => {
    let s = historyStartDate.value || ''
    let e = historyEndDate.value || ''
    if (s && e && s > e) {
        const tmp = s
        s = e
        e = tmp
    }
    return { start: s, end: e }
})

const filteredHistoryItems = computed(() => {
    const kw = String(historyKeyword.value || '').trim().toLowerCase()
    const { start: sFilter, end: eFilter } = normalizedDateRange.value

    return (schedulesPayload.value.data || [])
        .filter((item) => {
            if (!matchCategoryFilter(item.name, historyCategory.value)) return false

            const start = item.start || ''
            const end = item.end || start

            if (sFilter && end && end < sFilter) return false
            if (eFilter && start && start > eFilter) return false

            if (kw) {
                const hay = `${item.name || ''} ${item.content || ''}`.toLowerCase()
                if (!hay.includes(kw)) return false
            }

            return true
        })
        .sort((a, b) => {
            const cmpStart = String(b.start || '').localeCompare(String(a.start || ''))
            if (cmpStart !== 0) return cmpStart
            return (Number(b.id) || 0) - (Number(a.id) || 0)
        })
})

const activeRangeSummaryText = computed(() => {
    const { start: s, end: e } = normalizedDateRange.value
    if (!s && !e) return '區間：全部紀錄'
    if (s && e) return `區間：${s} ～ ${e}`
    if (s) return `區間：${s} 起`
    return `區間：至 ${e} 止`
})

const historyCategoryStatsText = computed(() => {
    const counts = {
        prep: 0,
        open: 0,
        ship: 0,
        bake: 0
    }
    for (const item of filteredHistoryItems.value) {
        if (matchCategoryFilter(item.name, 'prep')) counts.prep += 1
        else if (matchCategoryFilter(item.name, 'open')) counts.open += 1
        else if (matchCategoryFilter(item.name, 'ship')) counts.ship += 1
        else if (matchCategoryFilter(item.name, 'bake')) counts.bake += 1
    }
    const parts = []
    if (counts.open) parts.push(`開團 ${counts.open}`)
    if (counts.prep) parts.push(`備料 ${counts.prep}`)
    if (counts.bake) parts.push(`烘烤 ${counts.bake}`)
    if (counts.ship) parts.push(`出貨 ${counts.ship}`)
    return parts.join(' · ')
})

const activeFilterConditionLabel = computed(() => {
    const parts = []
    const catObj = categoryFilterOptions.find((c) => c.key === historyCategory.value)
    if (catObj && catObj.key !== 'all') parts.push(catObj.label)
    if (historyKeyword.value) parts.push(`關鍵字「${historyKeyword.value}」`)
    parts.push(activeRangeSummaryText.value.replace(/^區間：/, ''))
    return parts.join('、')
})

const jumpToScheduleDate = async (item) => {
    if (!item?.start) return
    selectedDate.value = item.start
    highlightedEventId.value = String(item.id)
    viewMode.value = 'month'

    await nextTick()
    initCalendar()
    refreshCalendarEvents()
    calendarInstance?.gotoDate(item.start)
    updatePeriodTitle()
}

const reuseScheduleItem = async (item) => {
    if (!item) return
    const todayStr = toLocalDateStr(new Date())
    await openCreateModal(todayStr, todayStr, {
        name: item.name || '',
        content: item.content || ''
    })
}

const getDb = () => window.db

const saveSchedulesToDb = async () => {
    if (isSaving.value) return false
    const db = getDb()
    if (!db) {
        await Swal.fire({
            icon: 'error',
            title: '資料庫尚未連線',
            text: '目前找不到 Firebase 連線實例，請重新整理頁面後再試一次。',
            confirmButtonColor: '#0f172a'
        })
        return false
    }

    isSaving.value = true
    try {
        await db.ref(`users/${activeUid.value}/schedules`).set(JSON.stringify(schedulesPayload.value))
        return true
    } catch (err) {
        console.error('儲存行程失敗：', err)
        await Swal.fire({
            icon: 'error',
            title: '儲存失敗',
            text: '網路或權限異常，行程尚未同步到雲端，請稍後再試。',
            confirmButtonColor: '#dc2626'
        })
        return false
    } finally {
        isSaving.value = false
    }
}

const getNextId = () => {
    return (schedulesPayload.value.data || []).reduce((max, r) => Math.max(max, Number(r.id) || 0), 0) + 1
}

const parseNameAndContent = (rawName, rawContent = '') => {
    const trimmedName = String(rawName || '').trim()
    const trimmedContent = String(rawContent || '').trim()
    if (!trimmedContent && /[:：]/.test(trimmedName)) {
        const [head, ...rest] = trimmedName.split(/[:：]/)
        return {
            name: head.trim() || '行程',
            content: rest.join('：').trim()
        }
    }
    return {
        name: trimmedName || '行程',
        content: trimmedContent
    }
}

const buildQuickCategoryHtml = (inputId) => {
    const buttons = QUICK_CATEGORY_NAMES.map(
        (catName) => `<button type="button" class="swal-quick-cat-btn" data-target-input="${escapeHtml(inputId)}" data-cat-value="${escapeHtml(catName)}">${escapeHtml(catName)}</button>`
    ).join('')

    return `<div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:6px;">${buttons}</div>`
}

const bindQuickCategoryClicks = (popupEl) => {
    if (!popupEl) return
    const btns = popupEl.querySelectorAll('.swal-quick-cat-btn')
    btns.forEach((btn) => {
        btn.addEventListener('click', () => {
            const targetId = btn.getAttribute('data-target-input')
            const val = btn.getAttribute('data-cat-value') || ''
            const inputEl = targetId ? document.getElementById(targetId) : null
            if (inputEl) {
                inputEl.value = val
                inputEl.focus()
            }
        })
    })
}

const mapEvents = (raw) => {
    if (!raw) {
        schedulesPayload.value = { data: [] }
        return []
    }
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
    const list = Array.isArray(parsed.data) ? parsed.data : []
    schedulesPayload.value = { data: list }

    return list.map((item) => {
        const start = item.start
        const inclusiveEnd = item.end || item.start
        // FullCalendar all-day 事件的 end 為 exclusive，需 +1 天才能正確跨到 end 當日
        const fcEnd = inclusiveEnd ? addDaysToDateStr(inclusiveEnd, 1) : undefined
        return {
            id: String(item.id),
            title: item.content ? `${item.name || '行程'}：${item.content}` : (item.name || '行程'),
            start,
            end: fcEnd,
            allDay: true,
            backgroundColor: getCategoryColor(item.name),
            borderColor: getCategoryColor(item.name),
            extendedProps: {
                rawItem: item
            }
        }
    })
}

const refreshCalendarEvents = () => {
    if (!calendarInstance) return
    const events = mapEvents(JSON.stringify(schedulesPayload.value))
    calendarInstance.removeAllEvents()
    events.forEach((ev) => calendarInstance.addEvent(ev))
    calendarInstance.render()
}

// ==================== 新增 / 編輯 / 刪除 互動彈窗 ====================
const openCreateModal = async (defaultStart = '', defaultEnd = '', initialValues = {}) => {
    const startVal = defaultStart || selectedDate.value || toLocalDateStr(new Date())
    const endVal = defaultEnd || startVal
    const initName = initialValues.name || ''
    const initContent = initialValues.content || ''

    const { value: formValues } = await Swal.fire({
        title: '新增行程',
        html: `
            <div style="text-align:left; display:flex; flex-direction:column; gap:10px; font-size:14px;">
                <div>
                    <label style="display:block; font-weight:700; margin-bottom:4px; color:#334155;">行程類別 / 名稱</label>
                    <input id="swal-sch-name" class="swal2-input" value="${escapeHtml(initName)}" style="margin:0; width:100%; box-sizing:border-box; height:40px; font-size:14px;" placeholder="例如：備料、開團、出貨">
                    ${buildQuickCategoryHtml('swal-sch-name')}
                </div>
                <div>
                    <label style="display:block; font-weight:700; margin-bottom:4px; color:#334155;">行程內容</label>
                    <input id="swal-sch-content" class="swal2-input" value="${escapeHtml(initContent)}" style="margin:0; width:100%; box-sizing:border-box; height:40px; font-size:14px;" placeholder="例如：買高粉與奶油、吐司預購">
                </div>
                <div style="display:flex; gap:8px;">
                    <div style="flex:1;">
                        <label style="display:block; font-weight:700; margin-bottom:4px; color:#334155;">開始日期</label>
                        <input id="swal-sch-start" type="date" value="${escapeHtml(startVal)}" class="swal2-input" style="margin:0; width:100%; box-sizing:border-box; height:40px; font-size:13px;">
                    </div>
                    <div style="flex:1;">
                        <label style="display:block; font-weight:700; margin-bottom:4px; color:#334155;">結束日期</label>
                        <input id="swal-sch-end" type="date" value="${escapeHtml(endVal)}" class="swal2-input" style="margin:0; width:100%; box-sizing:border-box; height:40px; font-size:13px;">
                    </div>
                </div>
            </div>
        `,
        didOpen: (popup) => {
            bindQuickCategoryClicks(popup)
        },
        showCancelButton: true,
        confirmButtonText: '儲存行程',
        cancelButtonText: '取消',
        confirmButtonColor: '#16a34a',
        focusConfirm: false,
        preConfirm: () => {
            const rawName = document.getElementById('swal-sch-name')?.value || ''
            const rawContent = document.getElementById('swal-sch-content')?.value || ''
            const sDate = document.getElementById('swal-sch-start')?.value || startVal
            const eDate = document.getElementById('swal-sch-end')?.value || sDate

            if (!rawName.trim() && !rawContent.trim()) {
                Swal.showValidationMessage('請至少輸入行程名稱或內容')
                return false
            }

            const parsed = parseNameAndContent(rawName, rawContent)
            return {
                name: parsed.name,
                content: parsed.content,
                start: sDate,
                end: eDate < sDate ? sDate : eDate
            }
        }
    })

    if (!formValues) return

    const newItem = {
        id: getNextId(),
        name: formValues.name,
        content: formValues.content,
        start: formValues.start,
        end: formValues.end
    }

    schedulesPayload.value.data.push(newItem)
    const saved = await saveSchedulesToDb()
    if (!saved) {
        schedulesPayload.value.data = schedulesPayload.value.data.filter((r) => r.id !== newItem.id)
        return
    }

    selectedDate.value = formValues.start
    highlightedEventId.value = String(newItem.id)
    if (viewMode.value !== 'history') {
        refreshCalendarEvents()
    }
}

const openEditModal = async (item) => {
    if (!item) return

    const { value: formValues } = await Swal.fire({
        title: '編輯行程',
        html: `
            <div style="text-align:left; display:flex; flex-direction:column; gap:10px; font-size:14px;">
                <div>
                    <label style="display:block; font-weight:700; margin-bottom:4px; color:#334155;">行程類別 / 名稱</label>
                    <input id="swal-edit-name" class="swal2-input" value="${escapeHtml(item.name || '')}" style="margin:0; width:100%; box-sizing:border-box; height:40px; font-size:14px;">
                    ${buildQuickCategoryHtml('swal-edit-name')}
                </div>
                <div>
                    <label style="display:block; font-weight:700; margin-bottom:4px; color:#334155;">行程內容</label>
                    <input id="swal-edit-content" class="swal2-input" value="${escapeHtml(item.content || '')}" style="margin:0; width:100%; box-sizing:border-box; height:40px; font-size:14px;">
                </div>
                <div style="display:flex; gap:8px;">
                    <div style="flex:1;">
                        <label style="display:block; font-weight:700; margin-bottom:4px; color:#334155;">開始日期</label>
                        <input id="swal-edit-start" type="date" value="${escapeHtml(item.start || '')}" class="swal2-input" style="margin:0; width:100%; box-sizing:border-box; height:40px; font-size:13px;">
                    </div>
                    <div style="flex:1;">
                        <label style="display:block; font-weight:700; margin-bottom:4px; color:#334155;">結束日期</label>
                        <input id="swal-edit-end" type="date" value="${escapeHtml(item.end || item.start || '')}" class="swal2-input" style="margin:0; width:100%; box-sizing:border-box; height:40px; font-size:13px;">
                    </div>
                </div>
            </div>
        `,
        didOpen: (popup) => {
            bindQuickCategoryClicks(popup)
        },
        showCancelButton: true,
        confirmButtonText: '更新行程',
        cancelButtonText: '取消',
        confirmButtonColor: '#2563eb',
        preConfirm: () => {
            const rawName = document.getElementById('swal-edit-name')?.value || ''
            const rawContent = document.getElementById('swal-edit-content')?.value || ''
            const sDate = document.getElementById('swal-edit-start')?.value || item.start
            const eDate = document.getElementById('swal-edit-end')?.value || sDate

            if (!rawName.trim() && !rawContent.trim()) {
                Swal.showValidationMessage('請至少輸入行程名稱或內容')
                return false
            }

            const parsed = parseNameAndContent(rawName, rawContent)
            return {
                name: parsed.name,
                content: parsed.content,
                start: sDate,
                end: eDate < sDate ? sDate : eDate
            }
        }
    })

    if (!formValues) return

    const target = schedulesPayload.value.data.find((r) => Number(r.id) === Number(item.id))
    if (!target) return

    const prevSnapshot = {
        name: target.name,
        content: target.content,
        start: target.start,
        end: target.end
    }

    target.name = formValues.name
    target.content = formValues.content
    target.start = formValues.start
    target.end = formValues.end

    const saved = await saveSchedulesToDb()
    if (!saved) {
        Object.assign(target, prevSnapshot)
        return
    }

    selectedDate.value = formValues.start
    highlightedEventId.value = String(target.id)
    if (viewMode.value !== 'history') {
        refreshCalendarEvents()
    }
}

const deleteScheduleItem = async (item) => {
    if (!item) return
    const res = await Swal.fire({
        icon: 'warning',
        title: '確定刪除這筆行程？',
        text: `${item.name || '行程'}：${item.content || ''}`,
        showCancelButton: true,
        confirmButtonText: '確定刪除',
        cancelButtonText: '取消',
        confirmButtonColor: '#dc2626',
        reverseButtons: true
    })

    if (!res.isConfirmed) return

    const prevList = [...schedulesPayload.value.data]
    schedulesPayload.value.data = schedulesPayload.value.data.filter(
        (r) => Number(r.id) !== Number(item.id)
    )

    const saved = await saveSchedulesToDb()
    if (!saved) {
        schedulesPayload.value.data = prevList
        return
    }

    if (viewMode.value !== 'history') {
        refreshCalendarEvents()
    }
}

// ==================== 日曆導覽與視圖切換 ====================
const updatePeriodTitle = () => {
    if (!calendarInstance?.view) return
    currentPeriodTitle.value = calendarInstance.view.title
}

const goPrev = () => {
    calendarInstance?.prev()
    updatePeriodTitle()
}

const goNext = () => {
    calendarInstance?.next()
    updatePeriodTitle()
}

const goToday = () => {
    calendarInstance?.today()
    selectedDate.value = toLocalDateStr(new Date())
    updatePeriodTitle()
    calendarInstance?.render()
}

const changeViewMode = async (modeKey) => {
    if (modeKey === 'history') {
        viewMode.value = 'history'
        if (calendarInstance) {
            calendarInstance.destroy()
            calendarInstance = null
        }
        return
    }

    const wasHistory = viewMode.value === 'history'
    viewMode.value = modeKey === 'dayGridWeek' ? 'week' : 'month'

    if (wasHistory) {
        await nextTick()
        initCalendar()
        refreshCalendarEvents()
    } else {
        calendarInstance?.changeView(modeKey)
        updatePeriodTitle()
    }
}

const initCalendar = () => {
    if (!calendarEl.value) return
    if (calendarInstance) {
        calendarInstance.destroy()
        calendarInstance = null
    }

    calendarInstance = new Calendar(calendarEl.value, {
        plugins: [dayGridPlugin, interactionPlugin],
        initialView: viewMode.value === 'week' ? 'dayGridWeek' : 'dayGridMonth',
        locale: zhLocale,
        headerToolbar: false,
        height: 'auto',
        editable: true,
        selectable: true,
        selectMirror: true,
        dayMaxEvents: 2,
        fixedWeekCount: false,
        datesSet: () => {
            updatePeriodTitle()
        },
        dayCellClassNames: (arg) => {
            const cellDate = toLocalDateStr(arg.date)
            return cellDate === selectedDate.value ? ['is-selected-day'] : []
        },
        dateClick: async (info) => {
            const clickedDate = info.dateStr
            const wasAlreadySelected = selectedDate.value === clickedDate
            selectedDate.value = clickedDate
            highlightedEventId.value = ''
            calendarInstance?.render()

            // 手機操作更直覺：先點日期看下方行程，再次點同一天或按「＋ 新增」才跳出新增視窗
            if (wasAlreadySelected) {
                await openCreateModal(clickedDate, clickedDate)
            }
        },
        select: async (info) => {
            const startStr = info.startStr
            // FullCalendar select 的 endStr 為 exclusive，轉回 inclusive 結束日
            const inclusiveEnd = info.endStr ? addDaysToDateStr(info.endStr, -1) : startStr
            const finalEnd = inclusiveEnd < startStr ? startStr : inclusiveEnd
            calendarInstance?.unselect()
            selectedDate.value = startStr
            calendarInstance?.render()

            if (finalEnd > startStr) {
                await openCreateModal(startStr, finalEnd)
            }
        },
        eventClick: (info) => {
            info.jsEvent.preventDefault()
            const targetId = String(info.event.id)
            highlightedEventId.value = targetId
            if (info.event.start) {
                selectedDate.value = toLocalDateStr(info.event.start)
            }
            calendarInstance?.render()
        },
        eventDrop: async (info) => {
            const targetId = Number(info.event.id)
            const row = schedulesPayload.value.data.find((r) => Number(r.id) === targetId)
            if (row) {
                const prevStart = row.start
                const prevEnd = row.end
                const newStart = info.event.startStr
                const newEnd = info.event.endStr
                    ? addDaysToDateStr(info.event.endStr, -1)
                    : newStart
                row.start = newStart
                row.end = newEnd < newStart ? newStart : newEnd

                const saved = await saveSchedulesToDb()
                if (!saved) {
                    row.start = prevStart
                    row.end = prevEnd
                    info.revert()
                    return
                }

                selectedDate.value = newStart
                highlightedEventId.value = String(targetId)
            }
        }
    })

    calendarInstance.render()
    updatePeriodTitle()
}

const bindScheduleListener = () => {
    const db = getDb()
    if (dbRef) {
        dbRef.off()
        dbRef = null
    }
    if (!db) return

    dbRef = db.ref(`users/${activeUid.value}/schedules`)
    dbRef.on('value', (snap) => {
        const events = mapEvents(snap.val())
        if (calendarInstance) {
            calendarInstance.removeAllEvents()
            events.forEach((ev) => calendarInstance.addEvent(ev))
            calendarInstance.render()
        }
    })
}

watch(activeUid, () => {
    bindScheduleListener()
})

onMounted(() => {
    initCalendar()
    bindScheduleListener()
})

onBeforeUnmount(() => {
    if (dbRef) dbRef.off()
    if (calendarInstance) {
        calendarInstance.destroy()
        calendarInstance = null
    }
})
</script>

<style scoped>
.schedule-page {
    max-width: 600px;
    margin: 0 auto;
    padding: 6px;
    font-family: system-ui, -apple-system, sans-serif;
    background-color: #f8fafc;
    box-sizing: border-box;
}

/* 頂部整合列 */
.schedule-topbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 2px 2px 6px;
}

.title-group {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-width: 0;
}

.page-title {
    margin: 0;
    font-size: 1rem;
    font-weight: 800;
    color: #0f172a;
    white-space: nowrap;
}

.hint {
    font-size: 0.72rem;
    color: #64748b;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.topbar-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
}

.view-switcher {
    display: flex;
    background: #e2e8f0;
    padding: 2px;
    border-radius: 8px;
    gap: 2px;
}

.switch-btn {
    border: none;
    background: transparent;
    padding: 4px 8px;
    border-radius: 6px;
    font-size: 0.76rem;
    font-weight: 700;
    color: #475569;
    cursor: pointer;
    white-space: nowrap;
}

.switch-btn.active {
    background: #ffffff;
    color: #0f172a;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.btn-add-schedule {
    background: #16a34a;
    color: #ffffff;
    border: none;
    height: 28px;
    padding: 0 10px;
    border-radius: 8px;
    font-size: 0.78rem;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
}

.btn-add-schedule:hover {
    background: #15803d;
}

/* 日曆月份 / 週期導覽列 */
.calendar-nav-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 5px 8px;
    margin-bottom: 6px;
}

.nav-btn {
    width: 30px;
    height: 30px;
    border-radius: 8px;
    border: 1px solid #cbd5e1;
    background: #f8fafc;
    color: #334155;
    font-size: 1.1rem;
    font-weight: 700;
    line-height: 1;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
}

.nav-center {
    display: flex;
    align-items: center;
    gap: 8px;
}

.current-period-title {
    font-size: 0.9rem;
    font-weight: 800;
    color: #0f172a;
}

.btn-today-pill {
    border: 1px solid #bbf7d0;
    background: #f0fdf4;
    color: #15803d;
    font-size: 0.72rem;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 999px;
    cursor: pointer;
}

/* 日曆卡片與行動端擠壓修正 */
.calendar-card {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 6px;
    margin-bottom: 8px;
    overflow: hidden;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

:deep(.fc .fc-col-header-cell-cushion) {
    font-size: 0.75rem;
    padding: 3px 0;
    color: #64748b;
    text-decoration: none;
}

:deep(.fc .fc-daygrid-day-number) {
    font-size: 0.78rem;
    font-weight: 700;
    padding: 2px 4px;
    color: #1e293b;
    text-decoration: none;
}

:deep(.fc .fc-daygrid-day-frame) {
    min-height: 44px;
    cursor: pointer;
}

:deep(.fc .fc-daygrid-day.is-selected-day .fc-daygrid-day-frame) {
    background-color: #f0fdf4;
    outline: 2px solid #16a34a;
    outline-offset: -2px;
    border-radius: 6px;
}

:deep(.fc .fc-daygrid-day.fc-day-today) {
    background-color: #fffbeb;
}

:deep(.fc .fc-daygrid-event) {
    font-size: 0.7rem;
    border-radius: 4px;
    padding: 0 3px;
    margin: 1px 1px 0;
    line-height: 1.35;
}

/* 手機窄螢幕下避免事件長標題撐爆格子 */
@media (max-width: 420px) {
    :deep(.fc .fc-daygrid-event-harness) {
        overflow: hidden;
    }

    :deep(.fc .fc-event-title) {
        font-size: 0.66rem;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
}

/* 歷史查詢篩選卡片 */
.history-filter-card {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 10px 12px;
    margin-bottom: 8px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.filter-chip-row {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
}

.filter-chip {
    border: 1px solid #cbd5e1;
    background: #f8fafc;
    color: #475569;
    border-radius: 999px;
    padding: 3px 9px;
    font-size: 0.75rem;
    font-weight: 700;
    cursor: pointer;
}

.filter-chip.active {
    background: #0f172a;
    border-color: #0f172a;
    color: #ffffff;
}

.search-input-wrap {
    position: relative;
    display: flex;
    align-items: center;
}

.history-search-input {
    width: 100%;
    box-sizing: border-box;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    padding: 7px 30px 7px 10px;
    font-size: 0.84rem;
    color: #0f172a;
    background: #ffffff;
}

.btn-clear-text {
    position: absolute;
    right: 6px;
    border: none;
    background: #e2e8f0;
    color: #475569;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    font-size: 0.72rem;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
}

.range-quick-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 6px;
}

.range-pills {
    display: flex;
    gap: 5px;
    flex-wrap: wrap;
}

.range-pill {
    border: 1px solid #bbf7d0;
    background: #f0fdf4;
    color: #15803d;
    border-radius: 6px;
    padding: 3px 8px;
    font-size: 0.74rem;
    font-weight: 700;
    cursor: pointer;
}

.range-pill.active {
    background: #16a34a;
    border-color: #16a34a;
    color: #ffffff;
}

.btn-reset-filter {
    border: 1px solid #cbd5e1;
    background: #ffffff;
    color: #475569;
    border-radius: 6px;
    padding: 3px 8px;
    font-size: 0.74rem;
    font-weight: 700;
    cursor: pointer;
    flex-shrink: 0;
}

.date-range-inputs {
    display: flex;
    gap: 8px;
}

.date-field {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.date-label {
    font-size: 0.72rem;
    font-weight: 700;
    color: #64748b;
}

.history-date-input {
    width: 100%;
    box-sizing: border-box;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    padding: 5px 8px;
    font-size: 0.78rem;
    color: #1e293b;
    background: #ffffff;
}

.history-summary-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    padding-top: 4px;
    border-top: 1px dashed #e2e8f0;
    font-size: 0.72rem;
    color: #64748b;
}

.history-range-note {
    font-weight: 700;
}

.history-cat-stats {
    font-weight: 700;
    color: #334155;
}

.history-result-title {
    font-size: 0.88rem;
    font-weight: 800;
    color: #0f172a;
}

.history-date-tag {
    font-size: 0.74rem;
    font-weight: 800;
    color: #0f172a;
    background: #e2e8f0;
    padding: 1px 7px;
    border-radius: 6px;
}

/* 選中日期行程清單區 */
.agenda-card {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 10px 12px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.agenda-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-bottom: 8px;
    margin-bottom: 8px;
    border-bottom: 1px solid #f1f5f9;
}

.agenda-date-wrap {
    display: flex;
    align-items: center;
    gap: 6px;
}

.agenda-date-badge {
    background: #0f172a;
    color: #ffffff;
    font-size: 0.82rem;
    font-weight: 800;
    padding: 2px 8px;
    border-radius: 6px;
}

.agenda-weekday {
    font-size: 0.82rem;
    font-weight: 700;
    color: #475569;
}

.agenda-count {
    font-size: 0.74rem;
    font-weight: 700;
    color: #15803d;
    background: #dcfce7;
    padding: 2px 8px;
    border-radius: 999px;
}

.agenda-empty {
    text-align: center;
    padding: 16px 8px;
    color: #64748b;
    font-size: 0.85rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
}

.agenda-empty p {
    margin: 0;
}

.btn-empty-add {
    border: 1px dashed #86efac;
    background: #f0fdf4;
    color: #15803d;
    font-size: 0.8rem;
    font-weight: 700;
    padding: 5px 12px;
    border-radius: 8px;
    cursor: pointer;
}

.agenda-list {
    display: flex;
    flex-direction: column;
    gap: 7px;
}

.agenda-item {
    display: flex;
    align-items: stretch;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    overflow: hidden;
    transition: border-color 0.15s ease, background-color 0.15s ease;
}

.agenda-item.is-highlighted {
    border-color: #16a34a;
    background: #f0fdf4;
}

.agenda-bar {
    width: 4px;
    flex-shrink: 0;
}

.agenda-info {
    flex: 1;
    min-width: 0;
    padding: 8px 10px;
    display: flex;
    flex-direction: column;
    gap: 3px;
}

.agenda-title-row {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
}

.category-chip {
    font-size: 0.72rem;
    font-weight: 700;
    padding: 1px 7px;
    border-radius: 999px;
    border: 1px solid transparent;
}

.agenda-span-text {
    font-size: 0.72rem;
    color: #64748b;
    font-weight: 600;
}

.agenda-content-text {
    font-size: 0.88rem;
    font-weight: 700;
    color: #0f172a;
    word-break: break-word;
}

.agenda-actions {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 4px;
    padding: 6px 8px;
    border-left: 1px solid #e2e8f0;
    background: #ffffff;
}

.btn-item-edit,
.btn-item-del,
.btn-item-locate,
.btn-item-reuse {
    border: none;
    border-radius: 6px;
    padding: 4px 8px;
    font-size: 0.74rem;
    font-weight: 700;
    cursor: pointer;
}

.btn-item-edit:disabled,
.btn-item-del:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

.btn-item-edit,
.btn-item-locate {
    background: #eff6ff;
    color: #1d4ed8;
}

.btn-item-del {
    background: #fee2e2;
    color: #dc2626;
}

.btn-item-reuse {
    background: #f0fdf4;
    color: #15803d;
}
</style>

<style>
.swal2-container {
    z-index: 2000 !important;
}

.swal-quick-cat-btn {
    border: 1px solid #cbd5e1;
    background: #f8fafc;
    color: #334155;
    border-radius: 999px;
    padding: 2px 9px;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
}

.swal-quick-cat-btn:hover {
    background: #e2e8f0;
}
</style>
<template>
    <div class="history-panel-root">
        <div v-if="historyLoading" class="history-loading-box">
            <div class="spinner-ring"></div>
            <p class="history-loading-text">正在查詢歷史紀錄，請稍候...</p>
        </div>

        <template v-else>
            <div v-if="historyResultTitle" class="history-summary-header">
                <div class="history-summary-left">
                    <strong>{{ historyResultTitle }}</strong>
                    <span class="text-muted text-xs" v-if="historyResultSubtitle">{{ historyResultSubtitle }}</span>
                </div>
                <span v-if="historyStatsSummary" class="history-stats-pill">
                    {{ historyStatsSummary }}
                </span>
            </div>

            <!-- 少於 3 筆：卡片明細 -->
            <div v-if="historyViewMode === 'table'" class="card-list">
                <div v-if="historyTableRows.length === 0" class="empty-state">
                    <p>目前條件（{{ activeHistoryConditionText }}）查無符合的歷史訂單資料</p>
                    <button type="button" class="btn-reset-history" @click="resetHistorySearchConditions">
                        重設查詢條件
                    </button>
                </div>

                <div v-for="hRow in historyTableRows" :key="hRow.ID" class="item-card-compact">
                    <div class="card-line-top">
                        <span class="status-pill status-closed">歷史開團</span>
                        <span class="total-highlight">總金額: ${{ Number(hRow.訂單金額總計 || 0).toLocaleString() }}</span>
                    </div>
                    <div class="card-line-title-row">
                        <h3 class="item-title flex-1">{{ hRow.名稱 }}</h3>
                        <div v-if="getHistoryRowImages(hRow).length > 0" class="card-thumb-strip">
                            <img
                                v-for="(imgUrl, idx) in getHistoryRowImages(hRow)"
                                :key="idx"
                                :src="imgUrl"
                                :alt="`${hRow.名稱} 圖片 ${idx + 1}`"
                                class="card-mini-thumb"
                                loading="lazy"
                            />
                        </div>
                    </div>
                    <div class="card-line-info">
                        <div class="single-item-info">
                            <span class="price-single">
                                售價: {{ hRow.售價 === '---' ? '多口味' : `$${hRow.售價}` }}
                            </span>
                            <span class="time-badge" v-if="hRow.開啟時間">
                                開團時間: {{ String(hRow.開啟時間).slice(0, 10) }}
                            </span>
                        </div>
                        <div v-if="hRow.售價 === '---'" class="flavor-inline-list mt-1">
                            <span
                                v-for="flv in getHistoryRowFlavors(hRow.ID)"
                                :key="flv.口味"
                                class="flavor-mini-tag"
                            >
                                {{ flv.口味 }} <b class="text-emerald">${{ flv.價格 }}</b>
                                <span v-if="Number(flv.限量) > 0" class="text-muted"> (限{{ flv.限量 }})</span>
                            </span>
                        </div>
                    </div>
                    <div class="card-line-footer">
                        <button
                            class="action-btn btn-view-half"
                            @click="$emit('view-order', { ...hRow, search: 'Y' })"
                        >
                            👁️ 檢視訂單明細
                        </button>
                        <button
                            class="action-btn btn-reopen-half"
                            @click="$emit('reopen', hRow, getHistoryRowFlavors(hRow.ID))"
                        >
                            🔁 再以此設定開團
                        </button>
                    </div>
                </div>
            </div>

            <!-- 3 筆以上或人員統計：手機友善合併統計卡 -->
            <div v-else-if="historyViewMode === 'chart'" class="history-charts-wrapper">
                <div class="box-panel" v-if="historyChartSeries.length > 0">
                    <div class="chart-header-bar">
                        <h4 class="chart-section-title">
                            {{ searchSubTab === 'prd' ? '📊 歷次開團金額與售價比較' : '📊 購買金額明細' }}
                        </h4>
                        <span v-if="historyAvgAmountText" class="avg-badge">
                            {{ historyAvgAmountText }}
                        </span>
                    </div>

                    <div class="stat-cards-list">
                        <div
                            v-for="(bar, idx) in historyChartSeries"
                            :key="idx"
                            class="stat-item-card"
                            :class="{ 'is-peak': bar.isPeak }"
                        >
                            <div class="stat-top-row">
                                <div class="stat-title-group">
                                    <span class="stat-date-title">{{ bar.label }}</span>
                                    <span v-if="bar.isPeak" class="peak-pill">最高</span>
                                </div>
                                <b class="stat-amount-val">{{ bar.displayValue }}</b>
                            </div>

                            <div class="chart-bar-track">
                                <div
                                    class="chart-bar-fill"
                                    :style="{ width: Math.max(bar.percent, 4) + '%', backgroundColor: bar.color }"
                                ></div>
                            </div>

                            <div v-if="bar.pricesText || bar.sourceRow" class="stat-bottom-row">
                                <span v-if="bar.pricesText" class="stat-price-tag">
                                    💰 {{ bar.pricesText }}
                                </span>
                                <button
                                    v-if="bar.sourceRow"
                                    type="button"
                                    class="btn-reopen-mini"
                                    @click="$emit('reopen', bar.sourceRow, getHistoryRowFlavors(bar.sourceRow.ID))"
                                >
                                    🔁 以此開團
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div v-else class="empty-state">
                <p>請點擊右上角「🔍 條件查詢」篩選 2 個月以前之歷史備份紀錄</p>
            </div>
        </template>

        <!-- 歷史訂單查詢彈窗 -->
        <div v-if="showSearchModal" class="modal-backdrop" @click.self="closeSearchModal">
            <div class="bottom-sheet-modal tall-sheet">
                <div class="sheet-handle-bar"></div>
                <div class="modal-header">
                    <h3>歷史訂單查詢</h3>
                    <button class="btn-close" @click="closeSearchModal">✕</button>
                </div>

                <div class="sub-tabs-bar">
                    <button
                        :class="['sub-tab-btn', { active: searchSubTab === 'prd' }]"
                        @click="searchSubTab = 'prd'"
                    >
                        訂單查詢
                    </button>
                    <button
                        :class="['sub-tab-btn', { active: searchSubTab === 'emp' }]"
                        @click="searchSubTab = 'emp'"
                    >
                        人員購買紀錄
                    </button>
                </div>

                <div v-if="searchSubTab === 'prd'" class="modal-body form-body">
                    <div class="archive-notice-bar">
                        ℹ️ 歷史備份表僅收錄 <b>2 個月以前</b>（{{ archiveCutoffStr }} 前）之紀錄，近兩個月資料請於「品項列表」查看。
                    </div>

                    <div class="form-group">
                        <div class="label-with-radios">
                            <label><span class="text-danger">*</span> 選擇品項</label>
                            <button type="button" class="btn-copy-small" @click="reloadHistoryCache" :disabled="historyLoading">
                                🔄 同步資料
                            </button>
                        </div>
                        <select v-model="searchForm.selectedPrd" class="form-select w-100">
                            <option value="" disabled>請選擇品項</option>
                            <option v-for="p in searchPrdOptions" :key="p.name" :value="p.name">
                                {{ p.name }} ({{ p.typeLabel }} / 共 {{ p.count }} 次)
                            </option>
                        </select>
                    </div>

                    <div v-if="selectedSearchPrdCount >= 3" class="form-group">
                        <div class="label-with-radios">
                            <label><span class="text-danger">*</span> 日期範圍 <span class="hint-text">(最多 6 個月，限 2 個月前)</span></label>
                            <div class="history-preset-pills">
                                <button
                                    v-for="preset in historyRangePresets"
                                    :key="preset.key"
                                    type="button"
                                    :class="['history-preset-btn', { active: searchForm.ordPreset === preset.key }]"
                                    @click="applyHistoryRangePreset('ord', preset.key)"
                                >
                                    {{ preset.label }}
                                </button>
                            </div>
                        </div>
                        <div class="form-row">
                            <div class="half">
                                <span class="sub-input-label">起始日期</span>
                                <input
                                    type="date"
                                    v-model="searchForm.ordInputStart"
                                    :max="archiveCutoffInputStr"
                                    class="form-input w-100"
                                />
                            </div>
                            <div class="half">
                                <span class="sub-input-label">結束日期</span>
                                <input
                                    type="date"
                                    v-model="searchForm.ordInputEnd"
                                    :max="archiveCutoffInputStr"
                                    class="form-input w-100"
                                />
                            </div>
                        </div>
                    </div>

                    <div class="modal-footer px-0">
                        <button class="btn-submit-item" @click="executeOrderSearch" :disabled="historyLoading">
                            {{ historyLoading ? '查詢中...' : '🔍 查詢品項紀錄' }}
                        </button>
                    </div>
                </div>

                <div v-else class="modal-body form-body">
                    <div class="archive-notice-bar">
                        ℹ️ 歷史備份表僅收錄 <b>2 個月以前</b>（{{ archiveCutoffStr }} 前）之紀錄，近兩個月資料請於「品項列表」查看。
                    </div>

                    <div class="form-group">
                        <div class="label-with-radios">
                            <label><span class="text-danger">*</span> 選擇人員</label>
                            <button type="button" class="btn-copy-small" @click="reloadHistoryCache" :disabled="historyLoading">
                                🔄 同步資料
                            </button>
                        </div>
                        <select v-model="searchForm.selectedEmp" class="form-select w-100">
                            <option value="" disabled>請選擇人員</option>
                            <option v-for="emp in searchEmpOptions" :key="emp" :value="emp">
                                {{ emp }}
                            </option>
                        </select>
                    </div>

                    <div class="form-group">
                        <div class="label-with-radios">
                            <label><span class="text-danger">*</span> 日期範圍 <span class="hint-text">(最多 3 個月，限 2 個月前)</span></label>
                            <div class="history-preset-pills">
                                <button
                                    v-for="preset in historyRangePresets.filter(p => p.key !== '6m' && p.key !== 'all')"
                                    :key="preset.key"
                                    type="button"
                                    :class="['history-preset-btn', { active: searchForm.prdPreset === preset.key }]"
                                    @click="applyHistoryRangePreset('prd', preset.key)"
                                >
                                    {{ preset.label }}
                                </button>
                            </div>
                        </div>
                        <div class="form-row">
                            <div class="half">
                                <span class="sub-input-label">起始日期</span>
                                <input
                                    type="date"
                                    v-model="searchForm.prdInputStart"
                                    :max="archiveCutoffInputStr"
                                    class="form-input w-100"
                                />
                            </div>
                            <div class="half">
                                <span class="sub-input-label">結束日期</span>
                                <input
                                    type="date"
                                    v-model="searchForm.prdInputEnd"
                                    :max="archiveCutoffInputStr"
                                    class="form-input w-100"
                                />
                            </div>
                        </div>
                    </div>

                    <div class="modal-footer px-0">
                        <button class="btn-submit-item" @click="executeEmpSearch" :disabled="historyLoading">
                            {{ historyLoading ? '查詢中...' : '🔍 查詢人員購買紀錄' }}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, reactive } from 'vue'
import { postGasData } from '../services/api.js'
import {
    showSwalSuccess,
    showSwalError,
    showSwalInfo,
    getMonthsAgoSlashStr
} from '../utils/itemHelpers.js'

const props = defineProps({
    userId: {
        type: String,
        default: ''
    },
    unifiedImagesByName: {
        type: Object,
        default: () => new Map()
    }
})

const emit = defineEmits(['view-order', 'reopen', 'loading-change', 'history-loaded'])

const historyLoading = ref(false)
const showSearchModal = ref(false)
const searchSubTab = ref('prd')
const historyViewMode = ref('empty')
const historyTableRows = ref([])
const historyResultTitle = ref('')
const historyResultSubtitle = ref('')
const historyStatsSummary = ref('')
const historyAvgAmountText = ref('')
const historyChartSeries = ref([])

const cachedSearchPrds = ref([])
const cachedSearchFlvs = ref([])
const cachedSearchEmps = ref([])

const toInputDate = (slashDate) => String(slashDate || '').replace(/\//g, '-')
const toSlashDate = (inputDate) => String(inputDate || '').replace(/-/g, '/')

const getArchiveCutoffStr = () => getMonthsAgoSlashStr(2)
const archiveCutoffStr = computed(() => getArchiveCutoffStr())
const archiveCutoffInputStr = computed(() => toInputDate(getArchiveCutoffStr()))

const normalizeArchiveDateRange = (startStr, endStr) => {
    const cutoff = getArchiveCutoffStr()
    let s = String(startStr || '').trim()
    let e = String(endStr || '').trim()
    if (e && e > cutoff) e = cutoff
    if (s && s > cutoff) s = cutoff
    if (s && e && s > e) {
        ;[s, e] = [e, s]
    }
    return { start: s, end: e }
}

const extractYear = (dateStr) => {
    const match = String(dateStr || '').trim().match(/^(\d{4})[-/]/)
    return match ? match[1] : ''
}

const isCrossYearRecords = (rows = []) => {
    const years = new Set(
        (Array.isArray(rows) ? rows : [])
            .map(r => extractYear(r?.開啟時間))
            .filter(Boolean)
    )
    return years.size > 1
}

const formatOpenDateLabel = (openTime, includeYear = false) => {
    const raw = String(openTime || '').trim()
    if (!raw) return '未註明日期 開團'
    const normalizedDate = raw.slice(0, 10).replace(/\//g, '-')
    if (includeYear) {
        return `${normalizedDate} 開團`
    }
    const mmdd = normalizedDate.length >= 10 ? normalizedDate.slice(5, 10) : normalizedDate
    return `${mmdd} 開團`
}

const historyRangePresets = [
    { key: '1m', label: '2~3個月前' },
    { key: '3m', label: '2~5個月前' },
    { key: '6m', label: '2~8個月前' },
    { key: 'all', label: '全部歷史' }
]

const searchForm = reactive({
    selectedPrd: '',
    ordPreset: '6m',
    ordInputStart: toInputDate(getMonthsAgoSlashStr(8)),
    ordInputEnd: toInputDate(getArchiveCutoffStr()),
    selectedEmp: '',
    prdPreset: '3m',
    prdInputStart: toInputDate(getMonthsAgoSlashStr(5)),
    prdInputEnd: toInputDate(getArchiveCutoffStr())
})

const applyHistoryRangePreset = (targetType, presetKey) => {
    const cutoff = getArchiveCutoffStr()
    let startSlash = getMonthsAgoSlashStr(5)

    if (presetKey === '1m') startSlash = getMonthsAgoSlashStr(3)
    else if (presetKey === '3m') startSlash = getMonthsAgoSlashStr(5)
    else if (presetKey === '6m') startSlash = getMonthsAgoSlashStr(8)
    else if (presetKey === 'all') startSlash = '2000/01/01'

    if (targetType === 'ord') {
        searchForm.ordPreset = presetKey
        searchForm.ordInputStart = toInputDate(startSlash)
        searchForm.ordInputEnd = toInputDate(cutoff)
    } else {
        searchForm.prdPreset = presetKey
        searchForm.prdInputStart = toInputDate(startSlash)
        searchForm.prdInputEnd = toInputDate(cutoff)
    }
}

const searchPrdOptions = computed(() => {
    const map = {}
    cachedSearchPrds.value.forEach(item => {
        if (!item.名稱) return
        if (!map[item.名稱]) {
            map[item.名稱] = {
                name: item.名稱,
                count: 0,
                hasSingle: false,
                hasMulti: false
            }
        }
        map[item.名稱].count++
        if (item.售價 === '---') {
            map[item.名稱].hasMulti = true
        } else {
            map[item.名稱].hasSingle = true
        }
    })
    return Object.values(map).map(p => ({
        ...p,
        typeLabel: p.hasSingle && p.hasMulti ? '單/多' : (p.hasMulti ? '多' : '單')
    }))
})

const selectedSearchPrdCount = computed(() => {
    const found = searchPrdOptions.value.find(p => p.name === searchForm.selectedPrd)
    return found ? found.count : 0
})

const searchEmpOptions = computed(() => {
    return [...new Set(cachedSearchEmps.value.map(item => item.姓名).filter(Boolean))]
})

const activeHistoryConditionText = computed(() => {
    if (searchSubTab.value === 'emp') {
        const { start, end } = normalizeArchiveDateRange(
            toSlashDate(searchForm.prdInputStart),
            toSlashDate(searchForm.prdInputEnd)
        )
        return `人員「${searchForm.selectedEmp || '未選'}」・${start} ~ ${end}`
    }
    const { start, end } = normalizeArchiveDateRange(
        toSlashDate(searchForm.ordInputStart),
        toSlashDate(searchForm.ordInputEnd)
    )
    const rangePart = selectedSearchPrdCount.value >= 3 ? `・${start} ~ ${end}` : ''
    return `品項「${searchForm.selectedPrd || '未選'}」${rangePart}`
})

const getHistoryFlavorRecords = (itemId) => {
    return cachedSearchFlvs.value.filter(flv => String(flv.品項ID || flv.ID) === String(itemId))
}

const getHistoryRowFlavors = (itemId) => {
    return getHistoryFlavorRecords(itemId).filter(
        flv => String(flv.口味 || '').trim() !== ''
    )
}

const ensureHistoryCacheLoaded = async () => {
    let prd = JSON.parse(localStorage.getItem('prd_list') || '[]')
    let flv = JSON.parse(localStorage.getItem('flv_list') || '[]')
    let emp = JSON.parse(localStorage.getItem('emp_list') || '[]')

    if (prd.length === 0 && flv.length === 0 && emp.length === 0) {
        try {
            historyLoading.value = true
            emit('loading-change', true)
            const res = await postGasData({ type: 'search', userId: props.userId })
            if (res && res[0] && res[0].status === 'success') {
                const pData = res[0].data || {}
                prd = pData['品項列表'] || []
                flv = pData['口味列表'] || []
                emp = pData['人員列表'] || []

                localStorage.setItem('prd_list', JSON.stringify(prd))
                localStorage.setItem('flv_list', JSON.stringify(flv))
                localStorage.setItem('emp_list', JSON.stringify(emp))
            }
        } catch (err) {
            console.error(err)
            await showSwalError('歷史資料載入失敗')
        } finally {
            historyLoading.value = false
            emit('loading-change', false)
        }
    }

    cachedSearchPrds.value = prd
    cachedSearchFlvs.value = flv
    cachedSearchEmps.value = emp
    emit('history-loaded', { items: prd, flavors: flv })
}

const openSearchModal = async () => {
    await ensureHistoryCacheLoaded()
    showSearchModal.value = true
}

const closeSearchModal = () => {
    showSearchModal.value = false
}

const reloadHistoryCache = async () => {
    localStorage.removeItem('prd_list')
    localStorage.removeItem('flv_list')
    localStorage.removeItem('emp_list')
    await ensureHistoryCacheLoaded()
    await showSwalSuccess('歷史快取資料已重新同步！')
}

const barColors = ['#0284c7', '#059669', '#d97706', '#dc2626', '#7c3aed', '#0d9488']

const executeOrderSearch = async () => {
    if (!searchForm.selectedPrd) {
        await showSwalInfo('請選擇要查詢的品項')
        return
    }

    const { start: normStart, end: normEnd } = normalizeArchiveDateRange(
        toSlashDate(searchForm.ordInputStart),
        toSlashDate(searchForm.ordInputEnd)
    )
    searchForm.ordInputStart = toInputDate(normStart)
    searchForm.ordInputEnd = toInputDate(normEnd)

    historyLoading.value = true
    emit('loading-change', true)
    try {
        const filtered = cachedSearchPrds.value.filter(prd => {
            if (prd.名稱 !== searchForm.selectedPrd) return false
            if (selectedSearchPrdCount.value >= 3 && prd.開啟時間) {
                const d = String(prd.開啟時間).substring(0, 10).replace(/-/g, '/')
                if (normStart && d < normStart) return false
                if (normEnd && d > normEnd) return false
            }
            return true
        })

        const sumAmount = filtered.reduce((acc, r) => acc + (Number(r.訂單金額總計) || 0), 0)
        historyResultTitle.value = `品項查詢：${searchForm.selectedPrd}`
        historyResultSubtitle.value =
            selectedSearchPrdCount.value >= 3
                ? `${normStart} ~ ${normEnd}`
                : `共 ${filtered.length} 筆歷史開團紀錄`
        historyStatsSummary.value = `${filtered.length} 次・累計 $${sumAmount.toLocaleString()}`

        if (filtered.length < 3) {
            historyTableRows.value = filtered
            historyAvgAmountText.value = ''
            historyViewMode.value = 'table'
            showSearchModal.value = false
            return
        }

        const sheetNames = filtered.map(prd => `${prd.ID}-${prd.名稱}`)
        const ids = filtered.map(prd => prd.ID)

        const res = await postGasData({
            type: 'chart',
            userId: props.userId,
            name: searchForm.selectedPrd,
            ids,
            sheets: sheetNames
        })

        if (!res || !res[0] || res[0].status !== 'success') {
            await showSwalError('載入統計資料失敗')
            return
        }

        const crossYear = isCrossYearRecords(filtered)
        const amounts = filtered.map(i => Number(i.訂單金額總計) || 0)
        const maxAmount = Math.max(...amounts, 1)
        const rawPeak = Math.max(...amounts)
        const avgAmount = Math.round(sumAmount / filtered.length)
        historyAvgAmountText.value = `單次平均 $${avgAmount.toLocaleString()}`

        const flvData = res[0].data?.flv || {}

        historyChartSeries.value = filtered.map((item, idx) => {
            const amt = Number(item.訂單金額總計) || 0
            let pricesText = ''

            if (item.售價 !== '---') {
                pricesText = item.售價 ? `單一價 $${item.售價}` : ''
            } else {
                const arr = flvData[item.ID] || []
                let txt = arr
                    .filter(a => String(a[2] || '').trim() !== '')
                    .map(a => `${a[2]} $${a[4]}`)
                    .join('、')

                if (!txt) {
                    const cachedFlvs = getHistoryRowFlavors(item.ID)
                    txt = cachedFlvs.map(f => `${f.口味} $${f.價格}`).join('、')
                }
                pricesText = txt || ''
            }

            return {
                label: formatOpenDateLabel(item.開啟時間, crossYear),
                displayValue: `$${amt.toLocaleString()}`,
                percent: Math.round((amt / maxAmount) * 100),
                color: barColors[idx % barColors.length],
                isPeak: rawPeak > 0 && amt === rawPeak,
                pricesText,
                sourceRow: item
            }
        })

        historyViewMode.value = 'chart'
        showSearchModal.value = false
    } catch (err) {
        console.error(err)
        await showSwalError('查詢統計異常')
    } finally {
        historyLoading.value = false
        emit('loading-change', false)
    }
}

const executeEmpSearch = async () => {
    if (!searchForm.selectedEmp) {
        await showSwalInfo('請選擇人員')
        return
    }

    const { start: normStart, end: normEnd } = normalizeArchiveDateRange(
        toSlashDate(searchForm.prdInputStart),
        toSlashDate(searchForm.prdInputEnd)
    )
    searchForm.prdInputStart = toInputDate(normStart)
    searchForm.prdInputEnd = toInputDate(normEnd)

    historyLoading.value = true
    emit('loading-change', true)
    try {
        const rangePrds = cachedSearchPrds.value.filter(prd => {
            if (!prd.開啟時間) return false
            const d = String(prd.開啟時間).substring(0, 10).replace(/-/g, '/')
            if (normStart && d < normStart) return false
            if (normEnd && d > normEnd) return false
            return true
        })

        const sheetNames = rangePrds.map(prd => `${prd.ID}-${prd.名稱}`)

        const res = await postGasData({
            type: 'chart',
            userId: props.userId,
            emp: searchForm.selectedEmp,
            sheets: sheetNames
        })

        if (!res || !res[0] || res[0].status !== 'success') {
            historyResultTitle.value = `人員購買紀錄：${searchForm.selectedEmp}`
            historyResultSubtitle.value = `${normStart} ~ ${normEnd}`
            historyStatsSummary.value = '0 筆'
            historyAvgAmountText.value = ''
            historyChartSeries.value = []
            historyViewMode.value = 'table'
            historyTableRows.value = []
            showSearchModal.value = false
            await showSwalInfo('查無購買紀錄', '該區間尚未有該人員購買紀錄！')
            return
        }

        const list = res[0].data || []
        const prices = list.map(r => Number(r.price) || 0)
        const maxPrice = Math.max(...prices, 1)
        const rawPeak = Math.max(...prices)
        const totalEmpPrice = prices.reduce((acc, p) => acc + p, 0)

        historyResultTitle.value = `人員購買紀錄：${searchForm.selectedEmp}`
        historyResultSubtitle.value = `${normStart} ~ ${normEnd}`
        historyStatsSummary.value = `${list.length} 筆・共 $${totalEmpPrice.toLocaleString()}`
        historyAvgAmountText.value = list.length > 0 ? `均價 $${Math.round(totalEmpPrice / list.length).toLocaleString()}` : ''
        historyChartSeries.value = list.map((r, idx) => {
            const p = Number(r.price) || 0
            return {
                label: `${r.item} (${r.nums} 份)`,
                displayValue: `$${p.toLocaleString()}`,
                percent: Math.round((p / maxPrice) * 100),
                color: barColors[idx % barColors.length],
                isPeak: rawPeak > 0 && p === rawPeak,
                pricesText: '',
                sourceRow: null
            }
        })

        historyViewMode.value = 'chart'
        showSearchModal.value = false
    } catch (err) {
        console.error(err)
        await showSwalError('查詢人員購買紀錄異常')
    } finally {
        historyLoading.value = false
        emit('loading-change', false)
    }
}

const resetHistorySearchConditions = async () => {
    if (searchSubTab.value === 'emp') {
        applyHistoryRangePreset('prd', '3m')
        if (searchForm.selectedEmp) await executeEmpSearch()
    } else {
        applyHistoryRangePreset('ord', '6m')
        if (searchForm.selectedPrd) await executeOrderSearch()
    }
}

//取得歷史卡片圖片（先查該筆口味圖，沒有再用名稱查跨表對照圖）
const CLOUDINARY_BASE_URL = 'https://res.cloudinary.com/dwavqm0sh/image/upload/'

const parseHistoryRawImages = (rawImgStr) => {
    if (!rawImgStr || String(rawImgStr).trim() === '') return []
    return String(rawImgStr)
        .split('|')
        .map(s => s.trim())
        .filter(Boolean)
        .map(filename => (filename.startsWith('http') ? filename : `${CLOUDINARY_BASE_URL}${filename}`))
}

const getHistoryRowImages = (hRow) => {
    const flvs = getHistoryFlavorRecords(hRow.ID)
    const rawImg = flvs
        .map(r => r.圖片)
        .find(img => img && String(img).trim() !== '' && String(img).trim() !== '---')

    if (rawImg) {
        const parsed = parseHistoryRawImages(rawImg)
        if (parsed.length > 0) return parsed
    }

    const nameKey = String(hRow.名稱 || '').trim()
    if (nameKey && props.unifiedImagesByName?.has(nameKey)) {
        return props.unifiedImagesByName.get(nameKey) || []
    }
    return []
}

defineExpose({
    ensureHistoryCacheLoaded,
    openSearchModal,
    reloadHistoryCache
})
</script>

<style scoped>
.history-panel-root {
    display: flex;
    flex-direction: column;
}

.history-loading-box {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 28px 16px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    margin-top: 4px;
}

.spinner-ring {
    width: 30px;
    height: 30px;
    border: 3px solid #e2e8f0;
    border-top-color: #16a34a;
    border-radius: 50%;
    animation: spinRing 0.8s linear infinite;
}

.history-loading-text {
    margin: 0;
    font-size: 0.86rem;
    font-weight: 600;
    color: #475569;
}

@keyframes spinRing {
    to { transform: rotate(360deg); }
}

.archive-notice-bar {
    background: #f0fdf4;
    border: 1px solid #bbf7d0;
    color: #166534;
    padding: 8px 10px;
    border-radius: 8px;
    font-size: 0.78rem;
    line-height: 1.4;
}

.history-summary-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    background: #ffffff;
    padding: 7px 10px;
    border-radius: 8px;
    border: 1px solid #e2e8f0;
    margin-bottom: 5px;
    font-size: 0.86rem;
    color: #0f172a;
}

.history-summary-left {
    display: flex;
    align-items: baseline;
    gap: 6px;
    flex-wrap: wrap;
}

.history-stats-pill {
    background: #ecfdf5;
    color: #047857;
    border: 1px solid #a7f3d0;
    font-size: 0.75rem;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 999px;
    white-space: nowrap;
}

.history-preset-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
}

.history-preset-btn {
    border: 1px solid #bbf7d0;
    background: #f0fdf4;
    color: #15803d;
    border-radius: 6px;
    padding: 2px 7px;
    font-size: 0.72rem;
    font-weight: 700;
    cursor: pointer;
}

.history-preset-btn.active {
    background: #16a34a;
    border-color: #16a34a;
    color: #ffffff;
}

.btn-reset-history {
    margin-top: 8px;
    border: 1px solid #86efac;
    background: #f0fdf4;
    color: #15803d;
    border-radius: 8px;
    padding: 5px 12px;
    font-size: 0.8rem;
    font-weight: 700;
    cursor: pointer;
}

.chart-header-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
}

.chart-section-title {
    margin: 0;
    font-size: 0.88rem;
    color: #1e293b;
}

.avg-badge {
    background: #eff6ff;
    color: #1d4ed8;
    border: 1px solid #bfdbfe;
    font-size: 0.72rem;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 999px;
    white-space: nowrap;
}

.stat-cards-list {
    display: flex;
    flex-direction: column;
    gap: 7px;
}

.stat-item-card {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 8px 10px;
    display: flex;
    flex-direction: column;
    gap: 5px;
}

.stat-item-card.is-peak {
    border-color: #86efac;
    background: #f0fdf4;
}

.stat-top-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
}

.stat-title-group {
    display: flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
}

.stat-date-title {
    font-size: 0.82rem;
    font-weight: 700;
    color: #1e293b;
}

.peak-pill {
    background: #16a34a;
    color: #ffffff;
    font-size: 0.66rem;
    font-weight: 700;
    padding: 1px 5px;
    border-radius: 4px;
    white-space: nowrap;
}

.stat-amount-val {
    font-size: 0.88rem;
    color: #0f172a;
    white-space: nowrap;
}

.chart-bar-track {
    width: 100%;
    height: 8px;
    background: #e2e8f0;
    border-radius: 999px;
    overflow: hidden;
}

.chart-bar-fill {
    height: 100%;
    border-radius: 999px;
    transition: width 0.3s ease;
}

.stat-bottom-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding-top: 2px;
}

.stat-price-tag {
    font-size: 0.76rem;
    font-weight: 600;
    color: #047857;
    line-height: 1.35;
    flex: 1;
    word-break: break-word;
}

.card-list { display: flex; flex-direction: column; gap: 4px; }
.item-card-compact {
    background: #ffffff;
    border-radius: 8px;
    padding: 6px 9px;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
    border: 1px solid #e2e8f0;
}
.card-line-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2px; }
.card-line-title-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 3px; }
.item-title { margin: 0; font-size: 0.96rem; color: #0f172a; font-weight: 700; word-break: break-all; line-height: 1.22; }
.total-highlight { font-size: 0.73rem; font-weight: 700; padding: 1px 5px; border-radius: 4px; color: #059669; background: #ecfdf5; }
.status-pill { padding: 1px 6px; border-radius: 6px; font-size: 0.7rem; font-weight: 600; }
.status-closed { background-color: #fee2e2; color: #991b1b; }
.card-line-info { margin-bottom: 3px; font-size: 0.78rem; }
.single-item-info { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; }
.price-single { font-weight: 600; color: #0284c7; }
.flavor-inline-list { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
.flavor-mini-tag { background: #f1f5f9; padding: 1px 5px; border-radius: 4px; font-size: 0.73rem; color: #334155; }
.text-emerald { color: #059669; }
.time-badge { background: #fef3c7; color: #d97706; font-size: 0.7rem; padding: 1px 5px; border-radius: 4px; }
.card-line-footer { display: flex; gap: 5px; padding-top: 4px; border-top: 1px dashed #f1f5f9; align-items: center; }
.action-btn { padding: 4px 8px; border-radius: 6px; border: none; font-size: 0.76rem; font-weight: 600; cursor: pointer; text-align: center; }
.btn-view-half { flex: 1; background-color: #fffbeb; color: #b45309; border: 1px solid #fde68a; }
.btn-reopen-half { flex: 1; background-color: #f0fdf4; color: #15803d; border: 1px solid #bbf7d0; }
.btn-reopen-mini { background-color: #ffffff; color: #15803d; border: 1px solid #86efac; border-radius: 6px; padding: 4px 9px; font-size: 0.74rem; font-weight: 700; cursor: pointer; white-space: nowrap; flex-shrink: 0; }

.modal-backdrop { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0, 0, 0, 0.5); display: flex; justify-content: center; align-items: flex-end; z-index: 1000; }
.bottom-sheet-modal { background: #ffffff; width: 100%; max-width: 600px; max-height: 85vh; border-top-left-radius: 20px; border-top-right-radius: 20px; display: flex; flex-direction: column; box-shadow: 0 -10px 25px rgba(0, 0, 0, 0.15); animation: slideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1); }
.tall-sheet { max-height: 92vh; }
@keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
.sheet-handle-bar { width: 36px; height: 4px; background: #cbd5e1; border-radius: 2px; margin: 8px auto 0 auto; }
.modal-header { display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; border-bottom: 1px solid #f1f5f9; }
.modal-header h3 { margin: 0; font-size: 1.1rem; color: #1e293b; }
.btn-close { background: #f1f5f9; border: none; width: 32px; height: 32px; border-radius: 50%; font-size: 1rem; color: #64748b; cursor: pointer; }
.sub-tabs-bar { display: flex; border-bottom: 1px solid #e2e8f0; background: #f8fafc; }
.sub-tab-btn { flex: 1; border: none; background: transparent; padding: 9px; font-size: 0.88rem; font-weight: 700; color: #64748b; cursor: pointer; border-bottom: 2px solid transparent; }
.sub-tab-btn.active { color: #16a34a; border-bottom-color: #16a34a; background: #ffffff; }
.modal-body { padding: 12px 16px 14px 16px; overflow-y: auto; max-height: 66vh; }
.form-body { display: flex; flex-direction: column; gap: 13px; }
.form-group { display: flex; flex-direction: column; gap: 6px; }
.form-group label { font-size: 0.9rem; font-weight: 700; color: #334155; }
.label-with-radios { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; }
.hint-text { font-size: 0.75rem; font-weight: 500; color: #64748b; }
.sub-input-label { display: block; font-size: 0.75rem; color: #64748b; margin-bottom: 2px; }
.form-input, .form-select { padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 0.9rem; background: #ffffff; color: #1e293b; }
.box-panel { background: #f8fafc; border: 1px solid #e2e8f0; padding: 10px; border-radius: 10px; }
.btn-copy-small { background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 6px; padding: 3px 8px; font-size: 0.75rem; color: #334155; cursor: pointer; }
.w-100 { width: 100%; box-sizing: border-box; }
.mt-1 { margin-top: 4px; }
.mt-2 { margin-top: 8px; }
.px-0 { padding-left: 0 !important; padding-right: 0 !important; }
.form-row { display: flex; gap: 8px; }
.form-row .half { flex: 1; }
.modal-footer { display: flex; justify-content: flex-end; align-items: center; padding: 12px 16px; border-top: 1px solid #f1f5f9; background: #f8fafc; border-bottom-left-radius: 20px; border-bottom-right-radius: 20px; }
.btn-submit-item { width: 100%; background: #16a34a; color: #ffffff; border: none; padding: 10px; border-radius: 8px; font-size: 0.98rem; font-weight: 700; cursor: pointer; }
.text-danger { color: #dc2626 !important; }
.text-muted { color: #64748b; }
.text-xs { font-size: 0.75rem; }
.empty-state { text-align: center; padding: 24px 12px; color: #64748b; font-size: 0.9rem; }
.flex-1 {
    flex: 1;
    min-width: 0;
}

.card-thumb-strip {
    display: flex;
    gap: 4px;
    flex-shrink: 0;
}

.card-mini-thumb {
    width: 34px;
    height: 34px;
    border-radius: 6px;
    object-fit: cover;
    border: 1px solid #e2e8f0;
    background: #f1f5f9;
}
</style>
<template>
    <div class="modern-dashboard">
        <!-- 頂部整合列 -->
        <div class="welcome-action-bar">
            <div class="welcome-user-text">
                歡迎 <span class="user-name-highlight">{{ displayUserName }}</span>
            </div>

            <div class="top-action-group" v-if="activeMainTab === 'items'">
                <button class="btn-primary-action" @click="openAddItemModal">
                    ＋ 新增團購項目
                </button>
                <button
                    type="button"
                    class="btn-refresh-icon"
                    @click="loadData"
                    :disabled="loading"
                    title="重新整理"
                    aria-label="重新整理"
                >
                    <svg
                        :class="['icon-refresh-svg', { 'is-spinning': loading }]"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2.2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                    >
                        <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                        <path d="M3 3v5h5" />
                        <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                        <path d="M16 16h5v5" />
                    </svg>
                </button>
            </div>

            <div class="top-action-group" v-else>
                <button
                    class="btn-primary-action"
                    @click="historyPanelRef?.openSearchModal()"
                    :disabled="historyPanelLoading"
                >
                    🔍 條件查詢
                </button>
                <button
                    type="button"
                    class="btn-refresh-icon"
                    @click="historyPanelRef?.reloadHistoryCache()"
                    :disabled="historyPanelLoading"
                    title="重整快取"
                    aria-label="重整快取"
                >
                    <svg
                        :class="['icon-refresh-svg', { 'is-spinning': historyPanelLoading }]"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2.2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                    >
                        <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                        <path d="M3 3v5h5" />
                        <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                        <path d="M16 16h5v5" />
                    </svg>
                </button>
            </div>
        </div>

        <!-- 頂部主分頁切換 -->
        <div class="main-nav-tabs">
            <button
                :class="['main-tab-btn', { active: activeMainTab === 'items' }]"
                @click="activeMainTab = 'items'"
            >
                品項列表
            </button>
            <button
                :class="['main-tab-btn', { active: activeMainTab === 'history' }]"
                @click="switchToHistoryTab"
            >
                歷史訂單
            </button>
        </div>

        <!-- ==================== TAB 1: 品項列表 ==================== -->
        <div v-show="activeMainTab === 'items'" class="tab-content-panel">
            <div v-if="loading && items.length === 0" class="loading-state">
                <p>正在載入資料...</p>
            </div>

            <div v-else class="card-list">
                <div v-if="paginatedItems.length === 0" class="empty-state">
                    <p>目前沒有符合條件的品項</p>
                </div>

                <div v-for="row in paginatedItems" :key="row.ID" class="item-card-compact">
                    <div class="card-line-top">
                        <span :class="['status-pill', getStatusClass(row.狀態)]">
                            {{ row.狀態 }}
                        </span>

                        <div class="amount-display">
                            <span v-if="Number(row.追加金額總計) > 0" class="addition-highlight" title="追加金額總計">
                                追加: ${{ Number(row.追加金額總計).toLocaleString() }}
                            </span>
                            <span v-if="Number(row.訂單金額總計) > 0" class="total-highlight" title="訂單金額總計">
                                總計: ${{ Number(row.訂單金額總計).toLocaleString() }}
                            </span>
                        </div>
                    </div>

                    <div class="card-line-title-row" :class="{ 'has-thumbs': getItemImageUrls(row.ID, row.名稱).length > 0 }">
                        <span class="title-spacer" aria-hidden="true"></span>
                        <h3 class="item-title">{{ row.名稱 }}</h3>
                        <div v-if="getItemImageUrls(row.ID, row.名稱).length > 0" class="card-thumb-strip">
                            <img
                                v-for="(imgUrl, idx) in getItemImageUrls(row.ID, row.名稱)"
                                :key="idx"
                                :src="imgUrl"
                                :alt="`${row.名稱} 圖片 ${idx + 1}`"
                                class="card-mini-thumb"
                                loading="lazy"
                            />
                        </div>
                        <span v-else class="title-spacer" aria-hidden="true"></span>
                    </div>

                    <div class="card-line-info">
                        <div class="single-item-info" v-if="getValidFlavors(row.ID).length === 0">
                            <span class="price-single" v-if="row.售價 && row.售價 !== '---'">
                                售價: ${{ row.售價 }}
                            </span>
                            <template v-if="getSingleItemLimit(row.ID) > 0">
                                <span
                                    :class="[
                                        'limit-badge',
                                        {
                                            'limit-over': getSingleRemaining(row) < 0,
                                            'limit-soldout': getSingleRemaining(row) === 0
                                        }
                                    ]"
                                >
                                    限量: {{ getSingleItemLimit(row.ID) }} ({{ formatRemainingText(getSingleRemaining(row)) }})
                                </span>
                            </template>
                            <span v-if="hasValidDeadline(row)" class="time-badge">
                                限時: {{ formatDeadlineText(row.限時開始) }} ~ {{ formatDeadlineText(row.限時結束) }}
                            </span>
                        </div>

                        <div class="flavor-inline-list" v-else>
                            <span class="flavor-label">口味：</span>
                            <span
                                v-for="flv in getValidFlavors(row.ID)"
                                :key="flv.ID || flv.口味"
                                class="flavor-mini-tag"
                            >
                                {{ flv.口味 }} <b class="text-emerald">${{ flv.價格 }}</b>
                                <span
                                    v-if="Number(flv.限量) > 0"
                                    :class="[
                                        'limit-badge',
                                        {
                                            'limit-over': getFlavorRemaining(row, flv) < 0,
                                            'limit-soldout': getFlavorRemaining(row, flv) === 0
                                        }
                                    ]"
                                >
                                    限量: {{ flv.限量 }} ({{ formatRemainingText(getFlavorRemaining(row, flv)) }})
                                </span>
                            </span>
                            <span v-if="hasValidDeadline(row)" class="time-badge">
                                限時: {{ formatDeadlineText(row.限時開始) }} ~ {{ formatDeadlineText(row.限時結束) }}
                            </span>
                        </div>
                    </div>

                    <div class="card-line-details" v-if="row.備註">
                        <span class="remark-text">備註: {{ row.備註 }}</span>
                    </div>

                    <div class="card-line-footer">
                        <template v-if="row.狀態 === '已結單'">
                            <button class="action-btn btn-view-full" @click="handleAction('view', row)">
                                👁️ 檢視訂單
                            </button>
                        </template>

                        <template v-else-if="row.狀態 === '開啟中'">
                            <button class="action-btn btn-primary-soft" @click="handleAction('open', row)">
                                開啟
                            </button>
                            <button class="action-btn btn-success-soft" @click="handleAction('upd', row)">
                                管理
                            </button>

                            <div class="dropdown-wrapper">
                                <button class="action-btn btn-more" @click.stop="toggleDropdown(row.ID)">
                                    更多
                                </button>
                                <ul v-if="activeDropdownId === row.ID" class="dropdown-menu-modern">
                                    <li><a href="#" @click.prevent="handleAction('edit', row)">編輯訂單</a></li>
                                    <li><a href="#" @click.prevent="handleAction('chkout', row)">結算訂單</a></li>
                                    <li><a href="#" @click.prevent="handleAction('agent', row)">代購訂單</a></li>
                                    <li><a href="#" class="text-danger" @click.prevent="handleAction('delete', row)">刪除訂單</a></li>
                                </ul>
                            </div>
                        </template>

                        <template v-else>
                            <span class="text-muted text-xs">等待處理 {{ row.備註 ? `(${row.備註})` : '' }}</span>
                        </template>
                    </div>
                </div>
            </div>

            <div class="pagination-modern" v-if="totalPages > 1">
                <button class="page-btn" :disabled="currentPage === 1" @click="currentPage--">
                    ← 上一頁
                </button>
                <span class="page-info">第 <b>{{ currentPage }}</b> / {{ totalPages }} 頁</span>
                <button class="page-btn" :disabled="currentPage === totalPages" @click="currentPage++">
                    下一頁 →
                </button>
            </div>
        </div>

        <!-- ==================== TAB 2: 歷史訂單 ==================== -->
        <div v-show="activeMainTab === 'history'" class="tab-content-panel">
            <HistoryOrdersPanel
                ref="historyPanelRef"
                :user-id="userId"
                :unified-images-by-name="unifiedImagesByName"
                @history-loaded="handleHistoryLoaded"
                @view-order="(row) => handleAction('view', row)"
                @reopen="handleReopenFromHistoryPanel"
                @loading-change="(val) => (historyPanelLoading = val)"
            />
        </div>

        <!-- ==================== 子元件 1：管理 / 檢視訂單 + 追加 ==================== -->
        <OrderDetailModal
            v-model="showOrderModal"
            :mode="orderModalMode"
            :target-row="orderTargetRow"
            :items="items"
            :flavors="flavors"
            :user-id="userId"
            @changed="loadData"
        />

        <!-- ==================== 子元件 2：新增 / 編輯團購項目 ==================== -->
        <ItemFormModal
            v-model="showItemFormModal"
            :mode="itemFormMode"
            :edit-row="itemFormEditRow"
            :reopen-preset="itemFormReopenPreset"
            :items="items"
            :old-items="mergedOldItems"
            :flavors="flavors"
            :unified-images-by-name="unifiedImagesByName"
            :user-id="userId"
            @saved="loadData"
        />

        <!-- ==================== 子元件 3：開啟團購文案 ==================== -->
        <CartShareModal
            v-model="showCartModal"
            :item="cartTargetRow"
            :flavors="flavors"
            :user-id="userId"
        />

        <!-- ==================== 子元件 4：代購訂單 ==================== -->
        <AgentOrderModal
            v-model="showAgentModal"
            :item="agentTargetRow"
            :items="items"
            :flavors="flavors"
            :user-id="userId"
            @submitted="loadData"
        />
    </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import Swal from 'sweetalert2'
import { fetchItemsData, postGasData } from '../services/api.js'
import HistoryOrdersPanel from './HistoryOrdersPanel.vue'
import OrderDetailModal from './OrderDetailModal.vue'
import ItemFormModal from './ItemFormModal.vue'
import CartShareModal from './CartShareModal.vue'
import AgentOrderModal from './AgentOrderModal.vue'

const props = defineProps({
    userId: { type: String, default: '' },
    userName: { type: String, default: '' }
})

const CLOUDINARY_BASE_URL = 'https://res.cloudinary.com/dwavqm0sh/image/upload/'

const displayUserName = computed(() => {
    if (props.userName && props.userName.trim()) return props.userName.trim()
    const urlParams = new URLSearchParams(window.location.search)
    const paramName = urlParams.get('userName') || urlParams.get('name')
    if (paramName && paramName.trim()) return paramName.trim()
    return localStorage.getItem('cached_userName') || window.userName || '管理員'
})

const showSwalSuccess = (title, text = '') =>
    Swal.fire({ icon: 'success', title, text: text || undefined, confirmButtonText: '確定', confirmButtonColor: '#16a34a' })

const showSwalError = (title, text = '') =>
    Swal.fire({ icon: 'error', title, text: text || undefined, confirmButtonText: '確定', confirmButtonColor: '#dc2626' })

const showSwalConfirm = async (title, text = '此操作無法復原！', confirmText = '確定') => {
    const result = await Swal.fire({
        icon: 'warning',
        title,
        text,
        showCancelButton: true,
        confirmButtonText: confirmText,
        cancelButtonText: '取消',
        confirmButtonColor: '#dc2626',
        cancelButtonColor: '#64748b',
        reverseButtons: true
    })
    return Boolean(result.isConfirmed)
}

const items = ref([])
const flavors = ref([])
const loading = ref(false)
const historyPanelRef = ref(null)
const historyPanelLoading = ref(false)
const currentPage = ref(1)
const pageSize = 5
const activeDropdownId = ref(null)
const activeMainTab = ref('items')

const flavorsByItemId = computed(() => {
    const map = new Map()
    flavors.value.forEach(f => {
        const key = String(f.品項ID || f.ID || '')
        if (!key) return
        if (!map.has(key)) map.set(key, [])
        map.get(key).push(f)
    })
    return map
})

const itemsById = computed(() => {
    const map = new Map()
    items.value.forEach(item => map.set(String(item.ID), item))
    return map
})

const getItemFlavorRecords = (itemId) => flavorsByItemId.value.get(String(itemId)) || []

const parseRawImageString = (rawImgStr) => {
    if (!rawImgStr || String(rawImgStr).trim() === '') return []
    return String(rawImgStr)
        .split('|')
        .map(s => s.trim())
        .filter(Boolean)
        .map(filename => (filename.startsWith('http') ? filename : `${CLOUDINARY_BASE_URL}${filename}`))
}

const getRawImageByItemId = (itemId) => {
    const recs = getItemFlavorRecords(itemId)
    return recs.map(r => r.圖片).find(img => img && String(img).trim() !== '') || ''
}

const getItemImageUrls = (itemId, itemName = '') => {
    const directRaw = getRawImageByItemId(itemId)
    if (directRaw) return parseRawImageString(directRaw)

    const targetName =
        String(itemName || '').trim() ||
        String(itemsById.value.get(String(itemId))?.名稱 || '').trim()
    if (!targetName) return []
    return unifiedImagesByName.value.get(targetName) || []
}

const getInitialUserId = () => {
    const urlParams = new URLSearchParams(window.location.search)
    const paramUserId = urlParams.get('userId')
    if (props.userId) {
        localStorage.setItem('cached_userId', props.userId)
        return props.userId
    }
    if (paramUserId) {
        localStorage.setItem('cached_userId', paramUserId)
        return paramUserId
    }
    return localStorage.getItem('cached_userId') || window.userId || ''
}

const userId = ref(getInitialUserId())

watch(() => props.userId, (val) => {
    if (val) {
        userId.value = val
        localStorage.setItem('cached_userId', val)
    }
}, { immediate: true })

watch(() => props.userName, (val) => {
    if (val) localStorage.setItem('cached_userName', val)
}, { immediate: true })

const loadData = async () => {
    loading.value = true
    try {
        const result = await fetchItemsData()
        const rawItems = result.items || []
        flavors.value = result.flavors || []
        items.value = [...rawItems]
            .sort((a, b) => Number(b.ID) - Number(a.ID))
            .filter(prd => Number(prd.訂單金額總計) > 0 || prd.狀態 === '開啟中' || prd.狀態 === '延後中')
        currentPage.value = 1
    } catch (error) {
        console.error(error)
        await showSwalError('資料載入失敗', '請稍後再試')
    } finally {
        loading.value = false
    }
}

const formatRemainingText = (remain) => {
    const num = Number(remain) || 0
    if (num < 0) return `多 ${Math.abs(num)}`
    if (num === 0) return '完售'
    return `剩 ${num}`
}

const getValidFlavors = (itemId) => getItemFlavorRecords(itemId).filter(f => f.口味 && String(f.口味).trim() !== '')

const getSingleItemLimit = (itemId) => {
    const item = items.value.find(i => String(i.ID) === String(itemId))
    if (item && Number(item.限量) > 0) return Number(item.限量)
    const flavorRecord = getItemFlavorRecords(itemId)[0]
    if (flavorRecord && Number(flavorRecord.限量) > 0) return Number(flavorRecord.限量)
    return 0
}

const getSingleRemaining = (row) => {
    const limit = getSingleItemLimit(row.ID)
    if (!limit) return 0
    const unitPrice = Number(row.售價)
    if (!unitPrice || unitPrice <= 0) return limit
    const baseAmount = Number(row.追加金額總計) > 0 ? Number(row.追加金額總計) : (Number(row.訂單金額總計) || 0)
    return limit - Math.round(baseAmount / unitPrice)
}

const getFlavorRemaining = (row, flv) => {
    const limit = Number(flv.限量) || 0
    if (!limit) return 0
    const unitPrice = Number(flv.價格)
    if (!unitPrice || unitPrice <= 0) return limit
    const validFlvs = getValidFlavors(row.ID)
    const sumPrices = validFlvs.reduce((acc, cur) => acc + (Number(cur.價格) || 0), 0)
    if (sumPrices <= 0) return limit
    const baseAmount = Number(row.追加金額總計) > 0 ? Number(row.追加金額總計) : (Number(row.訂單金額總計) || 0)
    return limit - Math.round((baseAmount * (unitPrice / sumPrices)) / unitPrice)
}

const formatDateObjToTaipei = (dateObj) => {
    const taipeiDate = new Date(dateObj.getTime() + 8 * 60 * 60 * 1000)
    const y = taipeiDate.getUTCFullYear()
    const m = String(taipeiDate.getUTCMonth() + 1).padStart(2, '0')
    const d = String(taipeiDate.getUTCDate()).padStart(2, '0')
    const hh = String(taipeiDate.getUTCHours()).padStart(2, '0')
    const mm = String(taipeiDate.getUTCMinutes()).padStart(2, '0')
    return `${y}-${m}-${d} ${hh}:${mm}`
}

const formatDeadlineText = (val) => {
    if (!val || val === '---') return ''
    if (val instanceof Date && !Number.isNaN(val.getTime())) {
        const y = val.getFullYear()
        const m = String(val.getMonth() + 1).padStart(2, '0')
        const d = String(val.getDate()).padStart(2, '0')
        const hh = String(val.getHours()).padStart(2, '0')
        const mm = String(val.getMinutes()).padStart(2, '0')
        return `${y}-${m}-${d} ${hh}:${mm}`
    }

    const str = String(val).trim()
    // 僅當字串明確帶有 UTC 標記（Z / GMT / UTC）時，才依 UTC+8 換算，避免本地時間被重複加 8 小時
    if (/(Z|GMT|UTC)$/i.test(str)) {
        const parsed = new Date(str)
        if (!Number.isNaN(parsed.getTime())) {
            return formatDateObjToTaipei(parsed)
        }
    }

    const raw = str
        .replace(/T/gi, ' ')
        .replace(/\.\d+.*$/, '')
        .replace(/(Z|[+-]\d{2}:?\d{2})$/i, '')
        .trim()

    const match = raw.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:\s+(\d{1,2}):(\d{1,2})(?::\d{1,2})?)?$/)
    if (match) {
        const [, y, m, d, hh = '00', mm = '00'] = match
        return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`
    }
    return raw.replace(/:00$/, '')
}

const hasValidDeadline = (row) =>
    Boolean(row && row.限時開始 && row.限時結束 && row.限時開始 !== '---' && row.限時結束 !== '---')

const getStatusClass = (status) => {
    if (status === '開啟中') return 'status-active'
    if (status === '已結單') return 'status-closed'
    return 'status-default'
}

const sortedItems = computed(() =>
    [...items.value].sort((a, b) => (a.狀態 === '開啟中' ? 1 : 2) - (b.狀態 === '開啟中' ? 1 : 2))
)

const totalPages = computed(() => Math.ceil(sortedItems.value.length / pageSize))
const paginatedItems = computed(() => {
    const start = (currentPage.value - 1) * pageSize
    return sortedItems.value.slice(start, start + pageSize)
})

const toggleDropdown = (id) => {
    activeDropdownId.value = activeDropdownId.value === id ? null : id
}
const closeDropdowns = () => {
    activeDropdownId.value = null
}

// ==================== 子元件 1：管理 / 檢視訂單 ====================
const showOrderModal = ref(false)
const orderModalMode = ref('view')
const orderTargetRow = ref(null)

// ==================== 子元件 2：新增 / 編輯團購 ====================
const showItemFormModal = ref(false)
const itemFormMode = ref('add')
const itemFormEditRow = ref(null)
const itemFormReopenPreset = ref(null)

const openAddItemModal = () => {
    itemFormMode.value = 'add'
    itemFormEditRow.value = null
    itemFormReopenPreset.value = null
    showItemFormModal.value = true
}

const openEditItemModal = (row) => {
    itemFormMode.value = 'edit'
    itemFormEditRow.value = row
    itemFormReopenPreset.value = null
    showItemFormModal.value = true
}

// ==================== 子元件 3：開啟團購文案 ====================
const showCartModal = ref(false)
const cartTargetRow = ref(null)

// ==================== 子元件 4：代購訂單 ====================
const showAgentModal = ref(false)
const agentTargetRow = ref(null)

const handleReopenFromHistoryPanel = (hRow, panelFlavors = []) => {
    if (!hRow) return
    activeMainTab.value = 'items'
    itemFormMode.value = 'add'
    itemFormEditRow.value = null
    itemFormReopenPreset.value = {
        row: hRow,
        flavors: panelFlavors
    }
    showItemFormModal.value = true
}

const handleAction = async (type, row) => {
    activeDropdownId.value = null

    if (type === 'view' || type === 'upd') {
        orderModalMode.value = type
        orderTargetRow.value = row
        showOrderModal.value = true
        return
    }

    if (type === 'open') {
        cartTargetRow.value = row
        showCartModal.value = true
        return
    }

    if (type === 'edit') {
        openEditItemModal(row)
        return
    }

    if (type === 'agent') {
        agentTargetRow.value = row
        showAgentModal.value = true
        return
    }

    const title = type === 'chkout' ? '結單' : type === 'delete' ? '刪除' : ''
    if (!title) return
    const confirmed = await showSwalConfirm(
        `你確定要${title}品項「${row.名稱}」嗎？`,
        '此操作無法復原！',
        `確定${title}`
    )
    if (!confirmed) return

    try {
        loading.value = true
        const result = await postGasData({
            type,
            userId: userId.value,
            id: row.ID,
            name: row.名稱
        })
        if (result && result[0] && result[0].status === 'success') {
            await showSwalSuccess(`${title}成功！`, result[0].alert || '')
            await loadData()
        } else {
            await showSwalError(`${title}失敗`, result[0]?.alert || '請稍後再試')
        }
    } catch (err) {
        console.error(err)
        await showSwalError('系統異常')
    } finally {
        loading.value = false
    }
}

const switchToHistoryTab = async () => {
    activeMainTab.value = 'history'
    await historyPanelRef.value?.ensureHistoryCacheLoaded()
}

const historyItems = ref([])
const historyFlavors = ref([])

const handleHistoryLoaded = ({ items: hItems = [], flavors: hFlvs = [] }) => {
    historyItems.value = hItems
    historyFlavors.value = hFlvs
}

const allFlavorsByItemId = computed(() => {
    const map = new Map()
    const addFlavorList = (list = []) => {
        list.forEach(f => {
            const key = String(f.品項ID || f.ID || '').trim()
            if (!key) return
            if (!map.has(key)) map.set(key, [])
            map.get(key).push(f)
        })
    }
    addFlavorList(flavors.value)
    addFlavorList(historyFlavors.value)
    return map
})

const unifiedImagesByName = computed(() => {
    const imageMap = new Map()

    const scanItems = (itemList = []) => {
        const sorted = [...itemList].sort((a, b) => Number(b.ID) - Number(a.ID))
        sorted.forEach(item => {
            const name = String(item.名稱 || '').trim()
            if (!name || imageMap.has(name)) return

            const flavorRecs = allFlavorsByItemId.value.get(String(item.ID)) || []
            const rawImg = flavorRecs
                .map(r => r.圖片)
                .find(img => img && String(img).trim() !== '' && String(img).trim() !== '---')

            if (rawImg) {
                const urls = parseRawImageString(rawImg)
                if (urls.length > 0) {
                    imageMap.set(name, urls)
                }
            }
        })
    }

    scanItems(items.value)
    scanItems(historyItems.value)

    return imageMap
})

const mergedOldItems = computed(() => {
    const seen = new Set()
    return [...items.value, ...historyItems.value]
        .sort((a, b) => Number(b.ID) - Number(a.ID))
        .filter(item => {
            const name = String(item.名稱 || '').trim()
            if (!name || seen.has(name)) return false
            seen.add(name)
            return true
        })
})

onMounted(() => {
    const urlParams = new URLSearchParams(window.location.search)
    const paramUserId = urlParams.get('userId')
    if (paramUserId) {
        userId.value = paramUserId
        localStorage.setItem('cached_userId', paramUserId)
    }
    const paramUserName = urlParams.get('userName') || urlParams.get('name')
    if (paramUserName) localStorage.setItem('cached_userName', paramUserName)

    loadData()
    historyPanelRef.value?.ensureHistoryCacheLoaded()
    window.addEventListener('click', closeDropdowns)
})

onUnmounted(() => {
    window.removeEventListener('click', closeDropdowns)
})
</script>

<style scoped>
.modern-dashboard {
    max-width: 600px;
    margin: 0 auto;
    padding: 6px;
    font-family: system-ui, -apple-system, sans-serif;
    background-color: #f8fafc;
    min-height: 100vh;
    box-sizing: border-box;
}

.welcome-action-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 4px 2px 6px 2px;
}

.welcome-user-text {
    font-size: 0.9rem;
    font-weight: 700;
    color: #334155;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
}

.user-name-highlight { color: #0f172a; font-weight: 800; }

.top-action-group { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }

.btn-primary-action {
    background: #16a34a;
    color: #ffffff;
    border: none;
    height: 32px;
    padding: 0 11px;
    border-radius: 8px;
    font-size: 0.82rem;
    font-weight: 700;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    white-space: nowrap;
}

.btn-primary-action:hover { background: #15803d; }
.btn-primary-action:disabled { opacity: 0.55; cursor: not-allowed; }

.btn-refresh-icon {
    background: #ffffff;
    border: 1px solid #cbd5e1;
    width: 32px;
    height: 32px;
    padding: 0;
    border-radius: 8px;
    color: #334155;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.btn-refresh-icon:disabled { opacity: 0.55; cursor: not-allowed; }
.icon-refresh-svg { width: 16px; height: 16px; display: block; }
.icon-refresh-svg.is-spinning { animation: spinRing 0.85s linear infinite; }

@keyframes spinRing {
    to { transform: rotate(360deg); }
}

.main-nav-tabs {
    display: flex;
    gap: 5px;
    background: #e2e8f0;
    padding: 3px;
    border-radius: 9px;
    margin-bottom: 6px;
}

.main-tab-btn {
    flex: 1;
    border: none;
    background: transparent;
    padding: 5px 8px;
    border-radius: 7px;
    font-size: 0.85rem;
    font-weight: 700;
    color: #475569;
    cursor: pointer;
}

.main-tab-btn.active {
    background: #ffffff;
    color: #0f172a;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.tab-content-panel { display: flex; flex-direction: column; }
.card-list { display: flex; flex-direction: column; gap: 4px; }

.item-card-compact {
    background: #ffffff;
    border-radius: 8px;
    padding: 6px 9px;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
    border: 1px solid #e2e8f0;
}

.card-line-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2px; }
.card-line-title-row { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 8px; margin-bottom: 4px; }
.title-spacer { min-width: 0; }
.item-title { margin: 0; font-size: 0.96rem; color: #0f172a; font-weight: 700; text-align: center; word-break: break-word; line-height: 1.25; }
.flex-1 { flex: 1; min-width: 0; }

.card-thumb-strip { display: flex; gap: 4px; flex-shrink: 0; justify-self: end; }
.card-mini-thumb { width: 34px; height: 34px; border-radius: 6px; object-fit: cover; border: 1px solid #e2e8f0; background: #f1f5f9; }

.amount-display { display: flex; gap: 5px; align-items: center; }
.total-highlight, .addition-highlight { font-size: 0.73rem; font-weight: 700; padding: 1px 5px; border-radius: 4px; white-space: nowrap; }
.total-highlight { color: #059669; background: #ecfdf5; }
.addition-highlight { color: #d97706; background: #fef3c7; }

.status-pill { padding: 1px 6px; border-radius: 6px; font-size: 0.7rem; font-weight: 600; white-space: nowrap; }
.status-active { background-color: #dcfce7; color: #166534; }
.status-closed { background-color: #fee2e2; color: #991b1b; }
.status-default { background-color: #f1f5f9; color: #475569; }

.card-line-info { margin-bottom: 3px; font-size: 0.78rem; }
.single-item-info { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; }
.price-single { font-weight: 600; color: #0284c7; }
.flavor-inline-list { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
.flavor-label { color: #64748b; font-size: 0.73rem; }
.flavor-mini-tag { background: #f1f5f9; padding: 1px 5px; border-radius: 4px; font-size: 0.73rem; color: #334155; }
.text-emerald { color: #059669; }

.limit-badge, .time-badge { background: #fef3c7; color: #d97706; font-size: 0.7rem; padding: 1px 5px; border-radius: 4px; font-weight: 500; }
.limit-badge.limit-over { background: #fee2e2; color: #dc2626; font-weight: 700; }
.limit-badge.limit-soldout { background: #e2e8f0; color: #475569; font-weight: 700; }

.card-line-details { margin-bottom: 2px; font-size: 0.73rem; }
.remark-text { color: #64748b; }

.card-line-footer { display: flex; gap: 5px; padding-top: 4px; border-top: 1px dashed #f1f5f9; position: relative; align-items: center; }
.action-btn { padding: 4px 8px; border-radius: 6px; border: none; font-size: 0.76rem; font-weight: 600; cursor: pointer; text-align: center; }
.btn-view-full { width: 100%; background-color: #fffbeb; color: #b45309; border: 1px solid #fde68a; padding: 4px 0; }
.btn-primary-soft { background-color: #eff6ff; color: #1d4ed8; flex: 1; }
.btn-success-soft { background-color: #f0fdf4; color: #15803d; flex: 1; }
.btn-more { background-color: #f1f5f9; color: #475569; width: 100%; }

.dropdown-wrapper { position: relative; display: inline-block; flex: 0.75; }
.dropdown-menu-modern {
    position: absolute;
    right: 0;
    bottom: 115%;
    background: #ffffff;
    border-radius: 8px;
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.14);
    list-style: none;
    padding: 4px 0;
    margin: 0;
    min-width: 112px;
    z-index: 30;
    border: 1px solid #e2e8f0;
}
.dropdown-menu-modern li a { display: block; padding: 7px 12px; color: #334155; text-decoration: none; font-size: 0.8rem; font-weight: 500; }
.dropdown-menu-modern li a:hover { background-color: #f8fafc; }
.text-danger { color: #dc2626 !important; }
.text-muted { color: #64748b; }
.text-xs { font-size: 0.75rem; }

.pagination-modern {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 6px;
    padding: 4px 6px;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
}
.page-btn { background: #f8fafc; border: 1px solid #cbd5e1; padding: 4px 11px; border-radius: 6px; font-size: 0.78rem; font-weight: 600; color: #334155; cursor: pointer; }
.page-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.page-info { font-size: 0.8rem; color: #475569; }
.loading-state, .empty-state { text-align: center; padding: 24px 12px; color: #64748b; font-size: 0.9rem; }
</style>
<template>
    <div v-if="modelValue" class="modal-backdrop" @click.self="closeModal">
        <div class="bottom-sheet-modal tall-sheet">
            <div class="sheet-handle-bar"></div>
            <div class="modal-header">
                <h3>{{ currentOrderTitle }} - {{ mode === 'upd' ? '管理訂單' : '檢視訂單' }}</h3>
                <button type="button" class="btn-close" @click="closeModal">✕</button>
            </div>

            <div class="sub-tabs-bar" v-if="mode === 'view' && !isHistorySearchView">
                <button
                    type="button"
                    :class="['sub-tab-btn', { active: orderSubTab === 'list' }]"
                    @click="orderSubTab = 'list'"
                >
                    訂購明細
                </button>
                <button
                    type="button"
                    :class="['sub-tab-btn', { active: orderSubTab === 'append' }]"
                    @click="switchToAppendTab"
                >
                    追加訂單
                </button>
            </div>

            <!-- 子頁籤 A：訂購明細 -->
            <template v-if="orderSubTab === 'list'">
                <div class="summary-banner">
                    <div class="summary-banner-top">
                        <div class="summary-banner-title">📊 總量統計</div>
                        <button
                            type="button"
                            class="btn-copy-small"
                            @click="copyOrderSummaryAndList"
                            :disabled="groupedOrders.length === 0"
                        >
                            📋 複製統計與名單
                        </button>
                    </div>

                    <div class="summary-banner-content">
                        <span v-if="isCurrentItemMultiFlavor" class="summary-flavor-group">
                            <span
                                v-for="flvObj in validFlavors"
                                :key="flvObj.ID || flvObj.口味"
                                class="summary-flavor-badge"
                            >
                                {{ flvObj.口味 }}:
                                <b class="summary-q-num">{{ overallFlavorTotals[flvObj.口味] || 0 }}</b>
                                <template v-if="Number(flvObj.限量) > 0">
                                    <span
                                        :class="[
                                            'remain-inline',
                                            { 'text-danger': Number(flvObj.限量) - (overallFlavorTotals[flvObj.口味] || 0) < 0 }
                                        ]"
                                    >
                                        ({{ formatRemainingText(Number(flvObj.限量) - (overallFlavorTotals[flvObj.口味] || 0)) }})
                                    </span>
                                </template>
                            </span>
                        </span>
                        <span v-else class="summary-single-group">
                            總訂購數量: <b class="summary-total-num">{{ overallTotalQty }}</b> 份
                            <template v-if="singleItemLimit > 0">
                                <span
                                    :class="[
                                        'remain-inline',
                                        { 'text-danger': singleItemLimit - overallTotalQty < 0 }
                                    ]"
                                >
                                    (限量 {{ singleItemLimit }} / {{ formatRemainingText(singleItemLimit - overallTotalQty) }})
                                </span>
                            </template>
                        </span>
                    </div>
                </div>

                <div class="order-search-bar" v-if="!orderLoading && groupedOrders.length > 0">
                    <input
                        type="text"
                        v-model.trim="orderNameFilter"
                        placeholder="🔍 搜尋已下單姓名..."
                        class="form-input order-search-input"
                    />
                    <button
                        v-if="orderNameFilter"
                        type="button"
                        class="btn-clear-filter"
                        @click="orderNameFilter = ''"
                    >
                        ✕
                    </button>
                </div>

                <div class="modal-body">
                    <div v-if="orderLoading" class="loading-state"><p>載入訂單資料中...</p></div>
                    <div v-else-if="groupedOrders.length === 0" class="empty-state"><p>該品項查無訂單！</p></div>
                    <div v-else-if="filteredGroupedOrders.length === 0" class="empty-state">
                        <p>找不到符合「{{ orderNameFilter }}」的訂單</p>
                    </div>

                    <div v-else class="order-items-list">
                        <div v-for="(group, index) in filteredGroupedOrders" :key="index" class="order-card-row">
                            <div class="ord-left">
                                <div class="ord-name-line">
                                    <span class="ord-name">{{ group.name }}</span>
                                    <span v-if="group.isAppend" class="append-tag">追加</span>
                                </div>
                                <div class="ord-flavor-tags" v-if="group.type === 'multi'">
                                    <span v-for="(q, flv) in group.flavorMap" :key="flv" class="flv-tag">
                                        {{ flv }} <b class="q-num">x{{ q }}</b>
                                    </span>
                                </div>
                            </div>

                            <div class="ord-right">
                                <span class="ord-single-qty" v-if="group.type === 'single'">
                                    x{{ group.totalQty }}
                                </span>
                                <span class="ord-subtotal">${{ group.totalAmount.toLocaleString() }}</span>
                                <button
                                    v-if="mode === 'upd'"
                                    type="button"
                                    class="btn-del-user"
                                    @click="handleDeleteUserOrder(group.name)"
                                >
                                    刪除
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="modal-footer modal-footer-column">
                    <div class="footer-total-row">
                        <span class="total-label">總金額(元)：</span>
                        <span class="total-value">${{ orderTotal.toLocaleString() }}</span>
                    </div>

                    <div v-if="mode === 'upd'" class="footer-action-row">
                        <button type="button" class="action-btn btn-warning-solid flex-1" @click="handleOrderStatusAction('stop')">
                            ⏰ 延後訂單
                        </button>
                        <button type="button" class="action-btn btn-primary-solid flex-1" @click="handleShareOrderList">
                            📤 分享訂單
                        </button>
                    </div>

                    <div v-else-if="mode === 'view' && !isHistorySearchView" class="footer-action-row">
                        <button type="button" class="action-btn btn-danger-solid w-100" @click="handleOrderStatusAction('delapd')">
                            🗑️ 移除追加訂單
                        </button>
                    </div>
                </div>
            </template>

            <!-- 子頁籤 B：追加訂單 -->
            <template v-else-if="orderSubTab === 'append'">
                <div class="modal-body form-body">
                    <div class="info-alert-box">
                        <div>ℹ️ 因已結單關係，追加訂單如為相同姓名者不做累加計算</div>
                        <div>ℹ️ 追加後訂單，如需調整只能一併刪除重新填寫追加訂單</div>
                    </div>

                    <div class="form-group">
                        <label><span class="text-danger">*</span> 追加名單</label>
                        <div
                            v-for="(apRow, idx) in appendRows"
                            :key="idx"
                            class="flavor-input-row"
                        >
                            <input
                                type="text"
                                v-model="apRow.name"
                                placeholder="姓名"
                                class="form-input flex-2"
                            />
                            <select
                                v-if="isCurrentItemMultiFlavor"
                                v-model="apRow.flavor"
                                class="form-select flex-2"
                            >
                                <option value="" disabled>口味</option>
                                <option
                                    v-for="flv in validFlavors"
                                    :key="flv.ID || flv.口味"
                                    :value="flv.口味"
                                >
                                    {{ flv.口味 }}
                                </option>
                            </select>
                            <input
                                type="number"
                                min="1"
                                v-model="apRow.qty"
                                placeholder="數量"
                                class="form-input flex-1"
                            />
                            <button
                                v-if="appendRows.length > 1"
                                type="button"
                                class="btn-remove-flavor"
                                @click="appendRows.splice(idx, 1)"
                            >
                                ✕
                            </button>
                        </div>

                        <button
                            type="button"
                            class="btn-add-flavor-full"
                            @click="appendRows.push({ name: '', flavor: '', qty: '' })"
                        >
                            ＋ 新增名字
                        </button>
                    </div>
                </div>

                <div class="modal-footer">
                    <button type="button" class="btn-submit-item" @click="submitAppendOrder" :disabled="submittingAppend">
                        {{ submittingAppend ? '送出中...' : '確認送出追加' }}
                    </button>
                </div>
            </template>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import Swal from 'sweetalert2'
import { postGasData } from '../services/api.js'

const props = defineProps({
    modelValue: {
        type: Boolean,
        default: false
    },
    mode: {
        type: String,
        default: 'view' // 'view' | 'upd'
    },
    targetRow: {
        type: Object,
        default: null
    },
    items: {
        type: Array,
        default: () => []
    },
    flavors: {
        type: Array,
        default: () => []
    },
    userId: {
        type: String,
        default: ''
    }
})

const emit = defineEmits(['update:modelValue', 'changed'])

const orderSubTab = ref('list')
const orderLoading = ref(false)
const submittingAppend = ref(false)
const rawOrderList = ref([])
const orderTotal = ref(0)
const orderNameFilter = ref('')
const appendRows = ref([{ name: '', flavor: '', qty: '' }])

const currentOrderTitle = computed(() => props.targetRow?.名稱 || '')
const currentItemId = computed(() => props.targetRow?.ID || null)
const isHistorySearchView = computed(() => props.targetRow?.search === 'Y')

const validFlavors = computed(() => {
    if (!currentItemId.value) return []
    return props.flavors.filter(
        f =>
            String(f.品項ID || f.ID || '') === String(currentItemId.value) &&
            f.口味 &&
            String(f.口味).trim() !== ''
    )
})

const isCurrentItemMultiFlavor = computed(() => validFlavors.value.length > 0)

const singleItemLimit = computed(() => {
    const id = currentItemId.value
    if (!id) return 0
    const matchedItem = props.items.find(i => String(i.ID) === String(id))
    if (matchedItem && Number(matchedItem.限量) > 0) return Number(matchedItem.限量)
    const flvRec = props.flavors.find(f => String(f.品項ID || f.ID || '') === String(id))
    if (flvRec && Number(flvRec.限量) > 0) return Number(flvRec.限量)
    return 0
})

const formatRemainingText = (remain) => {
    const num = Number(remain) || 0
    if (num < 0) return `多 ${Math.abs(num)}`
    if (num === 0) return '完售'
    return `剩 ${num}`
}

const overallTotalQty = computed(() => {
    if (props.mode === 'upd') {
        return rawOrderList.value.reduce((sum, item) => {
            const sub = Array.isArray(item.orders)
                ? item.orders.reduce((s, o) => s + (Number(o.count) || 0), 0)
                : 0
            return sum + sub
        }, 0)
    }
    return rawOrderList.value.reduce((sum, ord) => sum + (Number(ord.數量) || 1), 0)
})

const overallFlavorTotals = computed(() => {
    const totals = {}
    if (props.mode === 'upd') {
        rawOrderList.value.forEach(item => {
            ;(item.orders || []).forEach(ord => {
                if (ord.taste) {
                    totals[ord.taste] = (totals[ord.taste] || 0) + (Number(ord.count) || 0)
                }
            })
        })
    } else {
        rawOrderList.value.forEach(ord => {
            const flv = ord.口味
            const qty = Number(ord.數量) || 1
            if (flv) {
                totals[flv] = (totals[flv] || 0) + qty
            }
        })
    }
    return totals
})

const groupedOrders = computed(() => {
    const map = {}

    if (props.mode === 'upd') {
        rawOrderList.value.forEach(item => {
            const name = item.name || '未具名'
            if (!map[name]) {
                map[name] = {
                    name,
                    isAppend: String(name).includes('追加'),
                    flavorMap: {},
                    totalQty: 0,
                    totalAmount: 0,
                    type: isCurrentItemMultiFlavor.value ? 'multi' : 'single'
                }
            }
            ;(item.orders || []).forEach(ord => {
                const qty = Number(ord.count) || 0
                const total = Number(ord.total) || 0
                map[name].totalQty += qty
                map[name].totalAmount += total
                if (ord.taste) {
                    map[name].flavorMap[ord.taste] = (map[name].flavorMap[ord.taste] || 0) + qty
                }
            })
        })
    } else {
        rawOrderList.value.forEach(ord => {
            const name = ord.名稱 || ord.姓名 || ord.使用者 || '未具名'
            const flavor = ord.口味 || ''
            const qty = Number(ord.數量) || 1
            const amount = Number(ord.小計 || ord.金額) || 0
            const isAppend =
                String(name).includes('追加') || String(ord.備註 || '').includes('追加')

            if (!map[name]) {
                map[name] = {
                    name,
                    isAppend,
                    flavorMap: {},
                    totalQty: 0,
                    totalAmount: 0,
                    type: flavor ? 'multi' : 'single'
                }
            }
            map[name].totalQty += qty
            map[name].totalAmount += amount
            if (isAppend) map[name].isAppend = true
            if (flavor) {
                map[name].flavorMap[flavor] = (map[name].flavorMap[flavor] || 0) + qty
            }
        })
    }

    return Object.values(map)
})

const filteredGroupedOrders = computed(() => {
    const kw = orderNameFilter.value.trim().toLowerCase()
    if (!kw) return groupedOrders.value
    return groupedOrders.value.filter(g => String(g.name).toLowerCase().includes(kw))
})

const showSwalSuccess = (title, text = '') =>
    Swal.fire({
        icon: 'success',
        title,
        text: text || undefined,
        confirmButtonText: '確定',
        confirmButtonColor: '#16a34a'
    })

const showSwalError = (title, text = '') =>
    Swal.fire({
        icon: 'error',
        title,
        text: text || undefined,
        confirmButtonText: '確定',
        confirmButtonColor: '#dc2626'
    })

const showSwalInfo = (title, text = '') =>
    Swal.fire({
        icon: 'info',
        title,
        text: text || undefined,
        confirmButtonText: '確定',
        confirmButtonColor: '#2563eb'
    })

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

const fetchOrderDetails = async (row, currentMode) => {
    orderSubTab.value = 'list'
    orderNameFilter.value = ''
    orderLoading.value = true
    rawOrderList.value = []
    orderTotal.value = 0

    const flavorCode = row.售價 === '---' ? 2 : 1

    try {
        const result = await postGasData({
            type: currentMode,
            userId: props.userId,
            id: row.ID,
            name: row.名稱,
            flavor: flavorCode,
            search: row.search || ''
        })
        if (result && result[0] && result[0].status === 'success') {
            rawOrderList.value = result[0].orders || []
            orderTotal.value = Number(result[0].total) || 0
        } else {
            await showSwalError('讀取訂單失敗', result[0]?.alert || '請稍後再試')
        }
    } catch (err) {
        console.error(err)
        await showSwalError('系統異常')
    } finally {
        orderLoading.value = false
    }
}

watch(
    () => [props.modelValue, props.targetRow, props.mode],
    async ([isOpen, row, currentMode]) => {
        if (isOpen && row) {
            await fetchOrderDetails(row, currentMode)
        }
    },
    { immediate: true }
)

const closeModal = () => {
    orderNameFilter.value = ''
    emit('update:modelValue', false)
}

const switchToAppendTab = () => {
    appendRows.value = [{ name: '', flavor: '', qty: '' }]
    orderSubTab.value = 'append'
}

const copyOrderSummaryAndList = async () => {
    const lines = [`【${currentOrderTitle.value}】訂單統計與名單`]

    if (isCurrentItemMultiFlavor.value) {
        const flvSummary = Object.entries(overallFlavorTotals.value)
            .map(([flv, q]) => `${flv} x${q}`)
            .join('、')
        lines.push(`口味統計：${flvSummary || '無'}（共 ${overallTotalQty.value} 份）`)
    } else {
        lines.push(`總訂購數量：${overallTotalQty.value} 份`)
    }

    lines.push('--------------------')
    groupedOrders.value.forEach(g => {
        if (g.type === 'multi') {
            const detail = Object.entries(g.flavorMap)
                .map(([flv, q]) => `${flv}x${q}`)
                .join('、')
            lines.push(`• ${g.name}：${detail}（$${Number(g.totalAmount || 0).toLocaleString()}）`)
        } else {
            lines.push(`• ${g.name}：x${g.totalQty}（$${Number(g.totalAmount || 0).toLocaleString()}）`)
        }
    })
    lines.push('--------------------')
    lines.push(`總金額：$${Number(orderTotal.value || 0).toLocaleString()}`)

    const output = lines.join('\n')
    try {
        await navigator.clipboard.writeText(output)
        await showSwalSuccess('已複製統計與下單名單！')
    } catch {
        await showSwalInfo('複製失敗，請手動複製', output)
    }
}

const submitAppendOrder = async () => {
    const validRows = appendRows.value.filter(r => r.name.trim() && Number(r.qty) > 0)
    if (validRows.length === 0) {
        await showSwalInfo('請填寫追加姓名與有效數量')
        return
    }
    if (isCurrentItemMultiFlavor.value && validRows.some(r => !r.flavor)) {
        await showSwalInfo('請為每筆追加名單選擇口味')
        return
    }

    const apOrders = validRows.map(r => ({
        orders: [{ flavor: isCurrentItemMultiFlavor.value ? r.flavor : '', qty: r.qty }],
        name: '(追加)' + r.name.trim(),
        id: '(追加)' + r.name.trim(),
        item: currentOrderTitle.value
    }))

    try {
        submittingAppend.value = true
        const result = await postGasData({
            type: 'append',
            userId: props.userId,
            id: currentItemId.value,
            name: currentOrderTitle.value,
            apOrders
        })

        if (result && result[0] && result[0].status === 'success') {
            await showSwalSuccess('追加成功！')
            closeModal()
            emit('changed', { type: 'append', itemId: currentItemId.value })
        } else {
            await showSwalError('追加失敗', result[0]?.alert || '請稍後再試')
        }
    } catch (err) {
        console.error(err)
        await showSwalError('系統異常')
    } finally {
        submittingAppend.value = false
    }
}

const handleOrderStatusAction = async (type) => {
    const labelMap = { stop: '延後該品項', delapd: '刪除追加訂單' }
    const confirmed = await showSwalConfirm(
        `確定要${labelMap[type] || '執行此操作'}「${currentOrderTitle.value}」嗎？`,
        '此操作無法復原！',
        '確定執行'
    )
    if (!confirmed) return

    try {
        orderLoading.value = true
        const result = await postGasData({
            type,
            userId: props.userId,
            id: currentItemId.value,
            name: currentOrderTitle.value
        })

        if (result && result[0] && result[0].status === 'success') {
            await showSwalSuccess('操作成功！', result[0].alert || '')
            closeModal()
            emit('changed', { type, itemId: currentItemId.value })
        } else {
            await showSwalError('操作失敗', result[0]?.alert || '請稍後再試')
        }
    } catch (err) {
        console.error(err)
        await showSwalError('系統異常')
    } finally {
        orderLoading.value = false
    }
}

const handleShareOrderList = async () => {
    const text = `親愛的朋友們~\n已下單【${currentOrderTitle.value}】名單如下哦!`
    try {
        if (window.liff && window.liff.isInClient()) {
            const res = await window.liff.shareTargetPicker([{ type: 'text', text }])
            if (res) await showSwalSuccess('分享成功！', '請回到該群組查看訊息。')
        } else {
            await navigator.clipboard.writeText(text)
            await showSwalSuccess('已複製分享文案', text)
        }
    } catch (e) {
        if (e?.code !== 'USER_CANCEL') console.error('分享失敗:', e)
    }
}

const handleDeleteUserOrder = async (targetUserName) => {
    const confirmed = await showSwalConfirm(
        `確定要刪除「${targetUserName}」在此品項的訂單嗎？`,
        '此操作無法復原！',
        '確定刪除'
    )
    if (!confirmed) return

    try {
        orderLoading.value = true
        const result = await postGasData({
            type: 'deluser',
            userId: props.userId,
            user: targetUserName,
            id: currentItemId.value,
            name: currentOrderTitle.value
        })

        if (result && result[0] && result[0].status === 'success') {
            await showSwalSuccess(`${targetUserName} 下單品項「${currentOrderTitle.value}」已刪除！`)
            rawOrderList.value = rawOrderList.value.filter(item => {
                const n = item.name || item.姓名 || item.名稱
                return n !== targetUserName
            })
            emit('changed', { type: 'deluser', itemId: currentItemId.value, user: targetUserName })
        } else {
            await showSwalError('刪除失敗', result[0]?.alert || '請稍後再試')
        }
    } catch (err) {
        console.error(err)
        await showSwalError('系統異常')
    } finally {
        orderLoading.value = false
    }
}
</script>

<style scoped>
.modal-backdrop {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    justify-content: center;
    align-items: flex-end;
    z-index: 1000;
}

.bottom-sheet-modal {
    background: #ffffff;
    width: 100%;
    max-width: 600px;
    max-height: 85vh;
    border-top-left-radius: 20px;
    border-top-right-radius: 20px;
    display: flex;
    flex-direction: column;
    box-shadow: 0 -10px 25px rgba(0, 0, 0, 0.15);
    animation: slideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}

.tall-sheet {
    max-height: 92vh;
}

@keyframes slideUp {
    from { transform: translateY(100%); }
    to { transform: translateY(0); }
}

.sheet-handle-bar {
    width: 36px;
    height: 4px;
    background: #cbd5e1;
    border-radius: 2px;
    margin: 8px auto 0 auto;
}

.modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 16px;
    border-bottom: 1px solid #f1f5f9;
}

.modal-header h3 {
    margin: 0;
    font-size: 1.1rem;
    color: #1e293b;
}

.btn-close {
    background: #f1f5f9;
    border: none;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    font-size: 1rem;
    color: #64748b;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
}

.sub-tabs-bar {
    display: flex;
    border-bottom: 1px solid #e2e8f0;
    background: #f8fafc;
}

.sub-tab-btn {
    flex: 1;
    border: none;
    background: transparent;
    padding: 9px;
    font-size: 0.88rem;
    font-weight: 700;
    color: #64748b;
    cursor: pointer;
    border-bottom: 2px solid transparent;
}

.sub-tab-btn.active {
    color: #16a34a;
    border-bottom-color: #16a34a;
    background: #ffffff;
}

.summary-banner {
    background: #f0fdf4;
    border-bottom: 1px solid #dcfce7;
    padding: 10px 16px;
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.summary-banner-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.summary-banner-title {
    font-size: 0.88rem;
    font-weight: 700;
    color: #166534;
}

.summary-banner-content {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    font-size: 1rem;
    color: #14532d;
    font-weight: 600;
}

.summary-flavor-group {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.summary-flavor-badge {
    background: #ffffff;
    border: 1px solid #bbf7d0;
    padding: 3px 9px;
    border-radius: 6px;
    font-size: 0.9rem;
}

.summary-q-num,
.summary-total-num {
    color: #059669;
    font-size: 1.1rem;
    font-weight: 800;
}

.remain-inline {
    font-size: 0.8rem;
    color: #15803d;
    font-weight: 600;
}

.btn-copy-small {
    background: #f1f5f9;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    padding: 3px 8px;
    font-size: 0.75rem;
    color: #334155;
    cursor: pointer;
}

.btn-copy-small:disabled {
    opacity: 0.55;
    cursor: not-allowed;
}

.order-search-bar {
    display: flex;
    gap: 6px;
    padding: 8px 16px 0 16px;
}

.order-search-input {
    flex: 1;
    padding: 6px 10px;
    font-size: 0.85rem;
}

.btn-clear-filter {
    background: #e2e8f0;
    color: #334155;
    border: none;
    border-radius: 8px;
    padding: 0 10px;
    font-size: 0.82rem;
    cursor: pointer;
}

.modal-body {
    padding: 12px 16px 14px 16px;
    overflow-y: auto;
    max-height: 66vh;
}

.form-body {
    display: flex;
    flex-direction: column;
    gap: 13px;
}

.info-alert-box {
    background: #eff6ff;
    border: 1px solid #bfdbfe;
    color: #1e40af;
    padding: 10px;
    border-radius: 8px;
    font-size: 0.8rem;
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.form-group {
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.form-group label {
    font-size: 0.9rem;
    font-weight: 700;
    color: #334155;
}

.form-input,
.form-select {
    padding: 8px 10px;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    font-size: 0.9rem;
    background: #ffffff;
    color: #1e293b;
}

.flavor-input-row {
    display: flex;
    gap: 6px;
    align-items: center;
    margin-bottom: 6px;
}

.flex-2 {
    flex: 2;
    min-width: 0;
}

.flex-1 {
    flex: 1;
    min-width: 0;
}

.btn-add-flavor-full {
    width: 100%;
    background: #eff6ff;
    color: #2563eb;
    border: 1px dashed #93c5fd;
    padding: 7px;
    border-radius: 8px;
    font-size: 0.85rem;
    font-weight: 600;
    cursor: pointer;
    margin-top: 2px;
}

.btn-remove-flavor {
    background: #fee2e2;
    color: #dc2626;
    border: none;
    width: 30px;
    height: 34px;
    border-radius: 6px;
    font-size: 0.85rem;
    cursor: pointer;
    flex-shrink: 0;
}

.order-items-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.order-card-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px 12px;
    background: #f8fafc;
    border-radius: 10px;
    border: 1px solid #e2e8f0;
}

.ord-left {
    display: flex;
    flex-direction: column;
    gap: 5px;
    flex: 1;
}

.ord-name-line {
    display: flex;
    align-items: center;
    gap: 8px;
}

.ord-name {
    font-size: 1rem;
    font-weight: 700;
    color: #1e293b;
}

.append-tag {
    font-size: 0.72rem;
    font-weight: 700;
    color: #d97706;
    background: #fef3c7;
    padding: 2px 6px;
    border-radius: 4px;
}

.ord-flavor-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
}

.flv-tag {
    background: #ffffff;
    border: 1px solid #cbd5e1;
    padding: 2px 8px;
    border-radius: 6px;
    font-size: 0.82rem;
    color: #334155;
}

.q-num {
    color: #059669;
    font-size: 0.88rem;
}

.ord-right {
    display: flex;
    align-items: center;
    gap: 8px;
}

.ord-single-qty {
    font-size: 0.9rem;
    font-weight: 700;
    color: #0284c7;
    background: #e0f2fe;
    padding: 2px 8px;
    border-radius: 6px;
}

.ord-subtotal {
    font-size: 1rem;
    font-weight: 700;
    color: #059669;
}

.btn-del-user {
    background: #fee2e2;
    color: #dc2626;
    border: 1px solid #fca5a5;
    padding: 4px 8px;
    border-radius: 6px;
    font-size: 0.75rem;
    font-weight: 600;
    cursor: pointer;
}

.modal-footer {
    display: flex;
    justify-content: flex-end;
    align-items: center;
    padding: 12px 16px;
    border-top: 1px solid #f1f5f9;
    background: #f8fafc;
    border-bottom-left-radius: 20px;
    border-bottom-right-radius: 20px;
}

.modal-footer-column {
    flex-direction: column;
    gap: 8px;
}

.footer-total-row {
    width: 100%;
    display: flex;
    justify-content: flex-end;
    align-items: center;
}

.footer-action-row {
    width: 100%;
    display: flex;
    gap: 8px;
}

.action-btn {
    padding: 6px 10px;
    border-radius: 6px;
    border: none;
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
    text-align: center;
}

.btn-warning-solid {
    background-color: #d97706;
    color: #ffffff;
}

.btn-primary-solid {
    background-color: #2563eb;
    color: #ffffff;
}

.btn-danger-solid {
    background-color: #dc2626;
    color: #ffffff;
}

.w-100 {
    width: 100%;
    box-sizing: border-box;
}

.btn-submit-item {
    width: 100%;
    background: #16a34a;
    color: #ffffff;
    border: none;
    padding: 10px;
    border-radius: 8px;
    font-size: 0.98rem;
    font-weight: 700;
    cursor: pointer;
    text-align: center;
}

.btn-submit-item:hover:not(:disabled) {
    background: #15803d;
}

.btn-submit-item:disabled {
    opacity: 0.6;
    cursor: not-allowed;
}

.total-label {
    font-size: 0.95rem;
    color: #334155;
}

.total-value {
    font-size: 1.2rem;
    font-weight: 700;
    color: #dc2626;
    margin-left: 6px;
}

.loading-state,
.empty-state {
    text-align: center;
    padding: 24px 12px;
    color: #64748b;
    font-size: 0.9rem;
}

.text-danger {
    color: #dc2626 !important;
}
</style>
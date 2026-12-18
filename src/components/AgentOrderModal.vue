<template>
    <div v-if="modelValue" class="modal-backdrop" @click.self="closeModal">
        <div class="bottom-sheet-modal tall-sheet">
            <div class="sheet-handle-bar"></div>
            <div class="modal-header">
                <h3>代購訂單 - {{ agentForm.prdName }}</h3>
                <button type="button" class="btn-close" @click="closeModal">✕</button>
            </div>

            <div class="modal-body form-body">
                <div class="form-group">
                    <div class="label-with-radios">
                        <label><span class="text-danger">*</span> 代訂姓名來源</label>
                        <div class="radio-group-inline">
                            <label class="radio-label">
                                <input
                                    type="radio"
                                    value="new"
                                    v-model="agentForm.nameType"
                                    @change="handleAgentNameTypeChange"
                                />
                                新名字
                            </label>
                            <label class="radio-label">
                                <input
                                    type="radio"
                                    value="old"
                                    v-model="agentForm.nameType"
                                    :disabled="!agentForm.hasClosedHistory"
                                    @change="handleAgentNameTypeChange"
                                />
                                舊名字
                            </label>
                        </div>
                    </div>
                </div>

                <div class="form-group box-panel">
                    <div v-for="(agRow, idx) in agentForm.rows" :key="idx" class="flavor-input-row">
                        <input
                            v-if="agentForm.nameType === 'new'"
                            type="text"
                            v-model="agRow.name"
                            placeholder="姓名"
                            class="form-input flex-2"
                        />
                        <select
                            v-else
                            v-model="agRow.name"
                            class="form-select flex-2"
                        >
                            <option value="" disabled>請選擇姓名</option>
                            <option v-for="oldName in agentOldNames" :key="oldName" :value="oldName">
                                {{ oldName }}
                            </option>
                        </select>

                        <select
                            v-if="agentForm.isMultiFlavor"
                            v-model="agRow.flavor"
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
                            v-model="agRow.qty"
                            placeholder="數量"
                            class="form-input flex-1"
                        />

                        <button
                            v-if="agentForm.rows.length > 1"
                            type="button"
                            class="btn-remove-flavor"
                            @click="agentForm.rows.splice(idx, 1)"
                        >
                            ✕
                        </button>
                    </div>

                    <button
                        type="button"
                        class="btn-add-flavor-full"
                        @click="agentForm.rows.push({ name: '', flavor: '', qty: '' })"
                    >
                        ＋ 新增名字
                    </button>
                </div>
            </div>

            <div class="modal-footer">
                <button type="button" class="btn-submit-item" @click="submitAgentOrder" :disabled="submitting">
                    {{ submitting ? '送出中...' : '確認送出代購' }}
                </button>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import Swal from 'sweetalert2'
import { postGasData } from '../services/api.js'

const props = defineProps({
    modelValue: {
        type: Boolean,
        default: false
    },
    item: {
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

const emit = defineEmits(['update:modelValue', 'submitted'])

const submitting = ref(false)
const agentOldNames = ref([])
const agentForm = reactive({
    prdId: '',
    prdName: '',
    isMultiFlavor: false,
    hasClosedHistory: false,
    nameType: 'new',
    rows: [{ name: '', flavor: '', qty: '' }]
})

const validFlavors = computed(() => {
    if (!agentForm.prdId) return []
    return props.flavors.filter(
        f =>
            String(f.品項ID || f.ID || '') === String(agentForm.prdId) &&
            f.口味 &&
            String(f.口味).trim() !== ''
    )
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

watch(
    () => [props.modelValue, props.item],
    ([isOpen, row]) => {
        if (!isOpen || !row) return
        const hasFlavors = props.flavors.some(
            f =>
                String(f.品項ID || f.ID || '') === String(row.ID) &&
                f.口味 &&
                String(f.口味).trim() !== ''
        )
        const closedSameItems = props.items.filter(
            prd => prd.狀態 === '已結單' && prd.名稱 === row.名稱
        )

        agentForm.prdId = row.ID
        agentForm.prdName = row.名稱
        agentForm.isMultiFlavor = hasFlavors
        agentForm.hasClosedHistory = closedSameItems.length > 0
        agentForm.nameType = 'new'
        agentForm.rows = [{ name: '', flavor: '', qty: '' }]
        agentOldNames.value = []
    },
    { immediate: true }
)

const closeModal = () => {
    emit('update:modelValue', false)
}

const handleAgentNameTypeChange = async () => {
    agentForm.rows = [{ name: '', flavor: '', qty: '' }]

    if (agentForm.nameType === 'old' && agentOldNames.value.length === 0) {
        try {
            submitting.value = true
            const result = await postGasData({
                type: 'aguser',
                userId: props.userId,
                name: agentForm.prdName
            })
            if (result && result[0] && result[0].status === 'success') {
                const rawOrders = result[0].orders || {}
                agentOldNames.value = [
                    ...new Set(
                        Object.values(rawOrders)
                            .flat()
                            .map(entry => entry.姓名)
                            .filter(Boolean)
                    )
                ]
            }
        } catch (err) {
            console.error(err)
        } finally {
            submitting.value = false
        }
    }
}

const submitAgentOrder = async () => {
    const validRows = agentForm.rows.filter(r => r.name.trim() && Number(r.qty) > 0)
    if (validRows.length === 0) {
        await showSwalInfo('請填寫代訂姓名與有效數量')
        return
    }
    if (agentForm.isMultiFlavor && validRows.some(r => !r.flavor)) {
        await showSwalInfo('請為每筆代購選擇口味')
        return
    }

    const agOrders = validRows.map(r => ({
        orders: [{ flavor: agentForm.isMultiFlavor ? r.flavor : '', qty: r.qty }],
        name: r.name.trim(),
        id: r.name.trim(),
        item: agentForm.prdName
    }))

    try {
        submitting.value = true
        const result = await postGasData({
            type: 'agent',
            userId: props.userId,
            agOrders
        })

        if (result && result[0] && result[0].status === 'success') {
            await showSwalSuccess(result[0].alert || '代購成功！', '請到管理訂單查看訂單明細')
            closeModal()
            emit('submitted', { itemId: agentForm.prdId, name: agentForm.prdName })
        } else {
            await showSwalError('代訂失敗', result[0]?.alert || '請稍後再試')
        }
    } catch (err) {
        console.error(err)
        await showSwalError('系統異常')
    } finally {
        submitting.value = false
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

.label-with-radios {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
}

.radio-group-inline {
    display: flex;
    gap: 12px;
    align-items: center;
}

.radio-label {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 0.88rem !important;
    font-weight: 500 !important;
    color: #475569 !important;
    cursor: pointer;
}

.box-panel {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    padding: 10px;
    border-radius: 10px;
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

.text-danger {
    color: #dc2626 !important;
}
</style>
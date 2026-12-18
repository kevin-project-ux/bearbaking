<template>
    <div v-if="modelValue" class="modal-backdrop" @click.self="closeModal">
        <div class="bottom-sheet-modal tall-sheet">
            <div class="sheet-handle-bar"></div>
            <div class="modal-header">
                <div class="modal-title-group">
                    <h3>開啟團購</h3>
                    <span class="modal-subtitle">{{ item?.名稱 }}</span>
                </div>
                <button type="button" class="btn-close" @click="closeModal">✕</button>
            </div>

            <div class="modal-body form-body">
                <div class="ai-assistant-card">
                    <div class="ai-assistant-info">
                        <span class="ai-assistant-title">🪄 AI 文案助手</span>
                        <span class="ai-assistant-desc">自動依品項價格與限時生成吸引人的開團貼文</span>
                    </div>
                    <button
                        type="button"
                        class="btn-ai-generate"
                        @click="generateAiCartCopy"
                        :disabled="generatingAiCopy"
                    >
                        <span v-if="generatingAiCopy" class="mini-btn-spinner"></span>
                        <span>{{ generatingAiCopy ? '撰寫中...' : '一鍵生成' }}</span>
                    </button>
                </div>

                <div class="form-group box-panel">
                    <div class="label-with-radios">
                        <label>團購宣傳文案</label>
                        <div class="copy-toolbar-btns">
                            <button
                                type="button"
                                class="btn-copy-small btn-unit-fix"
                                @click="cyclePriceUnit"
                                :disabled="generatingAiCopy"
                                title="點擊切換價格後方單位"
                            >
                                🔧 修正單位 ({{ activePriceUnit }})
                            </button>
                            <button
                                v-if="manualPriceUnit"
                                type="button"
                                class="btn-copy-small"
                                @click="resetAutoPriceUnit"
                                :disabled="generatingAiCopy"
                                title="恢復依品項名稱自動判斷單位"
                            >
                                自動單位
                            </button>
                            <button
                                type="button"
                                class="btn-copy-small"
                                @click="resetCartTemplate"
                                :disabled="generatingAiCopy"
                                title="恢復預設開團文案"
                            >
                                ↺ 預設範本
                            </button>
                            <button
                                type="button"
                                class="btn-copy-small btn-copy-accent"
                                @click="copyCartText"
                                :disabled="!cartContentText.trim()"
                            >
                                📋 複製文案
                            </button>
                        </div>
                    </div>

                    <textarea
                        v-model="cartContentText"
                        rows="8"
                        class="form-input w-100 textarea-copy"
                        placeholder="請輸入團購內容..."
                    ></textarea>

                    <div class="textarea-meta-footer">
                        <span class="hint-text">送出後將透過 LINE 選擇目標群組發送</span>
                        <span class="char-count-badge">{{ cartContentText.length }} 字</span>
                    </div>
                </div>
            </div>

            <div class="modal-footer">
                <button
                    type="button"
                    class="btn-submit-item btn-line-share"
                    @click="shareCartToLine"
                    :disabled="!cartContentText.trim() || generatingAiCopy"
                >
                    🚀 開啟並分享團購
                </button>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import Swal from 'sweetalert2'
import { postGasData } from '../services/api.js'

const UNIT_OPTIONS = ['份', '個', '顆', '條', '盒', '包', '組', '罐', '斤', '桶', '袋', '杯']

const props = defineProps({
    modelValue: {
        type: Boolean,
        default: false
    },
    item: {
        type: Object,
        default: null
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

const emit = defineEmits(['update:modelValue', 'shared'])

const cartContentText = ref('')
const generatingAiCopy = ref(false)
const manualPriceUnit = ref('')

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

const hasValidDeadline = (row) =>
    Boolean(
        row &&
            row.限時開始 &&
            row.限時結束 &&
            row.限時開始 !== '---' &&
            row.限時結束 !== '---'
    )

const inferItemUnit = (row) => {
    if (!row) return '份'
    const flvs = props.flavors.filter(val => String(val.品項ID) === String(row.ID))
    const flavorNames = flvs.map(f => f.口味 || '').join(' ')
    const text = `${String(row.名稱 || '')} ${flavorNames}`.trim()
    if (!text) return '份'

    if (/水餃|餛飩|禮盒|綜合|組合|餐盒|伴手禮|一組|兩組/.test(text)) return '盒'
    if (/吐司|蛋糕捲|瑞士捲|生乳捲|蛋捲|法棍|長條/.test(text)) return '條'
    if (/鍋貼|麵包|湯圓|包子|饅頭|蛋黃酥|鳳梨酥|泡芙|甜甜圈|麻糬|丸子/.test(text)) return '顆'
    if (/餅乾|果乾|肉乾|豆乾|鐵蛋|洋芋片|沖泡|包/.test(text)) return '包'
    if (/豆漿|孟婆湯/.test(text)) return '罐'
    if (/手工湯圓/.test(text)) return '斤'
    if (/鮮奶酪/.test(text)) return '桶'
    if (/紅豆湯/.test(text)) return '袋'
    if (/杯|飲|奶|茶|咖啡/.test(text)) return '杯'
    if (/個/.test(text)) return '個'

    return '份'
}

const activePriceUnit = computed(() => {
    if (manualPriceUnit.value) return manualPriceUnit.value
    return inferItemUnit(props.item)
})

const buildItemPriceAndDeadline = (row, customUnit = '') => {
    const unit = customUnit || inferItemUnit(row)
    let priceText = ''
    const flvs = props.flavors.filter(val => String(val.品項ID) === String(row.ID))

    if (flvs.length > 0) {
        flvs.forEach((item, i) => {
            if (row.售價 === '---') {
                priceText += i === 0 ? `${item.價格}元/${unit}` : `、${item.價格}元/${unit}`
                priceText += `(${item.口味}`
                if (Number(item.限量) > 0) priceText += `，限量${item.限量}${unit}`
                priceText += `)`
            } else {
                priceText += `${row.售價}元/${unit}`
                if (Number(item.限量) > 0) priceText += `(限量${item.限量}${unit})`
            }
        })
    }

    const deadlineText = hasValidDeadline(row) ? `${row.限時開始} ~ ${row.限時結束}` : ''
    return { priceText, deadlineText, unit }
}

const getNextWeekDeliveryText = () => {
    const target = new Date()
    target.setDate(target.getDate() + 7)
    const weekDays = ['日', '一', '二', '三', '四', '五', '六']
    const month = target.getMonth() + 1
    const date = target.getDate()
    const dayName = weekDays[target.getDay()]
    return `${month}/${date}星期${dayName}依照下單順序出貨🚚`
}

const composeCartTemplateText = (row, customUnit = '') => {
    if (!row) return ''
    const { priceText, deadlineText } = buildItemPriceAndDeadline(row, customUnit)

    let text = `親愛的朋友們~\n開團【${row.名稱}】\n想吃的人客記得下單喔\n`
    if (priceText) text += `價格：${priceText}\n`
    if (deadlineText) text += `限時：${deadlineText}\n`
    text += `下單後才會開始製作請耐心等待❤️\n`
    text += getNextWeekDeliveryText()
    return text
}

watch(
    () => [props.modelValue, props.item],
    ([isOpen, row]) => {
        if (isOpen && row) {
            manualPriceUnit.value = ''
            cartContentText.value = composeCartTemplateText(row, '')
        }
    },
    { immediate: true }
)

const closeModal = () => {
    emit('update:modelValue', false)
}

const cyclePriceUnit = () => {
    if (!props.item) return
    const idx = UNIT_OPTIONS.indexOf(activePriceUnit.value)
    const nextUnit = UNIT_OPTIONS[idx === -1 ? 0 : (idx + 1) % UNIT_OPTIONS.length]
    manualPriceUnit.value = nextUnit
    cartContentText.value = composeCartTemplateText(props.item, nextUnit)
}

const resetAutoPriceUnit = () => {
    if (!props.item) return
    manualPriceUnit.value = ''
    cartContentText.value = composeCartTemplateText(props.item, '')
}

const resetCartTemplate = () => {
    if (!props.item) return
    cartContentText.value = composeCartTemplateText(props.item, manualPriceUnit.value)
}

const generateAiCartCopy = async () => {
    if (!props.item) return
    const { priceText, deadlineText } = buildItemPriceAndDeadline(props.item, manualPriceUnit.value)

    try {
        generatingAiCopy.value = true
        const result = await postGasData({
            type: 'aiwrite',
            userId: props.userId,
            id: props.item.ID,
            name: props.item.名稱,
            price: priceText,
            deadline: deadlineText
        })

        if (result && result[0] && result[0].status === 'success') {
            cartContentText.value = result[0].text || ''
        } else {
            await showSwalError('AI 文案生成失敗', result[0]?.alert || '撰寫失敗，已達每月使用上限！')
        }
    } catch (err) {
        console.error(err)
        await showSwalError('AI 文案生成異常')
    } finally {
        generatingAiCopy.value = false
    }
}

const copyCartText = async () => {
    try {
        await navigator.clipboard.writeText(cartContentText.value)
        await showSwalSuccess('已複製團購文案！')
    } catch {
        await showSwalInfo('複製失敗，請手動選取複製')
    }
}

const shareCartToLine = async () => {
    const text = cartContentText.value.trim()
    if (!text) return

    try {
        if (window.liff && window.liff.isInClient()) {
            const result = await window.liff.shareTargetPicker([{ type: 'text', text }])
            if (result && result.status !== 'cancel') {
                await showSwalSuccess('開團成功！', '請回到分享該群組查看訊息哦！')
                emit('shared', props.item)
                closeModal()
            }
        } else {
            await navigator.clipboard.writeText(text)
            await showSwalSuccess('已複製開團文案（非 LINE 內建瀏覽器環境）', text)
        }
    } catch (e) {
        if (e?.code !== 'USER_CANCEL') console.error('分享失敗:', e)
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

@keyframes spinRing {
    to { transform: rotate(360deg); }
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

.modal-title-group {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-width: 0;
    flex: 1;
}

.modal-subtitle {
    font-size: 0.85rem;
    font-weight: 600;
    color: #059669;
    background: #ecfdf5;
    padding: 2px 8px;
    border-radius: 6px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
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

.box-panel {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    padding: 10px;
    border-radius: 10px;
}

.hint-text {
    font-size: 0.75rem;
    font-weight: 500;
    color: #64748b;
}

.form-input {
    padding: 8px 10px;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    font-size: 0.9rem;
    background: #ffffff;
    color: #1e293b;
}

.w-100 {
    width: 100%;
    box-sizing: border-box;
}

.ai-assistant-card {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    background: linear-gradient(135deg, #eff6ff 0%, #f0f9ff 100%);
    border: 1px solid #bfdbfe;
    border-radius: 10px;
    padding: 10px 12px;
}

.ai-assistant-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
}

.ai-assistant-title {
    font-size: 0.9rem;
    font-weight: 700;
    color: #1e3a8a;
}

.ai-assistant-desc {
    font-size: 0.75rem;
    color: #475569;
    line-height: 1.3;
}

.btn-ai-generate {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    background: #2563eb;
    color: #ffffff;
    border: none;
    padding: 7px 13px;
    border-radius: 8px;
    font-size: 0.82rem;
    font-weight: 700;
    cursor: pointer;
    white-space: nowrap;
    flex-shrink: 0;
    box-shadow: 0 1px 3px rgba(37, 99, 235, 0.25);
}

.btn-ai-generate:hover:not(:disabled) {
    background: #1d4ed8;
}

.btn-ai-generate:disabled {
    opacity: 0.65;
    cursor: not-allowed;
}

.mini-btn-spinner {
    width: 12px;
    height: 12px;
    border: 2px solid rgba(255, 255, 255, 0.4);
    border-top-color: #ffffff;
    border-radius: 50%;
    animation: spinRing 0.75s linear infinite;
}

.copy-toolbar-btns {
    display: flex;
    align-items: center;
    gap: 5px;
    flex-wrap: wrap;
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

.btn-unit-fix {
    background: #fef3c7;
    border-color: #fcd34d;
    color: #92400e;
    font-weight: 700;
}

.btn-copy-accent {
    background: #ecfdf5;
    border-color: #a7f3d0;
    color: #047857;
    font-weight: 600;
}

.textarea-copy {
    line-height: 1.55;
    resize: vertical;
    font-size: 0.9rem;
    border-color: #cbd5e1;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.textarea-copy:focus {
    outline: none;
    border-color: #16a34a;
    box-shadow: 0 0 0 3px rgba(22, 163, 74, 0.12);
}

.textarea-meta-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 2px;
}

.char-count-badge {
    font-size: 0.74rem;
    font-weight: 600;
    color: #64748b;
    background: #e2e8f0;
    padding: 1px 7px;
    border-radius: 999px;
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
</style>
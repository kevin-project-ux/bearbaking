<template>
    <!-- 新增團購項目 -->
    <div v-if="mode === 'add' && modelValue" class="modal-backdrop" @click.self="closeModal">
        <div class="bottom-sheet-modal tall-sheet">
            <div class="sheet-handle-bar"></div>
            <div class="modal-header">
                <h3>新增團購項目</h3>
                <button type="button" class="btn-close" @click="closeModal">✕</button>
            </div>

            <div class="modal-body form-body">
                <div class="form-group">
                    <div class="label-with-radios">
                        <label><span class="text-danger">*</span> 品項名稱</label>
                        <div class="radio-group-inline">
                            <label class="radio-label">
                                <input
                                    type="radio"
                                    value="new"
                                    v-model="newItemForm.itemType"
                                    @change="handleItemTypeChange"
                                />
                                新品項
                            </label>
                            <label class="radio-label">
                                <input
                                    type="radio"
                                    value="old"
                                    v-model="newItemForm.itemType"
                                    @change="handleItemTypeChange"
                                />
                                舊品項
                            </label>
                        </div>
                    </div>

                    <div v-if="newItemForm.itemType === 'new'" class="input-with-ai">
                        <input
                            type="text"
                            v-model="newItemForm.name"
                            placeholder="請輸入品項名稱"
                            class="form-input flex-1"
                        />
                        <button
                            type="button"
                            class="btn-ai-tool btn-ai-magic"
                            title="AI 命名助手"
                            @click="handleAiHelp('ainame')"
                        >
                            🪄
                        </button>
                        <button
                            type="button"
                            class="btn-ai-tool btn-ai-desc"
                            title="AI 命名說明"
                            @click="showAiDescription"
                        >
                            ℹ️
                        </button>
                    </div>

                    <div v-if="newItemForm.itemType === 'new' && aiNameOptions.length > 0" class="ai-options-box">
                        <span
                            v-for="(opt, idx) in aiNameOptions"
                            :key="idx"
                            class="ai-option-chip"
                            @click="newItemForm.name = opt"
                        >
                            {{ opt }}
                        </span>
                    </div>

                    <div v-if="newItemForm.itemType === 'old'" ref="oldPickerRef" class="old-item-picker">
                        <div class="old-item-input-wrap">
                            <input
                                type="text"
                                v-model="oldItemSearch"
                                @focus="openOldDropdown"
                                @click="openOldDropdown"
                                placeholder="搜尋或選擇歷史品項..."
                                class="form-input flex-1"
                            />
                            <button
                                v-if="oldItemSearch"
                                type="button"
                                class="btn-clear-search"
                                aria-label="清除搜尋字"
                                @mousedown.prevent="clearOldItemSearch"
                            >
                                ✕
                            </button>
                        </div>
                        <div v-if="showOldDropdown" class="old-item-dropdown">
                            <div
                                v-for="old in filteredOldItems"
                                :key="old.ID"
                                class="old-item-option"
                                :class="{ active: String(newItemForm.selectedOldId) === String(old.ID) }"
                                @click="selectOldItemOption(old)"
                            >
                                {{ old.名稱 }}
                            </div>
                            <div v-if="filteredOldItems.length === 0" class="old-item-empty">
                                找不到符合的歷史品項
                            </div>
                        </div>
                    </div>
                </div>

                <div class="form-group">
                    <label>團購期間</label>
                    <div class="form-row">
                        <div class="half">
                            <span class="sub-input-label">起始時間</span>
                            <input
                                type="text"
                                :value="newItemForm.startDate"
                                v-flatpickr="{ form: newItemForm, field: 'startDate', endField: 'endDate', minToday: true }"
                                placeholder="請選擇起始日期"
                                class="form-input w-100 datepickr"
                            />
                        </div>
                        <div class="half">
                            <span class="sub-input-label">結束時間</span>
                            <input
                                type="text"
                                :value="newItemForm.endDate"
                                v-flatpickr="{ form: newItemForm, field: 'endDate', minToday: true }"
                                placeholder="請選擇結束日期"
                                class="form-input w-100 datepickr"
                            />
                        </div>
                    </div>
                </div>

                <div class="form-group">
                    <div class="label-with-radios">
                        <label>口味選擇</label>
                        <div class="radio-group-inline">
                            <label class="radio-label">
                                <input type="radio" value="single" v-model="newItemForm.flavorType" />
                                單口味
                            </label>
                            <label class="radio-label">
                                <input type="radio" value="multiple" v-model="newItemForm.flavorType" />
                                多口味
                            </label>
                        </div>
                    </div>
                </div>

                <div v-if="newItemForm.flavorType === 'single'" class="form-group box-panel">
                    <label><span class="text-danger">*</span> 價格與限量 <span class="hint-text">(※ 0為不限量)</span></label>
                    <div class="form-row">
                        <div class="half">
                            <input
                                type="number"
                                min="1"
                                v-model="newItemForm.price"
                                placeholder="價格"
                                class="form-input w-100"
                            />
                        </div>
                        <div class="half">
                            <input
                                type="number"
                                min="0"
                                v-model="newItemForm.singleLimit"
                                placeholder="數量 (0不限)"
                                class="form-input w-100"
                            />
                        </div>
                    </div>
                </div>

                <div v-else class="form-group box-panel">
                    <label><span class="text-danger">*</span> 口味與限量 <span class="hint-text">(※ 0為不限量)</span></label>
                    <div v-for="(flv, index) in newItemForm.flavors" :key="index" class="flavor-input-row">
                        <input
                            type="number"
                            min="1"
                            v-model="flv.price"
                            placeholder="價格"
                            class="form-input flex-1"
                        />
                        <input
                            type="text"
                            v-model="flv.name"
                            placeholder="口味"
                            class="form-input flex-2"
                        />
                        <input
                            type="number"
                            min="0"
                            v-model="flv.limit"
                            placeholder="數量"
                            class="form-input flex-1"
                        />
                        <button
                            v-if="newItemForm.flavors.length > 2"
                            type="button"
                            class="btn-remove-flavor"
                            @click="newItemForm.flavors.splice(index, 1)"
                        >
                            ✕
                        </button>
                    </div>
                    <button
                        type="button"
                        class="btn-add-flavor-full"
                        @click="newItemForm.flavors.push({ price: '', name: '', limit: 0 })"
                    >
                        ＋ 新增口味
                    </button>
                </div>

                <div class="form-group">
                    <label>圖片 <span class="hint-text">(最多 3 張，單張限 5MB 內 .jpg/.png)</span></label>
                    <input
                        type="file"
                        multiple
                        accept=".jpg, .jpeg, .png"
                        @change="(e) => handleImageUpload(e, 'add')"
                        class="form-input file-input-custom"
                    />
                    <div v-if="newItemForm.images.length > 0" class="image-preview-grid">
                        <div v-for="(img, idx) in newItemForm.images" :key="idx" class="preview-thumb-box">
                            <img :src="img.previewUrl" alt="預覽圖" />
                            <button type="button" class="btn-remove-img" @click="newItemForm.images.splice(idx, 1)">✕</button>
                        </div>
                    </div>
                    <div v-if="newItemForm.images.length > 0" class="file-count-text">
                        已選擇 {{ newItemForm.images.length }} 張圖片
                    </div>
                </div>

                <div class="more-options-section">
                    <button type="button" class="btn-toggle-more" @click="showMoreOptions = !showMoreOptions">
                        更多選項 <span>{{ showMoreOptions ? '▴' : '▾' }}</span>
                    </button>

                    <div v-if="showMoreOptions" class="more-options-panel">
                        <div class="form-group">
                            <label>行程</label>
                            <div class="radio-group-inline wrap-radios">
                                <label class="radio-label">
                                    <input type="radio" value="" v-model="newItemForm.scheduleType" />
                                    不設定
                                </label>
                                <label class="radio-label">
                                    <input type="radio" value="group_time" v-model="newItemForm.scheduleType" />
                                    依團購期間
                                </label>
                                <label class="radio-label">
                                    <input type="radio" value="custom_time" v-model="newItemForm.scheduleType" />
                                    自訂時間
                                </label>
                            </div>
                        </div>

                        <div v-if="newItemForm.scheduleType === 'custom_time'" class="form-group mt-2">
                            <label>時間設定</label>
                            <div class="form-row">
                                <div class="half">
                                    <span class="sub-input-label">行程起始</span>
                                    <input
                                        type="text"
                                        :value="newItemForm.scheduleStartDate"
                                        v-flatpickr="{ form: newItemForm, field: 'scheduleStartDate', endField: 'scheduleEndDate', minToday: true }"
                                        placeholder="請選擇行程起始"
                                        class="form-input w-100 datepickr"
                                    />
                                </div>
                                <div class="half">
                                    <span class="sub-input-label">行程結束</span>
                                    <input
                                        type="text"
                                        :value="newItemForm.scheduleEndDate"
                                        v-flatpickr="{ form: newItemForm, field: 'scheduleEndDate', minToday: true }"
                                        placeholder="請選擇行程結束"
                                        class="form-input w-100 datepickr"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="modal-footer">
                <button type="button" class="btn-submit-item" @click="submitAddItem" :disabled="submittingItem">
                    {{ submittingItem ? '建立中...' : '建立團購' }}
                </button>
            </div>
        </div>
    </div>

    <!-- 維護 / 編輯團購項目 -->
    <div v-else-if="mode === 'edit' && modelValue" class="modal-backdrop" @click.self="closeModal">
        <div class="bottom-sheet-modal tall-sheet">
            <div class="sheet-handle-bar"></div>
            <div class="modal-header">
                <h3>維護團購項目</h3>
                <button type="button" class="btn-close" @click="closeModal">✕</button>
            </div>

            <div class="modal-body form-body">
                <div class="form-group">
                    <label><span class="text-danger">*</span> 品項名稱</label>
                    <input type="text" :value="editForm.name" disabled class="form-input w-100 input-disabled" />
                </div>

                <div class="form-group">
                    <label>團購期間</label>
                    <div class="form-row">
                        <div class="half">
                            <span class="sub-input-label">起始時間</span>
                            <input
                                id="editStartDate"
                                type="text"
                                :value="editForm.editStartDate"
                                v-flatpickr="{ form: editForm, field: 'editStartDate', endField: 'editEndDate', minToday: true }"
                                placeholder="請選擇起始日期"
                                class="form-input w-100 datepickr"
                            />
                        </div>
                        <div class="half">
                            <span class="sub-input-label">結束時間</span>
                            <input
                                id="editEndDate"
                                type="text"
                                :value="editForm.editEndDate"
                                v-flatpickr="{ form: editForm, field: 'editEndDate', minToday: true }"
                                placeholder="請選擇結束日期"
                                class="form-input w-100 datepickr"
                            />
                        </div>
                    </div>
                </div>

                <div v-if="editForm.flavorType === 'single'" class="form-group box-panel">
                    <label><span class="text-danger">*</span> 價格與限量 <span class="hint-text">(※ 0為不限量)</span></label>
                    <div class="form-row">
                        <div class="half">
                            <input
                                type="number"
                                min="1"
                                v-model="editForm.editPrice"
                                placeholder="價格"
                                class="form-input w-100"
                            />
                        </div>
                        <div class="half">
                            <input
                                type="number"
                                min="0"
                                v-model="editForm.editNum"
                                placeholder="數量"
                                class="form-input w-100"
                            />
                        </div>
                    </div>
                </div>

                <div v-else class="form-group box-panel">
                    <label><span class="text-danger">*</span> 口味與限量 <span class="hint-text">(※ 0為不限量)</span></label>
                    <div v-for="(flv, index) in editForm.flavors" :key="index" class="flavor-input-row">
                        <input
                            type="number"
                            min="1"
                            v-model="flv.price"
                            placeholder="價格"
                            class="form-input flex-1"
                        />
                        <input
                            type="text"
                            v-model="flv.name"
                            placeholder="口味"
                            class="form-input flex-2"
                        />
                        <input
                            type="number"
                            min="0"
                            v-model="flv.limit"
                            placeholder="數量"
                            class="form-input flex-1"
                        />
                        <button
                            v-if="editForm.flavors.length > 1"
                            type="button"
                            class="btn-remove-flavor"
                            @click="editForm.flavors.splice(index, 1)"
                        >
                            ✕
                        </button>
                    </div>
                    <button
                        type="button"
                        class="btn-add-flavor-full"
                        @click="editForm.flavors.push({ price: '', name: '', limit: 0 })"
                    >
                        ＋ 新增口味
                    </button>
                </div>

                <div class="form-group">
                    <label>圖片 <span class="hint-text">(最多 3 張 .jpg/.png)</span></label>
                    <input
                        type="file"
                        multiple
                        accept=".jpg, .jpeg, .png"
                        @change="(e) => handleImageUpload(e, 'edit')"
                        class="form-input file-input-custom"
                    />
                    <div v-if="editForm.images.length > 0" class="image-preview-grid">
                        <div v-for="(img, idx) in editForm.images" :key="idx" class="preview-thumb-box">
                            <img :src="img.previewUrl" alt="預覽圖" />
                            <button type="button" class="btn-remove-img" @click="editForm.images.splice(idx, 1)">✕</button>
                        </div>
                    </div>
                    <div v-if="editForm.images.length > 0" class="file-count-text">
                        已選擇 {{ editForm.images.length }} 張圖片
                    </div>
                </div>
            </div>

            <div class="modal-footer">
                <button type="button" class="btn-submit-item" @click="submitEditItem" :disabled="submittingItem">
                    {{ submittingItem ? '儲存中...' : '編輯團購' }}
                </button>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import Swal from 'sweetalert2'
import flatpickr from 'flatpickr'
import 'flatpickr/dist/flatpickr.min.css'
import { MandarinTraditional } from 'flatpickr/dist/l10n/zh-tw.js'
import { postGasData } from '../services/api.js'

const CLOUDINARY_BASE_URL = 'https://res.cloudinary.com/dwavqm0sh/image/upload/'

const props = defineProps({
    modelValue: {
        type: Boolean,
        default: false
    },
    mode: {
        type: String,
        default: 'add' // 'add' | 'edit'
    },
    editRow: {
        type: Object,
        default: null
    },
    reopenPreset: {
        type: Object,
        default: null
    },
    items: {
        type: Array,
        default: () => []
    },
    oldItems: {
        type: Array,
        default: () => []
    },
    flavors: {
        type: Array,
        default: () => []
    },
    unifiedImagesByName: {
        type: Object,
        default: () => new Map()
    },
    userId: {
        type: String,
        default: ''
    }
})

const emit = defineEmits(['update:modelValue', 'saved'])

const submittingItem = ref(false)
const showMoreOptions = ref(false)
const aiNameOptions = ref([])
const pickerMap = new Map()

const pad2 = (n) => String(n).padStart(2, '0')

const normalizeDateTime = (val) => {
    if (!val || val === '---') return ''

    if (val instanceof Date) {
        if (Number.isNaN(val.getTime())) return ''
        return `${val.getFullYear()}-${pad2(val.getMonth() + 1)}-${pad2(val.getDate())} ${pad2(val.getHours())}:${pad2(val.getMinutes())}`
    }

    const raw = String(val).trim()
    if (!raw || raw === '---') return ''

    const match = raw.match(
        /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s](\d{1,2}):(\d{1,2})(?::\d{1,2}(?:\.\d+)?)?)?(Z|[+-]\d{2}:?\d{2})?$/i
    )

    if (match) {
        const [, y, m, d, hh = '00', mm = '00', tz] = match
        if (tz) {
            const parsed = new Date(raw)
            if (!Number.isNaN(parsed.getTime())) {
                return `${parsed.getFullYear()}-${pad2(parsed.getMonth() + 1)}-${pad2(parsed.getDate())} ${pad2(parsed.getHours())}:${pad2(parsed.getMinutes())}`
            }
        }
        return `${y}-${pad2(m)}-${pad2(d)} ${pad2(hh)}:${pad2(mm)}`
    }

    const fallback = new Date(raw)
    if (!Number.isNaN(fallback.getTime())) {
        return `${fallback.getFullYear()}-${pad2(fallback.getMonth() + 1)}-${pad2(fallback.getDate())} ${pad2(fallback.getHours())}:${pad2(fallback.getMinutes())}`
    }

    return ''
}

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

const vFlatpickr = {
    mounted(el, binding) {
        const {
            form,
            field,
            endField,
            enableTime = true,
            dateFormat = 'Y-m-d H:i',
            minToday = false,
            maxToday = false,
            maxDate = null
        } = binding.value || {}

        if (!form || !field) return

        const normalizedInit = normalizeDateTime(form[field])
        if (normalizedInit) {
            form[field] = normalizedInit
        }

        const syncDateValue = (dateStr) => {
            const cleanStr = normalizeDateTime(dateStr)
            form[field] = cleanStr
            if (endField) {
                const endFp = pickerMap.get(endField)
                if (endFp) {
                    endFp.set('minDate', cleanStr || null)
                    if (form[endField] && cleanStr && form[endField] < cleanStr) {
                        form[endField] = cleanStr
                        endFp.setDate(cleanStr, false)
                    }
                }
            }
        }

        const options = {
            locale: MandarinTraditional,
            enableTime,
            time_24hr: true,
            dateFormat,
            disableMobile: true,
            defaultDate: form[field] || null,
            onChange: (_selectedDates, dateStr) => {
                syncDateValue(dateStr)
            },
            onClose: (_selectedDates, dateStr) => {
                syncDateValue(dateStr)
            }
        }

        if (minToday) options.minDate = 'today'
        if (maxDate) {
            options.maxDate = maxDate
        } else if (maxToday) {
            options.maxDate = 'today'
        }

        const instance = flatpickr(el, options)
        el._fpInstance = instance
        pickerMap.set(field, instance)
    },
    updated(el, binding) {
        const { form, field, maxDate = null } = binding.value || {}
        const instance = el._fpInstance
        if (!instance || !form || !field || instance.isOpen) return
        if (maxDate) instance.set('maxDate', maxDate)

        const normalizedVal = normalizeDateTime(form[field])
        if (form[field] !== normalizedVal) {
            form[field] = normalizedVal
        }
        if (instance.input.value !== normalizedVal) {
            instance.setDate(normalizedVal || '', false)
        }
    },
    unmounted(el, binding) {
        const { field } = binding.value || {}
        if (field) pickerMap.delete(field)
        if (el._fpInstance) {
            el._fpInstance.destroy()
            delete el._fpInstance
        }
    }
}

const newItemForm = reactive({
    itemType: 'new',
    selectedOldId: '',
    name: '',
    startDate: '',
    endDate: '',
    flavorType: 'single',
    price: '',
    singleLimit: 0,
    flavors: [
        { price: '', name: '', limit: 0 },
        { price: '', name: '', limit: 0 }
    ],
    images: [],
    scheduleType: '',
    scheduleStartDate: '',
    scheduleEndDate: ''
})

const editForm = reactive({
    id: '',
    name: '',
    flavorType: 'single',
    editStartDate: '',
    editEndDate: '',
    editPrice: '',
    editNum: 0,
    flavors: [],
    images: []
})

const isValidImageFilename = (name) => {
    const s = String(name || '').trim()
    if (!s || s === '---') return false
    const lower = s.toLowerCase()
    if (lower.includes('.undefined') || lower.endsWith('undefined') || lower === 'null') return false
    return true
}

const sanitizeImageUrls = (urls = []) =>
    (Array.isArray(urls) ? urls : []).filter((url) => isValidImageFilename(url))

const getFlavorRecords = (itemId, sourceFlavors = props.flavors) =>
    sourceFlavors.filter(f => String(f.品項ID || f.ID || '') === String(itemId))

const getValidFlavors = (itemId, sourceFlavors = props.flavors) =>
    getFlavorRecords(itemId, sourceFlavors).filter(f => {
        const flavorName = f.口味 ?? f.flavor ?? ''
        return String(flavorName).trim() !== ''
    })

const parseRawImageString = (rawImgStr) => {
    if (!rawImgStr || String(rawImgStr).trim() === '') return []
    return String(rawImgStr)
        .split('|')
        .map(s => s.trim())
        .filter(isValidImageFilename)
        .map(filename => (filename.startsWith('http') ? filename : `${CLOUDINARY_BASE_URL}${filename}`))
}

const getRawImageByItemId = (itemId, sourceFlavors = props.flavors) => {
    const recs = getFlavorRecords(itemId, sourceFlavors)
    return recs.map(r => r.圖片).find(img => isValidImageFilename(img)) || ''
}

const getItemImageUrls = (itemId, itemName = '') => {
    const directRaw = getRawImageByItemId(itemId)
    if (directRaw) return sanitizeImageUrls(parseRawImageString(directRaw))

    const targetItem =
        props.items.find(i => String(i.ID) === String(itemId)) ||
        props.oldItems.find(i => String(i.ID) === String(itemId))
    const targetName = String(itemName || targetItem?.名稱 || '').trim()
    if (!targetName) return []

    return sanitizeImageUrls(props.unifiedImagesByName?.get(targetName) || [])
}

const getSingleItemLimit = (itemId) => {
    const item = props.items.find(i => String(i.ID) === String(itemId))
    if (item && Number(item.限量) > 0) return Number(item.限量)
    const flvRec = getFlavorRecords(itemId)[0]
    const flvLimit = Number(flvRec?.限量 ?? flvRec?.num) || 0
    if (flvLimit > 0) return flvLimit
    return 0
}

const hasValidDeadline = (row) =>
    Boolean(row && row.限時開始 && row.限時結束 && row.限時開始 !== '---' && row.限時結束 !== '---')

const uniqueOldItems = computed(() => {
    const sourceList = props.oldItems.length > 0 ? props.oldItems : props.items
    const seen = new Set()
    return sourceList.filter(item => {
        const name = String(item.名稱 || '').trim()
        if (!name || seen.has(name)) return false
        seen.add(name)
        return true
    })
})

const mapUrlsToFormImages = (imgUrls = []) =>
    sanitizeImageUrls(imgUrls)
        .slice(0, 3)
        .map(url => ({
            filename: url.replace(CLOUDINARY_BASE_URL, ''),
            mimeType: 'uploaded',
            data: '',
            previewUrl: url
        }))

const resetAddForm = () => {
    newItemForm.itemType = 'new'
    newItemForm.selectedOldId = ''
    newItemForm.name = ''
    newItemForm.startDate = ''
    newItemForm.endDate = ''
    newItemForm.flavorType = 'single'
    newItemForm.price = ''
    newItemForm.singleLimit = 0
    newItemForm.flavors = [
        { price: '', name: '', limit: 0 },
        { price: '', name: '', limit: 0 }
    ]
    newItemForm.images = []
    newItemForm.scheduleType = ''
    newItemForm.scheduleStartDate = ''
    newItemForm.scheduleEndDate = ''
    showMoreOptions.value = false
    aiNameOptions.value = []
    oldItemSearch.value = ''
    selectedOldName.value = ''
    showOldDropdown.value = false
}

const applyReopenPreset = (preset) => {
    resetAddForm()
    const hRow = preset?.row
    if (!hRow) return

    const panelFlavors = Array.isArray(preset.flavors) ? preset.flavors : []
    newItemForm.itemType = 'new'
    newItemForm.name = hRow.名稱 || ''

    const fallbackFlvRecs =
        panelFlavors.length > 0 ? panelFlavors : getFlavorRecords(hRow.ID)
    const validMultiFlvs = fallbackFlvRecs.filter(f => {
        const fName = f.口味 ?? f.flavor ?? ''
        return String(fName).trim() !== ''
    })

    if (hRow.售價 === '---' || validMultiFlvs.length > 0) {
        newItemForm.flavorType = 'multiple'
        newItemForm.flavors =
            validMultiFlvs.length > 0
                ? validMultiFlvs.map(f => ({
                      price: f.價格 ?? f.price ?? '',
                      name: f.口味 ?? f.flavor ?? '',
                      limit: Number(f.限量 ?? f.num) || 0
                  }))
                : [
                      { price: '', name: '', limit: 0 },
                      { price: '', name: '', limit: 0 }
                  ]
    } else {
        newItemForm.flavorType = 'single'
        newItemForm.price = hRow.售價 || ''
        const limitFromRow = Number(hRow.限量) || 0
        const limitFromFlv = Number(fallbackFlvRecs[0]?.限量 ?? fallbackFlvRecs[0]?.num) || 0
        newItemForm.singleLimit = limitFromRow > 0 ? limitFromRow : limitFromFlv
    }

    const rawFromHistory = fallbackFlvRecs
        .map(r => r.圖片)
        .find(img => isValidImageFilename(img))

    let imgUrls = rawFromHistory ? parseRawImageString(rawFromHistory) : []
    if (imgUrls.length === 0) {
        imgUrls = getItemImageUrls(hRow.ID, hRow.名稱)
    }
    if (imgUrls.length === 0 && hRow.名稱) {
        const sameNamePrds = props.items.filter(
            p => p.名稱 === hRow.名稱 && String(p.ID) !== String(hRow.ID)
        )
        for (const other of sameNamePrds) {
            const otherRaw = getFlavorRecords(other.ID)
                .map(r => r.圖片)
                .find(img => isValidImageFilename(img))
            if (otherRaw) {
                imgUrls = parseRawImageString(otherRaw)
                break
            }
        }
    }

    newItemForm.images = mapUrlsToFormImages(imgUrls)
}

const populateEditForm = async (row) => {
    if (!row) return
    const validFlvs = getValidFlavors(row.ID)
    const firstFlv = getFlavorRecords(row.ID)[0]

    editForm.id = row.ID
    editForm.name = row.名稱 || ''
    editForm.editStartDate = hasValidDeadline(row) ? normalizeDateTime(row.限時開始) : ''
    editForm.editEndDate = hasValidDeadline(row) ? normalizeDateTime(row.限時結束) : ''

    if (validFlvs.length > 0) {
        editForm.flavorType = 'multiple'
        editForm.flavors = validFlvs.map(f => ({
            price: f.價格 ?? f.price ?? '',
            name: f.口味 ?? f.flavor ?? '',
            limit: Number(f.限量 ?? f.num) || 0
        }))
    } else {
        editForm.flavorType = 'single'
        editForm.editPrice = row.售價 !== '---' ? row.售價 : (firstFlv?.價格 ?? firstFlv?.price ?? '')
        editForm.editNum = Number(row.限量 ?? firstFlv?.限量 ?? firstFlv?.num) || 0
    }

    const imgUrls = getItemImageUrls(row.ID, row.名稱)
    editForm.images = mapUrlsToFormImages(imgUrls)

    await nextTick()
    if (editForm.editStartDate) {
        pickerMap.get('editEndDate')?.set('minDate', editForm.editStartDate)
    }
}

watch(
    () => [props.modelValue, props.mode, props.editRow, props.reopenPreset],
    ([isOpen, currentMode, row, preset]) => {
        if (!isOpen) return
        if (currentMode === 'edit' && row) {
            populateEditForm(row)
        } else if (currentMode === 'add') {
            if (preset) {
                applyReopenPreset(preset)
            } else {
                resetAddForm()
            }
        }
    },
    { immediate: true }
)

watch(
    () => newItemForm.name,
    (val) => {
        if (!props.modelValue || props.mode !== 'add' || newItemForm.itemType !== 'new') return
        if (newItemForm.images.length > 0) return
        const key = String(val || '').trim()
        if (!key) return
        const matchedUrls = sanitizeImageUrls(props.unifiedImagesByName?.get(key) || [])
        if (matchedUrls.length > 0) {
            newItemForm.images = mapUrlsToFormImages(matchedUrls)
        }
    }
)

const closeModal = () => {
    emit('update:modelValue', false)
}

const handleItemTypeChange = () => {
    newItemForm.name = ''
    newItemForm.selectedOldId = ''
    newItemForm.images = []
    aiNameOptions.value = []
    oldItemSearch.value = ''
    selectedOldName.value = ''
    showOldDropdown.value = false
}

const oldPickerRef = ref(null)
const oldItemSearch = ref('')
const showOldDropdown = ref(false)
const selectedOldName = ref('')

const filteredOldItems = computed(() => {
    const kw = String(oldItemSearch.value || '').trim().toLowerCase()
    if (!kw || kw === String(selectedOldName.value || '').trim().toLowerCase()) {
        return uniqueOldItems.value
    }
    return uniqueOldItems.value.filter(item =>
        String(item.名稱 || '').toLowerCase().includes(kw)
    )
})

const openOldDropdown = () => {
    if (selectedOldName.value && oldItemSearch.value === selectedOldName.value) {
        oldItemSearch.value = ''
    }
    showOldDropdown.value = true
}

const clearOldItemSearch = () => {
    oldItemSearch.value = ''
    selectedOldName.value = ''
    newItemForm.selectedOldId = ''
    newItemForm.name = ''
    newItemForm.flavorType = 'single'
    newItemForm.price = ''
    newItemForm.singleLimit = 0
    newItemForm.flavors = [
        { price: '', name: '', limit: 0 },
        { price: '', name: '', limit: 0 }
    ]
    newItemForm.images = []
    showOldDropdown.value = true
}

const selectOldItemOption = (old) => {
    newItemForm.selectedOldId = old.ID
    selectedOldName.value = old.名稱 || ''
    oldItemSearch.value = old.名稱 || ''
    showOldDropdown.value = false
    handleSelectOldItem()
}

const handleDocumentClick = (e) => {
    if (!showOldDropdown.value) return
    if (oldPickerRef.value && !oldPickerRef.value.contains(e.target)) {
        showOldDropdown.value = false
        if (selectedOldName.value && !oldItemSearch.value.trim()) {
            oldItemSearch.value = selectedOldName.value
        }
    }
}

const handleSelectOldItem = () => {
    const oldId = newItemForm.selectedOldId
    if (!oldId) {
        newItemForm.images = []
        return
    }

    const targetItem = uniqueOldItems.value.find(i => String(i.ID) === String(oldId))
    if (!targetItem) return

    newItemForm.name = targetItem.名稱
    const validFlvs = getValidFlavors(oldId)

    if (validFlvs.length > 0) {
        newItemForm.flavorType = 'multiple'
        newItemForm.flavors = validFlvs.map(f => ({
            price: f.價格 ?? f.price ?? '',
            name: f.口味 ?? f.flavor ?? '',
            limit: Number(f.限量 ?? f.num) || 0
        }))
    } else {
        newItemForm.flavorType = 'single'
        newItemForm.price = targetItem.售價 !== '---' ? targetItem.售價 : ''
        newItemForm.singleLimit = getSingleItemLimit(oldId) || 0
    }

    const imgUrls = getItemImageUrls(oldId, targetItem.名稱)
    newItemForm.images = mapUrlsToFormImages(imgUrls)
}

const showAiDescription = async () => {
    await showSwalInfo(
        'AI 命名助手說明',
        '助手將會一次產生三組名稱，產生後點擊該名稱即可套用至品項名稱上！'
    )
}

const handleAiHelp = async (aiMode) => {
    if (!newItemForm.name.trim()) {
        await showSwalInfo('請先輸入品項名稱！')
        return
    }
    try {
        submittingItem.value = true
        const result = await postGasData({
            type: aiMode,
            userId: props.userId,
            name: newItemForm.name.trim(),
            price: '',
            deadline: ''
        })
        if (result && result[0] && result[0].status === 'success') {
            const rawText = result[0].text || ''
            try {
                const parsed = JSON.parse(rawText)
                if (Array.isArray(parsed)) {
                    aiNameOptions.value = parsed.map(s => String(s).trim())
                    return
                }
            } catch {
                // 非 JSON 陣列時直接提示
            }
            await showSwalInfo('AI 建議結果', rawText)
        } else {
            await showSwalError('AI 命名失敗', result[0]?.alert || '撰寫失敗，已達每月使用上限！')
        }
    } catch (err) {
        console.error(err)
        await showSwalError('AI 服務連線異常')
    } finally {
        submittingItem.value = false
    }
}

const compressImageFile = (file, maxEdge = 1280, quality = 0.8) =>
    new Promise((resolve, reject) => {
        if (file.size <= 500 * 1024) {
            const reader = new FileReader()
            reader.onload = (e) => {
                resolve({
                    filename: file.name,
                    mimeType: file.type,
                    data: e.target.result,
                    previewUrl: e.target.result
                })
            }
            reader.onerror = reject
            reader.readAsDataURL(file)
            return
        }

        const img = new Image()
        const objectUrl = URL.createObjectURL(file)

        img.onload = () => {
            URL.revokeObjectURL(objectUrl)
            let { width, height } = img
            if (width > maxEdge || height > maxEdge) {
                if (width >= height) {
                    height = Math.round((height * maxEdge) / width)
                    width = maxEdge
                } else {
                    width = Math.round((width * maxEdge) / height)
                    height = maxEdge
                }
            }

            const canvas = document.createElement('canvas')
            canvas.width = width
            canvas.height = height
            const ctx = canvas.getContext('2d')
            if (!ctx) {
                reject(new Error('Canvas context unavailable'))
                return
            }

            ctx.drawImage(img, 0, 0, width, height)
            const compressedDataUrl = canvas.toDataURL('image/jpeg', quality)
            const baseFilename = file.name.replace(/\.[^.]+$/, '') + '.jpg'

            resolve({
                filename: baseFilename,
                mimeType: 'image/jpeg',
                data: compressedDataUrl,
                previewUrl: compressedDataUrl
            })
        }

        img.onerror = (err) => {
            URL.revokeObjectURL(objectUrl)
            reject(err)
        }

        img.src = objectUrl
    })

const handleImageUpload = async (event, target) => {
    const files = Array.from(event.target.files || [])
    const targetList = target === 'add' ? newItemForm.images : editForm.images

    if (targetList.length + files.length > 3) {
        await showSwalInfo('最多只能上傳 3 張圖片')
        event.target.value = ''
        return
    }

    for (const file of files) {
        if (!['image/jpeg', 'image/png'].includes(file.type)) {
            await showSwalError('圖片格式錯誤', `${file.name} 只允許 JPG 或 PNG`)
            continue
        }
        if (file.size > 5 * 1024 * 1024) {
            await showSwalError('圖片超過大小限制', `${file.name} 超過 5MB 限制`)
            continue
        }

        try {
            const processed = await compressImageFile(file)
            targetList.push(processed)
        } catch (err) {
            console.error('圖片壓縮失敗:', err)
            await showSwalError('圖片處理失敗', `${file.name} 無法讀取，請換一張再試`)
        }
    }

    event.target.value = ''
}

const findActiveDuplicateItems = (itemName) => {
    const normalizedTarget = String(itemName || '').trim().toLowerCase()
    if (!normalizedTarget) return []
    return props.items.filter(
        item =>
            item.狀態 === '開啟中' &&
            String(item.名稱 || '').trim().toLowerCase() === normalizedTarget
    )
}

const submitAddItem = async () => {
    if (!props.userId) {
        await showSwalError('尚未取得 userId')
        return
    }
    const trimmedName = newItemForm.name.trim()
    if (!trimmedName) {
        await showSwalInfo('請填寫品項名稱')
        return
    }

    const activeDuplicates = findActiveDuplicateItems(trimmedName)
    if (activeDuplicates.length > 0) {
        const dupSummary = activeDuplicates
            .map(
                d =>
                    `• #${d.ID} ${d.名稱}${
                        d.限時結束 && d.限時結束 !== '---' ? `（至 ${normalizeDateTime(d.限時結束) || d.限時結束}）` : ''
                    }`
            )
            .join('\n')
        const proceed = await showSwalConfirm(
            '目前已有開啟中訂單',
            `品項「${trimmedName}」目前已有 ${activeDuplicates.length} 筆「開啟中」的團購：\n${dupSummary}\n\n確定仍要新增一筆相同品項嗎？`,
            '仍要新增'
        )
        if (!proceed) return
    }

    const cleanStart = normalizeDateTime(newItemForm.startDate)
    const cleanEnd = normalizeDateTime(newItemForm.endDate)
    const cleanSchStart = normalizeDateTime(newItemForm.scheduleStartDate)
    const cleanSchEnd = normalizeDateTime(newItemForm.scheduleEndDate)

    if (newItemForm.scheduleType === 'group_time' && (!cleanStart || !cleanEnd)) {
        await showSwalInfo('請輸入團購期間！')
        return
    }
    if (newItemForm.scheduleType === 'custom_time' && (!cleanSchStart || !cleanSchEnd)) {
        await showSwalInfo('請輸入自訂時間！')
        return
    }

    const range =
        cleanStart && cleanEnd
            ? `${cleanStart} 至 ${cleanEnd}`
            : ''

    const flavorsPayload = []
    const pricePayload = []

    if (newItemForm.flavorType === 'single') {
        const p = parseInt(newItemForm.price, 10)
        const limitVal = parseInt(newItemForm.singleLimit, 10)
        if (!p || p <= 0) {
            await showSwalInfo('價格不能為 0 或小於 0')
            return
        }
        if (isNaN(limitVal) || limitVal < 0) {
            await showSwalInfo('請輸入有效的限量')
            return
        }
        pricePayload.push(p)
        flavorsPayload.push({ flavor: '', num: limitVal, price: p })
    } else {
        for (const row of newItemForm.flavors) {
            const fName = row.name.trim()
            const p = parseInt(row.price, 10)
            const limitVal = parseInt(row.limit, 10)
            if (!fName || isNaN(limitVal) || limitVal < 0 || !p || p <= 0) {
                await showSwalInfo('請填寫所有口味與有效數量及價格')
                return
            }
            pricePayload.push(p)
            flavorsPayload.push({ flavor: fName, num: limitVal, price: p })
        }
    }

    const filePayload = newItemForm.images
        .filter(img => isValidImageFilename(img.filename))
        .map(img => ({
            filename: img.filename,
            mimeType: img.mimeType,
            data: img.data
        }))

    try {
        submittingItem.value = true
        const result = await postGasData({
            type: 'create',
            userId: props.userId,
            name: trimmedName,
            range,
            price: pricePayload,
            flavors: flavorsPayload,
            file: filePayload.length > 0 ? filePayload : '',
            scheduleType: newItemForm.scheduleType,
            scheduleStartDate: cleanSchStart,
            scheduleEndDate: cleanSchEnd
        })

        if (result && result[0] && result[0].status === 'success') {
            await showSwalSuccess(`品項「${trimmedName}」已新增！`)
            closeModal()
            emit('saved', { mode: 'add', name: trimmedName })
        } else {
            await showSwalError('新增失敗', result[0]?.alert || '送出失敗，請稍後再試')
        }
    } catch (err) {
        console.error(err)
        await showSwalError('系統異常')
    } finally {
        submittingItem.value = false
    }
}

const submitEditItem = async () => {
    const cleanEditStart = normalizeDateTime(editForm.editStartDate)
    const cleanEditEnd = normalizeDateTime(editForm.editEndDate)

    const range =
        cleanEditStart && cleanEditEnd
            ? `${cleanEditStart} 至 ${cleanEditEnd}`
            : ''

    const flavorsPayload = []
    const pricePayload = []

    if (editForm.flavorType === 'multiple') {
        for (const row of editForm.flavors) {
            const fName = row.name.trim()
            const p = parseInt(row.price, 10)
            const limitVal = parseInt(row.limit, 10)
            if (!fName || isNaN(limitVal) || limitVal < 0 || !p || p <= 0) {
                await showSwalInfo('請填寫所有口味與有效數量及價格')
                return
            }
            flavorsPayload.push({ flavor: fName, num: limitVal, price: p })
            pricePayload.push(p)
        }
    } else {
        const p = parseInt(editForm.editPrice, 10)
        const limitVal = parseInt(editForm.editNum, 10) || 0
        if (!p || p <= 0) {
            await showSwalInfo('請輸入有效的價格')
            return
        }
        flavorsPayload.push({ flavor: '', num: limitVal, price: p })
        pricePayload.push(p)
    }

    const filePayload = editForm.images
        .filter(img => isValidImageFilename(img.filename))
        .map(img => ({
            filename: img.filename,
            mimeType: img.mimeType,
            data: img.data
        }))

    try {
        submittingItem.value = true
        const result = await postGasData({
            type: 'edit',
            userId: props.userId,
            id: editForm.id,
            name: editForm.name,
            flavors: flavorsPayload,
            price: pricePayload,
            range,
            file: filePayload.length > 0 ? filePayload : ''
        })

        if (result && result[0] && result[0].status === 'success') {
            await showSwalSuccess('編輯成功！')
            closeModal()
            emit('saved', { mode: 'edit', id: editForm.id, name: editForm.name })
        } else {
            await showSwalError('編輯失敗', result[0]?.alert || '請稍後再試')
        }
    } catch (err) {
        console.error(err)
        await showSwalError('系統異常')
    } finally {
        submittingItem.value = false
    }
}

onMounted(() => {
    document.addEventListener('click', handleDocumentClick)
})

onBeforeUnmount(() => {
    document.removeEventListener('click', handleDocumentClick)
})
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

.wrap-radios {
    flex-wrap: wrap;
    gap: 10px;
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

.input-with-ai {
    display: flex;
    gap: 6px;
    align-items: center;
}

.btn-ai-tool {
    border: 1px solid #cbd5e1;
    background: #ffffff;
    padding: 8px 10px;
    border-radius: 8px;
    font-size: 1rem;
    cursor: pointer;
}

.btn-ai-magic {
    border-color: #93c5fd;
    background: #eff6ff;
}

.btn-ai-desc {
    border-color: #cbd5e1;
    background: #f8fafc;
}

.ai-options-box {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 4px;
}

.ai-option-chip {
    background: #e0f2fe;
    color: #0369a1;
    padding: 4px 10px;
    border-radius: 14px;
    font-size: 0.8rem;
    cursor: pointer;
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

.sub-input-label {
    display: block;
    font-size: 0.75rem;
    color: #64748b;
    margin-bottom: 2px;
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

.input-disabled {
    background-color: #f1f5f9;
    color: #64748b;
}

.datepickr {
    background-color: #ffffff;
    cursor: pointer;
}

.w-100 {
    width: 100%;
    box-sizing: border-box;
}

.mt-2 {
    margin-top: 8px;
}

.form-row {
    display: flex;
    gap: 8px;
}

.form-row .half {
    flex: 1;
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

.image-preview-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 6px;
}

.preview-thumb-box {
    position: relative;
    width: 64px;
    height: 64px;
    border-radius: 8px;
    overflow: hidden;
    border: 1px solid #cbd5e1;
}

.preview-thumb-box img {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.btn-remove-img {
    position: absolute;
    top: 2px;
    right: 2px;
    background: rgba(0, 0, 0, 0.6);
    color: #fff;
    border: none;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    font-size: 0.65rem;
    cursor: pointer;
}

.file-count-text {
    font-size: 0.8rem;
    color: #64748b;
}

.btn-toggle-more {
    background: transparent;
    border: none;
    color: #2563eb;
    font-size: 0.9rem;
    font-weight: 600;
    padding: 0;
    cursor: pointer;
}

.more-options-panel {
    margin-top: 8px;
    padding: 10px;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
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

.old-item-picker {
    position: relative;
}

.old-item-dropdown {
    margin-top: 4px;
    max-height: 200px;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    background: #ffffff;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    box-shadow: 0 8px 20px rgba(15, 23, 42, 0.12);
    z-index: 20;
}

.old-item-option {
    padding: 9px 12px;
    font-size: 0.9rem;
    color: #1e293b;
    cursor: pointer;
    border-bottom: 1px solid #f1f5f9;
}

.old-item-option:last-child {
    border-bottom: none;
}

.old-item-option:hover,
.old-item-option.active {
    background: #eff6ff;
    color: #2563eb;
    font-weight: 600;
}

.old-item-empty {
    padding: 10px 12px;
    font-size: 0.85rem;
    color: #64748b;
    text-align: center;
}

.old-item-input-wrap {
    display: flex;
    align-items: center;
    gap: 6px;
}

.btn-clear-search {
    background: #f1f5f9;
    border: 1px solid #cbd5e1;
    color: #64748b;
    width: 34px;
    height: 36px;
    border-radius: 8px;
    font-size: 0.85rem;
    cursor: pointer;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
}

.btn-clear-search:hover {
    background: #e2e8f0;
    color: #1e293b;
}
</style>
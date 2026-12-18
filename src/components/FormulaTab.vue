<template>
    <div class="formula-page">
        <div class="top-bar">
            <h2 class="page-title">配方 / 材料</h2>
            <div class="top-actions">
                <button type="button" class="btn-ai-photo-action" @click="triggerPhotoRecipeImport">
                    📷 拍照匯入
                </button>
                <button type="button" class="btn-secondary-action" @click="openImportModal">
                    📥 匯入配方
                </button>
                <button type="button" class="btn-primary-action" @click="openAddFormulaModal">
                    ＋ 新增配方
                </button>
            </div>
        </div>

        <input
            ref="photoRecipeInputRef"
            type="file"
            accept="image/*"
            capture="environment"
            style="display: none"
            @change="handlePhotoRecipeSelected"
        />

        <div v-if="loading" class="empty-box">載入配方中...</div>
        <div v-else-if="formulasList.length === 0" class="empty-box">
            目前尚無配方，點擊上方「＋ 新增配方」建立，或「📷 拍照匯入」／「📥 匯入配方」取得配方。
        </div>

        <div v-else class="formula-card-list">
            <div v-for="item in formulasList" :key="item.id" class="formula-card">
                <div class="card-top">
                    <div class="title-with-tag">
                        <strong class="formula-name">{{ item.name }}</strong>
                        <span v-if="item.sourceHint" class="source-mask-tag">
                            分享自 {{ item.sourceHint }}
                        </span>
                        <span v-if="item.shareCode" class="share-code-badge">
                            分享碼：{{ item.shareCode }}
                        </span>
                    </div>
                    <span :class="['cost-pill', Number(item.total_price) > 0 ? 'has-cost' : 'no-cost']">
                        成本: ${{ Number(item.total_price || 0).toLocaleString() }}
                    </span>
                </div>
                <div class="card-meta">
                    <span>總重: {{ item.total_weight || 0 }}</span>
                    <span>份量: {{ item.total_size || 0 }}</span>
                </div>
                <div class="card-actions">
                    <button type="button" class="btn-soft-green" @click="openEditFormulaModal(item)">
                        編輯配方 / 材料 / 成本
                    </button>
                    <button type="button" class="btn-soft-amber" @click="duplicateFormula(item)" title="一鍵複製整份配方與材料">
                        📄 複製
                    </button>
                    <button type="button" class="btn-soft-blue" @click="shareFormula(item)" title="產生分享碼">
                        🔗 分享
                    </button>
                    <button
                        v-if="item.shareCode"
                        type="button"
                        class="btn-soft-gray"
                        @click="revokeShareCode(item)"
                        title="撤銷目前分享碼"
                    >
                        撤銷分享
                    </button>
                    <button type="button" class="btn-soft-red" @click="deleteFormula(item)">
                        刪除
                    </button>
                </div>
            </div>
        </div>

        <!-- 新增 / 維護配方 Modal -->
        <div v-if="showModal" class="modal-backdrop" @click.self="showModal = false">
            <div class="sheet-box">
                <div class="sheet-header">
                    <h3>{{ editMode ? `維護配方 - ${formulaName}` : '新增配方' }}</h3>
                    <button type="button" class="btn-close-x" @click="showModal = false">✕</button>
                </div>

                <div v-if="editMode" class="sub-tab-row">
                    <button
                        type="button"
                        :class="['sub-tab', { active: activeSubTab === 'formula' }]"
                        @click="activeSubTab = 'formula'"
                    >
                        配方內容
                    </button>
                    <button
                        type="button"
                        :class="['sub-tab', { active: activeSubTab === 'material' }]"
                        @click="activeSubTab = 'material'"
                    >
                        材料內容
                    </button>
                    <button
                        type="button"
                        :class="['sub-tab', { active: activeSubTab === 'matcost' }]"
                        @click="activeSubTab = 'matcost'; recalcTotals()"
                    >
                        材料成本
                    </button>
                </div>

                <div class="sheet-body">
                    <!-- Tab 1: 配方名稱 -->
                    <div v-if="!editMode || activeSubTab === 'formula'" class="form-col">
                        <label class="field-label">配方名稱</label>
                        <input
                            v-model.trim="formulaName"
                            type="text"
                            class="field-input"
                            placeholder="請輸入配方名稱"
                        />
                        <span v-if="!editMode" class="helper-hint">
                            勾選材料時會自動帶入常用材料上次的單位與進貨價紀錄。
                        </span>
                        <button type="button" class="btn-submit-main" @click="editMode ? updateFormula() : createFormula()">
                            {{ editMode ? '儲存名稱修改' : '建立配方' }}
                        </button>
                    </div>

                    <!-- Tab 2: 材料內容 -->
                    <div v-else-if="activeSubTab === 'material'" class="form-col">
                        <div class="add-custom-mat-box">
                            <div class="inline-row">
                                <input
                                    v-model.trim="newMaterialName"
                                    type="text"
                                    class="field-input flex-1"
                                    placeholder="自訂材料名稱"
                                />
                                <select v-model="newMaterialCategory" class="field-select">
                                    <option value="" disabled>類別</option>
                                    <optgroup label="烘焙">
                                        <option value="powder">粉類原料</option>
                                        <option value="grease">油脂類</option>
                                        <option value="sugar">糖類</option>
                                        <option value="dairy">乳製品</option>
                                        <option value="moistur">濕性材料</option>
                                        <option value="spices">香料與裝飾</option>
                                    </optgroup>
                                    <optgroup label="水餃">
                                        <option value="meat">肉類主料</option>
                                        <option value="fillings">蔬菜/餡料</option>
                                        <option value="flavor">辛香提味</option>
                                        <option value="seasoning">調味料</option>
                                    </optgroup>
                                </select>
                                <button type="button" class="btn-mini-blue" @click="addCustomMaterial">新增</button>
                            </div>
                        </div>

                        <div class="seg-row">
                            <button
                                type="button"
                                :class="['seg-btn', { active: matDomain === 'Bakings' }]"
                                @click="matDomain = 'Bakings'"
                            >
                                烘焙
                            </button>
                            <button
                                type="button"
                                :class="['seg-btn', { active: matDomain === 'Dumplings' }]"
                                @click="matDomain = 'Dumplings'"
                            >
                                水餃
                            </button>
                            <button
                                type="button"
                                :class="['seg-btn', { active: matEditMode }]"
                                @click="matEditMode = !matEditMode"
                            >
                                {{ matEditMode ? '完成刪除模式' : '管理自訂材料' }}
                            </button>
                        </div>

                        <div v-for="(matArr, catKey) in currentDomainGroups" :key="catKey" class="cat-group">
                            <div class="cat-title">{{ categoryLabels[catKey] || catKey }}</div>
                            <div class="chip-wrap">
                                <span
                                    v-for="m in matArr"
                                    :key="`${catKey}-${m.name}`"
                                    :class="['mat-chip', { active: m.active }]"
                                    @click="!matEditMode && toggleMaterialSelection(m)"
                                >
                                    {{ m.name }}
                                    <button
                                        v-if="matEditMode && m.is_basic === 'Y'"
                                        type="button"
                                        class="chip-del"
                                        @click.stop="removeCustomMaterial(m)"
                                    >
                                        ✕
                                    </button>
                                </span>
                            </div>
                        </div>

                        <button type="button" class="btn-submit-main" @click="saveSelectedMaterials">
                            儲存已選材料
                        </button>
                    </div>

                    <!-- Tab 3: 材料成本 -->
                    <div v-else-if="activeSubTab === 'matcost'" class="form-col">
                        <div v-if="selectedMaterials.length === 0" class="empty-box">
                            尚未勾選任何材料，請先到「材料內容」選擇。
                        </div>

                        <div v-for="(mat, idx) in selectedMaterials" :key="`${mat.category}-${mat.name}-${idx}`" class="cost-card">
                            <div class="cost-card-top">
                                <strong>{{ mat.name }}</strong>
                                <select v-model="mat.unit" class="field-select-sm" @change="recalcRow(mat)">
                                    <option value="">單位</option>
                                    <option value="公克">公克</option>
                                    <option value="公斤">公斤</option>
                                    <option value="公升">公升</option>
                                    <option value="個">個</option>
                                    <option value="顆">顆</option>
                                </select>
                                <span class="badge-info">份量: {{ mat.size || 0 }}</span>
                                <span class="badge-price">單價: ${{ mat.price || 0 }}</span>
                                <button
                                    v-if="getHistoryEntry(mat)"
                                    type="button"
                                    class="btn-history-fill"
                                    @click="applyHistoryToMaterial(mat, true)"
                                    title="套用上次紀錄的單位與進貨價"
                                >
                                    ↺ 套用上次
                                </button>
                            </div>
                            <div class="cost-inputs-row">
                                <input
                                    v-model.number="mat.weight"
                                    type="number"
                                    min="0"
                                    class="field-input flex-1"
                                    placeholder="計量"
                                    @input="recalcRow(mat)"
                                />
                                <select v-model.number="mat.double" class="field-select-sm" @change="recalcRow(mat)">
                                    <option :value="1">x1</option>
                                    <option :value="2">x2</option>
                                    <option :value="3">x3</option>
                                </select>
                                <input
                                    v-model.number="mat.cost"
                                    type="number"
                                    min="0"
                                    class="field-input flex-1"
                                    placeholder="進貨價格"
                                    @input="recalcRow(mat)"
                                />
                            </div>
                        </div>

                        <div class="summary-strip">
                            <div><span>總重</span><b>{{ totalWeight }}</b></div>
                            <div><span>份量</span><b>{{ totalSize }}</b></div>
                            <div><span>金額</span><b>${{ totalPrice }}</b></div>
                        </div>

                        <button type="button" class="btn-submit-main" @click="saveMaterialCosts">
                            儲存材料成本
                        </button>
                    </div>
                </div>
            </div>
        </div>

        <!-- 拍照 AI 分析配方核對 Modal -->
        <div v-if="showPhotoReviewModal" class="modal-backdrop" @click.self="showPhotoReviewModal = false">
            <div class="sheet-box">
                <div class="sheet-header">
                    <h3>AI 配方辨識結果核對</h3>
                    <button type="button" class="btn-close-x" @click="showPhotoReviewModal = false">✕</button>
                </div>

                <div class="sheet-body form-col">
                    <div v-if="photoPreviewUrl" class="photo-preview-banner">
                        <img :src="photoPreviewUrl" alt="配方照片預覽" class="photo-preview-thumb" />
                        <div class="photo-preview-meta">
                            <label class="field-label">辨識配方名稱</label>
                            <input
                                v-model.trim="photoDraftFormulaName"
                                type="text"
                                class="field-input"
                                placeholder="例如：伯爵茶奶酥"
                            />
                        </div>
                    </div>

                    <div class="review-list-header">
                        <span class="field-label">材料清單（{{ photoDraftItems.length }} 項）</span>
                        <button type="button" class="btn-mini-blue" @click="addPhotoDraftRow">＋ 加一項</button>
                    </div>

                    <div v-for="(row, idx) in photoDraftItems" :key="idx" class="photo-draft-row">
                        <div class="inline-row">
                            <input
                                v-model.trim="row.name"
                                type="text"
                                class="field-input flex-1"
                                placeholder="材料名稱"
                            />
                            <select v-model="row.category" class="field-select-sm">
                                <option value="powder">粉類</option>
                                <option value="grease">油脂</option>
                                <option value="sugar">糖類</option>
                                <option value="dairy">乳製品</option>
                                <option value="moistur">濕性</option>
                                <option value="spices">香料</option>
                                <option value="meat">肉類</option>
                                <option value="fillings">蔬菜/餡</option>
                                <option value="flavor">辛香</option>
                                <option value="seasoning">調味料</option>
                            </select>
                            <button type="button" class="btn-row-del" @click="removePhotoDraftRow(idx)">✕</button>
                        </div>

                        <div class="cost-inputs-row">
                            <input
                                v-model.number="row.weight"
                                type="number"
                                min="0"
                                step="any"
                                class="field-input flex-1"
                                placeholder="計量"
                            />
                            <select v-model="row.unit" class="field-select-sm">
                                <option value="">單位</option>
                                <option value="公克">公克</option>
                                <option value="公斤">公斤</option>
                                <option value="公升">公升</option>
                                <option value="個">個</option>
                                <option value="顆">顆</option>
                            </select>
                            <input
                                v-model.number="row.cost"
                                type="number"
                                min="0"
                                step="any"
                                class="field-input flex-1"
                                placeholder="進貨價(選填)"
                            />
                        </div>
                    </div>

                    <button
                        type="button"
                        class="btn-submit-main"
                        :disabled="savingPhotoFormula"
                        @click="confirmImportPhotoFormula"
                    >
                        {{ savingPhotoFormula ? '寫入中...' : '確認匯入至配方列表' }}
                    </button>
                </div>
            </div>
        </div>

        <!-- 匯入他人配方 Modal -->
        <div v-if="showImportModal" class="modal-backdrop" @click.self="showImportModal = false">
            <div class="sheet-box">
                <div class="sheet-header">
                    <h3>匯入他人分享的配方</h3>
                    <button type="button" class="btn-close-x" @click="showImportModal = false">✕</button>
                </div>
                <div class="sheet-body form-col">
                    <label class="field-label">請輸入配方分享碼</label>
                    <input
                        v-model.trim="importCodeInput"
                        type="text"
                        class="field-input code-input"
                        placeholder="例如：BB-8K4M2P"
                        @keyup.enter="importFormulaByCode"
                    />
                    <span class="helper-hint">
                        取得對方分享的配方碼後按匯入，系統會自動抓取配方與材料設定，且不會顯示完整帳號資訊。
                    </span>
                    <button
                        type="button"
                        class="btn-submit-main"
                        :disabled="importingFormula"
                        @click="importFormulaByCode"
                    >
                        {{ importingFormula ? '抓取中...' : '確認匯入配方' }}
                    </button>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import Swal from 'sweetalert2'

const props = defineProps({
    userId: {
        type: String,
        default: 'test'
    }
})

const BAKING_BASE = {
    powder: ['高粉', '中粉', '低粉', '玉米粉', '酵母', '泡打粉', '小蘇打粉', '太白粉', '奶粉', '可可粉', '抹茶粉', '杏仁粉', '咖啡粉', '紅茶粉', '起司粉', '七味粉'],
    grease: ['奶油', '鮮奶油', '無水奶油', '發酵奶油', '沙拉油', '植物油'],
    sugar: ['糖', '砂糖', '黑糖', '冰糖', '二砂糖', '糖粉', '純糖粉'],
    dairy: ['鮮奶', '乳酪', '蛋', '蛋白', '蛋黃', '鹹蛋黃', '煉乳'],
    moistur: ['馬斯卡彭', '檸檬汁', '水', '冰水', '醬油', '蜂蜜', '榛果醬'],
    spices: ['鹽', '香草莢', '香草精', '巧克力豆', '夏威夷豆', '碎核桃', '蔓越莓乾', '葡萄乾', 'OREO碎塊', '杏仁片', '棉花糖', '吉利丁片', '蘭姆酒', '檸檬皮屑', '八角', '甘草', '黃耆', '黑芝麻', '白芝麻']
}

const DUMPLING_BASE = {
    meat: ['豬肉'],
    fillings: ['高麗菜', '韭菜', '蝦仁', '玉米', '剝皮辣椒', '泡菜', '蔥'],
    flavor: ['蔥花', '薑末'],
    seasoning: ['鹽', '糖', '砂糖', '細砂糖', '醬油', '薄醬油', '白胡椒粉', '太白粉', '玉米粉', '味素', '香油', '蛋', '冰水']
}

const categoryLabels = {
    powder: '粉類原料',
    grease: '油脂類',
    sugar: '糖類',
    dairy: '乳製品',
    moistur: '濕性材料',
    spices: '香料與裝飾',
    meat: '肉類主料',
    fillings: '蔬菜/餡料',
    flavor: '辛香提味',
    seasoning: '調味料'
}

const getDb = () => window.db
const getGasUrl = () => window.GAS_URL || import.meta.env?.VITE_GAS_URL || ''
const activeUid = computed(() => props.userId || 'test')

const maskUid = (uid = '') => {
    const str = String(uid || '').trim()
    if (!str) return '好友'
    if (str.length <= 4) return `${str[0] || '*'}***`
    return `${str.slice(0, 2)}***${str.slice(-2)}`
}

const generateShareCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    let code = ''
    for (let i = 0; i < 6; i++) {
        code += chars[Math.floor(Math.random() * chars.length)]
    }
    return `BB-${code}`
}

const loading = ref(false)
const formulasPayload = ref({ data: [] })
const formulasList = computed(() => formulasPayload.value.data || [])

const rawMaterialsMap = ref({})
const bakingBasic = ref({})
const dumplingBasic = ref({})
const materialPriceHistory = ref({})

const showModal = ref(false)
const editMode = ref(false)
const activeSubTab = ref('formula')
const formulaId = ref(null)
const formulaName = ref('')

const showImportModal = ref(false)
const importCodeInput = ref('')
const importingFormula = ref(false)

// 拍照 AI 辨識狀態
const photoRecipeInputRef = ref(null)
const photoPreviewUrl = ref('')
const analyzingPhoto = ref(false)
const savingPhotoFormula = ref(false)
const showPhotoReviewModal = ref(false)
const photoDraftFormulaName = ref('')
const photoDraftItems = ref([])

const newMaterialName = ref('')
const newMaterialCategory = ref('')
const matDomain = ref('Bakings')
const matEditMode = ref(false)

const bakingGroups = ref({})
const dumplingGroups = ref({})
const selectedMaterials = ref([])

const totalWeight = ref(0)
const totalSize = ref(0)
const totalPrice = ref(0)

const currentDomainGroups = computed(() =>
    matDomain.value === 'Bakings' ? bakingGroups.value : dumplingGroups.value
)

const getUniqueFormulaName = (baseName, suffixLabel = '複製') => {
    const clean = String(baseName || '配方').trim()
    const existing = new Set(formulasList.value.map((f) => f.name))
    if (!existing.has(clean)) return clean
    let candidate = `${clean} (${suffixLabel})`
    let idx = 2
    while (existing.has(candidate)) {
        candidate = `${clean} (${suffixLabel} ${idx})`
        idx++
    }
    return candidate
}

const getHistoryEntry = (mat) => {
    if (!mat?.category || !mat?.name) return null
    return materialPriceHistory.value?.[mat.category]?.[mat.name] || null
}

const applyHistoryToMaterial = (mat, overwrite = false) => {
    const hist = getHistoryEntry(mat)
    if (!hist) return
    if (overwrite || !mat.unit) mat.unit = hist.unit || ''
    if (overwrite || !mat.weight) mat.weight = Number(hist.weight) || 0
    if (overwrite || !mat.double) mat.double = Number(hist.double) || 1
    if (overwrite || !mat.cost) mat.cost = Number(hist.cost) || 0
    recalcRow(mat)
}

const recordMaterialsToHistory = async (materialsArray = []) => {
    const validList = materialsArray.filter(
        (m) => m?.category && m?.name && (m.unit || Number(m.cost) > 0 || Number(m.weight) > 0)
    )
    if (validList.length === 0) return

    const db = getDb()
    const nextHistory = { ...materialPriceHistory.value }

    for (const m of validList) {
        const w = Number(m.weight) || 0
        const d = Number(m.double) || 1
        const c = Number(m.cost) || 0
        const entry = {
            unit: m.unit || '',
            weight: w,
            double: d,
            cost: c,
            size: Number(m.size) || w * d,
            price: Number(m.price) || 0,
            updatedAt: Date.now()
        }
        nextHistory[m.category] = {
            ...(nextHistory[m.category] || {}),
            [m.name]: entry
        }
        if (db) {
            await db
                .ref(`users/${activeUid.value}/mat_price_history/${m.category}/${m.name}`)
                .set(entry)
        }
    }

    materialPriceHistory.value = nextHistory
}

const persistFormulas = async () => {
    const db = getDb()
    if (db) {
        await db.ref(`users/${activeUid.value}/formulas`).set(JSON.stringify(formulasPayload.value))
    }
}

const loadAllFormulaData = async () => {
    const db = getDb()
    if (!db) return
    loading.value = true
    try {
        const [fSnap, mSnap, bSnap, hSnap] = await Promise.all([
            db.ref(`users/${activeUid.value}/formulas`).once('value'),
            db.ref(`users/${activeUid.value}/materials`).once('value'),
            db.ref(`users/${activeUid.value}/matbasic`).once('value'),
            db.ref(`users/${activeUid.value}/mat_price_history`).once('value')
        ])

        if (fSnap.exists()) {
            const val = fSnap.val()
            formulasPayload.value = typeof val === 'string' ? JSON.parse(val) : val
        } else {
            formulasPayload.value = { data: [] }
        }

        rawMaterialsMap.value = mSnap.exists() ? mSnap.val() || {} : {}
        materialPriceHistory.value = hSnap.exists() ? hSnap.val() || {} : {}

        if (bSnap.exists()) {
            const bVal = bSnap.val() || {}
            bakingBasic.value = bVal.baking || {}
            dumplingBasic.value = bVal.dumpling || {}
        } else {
            bakingBasic.value = {}
            dumplingBasic.value = {}
        }
    } finally {
        loading.value = false
    }
}

const buildMaterialGroups = (baseMap, customMap) => {
    const groups = {}
    const savedForFormula = rawMaterialsMap.value?.[formulaName.value] || {}

    Object.entries(baseMap).forEach(([cat, names]) => {
        groups[cat] = names.map((name) => {
            const saved = savedForFormula?.[cat]?.[name]
            if (saved) {
                return {
                    name,
                    active: Boolean(saved.active),
                    category: cat,
                    weight: Number(saved.weight) || 0,
                    double: Number(saved.double) || 1,
                    size: Number(saved.size) || 0,
                    cost: Number(saved.cost) || 0,
                    price: Number(saved.price) || 0,
                    unit: saved.unit || ''
                }
            }
            const hist = materialPriceHistory.value?.[cat]?.[name]
            return {
                name,
                active: false,
                category: cat,
                weight: hist ? Number(hist.weight) || 0 : 0,
                double: hist ? Number(hist.double) || 1 : 1,
                size: hist ? Number(hist.size) || 0 : 0,
                cost: hist ? Number(hist.cost) || 0 : 0,
                price: hist ? Number(hist.price) || 0 : 0,
                unit: hist ? hist.unit || '' : ''
            }
        })

        const customInCat = customMap?.[cat] || {}
        Object.keys(customInCat).forEach((cName) => {
            const saved = savedForFormula?.[cat]?.[cName]
            const hist = materialPriceHistory.value?.[cat]?.[cName]
            groups[cat].push({
                name: cName,
                active: saved ? Boolean(saved.active) : false,
                category: cat,
                weight: saved ? Number(saved.weight) || 0 : (hist ? Number(hist.weight) || 0 : 0),
                double: saved ? Number(saved.double) || 1 : (hist ? Number(hist.double) || 1 : 1),
                size: saved ? Number(saved.size) || 0 : (hist ? Number(hist.size) || 0 : 0),
                cost: saved ? Number(saved.cost) || 0 : (hist ? Number(hist.cost) || 0 : 0),
                price: saved ? Number(saved.price) || 0 : (hist ? Number(hist.price) || 0 : 0),
                unit: saved ? saved.unit || '' : (hist ? hist.unit || '' : ''),
                is_basic: 'Y',
                mattype: baseMap === BAKING_BASE ? 'baking' : 'dumpling'
            })
        })
    })

    return groups
}

const refreshGroupsAndSelected = () => {
    bakingGroups.value = buildMaterialGroups(BAKING_BASE, bakingBasic.value)
    dumplingGroups.value = buildMaterialGroups(DUMPLING_BASE, dumplingBasic.value)

    const picked = []
    const allGroups = { ...bakingGroups.value, ...dumplingGroups.value }
    Object.values(allGroups).forEach((arr) => {
        arr.forEach((m) => {
            if (m.active) picked.push(m)
        })
    })
    selectedMaterials.value = picked
    recalcTotals()
}

const openAddFormulaModal = () => {
    editMode.value = false
    activeSubTab.value = 'formula'
    formulaId.value = null
    formulaName.value = ''
    showModal.value = true
}

const openEditFormulaModal = (row) => {
    editMode.value = true
    activeSubTab.value = 'formula'
    formulaId.value = row.id
    formulaName.value = row.name
    matEditMode.value = false
    refreshGroupsAndSelected()
    showModal.value = true
}

const createFormula = async () => {
    if (!formulaName.value) return alert('請輸入配方名稱')
    const dup = formulasList.value.some((f) => f.name === formulaName.value)
    if (dup) return alert('該配方名稱已存在')

    const nextId = formulasList.value.reduce((max, r) => Math.max(max, Number(r.id) || 0), 0) + 1
    formulasPayload.value.data.push({
        id: nextId,
        name: formulaName.value,
        active: false,
        total_weight: 0,
        total_size: 0,
        total_price: 0
    })

    await persistFormulas()
    showModal.value = false
}

const updateFormula = async () => {
    if (!formulaName.value) return alert('請輸入配方名稱')
    const target = formulasPayload.value.data.find((f) => f.id === formulaId.value)
    const oldName = target?.name
    if (target) target.name = formulaName.value

    const db = getDb()
    if (db && oldName && oldName !== formulaName.value && rawMaterialsMap.value?.[oldName]) {
        const clonedMats = rawMaterialsMap.value[oldName]
        await db.ref(`users/${activeUid.value}/materials/${formulaName.value}`).set(clonedMats)
        await db.ref(`users/${activeUid.value}/materials/${oldName}`).remove()
        rawMaterialsMap.value[formulaName.value] = clonedMats
        delete rawMaterialsMap.value[oldName]
    }

    await persistFormulas()
    showModal.value = false
}

const deleteFormula = async (row) => {
    if (!confirm(`確定要刪除配方「${row.name}」嗎？此操作無法復原。`)) return
    formulasPayload.value.data = formulasPayload.value.data.filter((f) => f.id !== row.id)
    await persistFormulas()
}

const duplicateFormula = async (row) => {
    const db = getDb()
    const nextId = formulasList.value.reduce((max, r) => Math.max(max, Number(r.id) || 0), 0) + 1
    const copyName = getUniqueFormulaName(row.name, '複製')

    const copiedEntry = {
        id: nextId,
        name: copyName,
        active: false,
        total_weight: Number(row.total_weight) || 0,
        total_size: Number(row.total_size) || 0,
        total_price: Number(row.total_price) || 0
    }

    formulasPayload.value.data.push(copiedEntry)
    await persistFormulas()

    const sourceMats = rawMaterialsMap.value?.[row.name]
    if (sourceMats && typeof sourceMats === 'object') {
        rawMaterialsMap.value[copyName] = JSON.parse(JSON.stringify(sourceMats))
        if (db) {
            await db.ref(`users/${activeUid.value}/materials/${copyName}`).set(rawMaterialsMap.value[copyName])
        }
    }

    await Swal.fire({
        icon: 'success',
        title: '已複製配方',
        text: `已建立「${copyName}」，可直接點選編輯微調材料或名稱。`,
        confirmButtonColor: '#16a34a'
    })
}

const SHARE_EXPIRE_DAYS = 7

const cleanupExpiredShareCodes = async (expireDays = SHARE_EXPIRE_DAYS) => {
    const db = getDb()
    if (!db) return

    try {
        const snap = await db.ref('shared_formulas').once('value')
        if (!snap.exists()) return

        const allShares = snap.val() || {}
        const expireMs = expireDays * 24 * 60 * 60 * 1000
        const now = Date.now()

        const removeTasks = Object.entries(allShares)
            .filter(([, record]) => !record?.createdAt || now - Number(record.createdAt) > expireMs)
            .map(([code]) => db.ref(`shared_formulas/${code}`).remove())

        if (removeTasks.length > 0) {
            await Promise.all(removeTasks)
        }
    } catch (err) {
        console.warn('[cleanupExpiredShareCodes skipped]', err)
    }
}

const sanitizeForFirebase = (value) => {
    if (value === undefined) return null
    if (value === null || typeof value !== 'object') return value
    if (Array.isArray(value)) {
        return value.map((item) => sanitizeForFirebase(item))
    }
    const cleanObj = {}
    Object.entries(value).forEach(([k, v]) => {
        if (v !== undefined) {
            cleanObj[k] = sanitizeForFirebase(v)
        }
    })
    return cleanObj
}

const copyTextFallback = async (text) => {
    try {
        await navigator.clipboard.writeText(text)
        return true
    } catch {
        try {
            const ta = document.createElement('textarea')
            ta.value = text
            ta.style.position = 'fixed'
            ta.style.opacity = '0'
            document.body.appendChild(ta)
            ta.select()
            const ok = document.execCommand('copy')
            document.body.removeChild(ta)
            return ok
        } catch {
            return false
        }
    }
}

const shareFormula = async (row) => {
    const db = getDb()
    if (!db) {
        return Swal.fire({
            icon: 'error',
            title: '無法連線資料庫',
            text: '找不到 window.db，請確認 Firebase 已初始化',
            confirmButtonColor: '#dc2626'
        })
    }

    await cleanupExpiredShareCodes()

    if (row?.shareCode) {
        try {
            await db.ref(`shared_formulas/${row.shareCode}`).remove()
        } catch (err) {
            console.warn('[remove old shareCode warning]', err)
        }
    }

    const code = generateShareCode()
    const materialsData = sanitizeForFirebase(rawMaterialsMap.value?.[row?.name] || {})

    const shareRecord = sanitizeForFirebase({
        code,
        createdAt: Date.now(),
        sourceHint: maskUid(activeUid.value),
        formula: {
            name: String(row?.name || '未命名配方'),
            total_weight: Number(row?.total_weight) || 0,
            total_size: Number(row?.total_size) || 0,
            total_price: Number(row?.total_price) || 0
        },
        materials: materialsData
    })

    try {
        await db.ref(`shared_formulas/${code}`).set(shareRecord)

        const target = formulasPayload.value.data.find((f) => f.id === row.id)
        if (target) {
            target.shareCode = code
            await persistFormulas()
        }

        const copied = await copyTextFallback(code)

        await Swal.fire({
            icon: 'success',
            title: '已建立配方分享碼',
            html: `
                <div style="font-size:14px; color:#334155;">
                    <p style="margin:0 0 8px;">將以下分享碼傳給對方，對方即可抓取此配方：</p>
                    <div style="background:#f1f5f9; border:1px dashed #94a3b8; border-radius:8px; padding:10px; font-size:18px; font-weight:800; letter-spacing:1.5px; color:#0f172a;">
                        ${code}
                    </div>
                    <small style="display:block; margin-top:8px; color:#64748b;">
                        ${copied ? '已複製到剪貼簿' : '請長按上方分享碼手動複製'}（來源顯示已隱匿，有效期限 7 天）
                    </small>
                </div>
            `,
            confirmButtonText: '完成',
            confirmButtonColor: '#16a34a'
        })
    } catch (err) {
        console.error('[shareFormula error]', err)
        const errMsg = err?.message || err?.code || '未知錯誤'
        await Swal.fire({
            icon: 'error',
            title: '產生分享碼失敗',
            text: `原因：${errMsg}`,
            confirmButtonColor: '#dc2626'
        })
    }
}

const revokeShareCode = async (row) => {
    const code = row?.shareCode
    if (!code) return

    const res = await Swal.fire({
        icon: 'question',
        title: '撤銷這組分享碼？',
        text: `撤銷後，其他人將無法再透過「${code}」抓取「${row.name}」`,
        showCancelButton: true,
        confirmButtonText: '確定撤銷',
        cancelButtonText: '取消',
        confirmButtonColor: '#dc2626',
        reverseButtons: true
    })

    if (!res.isConfirmed) return

    const db = getDb()
    try {
        if (db) {
            await db.ref(`shared_formulas/${code}`).remove()
        }
        const target = formulasPayload.value.data.find((f) => f.id === row.id)
        if (target) {
            delete target.shareCode
            await persistFormulas()
        }
        await Swal.fire({
            icon: 'success',
            title: '已撤銷分享碼',
            confirmButtonColor: '#16a34a'
        })
    } catch (err) {
        console.error('[revokeShareCode error]', err)
        await Swal.fire({
            icon: 'error',
            title: '撤銷失敗',
            text: err?.message || '請稍後再試',
            confirmButtonColor: '#dc2626'
        })
    }
}

const openImportModal = () => {
    importCodeInput.value = ''
    showImportModal.value = true
}

const importFormulaByCode = async () => {
    const code = String(importCodeInput.value || '').trim().toUpperCase()
    if (!code) {
        return Swal.fire({ icon: 'info', title: '請輸入配方分享碼', confirmButtonColor: '#2563eb' })
    }

    const db = getDb()
    if (!db) {
        return Swal.fire({ icon: 'error', title: '無法連線資料庫', confirmButtonColor: '#dc2626' })
    }

    importingFormula.value = true
    try {
        const snap = await db.ref(`shared_formulas/${code}`).once('value')
        if (!snap.exists()) {
            await Swal.fire({
                icon: 'warning',
                title: '查無此分享碼',
                text: '請確認分享碼是否正確或已失效',
                confirmButtonColor: '#2563eb'
            })
            return
        }

        const payload = snap.val() || {}
        const srcFormula = payload.formula || {}
        const finalName = getUniqueFormulaName(srcFormula.name || '分享配方', '分享')

        const nextId = formulasList.value.reduce((max, r) => Math.max(max, Number(r.id) || 0), 0) + 1
        const newFormulaEntry = {
            id: nextId,
            name: finalName,
            active: false,
            total_weight: Number(srcFormula.total_weight) || 0,
            total_size: Number(srcFormula.total_size) || 0,
            total_price: Number(srcFormula.total_price) || 0,
            sourceHint: payload.sourceHint || '好友'
        }

        formulasPayload.value.data.push(newFormulaEntry)
        await persistFormulas()

        if (payload.materials && typeof payload.materials === 'object') {
            await db.ref(`users/${activeUid.value}/materials/${finalName}`).set(payload.materials)
        }

        await loadAllFormulaData()
        showImportModal.value = false

        await Swal.fire({
            icon: 'success',
            title: '配方匯入成功',
            text: `已新增「${finalName}」，可點擊編輯查看材料與成本。`,
            confirmButtonColor: '#16a34a'
        })
    } catch (err) {
        console.error(err)
        await Swal.fire({ icon: 'error', title: '匯入失敗', text: '抓取配方時發生錯誤', confirmButtonColor: '#dc2626' })
    } finally {
        importingFormula.value = false
    }
}

// ==================== 拍照 AI 分析配方匯入（走 GAS 後端）====================
const triggerPhotoRecipeImport = () => {
    if (photoRecipeInputRef.value) {
        photoRecipeInputRef.value.value = ''
        photoRecipeInputRef.value.click()
    }
}

const compressRecipeImage = (file, maxEdge = 1280, quality = 0.8) =>
    new Promise((resolve, reject) => {
        const img = new Image()
        const url = URL.createObjectURL(file)
        img.onload = () => {
            URL.revokeObjectURL(url)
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
            if (!ctx) return reject(new Error('Canvas 不可用'))
            ctx.drawImage(img, 0, 0, width, height)
            resolve(canvas.toDataURL('image/jpeg', quality))
        }
        img.onerror = (err) => {
            URL.revokeObjectURL(url)
            reject(err)
        }
        img.src = url
    })

const guessCategoryByName = (name = '') => {
    const n = String(name)
    if (n.includes('粉') || n.includes('酵母')) return 'powder'
    if (n.includes('油') || n.includes('奶油')) return 'grease'
    if (n.includes('糖')) return 'sugar'
    if (n.includes('奶') || n.includes('乳酪') || n.includes('蛋')) return 'dairy'
    if (n.includes('水') || n.includes('汁') || n.includes('蜜')) return 'moistur'
    if (n.includes('豬') || n.includes('雞') || n.includes('牛') || n.includes('肉')) return 'meat'
    if (n.includes('高麗菜') || n.includes('韭菜') || n.includes('蝦') || n.includes('蔥')) return 'fillings'
    if (n.includes('鹽') || n.includes('醬') || n.includes('胡椒') || n.includes('香油')) return 'seasoning'
    return 'spices'
}

const normalizeUnit = (u = '') => {
    const s = String(u).trim().toLowerCase()
    if (['g', '克', '公克'].includes(s)) return '公克'
    if (['kg', '公斤'].includes(s)) return '公斤'
    if (['l', 'ml', '公升', '毫升'].includes(s)) return '公升'
    if (s === '顆') return '顆'
    if (s === '個') return '個'
    return ''
}

const analyzeRecipeImageWithAi = async (dataUrl) => {
    const gasUrl = getGasUrl()
    if (!gasUrl) {
        throw new Error('尚未設定 GAS 後端網址（window.GAS_URL 或 VITE_GAS_URL）')
    }

    const resp = await fetch(gasUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify({
            action: 'analyzeRecipeImage',
            imageDataUrl: dataUrl
        })
    })

    if (!resp.ok) {
        const errText = await resp.text()
        throw new Error(`AI 辨識請求失敗 (${resp.status})：${errText}`)
    }

    const json = await resp.json()
    if (json?.status === 'error') {
        throw new Error(json?.msg || 'AI 辨識發生錯誤')
    }
    if (!json?.data) {
        throw new Error('AI 辨識回傳資料為空')
    }
    return json.data
}

const handlePhotoRecipeSelected = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    analyzingPhoto.value = true
    Swal.fire({
        title: 'AI 正在分析配方照片...',
        text: '正在辨識材料名稱與計量，請稍候',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
    })

    try {
        const compressedUrl = await compressRecipeImage(file)
        photoPreviewUrl.value = compressedUrl

        const parsed = await analyzeRecipeImageWithAi(compressedUrl)
        const rawMats = Array.isArray(parsed?.materials) ? parsed.materials : []

        photoDraftFormulaName.value = String(parsed?.formulaName || '').trim() || '拍照辨識配方'
        photoDraftItems.value =
            rawMats.length > 0
                ? rawMats.map((m) => {
                      const name = String(m?.name || '').trim()
                      return {
                          name,
                          category: guessCategoryByName(name),
                          weight: Number(m?.weight) || 0,
                          unit: normalizeUnit(m?.unit),
                          cost: Number(m?.cost) || 0
                      }
                  })
                : [{ name: '', category: 'powder', weight: 0, unit: '公克', cost: 0 }]

        Swal.close()
        showPhotoReviewModal.value = true
    } catch (err) {
        console.error('[handlePhotoRecipeSelected error]', err)
        Swal.close()
        await Swal.fire({
            icon: 'error',
            title: '配方辨識失敗',
            text: err?.message || '無法辨識照片，請改拍清晰一點或手動新增',
            confirmButtonColor: '#dc2626'
        })
    } finally {
        analyzingPhoto.value = false
    }
}

const addPhotoDraftRow = () => {
    photoDraftItems.value.push({
        name: '',
        category: 'powder',
        weight: 0,
        unit: '公克',
        cost: 0
    })
}

const removePhotoDraftRow = (idx) => {
    photoDraftItems.value.splice(idx, 1)
}

const confirmImportPhotoFormula = async () => {
    const validRows = photoDraftItems.value.filter((r) => String(r.name || '').trim() !== '')
    if (validRows.length === 0) {
        return Swal.fire({
            icon: 'info',
            title: '請至少保留一項有效材料名稱',
            confirmButtonColor: '#2563eb'
        })
    }

    savingPhotoFormula.value = true
    try {
        const finalName = getUniqueFormulaName(
            photoDraftFormulaName.value || '拍照辨識配方',
            'AI辨識'
        )
        const nextId = formulasList.value.reduce((max, r) => Math.max(max, Number(r.id) || 0), 0) + 1

        const matMapForFormula = {}
        const historyEntries = []

        let sumWeight = 0
        let sumSize = 0
        let sumPrice = 0

        validRows.forEach((r) => {
            const name = String(r.name).trim()
            const category = r.category || guessCategoryByName(name)
            const weight = Number(r.weight) || 0
            const doubleVal = 1
            const size = weight * doubleVal
            const cost = Number(r.cost) || 0
            const unit = r.unit || ''

            let price = 0
            if (weight > 0 && cost > 0) {
                const unitCost = unit === '公斤' || unit === '公升' ? cost / 1000 : cost
                price = Number(((unitCost / weight) * size).toFixed(2))
            }

            sumWeight += weight
            sumSize += size
            sumPrice += price

            const matObj = {
                name,
                category,
                active: true,
                weight,
                double: doubleVal,
                size,
                cost,
                price,
                unit
            }

            matMapForFormula[category] = {
                ...(matMapForFormula[category] || {}),
                [name]: matObj
            }

            if (unit || cost > 0 || weight > 0) {
                historyEntries.push(matObj)
            }
        })

        formulasPayload.value.data.push({
            id: nextId,
            name: finalName,
            active: false,
            total_weight: sumWeight,
            total_size: sumSize,
            total_price: Number(sumPrice.toFixed(2))
        })

        await persistFormulas()

        const db = getDb()
        if (db) {
            await db.ref(`users/${activeUid.value}/materials/${finalName}`).set(matMapForFormula)
        }
        rawMaterialsMap.value[finalName] = matMapForFormula

        if (historyEntries.length > 0) {
            await recordMaterialsToHistory(historyEntries)
        }

        showPhotoReviewModal.value = false
        await Swal.fire({
            icon: 'success',
            title: '配方已匯入',
            text: `已建立「${finalName}」（共 ${validRows.length} 項材料），可點選編輯調整。`,
            confirmButtonColor: '#16a34a'
        })
    } catch (err) {
        console.error('[confirmImportPhotoFormula error]', err)
        await Swal.fire({
            icon: 'error',
            title: '匯入失敗',
            text: err?.message || '寫入配方時發生錯誤',
            confirmButtonColor: '#dc2626'
        })
    } finally {
        savingPhotoFormula.value = false
    }
}

const toggleMaterialSelection = (mat) => {
    mat.active = !mat.active
    if (mat.active) {
        applyHistoryToMaterial(mat, false)
        if (!selectedMaterials.value.includes(mat)) {
            selectedMaterials.value.push(mat)
        }
    } else {
        selectedMaterials.value = selectedMaterials.value.filter(
            (m) => !(m.name === mat.name && m.category === mat.category)
        )
    }
    recalcTotals()
}

const addCustomMaterial = async () => {
    if (!newMaterialName.value || !newMaterialCategory.value) {
        return alert('請輸入材料名稱並選擇類別')
    }
    const db = getDb()
    const isDumpling = ['meat', 'fillings', 'flavor', 'seasoning'].includes(newMaterialCategory.value)
    const domainKey = isDumpling ? 'dumpling' : 'baking'

    if (db) {
        await db
            .ref(`users/${activeUid.value}/matbasic/${domainKey}/${newMaterialCategory.value}/${newMaterialName.value}`)
            .set({
                name: newMaterialName.value,
                category: newMaterialCategory.value,
                active: true
            })
    }

    if (domainKey === 'baking') {
        bakingBasic.value[newMaterialCategory.value] = {
            ...(bakingBasic.value[newMaterialCategory.value] || {}),
            [newMaterialName.value]: true
        }
    } else {
        dumplingBasic.value[newMaterialCategory.value] = {
            ...(dumplingBasic.value[newMaterialCategory.value] || {}),
            [newMaterialName.value]: true
        }
    }

    newMaterialName.value = ''
    refreshGroupsAndSelected()
}

const removeCustomMaterial = async (mat) => {
    const db = getDb()
    if (db && mat.mattype) {
        await db
            .ref(`users/${activeUid.value}/matbasic/${mat.mattype}/${mat.category}/${mat.name}`)
            .remove()
    }
    await loadAllFormulaData()
    refreshGroupsAndSelected()
}

const saveSelectedMaterials = async () => {
    const db = getDb()
    if (db && formulaName.value) {
        await db.ref(`users/${activeUid.value}/materials/${formulaName.value}`).remove()
        for (const m of selectedMaterials.value) {
            await db
                .ref(`users/${activeUid.value}/materials/${formulaName.value}/${m.category}/${m.name}`)
                .set({ ...m, active: true })
        }
        await recordMaterialsToHistory(selectedMaterials.value)
    }
    await loadAllFormulaData()
    alert('已儲存配方材料！')
}

const recalcRow = (mat) => {
    const w = Number(mat.weight) || 0
    const d = Number(mat.double) || 1
    const c = Number(mat.cost) || 0
    mat.size = w * d

    if (w > 0 && c > 0) {
        let unitCost = c
        if (mat.unit === '公斤' || mat.unit === '公升') {
            unitCost = c / 1000
        }
        mat.price = Number(((unitCost / w) * mat.size).toFixed(2))
    } else {
        mat.price = 0
    }
    recalcTotals()
}

const recalcTotals = () => {
    totalWeight.value = selectedMaterials.value.reduce((s, m) => s + (Number(m.weight) || 0), 0)
    totalSize.value = selectedMaterials.value.reduce((s, m) => s + (Number(m.size) || 0), 0)
    totalPrice.value = Number(
        selectedMaterials.value.reduce((s, m) => s + (Number(m.price) || 0), 0).toFixed(2)
    )
}

const saveMaterialCosts = async () => {
    recalcTotals()
    const db = getDb()
    if (db && formulaName.value) {
        for (const m of selectedMaterials.value) {
            await db
                .ref(`users/${activeUid.value}/materials/${formulaName.value}/${m.category}/${m.name}`)
                .set({ ...m, active: true })
        }
        await recordMaterialsToHistory(selectedMaterials.value)

        const target = formulasPayload.value.data.find((f) => f.id === formulaId.value)
        if (target) {
            target.total_weight = totalWeight.value
            target.total_size = totalSize.value
            target.total_price = totalPrice.value
        }
        await persistFormulas()
    }
    alert('已儲存材料成本！')
}

onMounted(() => {
    loadAllFormulaData()
})
</script>

<style scoped>
.formula-page {
    max-width: 600px;
    margin: 0 auto;
    padding: 8px;
    font-family: system-ui, -apple-system, sans-serif;
}
.top-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-bottom: 10px;
    flex-wrap: wrap;
}
.top-actions {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
}
.page-title {
    margin: 0;
    font-size: 1.05rem;
    font-weight: 700;
    color: #0f172a;
}
.btn-primary-action {
    background: #16a34a;
    color: #fff;
    border: none;
    border-radius: 8px;
    padding: 6px 12px;
    font-size: 0.85rem;
    font-weight: 700;
    cursor: pointer;
}
.btn-secondary-action {
    background: #eff6ff;
    color: #1d4ed8;
    border: 1px solid #bfdbfe;
    border-radius: 8px;
    padding: 6px 11px;
    font-size: 0.84rem;
    font-weight: 700;
    cursor: pointer;
}
.btn-ai-photo-action {
    background: #fdf4ff;
    color: #86198f;
    border: 1px solid #f5d0fe;
    border-radius: 8px;
    padding: 6px 11px;
    font-size: 0.84rem;
    font-weight: 700;
    cursor: pointer;
}
.formula-card-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
}
.formula-card {
    background: #fff;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 10px 12px;
}
.card-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-bottom: 6px;
}
.title-with-tag {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    min-width: 0;
}
.formula-name {
    font-size: 0.98rem;
    color: #0f172a;
}
.source-mask-tag {
    font-size: 0.7rem;
    font-weight: 600;
    color: #475569;
    background: #f1f5f9;
    padding: 1px 7px;
    border-radius: 999px;
}
.cost-pill {
    font-size: 0.78rem;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 999px;
    white-space: nowrap;
}
.cost-pill.has-cost {
    background: #ecfdf5;
    color: #059669;
}
.cost-pill.no-cost {
    background: #fef2f2;
    color: #dc2626;
}
.card-meta {
    display: flex;
    gap: 14px;
    font-size: 0.8rem;
    color: #64748b;
    margin-bottom: 8px;
}
.card-actions {
    display: flex;
    gap: 5px;
    flex-wrap: wrap;
}
.btn-soft-green, .btn-soft-amber, .btn-soft-blue, .btn-soft-red {
    flex: 1;
    border: none;
    border-radius: 6px;
    padding: 6px 8px;
    font-size: 0.78rem;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
}
.btn-soft-green { background: #f0fdf4; color: #15803d; }
.btn-soft-amber { background: #fffbeb; color: #b45309; flex: 0.42; }
.btn-soft-blue { background: #eff6ff; color: #1d4ed8; flex: 0.42; }
.btn-soft-red { background: #fef2f2; color: #dc2626; flex: 0.36; }
.modal-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: flex-end;
    justify-content: center;
    z-index: 1000;
}
.sheet-box {
    width: 100%;
    max-width: 600px;
    max-height: 88vh;
    background: #fff;
    border-top-left-radius: 18px;
    border-top-right-radius: 18px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
}
.sheet-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 16px;
    border-bottom: 1px solid #f1f5f9;
}
.sheet-header h3 { margin: 0; font-size: 1rem; }
.btn-close-x {
    border: none;
    background: #f1f5f9;
    border-radius: 50%;
    width: 28px;
    height: 28px;
    cursor: pointer;
}
.sub-tab-row {
    display: flex;
    border-bottom: 1px solid #e2e8f0;
    background: #f8fafc;
}
.sub-tab {
    flex: 1;
    border: none;
    background: transparent;
    padding: 8px;
    font-size: 0.85rem;
    font-weight: 600;
    color: #64748b;
    cursor: pointer;
}
.sub-tab.active {
    color: #16a34a;
    background: #fff;
    border-bottom: 2px solid #16a34a;
}
.sheet-body {
    padding: 14px 16px 20px;
    overflow-y: auto;
}
.form-col { display: flex; flex-direction: column; gap: 10px; }
.field-label { font-size: 0.85rem; font-weight: 700; color: #334155; }
.field-input, .field-select, .field-select-sm {
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    padding: 7px 9px;
    font-size: 0.86rem;
    background: #fff;
}
.code-input {
    text-transform: uppercase;
    letter-spacing: 1px;
    font-weight: 700;
}
.helper-hint {
    font-size: 0.76rem;
    color: #64748b;
    line-height: 1.4;
}
.inline-row, .seg-row, .cost-inputs-row { display: flex; gap: 6px; align-items: center; }
.flex-1 { flex: 1; min-width: 0; }
.seg-btn {
    flex: 1;
    border: 1px solid #cbd5e1;
    background: #fff;
    border-radius: 7px;
    padding: 6px;
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
}
.seg-btn.active { background: #16a34a; color: #fff; border-color: #16a34a; }
.cat-group { margin-top: 6px; }
.cat-title { font-size: 0.82rem; font-weight: 700; color: #475569; margin-bottom: 4px; }
.chip-wrap { display: flex; flex-wrap: wrap; gap: 6px; }
.mat-chip {
    background: #f1f5f9;
    color: #334155;
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 0.8rem;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 4px;
}
.mat-chip.active { background: #dc2626; color: #fff; }
.chip-del {
    border: none;
    background: rgba(255, 255, 255, 0.85);
    color: #111;
    border-radius: 50%;
    width: 16px;
    height: 16px;
    font-size: 0.65rem;
    cursor: pointer;
}
.cost-card {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 8px 10px;
    display: flex;
    flex-direction: column;
    gap: 6px;
}
.cost-card-top { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 0.82rem; }
.badge-info { background: #e0f2fe; color: #0369a1; padding: 2px 6px; border-radius: 5px; font-weight: 600; }
.badge-price { background: #dcfce7; color: #15803d; padding: 2px 6px; border-radius: 5px; font-weight: 600; }
.btn-history-fill {
    margin-left: auto;
    border: 1px solid #cbd5e1;
    background: #ffffff;
    color: #334155;
    border-radius: 5px;
    padding: 2px 7px;
    font-size: 0.72rem;
    font-weight: 700;
    cursor: pointer;
}
.summary-strip {
    display: flex;
    justify-content: space-around;
    background: #f1f5f9;
    border-radius: 8px;
    padding: 8px;
    font-size: 0.82rem;
}
.summary-strip > div { display: flex; flex-direction: column; align-items: center; gap: 2px; }
.btn-mini-blue {
    background: #2563eb;
    color: #fff;
    border: none;
    border-radius: 7px;
    padding: 7px 10px;
    font-size: 0.8rem;
    font-weight: 600;
    cursor: pointer;
}
.btn-submit-main {
    background: #16a34a;
    color: #fff;
    border: none;
    border-radius: 8px;
    padding: 9px;
    font-size: 0.92rem;
    font-weight: 700;
    cursor: pointer;
    margin-top: 4px;
}
.btn-submit-main:disabled {
    opacity: 0.6;
    cursor: not-allowed;
}
.share-code-badge {
    font-size: 0.7rem;
    font-weight: 700;
    color: #1d4ed8;
    background: #dbeafe;
    padding: 1px 7px;
    border-radius: 999px;
    letter-spacing: 0.4px;
}
.btn-soft-gray {
    flex: 0.45;
    border: none;
    border-radius: 6px;
    padding: 6px 8px;
    font-size: 0.78rem;
    font-weight: 600;
    background: #f1f5f9;
    color: #334155;
    cursor: pointer;
    white-space: nowrap;
}
.btn-soft-gray:hover {
    background: #e2e8f0;
}
.photo-preview-banner {
    display: flex;
    gap: 10px;
    align-items: center;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 8px;
}
.photo-preview-thumb {
    width: 64px;
    height: 64px;
    border-radius: 8px;
    object-fit: cover;
    flex-shrink: 0;
}
.photo-preview-meta {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 4px;
}
.review-list-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
}
.photo-draft-row {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 8px;
    display: flex;
    flex-direction: column;
    gap: 6px;
}
.btn-row-del {
    border: none;
    background: #fee2e2;
    color: #dc2626;
    border-radius: 6px;
    width: 30px;
    height: 32px;
    cursor: pointer;
    flex-shrink: 0;
}
.empty-box { text-align: center; color: #64748b; padding: 20px 10px; font-size: 0.88rem; }
</style>

<style>
.swal2-container {
    z-index: 2000 !important;
}
</style>
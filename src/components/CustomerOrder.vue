<template>
    <div class="customer-order-page">
        <!-- 載入遮罩 -->
        <div v-if="loading" class="loading-mask">
            <div class="loading-card">
                <div class="spinner"></div>
                <p class="loading-text">{{ submitting ? '正在送出您的訂單...' : '載入團購品項中...' }}</p>
            </div>
        </div>

        <!-- 頂部品牌與團購標題區 -->
        <header class="order-header">
            <div class="brand-badge">
                <i class="fas fa-bread-slice"></i>
                <span>熊幸福小小烘焙</span>
            </div>
            <h1 class="page-title">
                {{ expiredOrMissing ? '團購已結束' : (itemName || '載入中...') }}
            </h1>
            <p v-if="!expiredOrMissing && userName" class="buyer-greeting">
                <i class="fas fa-user-circle"></i>
                <span>訂購人：<strong>{{ userName }}</strong></span>
            </p>
        </header>

        <!-- 查無品項或已到期 -->
        <main class="order-main">
            <div v-if="expiredOrMissing" class="empty-state-card">
                <div class="empty-icon">
                    <i class="fas fa-store-slash"></i>
                </div>
                <h2 class="empty-title">查無該品項或已到期關閉</h2>
                <p class="empty-desc">此團購表單目前已截止收單，如有疑問歡迎直接於 LINE 群組詢問。</p>
            </div>

            <template v-else>
                <!-- 初始載入骨架提示 -->
                <div v-if="cart.length === 0 && !loading" class="empty-state-card">
                    <p class="empty-desc">目前尚無可選購的口味品項</p>
                </div>

                <!-- 品項卡片列表 -->
                <ul v-else class="cart-list">
                    <li
                        v-for="(item, index) in cart"
                        :key="`${item.flavor || 'single'}-${index}`"
                        class="cart-card"
                        :class="{
                            'is-selected': Number(quantities[index]) > 0,
                            'is-sold-out': isItemSoldOut(item)
                        }"
                    >
                        <div class="card-body">
                            <!-- 左側圖片輪播 -->
                            <div v-if="getImgList(item.imgs).length > 0" class="img-box">
                                <div :ref="(el) => setSwiperRef(el, index)" class="swiper">
                                    <div class="swiper-wrapper">
                                        <div
                                            v-for="(imgName, imgIdx) in getImgList(item.imgs)"
                                            :key="imgIdx"
                                            class="swiper-slide"
                                        >
                                            <img
                                                :src="`${CLOUDINARY_BASE_URL}${imgName}`"
                                                :alt="`${item.flavor || itemName} ${imgIdx + 1}`"
                                            />
                                        </div>
                                    </div>
                                </div>
                                <span v-if="getImgList(item.imgs).length > 1" class="img-count-badge">
                                    <i class="fas fa-images"></i> {{ getImgList(item.imgs).length }}
                                </span>
                            </div>

                            <!-- 右側資訊與數量操作 -->
                            <div class="info-col">
                                <div class="title-price-row">
                                    <h3 class="flavor-name">{{ item.flavor || itemName }}</h3>
                                    <span class="price-tag cute-accent-font">${{ item.price }}</span>
                                </div>

                                <!-- 庫存狀態與目前已訂購數量 -->
                                <div class="stock-row">
                                    <template v-if="Number(item.num) !== 0">
                                        <span v-if="Number(item.remain) === 0" class="stock-badge sold-out">
                                            已售完
                                        </span>
                                        <span
                                            v-else
                                            class="stock-badge"
                                            :class="{ 'low-stock': Number(item.remain) <= 5 }"
                                        >
                                            限量剩餘 {{ item.remain }} 個
                                        </span>
                                    </template>
                                    <span v-else class="stock-badge open-order">
                                        團購熱賣・開放預訂
                                    </span>

                                    <span v-if="getAlreadyOrderedQty(item) > 0" class="ordered-badge">
                                        <i class="fas fa-shopping-bag"></i> 已訂購 {{ getAlreadyOrderedQty(item) }}
                                    </span>
                                </div>

                                <!-- 數量步進器 -->
                                <div class="stepper-wrapper">
                                    <div class="controls-row">
                                        <button
                                            type="button"
                                            class="qty-btn minus"
                                            :disabled="isItemSoldOut(item) || quantities[index] <= 0"
                                            @click="changeQty(index, -1)"
                                            aria-label="減少數量"
                                        >
                                            <i class="fas fa-minus"></i>
                                        </button>

                                        <input
                                            type="number"
                                            inputmode="numeric"
                                            pattern="[0-9]*"
                                            min="0"
                                            :max="hasLimit(item) ? Number(item.remain) : undefined"
                                            :disabled="isItemSoldOut(item)"
                                            :value="quantities[index]"
                                            class="qty-input cute-accent-font"
                                            aria-label="訂購數量"
                                            @focus="$event.target.select()"
                                            @input="onQtyInput(index, item, $event)"
                                        />

                                        <button
                                            type="button"
                                            class="qty-btn plus"
                                            :disabled="isItemSoldOut(item) || isReachedMax(index, item)"
                                            @click="changeQty(index, 1)"
                                            aria-label="增加數量"
                                        >
                                            <i class="fas fa-plus"></i>
                                        </button>
                                    </div>

                                    <span v-if="hasLimit(item) && isReachedMax(index, item) && !isItemSoldOut(item)" class="limit-msg">
                                        已達庫存上限
                                    </span>
                                    <span v-else-if="Number(quantities[index]) > 0" class="subtotal-hint">
                                        小計 ${{ (Number(item.price) || 0) * (Number(quantities[index]) || 0) }}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </li>
                </ul>
            </template>
        </main>

        <!-- 底部固定結帳欄 -->
        <footer v-if="!expiredOrMissing && cart.length > 0" class="sticky-checkout-bar">
            <div class="checkout-inner">
                <div class="summary-block">
                    <div class="summary-label">
                        已選 <span class="total-qty">{{ totalQty }}</span> 件・合計
                    </div>
                    <div class="total-amount-row cute-accent-font">
                        <span class="currency">$</span>
                        <span class="total-amount">{{ totalAmount }}</span>
                    </div>
                </div>

                <button
                    type="button"
                    class="submit-btn"
                    :disabled="!liffReady || submitting || totalQty === 0"
                    @click="submitCart"
                >
                    <i v-if="!submitting" class="fas fa-check-circle"></i>
                    <span>{{ submitting ? '送出中...' : '確認送出' }}</span>
                </button>
            </div>
        </footer>
    </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import Swal from 'sweetalert2'
import Swiper from 'swiper'
import { Autoplay } from 'swiper/modules'
import 'swiper/css'
import { fetchOrderItemByName, submitOrderPayload } from '../services/api.js'

const LIFF_ID = '2007457926-zZpL9OHZ'
const CLOUDINARY_BASE_URL = 'https://res.cloudinary.com/dwavqm0sh/image/upload/'
const PENDING_NAME_KEY = 'pending_customer_order_name'

const resolveInitialItemName = () => {
    const params = new URLSearchParams(window.location.search)
    const fromQuery = (params.get('name') || '').trim()
    if (fromQuery) {
        sessionStorage.setItem(PENDING_NAME_KEY, fromQuery)
        return fromQuery
    }

    const liffState = params.get('liff.state') || ''
    if (liffState) {
        try {
            const normalizedState = liffState.startsWith('?') ? liffState : `?${liffState}`
            const stateParams = new URLSearchParams(normalizedState)
            const fromState = (stateParams.get('name') || '').trim()
            if (fromState) {
                sessionStorage.setItem(PENDING_NAME_KEY, fromState)
                return fromState
            }
        } catch {
            // 忽略解析例外
        }
    }

    const fromStorage = (sessionStorage.getItem(PENDING_NAME_KEY) || '').trim()
    if (fromStorage) {
        return fromStorage
    }

    return ''
}

const withTimeout = (promise, ms, label = '操作逾時') => {
    let timer = null
    const timeoutPromise = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(label)), ms)
    })
    return Promise.race([promise, timeoutPromise]).finally(() => {
        if (timer) clearTimeout(timer)
    })
}

const params = new URLSearchParams(window.location.search)
const itemName = ref(resolveInitialItemName())

const userId = ref('')
const userName = ref('')
const liffReady = ref(false)
const loading = ref(false)
const submitting = ref(false)
const expiredOrMissing = ref(false)

const cart = ref([])
const quantities = ref([])

const swiperElMap = new Map()
let swiperInstances = []

const setSwiperRef = (el, index) => {
    if (el) {
        swiperElMap.set(index, el)
    } else {
        swiperElMap.delete(index)
    }
}

const destroySwipers = () => {
    swiperInstances.forEach((inst) => {
        if (inst && typeof inst.destroy === 'function') {
            inst.destroy(true, true)
        }
    })
    swiperInstances = []
}

const initSwipers = async () => {
    destroySwipers()
    await nextTick()
    swiperElMap.forEach((el) => {
        if (el) {
            const inst = new Swiper(el, {
                modules: [Autoplay],
                autoplay: {
                    delay: 3000,
                    disableOnInteraction: false
                },
                loop: true
            })
            swiperInstances.push(inst)
        }
    })
}

const getImgList = (imgs) => {
    if (!imgs || String(imgs).trim() === '') return []
    return String(imgs)
        .split('|')
        .map((s) => s.trim())
        .filter(Boolean)
}

const getAlreadyOrderedQty = (item) => {
    const raw =
        item?.orderedQty ??
        item?.ordered_qty ??
        item?.alreadyOrdered ??
        item?.already_ordered ??
        item?.userOrdered ??
        item?.myQty ??
        item?.bookedQty ??
        item?.bought ??
        item?.ordered ??
        0

    const cleaned = typeof raw === 'string' ? raw.replace(/[^\d.-]/g, '') : raw
    const val = Number(cleaned)
    return isNaN(val) || val < 0 ? 0 : val
}

const hasLimit = (item) => Number(item?.num) !== 0
const isItemSoldOut = (item) => hasLimit(item) && Number(item?.remain) === 0
const isReachedMax = (index, item) => {
    if (!hasLimit(item)) return false
    return Number(quantities.value[index] || 0) >= Number(item.remain || 0)
}

const clampQty = (index, rawVal) => {
    const item = cart.value[index]
    let num = parseInt(rawVal, 10)
    if (isNaN(num) || num < 0) num = 0
    if (item && hasLimit(item)) {
        const max = Number(item.remain) || 0
        if (num > max) num = max
    }
    quantities.value[index] = num
}

const changeQty = (index, delta) => {
    const cur = Number(quantities.value[index] || 0)
    clampQty(index, cur + delta)
}

const onQtyInput = (index, item, event) => {
    let val = parseInt(event.target.value, 10)
    if (isNaN(val) || val < 0) val = 0
    if (hasLimit(item)) {
        const max = Number(item.remain) || 0
        if (val > max) val = max
    }
    event.target.value = String(val)
    quantities.value[index] = val
}

const totalQty = computed(() => {
    return quantities.value.reduce((sum, q) => sum + (Number(q) || 0), 0)
})

const totalAmount = computed(() => {
    return cart.value.reduce((sum, item, idx) => {
        return sum + (Number(item.price) || 0) * (Number(quantities.value[idx]) || 0)
    }, 0)
})

const buildOrderSummaryHtml = () => {
    let html = '<div style="font-size:16px; color:#2d241e;">'
    html += '<table style="width:100%; border-collapse:collapse; text-align:left;">'
    html += '<thead><tr style="border-bottom:2px solid #e8dfd5; color:#7c6a5c;"><th style="padding:8px 4px;">品項</th><th style="padding:8px 4px; text-align:center;">數量</th><th style="padding:8px 4px; text-align:right;">小計</th></tr></thead><tbody>'
    let total = 0

    cart.value.forEach((item, index) => {
        const qty = Number(quantities.value[index]) || 0
        if (qty > 0) {
            const subtotal = (Number(item.price) || 0) * qty
            total += subtotal
            const label =
                item.flavor && item.flavor !== itemName.value
                    ? `${itemName.value} - ${item.flavor}`
                    : itemName.value
            html += `<tr style="border-bottom:1px solid #f2ece4;"><td style="padding:10px 4px; font-weight:600;">${label}</td><td style="padding:10px 4px; text-align:center;">× ${qty}</td><td style="padding:10px 4px; text-align:right; font-weight:600;">$${subtotal}</td></tr>`
        }
    })

    html += `</tbody></table><div style="margin-top:14px; text-align:right; font-size:20px; color:#c2410c;"><strong>總金額：$${total}</strong></div></div>`
    return html
}

const fetchCart = async () => {
    if (!itemName.value) {
        expiredOrMissing.value = true
        cart.value = []
        quantities.value = []
        loading.value = false
        return
    }

    loading.value = true
    expiredOrMissing.value = false

    try {
        const data = await withTimeout(
            fetchOrderItemByName(itemName.value, userId.value),
            15000,
            '載入團購品項逾時'
        )

        const list = Array.isArray(data) ? data : []
        const first = list[0]
        const isClosedOrMissing =
            list.length === 0 ||
            !first ||
            first === '---' ||
            typeof first.status !== 'undefined'

        if (isClosedOrMissing) {
            expiredOrMissing.value = true
            cart.value = []
            quantities.value = []
            sessionStorage.removeItem(PENDING_NAME_KEY)
            loading.value = false

            await Swal.fire({
                icon: 'warning',
                title: '查無該品項',
                text: first?.msg || '該品項尚未開團、已到期或已結單！',
                confirmButtonText: '知道了',
                confirmButtonColor: '#8c5a3c'
            })
            return
        }

        cart.value = list
        quantities.value = cart.value.map(() => 0)
        loading.value = false
        await initSwipers()
    } catch (err) {
        console.error('fetchCart error:', err)
        expiredOrMissing.value = true
        cart.value = []
        quantities.value = []
        loading.value = false
        await Swal.fire({
            icon: 'error',
            title: '載入失敗',
            text: err?.message === '載入團購品項逾時'
                ? '伺服器回應逾時，請稍後再試'
                : '無法取得購物車品項，請稍後再試',
            confirmButtonColor: '#8c5a3c'
        })
    } finally {
        loading.value = false
    }
}

const initLiff = async () => {
    if (!itemName.value) {
        console.warn('缺少 name 參數，無法載入團購品項')
        expiredOrMissing.value = true
        loading.value = false
        return
    }

    loading.value = true

    const liff = window.liff
    if (!liff) {
        userId.value = params.get('userId') || localStorage.getItem('cached_userId') || 'test_buyer'
        userName.value = params.get('userName') || '測試買家'
        liffReady.value = true
        await fetchCart()
        return
    }

    try {
        await withTimeout(liff.init({ liffId: LIFF_ID }), 12000, 'LINE LIFF 初始化逾時')
        if (!liff.isLoggedIn()) {
            sessionStorage.setItem(PENDING_NAME_KEY, itemName.value)
            const redirectUrl = new URL(`${window.location.origin}${window.location.pathname}`)
            redirectUrl.searchParams.set('name', itemName.value)
            liff.login({
                redirectUri: redirectUrl.toString()
            })
            return
        }

        const profile = await withTimeout(liff.getProfile(), 8000, '取得 LINE 個人資料逾時')
        userId.value = profile.userId
        userName.value = profile.displayName
        liffReady.value = true
        await fetchCart()
    } catch (err) {
        console.error('LIFF 初始化失敗:', err)
        loading.value = false
        await Swal.fire({
            icon: 'error',
            title: 'LINE 登入失敗',
            text: '請重新開啟連結再試一次',
            confirmButtonColor: '#8c5a3c'
        })
    } finally {
        loading.value = false
    }
}

const submitCart = async () => {
    if (!userId.value) {
        await Swal.fire({
            icon: 'warning',
            title: '尚未取得使用者身分',
            text: '請確認已登入 LINE 後再送出',
            confirmButtonColor: '#8c5a3c'
        })
        return
    }

    const allZero = quantities.value.every((q) => !Number(q) || Number(q) <= 0)
    if (allZero) {
        await Swal.fire({
            icon: 'warning',
            title: '無法送出',
            text: '請至少選擇一項數量再送出！',
            confirmButtonText: '知道了',
            confirmButtonColor: '#8c5a3c'
        })
        return
    }

    submitting.value = true
    loading.value = true

    try {
        const orderPayload = {
            orders: cart.value.map((item, idx) => ({
                flavor: item.flavor,
                qty: Number(quantities.value[idx]) || 0
            })),
            name: userName.value,
            id: userId.value,
            item: itemName.value
        }

        const result = await withTimeout(
            submitOrderPayload(orderPayload),
            15000,
            '送出訂單逾時'
        )
        const firstResult = Array.isArray(result) ? result[0] : result

        submitting.value = false
        loading.value = false

        if (firstResult && firstResult.status === 'success') {
            const summaryHtml = buildOrderSummaryHtml()
            await Swal.fire({
                title: '訂購成功・訂單明細',
                html: summaryHtml,
                icon: 'success',
                confirmButtonText: '完成',
                confirmButtonColor: '#06c755',
                footer: '<small style="color:#7c6a5c;">如有其他任何問題，可詢問熊幸福小小烘焙哦~</small>'
            })

            quantities.value = cart.value.map(() => 0)
            await fetchCart()
        } else {
            await Swal.fire({
                title: '訂購失敗',
                html: firstResult?.alert || firstResult?.msg || '送出失敗，請稍後再試',
                icon: 'error',
                confirmButtonColor: '#8c5a3c',
                footer: '<small style="color:#7c6a5c;">如有其他任何問題，可詢問熊幸福小小烘焙哦~</small>'
            })
        }
    } catch (err) {
        console.error('送出訂單錯誤:', err)
        submitting.value = false
        loading.value = false
        await Swal.fire({
            title: '系統異常',
            text: err?.message === '送出訂單逾時'
                ? '伺服器回應逾時，請稍後再試一次'
                : '網路連線不穩，請稍後再試一次',
            icon: 'error',
            confirmButtonColor: '#8c5a3c'
        })
    } finally {
        submitting.value = false
        loading.value = false
    }
}

onMounted(() => {
    initLiff()
})

onBeforeUnmount(() => {
    destroySwipers()
})
</script>

<style scoped>
.customer-order-page {
    --bg-cream: #fdfaf6;
    --bg-card: #ffffff;
    --bg-warm-tint: #fff8f1;
    --brand-primary: #8c5a3c;
    --brand-accent: #b87a56;
    --brand-soft: #f4ebe1;
    --text-main: #2d241e;
    --text-muted: #7c6a5c;
    --border-subtle: #eadfd5;
    --price-red: #c2410c;
    --line-green: #06c755;
    --line-green-dark: #05b04a;

    --font-cute-main: '肉丸體', 'Nikumaru', 'Zen Maru Gothic', 'Humour', 'Noto Sans TC', -apple-system, BlinkMacSystemFont, sans-serif;
    --font-cute-accent: 'Humour', '肉丸體', 'Nikumaru', 'Zen Maru Gothic', 'Noto Sans TC', sans-serif;

    font-family: var(--font-cute-main);
    background-color: var(--bg-cream);
    color: var(--text-main);
    min-height: 100vh;
    margin: 0 auto;
    max-width: 560px;
    padding-bottom: calc(96px + env(safe-area-inset-bottom));
    box-sizing: border-box;
    -webkit-tap-highlight-color: transparent;
}

.cute-accent-font {
    font-family: var(--font-cute-accent);
}

.customer-order-page :deep(button),
.customer-order-page :deep(input),
.customer-order-page :deep(select),
.customer-order-page :deep(textarea) {
    font-family: inherit;
}

.order-header {
    background: linear-gradient(180deg, #f6ece2 0%, var(--bg-cream) 100%);
    padding: 20px 18px 14px;
    text-align: center;
    border-bottom: 1px solid var(--border-subtle);
}

.brand-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background-color: var(--brand-soft);
    color: var(--brand-primary);
    font-size: 13px;
    font-weight: 700;
    padding: 5px 12px;
    border-radius: 999px;
    letter-spacing: 0.5px;
    margin-bottom: 10px;
}

.page-title {
    font-size: 26px;
    font-weight: 800;
    color: var(--text-main);
    margin: 0;
    line-height: 1.3;
    word-break: break-word;
}

.buyer-greeting {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin: 10px 0 0;
    font-size: 15px;
    color: var(--text-muted);
    background: #ffffff;
    padding: 5px 14px;
    border-radius: 999px;
    border: 1px solid var(--border-subtle);
}

.buyer-greeting strong {
    color: var(--brand-primary);
}

.order-main {
    padding: 16px 14px;
}

.empty-state-card {
    background: var(--bg-card);
    border: 1px solid var(--border-subtle);
    border-radius: 16px;
    padding: 36px 20px;
    text-align: center;
    margin-top: 12px;
    box-shadow: 0 4px 16px rgba(140, 90, 60, 0.06);
}

.empty-icon {
    width: 60px;
    height: 60px;
    margin: 0 auto 14px;
    border-radius: 50%;
    background: var(--brand-soft);
    color: var(--brand-primary);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 26px;
}

.empty-title {
    font-size: 20px;
    font-weight: 700;
    margin: 0 0 8px;
    color: var(--text-main);
}

.empty-desc {
    font-size: 16px;
    color: var(--text-muted);
    margin: 0;
    line-height: 1.5;
}

.cart-list {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 14px;
}

.cart-card {
    background: var(--bg-card);
    border: 1.5px solid var(--border-subtle);
    border-radius: 16px;
    padding: 14px;
    box-shadow: 0 3px 12px rgba(45, 36, 30, 0.04);
    transition: border-color 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease;
}

.cart-card.is-selected {
    border-color: var(--brand-accent);
    background-color: var(--bg-warm-tint);
    box-shadow: 0 6px 18px rgba(140, 90, 60, 0.12);
}

.cart-card.is-sold-out {
    opacity: 0.65;
    background-color: #f8f6f4;
}

.card-body {
    display: flex;
    align-items: stretch;
    gap: 14px;
}

.img-box {
    position: relative;
    width: 92px;
    height: 92px;
    border-radius: 12px;
    overflow: hidden;
    flex-shrink: 0;
    background-color: var(--brand-soft);
    border: 1px solid var(--border-subtle);
}

.swiper {
    width: 100%;
    height: 100%;
}

.swiper-slide img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
}

.img-count-badge {
    position: absolute;
    right: 5px;
    bottom: 5px;
    z-index: 2;
    background: rgba(45, 36, 30, 0.72);
    color: #ffffff;
    font-size: 11px;
    font-weight: 600;
    padding: 2px 6px;
    border-radius: 6px;
    backdrop-filter: blur(2px);
}

.info-col {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
}

.title-price-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 8px;
}

.flavor-name {
    font-size: 20px;
    font-weight: 700;
    color: var(--text-main);
    margin: 0;
    line-height: 1.3;
    word-break: break-word;
}

.price-tag {
    font-size: 21px;
    font-weight: 800;
    color: var(--price-red);
    white-space: nowrap;
    flex-shrink: 0;
}

.stock-row {
    margin-top: 6px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
}

.stock-badge {
    display: inline-block;
    font-size: 13px;
    font-weight: 600;
    padding: 2px 9px;
    border-radius: 6px;
    background-color: #f1ebe4;
    color: var(--brand-primary);
}

.stock-badge.low-stock {
    background-color: #fef3c7;
    color: #b45309;
}

.stock-badge.sold-out {
    background-color: #fee2e2;
    color: #b91c1c;
}

.stock-badge.open-order {
    background-color: #ecfdf5;
    color: #047857;
}

.ordered-badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 13px;
    font-weight: 700;
    padding: 2px 9px;
    border-radius: 6px;
    background-color: #fff7ed;
    color: #c2410c;
    border: 1px solid #fed7aa;
}

.stepper-wrapper {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 12px;
}

.controls-row {
    display: inline-flex;
    align-items: center;
    background-color: #f6f0ea;
    border: 1px solid var(--border-subtle);
    border-radius: 12px;
    padding: 3px;
}

.qty-btn {
    width: 42px;
    height: 42px;
    border-radius: 9px;
    border: none;
    background-color: #ffffff;
    color: var(--brand-primary);
    font-size: 16px;
    display: flex;
    justify-content: center;
    align-items: center;
    cursor: pointer;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
    transition: transform 0.1s ease, background-color 0.15s ease;
}

.qty-btn.plus:not(:disabled) {
    background-color: var(--brand-primary);
    color: #ffffff;
}

.qty-btn:active:not(:disabled) {
    transform: scale(0.94);
}

.qty-btn:disabled {
    opacity: 0.35;
    cursor: not-allowed;
    box-shadow: none;
}

.qty-input {
    width: 52px;
    height: 40px;
    text-align: center;
    font-size: 20px;
    font-weight: 700;
    color: var(--text-main);
    background: transparent;
    border: none;
    outline: none;
    padding: 0;
    -moz-appearance: textfield;
}

.qty-input::-webkit-outer-spin-button,
.qty-input::-webkit-inner-spin-button {
    -webkit-appearance: none;
    margin: 0;
}

.limit-msg {
    font-size: 13px;
    font-weight: 700;
    color: #dc2626;
}

.subtotal-hint {
    font-size: 14px;
    font-weight: 700;
    color: var(--brand-primary);
}

.sticky-checkout-bar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 100;
    background: rgba(255, 255, 255, 0.96);
    backdrop-filter: blur(10px);
    border-top: 1px solid var(--border-subtle);
    box-shadow: 0 -4px 20px rgba(45, 36, 30, 0.08);
    padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
}

.checkout-inner {
    max-width: 560px;
    margin: 0 auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
}

.summary-block {
    display: flex;
    flex-direction: column;
}

.summary-label {
    font-size: 13px;
    color: var(--text-muted);
    font-weight: 600;
}

.total-qty {
    color: var(--brand-primary);
    font-weight: 800;
}

.total-amount-row {
    display: flex;
    align-items: baseline;
    color: var(--price-red);
    line-height: 1.1;
    margin-top: 2px;
}

.currency {
    font-size: 17px;
    font-weight: 800;
    margin-right: 2px;
}

.total-amount {
    font-size: 28px;
    font-weight: 900;
    letter-spacing: -0.5px;
}

.submit-btn {
    flex: 1;
    max-width: 220px;
    height: 52px;
    padding: 0 20px;
    font-size: 19px;
    font-weight: 800;
    background-color: var(--line-green);
    color: #ffffff;
    border: none;
    border-radius: 14px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    cursor: pointer;
    box-shadow: 0 4px 12px rgba(6, 199, 85, 0.28);
    transition: background-color 0.15s ease, transform 0.1s ease;
}

.submit-btn:active:not(:disabled) {
    background-color: var(--line-green-dark);
    transform: scale(0.98);
}

.submit-btn:disabled {
    background-color: #cbd5e1;
    box-shadow: none;
    cursor: not-allowed;
}

.loading-mask {
    position: fixed;
    inset: 0;
    background: rgba(45, 36, 30, 0.45);
    backdrop-filter: blur(2px);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 9999;
}

.loading-card {
    background: #ffffff;
    padding: 24px 30px;
    border-radius: 16px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.18);
}

.loading-text {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    color: var(--text-main);
}

.spinner {
    width: 44px;
    height: 44px;
    border: 4px solid var(--brand-soft);
    border-top: 4px solid var(--brand-primary);
    border-radius: 50%;
    animation: spin 0.9s linear infinite;
}

@keyframes spin {
    to {
        transform: rotate(360deg);
    }
}

@media (max-width: 374px) {
    .img-box {
        width: 78px;
        height: 78px;
    }

    .flavor-name {
        font-size: 18px;
    }

    .qty-btn {
        width: 38px;
        height: 38px;
    }

    .qty-input {
        width: 44px;
        font-size: 18px;
    }
}
</style>

<style>
.swal2-popup {
    font-family: '肉丸體', 'Nikumaru', 'Zen Maru Gothic', 'Humour', 'Noto Sans TC', sans-serif !important;
}
.swal2-container {
    z-index: 10000 !important;
}
</style>
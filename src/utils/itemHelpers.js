import Swal from 'sweetalert2'

export const CLOUDINARY_BASE_URL = 'https://res.cloudinary.com/dwavqm0sh/image/upload/'

export const showSwalSuccess = (title, text = '') => {
    return Swal.fire({
        icon: 'success',
        title,
        text: text || undefined,
        confirmButtonText: '確定',
        confirmButtonColor: '#16a34a'
    })
}

export const showSwalError = (title, text = '') => {
    return Swal.fire({
        icon: 'error',
        title,
        text: text || undefined,
        confirmButtonText: '確定',
        confirmButtonColor: '#dc2626'
    })
}

export const showSwalInfo = (title, text = '') => {
    return Swal.fire({
        icon: 'info',
        title,
        text: text || undefined,
        confirmButtonText: '確定',
        confirmButtonColor: '#2563eb'
    })
}

export const showSwalConfirm = async (title, text = '此操作無法復原！', confirmText = '確定') => {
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

export const parseRawImageString = (rawImgStr) => {
    if (!rawImgStr || String(rawImgStr).trim() === '') return []
    return String(rawImgStr)
        .split('|')
        .map(s => s.trim())
        .filter(Boolean)
        .map(filename => (filename.startsWith('http') ? filename : `${CLOUDINARY_BASE_URL}${filename}`))
}

export const compressImageFile = (file, maxEdge = 1280, quality = 0.8) => {
    return new Promise((resolve, reject) => {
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
}

export const formatSlashDate = (dateObj) => {
    const d = dateObj instanceof Date ? dateObj : new Date(dateObj)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${y}/${m}/${day}`
}

export const getMonthsAgoSlashStr = (months) => {
    const d = new Date()
    d.setMonth(d.getMonth() - months)
    return formatSlashDate(d)
}
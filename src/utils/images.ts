import { useStore } from '@/store'

function getIconServer() {
  try {
    return (useStore().global.iconServer || '').trim()
  } catch {
    return ''
  }
}

function normalizeIconServer(server: string) {
  let result = server.trim()
  if (!result) return ''
  if (result.startsWith('//')) {
    result = `https:${result}`
  } else if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(result)) {
    result = `https://${result}`
  }
  try {
    const url = new URL(result)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return ''
    return result.replace(/\/+$/, '')
  } catch {
    return ''
  }
}

export function isIconServerConfigured() {
  return !!normalizeIconServer(getIconServer())
}

/**
 * Build the URL of a site's favicon, used when no icon server is configured.
 * Sites entered without a protocol fall back to https, matching website URL handling.
 */
export function getSiteFavicon(target: string) {
  const input = target.trim()
  if (!input) return ''
  let url: URL
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(input) ? input : `https://${input}`)
  } catch {
    return ''
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return ''
  return `${url.origin}/favicon.ico`
}

/**
 * Build an icon request for the configured icon server.
 * Returns an empty string when no valid icon server is configured.
 * A `{url}` placeholder in the configured address is supported for custom services.
 */
function getIconApiUrl(target: string, apiPath: string, extraQuery: string[] = []) {
  const server = normalizeIconServer(getIconServer())
  if (!server) return ''
  const site = target.trim().replace(/^https?:\/\//i, '')
  if (server.includes('{url}')) {
    return server.replace(/\{url\}/g, encodeURIComponent(site))
  }
  const endpoint = /\/api\/icon(?:\/v2)?$/i.test(server) ? server : `${server}${apiPath}`
  const query = [`url=${encodeURIComponent(site)}`, ...extraQuery]
  return `${endpoint}${endpoint.includes('?') ? '&' : '?'}${query.join('&')}`
}

function getIconUrl(target: string, apiPath: string, extraQuery: string[] = []) {
  return getIconApiUrl(target, apiPath, extraQuery) || getSiteFavicon(target)
}

export function getBase64ByAjax(url: string, formatter = 'image/png', processFn?: any, timeout?: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('GET', url, true)
    xhr.responseType = 'arraybuffer'
    if (timeout) {
      xhr.timeout = timeout
    }
    xhr.onload = () => {
      if (xhr.status === 200) {
        const uInt8Array = new Uint8Array(xhr.response)
        let i = uInt8Array.length
        const binaryString = Array.from({ length: i })
        while (i--) {
          binaryString[i] = String.fromCharCode(uInt8Array[i])
        }
        const data = binaryString.join('')
        const base64 = window.btoa(data)
        const dataURL = 'data:' + (formatter || 'image/png') + ';base64,' + base64
        resolve(dataURL)
      }
    }
    xhr.onerror = (e) => {
      reject(e)
    }
    xhr.onprogress = (e) => {
      processFn && processFn(e)
    }
    if (timeout) {
      xhr.ontimeout = (e) => {
        xhr.abort()
        reject(e)
      }
    }
    xhr.send()
  })
}

export function getTransparentIcon(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    // 目标第三方服务不需要接收协议前缀
    // const target = `https://favicon.cccyun.cc/${url.replace(/http(s)?:\/\//, '')}`
    const target = getTargetIconV2(url)
    getBase64ByAjax(target, 'image/x-icon', null, 5000).then((base64: any) => {
      const img = new Image() as HTMLImageElement
      img.src = base64
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d') as CanvasRenderingContext2D
        const w = img.width > 32 ? 32 : img.width
        const h = img.height > 32 ? 32 : img.height
        canvas.width = w;
        canvas.height = h;
        context.drawImage(img, 0, 0, w, h)
        const imgData = context.getImageData(0, 0, w, h)
        const [r0, g0, b0, a0] = [255, 255, 255, 255]
        const tolerance = 0;
        for (let i = 0; i < imgData.data.length; i += 4) {
          const r = imgData.data[i];
          const g = imgData.data[i + 1];
          const b = imgData.data[i + 2];
          const a = imgData.data[i + 3];
          const t = Math.sqrt((r - r0) ** 2 + (g - g0) ** 2 + (b - b0) ** 2 + (a - a0) ** 2);
          if (t <= tolerance) {
            imgData.data[i] = 0;
            imgData.data[i + 1] = 0;
            imgData.data[i + 2] = 0;
            imgData.data[i + 3] = 0;
          }
        }
        context.putImageData(imgData, 0, 0);
        const newBase64: string = canvas.toDataURL('image/png');
        resolve(newBase64)
      }
      img.onerror = (e) => {
        reject(e)
      }
    }, (e) => {
      reject(e)
    })
  })
}

export function getTargetIcon(target: string, type: 'redirect' | 'source' = 'redirect', disabledCache = false) {
  const extraQuery: string[] = []
  if (type === 'source') {
    extraQuery.push('type=source')
  }
  if (disabledCache) {
    extraQuery.push('disabledCache=1')
  }
  return getIconUrl(target, '/api/icon', extraQuery)
}

export async function getTargetIconLink(target: string, disabledCache = false) {
  const extraQuery: string[] = []
  if (disabledCache) {
    extraQuery.push('disabledCache=1')
  }
  extraQuery.push('type=link')
  const result = getIconApiUrl(target, '/api/icon', extraQuery)
  if (!result) {
    return getSiteFavicon(target)
  }
  if (normalizeIconServer(getIconServer()).includes('{url}')) {
    return result
  }
  const res = await fetch(result)
  const link = await res.text()
  return link
}

export function getTargetIconV2(target: string) {
  return getIconUrl(target, '/api/icon/v2')
}

export function cutImageBase64(file: File, wid: number, quality = 1) {
  return new Promise((resolve, reject) => {
    const blob = URL.createObjectURL(file);
    const img = new Image();
    img.src = blob;
    img.onload = () => {
      let w = img.width
      let h = img.height
      const scale = w / h
      w = wid || w;
      h = w / scale;
      // 生成canvas
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
      canvas.setAttribute('width', w + 'px');
      canvas.setAttribute('height', h + 'px');
      ctx.drawImage(img, 0, 0, w, h);
      const base64 = canvas.toDataURL('image/png', quality);
      resolve(base64)
    }
    img.onerror = (e) => {
      reject(e)
    }
  })
}

// SvgToPng
export function svgBase64ToPng(svgBase64: string, width: number, quality = 1): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.src = svgBase64
    img.onload = () => {
      let w = img.width
      let h = img.height
      const scale = w / h
      w = width || w;
      h = w / scale;
      // 生成canvas
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
      canvas.setAttribute('width', w + 'px');
      canvas.setAttribute('height', h + 'px');
      ctx.drawImage(img, 0, 0, w, h);
      const base64 = canvas.toDataURL('image/png', quality);
      resolve(base64)
    }
    img.onerror = (e) => {
      reject(e)
    }
  })
}

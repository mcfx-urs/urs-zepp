import { setTimeout, clearTimeout } from '@zos/timer'
import { RELAY_TOKEN } from './relay-token'

// urs-android's local relay listens on loopback only. The Zepp App's side
// service does the actual fetch (app-side/index.js) on the same phone, so
// 127.0.0.1 reaches urs-android without the backend's WireGuard tunnel.
export const RELAY_BASE_URL = 'http://127.0.0.1:8787'

// Backstop for a request that never settles (BLE gone, page left).
const REQUEST_TIMEOUT_MS = 30000

/**
 * Sends one request to the relay through `page` (a BasePage). Resolves with
 * the response for any completed HTTP exchange (zml's httpRequest does not
 * reject on 4xx/5xx, the caller checks `res.status`) and rejects on a
 * network failure or timeout.
 */
export function relayRequest(page, method, path) {
  return new Promise((resolve, reject) => {
    let settled = false
    const finish = (fn, value) => {
      if (settled) {
        return
      }
      settled = true
      clearTimeout(watchdog)
      fn(value)
    }
    const watchdog = setTimeout(() => finish(reject, new Error('timeout')), REQUEST_TIMEOUT_MS)
    page
      .httpRequest({
        method,
        url: `${RELAY_BASE_URL}${path}`,
        headers: { 'x-relay-token': RELAY_TOKEN },
      })
      .then((res) => finish(resolve, res))
      .catch((e) => finish(reject, e))
  })
}

export function isOk(res) {
  return !!res && res.status >= 200 && res.status < 300
}

// The body may arrive as a string or already parsed, depending on the
// content type.
export function parseBody(res) {
  const body = res && res.body
  if (body && typeof body === 'object') {
    return body
  }
  try {
    return JSON.parse(body)
  } catch (e) {
    return null
  }
}

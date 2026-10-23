import { setTimeout, clearTimeout } from '@zos/timer'
import { readFileSync, rmSync } from '@zos/fs'
import { RELAY_TOKEN } from './relay-token'

// Same loopback relay the beer/chore actions use — the Zepp App side
// service does the real fetch, so 127.0.0.1 reaches urs-android without the
// backend tunnel.
const CHUNK_ENDPOINT = 'http://127.0.0.1:8787/api/watch/audio-note-chunk'

// zml BLE messaging (~5 KB/s measured) aborts a body mid-stream beyond
// roughly 40 KB base64. 24 KB raw per chunk (~32 KB base64) stays inside the
// range that transfers reliably.
const CHUNK_RAW_BYTES = 24 * 1024

// Backstop for a request that never settles.
const UPLOAD_WATCHDOG_MS = 90000

// Encode this many input bytes per tick, yielding between slices so a large
// note never blocks the UI. Multiple of 3 to keep base64 groups aligned.
const B64_SLICE_BYTES = 6144
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

export function base64FromBytes(bytes, onDone) {
  const parts = []
  let i = 0
  const step = () => {
    const end = Math.min(bytes.length, i + B64_SLICE_BYTES)
    const buf = []
    for (; i < end; i += 3) {
      const b0 = bytes[i]
      const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0
      const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0
      buf.push(B64[b0 >> 2])
      buf.push(B64[((b0 & 3) << 4) | (b1 >> 4)])
      buf.push(i + 1 < bytes.length ? B64[((b1 & 15) << 2) | (b2 >> 6)] : '=')
      buf.push(i + 2 < bytes.length ? B64[b2 & 63] : '=')
    }
    parts.push(buf.join(''))
    if (i < bytes.length) {
      setTimeout(step, 0)
    } else {
      onDone(parts.join(''))
    }
  }
  step()
}

// The relay answers a reminder memo's final chunk with JSON; the body may
// arrive as a string or already parsed, depending on the content type.
function parseBody(res) {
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

/**
 * Sends one recorded note to the relay in chunks. `page` is a BasePage (for
 * httpRequest). `kind` 'reminder' marks a memo whose spoken time becomes a
 * reminder: the relay then answers the last chunk with
 * { status: 'ok' | 'queued' | 'failed', reason, remindAtEpochSeconds, text }.
 * Calls onProgress(done, total) per chunk and finally
 * onDone({ ok, reply }) — ok is false when the file was not delivered
 * (it stays on the watch), reply is the parsed relay answer for a reminder.
 */
export function sendAudioFile(page, { rel, recordedAtMillis, kind, onProgress, onDone }) {
  let bytes
  try {
    bytes = new Uint8Array(readFileSync({ path: rel }))
  } catch (e) {
    onDone({ ok: false })
    return
  }
  if (bytes.length === 0) {
    onDone({ ok: false })
    return
  }
  const uploadId = rel.replace(/\.opus$/, '')
  const chunkCount = Math.max(1, Math.ceil(bytes.length / CHUNK_RAW_BYTES))

  const sendChunk = (chunkIndex) => {
    onProgress(chunkIndex + 1, chunkCount)
    const start = chunkIndex * CHUNK_RAW_BYTES
    const end = Math.min(bytes.length, start + CHUNK_RAW_BYTES)
    base64FromBytes(bytes.subarray(start, end), (b64) => postChunk(chunkIndex, b64))
  }

  const postChunk = (chunkIndex, b64) => {
    let settled = false
    const done = (fn) => {
      if (settled) {
        return
      }
      settled = true
      clearTimeout(watchdog)
      fn()
    }
    const watchdog = setTimeout(() => done(() => onDone({ ok: false })), UPLOAD_WATCHDOG_MS)

    const headers = {
      'x-relay-token': RELAY_TOKEN,
      'content-type': 'text/plain',
      'x-audio-encoding': 'base64',
      'x-upload-id': uploadId,
      'x-chunk-index': String(chunkIndex),
      'x-chunk-count': String(chunkCount),
      'x-recorded-at': recordedAtMillis,
    }
    if (kind) {
      headers['x-audio-kind'] = kind
    }

    page
      .httpRequest({ method: 'POST', url: CHUNK_ENDPOINT, headers, body: b64 })
      .then((res) => {
        done(() => {
          // httpRequest resolves for any completed response, not just 2xx.
          if (!(res && res.status >= 200 && res.status < 300)) {
            onDone({ ok: false })
          } else if (chunkIndex + 1 < chunkCount) {
            sendChunk(chunkIndex + 1)
          } else {
            try {
              rmSync({ path: rel })
            } catch (e) {
              // best-effort — a stale file just shows up in the file manager
            }
            onDone({ ok: true, reply: kind ? parseBody(res) : null })
          }
        })
      })
      .catch(() => done(() => onDone({ ok: false })))
  }

  sendChunk(0)
}

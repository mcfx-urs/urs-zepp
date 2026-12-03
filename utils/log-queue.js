import { localStorage } from '@zos/storage'
import { relayRequest, isOk } from './relay'

// Beer and chore taps are stored here first and sent to the relay from the
// queue, so a tap is confirmed at once and survives a missing phone or
// backend. Each entry carries its tap time and an id the relay uses to log
// a resent entry only once.
const QUEUE_KEY = 'logQueue'

function load() {
  try {
    const list = JSON.parse(localStorage.getItem(QUEUE_KEY, '[]'))
    return Array.isArray(list) ? list : []
  } catch (e) {
    return []
  }
}

function save(list) {
  localStorage.setItem(QUEUE_KEY, JSON.stringify(list))
}

function remove(id) {
  save(load().filter((entry) => entry.id !== id))
}

function enqueue(fields) {
  const at = Date.now()
  const id = `${fields.kind}-${at.toString(36)}-${Math.floor(Math.random() * 0x7fffffff).toString(36)}`
  const list = load()
  list.push({ ...fields, id, at })
  save(list)
}

export function enqueueBeer(volume) {
  enqueue({ kind: 'beer', volume })
}

export function enqueueChore(typeId) {
  enqueue({ kind: 'chore', typeId })
}

export function pendingCount() {
  return load().length
}

function pathFor(entry) {
  const tap = `at=${entry.at}&id=${encodeURIComponent(entry.id)}`
  if (entry.kind === 'beer') {
    return `/api/watch/beer-fill?volume=${entry.volume}&${tap}`
  }
  return `/api/watch/chore-event?typeId=${encodeURIComponent(entry.typeId)}&${tap}`
}

/**
 * Sends the queued entries one by one through `page` (a BasePage) and
 * removes each one the relay confirms. Stops at the first failure; the rest
 * stays for the next try. A `400` means the relay can never accept the
 * entry, so it is dropped instead of blocking the queue. Calls
 * onSettled(pendingCount) at the end. Two pages flushing at the same time
 * may send an entry twice; the relay logs it once by its id.
 */
export function flushQueue(page, onSettled) {
  if (page.queueFlushing) {
    return
  }
  page.queueFlushing = true
  const done = () => {
    page.queueFlushing = false
    if (onSettled) {
      onSettled(pendingCount())
    }
  }
  const next = () => {
    const entry = load()[0]
    if (!entry) {
      done()
      return
    }
    relayRequest(page, 'POST', pathFor(entry))
      .then((res) => {
        if (isOk(res) || (res && res.status === 400)) {
          remove(entry.id)
          next()
        } else {
          done()
        }
      })
      .catch(() => done())
  }
  next()
}

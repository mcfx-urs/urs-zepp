import { localStorage } from '@zos/storage'
import { relayRequest, isOk, parseBody } from './relay'

// The chore menu ({ version, domains: [{ domainId, name, types: [{ typeId,
// name }] }] }) is kept on the watch and shown from here at once; every open
// of Chores revalidates it with the stored version.
const MENU_KEY = 'choreMenu'

function isMenu(menu) {
  return !!menu && typeof menu.version === 'string' && Array.isArray(menu.domains)
}

export function loadMenu() {
  try {
    const menu = JSON.parse(localStorage.getItem(MENU_KEY, 'null'))
    return isMenu(menu) ? menu : null
  } catch (e) {
    return null
  }
}

export function findDomain(domainId) {
  const menu = loadMenu()
  return (menu && menu.domains.find((domain) => domain.domainId === domainId)) || null
}

/**
 * Asks the relay for the menu, sending the stored version. Calls
 * onResult({ status: 'unchanged' }) on a `304`, onResult({ status:
 * 'changed', menu }) after storing a new menu, and onResult({ status:
 * 'failed', message }) otherwise.
 */
export function refreshMenu(page, onResult) {
  const cached = loadMenu()
  const query = cached ? `?version=${encodeURIComponent(cached.version)}` : ''
  relayRequest(page, 'GET', `/api/watch/chore-types${query}`)
    .then((res) => {
      if (res && res.status === 304) {
        onResult({ status: 'unchanged' })
        return
      }
      if (!isOk(res)) {
        onResult({ status: 'failed', message: `Failed (${res && res.status}) — check phone` })
        return
      }
      const menu = parseBody(res)
      if (!isMenu(menu)) {
        onResult({ status: 'failed', message: 'Bad response — check phone' })
        return
      }
      localStorage.setItem(MENU_KEY, JSON.stringify(menu))
      onResult({ status: 'changed', menu })
    })
    .catch(() => onResult({ status: 'failed', message: 'Failed — check phone' }))
}

// A double tap within this window logs once.
const TAP_GUARD_MS = 1500

export class TapGuard {
  constructor() {
    this.lastTap = 0
  }

  accept() {
    const now = Date.now()
    if (now - this.lastTap < TAP_GUARD_MS) {
      return false
    }
    this.lastTap = now
    return true
  }
}

// Status line after a tap: the entry is stored either way, a count means
// the phone has not confirmed everything yet.
export function loggedText(pending) {
  return pending > 0 ? `Logged ✓ · ${pending} pending` : 'Logged ✓'
}

import { set } from '@zos/alarm'

export const REMINDER_ALERT_PAGE = 'page/reminder-alert'

// Sets a persistent alarm (survives a reboot) that opens the alert page at
// the given UTC time. Returns the alarm id, or 0 when the watch refused it.
export function setReminderAlarm(epochSeconds, text) {
  try {
    return set({
      url: REMINDER_ALERT_PAGE,
      param: JSON.stringify({ text }),
      time: epochSeconds,
      store: true,
    })
  } catch (e) {
    return 0
  }
}

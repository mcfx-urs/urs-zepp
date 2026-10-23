import { createWidget, widget, align } from '@zos/ui'
import { exit } from '@zos/router'
import * as display from '@zos/display'
import { Vibrator, VIBRATOR_SCENE_TIMER } from '@zos/sensor'
import { setReminderAlarm } from '../utils/reminder-alarm'

const DEVICE_WIDTH = 480
const SNOOZE_SECONDS = 10 * 60
const SCREEN_HOLD_MS = 60 * 1000

// Opened by the alarm that page/audio-note sets for a reminder memo: shows the
// reminder text, vibrates, and offers Done or a 10 minute snooze. Which parts
// of this work when the watch fires the alarm in the background (screen wake,
// vibration, foreground page) is what the spike on the real watch decides.
Page({
  onInit(params) {
    try {
      this.text = JSON.parse(params).text
    } catch (e) {
      this.text = ''
    }
  },

  build() {
    this.wakeScreen()
    this.startVibration()

    createWidget(widget.TEXT, {
      x: 20,
      y: 60,
      w: DEVICE_WIDTH - 40,
      h: 200,
      text: this.text || 'Reminder',
      text_size: 36,
      color: 0xffffff,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V,
    })

    createWidget(widget.BUTTON, {
      x: 40,
      y: 280,
      w: 190,
      h: 100,
      radius: 18,
      normal_color: 0x43a047,
      press_color: 0x2e7d32,
      text: 'Done',
      text_size: 30,
      click_func: () => this.close(),
    })

    createWidget(widget.BUTTON, {
      x: 250,
      y: 280,
      w: 190,
      h: 100,
      radius: 18,
      normal_color: 0x1e88e5,
      press_color: 0x155fa0,
      text: '+10 min',
      text_size: 30,
      click_func: () => this.snooze(),
    })
  },

  wakeScreen() {
    try {
      display.setPageBrightTime({ brightTime: SCREEN_HOLD_MS })
    } catch (e) {
      // display API unavailable — the alert is then only as visible as the watch makes it
    }
  },

  startVibration() {
    try {
      this.vibrator = new Vibrator()
      this.vibrator.setMode(VIBRATOR_SCENE_TIMER)
      this.vibrator.start()
    } catch (e) {
      this.vibrator = null
    }
  },

  stopVibration() {
    try {
      if (this.vibrator) {
        this.vibrator.stop()
      }
    } catch (e) {
      // best-effort
    }
  },

  snooze() {
    setReminderAlarm(Math.floor(Date.now() / 1000) + SNOOZE_SECONDS, this.text)
    this.close()
  },

  close() {
    this.stopVibration()
    try {
      exit()
    } catch (e) {
      // not started from an alarm — leaving the page is the user's own back swipe
    }
  },

  onDestroy() {
    this.stopVibration()
    try {
      if (typeof display.resetPageBrightTime === 'function') {
        display.resetPageBrightTime()
      }
    } catch (e) {
      // best-effort
    }
  },
})

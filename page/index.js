import { createWidget, widget, align } from '@zos/ui'
import { push } from '@zos/router'
import { BasePage } from '@zeppos/zml/base-page'
import { flushQueue, pendingCount } from '../utils/log-queue'

const DEVICE_WIDTH = 480

// Top-level menu. Each entry opens its own submenu; further counters get
// appended here as they are built. The leading emoji stands in for a real
// icon (GitHub issue #7) — SCROLL_LIST's image_view needs a bundled bitmap
// per icon, and the system font already renders these glyphs, so no new
// asset pipeline is needed for a first pass.
const COUNTERS = [
  { name: '🍺 Beer Counter', url: 'page/beer' },
  { name: '🧺 Chores', url: 'page/chores' },
  { name: '🎙️ Audio note', url: 'page/audio-notes' },
]

function pendingText(count) {
  return count > 0 ? `${count} pending` : ''
}

Page(
  BasePage({
    build() {
      createWidget(widget.TEXT, {
        x: 0,
        y: 30,
        w: DEVICE_WIDTH,
        h: 54,
        text: 'URS',
        text_size: 40,
        align_h: align.CENTER_H,
        align_v: align.CENTER_V,
      })

      // Beer and chore taps still waiting for the phone (utils/log-queue.js).
      this.pendingWidget = createWidget(widget.TEXT, {
        x: 0,
        y: 84,
        w: DEVICE_WIDTH,
        h: 32,
        text: '',
        text_size: 22,
        color: 0x9e9e9e,
        align_h: align.CENTER_H,
        align_v: align.CENTER_V,
      })

      createWidget(widget.SCROLL_LIST, {
        x: 0,
        y: 120,
        w: DEVICE_WIDTH,
        h: 360,
        item_space: 12,
        item_config: [
          {
            type_id: 1,
            item_height: 100,
            item_bg_color: 0x1f1f1f,
            item_bg_radius: 16,
            text_view: [
              {
                x: 40,
                y: 0,
                w: DEVICE_WIDTH - 80,
                h: 100,
                key: 'name',
                color: 0xffffff,
                text_size: 32,
              },
            ],
            text_view_count: 1,
            image_view_count: 0,
          },
        ],
        item_config_count: 1,
        data_array: COUNTERS,
        data_count: COUNTERS.length,
        data_type_config: [{ start: 0, end: COUNTERS.length - 1, type_id: 1 }],
        data_type_config_count: 1,
        item_click_func: (list, index) => {
          const entry = COUNTERS[index]
          push({ url: entry.url, params: entry.params })
        },
      })

      this.sendPending()
    },

    // Back from a submenu: show the current count and retry what is left.
    onResume() {
      if (this.pendingWidget) {
        this.sendPending()
      }
    },

    sendPending() {
      this.pendingWidget.text = pendingText(pendingCount())
      flushQueue(this, (count) => {
        this.pendingWidget.text = pendingText(count)
      })
    },
  }),
)

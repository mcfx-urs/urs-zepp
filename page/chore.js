import { createWidget, widget, align } from '@zos/ui'
import { BasePage } from '@zeppos/zml/base-page'
import { enqueueChore, flushQueue } from '../utils/log-queue'
import { loggedText, TapGuard } from '../utils/log-feedback'

const DEVICE_WIDTH = 480

const BUTTON_COLORS = { normal_color: 0x2e7d32, press_color: 0x1b5e20 }

Page(
  BasePage({
    onInit(param) {
      // page/chore-domain.js passes {"typeId","name"} as a JSON string.
      this.params = {}
      if (param) {
        try {
          this.params = JSON.parse(param)
        } catch (e) {
          this.params = {}
        }
      }
    },

    build() {
      this.tapGuard = new TapGuard()
      const name = (this.params && this.params.name) || 'Chore'
      this.typeId = this.params && this.params.typeId

      createWidget(widget.TEXT, {
        x: 0,
        y: 60,
        w: DEVICE_WIDTH,
        h: 60,
        text: name,
        text_size: 36,
        align_h: align.CENTER_H,
        align_v: align.CENTER_V,
      })

      this.statusWidget = createWidget(widget.TEXT, {
        x: 0,
        y: 130,
        w: DEVICE_WIDTH,
        h: 48,
        text: '',
        text_size: 24,
        color: 0x9e9e9e,
        align_h: align.CENTER_H,
        align_v: align.CENTER_V,
      })

      createWidget(widget.BUTTON, {
        x: 90,
        y: 220,
        w: 300,
        h: 120,
        radius: 20,
        normal_color: BUTTON_COLORS.normal_color,
        press_color: BUTTON_COLORS.press_color,
        text: 'Log now',
        text_size: 32,
        click_func: () => this.logNow(),
      })

      if (!this.typeId) {
        this.statusWidget.text = 'No type configured'
      }
    },

    // The tap is stored on the watch and confirmed at once; the queue sends
    // it to the phone in the background.
    logNow() {
      if (!this.typeId || !this.tapGuard.accept()) {
        return
      }
      enqueueChore(this.typeId)
      this.statusWidget.text = loggedText(0)
      flushQueue(this, (count) => {
        this.statusWidget.text = loggedText(count)
      })
    },
  }),
)

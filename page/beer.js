import { createWidget, widget, align } from '@zos/ui'
import { BasePage } from '@zeppos/zml/base-page'
import { enqueueBeer, flushQueue } from '../utils/log-queue'
import { loggedText, TapGuard } from '../utils/log-feedback'

const DEVICE_WIDTH = 480

const VOLUMES_ML = [330, 500]

const BUTTON_COLORS = { normal_color: 0xf44336, press_color: 0xb71c1c }

Page(
  BasePage({
    build() {
      this.tapGuard = new TapGuard()

      createWidget(widget.TEXT, {
        x: 0,
        y: 60,
        w: DEVICE_WIDTH,
        h: 60,
        text: 'Beer Counter',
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

      VOLUMES_ML.forEach((volume, index) => {
        createWidget(widget.BUTTON, {
          x: 90,
          y: 200 + index * 130,
          w: 300,
          h: 110,
          radius: 20,
          normal_color: BUTTON_COLORS.normal_color,
          press_color: BUTTON_COLORS.press_color,
          text: `+${volume}ml`,
          text_size: 32,
          click_func: () => this.logFill(volume),
        })
      })
    },

    // The tap is stored on the watch and confirmed at once; the queue sends
    // it to the phone in the background.
    logFill(volume) {
      if (!this.tapGuard.accept()) {
        return
      }
      enqueueBeer(volume)
      this.statusWidget.text = loggedText(0)
      flushQueue(this, (count) => {
        this.statusWidget.text = loggedText(count)
      })
    },
  }),
)

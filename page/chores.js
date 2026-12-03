import { createWidget, widget, align, deleteWidget } from '@zos/ui'
import { push } from '@zos/router'
import { BasePage } from '@zeppos/zml/base-page'
import { loadMenu, refreshMenu } from '../utils/chore-menu'
import { createNameList } from '../utils/name-list'

const DEVICE_WIDTH = 480

// First level of the chore menu: one row per domain. The menu is shown from
// the watch's storage at once and revalidated in the background on every
// open; without a stored menu the page waits for the relay.
Page(
  BasePage({
    build() {
      this.inFlight = false
      this.listWidget = null
      this.retryButton = null

      createWidget(widget.TEXT, {
        x: 0,
        y: 40,
        w: DEVICE_WIDTH,
        h: 60,
        text: 'Chores',
        text_size: 40,
        align_h: align.CENTER_H,
        align_v: align.CENTER_V,
      })

      this.statusWidget = createWidget(widget.TEXT, {
        x: 20,
        y: 150,
        w: DEVICE_WIDTH - 40,
        h: 80,
        text: '',
        text_size: 28,
        color: 0x9e9e9e,
        align_h: align.CENTER_H,
        align_v: align.CENTER_V,
      })

      const cached = loadMenu()
      if (cached) {
        this.render(cached)
      }
      this.revalidate()
    },

    revalidate() {
      if (this.inFlight) {
        return
      }
      this.inFlight = true
      const hasMenu = !!loadMenu()
      if (!hasMenu) {
        this.statusWidget.text = 'Loading…'
      }
      if (this.retryButton) {
        deleteWidget(this.retryButton)
        this.retryButton = null
      }

      refreshMenu(this, (result) => {
        this.inFlight = false
        if (result.status === 'changed') {
          this.render(result.menu)
        } else if (result.status === 'failed' && !hasMenu) {
          // With a stored menu a failed check keeps it silently.
          this.showError(result.message)
        }
      })
    },

    render(menu) {
      if (this.listWidget) {
        deleteWidget(this.listWidget)
        this.listWidget = null
      }
      if (menu.domains.length === 0) {
        this.statusWidget.text = 'No chores configured'
        return
      }
      this.statusWidget.text = ''
      this.listWidget = createNameList(menu.domains, (domain) => {
        push({
          url: 'page/chore-domain',
          params: JSON.stringify({ domainId: domain.domainId }),
        })
      })
    },

    showError(message) {
      this.statusWidget.text = message
      this.retryButton = createWidget(widget.BUTTON, {
        x: 120,
        y: 250,
        w: 240,
        h: 90,
        radius: 16,
        normal_color: 0x2e7d32,
        press_color: 0x1b5e20,
        text: 'Retry',
        text_size: 30,
        click_func: () => this.revalidate(),
      })
    },
  }),
)

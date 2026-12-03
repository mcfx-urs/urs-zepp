import { createWidget, widget, align } from '@zos/ui'
import { push } from '@zos/router'
import { findDomain } from '../utils/chore-menu'
import { createNameList } from '../utils/name-list'

const DEVICE_WIDTH = 480

// Second level of the chore menu: the active types of one domain, read from
// the menu page/chores.js stored and revalidated.
Page({
  onInit(param) {
    // page/chores.js passes {"domainId"} as a JSON string.
    this.domainId = null
    if (param) {
      try {
        this.domainId = JSON.parse(param).domainId
      } catch (e) {
        this.domainId = null
      }
    }
  },

  build() {
    const domain = this.domainId ? findDomain(this.domainId) : null

    createWidget(widget.TEXT, {
      x: 0,
      y: 40,
      w: DEVICE_WIDTH,
      h: 60,
      text: (domain && domain.name) || 'Chores',
      text_size: 40,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V,
    })

    const types = (domain && Array.isArray(domain.types) && domain.types) || []
    if (types.length === 0) {
      createWidget(widget.TEXT, {
        x: 20,
        y: 150,
        w: DEVICE_WIDTH - 40,
        h: 80,
        text: 'No chores configured',
        text_size: 28,
        color: 0x9e9e9e,
        align_h: align.CENTER_H,
        align_v: align.CENTER_V,
      })
      return
    }

    createNameList(types, (type) => {
      push({
        url: 'page/chore',
        params: JSON.stringify({ typeId: type.typeId, name: type.name }),
      })
    })
  },
})

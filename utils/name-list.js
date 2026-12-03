import { createWidget, widget } from '@zos/ui'

const DEVICE_WIDTH = 480

// One row per entry, showing its `name`.
const LIST_ITEM_CONFIG = [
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
]

/** A scroll list of `items` below the page title; onClick(item) on a tap. */
export function createNameList(items, onClick) {
  return createWidget(widget.SCROLL_LIST, {
    x: 0,
    y: 120,
    w: DEVICE_WIDTH,
    h: 360,
    item_space: 12,
    item_config: LIST_ITEM_CONFIG,
    item_config_count: 1,
    data_array: items,
    data_count: items.length,
    data_type_config: [{ start: 0, end: items.length - 1, type_id: 1 }],
    data_type_config_count: 1,
    item_click_func: (list, index) => onClick(items[index]),
  })
}

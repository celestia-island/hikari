import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, defineComponent, h, nextTick, ref } from 'vue'
import type { HkImageAnnotationShape } from './imageAnnotationGeometry'

/**
 * Claims and the mutation each pins (PR body mutation table):
 *  - a programmatic open anchors to the shape's own dot, not the layer root —
 *    MUT:marker-anchor-root (anchor the root) reddens it;
 *  - a zoom change asks the open popover to re-position instead of remounting
 *    it — MUT:marker-zoom-reanchor (drop the reposition call) reddens it.
 */
const spy = vi.hoisted(() => ({
  anchors: [] as Array<Element | null>,
  repositionCalls: 0,
  paddings: [] as Array<string | undefined>,
}))
vi.mock('./HkPopover', async () => {
  const { defineComponent, h, watchEffect } = await import('vue')
  return {
    default: defineComponent({
      name: 'HkPopoverStub',
      inheritAttrs: false,
      props: {
        modelValue: { type: Boolean, default: false },
        anchorRef: { type: Object, default: null },
        padding: { type: String, default: undefined },
      },
      setup(props, { slots, expose }) {
        watchEffect(() => { spy.anchors.push(props.anchorRef as Element | null) })
        watchEffect(() => { spy.paddings.push(props.padding) })
        expose({ reposition: () => { spy.repositionCalls += 1 } })
        return () => (props.modelValue ? h('div', { class: 'stub-popover' }, slots.default?.()) : null)
      },
    }),
  }
})
import HkImageMarkerLayer from './HkImageMarkerLayer'

const mounted: ReturnType<typeof createApp>[] = []
const containers: HTMLElement[] = []
afterEach(() => {
  for (const app of mounted.splice(0)) app.unmount()
  for (const el of containers.splice(0)) el.remove()
})
beforeEach(() => { spy.anchors.length = 0; spy.repositionCalls = 0 })

const shape = (id: string, note: string): HkImageAnnotationShape => ({
  id, kind: 'rect', x: 10, y: 20, width: 100, height: 50, color: '#e11d48', strokeWidth: 3, note,
})

function mountLayer(extra: Record<string, unknown> = {}) {
  const container = document.createElement('div')
  document.body.appendChild(container)
  containers.push(container)
  const shapes = ref<HkImageAnnotationShape[]>([shape('a', 'first'), shape('b', 'second')])
  const zoom = ref(1)
  const opens: Array<string | null> = []
  const layer = ref<unknown>(null)
  const app = createApp(defineComponent({
    setup() {
      return () => h(HkImageMarkerLayer, {
        ref: layer,
        width: 800, height: 600, zoom: zoom.value, shapes: shapes.value,
        onOpen: (id: string | null) => opens.push(id),
        ...extra,
      })
    },
  }))
  mounted.push(app)
  app.mount(container)
  const dot = (id: string) => container.querySelector('[data-marker-id="' + id + '"].hk-image-marker') as Element
  return {
    opens, zoom,
    dot,
    layer: () => layer.value as { open: (id: string) => void; close: () => void },
    panel: () => document.querySelector('.stub-popover') as HTMLElement | null,
  }
}

describe('HkImageMarkerLayer popover anchor and zoom', () => {
  it('anchors a programmatic open to the shape dot', async () => {
    const s = mountLayer()
    s.layer().open('b')
    await nextTick()
    expect(spy.anchors.at(-1)).toBe(s.dot('b'))
    s.layer().open('a')
    await nextTick()
    expect(spy.anchors.at(-1)).toBe(s.dot('a'))
    expect(s.panel()).not.toBeNull()
  })

  it('repositions the open popover on a zoom change without closing it', async () => {
    const s = mountLayer()
    s.layer().open('a')
    await nextTick()
    expect(s.opens).toEqual(['a'])
    s.zoom.value = 2
    await nextTick()
    expect(spy.repositionCalls).toBe(1)
    expect(s.opens).toEqual(['a'])
    expect(s.panel()).not.toBeNull()
    s.layer().close()
    await nextTick()
    s.zoom.value = 3
    await nextTick()
    expect(spy.repositionCalls).toBe(1)
  })
})

describe('HkImageMarkerLayer popover inset', () => {
  it('gives the note popover the sm content inset by default, not the 4px menu inset', async () => {
    // MUT:marker-popover-inset — dropping the `padding` prop reddens this
    // line: the bordered editor box then rides 4px from the panel edge
    // (2026-12-28 user report). MUT:marker-popover-inset-step (the old
    // `md` default) reddens it too: 12px read as a gap around the editor
    // (2026-12-30 user report).
    const s = mountLayer()
    s.layer().open('a')
    await nextTick()
    expect(spy.paddings.at(-1)).toBe('sm')
  })

  it('lets the host choose the inset step through popoverPadding', async () => {
    // MUT:marker-popover-inset-prop (ignore the prop) reddens this: the
    // step is the host's to choose ("parameterize it" — 2026-12-30).
    const s = mountLayer({ popoverPadding: 'lg' })
    s.layer().open('a')
    await nextTick()
    expect(spy.paddings.at(-1)).toBe('lg')
  })
})

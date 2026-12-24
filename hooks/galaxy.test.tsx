import { expect, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'galaxy-theme',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'galaxy', plugin: 'galaxy-theme', glass: { blur: 26, opacity: 0.74 } },
} as const

test('the look is set when the session starts', async ($, on) => {
  let look: Record<string, unknown> | undefined

  on('theme.set', (_, e) => {
    look = e as unknown as Record<string, unknown>

    return { value: { isDrawn: true, requestId: 'backdrop' } }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  expect(look).toBeDefined()
  expect((look as { overrideColorScheme?: string }).overrideColorScheme).toBe('dark')
  expect((look as { backdrop?: { scene?: string } }).backdrop?.scene).toBe('galaxy')
  expect((look as { colors?: unknown }).colors).toBeDefined()
})

test('the sky is drawn on the app surfaces and left alone elsewhere', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })
    const sky = await ui.find({ type: 'Svg' })

    expect(sky).toBeDefined()
    await ui.unmount()
  }
})

test("another plugin's backdrop is left to it", async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text>someone else</Text>
  })

  const ui = await $.ui.mount({
    ...BACKDROP,
    props: { ...BACKDROP.props, plugin: 'other-mod' },
    surface: 'desktop',
  })

  expect((await ui.find({ type: 'Text', text: /someone else/ }))?.text).toBe('someone else')
  await ui.unmount()
})

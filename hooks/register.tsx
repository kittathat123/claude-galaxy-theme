import type { Register, ThemeSetArgs, ThemeSound, ThemeStyle } from 'claude-code'

import { makeColors } from './make-colors.js'
import { GALAXY_SCENE } from './scene.js'

// Deep space navy for every surface, nebula violet and rose for the roles that
// carry meaning, soft cyan for the accent that highlights things.
const { theme, problems } = makeColors({
  label: 'Galaxy',
  only: 'dark',
  roles: {
    accent: '#4fd3e8',
    danger: '#f0516f',
    success: '#2fbf8f',
    warning: '#e0a33c',
    pro: '#a06cf5',
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#080c20',
        'surface-1': '#101733',
        'surface-2': '#161d3d',
        'surface-3': '#181e3c',
        'text-primary': '#edf0ff',
        'text-secondary': '#c2c9ee',
        'text-muted': '#99a1cd',
      },
    },
    git: {
      added: '#4ad6a4',
      removed: '#ff7b93',
      modified: '#6fdcee',
      merged: '#bd92ff',
      closed: '#a7afdb',
      conflicting: '#f0b957',
      draft: '#9aa3d2',
    },
  },
  codeTheme: { dark: 'nord' },
})

// Every row the style touches gets a near-solid fill, so the words stay well
// clear of 4.5:1 wherever the sky happens to sit behind them. The borders carry
// the box itself: against a near-black deep field a dark fill alone is only
// about 1.1:1, so without them a bubble would dissolve into the sky.
const STYLE: ThemeStyle = {
  Text: { color: '#e6eaff', lineHeight: 25 },
  Heading: { color: '#8fe4f2', fontWeight: 'semibold', letterSpacing: 0.2 },
  UserMessage: {
    color: '#eef1ff',
    backgroundColor: '#1b2250',
    borderColor: '#8a63f0',
    borderWidth: 1,
    radius: 14,
    paddingX: 14,
    paddingY: 11,
  },
  AssistantMessage: {
    color: '#e6eaff',
    backgroundColor: '#0e1430',
    borderColor: '#4a5a9e',
    borderWidth: 1,
    radius: 14,
    paddingX: 14,
    paddingY: 11,
  },
  ToolUse: {
    color: '#aab4e6',
    backgroundColor: '#121833',
    borderColor: '#38437a',
    borderWidth: 1,
    radius: 9,
    paddingX: 10,
    paddingY: 4,
  },
}

// Quiet by default: nothing plays until the person presses the speaker in the
// title bar. A low hum, soft noise, and the occasional far-off chime.
const SOUND: ThemeSound = {
  ambience: {
    reverb: 0.5,
    layers: [
      {
        wave: 'sine',
        notes: ['C2', 'G2'],
        drone: true,
        gain: 0.16,
        filter: { type: 'lowpass', hz: 220, to: 420 },
      },
      { wave: 'brown', drone: true, gain: 0.1, filter: { type: 'lowpass', hz: 480 } },
      {
        wave: 'bell',
        notes: ['C6', 'E6', 'G6', 'B6'],
        scatter: 0.11,
        gain: 0.13,
        attack: 0.01,
        release: 3,
      },
    ],
  },
  cues: {
    send: { layers: [{ wave: 'sine', notes: ['G4', 'D5'], step: 0.07, gain: 0.18, release: 0.5 }] },
    tool: { layers: [{ wave: 'triangle', notes: ['A5'], gain: 0.09, release: 0.14 }] },
    done: {
      reverb: 0.4,
      layers: [{ wave: 'bell', notes: ['D5', 'A5', 'D6'], step: 0.1, gain: 0.2, release: 1.4 }],
    },
    ask: { layers: [{ wave: 'bell', notes: ['F#5', 'C#6'], step: 0.12, gain: 0.18, release: 1 }] },
    error: {
      layers: [{ wave: 'sine', notes: ['C4', 'G3'], step: 0.1, gain: 0.18, release: 0.7, glide: -2 }],
    },
    compact: { layers: [{ wave: 'pink', gain: 0.11, attack: 0.3, release: 1.2 }] },
    click: {
      reverb: 0.3,
      layers: [{ wave: 'bell', notes: ['C5', 'E5', 'G5', 'B5', 'D6'], gain: 0.15, release: 1.1 }],
    },
  },
}

const SCENE = 'galaxy'
const PLUGIN = 'galaxy-theme'

const LOOK: ThemeSetArgs = {
  colors: theme,
  overrideColorScheme: 'dark',
  backdrop: {
    scene: SCENE,
    glass: { blur: 26, tint: '#0a0f26', opacity: 0.74 },
  },
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    // While building: the one line that would stop Desktop painting this look.
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }

    // Older builds refuse a whole set that carries `sound` or `style`, so step
    // back to the plain look rather than leaving the session unthemed.
    const tries: ThemeSetArgs[] = [
      { ...LOOK, sound: SOUND, style: STYLE },
      { ...LOOK, style: STYLE },
      LOOK,
    ]

    for (const look of tries) {
      try {
        const set = await $.theme.set(look)

        if (!set.isDrawn) {
          $.ui.status(set.reason)
        }

        return next(e)
      } catch (error) {
        $.ui.log(`galaxy-theme: ${String(error)}`)
      }
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    // Every plugin hears every backdrop, so leave anyone else's alone.
    if (e.props.plugin !== PLUGIN || e.props.scene !== SCENE) {
      return next(e)
    }

    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)

    return <Svg source={GALAXY_SCENE} alt="A deep navy sky, a band of stars, and violet and rose nebula drifting in the corners" isInteractive />
  })
}

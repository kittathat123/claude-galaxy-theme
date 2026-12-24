// The sky, built once when the module loads and kept as a string.
// Deterministic: the same stars every session, never Math.random.

const W = 1600
const H = 1000

/**
 * How much gas there is. `DEEP` ships: a dark deep-field sky where the nebula
 * is a faint glow behind a dense starfield, not the subject. `RICH` and
 * `STRUCTURED` are the bolder earlier looks, kept for swapping into `P` below.
 *
 * - `vR` / `rR` / `cR`  how wide the violet, rose and cyan clouds are
 * - `v` / `r` / `c`     each cloud's resting opacity, which its drift breathes around
 * - `vA` / `rA` / `cA`  how hot each cloud's core is
 * - `fil`               filaments laid across each core, which is what stops it
 *                       reading as a blurred dot
 * - `boost`             how much larger a star is drawn where gas sits behind it
 */
type Nebula = {
  vR: number
  rR: number
  cR: number
  v: number
  r: number
  c: number
  vA: number
  rA: number
  cA: number
  fil: number
  boost: number
}

const DEEP: Nebula = {
  vR: 540, rR: 390, cR: 430,
  v: 0.3, r: 0.23, c: 0.21,
  vA: 0.54, rA: 0.44, cA: 0.33,
  fil: 6, boost: 1.15,
}

export const RICH: Nebula = {
  vR: 560, rR: 420, cR: 450,
  v: 0.72, r: 0.6, c: 0.55,
  vA: 0.92, rA: 0.8, cA: 0.62,
  fil: 7, boost: 1.35,
}

export const STRUCTURED: Nebula = {
  vR: 470, rR: 330, cR: 390,
  v: 0.58, r: 0.46, c: 0.44,
  vA: 0.82, rA: 0.68, cA: 0.52,
  fil: 5, boost: 1.3,
}

const P: Nebula = DEEP

/** How many stars the field holds. The band takes most of them. */
const STAR_COUNT = 900

/** A small LCG, so the sky is the same every reload. */
function makeRandom(seed: number): () => number {
  let s = seed >>> 0

  return () => {
    s = (s * 1664525 + 1013904223) >>> 0

    return s / 4294967296
  }
}

const round = (n: number): string => (Math.round(n * 10) / 10).toString()
const whole = (n: number): string => Math.round(n).toString()

type Cloud = {
  cx: number
  cy: number
  rx: number
  ry: number
  rot: number
  grad: string
  opacity: number
  cls: string
  filaments: number
  lane: boolean
}

/**
 * One cloud: a soft core, filaments laid across it at varied angles, and for the
 * largest a dust lane eating back into it, so it reads as gas and not as a dot
 * someone blurred.
 */
function cloud(c: Cloud, random: () => number): string {
  const parts = [
    `<ellipse cx="${c.cx}" cy="${c.cy}" rx="${round(c.rx)}" ry="${round(c.ry)}" ` +
      `fill="url(#${c.grad})" transform="rotate(${c.rot} ${c.cx} ${c.cy})"/>`,
  ]

  for (let i = 0; i < c.filaments; i++) {
    const angle = c.rot + (random() * 110 - 55)
    const fx = c.cx + (random() * 2 - 1) * c.rx * 0.42
    const fy = c.cy + (random() * 2 - 1) * c.ry * 0.42
    const frx = c.rx * (0.38 + random() * 0.46)
    const fry = frx * (0.1 + random() * 0.2)

    parts.push(
      `<ellipse cx="${round(fx)}" cy="${round(fy)}" rx="${round(frx)}" ry="${round(fry)}" ` +
        `fill="url(#${c.grad})" opacity="${round(0.3 + random() * 0.3)}" ` +
        `transform="rotate(${round(angle)} ${round(fx)} ${round(fy)})"/>`,
    )
  }

  if (c.lane) {
    parts.push(
      `<ellipse cx="${c.cx}" cy="${c.cy}" rx="${round(c.rx * 0.95)}" ry="${round(c.ry * 0.17)}" ` +
        `fill="url(#lane)" opacity="0.6" transform="rotate(${round(c.rot + 28)} ${c.cx} ${c.cy})"/>`,
    )
  }

  return `<g class="${c.cls}" opacity="${c.opacity}">${parts.join('')}</g>`
}

/** Where the band of the galaxy runs at a given x. */
const spineAt = (x: number): number => 790 - (x / W) * 640

/**
 * The starfield. Real skies are mostly stars too faint to resolve, with a
 * scattering of bright ones, so the bulk here are sub-pixel specks and only a
 * small minority carry size, colour or a twinkle. Each tier is one group with a
 * shared fill and opacity, which keeps 900 stars cheap to draw and to store.
 */
function buildStars(random: () => number): string {
  // fill, group opacity, and whether the tier twinkles.
  const tiers: { fill: string; opacity: number; cls: string; out: string[] }[] = [
    { fill: '#93a4d8', opacity: 0.45, cls: '', out: [] }, // 0 faintest haze
    { fill: '#b9c6ee', opacity: 0.6, cls: '', out: [] }, // 1 faint
    { fill: '#d7e0fb', opacity: 0.78, cls: '', out: [] }, // 2 mid
    { fill: '#eef3ff', opacity: 0.92, cls: 'm', out: [] }, // 3 bright, twinkles
    { fill: '#ffffff', opacity: 1, cls: 'b', out: [] }, // 4 brightest, twinkles
    { fill: '#ffe0bd', opacity: 0.8, cls: 'c', out: [] }, // 5 warm
    { fill: '#ffc3a8', opacity: 0.7, cls: 'c', out: [] }, // 6 red giants
    { fill: '#aee6f7', opacity: 0.82, cls: 'c', out: [] }, // 7 hot blue
  ]

  for (let i = 0; i < STAR_COUNT; i++) {
    const x = random() * W
    let y: number

    if (random() < 0.62) {
      // Along the band, tightly: three rolls make a bell, so the crowd thins
      // smoothly out to the edges instead of stopping at one.
      const spread = 95 + random() * 135
      y = spineAt(x) + (random() + random() + random() - 1.5) * spread
    } else {
      y = random() * H
    }

    if (y < -4 || y > H + 4) {
      continue
    }

    // Most stars are faint. The roll is cubed, so bright ones stay rare.
    const lum = Math.pow(random(), 3)
    const hue = random()
    let tier: number

    if (hue > 0.975) tier = 6
    else if (hue > 0.945) tier = 5
    else if (hue > 0.925) tier = 7
    else if (lum > 0.86) tier = 4
    else if (lum > 0.62) tier = 3
    else if (lum > 0.3) tier = 2
    else if (lum > 0.1) tier = 1
    else tier = 0

    // A star with gas behind it is drawn a touch larger, so colour never washes
    // the field out where the nebula is brightest.
    const onNebula = (x > 1150 && y < 520) || (x < 430 && y > 600)
    const base = 0.32 + lum * 1.5
    const r = base * (onNebula ? P.boost : 1)
    const t = tiers[tier]

    if (t !== undefined) {
      t.out.push(`<circle cx="${whole(x)}" cy="${whole(y)}" r="${round(r)}"/>`)
    }
  }

  return tiers
    .filter(t => t.out.length > 0)
    .map(
      t =>
        `<g${t.cls === '' ? '' : ` class="${t.cls}"`} fill="${t.fill}" opacity="${t.opacity}">` +
        `${t.out.join('')}</g>`,
    )
    .join('')
}

/**
 * A four-point glint, for the few stars bright enough to have one.
 *
 * Two crossed ellipses read as a hard plus sign. Real starlight tapers: the
 * spikes thin to nothing at their tips and sit in a faint halo. So the spikes
 * are one path with concave sides, filled with a gradient that fades out
 * towards the tips, over a soft halo, with only the core near-white.
 */
function glint(x: number, y: number, size: number, delay: string, opacity: number): string {
  const a = round(size)
  // How far the spikes pinch in at the waist: small keeps them needle-thin.
  const w = round(size * 0.1)
  const spikes =
    `M0 -${a} Q${w} -${w} ${a} 0 Q${w} ${w} 0 ${a} Q-${w} ${w} -${a} 0 Q-${w} -${w} 0 -${a}Z`

  return (
    `<g class="g" style="animation-delay:${delay}" transform="translate(${x} ${y})" ` +
    `opacity="${opacity}">` +
    `<circle r="${round(size * 1.05)}" fill="url(#halo)"/>` +
    `<path d="${spikes}" fill="url(#spike)"/>` +
    `<circle r="${round(size * 0.09)}" fill="#f6faff" opacity="0.8"/></g>`
  )
}

// Only the bright and coloured tiers twinkle. A faint star does not visibly
// vary, and animating all 900 would cost far more than it shows.
const STYLE = `
.m { animation: t2 11s ease-in-out infinite }
.b { animation: t1 9s ease-in-out infinite }
.c { animation: t3 15s ease-in-out infinite }
.g { animation: t3 13s ease-in-out infinite }
.n1 { animation: drift1 86s ease-in-out infinite }
.n2 { animation: drift2 104s ease-in-out infinite }
.n3 { animation: drift3 72s ease-in-out infinite }
.n4 { animation: drift2 120s ease-in-out infinite }
.n5 { animation: drift4 94s ease-in-out infinite }
.n6 { animation: drift5 112s ease-in-out infinite }
@keyframes t1 { 0%,100% { opacity: .62 } 50% { opacity: 1 } }
@keyframes t2 { 0%,100% { opacity: .58 } 50% { opacity: .95 } }
@keyframes t3 { 0%,100% { opacity: .5 } 50% { opacity: .88 } }
@keyframes drift1 { 0%,100% { transform: translate(0px,0px); opacity: ${P.v} } 50% { transform: translate(30px,-20px); opacity: ${round(P.v * 1.3)} } }
@keyframes drift2 { 0%,100% { transform: translate(0px,0px); opacity: ${P.r} } 50% { transform: translate(-26px,18px); opacity: ${round(P.r * 1.3)} } }
@keyframes drift3 { 0%,100% { transform: translate(0px,0px); opacity: ${P.c} } 50% { transform: translate(20px,22px); opacity: ${round(P.c * 1.3)} } }
@keyframes drift4 { 0%,100% { transform: translate(0px,0px); opacity: ${round(P.v * 0.58)} } 50% { transform: translate(-22px,-14px); opacity: ${round(P.v * 0.78)} } }
@keyframes drift5 { 0%,100% { transform: translate(0px,0px); opacity: ${round(P.c * 0.72)} } 50% { transform: translate(24px,14px); opacity: ${round(P.c * 0.95)} } }
`

const DEFS =
  '<linearGradient id="space" x1="0" y1="0" x2="0.6" y2="1">' +
  '<stop offset="0" stop-color="#01020a"/>' +
  '<stop offset="0.45" stop-color="#040714"/>' +
  '<stop offset="1" stop-color="#000106"/>' +
  '</linearGradient>' +
  '<radialGradient id="violet">' +
  `<stop offset="0" stop-color="#8b4bf0" stop-opacity="${P.vA}"/>` +
  `<stop offset="0.5" stop-color="#5e2cb8" stop-opacity="${round(P.vA * 0.34)}"/>` +
  '<stop offset="1" stop-color="#3b1a7a" stop-opacity="0"/>' +
  '</radialGradient>' +
  '<radialGradient id="rose">' +
  `<stop offset="0" stop-color="#ff6ab8" stop-opacity="${P.rA}"/>` +
  `<stop offset="0.45" stop-color="#d23f8e" stop-opacity="${round(P.rA * 0.34)}"/>` +
  '<stop offset="1" stop-color="#7a2460" stop-opacity="0"/>' +
  '</radialGradient>' +
  '<radialGradient id="cyan">' +
  `<stop offset="0" stop-color="#5fe3f2" stop-opacity="${P.cA}"/>` +
  `<stop offset="0.5" stop-color="#2f9ec4" stop-opacity="${round(P.cA * 0.32)}"/>` +
  '<stop offset="1" stop-color="#17506e" stop-opacity="0"/>' +
  '</radialGradient>' +
  '<radialGradient id="dust">' +
  '<stop offset="0" stop-color="#aebdf0" stop-opacity="0.12"/>' +
  '<stop offset="1" stop-color="#aebdf0" stop-opacity="0"/>' +
  '</radialGradient>' +
  '<radialGradient id="core">' +
  '<stop offset="0" stop-color="#fff0d8" stop-opacity="0.13"/>' +
  '<stop offset="0.5" stop-color="#e9ddff" stop-opacity="0.05"/>' +
  '<stop offset="1" stop-color="#cfd9ff" stop-opacity="0"/>' +
  '</radialGradient>' +
  '<radialGradient id="lane">' +
  '<stop offset="0" stop-color="#01030c" stop-opacity="0.85"/>' +
  '<stop offset="1" stop-color="#01030c" stop-opacity="0"/>' +
  '</radialGradient>' +
  '<radialGradient id="spike">' +
  '<stop offset="0" stop-color="#ffffff" stop-opacity="0.85"/>' +
  '<stop offset="0.3" stop-color="#dce9ff" stop-opacity="0.4"/>' +
  '<stop offset="1" stop-color="#b9d4ff" stop-opacity="0"/>' +
  '</radialGradient>' +
  '<radialGradient id="halo">' +
  '<stop offset="0" stop-color="#e7f2ff" stop-opacity="0.3"/>' +
  '<stop offset="0.55" stop-color="#cfe2ff" stop-opacity="0.08"/>' +
  '<stop offset="1" stop-color="#cfe2ff" stop-opacity="0"/>' +
  '</radialGradient>'

function buildScene(): string {
  const random = makeRandom(20261222)
  const clouds = [
    cloud({ cx: 1530, cy: 40, rx: P.vR, ry: P.vR * 0.62, rot: -24, grad: 'violet', opacity: P.v, cls: 'n1', filaments: P.fil, lane: true }, random),
    cloud({ cx: 1575, cy: 470, rx: P.rR, ry: P.rR * 0.74, rot: 18, grad: 'rose', opacity: P.r, cls: 'n2', filaments: P.fil, lane: false }, random),
    cloud({ cx: 20, cy: 790, rx: P.cR, ry: P.cR * 0.78, rot: -12, grad: 'cyan', opacity: P.c, cls: 'n3', filaments: Math.max(1, P.fil - 1), lane: false }, random),
    cloud({ cx: 230, cy: 1010, rx: P.vR * 0.66, ry: P.vR * 0.42, rot: 12, grad: 'violet', opacity: Number(round(P.v * 0.82)), cls: 'n4', filaments: Math.max(1, P.fil - 1), lane: false }, random),
    // These two hug the top and bottom edges near the middle of the sky. A tall
    // window crops to the horizontal centre, which would take every cloud above
    // out of view and leave bare navy; these survive that crop.
    cloud({ cx: 980, cy: -70, rx: P.vR * 0.92, ry: P.vR * 0.53, rot: -14, grad: 'violet', opacity: Number(round(P.v * 0.58)), cls: 'n5', filaments: Math.max(1, P.fil - 2), lane: false }, random),
    cloud({ cx: 640, cy: 1050, rx: P.cR * 1.18, ry: P.cR * 0.67, rot: 10, grad: 'cyan', opacity: Number(round(P.c * 0.72)), cls: 'n6', filaments: Math.max(1, P.fil - 2), lane: false }, random),
  ].join('')

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
    `<style>${STYLE}</style>` +
    `<defs>${DEFS}</defs>` +
    `<rect width="${W}" height="${H}" fill="url(#space)"/>` +
    '<!-- the band of unresolved stars, and the warmer crowd at its core -->' +
    '<g opacity="0.62"><ellipse cx="800" cy="470" rx="1010" ry="190" fill="url(#dust)" transform="rotate(-21 800 470)"/></g>' +
    '<g opacity="0.75"><ellipse cx="760" cy="500" rx="640" ry="96" fill="url(#core)" transform="rotate(-21 760 500)"/></g>' +
    clouds +
    buildStars(random) +
    glint(1248, 232, 11, '0s', 0.5) +
    glint(300, 150, 8, '4s', 0.38) +
    glint(1402, 760, 7, '8s', 0.34) +
    '</svg>'
  )
}

/**
 * The whole scene. Every moving part also has a resting opacity in the plain
 * markup, so the still version a surface draws under reduced motion is finished
 * rather than blank.
 */
export const GALAXY_SCENE: string = buildScene()

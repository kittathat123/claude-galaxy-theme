# Galaxy

A deep-space look for Claude Code's desktop and mobile apps: navy surfaces,
violet and rose nebula, soft cyan highlights, and a slow starfield drifting
behind the conversation.

## What it changes

- **Colors.** Every surface is taken from one navy hue, a few percent of
  lightness apart, so panels read as panels rather than as boxes. The accent is
  a soft cyan, so links, focus rings and code keywords glow; `pro` is nebula
  violet and `danger` a nebula rose that still reads as red. Text sits at 14:1
  or better on every surface and muted text at 6.5:1 or better, well above the
  design system's floor.
- **A backdrop.** A hand-built SVG deep field. The base runs to near-black
  (`#01020a`), and about 900 stars are scattered over it, most of them along a
  band that crosses from the lower left to the upper right the way the Milky Way
  crosses a real sky, with a warmer glow of unresolved light at its core.
- **The stars.** Brightness is a cubed roll, so faint specks are the bulk and
  bright stars stay rare, as in a real sky. Eight tiers carry their own colour:
  blue-white through white, plus warm, red-giant orange and hot blue. Only the
  bright and coloured tiers twinkle, on 9-to-15 second cycles; animating all 900
  would cost far more than it shows, and faint stars do not visibly vary anyway.
  Three stars carry a glint, drawn as a tapered four-point path in a soft halo
  rather than two crossed ellipses, which read as hard plus signs.
- **The nebula.** Faint, and deliberately not the subject: violet pinned into
  the top-right corner, rose a separate knot down the right edge so the pink
  reads as its own colour, and cyan answering from the lower left. Each is a
  soft core with filaments laid across it and, on the largest, a dust lane
  eating back in. Nebula drift takes 72 to 120 seconds a pass. Nothing flashes.
  Under reduced motion the surface draws it still, and every moving part has a
  resting place and opacity in the plain markup, so the still sky is finished.
- **Every window shape.** The root is `xMidYMid slice`, so a tall window crops
  to the horizontal centre and a wide one to the vertical centre. The four
  clouds above would all be cropped out of a tall window, so a faint violet and
  a faint cyan hug the top and bottom edges near the middle to survive that
  crop. Checked at 1280x800, 2560x1080 and 900x1200.
- **Message rows.** Bubbles get a near-solid fill, a rounded corner and a thin
  border. Over a near-black sky the fill alone is only about 1.1:1, so the
  border is what carries the box: without it a bubble dissolves into the stars.
  Text inside sits at 8.6:1 or better. Headings turn soft cyan.
- **Sound, off until asked.** A low hum, soft brown noise and the occasional
  far-off chime, plus short cues for sending, tool calls, finishing and errors.
  It plays only once the speaker in the session's title bar is pressed.

The look is dark by design, so it overrides the light-mode setting while it is
on rather than inverting into a pale version of itself.

## Installing it for every Claude Code session

This is a Claude Code plugin. It themes **Claude Code** sessions on the machine
it is installed on. It is not a claude.ai theme and does not change ordinary
claude.ai chat conversations, and plugins install per machine, not per account,
so a second computer needs its own install.

Unpack this folder somewhere you keep it, then pick one route.

**Route 1, a local marketplace.** Installed under the user scope it runs in
every Claude Code session started afterwards on that machine.

```bash
claude plugin marketplace add /path/to/galaxy-theme
```

```bash
claude plugin install galaxy-theme --marketplace galaxy-theme-local
```

Answer `y` to add the marketplace, then choose the **user** scope. In the
desktop app, where `/plugin` does not run: click + next to the prompt box, then
Plugins, Add marketplace with the folder's path, then Add plugin.

Because the marketplace is a folder and its entry is a relative path, the
plugin is read from that folder itself. Edit `hooks/scene.ts` and run
`/reload-plugins` and the change is picked up, with no reinstall.

**Route 2, no marketplace.** Add the folder to `CLAUDE_CODE_PLUGIN_DIRS` in the
`env` block of `~/.claude/settings.json` (not a project's settings). It is then
loaded by every session the desktop app starts, and watched in an interactive
one.

```json
{ "env": { "CLAUDE_CODE_PLUGIN_DIRS": "/path/to/galaxy-theme" } }
```

**Cloud sessions** are separate again: each starts in a fresh container, so the
plugin has to be installed by that environment's setup script to be there every
time.

## How much gas

`hooks/scene.ts` keeps the nebula's strength in one record, and `const P` picks
which one ships. `DEEP` ships: a faint glow behind the starfield, which is what
suits the near-black base. `RICH` is bold, saturated gas with seven filaments a
cloud, and `STRUCTURED` sits between them; both were built against a lighter
base, so on this one they read brighter than they did. `STAR_COUNT` beside them
sets how many stars the field holds. Switching is a one-line change.

## Checking it

```bash
claude plugin validate .
claude plugin test .
```

Tests do not paint and play no sound, so look at it in the app with a long code
block and at a larger text size.

## Licence

MIT. See `LICENSE`.

`hooks/make-colors.js` and `hooks/make-colors.d.ts` are copied unmodified from
the `plugin-authoring` skill that ships with Claude Code, and belong to
Anthropic.

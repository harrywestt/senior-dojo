# 🥋 Senior Dojo

An arcade-style course for getting senior-level engineering fundamentals back into your head instead of the model's: 108 stages across 18 worlds, plus any topic you search for.

## Start

```
/dojo
```

(in Claude Code, from this folder). That starts the site and opens **http://localhost:4747**. `node scripts/start-dojo.mjs` does the same; it reuses a running server.

## How it plays

- **World map:** a 3/4-view pixel overworld with 18 worlds and a Custom Dojo island. The biomes get more epic as the topics get harder: swamp, then fortress, then summit, then floating spire. Play any world and any stage, in any order; the dojo just suggests one.
- **Search:** the box at the top of the map (press `/`) finds the stage for any topic, such as "caching", "OAuth", "terraform state" or "window functions". If nothing covers it, **🪙 Create a stage** writes one.
- **World maps:** each world has a 3/4-view map, and your ninja runs between stages.
- **Lessons:** a short deck you page through with ◀ ▶ or the arrow keys, about 200 words a screen. Extras: Explain simpler, Go deeper, Draw it (a diagram), Another example, and the Sensei chat.
- **Battles:** applied questions only, never "what is X?". Five answer formats: choose the fix, select all, order it, match, and spot the bug. Then a hands-on **special move**: SQL (with a free Run button and a Tables view of the sandbox), code, a diagram or a design. Claude grades it.
- **Bosses and minions:** every world has its own boss (from the Bog King frog up to the Void Dragon) and its own minion for normal stages. Battles play out in an arena that matches the world. Bosses are worth double XP and have a 40-point special move.
- **Gear:** weapons unlock by level (Iron Fists at level 1 up to the Eclipse Blade at level 9), each with its own attack. Robes are won: Crimson (beat 3 bosses), Ivory (7-day streak), Jade (5 flawless stages), Gold (Senior Certified), Void (Staff Certified). Open it from **Gear** in the top bar.
- **Progress:** XP and levels (Junior to Principal), streaks with freezes, badges, spaced-repetition **Review**, and **Endless** mode (a quick-fire survival run of questions from stages you've cleared, with combos and speed multipliers).
- **Custom Dojo:** your own stages on any topic, from search, the Custom Dojo panel, or `/dojo-stage <topics>` in Claude Code.

## What costs tokens

Only buttons marked **🪙** call Claude, using Claude Code on your own plan. Everything Claude writes is saved under `content/`, so opening it again is free. Briefings, navigation, answering questions, running SQL, reviews and endless runs cost nothing. The map shows the day's 🪙 count.

## Layout

```
.claude/skills/dojo/          /dojo: opens the site (or `/dojo cli` for a terminal session)
.claude/skills/dojo-stage/    /dojo-stage: author a custom stage (also used by the site's 🪙 Create a stage)
site/server.mjs               local server (no dependencies); the 🪙 endpoints run headless `claude -p`
site/public/                  the game: app.js (screens), art.js (generated), styles
scripts/dojo.mjs              engine: progress, XP, streaks, reviews, badges, custom stages, SQL sandbox
scripts/start-dojo.mjs        start + open the site
scripts/pregenerate.mjs       generate every lesson up front (🪙 per lesson)
scripts/build-art.mjs         build site/public/art.js from the approved design sketches
curriculum/curriculum.json    the 108-stage path (phase 1: weeks 1-12, phase 2: 13-18) + bonus
curriculum/custom.json        your custom stages
content/lessons/              generated lessons, quizzes and extras (saved, reused for free)
progress/progress.json        your XP, streak, reviews, coins, endless best
journal/                      per-stage notes, mistakes.md, design sketches
sandbox/                      SQLite practice database for SQL tasks
```

## Art

All the art is drawn in code: no image files and no image model. Each design lives as a sketch page in `journal/design/`:
- `ninja-styles-sketch.html`: the ninja (style C, shadow silhouette)
- `characters-v2-sketch.html`: the pixel pipeline and the shadow finish
- `bosses-sketch.html`: a boss and a minion per world
- `gear-sketch.html`: weapons, attack effects and robes
- `arenas-sketch.html`: battle backdrops per biome, plus the dojo hall for custom stages
- `overworld34-sketch.html`: the 3/4 overworld with the Custom Dojo island
- `world-maps-sketch.html`: the 3/4 world maps and boss lairs
- `pixel-map-sketch.html`: the old flat overworld (still built, unused)

`node scripts/build-art.mjs` extracts the approved code from those sketches into `site/public/art.js`. New designs go into a sketch first and get approved before they're wired in.

## Handy commands

```
node scripts/dojo.mjs status                 scoreboard in the terminal
node scripts/dojo.mjs sql "SELECT …"         query the sandbox
node scripts/dojo.mjs sql --reset            rebuild the sandbox
node scripts/pregenerate.mjs --quizzes       also pre-write every battle
```

Needs Node 22.5+ (for the built-in `node:sqlite`) and Claude Code on your PATH.

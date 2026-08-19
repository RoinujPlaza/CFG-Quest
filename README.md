# CFG QUEST — Context-Free Grammar Game

An interactive, glassmorphism-styled educational game that teaches **Context-Free
Grammars (CFGs)** from first principles: the 4-tuple G = (V, T, P, S),
valid/invalid strings, grammar rules, leftmost derivations, parse trees,
recursion, and ambiguity.

Built with **pure HTML + CSS + JavaScript**. No libraries, no build step, no
server — open `index.html` in any modern browser (Chrome or Edge recommended).

## Run

Double-click `index.html`, or open it in the browser. That's it.

## Flow

A **target string is given** — you find its grammar, derive it step by step,
and build its parse tree. Every round runs through 4 phases:

1. **Classify strings** — valid or invalid for the target's language
2. **Find the grammar** — pick the production rules that generate the target
3. **Derivation** — leftmost derivation, one rule per step, until you reach the target
4. **Parse tree** — click non-terminals and expand them; leaves must read the target

## Difficulties (3) and rounds (7)

| Difficulty | Rounds | Concept |
|-----------|--------|---------|
| EASY — Warm-Up 🌱 | `ab`, `book,pen` | recursion `S → aSb \| ε`; comma lists `S → I \| I,S; I → apple \| book \| pen` |
| MEDIUM — Apprentice ⚙️ | `aabb`, `apple,book,pen` | recursion twice; longer lists |
| HARD — Mastery 🧨 | `aaabbb`, `aabbcc`, `id+id*id` | recursion thrice; the aⁿbⁿcⁿ trap (`S → ABC` — **not** context-free as aⁿbⁿcⁿ); ambiguity `E → E+E \| E*E \| id` — two correct parse trees for `id+id*id`, build either |

## Features

- Score + combo multiplier, 3 lives per round, 1–3 stars per difficulty
- 2 hints per round; **teach moments** explain *why* a wrong answer fails against
  the grammar rules (e.g. `apple,,book` has a double comma)
- **Practice mode** — endless random valid/invalid rounds on the
  `apple/book/pen` grammar (unlocks after clearing EASY)
- **Auto-demo mode** — plays all 3 difficulties perfectly for class
  presentations (pause, 0.5×/1×/2× speed, stop)
- Grammar cheat-sheet panel (G = (V, T, P, S), the game's own grammars)
  available anytime via the `Σ G` button
- Synthesized sound effects (Web Audio API — no audio files), confetti on clear
- Best scores and stars saved in localStorage
- Glassy design: animated gradient blobs, frosted-glass cards, glowing grammar
  chips, animated SVG parse trees — fully responsive

## How the concepts appear in the game

- **Language membership**: `ab` is valid for aⁿbⁿ (`S ⇒ aSb ⇒ ab`) but `aab`
  is not — the counts must stay equal
- **Derivation**: each step replaces exactly one non-terminal with a rule's
  right-hand side: `S ⇒ I,S ⇒ book,S ⇒ book,I ⇒ book,pen`
- **Parse tree**: `S` grows into `I , S`; leaves read the final string left to
  right (ε renders as a dashed leaf and contributes nothing)
- **Recursion**: `S → aSb` adds one `a` at the front and one `b` at the back;
  `S → ε` is the base case → aⁿbⁿ
- **The aⁿbⁿcⁿ trap**: aⁿbⁿcⁿ is **not** context-free, so `aabbcc` comes from
  `S → ABC; A → aa; B → bb; C → cc` — exactly one string
- **Ambiguity**: `id+id*id` has two parse trees — `(id+id)*id` and `id+(id*id)` —
  and the game accepts either one

## Files

```
index.html   — screens, HUD, overlays
style.css    — glassmorphism design system
script.js    — grammars, round engine, renderers, SFX, demo mode
```

## Manual test checklist

- [ ] Open via `file://` — everything works, no console errors
- [ ] Difficulties unlock in order; stars/best score survive a reload
- [ ] All 7 rounds completable; wrong answers show teach moments
- [ ] Tree phase: clicking a non-terminal offers its rules; CHECK TREE accepts
      the correct tree and rejects wrong leaf strings with a teach moment
- [ ] Grammar phase: wrong rule sets are rejected with an explanation; the
      correct set proceeds
- [ ] `id+id*id`: either of the 2 trees whose leaves read `id+id*id` is accepted
- [ ] `aabbcc`: only the `S → ABC` grammar is accepted (not `S → aSb`)
- [ ] Practice mode: endless rounds, streak/accuracy update, unlocked after EASY
- [ ] Auto-demo: plays all 3 difficulties, pause/speed work, stop returns to title
- [ ] Sound toggle works (audio unlocks after first click)
- [ ] Narrow window / mobile: layout collapses cleanly, tree scrolls
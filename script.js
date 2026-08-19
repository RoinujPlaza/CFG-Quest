/* ============================================================
   CFG QUEST — an educational game about Context-Free Grammars
   Flow: a target string is GIVEN → find its grammar →
         derive it step by step → build its parse tree.
   Pure vanilla JS. No libraries. Runs from file://
   ============================================================ */
"use strict";

/* ---------------- Helpers ---------------- */
function $(id) { return document.getElementById(id); }
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function chipHtml(label, cls) {
  return '<span class="chip ' + (cls || "chip-term") + '">' + label + "</span>";
}
function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/* ---------------- Data: grammars (theory-canonical) ---------------- */
const NONTERM = ["S", "I", "E", "A", "B", "C", "T", "F"];

function node(label, children) {
  children = children || [];
  if (label === "ε") return { label: label, children: [], kind: "eps" };
  const isNon = children.length > 0 || NONTERM.indexOf(label) !== -1;
  return { label: label, children: children, kind: isNon ? "non" : "term" };
}

const GRAMMARS = {
  abn: {
    name: "aⁿbⁿ — recursion",
    formal: "G = ({S}, {a, b}, {S → aSb, S → ε}, S)",
    rules: ["S → aSb", "S → ε"],
    byLabel: { S: ["S → aSb", "S → ε"] },
    expand: { "S → aSb": ["a", "S", "b"], "S → ε": ["ε"] },
    pool: ["S → aSb", "S → ε", "S → ab", "S → aS", "S → a"],
    why: {
      "S → aSb": "Recursive case — wraps the current S with one a on the left and one b on the right.",
      "S → ε": "Base case — erases S and ends the recursion.",
    },
  },
  list: {
    name: "Comma-separated item lists",
    formal: "G = ({S, I}, {apple, book, pen, “,”}, {S → I | I,S; I → apple | book | pen}, S)",
    rules: ["S → I | I,S", "I → apple | book | pen"],
    byLabel: { S: ["S → I", "S → I,S"], I: ["I → apple", "I → book", "I → pen"] },
    expand: {
      "S → I": ["I"],
      "S → I,S": ["I", ",", "S"],
      "I → apple": ["apple"],
      "I → book": ["book"],
      "I → pen": ["pen"],
    },
    pool: ["S → I", "S → I,S", "I → apple", "I → book", "I → pen"],
    why: {
      "S → I": "A list may consist of a single item.",
      "S → I,S": "The recursive rule — a list is one item, a comma, then another list.",
      "I → apple": "The item becomes the terminal apple.",
      "I → book": "The item becomes the terminal book.",
      "I → pen": "The item becomes the terminal pen.",
    },
  },
  abc: {
    name: "Three blocks — exactly aabbcc",
    formal: "G = ({S, A, B, C}, {a, b, c}, {S → ABC, A → aa, B → bb, C → cc}, S)",
    rules: ["S → ABC", "A → aa", "B → bb", "C → cc"],
    byLabel: { S: ["S → ABC"], A: ["A → aa"], B: ["B → bb"], C: ["C → cc"] },
    expand: {
      "S → ABC": ["A", "B", "C"],
      "A → aa": ["aa"],
      "B → bb": ["bb"],
      "C → cc": ["cc"],
    },
    pool: ["S → ABC", "A → aa", "B → bb", "C → cc", "S → aBc", "S → aSb", "A → a"],
    why: {
      "S → ABC": "Split the string into its three blocks: the a's, the b's and the c's.",
      "A → aa": "The a-block holds exactly two a's.",
      "B → bb": "The b-block holds exactly two b's.",
      "C → cc": "The c-block holds exactly two c's.",
    },
  },
  amb: {
    name: "Arithmetic — ambiguous by design",
    formal: "G = ({E}, {id, +, *}, {E → E+E, E → E*E, E → id}, E)",
    rules: ["E → E+E", "E → E*E", "E → id"],
    byLabel: { E: ["E → E+E", "E → E*E", "E → id"] },
    expand: {
      "E → E+E": ["E", "+", "E"],
      "E → E*E": ["E", "*", "E"],
      "E → id": ["id"],
    },
    pool: ["E → E+E", "E → E*E", "E → id", "E → E+T", "E → (E)"],
    why: {
      "E → E+E": "An expression may be a sum of two expressions.",
      "E → E*E": "An expression may be a product of two expressions.",
      "E → id": "An expression may be a single identifier.",
    },
  },
};

/* ---------------- Data: rounds & difficulties ---------------- */
const PHASES = ["CLASSIFY STRINGS", "FIND THE GRAMMAR", "DERIVATION", "PARSE TREE"];

const DIFFICULTIES = [
  {
    id: 1,
    key: "easy",
    name: "Warm-Up",
    icon: "🌱",
    desc: "Short strings, small grammars — learn to read a language from its strings.",
    rounds: [
      {
        name: "ab",
        target: "ab",
        grammar: "abn",
        intro: "ROUND 1/2 — the target string is <b>ab</b>. First, decide which strings below belong to its language: the grammar that makes ab.",
        classify: [
          { s: "ab", ok: true, why: "ab = a¹b¹ — one recursive wrap, then S → ε." },
          { s: "ε", ok: true, why: "The empty string is in the language: S ⇒ ε (n = 0)." },
          { s: "aabb", ok: true, why: "aabb = a²b² — the recursive rule applied twice." },
          { s: "aaabbb", ok: true, why: "aaabbb = a³b³ — recursion applied three times." },
          { s: "aab", ok: false, why: "Two a's but only one b. In aⁿbⁿ the counts must always be equal." },
          { s: "ba", ok: false, why: "Wrong order — every a must come before every b." },
          { s: "abba", ok: false, why: "abba has a b before an a — S → aSb | ε never produces that." },
        ],
        pickrules: [
          { label: "S → aSb", correct: true },
          { label: "S → ε", correct: true },
          { label: "S → ab", correct: false },
          { label: "S → aS", correct: false },
          { label: "S → a", correct: false },
        ],
        grammarWhy: "Correct rules: S → aSb (recursive case) and S → ε (base case). S → ab would only ever make ab; S → aS adds a's without ever adding a b.",
        derivations: [
          { from: "S", to: "aSb", rule: "S → aSb" },
          { from: "aSb", to: "ab", rule: "S → ε" },
        ],
        treePlan: [["S", "S → aSb"], ["S", "S → ε"]],
        hint: "Two rules: S → aSb wraps the string with a…b; S → ε stops the recursion.",
      },
      {
        name: "book,pen",
        target: "book,pen",
        grammar: "list",
        intro: "ROUND 2/2 — the target string is <b>book,pen</b>. First, decide which strings below belong to its language: the grammar that makes book,pen.",
        classify: [
          { s: "book,pen", ok: true, why: "Two items separated by a comma: S → I,S." },
          { s: "pen", ok: true, why: "A single item is a complete list: S → I." },
          { s: "apple,book", ok: true, why: "Two items — S → I,S with I → apple and I → book." },
          { s: "book,,pen", ok: false, why: "Double comma — every comma must sit between two items." },
          { s: ",book", ok: false, why: "Leading comma — a list must start with an item (S → I)." },
          { s: "book,", ok: false, why: "Trailing comma — nothing may follow the last comma." },
          { s: "book pen", ok: false, why: "Missing comma — items are joined by the comma terminal." },
        ],
        derivations: [
          { from: "S", to: "I,S", rule: "S → I,S" },
          { from: "I,S", to: "book,S", rule: "I → book" },
          { from: "book,S", to: "book,I", rule: "S → I" },
          { from: "book,I", to: "book,pen", rule: "I → pen" },
        ],
        treePlan: [["S", "S → I,S"], ["I", "I → book"], ["S", "S → I"], ["I", "I → pen"]],
        hint: "A list is one item, or one item + comma + another list. Items are apple, book or pen.",
      },
    ],
  },
  {
    id: 2,
    key: "medium",
    name: "Apprentice",
    icon: "⚙️",
    desc: "Longer strings — recursion starts doing real work.",
    rounds: [
      {
        name: "aabb",
        target: "aabb",
        grammar: "abn",
        intro: "ROUND 1/2 — the target string is <b>aabb</b>. First, decide which strings below belong to its language: the grammar that makes aabb.",
        classify: [
          { s: "aabb", ok: true, why: "a²b² — the recursive rule applied twice, then the base case." },
          { s: "ab", ok: true, why: "a¹b¹ — the smallest non-empty string." },
          { s: "ε", ok: true, why: "n = 0 — S → ε." },
          { s: "aaabbb", ok: true, why: "a³b³ — recursion works for any length." },
          { s: "aab", ok: false, why: "Counts differ — two a's but only one b." },
          { s: "abab", ok: false, why: "All a's must precede all b's — S → aSb only wraps, it never reorders." },
          { s: "aaab", ok: false, why: "Three a's, one b — not aⁿbⁿ." },
        ],
        derivations: [
          { from: "S", to: "aSb", rule: "S → aSb" },
          { from: "aSb", to: "aaSbb", rule: "S → aSb" },
          { from: "aaSbb", to: "aabb", rule: "S → ε" },
        ],
        treePlan: [["S", "S → aSb"], ["S", "S → aSb"], ["S", "S → ε"]],
        hint: "Apply the recursive rule twice, then the base case.",
      },
      {
        name: "apple,book,pen",
        target: "apple,book,pen",
        grammar: "list",
        intro: "ROUND 2/2 — the target string is <b>apple,book,pen</b>. First, decide which strings below belong to its language: the grammar that makes apple,book,pen.",
        classify: [
          { s: "apple,book,pen", ok: true, why: "Three items — recursion S → I,S applied twice." },
          { s: "book,pen", ok: true, why: "Two items — S → I,S." },
          { s: "pen", ok: true, why: "A single item — S → I." },
          { s: "apple,,book", ok: false, why: "Two commas with no item between them." },
          { s: "apple,", ok: false, why: "Trailing comma — nothing may follow the last comma." },
          { s: "applebook", ok: false, why: "One unknown word, not a list — the comma separator is missing." },
          { s: "Orange", ok: false, why: "Terminals are case-sensitive — Orange is not the terminal orange (which isn't in T either)." },
        ],
        derivations: [
          { from: "S", to: "I,S", rule: "S → I,S" },
          { from: "I,S", to: "apple,S", rule: "I → apple" },
          { from: "apple,S", to: "apple,I,S", rule: "S → I,S" },
          { from: "apple,I,S", to: "apple,book,S", rule: "I → book" },
          { from: "apple,book,S", to: "apple,book,I", rule: "S → I" },
          { from: "apple,book,I", to: "apple,book,pen", rule: "I → pen" },
        ],
        treePlan: [
          ["S", "S → I,S"], ["I", "I → apple"],
          ["S", "S → I,S"], ["I", "I → book"],
          ["S", "S → I"], ["I", "I → pen"],
        ],
        hint: "Expand from the left: S → I,S, then each I becomes one item.",
      },
    ],
  },
  {
    id: 3,
    key: "hard",
    name: "Mastery",
    icon: "🧨",
    desc: "The aⁿbⁿcⁿ trap and the ambiguous expression — full CFG theory.",
    rounds: [
      {
        name: "aaabbb",
        target: "aaabbb",
        grammar: "abn",
        intro: "ROUND 1/3 — the target string is <b>aaabbb</b>. First, decide which strings below belong to its language: the grammar that makes aaabbb.",
        classify: [
          { s: "aaabbb", ok: true, why: "a³b³ — recursion applied three times." },
          { s: "aabb", ok: true, why: "a²b² — recursion applied twice." },
          { s: "ε", ok: true, why: "n = 0 — the base case." },
          { s: "aab", ok: false, why: "Counts differ — not aⁿbⁿ." },
          { s: "aaaabb", ok: false, why: "Four a's but only two b's." },
          { s: "bb", ok: false, why: "All a's must come before all b's — aⁿbⁿ starts with the a's." },
        ],
        derivations: [
          { from: "S", to: "aSb", rule: "S → aSb" },
          { from: "aSb", to: "aaSbb", rule: "S → aSb" },
          { from: "aaSbb", to: "aaaSbbb", rule: "S → aSb" },
          { from: "aaaSbbb", to: "aaabbb", rule: "S → ε" },
        ],
        treePlan: [["S", "S → aSb"], ["S", "S → aSb"], ["S", "S → aSb"], ["S", "S → ε"]],
        hint: "Three recursive wraps — count the pairs of a's and b's!",
      },
      {
        name: "aabbcc",
        target: "aabbcc",
        grammar: "abc",
        intro: "ROUND 2/3 — the target string is <b>aabbcc</b>. First, decide which strings below belong to its language: the grammar that makes aabbcc.",
        classify: [
          { s: "aabbcc", ok: true, why: "The one string this grammar makes: S → ABC → aaBC → aabbC → aabbcc." },
          { s: "aaabbbccc", ok: false, why: "a³b³c³ — the language aⁿbⁿcⁿ is NOT context-free (pumping lemma): no CFG can generate it. This grammar makes exactly aabbcc." },
          { s: "aabbc", ok: false, why: "Missing one c — the c-block must be exactly cc." },
          { s: "aabbccd", ok: false, why: "d is not a terminal of this grammar." },
          { s: "abcc", ok: false, why: "The a-block must be exactly aa and the b-block exactly bb." },
          { s: "aabbbcc", ok: false, why: "Three b's — the b-block must be exactly bb." },
        ],
        derivations: [
          { from: "S", to: "ABC", rule: "S → ABC" },
          { from: "ABC", to: "aaBC", rule: "A → aa" },
          { from: "aaBC", to: "aabbC", rule: "B → bb" },
          { from: "aabbC", to: "aabbcc", rule: "C → cc" },
        ],
        treePlan: [["S", "S → ABC"], ["A", "A → aa"], ["B", "B → bb"], ["C", "C → cc"]],
        hint: "One non-terminal per block: A → aa, B → bb, C → cc. Remember: aⁿbⁿcⁿ is NOT context-free.",
      },
      {
        name: "id+id*id",
        target: "id+id*id",
        grammar: "amb",
        intro: "ROUND 3/3 — the target string is <b>id+id*id</b>. First, decide which strings below belong to its language: the grammar that makes id+id*id.",
        classify: [
          { s: "id+id*id", ok: true, why: "E → E+E with E → id and E → E*E — the target string." },
          { s: "id", ok: true, why: "A single identifier: E → id." },
          { s: "id+id", ok: true, why: "E → E+E, then each E → id." },
          { s: "id*id+id", ok: true, why: "E → E+E with the left E → E*E — a valid string of this grammar." },
          { s: "(id+id)*id", ok: false, why: "Parentheses are NOT terminals of this grammar — that is a parse-tree shape, not a string in L(G)." },
          { s: "id+", ok: false, why: "A dangling operator — every + needs an expression on each side." },
          { s: "+id", ok: false, why: "An operator can never start a string — E never begins with +." },
          { s: "id id", ok: false, why: "Two expressions with no operator between them." },
        ],
        derivations: [
          { from: "E", to: "E+E", rule: "E → E+E" },
          { from: "E+E", to: "id+E", rule: "E → id" },
          { from: "id+E", to: "id+E*E", rule: "E → E*E" },
          { from: "id+E*E", to: "id+id*E", rule: "E → id" },
          { from: "id+id*E", to: "id+id*id", rule: "E → id" },
        ],
        treePlan: [
          ["E", "E → E+E"], ["E", "E → id"],
          ["E", "E → E*E"], ["E", "E → id"], ["E", "E → id"],
        ],
        hint: "id+id*id has TWO parse trees — (id+id)*id and id+(id*id). Build either one; both are correct!",
      },
    ],
  },
];

const PHASE_INTROS = [
  "The target string is given. Review the valid and invalid strings below to understand the language.",
  "Write the CFG that generates the target string. Fill in Nonterminals (N), Terminals (T), Productions (P), and Start symbol (S).",
  "Derive the target string step by step. Type the next sentential form and submit — each step must follow a production rule and still lead to the target.",
];

/* ---------------- State ---------------- */
const state = {
  difficulty: null,
  roundIdx: 0,
  phase: 0,
  round: null,
  step: 0,
  steps: [],
  lives: 3,
  score: 0,
  combo: 0,
  mistakes: 0,
  hints: 2,
  answered: false,
  startTime: 0,
  timerId: null,
  tree: null,
  treeExpansions: 0,
  selected: null,
  feedbackTimeout: null,
  practice: { score: 0, round: 0, correct: 0, streak: 0, last: null },
};

/* ---------------- Sound (Web Audio, synthesized) ---------------- */
const Sfx = {
  ctx: null,
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  },
  enabled: true,
  tone(freq, dur, type, delay, gain) {
    if (!this.enabled || !this.ctx) return;
    const t = this.ctx.currentTime + (delay || 0);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || "sine";
    o.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  },
  click() { this.tone(520, 0.06, "triangle", 0, 0.08); },
  correct() { this.tone(660, 0.1, "sine", 0, 0.12); this.tone(880, 0.16, "sine", 0.09, 0.12); },
  wrong() { this.tone(220, 0.22, "sawtooth", 0, 0.1); this.tone(150, 0.26, "square", 0.06, 0.07); },
  fanfare() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, "triangle", i * 0.13, 0.13));
  },
  star() { this.tone(1318, 0.3, "sine", 0.4, 0.1); this.tone(1568, 0.4, "sine", 0.55, 0.09); },
  hint() { this.tone(988, 0.18, "triangle", 0, 0.09); },
  timeup() { this.tone(330, 0.3, "square", 0, 0.08); },
};

/* ---------------- Storage ---------------- */
const Store = {
  KEY: "cfgquest-v1",
  data: { stars: {}, best: {}, cleared: {} },
  load() {
    try {
      const raw = localStorage.getItem(this.KEY);
      if (raw) this.data = Object.assign(this.data, JSON.parse(raw));
    } catch (e) { /* storage unavailable — keep in-memory defaults */ }
  },
  save() {
    try { localStorage.setItem(this.KEY, JSON.stringify(this.data)); } catch (e) { /* ignore */ }
  },
  starsOf(l) { return this.data.stars[l] || 0; },
  bestOf(l) { return this.data.best[l] || 0; },
  cleared(l) { return !!(this.data.cleared[l]); },
  totalStars() { return [1, 2, 3].reduce((a, l) => a + this.starsOf(l), 0); },
  unlock(n) { return n === 1 || this.cleared(n - 1); },
  practiceOpen() { return this.cleared(1); },
};

/* ---------------- Screen navigation ---------------- */
const SCREENS = ["screenTitle", "screenSelect", "screenGame", "screenPractice"];
function showScreen(name) {
  SCREENS.forEach((s) => $(s).classList.toggle("active", s === name));
  window.scrollTo(0, 0);
}

/* ---------------- Tree SVG rendering ---------------- */
const T_R = 20;       // node radius
const T_DY = 74;      // vertical gap between levels

function treeLayout(root) {
  // assign _x0 (left edge of subtree), _w (width), _y (depth)
  root._y = 0;
  const walk = (n, depth, left) => {
    n._y = depth;
    if (!n.children || n.children.length === 0) {
      n._w = Math.max(48, n.label.length * 9 + 22);
      n._x0 = left;
      return n._w;
    }
    let x = left;
    n.children.forEach((c) => {
      const w = walk(c, depth + 1, x);
      x += w;
    });
    const span = Math.max(x - left, T_R * 2);
    n._x0 = left;
    n._w = span;
    return span;
  };
  walk(root, 0, 15);
  // collect depth
  let maxDepth = 0;
  const deep = (n, d) => { maxDepth = Math.max(maxDepth, d); (n.children || []).forEach((c) => deep(c, d + 1)); };
  deep(root, 0);
  return maxDepth;
}

function nodeSize(label) {
  if (label.length > 2) {
    return { w: Math.max(46, label.length * 8.6 + 16), h: 30, shape: "rect" };
  }
  return { w: T_R * 2, h: T_R * 2, shape: "circle" };
}

function treeSvgHtml(root) {
  const maxDepth = treeLayout(root);
  const W = root._w + 30;
  const H = maxDepth * T_DY + T_R * 2 + 20;
  let out = '<svg class="tree-svg" viewBox="0 0 ' + W + " " + H + '">';
  out += drawTreeRec(root, W, maxDepth, null, true);
  out += "</svg>";
  return out;
}

function drawTreeRec(n, W, maxDepth, parentCx, html) {
  let s = "";
  const cx = n._x0 + n._w / 2;
  const cy = n._y * T_DY + T_R + 8;
  const size = nodeSize(n.label);
  if (parentCx !== null) {
    const px = parentCx.cx;
    const py = parentCx.cy;
    s += '<line class="t-edge" x1="' + px + '" y1="' + py + '" x2="' + cx + '" y2="' + cy + '"/>';
  }
  if (html) {
    if (size.shape === "circle") {
      s += '<g class="t-node ' + n.kind + '"><circle cx="' + cx + '" cy="' + cy + '" r="' + T_R + '"/>';
    } else {
      s += '<g class="t-node ' + n.kind + '"><rect x="' + (cx - size.w / 2) + '" y="' + (cy - size.h / 2) + '" width="' + size.w + '" height="' + size.h + '" rx="8"/>';
    }
    s += '<text x="' + cx + '" y="' + (cy + 1) + '">' + escapeHtml(n.label) + "</text></g>";
  }
  (n.children || []).forEach((c) => {
    s += drawTreeRec(c, W, maxDepth, { cx: cx, cy: cy }, html);
  });
  return s;
}

/* interactive tree: returns {svg, nodes} */
function buildInteractiveTree(root, onNodeClick) {
  const maxDepth = treeLayout(root);
  const W = root._w + 30;
  const H = maxDepth * T_DY + T_R * 2 + 20;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 " + W + " " + H);
  svg.setAttribute("class", "tree-svg");
  svg.style.width = Math.max(W, 240) + "px";
  const map = [];
  const addNode = (n, parentCx) => {
    const cx = n._x0 + n._w / 2;
    const cy = n._y * T_DY + T_R + 8;
    const size = nodeSize(n.label);
    if (parentCx !== null) {
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("class", "t-edge");
      line.setAttribute("x1", parentCx.cx);
      line.setAttribute("y1", parentCx.cy);
      line.setAttribute("x2", cx);
      line.setAttribute("y2", cy);
      svg.appendChild(line);
    }
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("class", "t-node " + n.kind);
    let shape;
    if (size.shape === "circle") {
      shape = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      shape.setAttribute("cx", cx);
      shape.setAttribute("cy", cy);
      shape.setAttribute("r", T_R);
    } else {
      shape = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      shape.setAttribute("x", cx - size.w / 2);
      shape.setAttribute("y", cy - size.h / 2);
      shape.setAttribute("width", size.w);
      shape.setAttribute("height", size.h);
      shape.setAttribute("rx", 8);
    }
    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", cx);
    text.setAttribute("y", cy + 1);
    text.textContent = n.label;
    g.appendChild(shape);
    g.appendChild(text);
    if (n.kind === "non" && (!n.children || n.children.length === 0)) {
      g.classList.add("expandable");
      g.style.cursor = "pointer";
      g.addEventListener("click", (e) => { e.stopPropagation(); onNodeClick(n); });
    }
    svg.appendChild(g);
    map.push({ node: n, group: g, cx: cx, cy: cy });
    (n.children || []).forEach((c) => addNode(c, { cx: cx, cy: cy }));
  };
  addNode(root, null);
  return { svg: svg, map: map, W: W, H: H };
}

/* ---------------- Tree helpers (pure) ---------------- */
function applyRule(form, rule) {
  const parts = rule.split(/\s*(?:→|->|=>)\s*/);
  if (parts.length !== 2) return null;
  const lhs = parts[0].trim();
  const rhs = parts[1].trim();
  const index = form.indexOf(lhs);
  if (index < 0) return null;
  return form.slice(0, index) + (rhs === "ε" ? "" : rhs.replace(/\s+/g, "")) + form.slice(index + lhs.length);
}

function l2Expansion(grammarKey, rule) {
  return (GRAMMARS[grammarKey].expand[rule] || []).map((s) => node(s, []));
}
function treeLeafString(root) {
  if (!root.children || root.children.length === 0) {
    return root.kind === "eps" ? "" : root.label;
  }
  return root.children.map(treeLeafString).join("");
}
function treeAllExpanded(root) {
  if (!root.children || root.children.length === 0) {
    return root.kind === "term" || root.kind === "eps";
  }
  return root.children.every(treeAllExpanded);
}

/* ---------------- Confetti ---------------- */
const Confetti = {
  parts: [],
  raf: null,
  burst() {
    const c = $("fxCanvas");
    c.width = window.innerWidth;
    c.height = window.innerHeight;
    const ctx = c.getContext("2d");
    const colors = ["#8b5cf6", "#22d3ee", "#34d399", "#fbbf24", "#f87171", "#a78bfa"];
    this.parts = [];
    for (let i = 0; i < 130; i++) {
      this.parts.push({
        x: Math.random() * c.width,
        y: -20 - Math.random() * c.height * 0.4,
        vx: (Math.random() - 0.5) * 6,
        vy: 3 + Math.random() * 5,
        w: 6 + Math.random() * 6,
        h: 8 + Math.random() * 8,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        color: pick(colors),
      });
    }
    const self = this;
    let start = null;
    const draw = (ts) => {
      if (!start) start = ts;
      const elapsed = (ts - start) / 1000;
      ctx.clearRect(0, 0, c.width, c.height);
      this.parts.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (elapsed < 1.8) {
        self.raf = requestAnimationFrame(draw);
      } else {
        ctx.clearRect(0, 0, c.width, c.height);
      }
    };
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(draw);
  },
};

/* ---------------- HUD ---------------- */
function renderHud() {
  const diff = DIFFICULTIES[state.difficulty - 1];
  $("hudLevelNo").textContent = (diff ? diff.key.toUpperCase() : "?") + " · ROUND " + (state.roundIdx + 1) + "/" + (diff ? diff.rounds.length : "?");
  $("hudLevelName").textContent = state.round ? "TARGET: " + state.round.target : "";
  $("hudLives").textContent = state.lives;
  $("hudScore").textContent = state.score;
  $("hudCombo").textContent = "×" + state.combo;
  $("hudHints").textContent = state.hints;
  $("hudHints").parentElement.classList.toggle("dim", state.hints === 0);
  $("hintCount").textContent = "(" + state.hints + ")";
  $("btnHint").disabled = state.hints === 0;
  $("conceptTag").textContent = "PHASE: " + (PHASES[state.phase] || "");
  const phaseFrac = state.phase + (state.phase >= 3 ? 1 : (state.steps && state.steps.length ? state.step / state.steps.length : 0));
  const total = diff ? diff.rounds.length : 1;
  const prog = Math.min(100, Math.round(((state.roundIdx + phaseFrac / 4) / total) * 100));
  $("hudProgress").style.width = prog + "%";
  renderHudStars();
}
function renderHudStars() {
  const starEl = $("hudStars");
  const earned = state.mistakes === 0 ? 3 : state.mistakes === 1 ? 2 : 1;
  const show = state.phase > 0 || state.mistakes > 0 || state.treeExpansions > 0;
  let s = "";
  for (let i = 0; i < 3; i++) s += (i < earned && show ? "★" : "☆");
  starEl.textContent = s;
}

/* ---------------- Target banner + phase chips ---------------- */
function renderBanner() {
  if (!state.round) return;
  $("targetValue").textContent = state.round.target;
  $("targetSub").textContent = "Round " + (state.roundIdx + 1) + " of " + DIFFICULTIES[state.difficulty - 1].rounds.length + " · " + state.round.name;
}
function renderPhaseChips() {
  document.querySelectorAll("#phaseChips .phase-chip").forEach((c) => {
    const p = parseInt(c.getAttribute("data-phase"), 10);
    c.classList.toggle("done", p < state.phase);
    c.classList.toggle("active", p === state.phase);
  });
}

/* ---------------- Teach overlay ---------------- */
function showTeach(head, correctHtml, explain, ruleHtml) {
  $("teachHead").textContent = head;
  $("teachCorrect").innerHTML = correctHtml;
  $("teachExplain").innerHTML = explain;
  $("teachRule").innerHTML = ruleHtml || "";
  $("overlayTeach").hidden = false;
}
function hideTeach() { $("overlayTeach").hidden = true; }

/* ---------------- Hint ---------------- */
function useHint() {
  if (state.hints <= 0) { return; }
  state.hints--;
  renderHud();
  Sfx.hint();
  $("hintText").textContent = state.round ? state.round.hint : "";
  $("overlayHint").hidden = false;
}

/* ---------------- Difficulty engine ---------------- */
function startDifficulty(n) {
  state.difficulty = n;
  state.roundIdx = 0;
  state.mistakes = 0;
  state.score = 0;
  state.combo = 0;
  startRound();
}

function startRound() {
  const diff = DIFFICULTIES[state.difficulty - 1];
  const round = diff.rounds[state.roundIdx];
  state.round = round;
  state.lives = 3;
  state.hints = 2;
  state.answered = false;
  state.startTime = Date.now();
  clearTimer();
  showScreen("screenGame");
  renderBanner();
  enterPhase(0);
}

function enterPhase(p) {
  state.phase = p;
  state.step = 0;
  state.answered = false;
  clearTimer();
  renderHud();
  renderPhaseChips();
  if (p === 3) { startTreePhase(); state.steps = []; return; }
  if (p === 2) { startDerivPhase(); state.steps = []; return; }
  state.steps = buildPhaseSteps(p);
  renderStep();
}

function buildPhaseSteps(p) {
  const round = state.round;
  if (p === 0) {
    // Phase 0: Given strings - just display them, single "continue" step
    const valid = round.classify.filter((s) => s.ok).map((s) => s.s);
    const invalid = round.classify.filter((s) => !s.ok).map((s) => s.s);
    return [{ type: "given", valid: valid, invalid: invalid, intro: round.intro }];
  }
  if (p === 1) {
    // Phase 1: Create the CFG - typed input
    const g = GRAMMARS[round.grammar];
    return [{
      type: "gram",
      grammar: round.grammar,
      formal: g.formal,
      rules: g.rules,
      start: g.rules[0].split(" → ")[0], // start symbol from first rule
      why: g.rules.map((r) => g.why[r]).join("<br>"),
    }];
  }
  if (p === 2) {
    // Phase 2: Derivation - single step that handles multi-step typed derivation
    return [{ type: "deriv", target: round.target, derivations: round.derivations, grammar: round.grammar }];
  }
  return [];
}

function advanceStep() {
  state.step++;
  state.answered = false;
  renderHud();
  if (state.phase >= 3) {
    endRound();
  } else if (state.step >= state.steps.length) {
    enterPhase(state.phase + 1);
  } else {
    renderStep();
  }
}

function endRound() {
  const diff = DIFFICULTIES[state.difficulty - 1];
  state.roundIdx++;
  if (state.roundIdx < diff.rounds.length) {
    startRound();
  } else {
    endDifficulty();
  }
}

function endDifficulty() {
  clearTimer();
  const diff = DIFFICULTIES[state.difficulty - 1];
  const stars = state.mistakes === 0 ? 3 : state.mistakes === 1 ? 2 : 1;
  const elapsed = Math.round((Date.now() - state.startTime) / 1000);
  const oldBest = Store.bestOf(diff.id);
  if (state.score > oldBest) Store.data.best[diff.id] = state.score;
  if (stars > Store.starsOf(diff.id)) Store.data.stars[diff.id] = stars;
  Store.data.cleared[diff.id] = true;
  Store.save();
  Sfx.fanfare();
  Confetti.burst();
  $("winTitle").textContent = diff.key.toUpperCase() + " CLEAR!";
  $("winStars").textContent = "★".repeat(stars);
  $("winScore").textContent = state.score;
  $("winBest").textContent = Math.max(state.score, oldBest);
  $("winTime").textContent = elapsed + "s";
  $("btnWinNext").textContent = state.difficulty < 3 ? "NEXT DIFFICULTY →" : "DIFFICULTY SELECT";
  $("overlayWin").hidden = false;
  if (Demo.active) { Demo.queueAfter(1600, () => { $("overlayWin").hidden = true; Demo.nextDifficulty(); }); }
}

function failLevel() {
  clearTimer();
  Sfx.timeup();
  $("overlayLose").hidden = false;
  if (Demo.active) {
    Demo.queueAfter(1500, () => {
      $("overlayLose").hidden = true;
      Demo.stop();
      showScreen("screenTitle");
    });
  }
}

function clearTimer() {
  if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
}

function skipQuestion() {
  if (!state.round || state.answered) return;
  clearTimer();
  if (state.feedbackTimeout) {
    clearTimeout(state.feedbackTimeout);
    state.feedbackTimeout = null;
  }
  hideTeach();
  state.mistakes++;
  state.combo = 0;
  state.answered = true;
  Sfx.wrong();
  renderHud();
  Demo.queueAfter(250, advanceStep);
}

/* --- step answering --- */
function onCorrect(extra) {
  clearTimer();
  state.combo++;
  state.score += 100 + state.combo * 20;
  state.answered = true;
  Sfx.correct();
  renderHud();
  Demo.queueAfter(600, advanceStep);
}
function onWrong(whyHtml, correctHtml) {
  clearTimer();
  state.mistakes++;
  state.combo = 0;
  state.lives--;
  state.answered = true;
  Sfx.wrong();
  renderHud();
  if (state.lives <= 0) {
    Demo.queueAfter(400, failLevel);
    return;
  }
  if (Demo.active) {
    Demo.queueAfter(900, advanceStep);
  } else {
    showTeach("✕ INCORRECT", correctHtml, whyHtml);
  }
}

function renderStep() {
  clearTimer();
  state.answered = false;
  renderHud();
  const round = state.round;
  const stage = $("gameStage");
  stage.innerHTML = "";
  stage.classList.remove("grammar-stage");
  const sub = el("div", "stage-sub", "");
  let intro = "";
  if (state.step === 0) {
    if (state.phase === 0) intro = round.intro;
    else intro = PHASE_INTROS[state.phase].replace("__TARGET__", round.target);
  }
  sub.innerHTML = intro;
  if (intro) stage.appendChild(sub);

  const step = state.steps[state.step];
  if (!step) { return; }

  if (step.type === "given") {
    // Phase 0: Given strings - display valid/invalid lists
    const top = el("div", "stage-top");
    const q = el("div", "stage-q", "GIVEN STRINGS");
    top.appendChild(q);
    stage.appendChild(top);

    const prompt = el("div", "stage-prompt");
    prompt.innerHTML = step.intro;
    stage.appendChild(prompt);

    const givenGrid = el("div", "given-grid");

    // Valid strings column
    const validCol = el("div", "given-col valid");
    validCol.appendChild(el("h4", "", "✓ VALID strings"));
    const validList = el("ul", "given-list");
    step.valid.forEach((s) => {
      const li = el("li", "given-item", escapeHtml(s));
      validList.appendChild(li);
    });
    validCol.appendChild(validList);
    givenGrid.appendChild(validCol);

    // Invalid strings column
    const invalidCol = el("div", "given-col invalid");
    invalidCol.appendChild(el("h4", "", "✕ INVALID strings"));
    const invalidList = el("ul", "given-list");
    step.invalid.forEach((s) => {
      const li = el("li", "given-item", escapeHtml(s));
      invalidList.appendChild(li);
    });
    invalidCol.appendChild(invalidList);
    givenGrid.appendChild(invalidCol);

    stage.appendChild(givenGrid);

    const contBtn = el("button", "btn-primary", "✓ CONTINUE");
    contBtn.addEventListener("click", () => {
      state.answered = true;
      onCorrect();
    });
    stage.appendChild(contBtn);
  } else if (step.type === "gram") {
    // Phase 1: Create the CFG - typed input
    stage.classList.add("grammar-stage");
    const top = el("div", "stage-top");
    const q = el("div", "stage-q", "CREATE THE CFG");
    top.appendChild(q);
    stage.appendChild(top);

    const prompt = el("div", "stage-prompt");
    prompt.innerHTML = 'Build the CFG for <b>' + state.round.target + '</b> using the four boxes below. Enter only the value for each symbol: N, T, P, and S.';
    stage.appendChild(prompt);

    const gramGrid = el("div", "gram-grid");

    // N field
    const nField = el("div", "gram-field");
    nField.appendChild(el("label", "", "N (Nonterminals):"));
    nField.appendChild(el("span", "gram-help", "Symbols that describe structure, such as S or A."));
    const nInput = el("input", "gram-input");
    nInput.type = "text";
    nInput.placeholder = "e.g., {S} or S,A,B";
    nInput.dataset.field = "N";
    nField.appendChild(nInput);
    gramGrid.appendChild(nField);

    // T field
    const tField = el("div", "gram-field");
    tField.appendChild(el("label", "", "T (Terminals):"));
    tField.appendChild(el("span", "gram-help", "Symbols that appear in the final string, such as a or b."));
    const tInput = el("input", "gram-input");
    tInput.type = "text";
    tInput.placeholder = "e.g., {a,b} or {apple,book,pen,',',}"; 
    tInput.dataset.field = "T";
    tField.appendChild(tInput);
    gramGrid.appendChild(tField);

    // P field
    const pField = el("div", "gram-field");
    pField.appendChild(el("label", "", "P (Productions):"));
    pField.appendChild(el("span", "gram-help", "Rules that replace a nonterminal, one production per rule."));
    const pInput = el("input", "gram-input");
    pInput.type = "text";
    pInput.placeholder = "e.g., {S → aSb, S → ε} or S → aSb | S → ε";
    pInput.dataset.field = "P";
    pField.appendChild(pInput);
    gramGrid.appendChild(pField);

    // S field
    const sField = el("div", "gram-field");
    sField.appendChild(el("label", "", "S (Start):"));
    sField.appendChild(el("span", "gram-help", "The symbol where every derivation begins."));
    const sInput = el("input", "gram-input");
    sInput.type = "text";
    sInput.placeholder = "e.g., S";
    sInput.dataset.field = "S";
    sField.appendChild(sInput);
    gramGrid.appendChild(sField);

    stage.appendChild(gramGrid);

    // Helper buttons for ε and →
    const helperRow = el("div", "gram-helpers");
    helperRow.appendChild(el("span", "helper-label", "Insert into productions:"));
    const arrowBtn = el("button", "ins-btn", "→");
    arrowBtn.addEventListener("click", () => {
      const pInput = $("gameStage").querySelector('[data-field="P"]');
      if (pInput) { pInput.value += " → "; pInput.focus(); }
    });
    const epsBtn = el("button", "ins-btn", "ε");
    epsBtn.addEventListener("click", () => {
      const pInput = $("gameStage").querySelector('[data-field="P"]');
      if (pInput) { pInput.value += "ε"; pInput.focus(); }
    });
    helperRow.appendChild(arrowBtn);
    helperRow.appendChild(epsBtn);
    stage.appendChild(helperRow);

    const checkBtn = el("button", "btn-primary", "✓ CHECK CFG");
    checkBtn.addEventListener("click", checkGram);
    stage.appendChild(checkBtn);
  }
}

/* ---------------- CFG validator (pure) ---------------- */

function normalizeGrammarInput(nText, tText, pText, sText, grammarKey) {
  const expected = GRAMMARS[grammarKey];
  const issues = [];

  const nonterminals = Object.keys(expected.byLabel || {});
  const terminalTokens = (rhs) => {
    let clean = rhs;
    nonterminals.slice().sort((a, b) => b.length - a.length).forEach((symbol) => {
      clean = clean.split(symbol).join(" ");
    });
    return clean.replace(/\s+/g, " ").trim().split(" ").filter(Boolean).flatMap((token) => {
      return token.length > 1 && /^[a-z]+$/i.test(token) ? [token] : token.split("");
    });
  };

  // Parse N (nonterminals)
  const parseSet = (txt, allowLower = false) => {
    if (!txt) return [];
    if (Array.isArray(txt)) return txt.slice();
    let clean = txt.trim().replace(/^\{|\}$/g, "");
    return clean.split(/[,\s]+/).map((x) => x.trim()).filter((x) => x).map((x) => {
      // strip quotes
      if ((x.startsWith('"') && x.endsWith('"')) || (x.startsWith("'") && x.endsWith("'"))) {
        return x.slice(1, -1);
      }
      return x;
    });
  };

  const userN = parseSet(nText);
  const expectedN = nonterminals;
  if (JSON.stringify(userN.sort()) !== JSON.stringify(expectedN.sort())) {
    issues.push({ field: "N", msg: "Nonterminals don't match. Expected: " + JSON.stringify(expectedN) });
  }

  // Parse T (terminals)
  const userT = parseSet(tText);
  const expectedT = [...new Set(expected.rules.flatMap((r) => {
    const rhs = r.split(" → ")[1] || "";
    return terminalTokens(rhs).filter((token) => !["ε", "eps", "epsilon"].includes(token));
  }))];
  if (JSON.stringify(userT.sort()) !== JSON.stringify(expectedT.sort())) {
    issues.push({ field: "T", msg: "Terminals don't match. Expected: " + JSON.stringify(expectedT) });
  }

  // Parse P (productions)
  const parseProductions = (txt) => {
    if (!txt) return [];
    let clean = txt.trim().replace(/^\{|\}$/g, "");
    // A comma may be part of a rule, so split only before another LHS.
    return clean.split(/[|;]|,(?=\s*[A-Z]\s*(?:→|->|=>))/).map((x) => x.trim()).filter((x) => x);
  };
  const userPRaw = parseProductions(pText);
  const userP = {};
  const expectedP = {};
  // Normalize expected P
  expected.rules.forEach((r) => {
    const [lhs, rhs] = r.split(" → ").map((x) => x.trim());
    const rhsNorm = rhs.replace(/\s+/g, "");
    if (!expectedP[lhs]) expectedP[lhs] = [];
    expectedP[lhs].push(rhsNorm);
  });
  Object.keys(expectedP).forEach((k) => expectedP[k].sort());

  userPRaw.forEach((rule) => {
    const m = rule.match(/^\s*([A-Z])\s*(?:→|->|=>)\s*(.+)$/);
    if (!m) return;
    const lhs = m[1];
    let rhs = m[2].trim();
    // Normalize RHS: tokenize using expected N and T
    // Simple normalization: replace ε variants
    rhs = rhs.replace(/(eps|epsilon|e|lambda|λ)/gi, "ε");
    rhs = rhs.replace(/\s+/g, "");
    if (!userP[lhs]) userP[lhs] = [];
    userP[lhs].push(rhs);
  });
  Object.keys(userP).forEach((k) => userP[k].sort());

  if (JSON.stringify(userP) !== JSON.stringify(expectedP)) {
    issues.push({ field: "P", msg: "Productions don't match the required grammar." });
  }

  // Parse S (start)
  const userS = sText.trim().replace(/^\{|\}$/g, "").trim();
  const expectedS = expected.rules[0].split(" → ")[0].trim();
  if (userS !== expectedS) {
    issues.push({ field: "S", msg: "Start symbol mismatch. Expected: " + expectedS });
  }

  return {
    ok: issues.length === 0,
    issues: issues,
    canonical: { N: expectedN, T: expectedT, P: expectedP, S: expectedS }
  };
}

/* Helper to format grammar answer for teach overlay */
function formatGrammarAnswer(grammarKey) {
  const g = GRAMMARS[grammarKey];
  const n = Object.keys(g.byLabel || {});
  const tSet = new Set();
  const nonterminals = Object.keys(g.byLabel || {});
  g.rules.forEach((r) => {
    const rhs = r.split(" → ")[1] || "";
    let clean = rhs;
    nonterminals.slice().sort((a, b) => b.length - a.length).forEach((symbol) => {
      clean = clean.split(symbol).join(" ");
    });
    clean.replace(/\s+/g, " ").trim().split(" ").filter(Boolean).forEach((token) => {
      if (token && token !== "ε") {
        if (token.length > 1 && /^[a-z]+$/i.test(token)) tSet.add(token);
        else token.split("").forEach((character) => tSet.add(character));
      }
    });
  });
  return "N = " + JSON.stringify(n) + "<br>" +
    "T = " + JSON.stringify(Array.from(tSet).sort()) + "<br>" +
    "P = " + g.rules.join(", ") + "<br>" +
    "S = " + g.rules[0].split(" → ")[0];
}

function checkGram() {
  if (state.answered) return;
  const round = state.round;
  const nInput = $("gameStage").querySelector('[data-field="N"]');
  const tInput = $("gameStage").querySelector('[data-field="T"]');
  const pInput = $("gameStage").querySelector('[data-field="P"]');
  const sInput = $("gameStage").querySelector('[data-field="S"]');
  if (!nInput || !tInput || !pInput || !sInput) return;

  const result = normalizeGrammarInput(nInput.value, tInput.value, pInput.value, sInput.value, round.grammar);
  if (result.ok) {
    state.answered = true;
    Sfx.correct();
    state.combo++;
    state.score += 100 + state.combo * 20;
    renderHud();
    Demo.queueAfter(700, advanceStep);
  } else {
    const msg = result.issues.map((i) => "<b>" + i.field + ":</b> " + i.msg).join("<br>");
    const answerHtml = formatGrammarAnswer(round.grammar);
    state.mistakes++;
    state.combo = 0;
    Sfx.wrong();
    renderHud();
    showTeach("✕ CFG NOT MATCHED", answerHtml, msg);
    state.feedbackTimeout = setTimeout(() => {
      state.feedbackTimeout = null;
      hideTeach();
      state.answered = false;
      advanceStep();
    }, 1400);
}
}

function answerValid(answer) {
  if (state.answered) return;
  state.answered = true;
  const step = state.steps[state.step];
  const fb = $("validityFeedback");
  if (answer === step.ok) {
    fb.textContent = "✓ CORRECT";
    fb.className = "practice-feedback ok";
    onCorrect();
  } else {
    fb.textContent = "✕ WRONG";
    fb.className = "practice-feedback no";
    onWrong(step.why, answer ? "The string is <b>INVALID</b>" : "The string is <b>VALID</b>");
  }
}

/* ---------------- Parse tree phase ---------------- */
function startTreePhase() {
  state.tree = node(state.round.derivations[0].from, []);
  state.treeExpansions = 0;
  state.selected = null;
  state.answered = false;
  renderTree();
}

/* ---------------- Derivation phase (typed step by step) ---------------- */
function startDerivPhase() {
  state.chain = [state.round.derivations[0].from];
  state.answered = false;
  renderDeriv();
}

function renderDeriv() {
  const round = state.round;
  const stage = $("gameStage");
  stage.innerHTML = "";

  const q = el("div", "stage-q", "STEP " + state.chain.length + " / ?");
  const top = el("div", "stage-top");
  top.appendChild(q);
  stage.appendChild(top);

  // Chain display
  const chainDiv = el("div", "deriv-chain");
  chainDiv.innerHTML = state.chain.map((f, i) =>
    '<span class="deriv-form">' + escapeHtml(f) + '</span>' + (i < state.chain.length - 1 ? '<span class="deriv-arrow">⇒</span>' : '')
  ).join("");
  stage.appendChild(chainDiv);

  const prompt = el("div", "stage-prompt", "");
  prompt.innerHTML = 'Derive <b>' + round.target + '</b> step by step. Type the next sentential form and submit.';
  stage.appendChild(prompt);

  const inputRow = el("div", "deriv-input-row");
  const input = el("input", "deriv-input");
  input.type = "text";
  input.placeholder = "e.g., aSb or aSb ε for empty";
  input.autocomplete = "off";
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") submitDerivStep(); });
  const submit = el("button", "btn-primary", "✓ SUBMIT");
  submit.addEventListener("click", submitDerivStep);
  inputRow.appendChild(input);
  inputRow.appendChild(submit);
  stage.appendChild(inputRow);

  // Helper buttons for ε and →
  const helperRow = el("div", "deriv-helpers");
  const epsBtn = el("button", "ins-btn", "ε (empty)");
  epsBtn.addEventListener("click", () => { input.value += "ε"; input.focus(); });
  helperRow.appendChild(epsBtn);
  stage.appendChild(helperRow);

  input.focus();
}

function submitDerivStep() {
  if (state.answered) return;
  const round = state.round;
  const input = $("gameStage").querySelector(".deriv-input");
  if (!input) return;
  const typed = input.value.trim();
  if (!typed) return;

  // Normalize ε input
  const normalized = typed.replace(/^(eps|epsilon|e|lambda|λ)$/i, "ε");

  const check = checkDerivStep(state.chain[state.chain.length - 1], normalized, round);
  if (!check.ok) {
    Sfx.wrong();
    showTeach("✕ INCORRECT", check.answerHtml, check.reason);
    return;
  }

  // Valid step
  state.chain.push(normalized);
  Sfx.correct();
  state.combo++;
  state.score += 100 + state.combo * 20;
  renderHud();

  if (normalized === round.target) {
    // Target reached - success!
    state.answered = true;
    Demo.queueAfter(1100, advanceStep);
    // Show the completed chain briefly
    const stage = $("gameStage");
    stage.innerHTML = "";
    stage.appendChild(el("div", "stage-prompt", "✓ Derivation complete! " + state.chain.map((f) => escapeHtml(f)).join(" ⇒ ") + " ⇒ " + round.target));
  } else {
    // Continue with next step
    renderDeriv();
  }
}

function renderTree() {
  const round = state.round;
  const g = GRAMMARS[round.grammar];
  const stage = $("gameStage");
  stage.innerHTML = "";
  const q = el("div", "stage-q", "EXPANSIONS " + state.treeExpansions + "/" + round.treePlan.length);
  const top = el("div", "stage-top");
  top.appendChild(q);
  stage.appendChild(top);

  const prompt = el("div", "stage-prompt", "");
  prompt.innerHTML = 'Build the parse tree of <b>' + round.target + '</b> — click a glowing non-terminal, then pick a rule to expand it.' +
    (round.grammar === "amb" ? ' <span style="color:var(--dim)">Two different trees are correct — build either one.</span>' : "");
  stage.appendChild(prompt);

  const wrap = el("div", "tree-wrap");
  const iv = buildInteractiveTree(state.tree, onTreeNodeClick);
  if (state.selected) {
    iv.map.forEach((m) => { if (m.node === state.selected) m.group.classList.add("selected"); });
  }
  wrap.appendChild(iv.svg);
  stage.appendChild(wrap);

  const bar = el("div", "rule-set");
  bar.id = "expandBar";
  bar.style.minHeight = "46px";
  bar.appendChild(el("span", "stage-sub", state.selected ? "Expand " + state.selected.label + ":" : "Click a non-terminal in the tree to expand it…"));
  if (state.selected) {
    (g.byLabel[state.selected.label] || []).forEach((rule) => {
      const c = el("button", "rule-chip", rule);
      c.addEventListener("click", () => expandSelected(rule));
      bar.appendChild(c);
    });
  }
  stage.appendChild(bar);

  const btnRow = el("div", "practice-actions");
  const check = el("button", "btn-primary", "✓ CHECK TREE");
  const reset = el("button", "btn-ghost", "↻ RESET");
  check.addEventListener("click", checkTree);
  reset.addEventListener("click", () => { startTreePhase(); });
  btnRow.appendChild(check);
  btnRow.appendChild(reset);
  stage.appendChild(btnRow);
}

function onTreeNodeClick(n) {
  if (state.answered || n.kind !== "non" || (n.children && n.children.length > 0)) return;
  state.selected = n;
  renderTree();
}

function expandSelected(rule) {
  if (!state.selected) return;
  const lbl = state.selected.label;
  const children = l2Expansion(state.round.grammar, rule);
  state.selected.children = children;
  state.selected.kind = "non";
  state.treeExpansions++;
  state.selected = null;
  Sfx.click();
  renderTree();
}

function checkTree() {
  const round = state.round;
  if (state.answered) return;
  if (!treeAllExpanded(state.tree)) {
    Sfx.wrong();
    showTeach("NOT DONE YET", "There are still non-terminals to expand",
      "Expand every non-terminal until only terminals remain as leaves. (ε counts as a leaf too.)", "");
    if (Demo.active) {
      // demo mode: retry the tree instead of deadlocking on the teach overlay
      Demo.queueAfter(700, () => { hideTeach(); startTreePhase(); });
    }
    return;
  }
  const got = treeLeafString(state.tree);
  if (got === round.target) {
    state.answered = true;
    state.step++;
    state.combo++;
    state.score += 100 + state.combo * 20;
    Sfx.correct();
    renderHud();
    $("gameStage").innerHTML = "";
    $("gameStage").appendChild(el("div", "stage-prompt", "✓ The leaves read " + round.target + " — beautiful tree!"));
    Demo.queueAfter(1100, advanceStep);
  } else {
    onWrong("Your tree's leaves read <b>" + escapeHtml(got) + "</b>, but the target is <b>" + round.target + "</b>. Check where you placed your symbols — the tree restarts so you can try again.",
      round.treeCorrect);
  }
}

/* ---------------- Derivation validators (pure) ---------------- */

function canReachTarget(form, grammarKey, target, maxDepth) {
  maxDepth = maxDepth || 12;
  const g = GRAMMARS[grammarKey];
  const seen = new Set();
  const queue = [{ form: form, depth: 0 }];
  seen.add(form);
  while (queue.length) {
    const cur = queue.shift();
    if (cur.depth >= maxDepth) continue;
    if (cur.form === target) return true;
    const rules = Object.keys(g.expand);
    for (const r of rules) {
      const next = applyRule(cur.form, r);
      if (next === null || seen.has(next)) continue;
      seen.add(next);
      if (next === "" || !/[A-Z]/.test(next)) {
        if (next === target) return true;
      } else {
        queue.push({ form: next, depth: cur.depth + 1 });
      }
    }
  }
  return false;
}

function checkDerivStep(currentForm, typed, round) {
  const g = GRAMMARS[round.grammar];
  // Check if typed is a valid one-step application of some rule to currentForm
  let validStep = false;
  for (const r of Object.keys(g.expand)) {
    const next = applyRule(currentForm, r);
    if (next === typed) { validStep = true; break; }
  }
  if (!validStep) {
    return {
      ok: false,
      reason: "That is not a valid one-step derivation from <b>" + escapeHtml(currentForm) + "</b>.",
      answerHtml: "Valid next forms: " + Object.keys(GRAMMARS[round.grammar].expand).map((r) => {
        const n = applyRule(state.chain[state.chain.length - 1], r);
        return n ? escapeHtml(n) : "—";
      }).filter((x) => x !== "—").join(", ")
    };
  }

  // Check if the typed form can still reach the target
  if (!canReachTarget(typed, round.grammar, round.target)) {
    return {
      ok: false,
      reason: "Valid step, but from <b>" + escapeHtml(typed) + "</b> you can no longer reach <b>" + round.target + "</b>.",
      answerHtml: "Try a different rule that keeps you on a path to <b>" + round.target + "</b>."
    };
  }

  // If typed equals target, that's the final success (handled by caller)
  return { ok: true };
}

/* ---------------- Practice mode ---------------- */
function genPracticeString() {
  const items = ["apple", "book", "pen"];
  const n = 1 + Math.floor(Math.random() * 5);
  const valid = [];
  for (let i = 0; i < n; i++) valid.push(pick(items));
  const base = valid.join(",");
  const roll = Math.random();
  if (roll < 0.45) {
    // invalid: double comma
    const p = 1 + Math.floor(Math.random() * (valid.length - 1));
    return { s: valid.slice(0, p).join(",") + ",," + valid.slice(p).join(","), ok: false, why: "Double comma — an item must sit between the commas." };
  } else if (roll < 0.65) {
    return { s: base + ",", ok: false, why: "Trailing comma — nothing may follow the last comma." };
  } else if (roll < 0.8) {
    return { s: "," + base, ok: false, why: "Leading comma — a list must start with an item (S → I)." };
  } else if (roll < 0.92) {
    return { s: valid[0] + pick(["orange", "Apple", "appl", "book pen"]), ok: false, why: "Not built from the terminals {apple, book, pen} and the comma separator." };
  }
  return { s: base, ok: true, why: "Valid — one or more items from {apple, book, pen}, joined by single commas." };
}

function startPractice() {
  state.practice = { score: 0, round: 0, correct: 0, streak: 0, last: null };
  showScreen("screenPractice");
  nextPracticeString();
}

function nextPracticeString() {
  state.practice.round++;
  const item = genPracticeString();
  state.practice.cur = item;
  $("practiceString").textContent = item.s;
  $("practiceRound").textContent = state.practice.round;
  const fb = $("practiceFeedback");
  fb.textContent = "";
  fb.className = "practice-feedback";
  $("practiceStreak").textContent = "STREAK " + state.practice.streak;
  $("practiceScore").textContent = state.practice.score;
  $("practiceAcc").textContent = Math.round((state.practice.correct / (state.practice.round - 1 || 1)) * 100) + "%";
}

function answerPractice(answer) {
  const item = state.practice.cur;
  if (!item) return;
  state.practice.cur = null;
  const fb = $("practiceFeedback");
  if (answer === item.ok) {
    state.practice.correct++;
    state.practice.streak++;
    state.practice.score += 10 + state.practice.streak * 2;
    Sfx.correct();
    fb.textContent = "✓ " + item.why;
    fb.className = "practice-feedback ok";
  } else {
    state.practice.streak = 0;
    Sfx.wrong();
    fb.textContent = "✕ " + item.why;
    fb.className = "practice-feedback no";
  }
  $("practiceStreak").textContent = "STREAK " + state.practice.streak;
  $("practiceScore").textContent = state.practice.score;
  $("practiceAcc").textContent = Math.round((state.practice.correct / state.practice.round) * 100) + "%";
  setTimeout(nextPracticeString, 900);
}

/* ---------------- Cheat sheet ---------------- */
function showCheat() {
  const body = $("cheatBody");
  body.innerHTML = "";
  const defs = [
    {
      h: "CONTEXT-FREE GRAMMAR — THE 4-TUPLE G = (V, T, P, S)",
      p: "V — non-terminals: structure symbols (S, I, E, A…)<br>T — terminals: symbols in final strings (a, b, apple, comma…)<br>P — production rules: replacements like S → aSb<br>S — the start symbol: where every derivation begins<br>A string is in the language L(G) iff it can be derived from S using only rules from P.",
    },
    {
      h: "DERIVATIONS",
      p: "⇒ means “derives in one step” — replace ONE non-terminal using a rule.<br>⇒* means “derives in zero or more steps”.<br>Leftmost derivation: always expand the leftmost non-terminal (the standard convention).<br>Example: S ⇒ aSb ⇒ aaSbb ⇒ aabb (the string a²b²).",
    },
    {
      h: "PARSE TREES",
      p: "A parse tree records a derivation:<br>root = the start symbol, internal nodes = non-terminals, leaves = terminals.<br>Leaves read left to right = the yield: the generated string.<br>Two different trees for one string = ambiguity.",
    },
    {
      h: "RECURSION & AMBIGUITY",
      p: "Recursion: a rule whose right side contains its own left side (S → aSb).<br>Base case: stops the recursion (S → ε).<br>Ambiguous: some string has ≥ 2 parse trees — bad for compilers.<br>Example: E → E+E | E*E | id gives id+id*id two trees.<br>Note: aⁿbⁿcⁿ (for all n) is NOT context-free — no CFG can generate it.",
    },
    {
      h: "THE GAME'S GRAMMARS",
      p: ["abn", "list", "abc", "amb"].map((k) => {
        const g = GRAMMARS[k];
        return "<b>" + g.name + "</b>: " + g.formal + "<br><i>" + g.rules.join(" &nbsp;·&nbsp; ") + "</i>";
      }).join("<br><br>"),
    },
  ];
  defs.forEach((d) => {
    const b = el("div", "cheat-block");
    const h = el("h4", "", d.h);
    const p = el("p", "", "");
    p.innerHTML = d.p;
    b.appendChild(h);
    b.appendChild(p);
    body.appendChild(b);
  });
  $("overlayCheat").hidden = false;
}

/* ---------------- Difficulty select ---------------- */
function renderDifficultySelect() {
  const grid = $("difficultyGrid");
  grid.innerHTML = "";
  DIFFICULTIES.forEach((d) => {
    const locked = !Store.unlock(d.id);
    const card = el("div", "glass level-card" + (locked ? " locked" : ""));
    card.appendChild(el("span", "level-lock", locked ? "🔒" : ""));
    card.appendChild(el("span", "level-num", d.key.toUpperCase()));
    card.appendChild(el("div", "level-icon", d.icon));
    card.appendChild(el("h3", "level-name", d.name));
    card.appendChild(el("p", "level-desc", d.desc));
    const stars = el("div", "level-stars", "");
    stars.textContent = locked ? "☆☆☆" : "★".repeat(Store.starsOf(d.id)) + "☆".repeat(3 - Store.starsOf(d.id));
    card.appendChild(stars);
    card.addEventListener("click", () => {
      if (locked) {
        Sfx.wrong();
        showTeach("LOCKED", "Clear " + DIFFICULTIES[d.id - 2].key.toUpperCase() + " first",
          "Difficulties unlock in order — easy before medium, medium before hard.", "");
        return;
      }
      Sfx.click();
      startDifficulty(d.id);
    });
    grid.appendChild(card);
  });
  $("totalStars").textContent = "★ " + Store.totalStars() + "/9";
  const pc = $("practiceCard");
  if (Store.practiceOpen()) {
    pc.classList.add("unlocked");
    $("btnPractice").disabled = false;
  } else {
    pc.classList.remove("unlocked");
    $("btnPractice").disabled = true;
    $("btnPractice").textContent = "🔒 CLEAR EASY";
  }
}

/* ---------------- Demo mode ---------------- */
const Demo = {
  active: false,
  speed: 1,
  paused: false,
  queue: [],
  elapsed: 0,
  tickId: null,
  diffCursor: 1,
  bar: null,

  start() {
    this.active = true;
    this.diffCursor = 1;
    this.speed = 1;
    this.paused = false;
    this.queue = [];
    this.elapsed = 0;
    if (!this.tickId) {
      this.tickId = setInterval(() => { this.tick(); }, 200);
    }
    this.buildBar();
    Store.load();
    showScreen("screenGame");
    startDifficulty(1);
  },

  buildBar() {
    if (this.bar) this.bar.remove();
    const bar = el("div", "glass demo-bar");
    bar.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:60;display:flex;gap:8px;align-items:center;padding:10px 16px;";
    const tag = el("span", "stage-q", "▶ DEMO MODE");
    tag.style.color = "var(--cyan)";
    const pause = el("button", "glass-btn", "⏸");
    const s1 = el("button", "glass-btn", "0.5×");
    const s2 = el("button", "glass-btn", "1×");
    const s3 = el("button", "glass-btn", "2×");
    const stop = el("button", "glass-btn", "✕ STOP");
    pause.addEventListener("click", () => {
      this.paused = !this.paused;
      pause.textContent = this.paused ? "▶" : "⏸";
      Sfx.click();
    });
    [s1, s2, s3].forEach((b, i) => {
      b.addEventListener("click", () => {
        this.speed = [0.5, 1, 2][i];
        [s1, s2, s3].forEach((x, j) => x.style.borderColor = j === i ? "var(--cyan)" : "");
        Sfx.click();
      });
    });
    s2.style.borderColor = "var(--cyan)";
    stop.addEventListener("click", () => this.stop());
    [pause, s1, s2, s3, stop].forEach((b) => bar.appendChild(b));
    bar.appendChild(tag);
    document.body.appendChild(bar);
    this.bar = bar;
  },

  stop() {
    this.active = false;
    this.queue = [];
    if (this.tickId) { clearInterval(this.tickId); this.tickId = null; }
    if (this.bar) { this.bar.remove(); this.bar = null; }
    $("overlayWin").hidden = true;
    $("overlayLose").hidden = true;
    hideTeach();
    showScreen("screenTitle");
  },

  queueAfter(ms, fn) {
    if (this.active) {
      // demo mode: virtual clock, respects speed & pause
      this.queue.push({ at: this.elapsed + ms * this.speed, fn: fn });
    } else {
      // normal play: real timer
      setTimeout(fn, ms);
    }
  },

  tick() {
    if (this.paused || !this.active) return;
    this.elapsed += 200 * this.speed;
    const due = this.queue.filter((q) => q.at <= this.elapsed);
    this.queue = this.queue.filter((q) => q.at > this.elapsed);
    due.forEach((q) => q.fn());
  },

  nextDifficulty() {
    if (this.diffCursor >= 3) {
      this.stop();
      return;
    }
    this.diffCursor++;
    startDifficulty(this.diffCursor);
  },

  /* bot answerers, scheduled when a step renders */
  botAnswer() {
    if (!this.active) return;
    const step = state.steps[state.step];
    const delay = 1300;
    if (!step) return;

    if (step.type === "given") {
      // Phase 0: just click CONTINUE
      this.queueAfter(delay, () => {
        if (state.answered) return;
        const btn = $("gameStage").querySelector(".btn-primary");
        btn && btn.click();
      });
    } else if (step.type === "gram") {
      // Phase 1: fill CFG inputs with canonical values
      const round = state.round;
      const g = GRAMMARS[round.grammar];
      this.queueAfter(delay, () => {
        if (state.answered) return;
        const nInput = $("gameStage").querySelector('[data-field="N"]');
        const tInput = $("gameStage").querySelector('[data-field="T"]');
        const pInput = $("gameStage").querySelector('[data-field="P"]');
        const sInput = $("gameStage").querySelector('[data-field="S"]');
        if (!nInput || !tInput || !pInput || !sInput) return;

        // Build canonical strings
        const nSet = new Set();
        g.rules.forEach((r) => {
          const lhs = r.split(" → ")[0];
          nSet.add(lhs);
          const rhs = r.split(" → ")[1] || "";
          rhs.split(/\s+/).forEach((t) => {
            if (t && /^[A-Z]$/.test(t)) nSet.add(t);
          });
        });
        nInput.value = "{" + Array.from(nSet).sort().join(",") + "}";

        const tSet = new Set();
        g.rules.forEach((r) => {
          const rhs = r.split(" → ")[1] || "";
          rhs.split(/\s+/).forEach((t) => {
            if (t && !/^[A-Z]$/.test(t) && t !== "ε") tSet.add(t);
          });
        });
        tInput.value = "{" + Array.from(tSet).sort().join(",") + "}";

        pInput.value = "{" + g.rules.join(", ") + "}";
        sInput.value = g.rules[0].split(" → ")[0].trim();

        // Click CHECK
        this.queueAfter(400, () => {
          const check = $("gameStage").querySelector(".btn-primary");
          check && check.click();
        });
      });
    } else if (step.type === "deriv") {
      // Phase 2: type the next canonical derivation step
      // Use the canonical derivation chain from round.derivations
      const round = state.round;
      const currentForm = state.chain[state.chain.length - 1];
      // Find the canonical next form
      let nextForm = null;
      for (const d of round.derivations) {
        if (d.from === currentForm) { nextForm = d.to; break; }
      }
      if (!nextForm) return; // shouldn't happen

      this.queueAfter(delay, () => {
        if (state.answered) return;
        const input = $("gameStage").querySelector(".deriv-input");
        if (!input) return;
        input.value = nextForm;
        input.focus();
        // Click SUBMIT
        const submit = $("gameStage").querySelector(".btn-primary");
        submit && submit.click();
      });
    }
  },

  scheduleTreeBot() {
    // expand pre-order, following the canonical plan for the current round
    const plan = state.round ? state.round.treePlan : [];
    this.queueAfter(1200, () => {
      this.runTreePlan(plan, 0);
    });
  },

  runTreePlan(plan, i) {
    if (!this.active || i >= plan.length) {
      if (this.active) {
        this.queueAfter(500, () => {
          const check = $("gameStage").querySelector(".btn-primary");
          check && check.click();
        });
      }
      return;
    }
    const p = plan[i];
    const lbl = p[0];
    const rule = p[1];
    const stage = $("gameStage");
    const groups = stage.querySelectorAll(".t-node.expandable");
    let clicked = false;
    groups.forEach((g) => {
      if (clicked) return;
      const t = g.querySelector("text");
      if (t && t.textContent === lbl) { g.click(); clicked = true; }
    });
    this.queueAfter(600, () => {
      if (!this.active) return;
      const chips = $("gameStage").querySelectorAll("#expandBar .rule-chip");
      let hit = null;
      chips.forEach((c) => { if (c.textContent === rule) hit = c; });
      if (hit) hit.click();
      this.queueAfter(600, () => this.runTreePlan(plan, i + 1));
    });
  },
};

/* ---------------- Init ---------------- */
function init() {
  Store.load();
  renderDifficultySelect();

  $("btnStart").addEventListener("click", () => { Sfx.ensure(); Sfx.click(); showScreen("screenSelect"); renderDifficultySelect(); });
  $("btnDemoStart").addEventListener("click", () => { Sfx.ensure(); Demo.start(); });
  $("btnDemo").addEventListener("click", () => { Sfx.ensure(); Demo.start(); });
  $("btnBackSelect").addEventListener("click", () => { Sfx.click(); showScreen("screenTitle"); });
  $("btnQuit").addEventListener("click", () => {
    clearTimer();
    showScreen("screenSelect");
    renderDifficultySelect();
  });
  $("btnHint").addEventListener("click", useHint);
  $("btnSkip").addEventListener("click", skipQuestion);
  $("btnHintClose").addEventListener("click", () => { $("overlayHint").hidden = true; });
  $("btnTeachNext").addEventListener("click", () => {
    hideTeach();
    if (!Demo.active) {
      if (state.phase === 1 || state.phase === 2 || state.phase === 3) {
        advanceStep();
      } else {
        advanceStep();
      }
    }
  });
  $("btnCheat").addEventListener("click", () => { Sfx.click(); showCheat(); });
  $("btnCheatClose").addEventListener("click", () => { $("overlayCheat").hidden = true; });
  $("btnSound").addEventListener("click", () => {
    Sfx.ensure();
    Sfx.enabled = !Sfx.enabled;
    $("btnSound").textContent = Sfx.enabled ? "♪" : "♪̶";
  });
  $("btnPractice").addEventListener("click", () => { Sfx.click(); startPractice(); });
  $("btnBackPractice").addEventListener("click", () => { Sfx.click(); showScreen("screenSelect"); });
  $("btnValid").addEventListener("click", () => answerPractice(true));
  $("btnInvalid").addEventListener("click", () => answerPractice(false));
  $("btnWinReplay").addEventListener("click", () => { $("overlayWin").hidden = true; startDifficulty(state.difficulty); });
  $("btnWinNext").addEventListener("click", () => {
    $("overlayWin").hidden = true;
    if (state.difficulty < 3) startDifficulty(state.difficulty + 1);
    else { showScreen("screenSelect"); renderDifficultySelect(); }
  });
  $("btnLoseRetry").addEventListener("click", () => { $("overlayLose").hidden = true; startDifficulty(state.difficulty); });
  $("btnLoseSelect").addEventListener("click", () => { $("overlayLose").hidden = true; showScreen("screenSelect"); renderDifficultySelect(); });

  // phase chip click handlers
  document.querySelectorAll("#phaseChips .phase-chip").forEach((c) => {
    c.addEventListener("click", () => {
      const p = parseInt(c.getAttribute("data-phase"), 10);
      if (p >= 0 && p <= 3 && !c.classList.contains("done")) {
        enterPhase(p);
      }
    });
  });

  // audio unlock on first gesture
  document.addEventListener("pointerdown", () => Sfx.ensure(), { once: false });

  // hook demo bot into phase rendering (wrap, not replace, the originals)
  const _renderStep = renderStep;
  const _startTreePhase = startTreePhase;
  renderStep = function () {
    _renderStep();
    if (Demo.active) Demo.botAnswer();
  };
  startTreePhase = function () {
    _startTreePhase();
    if (Demo.active) Demo.scheduleTreeBot();
  };
}
 
/* Guard: run init only in the browser (allows node --check + logic tests) */
if (typeof document !== "undefined" && typeof window !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
}

/* ---------------- Exports for testing ---------------- */

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    state: state,
    Store: Store,
    Demo: Demo,
    treeLayout: treeLayout,
    treeLeafString: treeLeafString,
    treeAllExpanded: treeAllExpanded,
    node: node,
    l2Expansion: l2Expansion,
    genPracticeString: genPracticeString,
    DIFFICULTIES: DIFFICULTIES,
    GRAMMARS: GRAMMARS,
    PHASES: PHASES,
    normalizeGrammarInput: normalizeGrammarInput,
    checkDerivStep: checkDerivStep,
    canReachTarget: canReachTarget,
    formatGrammarAnswer: formatGrammarAnswer,
    checkGram: checkGram
  };
}
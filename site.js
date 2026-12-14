const $ = (s, r = document) => r.querySelector(s);
const t = (s) => (window.t ? window.t(s) : s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const SWATCHES = {
  brand: [
    ["mustard", "#E1AD01", "the light. primary actions, logo"],
    ["mustard-deep", "#B88C00", "accent on paper, shadows"],
    ["mustard-soft", "#F2C94C", "highlights, hover"],
    ["black", "#000000", "the stage"],
  ],
  screen: [
    ["screen", "#0D0E0F", "lcd, dark surfaces"],
    ["screen-2", "#16171A", "raised dark"],
    ["screen-3", "#222326", "keys, tracks"],
    ["screen-ink", "#ECEAE4", "text on dark"],
  ],
  paper: [
    ["paper", "#F3EFE4", "light surface"],
    ["paper-2", "#E7E1D2", "page, alt rows"],
    ["ink", "#111111", "text, frames"],
    ["ink-dim", "#6A645A", "secondary text"],
  ],
  signal: [
    ["signal-red", "#FF3B1F", "rec, live, danger"],
    ["signal-blue", "#2F6BD8", "info, knob 1"],
    ["signal-green", "#2FA35A", "ok, knob 2"],
    ["signal-lime", "#D4FF3A", "free, new"],
  ],
};

for (const el of $$("[data-swatches]")) {
  for (const [name, hex, use] of SWATCHES[el.dataset.swatches]) {
    const b = document.createElement("button");
    b.className = "swatch";
    b.innerHTML = `<div class="swatch__chip" style="background:${hex}"></div><div class="swatch__meta"><b>${name}</b>${hex}<br><span>${use}</span></div>`;
    b.addEventListener("click", () => {
      navigator.clipboard?.writeText(hex).catch(() => {});
      b.classList.add("is-copied");
      setTimeout(() => b.classList.remove("is-copied"), 1200);
    });
    el.append(b);
  }
}

const SEG_SHAPES = {
  a: "M9 2 L57 2 L46 13 L20 13 Z",
  b: "M59 5 L59 47 L53 52 L48 46 L48 15 Z",
  c: "M53 52 L59 56 L59 95 L48 85 L48 58 Z",
  d: "M9 98 L57 98 L46 87 L20 87 Z",
  e: "M13 52 L7 56 L7 95 L18 85 L18 58 Z",
  f: "M7 5 L7 47 L13 52 L18 46 L18 15 Z",
  g: "M14 50 L20 44 L46 44 L52 50 L46 56 L20 56 Z",
};
const DIGITS = {
  "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd",
  "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg", "-": "g", " ": "",
};

function seg(el, text) {
  let html = "";
  for (const ch of String(text)) {
    if (ch === ":") {
      html += `<svg viewBox="0 0 16 100"><circle class="on" cx="8" cy="32" r="5"/><circle class="on" cx="8" cy="68" r="5"/></svg>`;
    } else if (ch === ".") {
      html = html.replace(/<circle class="off dp"([^>]*)><\/svg>$/, `<circle class="on dp"$1></svg>`);
    } else {
      const on = DIGITS[ch] ?? "";
      const paths = Object.entries(SEG_SHAPES).map(([k, d]) => `<path class="${on.includes(k) ? "on" : "off"}" d="${d}"/>`).join("");
      html += `<svg viewBox="0 0 74 100">${paths}<circle class="off dp" cx="67" cy="93" r="6"/></svg>`;
    }
  }
  el.innerHTML = html;
}

for (const el of $$("[data-seg]")) seg(el, el.dataset.seg);

const clock = $("#clock");
const tick = () => {
  const d = new Date();
  seg(clock, `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`);
};
tick();
setInterval(tick, 10000);

for (const el of $$("[data-meter]")) {
  const n = +el.dataset.meter;
  const hot = +(el.dataset.hot ?? 99);
  el.innerHTML = Array.from({ length: 10 }, (_, i) => `<i class="${i < n ? (i >= hot ? "hot" : "on") : ""}"></i>`).join("");
}

for (const k of $$("[data-latch]")) {
  k.addEventListener("click", () => {
    const on = k.getAttribute("aria-pressed") !== "true";
    k.setAttribute("aria-pressed", on);
    $(".b-led", k)?.classList.toggle("is-on", on);
  });
}

for (const s of $$("[data-switch]")) {
  s.addEventListener("click", () => s.setAttribute("aria-checked", s.getAttribute("aria-checked") !== "true"));
}

for (const list of $$('[role="tablist"]')) {
  list.addEventListener("click", (e) => {
    const t = e.target.closest('[role="tab"]');
    if (!t) return;
    $$('[role="tab"]', list).forEach((x) => x.setAttribute("aria-selected", x === t));
  });
}

let bpm = 120;
const bpmEl = $("#bpm");
const showBpm = () => seg(bpmEl, bpm.toFixed(1).padStart(5, " "));

for (const knob of $$(".b-knob")) {
  const unit = knob.closest(".knob-unit");
  const out = unit && $(".v", unit);
  let v = parseFloat(getComputedStyle(knob).getPropertyValue("--v")) || 0;
  const render = () => {
    knob.style.setProperty("--v", v);
    if (knob.dataset.knob === "tempo") {
      bpm = Math.round(60 + v * 120);
      showBpm();
      if (out) out.textContent = `${bpm}`;
    } else if (out) {
      out.textContent = `${Math.round(v * 100)}%`;
    }
  };
  render();
  let startY = 0;
  let startV = 0;
  knob.addEventListener("pointerdown", (e) => {
    knob.setPointerCapture(e.pointerId);
    startY = e.clientY;
    startV = v;
  });
  knob.addEventListener("pointermove", (e) => {
    if (!knob.hasPointerCapture(e.pointerId)) return;
    v = Math.min(1, Math.max(0, startV + (startY - e.clientY) / (e.shiftKey ? 800 : 160)));
    render();
  });
  knob.addEventListener("wheel", (e) => {
    e.preventDefault();
    v = Math.min(1, Math.max(0, v - Math.sign(e.deltaY) * 0.04));
    render();
  }, { passive: false });
  knob.addEventListener("dblclick", () => { v = 0.5; render(); });
}

const PADS = [
  ["kick", "1"], ["snare", "2"], ["clap", "3"], ["hat", "4"],
  ["open hat", "Q"], ["tom", "W"], ["rim", "E"], ["crash", "R"],
];
const padBox = $("#pads");
let audio;
const blip = (i) => {
  try {
    audio ??= new AudioContext();
    const o = audio.createOscillator();
    const g = audio.createGain();
    const t = audio.currentTime;
    o.type = i % 4 === 3 ? "square" : "triangle";
    o.frequency.setValueAtTime(i === 0 ? 120 : 160 + i * 70, t);
    o.frequency.exponentialRampToValueAtTime(i === 0 ? 40 : 80 + i * 30, t + 0.15);
    g.gain.setValueAtTime(0.25, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    o.connect(g).connect(audio.destination);
    o.start(t);
    o.stop(t + 0.2);
  } catch {}
};
PADS.forEach(([name, key], i) => {
  const b = document.createElement("button");
  b.className = `b-key ${i < 4 ? "b-key--pad" : ""}`;
  b.innerHTML = `<span class="num">${String(i + 1).padStart(2, "0")}</span><small>${key}</small>${name}`;
  const hit = () => {
    blip(i);
    b.classList.add("is-hit");
    setTimeout(() => b.classList.remove("is-hit"), 110);
  };
  b.addEventListener("pointerdown", hit);
  b.dataset.key = key.toLowerCase();
  padBox.append(b);
});
document.addEventListener("keydown", (e) => {
  if (e.target.closest("input, textarea")) return;
  const pad = $(`#pads [data-key="${e.key.toLowerCase()}"]`);
  if (pad && !e.repeat) pad.dispatchEvent(new PointerEvent("pointerdown"));
});

let playing = null;
const play = $("#play");
play.addEventListener("click", () => {
  if (playing) {
    clearInterval(playing);
    playing = null;
    play.innerHTML = t("▶ play");
    return;
  }
  let step = 0;
  const pattern = [[0, 3], [3], [1, 3], [3], [0, 3], [0, 3], [1, 3], [3, 6]];
  const run = () => {
    for (const i of pattern[step % pattern.length]) $$("#pads .b-key")[i].dispatchEvent(new PointerEvent("pointerdown"));
    step++;
    clearInterval(playing);
    playing = setInterval(run, 60000 / bpm / 2);
  };
  play.innerHTML = "&#9632; " + t("stop");
  playing = setInterval(run, 0);
});

const toast = (msg) => {
  const t = document.createElement("div");
  t.className = "toast";
  t.innerHTML = `<span class="b-led is-on"></span>${msg}`;
  $("#toasts").append(t);
  setTimeout(() => t.remove(), 2400);
};
$("#toast-btn").addEventListener("click", () => toast(t("saved. good good good.")));

const wipe = $("#wipe");
$("#wipe-btn").addEventListener("click", () => {
  wipe.className = "b-wipe";
  void wipe.offsetWidth;
  wipe.classList.add("is-cover");
  setTimeout(() => {
    wipe.classList.add("is-reveal");
    setTimeout(() => (wipe.className = "b-wipe"), 520);
  }, 520);
});

$("#ease-btn").addEventListener("click", () => {
  for (const b of $$("[data-ease]")) b.classList.toggle("is-go");
});

const surface = $("#surface");
const setSurface = (paper) => {
  document.documentElement.toggleAttribute("data-surface", false);
  if (paper) document.documentElement.setAttribute("data-surface", "paper");
  surface.setAttribute("aria-checked", paper);
  $("#surface-label").textContent = t(paper ? "paper" : "screen");
  try { localStorage.setItem("bgsb-surface", paper ? "paper" : "screen"); } catch {}
};
surface.addEventListener("click", () => setSurface(surface.getAttribute("aria-checked") !== "true"));
let stored = null;
try { stored = localStorage.getItem("bgsb-surface"); } catch {}
setSurface(stored ? stored === "paper" : document.documentElement.getAttribute("data-surface") === "paper");
document.addEventListener("bgsb:lang", () => setSurface(surface.getAttribute("aria-checked") === "true"));

const TOKENS = [
  ["--mustard", "#E1AD01", "primary accent, logo"],
  ["--black", "#000000", "page background (screen)"],
  ["--screen", "#0D0E0F", "lcd and dark panels"],
  ["--screen-ink", "#ECEAE4", "text on dark"],
  ["--paper", "#F3EFE4", "light surface"],
  ["--ink", "#111111", "text and frames on paper"],
  ["--signal-red", "#FF3B1F", "record, live, destructive"],
  ["--signal-blue", "#2F6BD8", "info"],
  ["--signal-green", "#2FA35A", "success"],
  ["--signal-lime", "#D4FF3A", "free, new"],
  ["--font-mono", "Space Mono", "ui, body, logo"],
  ["--font-display", "Anton", "headlines, uppercase"],
  ["--font-sans", "Space Grotesk", "long text, headings"],
  ["--frame", "2px", "borders"],
  ["--r-key", "6px", "pressable controls"],
  ["--r-panel", "14px", "control groups"],
  ["--r-device", "22px", "device chassis"],
  ["--drop", "6px", "hard shadow offset"],
  ["--press", "3px", "key ledge height"],
  ["--dur-tap", "80ms", "press feedback"],
  ["--dur-ui", "180ms", "ui changes"],
  ["--dur-wipe", "450ms", "screen change"],
  ["--ease-out", "cubic-bezier(0.25, 1, 0.5, 1)", "default easing"],
];
$("#tokens tbody").innerHTML = TOKENS.map(([n, v, u]) =>
  `<tr><td>${n}</td><td>${v.startsWith("#") ? `<span class="chip" style="background:${v}"></span>` : ""}${v}</td><td>${u}</td></tr>`).join("");

const links = $$(".topbar nav a");
const spy = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    links.forEach((a) => a.classList.toggle("is-here", a.getAttribute("href") === `#${e.target.id}`));
  }
}, { rootMargin: "-40% 0px -55% 0px" });
$$("section[id]").forEach((s) => spy.observe(s));

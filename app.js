/* =====================================================================
   UI LOGIC (Member D)
   Talks to the logic only through the agreed functions in mock-logic.js.
   ===================================================================== */

const $ = (s) => document.querySelector(s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const speed = () => 1350 - Number($("#speed").value); // slider right = faster

let frames = [];
let recording = false;
let animating = false;
let servedCount = 0;
let custCounter = 0;

const heap = new MaxHeap((ev, arr) => {
  if (recording) frames.push({ ev, arr });
});

/* ---------- helpers ---------- */
const pad = (n) => "C" + String(n).padStart(3, "0");
const peekNextId = () => pad(custCounter + 1);   // shown in the form
const takeId = () => pad(++custCounter);         // used by random/demo
const waited = (c) => Math.floor((Date.now() - c.joinedAt) / 1000);
const fmt = (n) => Number(n).toFixed(1);
const esc = (s) => String(s).replace(/[&<>"']/g, (ch) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

function sortedQueue() {
  return heap.toArray().sort((x, y) => (heap.higher(x, y) ? -1 : 1));
}

function log(msg, kind = "") {
  const li = document.createElement("li");
  li.className = kind;
  const t = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  li.innerHTML = `<time>${t}</time> ${msg}`;
  $("#log").prepend(li);
}

function setCaption(text) { $("#opCaption").textContent = text; }

function setButtons(on) {
  ["#serveBtn", "#peekBtn", "#addRandom", "#loadDemo"].forEach((s) => ($(s).disabled = !on));
  $("#joinForm button[type=submit]").disabled = !on;
}

/* ---------- run a heap operation and replay its steps ---------- */
async function runOp(caption, fn) {
  if (animating) return null;
  frames = [];
  recording = true;
  const result = fn();
  recording = false;

  animating = true;
  setButtons(false);
  const stepText = {
    insert: "Insert at the end of the array",
    compare: "Compare with parent",
    swap: "Swap",
    remove: "Remove root (highest priority)",
    move: "Move last element to root, then sift down"
  };
  for (const f of frames) {
    const { ev, arr } = f;
    const hi = ev.j !== undefined ? [ev.i, ev.j] : [ev.i];
    setCaption(`${caption}: ${stepText[ev.type] || ev.type} [${hi.join(" ↔ ")}]`);
    drawTree(arr, hi, ev.type);
    await sleep(speed());
  }
  animating = false;
  setButtons(true);
  setCaption(caption + ": done.");
  renderAll();
  return result;
}

/* ---------- actions ---------- */
async function addToQueue(customer) {
  await runOp(`insert(${customer.name})`, () => heap.insert(customer));
  log(`<b>${esc(customer.name)}</b> joined as ${customer.category === "fan" ? "Fan Club" : "Regular"} (arrival #${customer.arrivalOrder})`);
}

async function serveNext() {
  if (animating) return;
  if (heap.size() === 0) { log("Queue is empty, nobody to serve.", "warn"); return; }
  const c = await runOp("extractMax()", () => heap.extractMax());
  if (!c) return;
  servedCount++;
  renderNowServing(c);
  renderStats();
  log(`Served <b>${esc(c.name)}</b> (eff. priority ${fmt(c.effPriority)}, waited ${waited(c)}s)`, "serve");
}

function peekTop() {
  if (animating) return;
  const c = heap.peek();
  if (!c) { log("peek(): queue is empty.", "warn"); return; }
  drawTree(heap.toArray(), [0], "peek");
  setCaption(`peek(): ${c.name} is at the root. O(1), nothing moves.`);
  log(`peek() → <b>${esc(c.name)}</b> is next`);
}

/* ---------- join form ---------- */
const form = $("#joinForm");
form.addEventListener("change", (e) => {
  if (e.target.name === "category") {
    const fan = e.target.value === "fan";
    $("#memberWrap").hidden = !fan;
    $("#memberId").required = fan;
  }
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = $("#name").value.trim();
  const id = $("#custId").value.trim();
  const category = form.category.value;
  const memberId = $("#memberId").value.trim().toUpperCase();

  if (!name || !id) return showVerify("error", "Please enter a name and a customer ID.");
  if (category === "fan" && !memberId) return showVerify("error", "Please enter your Fan Club membership ID.");
  if (heap.toArray().some((c) => c.id === id)) return showVerify("error", `Customer ID ${esc(id)} is already in the queue.`);

  if (id === peekNextId()) custCounter++;
  const { customer, verification } = registerCustomer(name, id, category, memberId);
  showVerification(category, memberId, verification);
  $("#name").value = "";
  $("#memberId").value = "";
  $("#custId").value = peekNextId();
  await addToQueue(customer);
});

function showVerify(type, html) {
  const box = $("#verifyMsg");
  box.className = "verify " + type;
  box.innerHTML = html;
}

function showVerification(category, memberId, v) {
  if (category !== "fan") return showVerify("info", "Joined as <b>Regular</b> (priority 1).");
  const steps = `Linear search: ${v.comparisons} comparison${v.comparisons > 1 ? "s" : ""}.`;
  if (v.valid) showVerify("ok", `✓ <b>${esc(memberId)}</b> verified. Fan Club priority 2.<br><small>${steps}</small>`);
  else if (v.found) showVerify("error", `✕ <b>${esc(memberId)}</b> is expired. Joined as Regular.<br><small>${steps}</small>`);
  else showVerify("error", `✕ <b>${esc(memberId)}</b> not found. Joined as Regular.<br><small>${steps}</small>`);
}

/* ---------- demo helpers ---------- */
const NAMES = ["Aisyah", "Sarvinoz", "Aniq", "Hanis", "Minji", "Jisoo", "Daniel", "Farah", "Hyunwoo", "Amir", "Yuna", "Irfan", "Sora", "Kai", "Nadia"];

async function addRandom() {
  const name = NAMES[Math.floor(Math.random() * NAMES.length)];
  const fan = Math.random() < 0.45;
  const rec = MEMBERSHIP_RECORDS[Math.floor(Math.random() * MEMBERSHIP_RECORDS.length)];
  const { customer, verification } = registerCustomer(name, takeId(), fan ? "fan" : "regular", fan ? rec.membershipId : null);
  showVerification(fan ? "fan" : "regular", rec.membershipId, verification);
  $("#custId").value = peekNextId();
  await addToQueue(customer);
}

// Shows a regular customer overtaking newer fan club members through aging.
async function loadDemo() {
  if (animating) return;
  const now = Date.now();
  const people = [
    ["Ben", "regular", null, 60],   // waited 60s → 1 + 60 × 0.02 = 2.2
    ["Chloe", "regular", null, 20], // waited 20s → 1.4
    ["Dara", "fan", "XO1001", 0],   // new fan    → 2.0
    ["Eunbi", "fan", "XO1002", 0],  // new fan    → 2.0
    ["Faiz", "regular", null, 0]    // new        → 1.0
  ];
  for (const [name, cat, mid, ago] of people) {
    const { customer } = registerCustomer(name, takeId(), cat, mid);
    customer.joinedAt = now - ago * 1000;
    recording = false;
    heap.insert(customer);
  }
  $("#custId").value = peekNextId();
  applyAging(heap.toArray(), now);
  heap.rebuild();
  renderAll();
  setCaption("Aging demo loaded: Ben (Regular) has waited 60s, so 1 + 60 × 0.02 = 2.2, which beats the new Fan Club members at 2.0.");
  log("Loaded aging demo: <b>Ben</b> (Regular, 60s wait) outranks new Fan Club members.", "aging");
}

/* ---------- rendering ---------- */
function renderAll() {
  renderStats();
  renderQueue();
  if (!animating) drawTree(heap.toArray(), [], "");
}

function renderStats() {
  const arr = heap.toArray();
  $("#statQueue").textContent = arr.length;
  $("#statFan").textContent = arr.filter((c) => c.category === "fan").length;
  $("#statReg").textContent = arr.filter((c) => c.category === "regular").length;
  $("#statServed").textContent = servedCount;
}

function renderQueue() {
  const list = $("#queueList");
  const q = sortedQueue();
  if (!q.length) {
    list.innerHTML = `<li class="empty">The waiting room is empty. Add a customer to begin.</li>`;
    return;
  }
  list.innerHTML = q.map((c, idx) => {
    const aged = c.effPriority > c.priority;
    const overtook = c.category === "regular" && c.effPriority >= 2;
    return `
      <li class="row ${c.category} ${idx === 0 ? "first" : ""}">
        <span class="pos">${idx + 1}</span>
        <span class="who"><b>${esc(c.name)}</b><small>${esc(c.id)} · arrival #${c.arrivalOrder}</small></span>
        <span class="badge ${c.category}">${c.category === "fan" ? "Fan Club" : "Regular"}</span>
        <span class="prio" title="base ${c.priority}${aged ? " + aging" : ""}">
          ${fmt(c.effPriority)}${overtook ? ' <em class="aged">aged ↑</em>' : ""}
        </span>
        <span class="wait">${waited(c)}s</span>
      </li>`;
  }).join("");
}

function renderNowServing(c) {
  $("#nowServing").className = "now-serving active " + c.category;
  $("#nowServing").innerHTML = `
    <p class="ns-label">Now serving</p>
    <p class="ns-name">${esc(c.name)} <span class="badge ${c.category}">${c.category === "fan" ? "Fan Club" : "Regular"}</span></p>
    <p class="ns-sub">${esc(c.id)} · waited ${waited(c)}s · effective priority ${fmt(c.effPriority)}. Proceeding to seat selection.</p>`;
}

function drawTree(arr, hi = [], type = "") {
  const svg = $("#tree");
  const n = arr.length;
  const W = 900;
  const levels = Math.max(1, Math.ceil(Math.log2(n + 1)));
  const H = levels * 88 + 20;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

  if (!n) {
    svg.setAttribute("viewBox", `0 0 ${W} 80`);
    svg.innerHTML = `<text x="${W / 2}" y="45" text-anchor="middle" class="t-empty">Heap is empty</text>`;
    renderArray(arr, hi);
    return;
  }

  const pos = (i) => {
    const lvl = Math.floor(Math.log2(i + 1));
    const idxInLvl = i - (2 ** lvl - 1);
    return { x: ((idxInLvl + 0.5) / 2 ** lvl) * W, y: 44 + lvl * 88 };
  };

  let edges = "", nodes = "";
  for (let i = 1; i < n; i++) {
    const a = pos(i), b = pos(Math.floor((i - 1) / 2));
    edges += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="edge"/>`;
  }
  for (let i = 0; i < n; i++) {
    const c = arr[i], p = pos(i);
    const isHi = hi.includes(i);
    const label = c.name.length > 8 ? c.name.slice(0, 7) + "…" : c.name;
    nodes += `
      <g class="node ${c.category} ${isHi ? "hi " + type : ""}">
        <text x="${p.x}" y="${p.y - 30}" class="t-idx">[${i}]</text>
        <circle cx="${p.x}" cy="${p.y}" r="24"/>
        <text x="${p.x}" y="${p.y + 5}" class="t-prio">${fmt(c.effPriority)}</text>
        <text x="${p.x}" y="${p.y + 42}" class="t-name">${esc(label)}</text>
      </g>`;
  }
  svg.innerHTML = edges + nodes;
  renderArray(arr, hi);
}

function renderArray(arr, hi) {
  $("#arrayView").innerHTML = arr.length
    ? arr.map((c, i) => `
        <div class="cell ${c.category} ${hi.includes(i) ? "hi" : ""}">
          <small>[${i}]</small><b>${esc(c.name.slice(0, 6))}</b><span>${fmt(c.effPriority)}</span>
        </div>`).join("")
    : `<div class="cell empty">[ ]</div>`;
}

/* ---------- timers: aging + auto-serve ---------- */
setInterval(() => {
  if (animating || heap.size() === 0) { renderQueue(); return; }
  if ($("#agingToggle").checked) {
    const before = heap.peek().id;
    applyAging(heap.toArray(), Date.now());
    heap.rebuild();
    const top = heap.peek();
    if (top.id !== before) log(`Aging re-ordered the heap: <b>${esc(top.name)}</b> moved to the front (eff. ${fmt(top.effPriority)})`, "aging");
  }
  renderAll();
}, 1000);

$("#agingToggle").addEventListener("change", (e) => {
  if (!e.target.checked) {
    heap.toArray().forEach((c) => (c.effPriority = c.priority));
    heap.rebuild();
    log("Priority aging OFF. Fixed priorities only (starvation possible).", "warn");
  } else {
    log("Priority aging ON.", "aging");
  }
  renderAll();
});

setInterval(() => {
  if ($("#autoServe").checked && !animating && heap.size()) serveNext();
}, 3500);

/* ---------- wire up ---------- */
$("#serveBtn").addEventListener("click", serveNext);
$("#peekBtn").addEventListener("click", peekTop);
$("#addRandom").addEventListener("click", addRandom);
$("#loadDemo").addEventListener("click", loadDemo);

$("#memberList").innerHTML = MEMBERSHIP_RECORDS
  .map((r) => `<li><code>${r.membershipId}</code> ${r.valid ? "valid" : "expired"}</li>`).join("");
$("#custId").value = peekNextId();
renderAll();

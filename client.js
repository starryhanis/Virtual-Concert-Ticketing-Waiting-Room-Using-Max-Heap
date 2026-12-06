/* UI logic (port of the team's app.js). Every algorithm runs in Python (server.py); this file only
   displays data, sends clicks, and replays the heap's recorded steps (heap.trace) as an animation. */
const $ = (s) => document.querySelector(s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const speed = () => 1350 - Number($("#speed").value);   // slider right = faster
let S = null, animating = false, listed = false;

const waited = (c) => Math.floor((Date.now() - c.joinedAt) / 1000);
const fmt = (n) => Number(n).toFixed(1);
const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
const setCaption = (t) => ($("#opCaption").textContent = t);

async function api(path, body) {
  const r = await fetch(path, body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return [r.ok, await r.json()];
}
async function load() { if (animating) return; [, S] = await api("/api/state"); renderAll(); }

function setButtons(on) {
  ["#serveBtn", "#peekBtn", "#addRandom", "#loadDemo"].forEach((s) => ($(s).disabled = !on));
  $("#joinForm button[type=submit]").disabled = !on;
}

/* ---------- send an action to Python, then replay the heap's steps on the "before" array ---------- */
const stepText = { insert: "Insert at the end of the array", swap: "Swap", remove: "Remove root (highest priority)",
                   move_last_to_root: "Move last element to root, then sift down" };

async function runOp(caption, path, body, onOk) {
  if (animating) return { error: "busy" };
  const [ok, d] = await api(path, body);
  if (!ok) return d;
  if (onOk) onOk(d);
  animating = true; setButtons(false);
  const a = d.before.slice();
  for (const e of d.trace) {
    let hi;
    if (e[0] === "insert") { a.push(d.customer); hi = [e[2]]; }
    else if (e[0] === "swap") { [a[e[1]], a[e[2]]] = [a[e[2]], a[e[1]]]; hi = [e[1], e[2]]; }
    else if (e[0] === "remove") hi = [0];
    else if (e[0] === "move_last_to_root") { a[0] = a.pop(); hi = [0]; }
    else continue;
    setCaption(`${caption}: ${stepText[e[0]]} [${hi.join(" ↔ ")}]`);
    drawTree(a, hi, e[0]);
    await sleep(speed());
  }
  animating = false; setButtons(true);
  setCaption(caption + ": done.");
  [, S] = await api("/api/state"); renderAll();
  return d;
}

/* ---------- actions ---------- */
async function doJoin(name, category, mid) {
  const d = await runOp(`insert(${name})`, "/api/join", { name, category, membershipId: mid },
    (r) => showVerification(category, mid, r.verification));
  if (d.error && d.error !== "busy") showVerify("error", esc(d.error));
}

async function serveNext() {
  if (animating) return;
  const d = await runOp("extractMax()", "/api/serve", {});
  if (d.error && d.error !== "busy") setCaption("Queue is empty, nobody to serve.");
}

async function peekTop() {
  if (animating) return;
  const [ok, d] = await api("/api/peek", {});
  if (!ok) { setCaption("peek(): queue is empty."); return; }
  drawTree(S.heap, [0], "peek");
  setCaption(`peek(): ${d.customer.name} is at the root. O(1), nothing moves.`);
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
  const name = $("#name").value.trim(), category = form.category.value, memberId = $("#memberId").value.trim().toUpperCase();
  if (!name) return showVerify("error", "Please enter your name.");
  if (category === "fan" && !memberId) return showVerify("error", "Please enter your Fan Club membership ID.");
  $("#name").value = ""; $("#memberId").value = "";
  await doJoin(name, category, memberId);
});

function showVerify(type, html) { const b = $("#verifyMsg"); b.className = "verify " + type; b.innerHTML = html; }
function showVerification(category, memberId, v) {
  if (category !== "fan" || !v) return showVerify("info", "Joined as <b>Regular</b> (priority 1).");
  const steps = `Linear search: ${v.comparisons} comparison${v.comparisons > 1 ? "s" : ""}.`;
  if (v.valid) showVerify("ok", `✓ <b>${esc(memberId)}</b> verified. Fan Club priority 2.<br><small>${steps}</small>`);
  else if (v.found) showVerify("error", `✕ <b>${esc(memberId)}</b> is expired. Joined as Regular.<br><small>${steps}</small>`);
  else showVerify("error", `✕ <b>${esc(memberId)}</b> not found. Joined as Regular.<br><small>${steps}</small>`);
}

/* ---------- demo helpers ---------- */
const NAMES = ["Aisyah", "Sarvinoz", "Aniq", "Hanis", "Minji", "Jisoo", "Daniel", "Farah", "Hyunwoo", "Amir", "Yuna", "Irfan", "Sora", "Kai", "Nadia"];
async function addRandom() {
  const fan = Math.random() < 0.45, rec = S.members[Math.floor(Math.random() * S.members.length)];
  await doJoin(NAMES[Math.floor(Math.random() * NAMES.length)], fan ? "fan" : "regular", fan ? rec.membershipId : "");
}
async function loadDemo() {
  if (animating) return;
  await api("/api/demo", {});
  await load();
  setCaption("Aging demo loaded: Ben (Regular) has waited 60s, so 1 + 60 × 0.02 = 2.2, which beats the new Fan Club members at 2.0.");
}

/* ---------- rendering ---------- */
function renderAll() {
  if (!S) return;
  const st = S.stats;
  $("#statQueue").textContent = st.queue; $("#statFan").textContent = st.fan;
  $("#statReg").textContent = st.regular; $("#statServed").textContent = st.served;
  $("#custId").value = S.nextId; $("#agingToggle").checked = S.aging;
  renderQueue(); renderNowServing();
  $("#log").innerHTML = S.log.slice().reverse().map((l) => `<li class="${l.cls}"><time>${l.t}</time> ${esc(l.msg)}</li>`).join("");
  if (!listed) { listed = true; $("#memberList").innerHTML = S.members.map((r) => `<li><code>${esc(r.membershipId)}</code> ${esc(r.status)}</li>`).join(""); }
  if (!animating) drawTree(S.heap, [], "");
}

function renderQueue() {
  const list = $("#queueList"), q = S.queue;
  if (!q.length) { list.innerHTML = `<li class="empty">The waiting room is empty. Add a customer to begin.</li>`; return; }
  list.innerHTML = q.map((c, idx) => {
    const aged = c.effPriority > c.priority, overtook = c.category === "regular" && c.effPriority >= 2;
    return `<li class="row ${c.category} ${idx === 0 ? "first" : ""}">
      <span class="pos">${idx + 1}</span>
      <span class="who"><b>${esc(c.name)}</b><small>${esc(c.id)} · arrival #${c.arrivalOrder}</small></span>
      <span class="badge ${c.category}">${c.category === "fan" ? "Fan Club" : "Regular"}</span>
      <span class="prio" title="base ${c.priority}${aged ? " + aging" : ""}">${fmt(c.effPriority)}${overtook ? ' <em class="aged">aged ↑</em>' : ""}</span>
      <span class="wait">${waited(c)}s</span></li>`;
  }).join("");
}

function renderNowServing() {
  const c = S.nowServing, box = $("#nowServing");
  if (!c) return;
  box.className = "now-serving active " + c.category;
  box.innerHTML = `<p class="ns-label">Now serving</p>
    <p class="ns-name">${esc(c.name)} <span class="badge ${c.category}">${c.category === "fan" ? "Fan Club" : "Regular"}</span></p>
    <p class="ns-sub">${esc(c.id)} · arrival #${c.arrivalOrder} · effective priority ${fmt(c.effPriority)}. Proceeding to seat selection.</p>`;
}

function drawTree(arr, hi = [], type = "") {            // layout only: node i hangs under node (i-1)/2
  const svg = $("#tree"), n = arr.length, W = 900;
  if (!n) {
    svg.setAttribute("viewBox", `0 0 ${W} 80`);
    svg.innerHTML = `<text x="${W / 2}" y="45" text-anchor="middle" class="t-empty">Heap is empty</text>`;
    renderArray(arr, hi); return;
  }
  svg.setAttribute("viewBox", `0 0 ${W} ${Math.max(1, Math.ceil(Math.log2(n + 1))) * 88 + 20}`);
  const pos = (i) => { const lvl = Math.floor(Math.log2(i + 1)); return { x: ((i - (2 ** lvl - 1) + 0.5) / 2 ** lvl) * W, y: 44 + lvl * 88 }; };
  let edges = "", nodes = "";
  for (let i = 1; i < n; i++) { const a = pos(i), b = pos(Math.floor((i - 1) / 2)); edges += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="edge"/>`; }
  for (let i = 0; i < n; i++) {
    const c = arr[i], p = pos(i), label = c.name.length > 8 ? c.name.slice(0, 7) + "…" : c.name;
    nodes += `<g class="node ${c.category} ${hi.includes(i) ? "hi " + type : ""}">
      <text x="${p.x}" y="${p.y - 30}" class="t-idx">[${i}]</text><circle cx="${p.x}" cy="${p.y}" r="24"/>
      <text x="${p.x}" y="${p.y + 5}" class="t-prio">${fmt(c.effPriority)}</text>
      <text x="${p.x}" y="${p.y + 42}" class="t-name">${esc(label)}</text></g>`;
  }
  svg.innerHTML = edges + nodes;
  renderArray(arr, hi);
}

function renderArray(arr, hi) {
  $("#arrayView").innerHTML = arr.length
    ? arr.map((c, i) => `<div class="cell ${c.category} ${hi.includes(i) ? "hi" : ""}"><small>[${i}]</small><b>${esc(c.name.slice(0, 6))}</b><span>${fmt(c.effPriority)}</span></div>`).join("")
    : `<div class="cell empty">[ ]</div>`;
}

/* ---------- timers and wiring ---------- */
setInterval(load, 1000);                                 // server applies aging; we just redraw
setInterval(() => { if ($("#autoServe").checked && !animating && S && S.stats.queue) serveNext(); }, 3500);
$("#agingToggle").addEventListener("change", async (e) => { await api("/api/aging", { enabled: e.target.checked }); load(); });
$("#serveBtn").addEventListener("click", serveNext);
$("#peekBtn").addEventListener("click", peekTop);
$("#addRandom").addEventListener("click", addRandom);
$("#loadDemo").addEventListener("click", loadDemo);
load();
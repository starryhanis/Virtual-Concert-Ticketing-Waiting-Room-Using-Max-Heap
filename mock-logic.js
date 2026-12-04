/* =====================================================================
   MOCK LOGIC (stand-in until A, B and C finish their parts)
   Keep these names when you swap in the real code:
     Member A: class MaxHeap { insert, extractMax, peek, size, toArray, rebuild, higher }
     Member B: MEMBERSHIP_RECORDS, verifyMembership(id), registerCustomer(...)
     Member C: AGING_RATE, applyAging(customers, now)
   The UI only needs one extra thing from A: the optional onStep callback,
   so it can animate swaps.
   ===================================================================== */

/* ---------- Member B: membership data + Linear Search ---------- */
// Same data as members.json. Embedded because fetch() does not work when
// index.html is opened straight from the folder (file://).
const MEMBERSHIP_RECORDS = [
  { membershipId: "XO1001", holder: "Aisyah",   status: "valid" },
  { membershipId: "XO1002", holder: "Hanis",    status: "valid" },
  { membershipId: "XO1003", holder: "Daniel",   status: "expired" },
  { membershipId: "XO1004", holder: "Sarvinoz", status: "valid" },
  { membershipId: "XO1005", holder: "Farah",    status: "expired" },
  { membershipId: "XO1006", holder: "Aniq",     status: "valid" },
  { membershipId: "XO1007", holder: "Minji",    status: "valid" },
  { membershipId: "XO1008", holder: "Hyunwoo",  status: "expired" }
].map((r) => ({ ...r, valid: r.status === "valid" })); // app.js reads r.valid

function normalizeId(id) {
  return (id || "").trim().toUpperCase(); // " xo1001 " -> "XO1001"
}

// Linear Search: check records one by one from the start. O(n)
function verifyMembership(membershipId) {
  const target = normalizeId(membershipId);
  let comparisons = 0;
  for (let i = 0; i < MEMBERSHIP_RECORDS.length; i++) {
    comparisons++;
    if (MEMBERSHIP_RECORDS[i].membershipId === target) {
      const status = MEMBERSHIP_RECORDS[i].status;
      return { found: true, valid: status === "valid", status, comparisons, index: i };
    }
  }
  return { found: false, valid: false, status: "not_found", comparisons, index: -1 };
}

let _arrivalCounter = 0; // auto arrival order: 1, 2, 3, ...

// Returns { customer, verification }. verification is null for regular customers.
// Invalid / expired / missing membership ID -> joins as regular (priority 1).
function registerCustomer(name, id, category, membershipId) {
  name = (name || "").trim();
  id = (id || "").trim();
  category = (category || "").trim().toLowerCase();
  if (!id) throw new Error("Customer ID is required.");
  if (!name) throw new Error("Name is required.");
  if (category !== "fan" && category !== "regular") throw new Error("Category must be 'fan' or 'regular'.");

  const mid = normalizeId(membershipId);
  let verification = null;
  let finalCategory = "regular";

  if (category === "fan") {
    verification = mid
      ? verifyMembership(mid)
      : { found: false, valid: false, status: "missing", comparisons: 0, index: -1 };
    if (verification.valid) finalCategory = "fan";
  }

  const priority = finalCategory === "fan" ? 2 : 1;
  const customer = {
    id,
    name,
    category: finalCategory,
    membershipId: finalCategory === "fan" ? mid : null,
    priority,                         // base priority (2 = fan, 1 = regular)
    effPriority: priority,            // priority after aging (Member C updates this)
    arrivalOrder: ++_arrivalCounter,  // assigned automatically
    joinedAt: Date.now()
  };
  return { customer, verification };
}

/* ---------- Member C: Priority Aging ---------- */
const AGING_RATE = 0.02; // +0.02 priority per second waited

function applyAging(customers, now) {
  for (const c of customers) {
    const waitedSec = Math.floor((now - c.joinedAt) / 1000);
    c.effPriority = Math.round((c.priority + waitedSec * AGING_RATE) * 10) / 10;
  }
}

/* ---------- Member A: array-based Binary Max-Heap ---------- */
class MaxHeap {
  constructor(onStep) {
    this.a = [];
    this.onStep = onStep || null; // UI hook: onStep({type, i, j}, arrayCopy)
  }

  // true if x should sit above y
  higher(x, y) {
    if (x.effPriority !== y.effPriority) return x.effPriority > y.effPriority;
    return x.arrivalOrder < y.arrivalOrder; // tie: earlier arrival first
  }

  _emit(ev) { if (this.onStep) this.onStep(ev, this.a.slice()); }

  _swap(i, j) {
    const t = this.a[i]; this.a[i] = this.a[j]; this.a[j] = t;
    this._emit({ type: "swap", i, j });
  }

  insert(c) {                                   // O(log n)
    this.a.push(c);
    let i = this.a.length - 1;
    this._emit({ type: "insert", i });
    while (i > 0) {
      const p = Math.floor((i - 1) / 2);
      this._emit({ type: "compare", i, j: p });
      if (this.higher(this.a[i], this.a[p])) { this._swap(i, p); i = p; }
      else break;
    }
  }

  extractMax() {                                // O(log n)
    if (this.a.length === 0) return null;
    const top = this.a[0];
    this._emit({ type: "remove", i: 0 });
    const last = this.a.pop();
    if (this.a.length > 0) {
      this.a[0] = last;
      this._emit({ type: "move", i: 0 });
      this._siftDown(0);
    }
    return top;
  }

  _siftDown(i) {
    const n = this.a.length;
    while (true) {
      const l = 2 * i + 1, r = l + 1;
      let best = i;
      if (l < n && this.higher(this.a[l], this.a[best])) best = l;
      if (r < n && this.higher(this.a[r], this.a[best])) best = r;
      if (best === i) break;
      this._swap(i, best);
      i = best;
    }
  }

  peek() { return this.a.length ? this.a[0] : null; } // O(1)
  size() { return this.a.length; }
  toArray() { return this.a.slice(); }

  rebuild() {                                   // O(n) heapify, used after aging
    for (let i = Math.floor(this.a.length / 2) - 1; i >= 0; i--) this._siftDown(i);
  }
}

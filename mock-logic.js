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
// Embedded instead of fetch('members.json') so it also works when opened as file://
const MEMBERSHIP_RECORDS = [
  { membershipId: "XO1001", valid: true },
  { membershipId: "XO1002", valid: true },
  { membershipId: "XO1003", valid: false }, // expired
  { membershipId: "XO1004", valid: true },
  { membershipId: "XO1005", valid: false }, // expired
  { membershipId: "XO1006", valid: true }
];

function verifyMembership(membershipId) {
  for (let i = 0; i < MEMBERSHIP_RECORDS.length; i++) {
    if (MEMBERSHIP_RECORDS[i].membershipId === membershipId) {
      return { found: true, valid: MEMBERSHIP_RECORDS[i].valid, comparisons: i + 1 };
    }
  }
  return { found: false, valid: false, comparisons: MEMBERSHIP_RECORDS.length };
}

let _arrivalCounter = 0;

function registerCustomer(name, id, category, membershipId) {
  let verification = null;
  let finalCategory = "regular";

  if (category === "fan") {
    verification = verifyMembership(membershipId);
    if (verification.valid) finalCategory = "fan";
  }

  const priority = finalCategory === "fan" ? 2 : 1;
  const customer = {
    id,
    name,
    category: finalCategory,
    membershipId: finalCategory === "fan" ? membershipId : null,
    priority,                         // base priority (2 = fan, 1 = regular)
    effPriority: priority,            // priority after aging
    arrivalOrder: ++_arrivalCounter,  // assigned automatically
    joinedAt: Date.now()
  };
  return { customer, verification };
}

/* ---------- Member C: Priority Aging ---------- */
const AGING_RATE = 0.1; // +0.1 priority per second waited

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

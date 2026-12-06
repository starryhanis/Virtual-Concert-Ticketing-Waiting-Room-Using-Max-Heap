class MaxHeap {
  constructor(onStep) {
    this.a = [];
    this.onStep = onStep || null;
  }

  higher(x, y) {
    if (x.effPriority !== y.effPriority) {
      return x.effPriority > y.effPriority;
    }
    return x.arrivalOrder < y.arrivalOrder;
  }

  _emit(ev) {
    if (this.onStep) {
      this.onStep(ev, this.a.slice());
    }
  }

  _swap(i, j) {
    const t = this.a[i];
    this.a[i] = this.a[j];
    this.a[j] = t;
    this._emit({ type: "swap", i, j });
  }

  insert(c) {
    this.a.push(c);
    let i = this.a.length - 1;
    this._emit({ type: "insert", i });

    while (i > 0) {
      const p = Math.floor((i - 1) / 2);
      this._emit({ type: "compare", i, j: p });

      if (this.higher(this.a[i], this.a[p])) {
        this._swap(i, p);
        i = p;
      } else {
        break;
      }
    }
  }

  extractMax() {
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
      const l = 2 * i + 1;
      const r = l + 1;
      let best = i;

      if (l < n && this.higher(this.a[l], this.a[best])) {
        best = l;
      }

      if (r < n && this.higher(this.a[r], this.a[best])) {
        best = r;
      }

      if (best === i) break;

      this._swap(i, best);
      i = best;
    }
  }

  peek() {
    return this.a.length ? this.a[0] : null;
  }

  size() {
    return this.a.length;
  }

  toArray() {
    return this.a.slice();
  }

  rebuild() {
    for (
      let i = Math.floor(this.a.length / 2) - 1;
      i >= 0;
      i--
    ) {
      this._siftDown(i);
    }
  }
}

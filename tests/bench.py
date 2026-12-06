"""Empirical check: time vs n for insert, extractMax, and rebuild (heapify) vs re-inserting everything."""
import os, sys, time, random
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))  # project folder
from max_heap import MaxHeap

def mk(i): return {"id": i, "priority": random.choice((1, 2)), "arrivalOrder": i}

print(f"{'n':>7} {'insert n':>10} {'extract n':>10} {'rebuild':>9} {'reinsert':>9}")
for n in (2000, 4000, 8000, 16000, 32000):
    cs = [mk(i) for i in range(n)]
    h = MaxHeap(n); t = time.perf_counter()
    for c in cs: h.insert(c)
    ti = time.perf_counter() - t
    t = time.perf_counter(); h.rebuild(); tr = time.perf_counter() - t
    h2 = MaxHeap(n); h2.a = list(cs); h2.rebuild()
    t = time.perf_counter()
    h3 = MaxHeap(n)
    for c in h.toArray(): h3.insert(c)
    tre = time.perf_counter() - t
    t = time.perf_counter()
    while not h.is_empty(): h.extractMax()
    te = time.perf_counter() - t
    print(f"{n:>7} {ti:>10.4f} {te:>10.4f} {tr:>9.4f} {tre:>9.4f}")
print("n inserts/extracts: ~O(n log n). rebuild is O(n): cheaper than re-inserting all.")

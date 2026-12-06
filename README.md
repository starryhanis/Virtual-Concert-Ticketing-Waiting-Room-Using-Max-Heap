# Virtual Concert Ticketing Waiting Room (Max-Heap)
Algorithms and Lab (009954-008) · Term Project · Free Topic

A web-based virtual waiting room for a high-demand concert ticket sale. Customers join a single
**array-based binary Max-Heap** priority queue:

- Verified **Fan Club** members get priority **2**, **Regular** customers get priority **1**.
- Equal priority is served by **arrival order** (earlier first).
- Fan Club IDs are checked with a **Linear Search** over records in `members.json`.
- **Priority Aging** raises a customer's priority while they wait, so a Regular who has waited
  long enough is served before a newer Fan Club member (no starvation).

All core algorithms (heap, linear search, aging) are written from scratch in Python.
No `heapq`, `sort()`, `sorted()` or other built-in priority queues are used.

---

## How to run
Requires **Python 3.8+**. Nothing to install (standard library only).

```bash
python server.py        # on Mac you may need: python3 server.py
```
Then open **http://localhost:8000** in a browser. Press `Ctrl + C` in the terminal to stop.

> Do not open `index.html` directly: the page needs `server.py` running, because every algorithm
> runs in Python. The browser only displays the result and replays the heap's swap steps.

### Using the web page
1. Enter a name. The Customer ID (C001, C002, ...) is assigned automatically.
2. Choose **Regular** or **Fan Club**. For Fan Club, enter a membership ID.
3. Click **Join Waiting Room**. A message shows the verification result and how many comparisons the linear search made.
4. **Serve next** = `extractMax()`, **Peek** = `peek()`. The Heap View animates each swap.
5. **Priority aging** toggle turns aging on/off. **Load aging demo** adds a Regular who has waited 60 s and overtakes two new Fan Club members.

---

## Team
| Part | Responsibility | Files | Member |
|---|---|---|---|
| A | Max-Heap core (insert, extractMax, peek, rebuild, comparator) | `max_heap.py` | _Siti Aisyah Binti Rajim (25013517)_ |
| B | Membership records, Linear Search, registration | `members.json`, `membership.py` | _Wan Muhamad Aniq Azfar Bin Zakaria (25013512)_ |
| C | Priority aging, queue management, integration | `priority_aging.py`, `server.py` | _Toshbekova Sarvinoz Nizomjon Kizi (23013069)_ |
| D | Web interface and heap visualization | `index.html`, `style.css`, `client.js` | _Nur Hanisah Binti Maulizan (25013463)_ |

## Project structure
```
server.py            web server + queue management (serve, peek, timer tick)
max_heap.py          Part A: array-based binary Max-Heap
membership.py        Part B: Linear Search + registration
members.json         Part B: membership records (ID + valid/expired)
priority_aging.py    Part C: aging rule
index.html, style.css, client.js   Part D: web UI
tests/               unit tests + benchmark (run from the project folder)
PART A/              Part A's own notes, demo and screenshots
OTHERS/              old JavaScript prototype (not used by the final app)
```

---

## Algorithms

### Customer object
```python
{ "id", "name", "category", "membershipId", "priority", "arrivalOrder", "joinedAt" }
# + "effectivePriority", added by aging
```

### Max-Heap (Part A)
- Stored in a Python list. For index `i`: parent `(i-1)//2`, children `2i+1` and `2i+2`.
- **Comparator** `higher(a, b)`: the higher (effective) priority wins; if equal, the smaller `arrivalOrder` wins.
- `insert` appends at the end and **sifts up**. `extractMax` moves the last item to the root and **sifts down**.
- `rebuild` is bottom-up heapify (Floyd), used after aging changes priorities.
- Capacity: `MAX_CAPACITY` in `max_heap.py` (default 100). A full heap raises `OverflowError`, and an empty heap raises `IndexError`.

### Membership verification (Part B): Linear Search
- `members.json` holds 8 records: `XO1001`, `XO1002`, `XO1004`, `XO1006`, `XO1007` are **valid**, and `XO1003`, `XO1005`, `XO1008` are **expired**.
- `verify_membership` checks the records one by one from the start and stops at a match. IDs ignore case and spaces.

| Ticket type | Membership ID | Result |
|---|---|---|
| Fan Club | valid | Fan Club, priority 2 |
| Fan Club | expired | joins as Regular, priority 1 |
| Fan Club | not in the file | joins as Regular, priority 1 |
| Fan Club | left empty | joins as Regular, priority 1 |
| Regular | (not checked) | Regular, priority 1 |

### Priority Aging (Part C)
```
effective priority = base priority + (whole seconds waited) × AGING_RATE      AGING_RATE = 0.02
```
- Every second, `server.py` applies aging to everyone waiting, then calls `heap.rebuild()`.
- A Regular catches up with a brand-new Fan Club member after **50 s** (1 + 50 × 0.02 = 2.0). That is a tie, and the tie goes to the earlier arrival, so from then on the Regular is served first.

---

## Time complexity
n = customers in the queue, m = membership records.

| Operation | Function | Big-O |
|---|---|---|
| Insert customer | `insert` | **O(log n)** |
| Serve next | `extractMax` | **O(log n)** |
| Look at next | `peek` | **O(1)** |
| Re-order after aging | `rebuild` (heapify) | **O(n)** |
| Customer leaves from anywhere | `remove` | O(n) find + O(log n) fix |
| Full serving order (for the queue list) | `queue_order` | O(n log n) |
| Membership check | `verify_membership` | **O(m)**: best 1 comparison, worst m |
| Aging update | `apply_aging` | **O(n)** |
| One timer tick | aging + rebuild | O(n) |

### Empirical check
`python tests/bench.py` measures time against n (2,000 to 32,000 customers):
- n inserts and n extracts grow at about O(n log n).
- `rebuild` (O(n)) is about 2× faster than re-inserting everyone (O(n log n)), which is why aging uses `rebuild`.

Sample output:
```
      n   insert n  extract n   rebuild  reinsert
   2000     0.0015     0.0113    0.0006    0.0012
   8000     0.0036     0.0361    0.0015    0.0031
  32000     0.0144     0.1766    0.0063    0.0129
```

---

## Testing
Run from the project folder:
```bash
python -m unittest discover tests -v
```
37 tests should report **OK**:

| File | Covers |
|---|---|
| `tests/test_max_heap.py` | fan before regular, ties by arrival, empty heap (underflow), full heap (overflow), remove, rebuild, random checks of the heap property |
| `tests/test_membership.py` | valid / expired / unknown / missing IDs, best and worst case comparisons, lowercase IDs, empty name rejected |
| `tests/test_priority_aging.py` | aging formula (0 s, 60 s, 100 s), rounding, no negative waits, new fan cuts ahead, long-waiting regular overtakes, tie rule, the full demo scenario |

### Test data for the demo
| Customer | Ticket type | Membership ID | Expected result |
|---|---|---|---|
| Ali | Regular | none | Regular, priority 1 |
| Aisyah | Fan Club | XO1001 | Verified, priority 2 |
| Daniel | Fan Club | XO1003 | Expired, joins as Regular |
| Mal | Fan Club | XO9999 | Not found, joins as Regular |
| Kai | Fan Club | (left empty) | Joins as Regular |
| Hanis | Fan Club | XO1002 | Verified, priority 2 |

Expected serving order (with aging off, or served quickly): **Aisyah → Hanis → Ali → Daniel → Mal → Kai**.

### Edge cases shown in the demo
- **Empty heap (underflow):** press *Serve next* with nobody waiting. The page shows "Queue is empty".
- **Full heap (overflow):** with a small `MAX_CAPACITY` (e.g. 8 in `max_heap.py`), adding one more customer shows "The waiting room is full."
- **Invalid / expired membership:** the customer is not given Fan Club priority.
- **Starvation:** *Load aging demo* shows Ben (Regular, waited 60 s, priority 2.2) served before new Fan Club members (2.0).

# Virtual Concert Ticketing Waiting Room (Max-Heap)
Algorithms and Lab 009954-008 team project.

Open `index.html` in a browser to run it.

## Who owns what
- **A: Max-Heap** → `heap.js` (class `MaxHeap`: insert, extractMax, peek, size, toArray, rebuild, higher, plus optional `onStep` callback for animation)
- **B: Membership + registration** → `membership.js` (`MEMBERSHIP_RECORDS`, `verifyMembership`, `registerCustomer`)
- **C: Priority aging** → `aging.js` (`AGING_RATE`, `applyAging`)
- **D: Interface** → `index.html`, `style.css`, `app.js`

`mock-logic.js` is a temporary placeholder with working versions of A, B and C.
Copy its function names exactly. Once your file is ready, we swap the `<script>` tag.
The main file is only the max_heap.py file. The others (in the testing folder) are what I used to test if the heap I did is correct and do what it’s supposed to do. So u guys can refer to the max_heap.py file to continue your part. 

At the top of the max_heap.py file, I put some notes, as well as the functions in that file and what each function does.
 
In case u guys wanna see the testing heres the step on how to do it>>
1. Download the testing folder and all its content, download max_heap.py and move it into the testing folder (they need to be in the same folder to work)
2. Open terminal, run “python -m unittest -v”      (you should see "OK" for all)
3. Then, run “python demo.py --auto”     (shows the demo, including an empty-heap error)
4. Type “python” and enter, then paste these command one by one (so paste one line and press enter, then paste the next one and enter, and so on..)

i) from max_heap import MaxHeap

ii) h = MaxHeap(capacity=4)

iii) def c(i, p): return {"id": i, "name": f"C{i}", "priority": p, "arrivalOrder": i}

iv) h.insert(c(1,1)); h.insert(c(2,2)); h.insert(c(3,1)); h.insert(c(4,2))

v) [x[“id"] for x in h.queue_order()]

Vi) h.position_of(1)

vii) h.remove(4)["id"]

viii) [x[“id"] for x in h.queue_order()]

ix) h.insert(c(5,2)); h.insert(c(6,1))



## Screenshots (Its just the output of the testing I did that simply show its functionality.. so its a bit ugly)



![part 1](screenshots/part1.png)

### Part 1: Scripted demo (`python demo.py --auto`)

**How to read the output**
- `+ Reg-A (#1, regular, priority 1)`: a customer joined the queue. `#1` is their arrival order.
- `swaps: [('swap', 2, 0)]`: the heap swapped the items at array positions 2 and 0. `swaps: []` means nothing needed to move.
- `heap array:` is the heap's internal list. `p` is priority and `#` is arrival order.
- `serving X`: `extractMax()` removed that customer and returned them to be served.

**Case 1: a fan club member jumps ahead**
- Reg-A and Reg-B join with equal priority. The newcomer is not better than its parent, so nothing swaps.
- Fan-C (priority 2) joins last, at position 2. Its parent at position 0 is Reg-A (priority 1), so Fan-C swaps with it. The array becomes `[Fan-C, Reg-B, Reg-A]`.
- Fan-C is served first even though it arrived last.
- After Fan-C leaves, the last item (Reg-A) moves to the root. Reg-B ties with Reg-A on priority but arrived later, so no swaps are needed.

**Case 2: priority first, then arrival order**
- Fan-D joins and swaps to the root in the same way, so it is served first.
- Reg-A is then served before Reg-B. They have equal priority, and Reg-A arrived earlier, which is the tie-break rule.

**Case 3: expired or unknown membership**
- `FC-1003` is marked expired in `members.json`, and `FC-9999` does not exist.
- Both are rejected, and these customers join as regular customers with priority 1.
- This check is done by a temporary stand-in in `demo.py`. It is not part of the heap.

**Case 4: edge case (empty heap)**
- Eve and Mal are served.
- The next two serve attempts print `underflow: heap is empty`. The heap raises an `IndexError`, and the demo catches and displays it.



![part 2](screenshots/part2.png)

### Part 2: Trying the new functions by hand
- `[2, 4, 1, 3]`: the result of `queue_order()`. Fan club customers 2 and 4 come first, then regular customers 1 and 3 by arrival.
- `3`: the result of `position_of(1)`. Customer 1 is third in line.
- `4`: `remove(4)` took customer 4 out of the queue and returned them.
- `[2, 1, 3]`: the new serving order, without customer 4.
- `OverflowError: heap is full` is the expected overflow case. The heap holds at most 4 customers. After the removal it held 3, so adding customer 5 filled it to 4. Adding customer 6 then raised the error.


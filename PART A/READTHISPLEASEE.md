The main file is only the max_heap.py file. The others (in the testing folder) are what I used to test if the heap I did is correct and do what it’s supposed to do. So u guys can refer to the max_heap.py file to continue your part. 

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

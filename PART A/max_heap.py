"""Part A: Array-based Binary Max-Heap (priority queue), written from scratch.
No heapq, sort() or other built-in priority-queue tools are used.

Customer = {id, name, category, membershipId, priority, arrivalOrder, joinedAt}
Ordering: higher priority is served first; equal priority -> smaller arrivalOrder (earlier) first.

Aging hook: if a customer has an "effectivePriority" field (set by Member C), it is used instead of
"priority", so after changing it C only has to call heap.rebuild().

Capacity: the heap holds at most MAX_CAPACITY customers (or MaxHeap(capacity=N)).
    insert() on a full heap raises OverflowError; peek()/extractMax() on an empty heap raise IndexError.

Functions (n = number of customers):
    insert(customer)      add a customer to the heap 
    extractMax()          remove and return the next customer to serve 
    peek()                look at the next customer without removing
    remove(cust_id)       a customer leaves the queue (from anywhere) 
    queue_order()         all customers in real serving order 
    position_of(cust_id)  "you are #N in the queue" (1 = served next) 
    rebuild()             re-order the heap after aging (heapify)  
    size() / is_empty() / is_full() 
    toArray()             copy of the heap array in level order 
    is_valid_heap()       checks the max-heap property (for testing)
Internal helpers: _swap, _sift_up, _sift_down. Every swap is logged in self.trace.
"""

MAX_CAPACITY = 100      #customers the waiting room can hold. Or MaxHeap(capacity=50)

def prio(c):
    #the priority the heap actually compares on
    return c["effectivePriority"] if "effectivePriority" in c else c["priority"]
    #effectivePriority is set by Part C (aging). If aging is performed, it is used instead

def higher(a, b):
    #comparator (true if customer a must be served before customer b)
    pa, pb = prio(a), prio(b)
    if pa != pb:
        return pa > pb   #if different prio, return the larger prio
    return a["arrivalOrder"] < b["arrivalOrder"]     #if same prio, return who arrived first (tiebreaker)


class MaxHeap:
    def __init__(self, capacity=MAX_CAPACITY):   #create empty list self.a
        if capacity <= 0:
            raise ValueError("capacity must be positive")
        self.a = []            #store all cust in an array
        self.cap = capacity      #maximum number of cust allowed in the heap
        self.trace = []          #store the steps performed, for animating the heap movement

    #basic info
    def size(self): return len(self.a)              #how many cust are in the heap
    def is_empty(self): return not self.a           #check is the heap is empty,True when empty
    def is_full(self): return len(self.a) >= self.cap   #True when the heap reached its capacity
    def toArray(self): return list(self.a)           #copy of the heap array (level order)

    def peek(self):                            #return cust at the root w/o removing them
        if not self.a:
            raise IndexError("heap is empty")             #underflow
        return self.a[0]

    #insert/extractMax
    def insert(self, customer):                    #add cust to the heap
        if self.is_full():
            raise OverflowError("heap is full")           #overflow
        self.trace = [("insert", customer["id"], len(self.a))]   #record the operation
        self.a.append(customer)  #add them to the list(at the end of array)
        self._sift_up(len(self.a) - 1)   #move it up where its supposed to be

    def extractMax(self):                     #remove/serve then returns nx cust
        if not self.a:
            raise IndexError("heap is empty")       #underflow
        top = self.a[0]                 #highest prio, save this cust to return them later
        last = self.a.pop()              #remove the last cust
        self.trace = [("remove", top["id"], 0)]
        if self.a:
            self.a[0] = last                   #move last cust to the root
            self.trace.append(("move_last_to_root", last["id"], 0))
            self._sift_down(0)                 #then move it down where its supposed to 
        return top   #return removed cust

    #leave the queue(remove a specific cust from anywhere in the heap)
    def remove(self, cust_id):             
        for i in range(len(self.a)):          #linear search for the cust index
            if self.a[i]["id"] == cust_id:
                break
        else:
            raise KeyError(f"customer {cust_id} is not in the queue")
        gone = self.a[i]
        last = self.a.pop()                   #remove the last cust
        self.trace = [("leave", cust_id, i)]
        if i < len(self.a):                #if the leaver isnt the last cust
            self.a[i] = last              #fill the gap with the last cust
            self._sift_up(i)            #the replacement may need to go up
            self._sift_down(i)             #or down (only one of these will move it)
        return gone

    #show the queue order
    def queue_order(self):                
        copy = MaxHeap(self.cap)
        copy.a = list(self.a)            #work on a copy of the array
        order = []
        while not copy.is_empty():
            order.append(copy.extractMax())   #keep taking the highest prio from the copy, and add to order list
        return order                          #real serving order, first = served next

    def position_of(self, cust_id):           #"you are #N in the queue", 1 = served next
        order = self.queue_order()
        for i in range(len(order)):
            if order[i]["id"] == cust_id:
                return i + 1
        raise KeyError(f"customer {cust_id} is not in the queue")

    #rebuild (for aging)
    def rebuild(self):           #rebuild the heap after aging bcs priority has changed         
        self.trace = [("rebuild", None, None)]
        for i in range(len(self.a) // 2 - 1, -1, -1):     #last parent down to the root (using Floyd's bottom-up heapify)
            self._sift_down(i)

    #sifting
    def _swap(self, i, j):  #to exhange 2 custs in the array
        self.a[i], self.a[j] = self.a[j], self.a[i]
        self.trace.append(("swap", i, j))

    def _sift_up(self, i):       #to move cust upwards if they hv higher prio than their parent                        
        while i > 0:   #while its not the root
            p = (i - 1) // 2       #calc parent's index
            if higher(self.a[i], self.a[p]):       #compare w parent
                self._swap(i, p)    #swap if its prio is higher than its parent's prio
                i = p      #update i to continue upwards
            else:
                break

    def _sift_down(self, i):        #move cust downwards if its children has higher prio                            
        n = len(self.a)
        while True:
            l, r, best = 2 * i + 1, 2 * i + 2, i       #calculate children
            if l < n and higher(self.a[l], self.a[best]): best = l  #compare w left child
            if r < n and higher(self.a[r], self.a[best]): best = r  #comoare w right child
            if best == i:
                break
            self._swap(i, best)     #highest prio child moves up
            i = best

    def is_valid_heap(self):        #checks of the heap follows max-heap prorerty                      
        for i in range(1, len(self.a)):
            if higher(self.a[i], self.a[(i - 1) // 2]):
                return False
        return True
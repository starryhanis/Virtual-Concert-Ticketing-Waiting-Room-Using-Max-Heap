import unittest, random
from max_heap import MaxHeap


def cust(i, priority, order=None):
    return {"id": i, "name": f"C{i}", "category": "fan" if priority == 2 else "regular",
            "membershipId": None, "priority": priority, "arrivalOrder": order or i, "joinedAt": 0}


class TestMaxHeap(unittest.TestCase):
    def test_fan_before_regular(self):
        h = MaxHeap()
        h.insert(cust(1, 1)); h.insert(cust(2, 1)); h.insert(cust(3, 2))   # fan arrives last
        self.assertEqual(h.peek()["id"], 3)
        self.assertEqual([h.extractMax()["id"] for _ in range(3)], [3, 1, 2])

    def test_equal_priority_ties_by_arrival(self):
        h = MaxHeap()
        for i in (5, 3, 4, 1, 2): h.insert(cust(i, 2, order=i))           # inserted out of order
        self.assertEqual([h.extractMax()["id"] for _ in range(5)], [1, 2, 3, 4, 5])

    def test_empty_heap(self):                                            # edge case: underflow
        h = MaxHeap()
        self.assertTrue(h.is_empty()); self.assertEqual(h.size(), 0)
        with self.assertRaises(IndexError): h.peek()
        with self.assertRaises(IndexError): h.extractMax()

    def test_single_element(self):
        h = MaxHeap(); h.insert(cust(1, 1))
        self.assertEqual(h.extractMax()["id"], 1); self.assertTrue(h.is_empty())

    def test_peek_does_not_remove(self):
        h = MaxHeap(); h.insert(cust(1, 1))
        h.peek(); self.assertEqual(h.size(), 1)

    def test_rebuild_after_aging(self):
        h = MaxHeap()
        h.insert(cust(1, 1)); h.insert(cust(2, 2)); h.insert(cust(3, 2, order=3))
        self.assertEqual(h.peek()["id"], 2)
        for c in h.toArray():                                             # simulate Member C's aging
            if c["id"] == 1: c["effectivePriority"] = 2.5                 # old regular overtakes fans
        h.rebuild()
        self.assertTrue(h.is_valid_heap())
        self.assertEqual([h.extractMax()["id"] for _ in range(3)], [1, 2, 3])

    def test_random_heap_property_and_order(self):
        random.seed(7)
        h = MaxHeap(capacity=300)
        for i in range(300): h.insert(cust(i, random.choice((1, 2)), order=i))
        self.assertTrue(h.is_valid_heap())
        prev = h.extractMax()
        while not h.is_empty():
            cur = h.extractMax()
            self.assertTrue(prev["priority"] > cur["priority"] or
                            (prev["priority"] == cur["priority"] and prev["arrivalOrder"] < cur["arrivalOrder"]))
            prev = cur

    def test_trace_records_swaps(self):
        h = MaxHeap(); h.insert(cust(1, 1)); h.insert(cust(2, 2))
        self.assertIn(("swap", 1, 0), h.trace)                            # fan sifted up to the root

    def test_capacity_overflow(self):                                     # edge case: heap is full
        h = MaxHeap(capacity=2); h.insert(cust(1, 1)); h.insert(cust(2, 1))
        self.assertTrue(h.is_full())
        with self.assertRaises(OverflowError): h.insert(cust(3, 2))
        h.extractMax(); h.insert(cust(3, 2))                              # space again after serving
        self.assertEqual(h.size(), 2)

    def test_queue_order_matches_serving_and_keeps_heap(self):
        h = MaxHeap()
        for i, p in [(1, 1), (2, 2), (3, 1), (4, 2), (5, 1)]: h.insert(cust(i, p))
        before = h.toArray()
        self.assertEqual([c["id"] for c in h.queue_order()], [2, 4, 1, 3, 5])
        self.assertEqual(h.toArray(), before)                             # heap unchanged
        self.assertEqual(h.position_of(3), 4)
        with self.assertRaises(KeyError): h.position_of(99)

    def test_remove_from_middle_keeps_order(self):
        h = MaxHeap()
        for i, p in [(1, 1), (2, 2), (3, 1), (4, 2), (5, 1), (6, 2)]: h.insert(cust(i, p))
        self.assertEqual(h.remove(4)["id"], 4)
        self.assertTrue(h.is_valid_heap())
        self.assertEqual([c["id"] for c in h.queue_order()], [2, 6, 1, 3, 5])
        self.assertEqual(h.remove(5)["id"], 5)                            # a leaf / last item
        self.assertEqual(h.size(), 4)
        with self.assertRaises(KeyError): h.remove(99)

    def test_remove_random_keeps_heap_valid(self):
        random.seed(3)
        h = MaxHeap(capacity=200)
        for i in range(200): h.insert(cust(i, random.choice((1, 2)), order=i))
        for i in random.sample(range(200), 80): h.remove(i); self.assertTrue(h.is_valid_heap())
        self.assertEqual(h.size(), 120)


if __name__ == "__main__":
    unittest.main()

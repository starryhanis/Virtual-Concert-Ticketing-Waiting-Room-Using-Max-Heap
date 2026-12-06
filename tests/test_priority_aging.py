"""Unit tests for Part C: priority_aging.py, plus the full flow
(registration -> heap -> aging -> rebuild -> serve).
Run from the project folder:  python -m unittest discover tests -v
"""
import os, sys, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from priority_aging import apply_aging, AGING_RATE
from max_heap import MaxHeap
from membership import load_members, register_customer

RECORDS = load_members(os.path.join(ROOT, "members.json"))
NOW = 1_000_000          # fixed "current time" in ms, so the tests don't depend on the clock


def cust(priority, waited_sec, arrival=1):
    return {"id": f"C{arrival}", "name": f"C{arrival}", "priority": priority,
            "arrivalOrder": arrival, "joinedAt": NOW - waited_sec * 1000}


class TestAgingRule(unittest.TestCase):
    def test_rate(self):
        self.assertEqual(AGING_RATE, 0.02)

    def test_no_wait_no_change(self):
        c = cust(1, 0); apply_aging([c], NOW)
        self.assertEqual(c["effectivePriority"], 1)

    def test_60_seconds(self):                            # 1 + 60 x 0.02 = 2.2
        c = cust(1, 60); apply_aging([c], NOW)
        self.assertAlmostEqual(c["effectivePriority"], 2.2)

    def test_100_seconds(self):                           # 1 + 100 x 0.02 = 3.0
        c = cust(1, 100); apply_aging([c], NOW)
        self.assertAlmostEqual(c["effectivePriority"], 3.0)

    def test_partial_seconds_round_down(self):            # 9.9 s counts as 9 s
        c = {"priority": 1, "joinedAt": NOW - 9900}; apply_aging([c], NOW)
        self.assertAlmostEqual(c["effectivePriority"], 1.18)

    def test_future_join_time_never_negative(self):       # edge case: clock skew
        c = cust(1, -5); apply_aging([c], NOW)
        self.assertEqual(c["effectivePriority"], 1)

    def test_base_priority_unchanged(self):
        c = cust(2, 30); apply_aging([c], NOW)
        self.assertEqual(c["priority"], 2)
        self.assertAlmostEqual(c["effectivePriority"], 2.6)

    def test_empty_list(self):
        self.assertEqual(apply_aging([], NOW), [])


class TestAgingWithHeap(unittest.TestCase):
    def serve_all(self, h):
        out = []
        while not h.is_empty():
            out.append(h.extractMax()["name"])
        return out

    def test_new_fan_cuts_ahead_of_short_wait(self):
        h = MaxHeap()
        h.insert(cust(1, 30, arrival=1))                  # regular waited 30 s -> 1.6
        h.insert(cust(2, 0, arrival=2))                   # new fan -> 2.0
        apply_aging(h.toArray(), NOW); h.rebuild()
        self.assertEqual(h.peek()["id"], "C2")

    def test_long_wait_regular_overtakes_new_fan(self):   # the starvation fix
        h = MaxHeap()
        h.insert(cust(1, 60, arrival=1))                  # regular waited 60 s -> 2.2
        h.insert(cust(2, 0, arrival=2))                   # new fan -> 2.0
        apply_aging(h.toArray(), NOW); h.rebuild()
        self.assertEqual(h.peek()["id"], "C1")
        self.assertTrue(h.is_valid_heap())

    def test_tie_goes_to_earlier_arrival(self):
        h = MaxHeap()
        h.insert(cust(1, 50, arrival=1))                  # regular waited 50 s -> 2.0
        h.insert(cust(2, 0, arrival=2))                   # new fan -> 2.0
        apply_aging(h.toArray(), NOW); h.rebuild()
        self.assertEqual(h.peek()["id"], "C1")

    def test_full_flow_matches_demo(self):
        """Same people as the 'Load aging demo' button in the web app."""
        h, arrival = MaxHeap(), 0
        for name, cat, mid, ago in [("Ben", "regular", "", 60), ("Chloe", "regular", "", 20),
                                    ("Dara", "fan", "XO1001", 0), ("Eunbi", "fan", "XO1002", 0),
                                    ("Faiz", "regular", "", 0)]:
            arrival += 1
            c, _ = register_customer(RECORDS, name, f"C{arrival:03d}", cat, mid, arrival, NOW - ago * 1000)
            h.insert(c)
        apply_aging(h.toArray(), NOW); h.rebuild()
        self.assertEqual(self.serve_all(h), ["Ben", "Dara", "Eunbi", "Chloe", "Faiz"])


if __name__ == "__main__":
    unittest.main()

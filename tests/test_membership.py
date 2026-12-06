"""Unit tests for Part B: membership.py (Linear Search + registration).
Run from the project folder:  python -m unittest discover tests -v
"""
import os, sys, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from membership import load_members, verify_membership, register_customer

RECORDS = load_members(os.path.join(ROOT, "members.json"))


class TestLinearSearch(unittest.TestCase):
    def test_valid_id_first_record(self):                 # best case: 1 comparison
        v = verify_membership(RECORDS, "XO1001")
        self.assertEqual((v["found"], v["valid"], v["status"], v["comparisons"]), (True, True, "valid", 1))

    def test_expired_id(self):
        v = verify_membership(RECORDS, "XO1003")
        self.assertEqual((v["found"], v["valid"], v["status"], v["comparisons"]), (True, False, "expired", 3))

    def test_unknown_id_checks_every_record(self):        # worst case: n comparisons
        v = verify_membership(RECORDS, "XO9999")
        self.assertEqual((v["found"], v["valid"], v["status"]), (False, False, "not_found"))
        self.assertEqual(v["comparisons"], len(RECORDS))

    def test_last_record(self):
        v = verify_membership(RECORDS, "XO1008")
        self.assertEqual((v["status"], v["comparisons"]), ("expired", len(RECORDS)))

    def test_lowercase_and_spaces_ignored(self):
        self.assertTrue(verify_membership(RECORDS, "  xo1002 ")["valid"])

    def test_empty_record_list(self):                     # edge case: no records at all
        v = verify_membership([], "XO1001")
        self.assertEqual((v["found"], v["comparisons"]), (False, 0))


def reg(name, category, mid, arrival=1):
    return register_customer(RECORDS, name, f"C{arrival:03d}", category, mid, arrival, 1000)


class TestRegistration(unittest.TestCase):
    def test_valid_fan(self):
        c, v = reg("Aisyah", "fan", "XO1001")
        self.assertEqual((c["category"], c["priority"], c["membershipId"]), ("fan", 2, "XO1001"))
        self.assertEqual(v["status"], "valid")

    def test_expired_fan_joins_as_regular(self):
        c, v = reg("Daniel", "fan", "XO1003")
        self.assertEqual((c["category"], c["priority"], c["membershipId"]), ("regular", 1, None))
        self.assertEqual(v["status"], "expired")

    def test_unknown_id_joins_as_regular(self):
        c, v = reg("Mal", "fan", "XO9999")
        self.assertEqual((c["category"], c["priority"]), ("regular", 1))
        self.assertEqual(v["status"], "not_found")

    def test_fan_without_id_joins_as_regular(self):
        c, v = reg("Kai", "fan", "")
        self.assertEqual((c["category"], c["priority"]), ("regular", 1))
        self.assertEqual((v["status"], v["comparisons"]), ("missing", 0))

    def test_regular_skips_search(self):
        c, v = reg("Ali", "regular", "XO1001")             # ID typed, but regular was chosen
        self.assertIsNone(v)
        self.assertEqual((c["category"], c["priority"]), ("regular", 1))

    def test_empty_name_rejected(self):                   # edge case: bad input
        for name in ("", "   ", None):
            with self.subTest(name=name), self.assertRaises(ValueError):
                reg(name, "regular", "")

    def test_customer_has_agreed_fields(self):
        c, _ = reg("Ali", "regular", "", arrival=7)
        self.assertEqual(set(c), {"id", "name", "category", "membershipId", "priority", "arrivalOrder", "joinedAt"})
        self.assertEqual((c["id"], c["arrivalOrder"], c["joinedAt"]), ("C007", 7, 1000))


if __name__ == "__main__":
    unittest.main()

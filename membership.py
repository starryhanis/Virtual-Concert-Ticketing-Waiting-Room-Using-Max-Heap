"""Membership check (Linear Search) and customer registration, in Python."""
import json


def load_members(path):
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    return data["members"] if isinstance(data, dict) else data   # accepts {"members":[...]} or [...]


def normalize_id(x):
    return (x or "").strip().upper()


def verify_membership(records, membership_id):
    """Linear Search: look at records one by one from the start. O(n)."""
    target, comparisons = normalize_id(membership_id), 0
    for i in range(len(records)):
        comparisons += 1
        if normalize_id(records[i]["membershipId"]) == target:
            status = records[i]["status"]
            return {"found": True, "valid": status == "valid", "status": status,
                    "holder": records[i].get("holder", ""), "comparisons": comparisons}
    return {"found": False, "valid": False, "status": "not_found", "holder": "", "comparisons": comparisons}


def register_customer(records, name, cust_id, category, membership_id, arrival, joined_at):
    """Returns (customer, verification). Invalid / expired / missing ID -> joins as regular (priority 1)."""
    name = (name or "").strip()
    if not name:
        raise ValueError("Name is required.")
    mid, final, ver = normalize_id(membership_id), "regular", None
    if category == "fan":
        ver = verify_membership(records, mid) if mid else \
            {"found": False, "valid": False, "status": "missing", "holder": "", "comparisons": 0}
        if ver["valid"]:
            final = "fan"
    priority = 2 if final == "fan" else 1
    return ({"id": cust_id, "name": name, "category": final, "membershipId": mid if final == "fan" else None,
             "priority": priority, "arrivalOrder": arrival, "joinedAt": joined_at}, ver)
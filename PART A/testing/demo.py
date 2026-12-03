"""Try Part A on its own.   python demo.py          -> interactive menu
                           python demo.py --auto   -> scripted demo (fan vs regular, ties, empty heap)

TEMPORARY STAND-INS for teammates' parts (replace later):
  MEMBERS_FILE / load_members() / verify()  -> Member B's JSON file + linear search
  Registration below (priority 2 or 1, arrival order) -> Member B's registration
"""
import json, sys, time
from max_heap import MaxHeap

MEMBERS_FILE = "members.json"          #put the real json file here


def load_members(path=MEMBERS_FILE):
    with open(path) as f:
        return json.load(f)["members"]  #adjust the key if the real file's layout differs


def verify(members, mid):               #linear search stand-in
    for m in members:
        if m["membershipId"] == mid:
            return m["status"] == "valid"
    return False


heap, members, counter = MaxHeap(), load_members(), 0


def join(name, mid=None):
    global counter
    fan = bool(mid) and verify(members, mid)
    if mid and not fan:
        print(f"  ! membership '{mid}' invalid/expired -> joined as REGULAR")
    counter += 1
    c = {"id": counter, "name": name, "category": "fan" if fan else "regular", "membershipId": mid,
         "priority": 2 if fan else 1, "arrivalOrder": counter, "joinedAt": time.time()}
    heap.insert(c)
    print(f"  + {name} (#{counter}, {c['category']}, priority {c['priority']}) swaps: "
          f"{[t for t in heap.trace if t[0] == 'swap']}")


def show():
    print("  heap array:", [f"{c['name']}(p{c['priority']},#{c['arrivalOrder']})" for c in heap.toArray()])


def serve():
    try:
        c = heap.extractMax(); print(f"  serving {c['name']}  swaps: {[t for t in heap.trace if t[0] == 'swap']}")
    except IndexError as e:
        print("  ! underflow:", e)


def peek():
    try: print("  next:", heap.peek()["name"])
    except IndexError as e: print("  ! underflow:", e)


def auto():
    print("1) Fan club arrives last but is served first"); join("Reg-A"); join("Reg-B"); join("Fan-C", "FC-1001"); show(); serve()
    print("2) Equal priority -> earlier arrival first"); join("Fan-D", "FC-1002"); show(); serve(); serve(); serve()
    print("3) Expired / unknown ID"); join("Eve", "FC-1003"); join("Mal", "FC-9999"); show()
    print("4) Edge case: empty heap"); serve(); serve(); serve(); peek()


if "--auto" in sys.argv:
    auto()
else:
    print("Commands: join <name> [membershipId] | serve | peek | show | quit")
    while True:
        p = input("> ").split()
        if not p: continue
        if p[0] == "join" and len(p) > 1: join(p[1], p[2] if len(p) > 2 else None)
        elif p[0] == "serve": serve()
        elif p[0] == "peek": peek()
        elif p[0] == "show": show()
        elif p[0] == "quit": break
        else: print("  ?")

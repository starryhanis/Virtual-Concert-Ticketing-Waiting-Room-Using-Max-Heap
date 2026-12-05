AGING_RATE = 0.02

def apply_aging(customers, now):
    for customer in customers:
        waited_sec = max(0, (now - customer["joinedAt"]) // 1000)
        customer["effectivePriority"] = round(
            customer["priority"] + waited_sec * AGING_RATE, 2
        )
    return customers

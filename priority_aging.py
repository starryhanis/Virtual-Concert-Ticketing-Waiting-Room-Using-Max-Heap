AGING_RATE = 0.02

def apply_aging(customers, now):
    for customer in customers:
        waited_sec = (now - customer["joinedAt"]) // 1000
        customer["effPriority"] = round(
            customer["priority"] + waited_sec * AGING_RATE, 1
        )
    return customers

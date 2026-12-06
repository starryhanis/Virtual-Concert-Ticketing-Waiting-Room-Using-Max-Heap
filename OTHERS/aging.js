const AGING_RATE = 0.02;

function applyAging(customers, now) {
  for (const c of customers) {
    const waitedSec = Math.floor((now - c.joinedAt) / 1000);
    c.effPriority = Math.round(
      (c.priority + waitedSec * AGING_RATE) * 10
    ) / 10;
  }
}

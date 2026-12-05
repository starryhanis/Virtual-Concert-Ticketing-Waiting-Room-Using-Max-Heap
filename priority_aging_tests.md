# Priority Aging – Test Results

## Algorithm
The Priority Aging algorithm increases a customer's effective priority based on waiting time.

AGING_RATE = 0.02

## Test Cases

| Test | Waiting Time | Initial Priority | Expected Priority | Result |
|---|---:|---:|---:|---|
| Test 1 | 60 seconds | 1.0 | 2.2 | PASS |
| Test 2 | 100 seconds | 1.0 | 3.0 | PASS |
| Test 3 | 0 seconds | 1.0 | 1.0 | PASS |

## Time Complexity
O(n) – The algorithm checks each customer once.

## Conclusion
All three test cases passed successfully. The Priority Aging algorithm correctly increases priority according to waiting time.

const MEMBERSHIP_RECORDS = [
  { membershipId: "XO1001", holder: "Aisyah", status: "valid" },
  { membershipId: "XO1002", holder: "Hanis", status: "valid" },
  { membershipId: "XO1003", holder: "Daniel", status: "expired" },
  { membershipId: "XO1004", holder: "Sarvinoz", status: "valid" },
  { membershipId: "XO1005", holder: "Farah", status: "expired" },
  { membershipId: "XO1006", holder: "Aniq", status: "valid" },
  { membershipId: "XO1007", holder: "Minji", status: "valid" },
  { membershipId: "XO1008", holder: "Hyunwoo", status: "expired" }
].map((r) => ({ ...r, valid: r.status === "valid" }));

function normalizeId(id) {
  return (id || "").trim().toUpperCase();
}

// Linear Search: O(n)
function verifyMembership(membershipId) {
  const target = normalizeId(membershipId);
  let comparisons = 0;

  for (let i = 0; i < MEMBERSHIP_RECORDS.length; i++) {
    comparisons++;

    if (MEMBERSHIP_RECORDS[i].membershipId === target) {
      const status = MEMBERSHIP_RECORDS[i].status;

      return {
        found: true,
        valid: status === "valid",
        status,
        comparisons,
        index: i
      };
    }
  }

  return {
    found: false,
    valid: false,
    status: "not_found",
    comparisons,
    index: -1
  };
}

let _arrivalCounter = 0;

function registerCustomer(name, id, category, membershipId) {
  name = (name || "").trim();
  id = (id || "").trim();
  category = (category || "").trim().toLowerCase();

  if (!id) throw new Error("Customer ID is required.");
  if (!name) throw new Error("Name is required.");

  if (category !== "fan" && category !== "regular") {
    throw new Error("Category must be 'fan' or 'regular'.");
  }

  const mid = normalizeId(membershipId);
  let verification = null;
  let finalCategory = "regular";

  if (category === "fan") {
    verification = mid
      ? verifyMembership(mid)
      : {
          found: false,
          valid: false,
          status: "missing",
          comparisons: 0,
          index: -1
        };

    if (verification.valid) {
      finalCategory = "fan";
    }
  }

  const priority = finalCategory === "fan" ? 2 : 1;

  const customer = {
    id,
    name,
    category: finalCategory,
    membershipId: finalCategory === "fan" ? mid : null,
    priority,
    effPriority: priority,
    arrivalOrder: ++_arrivalCounter,
    joinedAt: Date.now()
  };

  return { customer, verification };
}

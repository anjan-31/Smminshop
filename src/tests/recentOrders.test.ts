import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  cleanLocationCity,
  cleanServiceName,
  diversifyRecentOrders,
} from "../lib/recentOrders";

describe("Recent Orders Popup Helpers", () => {
  it("strips brackets, emojis, and throughput suffixes from service names", () => {
    const raw =
      "Instagram Likes 100% Indian 🇮🇳 Account [ Max 1M ] ( Non-Drop ) 100K/Day | No REFILL ⚠️ | Instant Start 🚀🚀🚀";
    const cleaned = cleanServiceName(raw);
    assert.equal(cleaned, "Instagram Likes 100% Indian Account");

    const reels = cleanServiceName(
      "Instagram Reels /Video Views [ Max 100M ] 200K/Day | Instant Start ✨"
    );
    assert.equal(reels, "Instagram Reels /Video Views");
  });

  it("decodes encoded cities cleanly and drops unknown placeholders", () => {
    assert.equal(cleanLocationCity("Navi%20Mumbai"), "Navi Mumbai");
    assert.equal(cleanLocationCity("Unknown"), "");
    assert.equal(cleanLocationCity(""), "");
  });

  it("deduplicates batch repeats and rotates users and services round-robin", () => {
    const rows = [
      { id: "1", userId: "u1", firstName: "Anjan", city: "Pimpri", platform: "Combo Offer", service: "5K Combo", quantity: 1, status: "In Progress", createdAt: "2026-12-14T18:29:00Z" },
      { id: "2", userId: "u1", firstName: "Anjan", city: "Pimpri", platform: "Combo Offer", service: "5K Combo", quantity: 1, status: "Order placed", createdAt: "2026-12-14T18:11:00Z" },
      { id: "3", userId: "u1b", firstName: "Anjan", city: "Pimpri", platform: "Combo Offer", service: "5K Combo", quantity: 1, status: "Order placed", createdAt: "2026-12-14T18:10:00Z" },
      { id: "4", userId: "u2", firstName: "Ganesh", city: "Pune", platform: "Instagram", service: "Instagram Likes", quantity: 500, status: "Order placed", createdAt: "2026-12-14T15:11:00Z" },
      { id: "5", userId: "u3", firstName: "Raistarrr", city: "Kolkata", platform: "Instagram", service: "Instagram Reels Views", quantity: 1000, status: "Completed", createdAt: "2026-12-14T13:01:00Z" },
    ];

    const rotated = diversifyRecentOrders(rows, 20);
    assert.equal(rotated.length, 3);
    assert.deepEqual(
      rotated.map((r) => r.firstName),
      ["Anjan", "Ganesh", "Raistarrr"]
    );
  });
});

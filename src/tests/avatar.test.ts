import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getInitials, isValidAvatarUrl } from "../lib/avatar";

describe("User Avatar Helpers", () => {
  it("computes uppercase initials cleanly from full or single names", () => {
    assert.equal(getInitials("Anjan Kumar"), "AK");
    assert.equal(getInitials("Ganesh"), "GA");
    assert.equal(getInitials(""), "U");
    assert.equal(getInitials(null), "U");
  });

  it("validates Google OAuth avatar URLs and rejects invalid protocols", () => {
    assert.equal(
      isValidAvatarUrl("https://lh3.googleusercontent.com/a/ACg8ocK123=s96-c"),
      true
    );
    assert.equal(isValidAvatarUrl("/logo.png"), true);
    assert.equal(isValidAvatarUrl("javascript:alert(1)"), false);
    assert.equal(isValidAvatarUrl(""), false);
  });
});

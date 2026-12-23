import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  evaluateSubscriberIncrease,
  extractYoutubeChannelIdFromHtml,
  extractYoutubeChannelIdFromUrl,
  extractYoutubeHandle,
  isEligibleForYoutubePromo,
} from "../lib/youtubeSubscribe";

describe("YouTube Subscribe ₹5 Promotion Helpers", () => {
  it("extracts @handle and canonical channel IDs accurately", () => {
    assert.equal(
      extractYoutubeHandle("https://www.youtube.com/@AnjanZV/"),
      "AnjanZV"
    );
    assert.equal(
      extractYoutubeChannelIdFromUrl(
        "https://www.youtube.com/channel/UCMrEHA84BFtI3l5RRbkCT3g"
      ),
      "UCMrEHA84BFtI3l5RRbkCT3g"
    );

    const html = `<link rel="canonical" href="https://www.youtube.com/channel/UCMrEHA84BFtI3l5RRbkCT3g"><title>Anjanzv - YouTube</title>`;
    assert.equal(extractYoutubeChannelIdFromHtml(html), "UCMrEHA84BFtI3l5RRbkCT3g");
  });

  it("enforces high-water mark subscriber growth and rejects stale counts", () => {
    const noChange = evaluateSubscriberIncrease({
      baselineSubscribers: 4580,
      globalLastVerifiedSubscribers: 4580,
      currentSubscribers: 4580,
    });
    assert.equal(noChange.increased, false);

    const increased = evaluateSubscriberIncrease({
      baselineSubscribers: 4580,
      globalLastVerifiedSubscribers: 4580,
      currentSubscribers: 4590,
    });
    assert.equal(increased.increased, true);
    assert.equal(increased.nextHighWaterMark, 4581);

    assert.equal(isEligibleForYoutubePromo({ claimed: false }), true);
    assert.equal(isEligibleForYoutubePromo({ claimed: true }), false);
  });
});

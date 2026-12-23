import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  computeSellingRate,
  detectPlatformFromService,
  formatAverageTime,
  formatEstimatedDelivery,
  mapProviderServiceType,
  normalizeProviderText,
  parseRemoteBool,
  resolveProviderRefillFlag,
  resolveProviderSyncPlatform,
} from "../lib/providerServiceSync";

describe("Upstream Provider 3x Sync Helpers", () => {
  it("normalizes mathematical bold Unicode text and HTML entities", () => {
    assert.equal(
      normalizeProviderText("𝐘𝐨𝐮𝐓𝐮𝐛𝐞 𝐕𝐢𝐞𝐰𝐬 &amp; 𝐋𝐢𝐤𝐞𝐬 🚀"),
      "YouTube Views & Likes 🚀"
    );
    assert.equal(
      normalizeProviderText("𝐈𝐆   𝐅𝐨𝐥𝐥𝐨𝐰𝐞𝐫𝐬  [ 𝐍𝐨𝐧 𝐃𝐫𝐨𝐩 ]"),
      "IG Followers [ Non Drop ]"
    );
    assert.equal(
      normalizeProviderText("📦SMMBiN Cheapest OFFER 📦 &amp; Free at SMM BIN"),
      "📦INDSMM Cheapest OFFER 📦 & Free at INDSMM"
    );
    assert.equal(
      normalizeProviderText("https://www.instagram.com/stories/smmbin_smm_panel/?vote=1"),
      "https://www.instagram.com/stories/indsmm.shop/?vote=1"
    );
    assert.equal(
      normalizeProviderText("Only username (e.g., smm_bin_panel )"),
      "Only username (e.g., indsmm.shop )"
    );
    assert.equal(
      normalizeProviderText("Instagram likes ⚡ Available Only On TMS ✨ & { TMS OWN SERVICE }"),
      "Instagram likes ⚡ Available Only On IndSmm ✨ & { IndSmm OWN SERVICE }"
    );
    assert.equal(
      normalizeProviderText("https://www.instagram.com/stories/Themainsmmprovider/?vote=2"),
      "https://www.instagram.com/stories/indsmm.shop/?vote=2"
    );
  });

  it("classifies normalized service categories into supported platforms", () => {
    assert.equal(
      detectPlatformFromService("IG Followers Non Drop", "Instagram Old Accounts"),
      "Instagram"
    );
    assert.equal(
      detectPlatformFromService("YouTube Watchtime New", "YouTube AdWords Views"),
      "YouTube"
    );
    assert.equal(
      detectPlatformFromService("Facebook Followers Ultra Cheap", "FB Page Likes"),
      "Facebook"
    );
    assert.equal(
      detectPlatformFromService("TG Members", "Telegram Channel Post Views"),
      "Telegram"
    );
    assert.equal(
      detectPlatformFromService("TikTok Views", "TikTok Followers"),
      "TikTok"
    );
    assert.equal(
      detectPlatformFromService("Twitter Retweets", "X Followers"),
      "Twitter/X"
    );
    assert.equal(
      detectPlatformFromService("WhatsApp Channel Members", "WhatsApp Poll Votes"),
      "Other"
    );
  });

  it("calculates exact 3x selling INR price per 1000 units with floor", () => {
    assert.equal(computeSellingRate(9.790049, 3), 29.37);
    assert.equal(computeSellingRate(10, 3), 30);
    assert.equal(computeSellingRate(0.05747, 3), 0.17);
    assert.equal(computeSellingRate(0, 3), 0.03);
  });

  it("maps upstream service types, delivery minutes, and boolean flags", () => {
    assert.equal(mapProviderServiceType("Custom Comments"), "custom_comments");
    assert.equal(mapProviderServiceType("Mentions with Hashtags"), "default");
    assert.equal(mapProviderServiceType("Drip Feed"), "drip_feed");
    assert.equal(mapProviderServiceType("Package"), "package");

    assert.equal(formatAverageTime(0), "");
    assert.equal(formatAverageTime(162), "2 hours and 42 minutes");
    assert.equal(formatAverageTime("2 hours and 42 minutes"), "2 hours and 42 minutes");
    assert.equal(formatAverageTime("Not enough data"), "");

    assert.equal(formatEstimatedDelivery(0), "Instant – 6 Hours");
    assert.equal(formatEstimatedDelivery(15), "15 minutes");
    assert.equal(formatEstimatedDelivery(295), "4 hours and 55 minutes");
    assert.equal(formatEstimatedDelivery(2880), "2 days");

    assert.equal(parseRemoteBool(true), true);
    assert.equal(parseRemoteBool("1"), true);
    assert.equal(parseRemoteBool(false), false);
    assert.equal(parseRemoteBool("false"), false);
    assert.equal(
      resolveProviderRefillFlag(true, "Fast YouTube Bot Subscribers | NO Guarantee [ ⚠️ NO REFILL ]"),
      false
    );
    assert.equal(
      resolveProviderRefillFlag(true, "Facebook Views | Lifetime Refill ♻️"),
      true
    );
    assert.equal(
      normalizeProviderText("Facebook Page &amp;amp; Profile &#9888;&#65039;"),
      "Facebook Page & Profile ⚠️"
    );
  });

  it("overrides auto-detected platform when provider targetPlatform is configured", () => {
    assert.equal(
      resolveProviderSyncPlatform(
        "Best Service",
        "Instagram Followers",
        "Instagram Video Views"
      ),
      "Best Service"
    );
    assert.equal(
      resolveProviderSyncPlatform(
        "Instagram Comment",
        "Instagram Normal Comments",
        "Custom Comments"
      ),
      "Instagram Comment"
    );
    assert.equal(
      resolveProviderSyncPlatform("", "YouTube Views", "YouTube Shorts"),
      "YouTube"
    );
  });
});

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  calculateSmartComboPricing,
  calculateSmartComboQuantities,
  normalizeMediaNode,
  parseInstagramTarget,
  summarizeInstagramMediaStats,
} from "../lib/smartCombo";
import {
  adminSmartComboConfigSchema,
  extractSmartComboAnalyzeItems,
  extractSmartComboOrderItems,
  smartComboAnalyzeSchema,
  smartComboOrderSchema,
} from "../lib/validation";

describe("Smart Combo Instagram Link Parsing", () => {
  it("parses reel, post, profile URLs, and handles while rejecting invalid/external targets", () => {
    const reel = parseInstagramTarget("https://www.instagram.com/reel/Cxyz123/?igsh=abc");
    assert.equal(reel.valid, true);
    assert.equal(reel.kind, "reel");
    assert.equal(reel.shortcode, "Cxyz123");
    assert.equal(reel.normalizedUrl, "https://www.instagram.com/reel/Cxyz123/");

    const userReel = parseInstagramTarget("https://instagram.com/indsmm.shop/reel/Code99/");
    assert.equal(userReel.valid, true);
    assert.equal(userReel.kind, "reel");
    assert.equal(userReel.username, "indsmm.shop");
    assert.equal(userReel.shortcode, "Code99");

    const post = parseInstagramTarget("https://instagram.com/p/PostABC/");
    assert.equal(post.valid, true);
    assert.equal(post.kind, "post");
    assert.equal(post.shortcode, "PostABC");

    const profile = parseInstagramTarget("@indsmm.shop");
    assert.equal(profile.valid, true);
    assert.equal(profile.kind, "profile");
    assert.equal(profile.username, "indsmm.shop");

    const reserved = parseInstagramTarget("https://www.instagram.com/explore/");
    assert.equal(reserved.valid, false);

    const external = parseInstagramTarget("https://youtube.com/@AnjanZV");
    assert.equal(external.valid, false);
  });
});

describe("Smart Combo Quantity & Dynamic Service Pricing", () => {
  it("aggregates recent public reel stats ignoring missing view fields on static posts", () => {
    const stats = summarizeInstagramMediaStats([
      { shortcode: "1", permalink: "https://www.instagram.com/reel/1/", mediaType: "reel", views: 100, likes: 12 },
      { shortcode: "2", permalink: "https://www.instagram.com/reel/2/", mediaType: "reel", views: 100, likes: 10 },
      { shortcode: "3", permalink: "https://www.instagram.com/p/3/", mediaType: "image", views: null, likes: 8 },
    ]);
    assert.equal(stats.avgViews, 100);
    assert.equal(stats.avgLikes, 10);
    assert.equal(stats.sampleCount, 3);

    const normalized = normalizeMediaNode({
      code: "Dg-M8qSNDZk",
      is_video: true,
      play_count: null,
      video_view_count: 100,
      like_count: "",
      metrics: { like_count: 14 },
    });
    assert.equal(normalized?.views, 100);
    assert.equal(normalized?.likes, 14);
    assert.equal(normalized?.permalink, "https://www.instagram.com/reel/Dg-M8qSNDZk/");
  });

  it("calculates 110 views for 100 avg views at +10% and respects service minimums", () => {
    const res = calculateSmartComboQuantities({
      avgViews: 100,
      avgLikes: null,
      viewsBoostPercent: 10,
      likesBoostPercent: 10,
      likesToViewsRatioPercent: 10,
      viewsMin: 100,
      viewsMax: 1000000000,
      likesMin: 10,
      likesMax: 500000,
    });
    assert.equal(res.recommendedViews, 110);
    assert.equal(res.recommendedLikes, 11);
    assert.equal(res.viewsClampedToMin, false);
    assert.equal(res.likesClampedToMin, false);

    const boostedLikes = calculateSmartComboQuantities({
      avgViews: 500,
      avgLikes: 40,
      viewsBoostPercent: 10,
      likesBoostPercent: 10,
      likesToViewsRatioPercent: 10,
      viewsMin: 100,
      viewsMax: 1000000000,
      likesMin: 10,
      likesMax: 500000,
    });
    assert.equal(boostedLikes.recommendedViews, 550);
    assert.equal(boostedLikes.recommendedLikes, 44);

    const clamped = calculateSmartComboQuantities({
      avgViews: 20,
      avgLikes: 3,
      viewsBoostPercent: 10,
      likesBoostPercent: 10,
      likesToViewsRatioPercent: 10,
      viewsMin: 100,
      viewsMax: 1000000000,
      likesMin: 10,
      likesMax: 500000,
    });
    assert.equal(clamped.recommendedViews, 100);
    assert.equal(clamped.recommendedLikes, 10);
    assert.equal(clamped.viewsClampedToMin, true);
    assert.equal(clamped.likesClampedToMin, true);

    const subtracted = calculateSmartComboQuantities({
      avgViews: 1000,
      currentPostViews: 400,
      avgLikes: 100,
      currentPostLikes: 30,
      viewsBoostPercent: 10,
      likesBoostPercent: 10,
      likesToViewsRatioPercent: 10,
      viewsMin: 100,
      viewsMax: 1000000000,
      likesMin: 10,
      likesMax: 500000,
    });
    assert.equal(subtracted.targetViews, 1100);
    assert.equal(subtracted.netNeededViews, 700);
    assert.equal(subtracted.recommendedViews, 700);
    assert.equal(subtracted.targetLikes, 110);
    assert.equal(subtracted.netNeededLikes, 80);
    assert.equal(subtracted.recommendedLikes, 80);
    assert.equal(subtracted.viewsAlreadyMet, false);

    const screenshotReel = calculateSmartComboQuantities({
      avgViews: 279412,
      currentPostViews: 279412,
      avgLikes: 2998,
      currentPostLikes: 2998,
      viewsBoostPercent: 10,
      likesBoostPercent: 10,
      likesToViewsRatioPercent: 10,
      viewsMin: 100,
      viewsMax: 1000000000,
      likesMin: 10,
      likesMax: 500000,
    });
    assert.equal(screenshotReel.targetViews, 307353);
    assert.equal(screenshotReel.netNeededViews, 27941);
    assert.equal(screenshotReel.recommendedViews, 27941);
    assert.equal(screenshotReel.targetLikes, 3298);
    assert.equal(screenshotReel.netNeededLikes, 300);
    assert.equal(screenshotReel.recommendedLikes, 300);

    const alreadyExceeded = calculateSmartComboQuantities({
      avgViews: 1000,
      currentPostViews: 2500,
      avgLikes: 100,
      currentPostLikes: 200,
      viewsBoostPercent: 10,
      likesBoostPercent: 10,
      likesToViewsRatioPercent: 10,
      viewsMin: 100,
      viewsMax: 1000000000,
      likesMin: 10,
      likesMax: 500000,
    });
    assert.equal(alreadyExceeded.netNeededViews, 0);
    assert.equal(alreadyExceeded.viewsAlreadyMet, true);
    assert.equal(alreadyExceeded.recommendedViews, 100);
    assert.equal(alreadyExceeded.netNeededLikes, 0);
    assert.equal(alreadyExceeded.likesAlreadyMet, true);
    assert.equal(alreadyExceeded.recommendedLikes, 10);
  });

  it("matches exact per-leg catalog service pricing from #5890 and #6095", () => {
    const pricing = calculateSmartComboPricing({
      viewsQuantity: 110,
      likesQuantity: 11,
      viewsPricePer1000: 0.3,
      likesPricePer1000: 38.83,
      viewsProviderRatePer1000: 0.099,
      likesProviderRatePer1000: 12.9431,
    });
    assert.equal(pricing.viewsCharge, 0.03);
    assert.equal(pricing.likesCharge, 0.43);
    assert.equal(pricing.totalCharge, 0.46);
    assert.ok(pricing.totalProviderCost > 0);
  });
});

describe("Smart Combo Payload Schemas", () => {
  it("validates analyze, order, and admin config inputs", () => {
    assert.equal(
      smartComboAnalyzeSchema.safeParse({
        link: "https://www.instagram.com/reel/Cxyz123/",
        manualAvgViews: 100,
      }).success,
      true
    );

    assert.equal(
      smartComboOrderSchema.safeParse({
        links: ["https://www.instagram.com/reel/Cxyz123/"],
        viewsQuantity: 110,
        likesQuantity: 11,
      }).success,
      true
    );

    assert.equal(
      smartComboOrderSchema.safeParse({
        links: [],
        viewsQuantity: 110,
        likesQuantity: 11,
      }).success,
      false
    );

    assert.equal(
      adminSmartComboConfigSchema.safeParse({
        smartComboViewsBoostPercent: 10,
        smartComboApiProvider: "rapidapi_ig_scraper",
      }).success,
      true
    );

    const batchAnalyze = smartComboAnalyzeSchema.safeParse({
      items: [
        { link: "https://www.instagram.com/reel/Dg9rLsLtb2G/" },
        { link: "https://www.instagram.com/reel/Dg-M8qSNDZk/" },
      ],
    });
    assert.equal(batchAnalyze.success, true);
    if (batchAnalyze.success) {
      assert.equal(extractSmartComboAnalyzeItems(batchAnalyze.data).length, 2);
    }

    const perLinkOrder = smartComboOrderSchema.safeParse({
      items: [
        {
          link: "https://www.instagram.com/reel/Dg9rLsLtb2G/",
          viewsQuantity: 307353,
          likesQuantity: 3298,
        },
        {
          link: "https://www.instagram.com/reel/Dg-M8qSNDZk/",
          viewsQuantity: 110,
          likesQuantity: 11,
        },
      ],
    });
    assert.equal(perLinkOrder.success, true);
    if (perLinkOrder.success) {
      const normalized = extractSmartComboOrderItems(perLinkOrder.data);
      assert.equal(normalized.length, 2);
      assert.equal(normalized[0].viewsQuantity, 307353);
      assert.equal(normalized[1].likesQuantity, 11);
    }

    const link1Price = calculateSmartComboPricing({
      viewsQuantity: 307353,
      likesQuantity: 3298,
      viewsPricePer1000: 0.3,
      likesPricePer1000: 38.83,
    });
    const link2Price = calculateSmartComboPricing({
      viewsQuantity: 110,
      likesQuantity: 11,
      viewsPricePer1000: 0.3,
      likesPricePer1000: 38.83,
    });
    assert.equal(link1Price.totalCharge, 220.27);
    assert.equal(link2Price.totalCharge, 0.46);
  });
});

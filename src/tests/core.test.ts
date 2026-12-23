import { describe, it } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import {
  decryptSecret,
  encryptSecret,
  hashPassword,
  safeEqual,
  sha256,
  verifyPassword,
} from "../lib/crypto";
import { signSessionToken, verifySessionToken } from "../lib/jwt";
import { isInsufficientFundsError, mapProviderStatus } from "../lib/providerClient";
import { checkRateLimit } from "../lib/rateLimit";
import {
  calculateDepositBreakdown,
  verifyRazorpayCheckoutSignature,
  verifyRazorpayWebhookSignature,
} from "../lib/razorpay";
import { normalizePhone } from "../lib/sms";
import { buildWhatsappHref } from "../components/WhatsAppIcon";
import {
  evaluateFollowerIncrease,
  extractInstagramUsername,
  isEligibleForInstagramPromo,
  normalizeInstagramHandleInput,
} from "../lib/instagramFollow";
import {
  calculateOrderPrice,
  decodeHtmlEntities,
  escapeRegex,
  getServerKeyFromProviderUrl,
  getServiceDisplayRate,
  isServiceIdHidden,
  isServiceRefillEnabled,
  roundInr,
} from "../lib/utils";
import {
  createOrderSchema,
  extractOrderLinks,
  normalizeCustomComments,
} from "../lib/validation";

describe("Security & Cryptography", () => {
  it("encrypts and decrypts secrets symmetrically with AES-256-GCM", () => {
    const raw = "provider_live_secret_987654321";
    const encrypted = encryptSecret(raw);
    assert.notEqual(encrypted, raw);
    assert.equal(encrypted.split(":").length, 3);
    assert.equal(decryptSecret(encrypted), raw);
  });

  it("hashes and verifies passwords via bcrypt", async () => {
    const hash = await hashPassword("StrongPass@2026");
    assert.equal(await verifyPassword("StrongPass@2026", hash), true);
    assert.equal(await verifyPassword("WrongPass", hash), false);
  });

  it("signs and verifies JWT session tokens", async () => {
    const token = await signSessionToken({
      sub: "507f1f77bcf86cd799439011",
      role: "admin",
      sessionVersion: 2,
    });
    const payload = await verifySessionToken(token);
    assert.ok(payload);
    assert.equal(payload.sub, "507f1f77bcf86cd799439011");
    assert.equal(payload.role, "admin");
    assert.equal(payload.sessionVersion, 2);
  });

  it("validates timing-safe comparisons and regex escaping", () => {
    assert.equal(safeEqual("abc123", "abc123"), true);
    assert.equal(safeEqual("abc123", "abc124"), false);
    assert.equal(escapeRegex("user+test.*"), "user\\+test\\.\\*");
    assert.equal(sha256("hello").length, 64);
  });
});

describe("Pricing, Coupons & Rate Limiting", () => {
  it("computes INR order prices and percentage/fixed coupon discounts accurately", () => {
    const base = calculateOrderPrice(2500, 49);
    assert.equal(base.subtotal, 122.5);
    assert.equal(base.discount, 0);
    assert.equal(base.total, 122.5);

    const pct = calculateOrderPrice(2500, 49, "percentage", 10, 10);
    assert.equal(pct.subtotal, 122.5);
    assert.equal(pct.discount, 10); // capped at maxDiscountAmount=10
    assert.equal(pct.total, 112.5);

    const fixed = calculateOrderPrice(500, 10, "fixed", 50);
    assert.equal(fixed.subtotal, 5);
    assert.equal(fixed.discount, 5); // never negative total
    assert.equal(fixed.total, 0);

    assert.equal(roundInr(10.005, 2), 10.01);

    const pkgRate = getServiceDisplayRate({
      minQuantity: 1,
      maxQuantity: 1,
      pricePer1000: 5000,
    });
    assert.equal(pkgRate.isFixedPackage, true);
    assert.equal(pkgRate.price, 5);
    assert.equal(pkgRate.unitLabel, "/ package");

    const stdRate = getServiceDisplayRate({
      minQuantity: 100,
      maxQuantity: 100000,
      pricePer1000: 26.58,
    });
    assert.equal(stdRate.isFixedPackage, false);
    assert.equal(stdRate.price, 26.58);
    assert.equal(stdRate.unitLabel, "/ 1,000");

    assert.equal(
      isServiceRefillEnabled({
        refillAvailable: true,
        name: "🚀 Fast YouTube Bot Subscribers| NO Guarantee [ ⚠️ NO REFILL ]",
      }),
      false
    );
    assert.equal(
      isServiceRefillEnabled({
        refillAvailable: true,
        name: "YouTube Likes [💯 No Drop] [♻️ 30 Days Refill]",
      }),
      true
    );
    assert.equal(
      decodeHtmlEntities("Facebook Page &amp;amp; Profile Followers &#9888;&#65039;"),
      "Facebook Page & Profile Followers ⚠️"
    );
  });

  it("enforces sliding-window rate limits", () => {
    const id = `test-limit-${Date.now()}`;
    assert.equal(checkRateLimit(id, 2, 60_000).allowed, true);
    assert.equal(checkRateLimit(id, 2, 60_000).allowed, true);
    const third = checkRateLimit(id, 2, 60_000);
    assert.equal(third.allowed, false);
    assert.equal(third.remaining, 0);
  });
});

describe("Razorpay Verification & Provider Status Mapping", () => {
  it("verifies Razorpay checkout and webhook HMAC-SHA256 signatures", () => {
    process.env.RAZORPAY_KEY_SECRET = "test_rzp_secret";
    process.env.RAZORPAY_WEBHOOK_SECRET = "test_webhook_secret";

    const orderId = "order_P9abc123";
    const paymentId = "pay_P9xyz789";
    const sig = crypto
      .createHmac("sha256", "test_rzp_secret")
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    assert.equal(
      verifyRazorpayCheckoutSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: sig,
      }),
      true
    );
    assert.equal(
      verifyRazorpayCheckoutSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: "tampered_sig",
      }),
      false
    );

    const rawWebhook = JSON.stringify({ event: "payment.captured" });
    const whSig = crypto
      .createHmac("sha256", "test_webhook_secret")
      .update(rawWebhook)
      .digest("hex");

    assert.equal(verifyRazorpayWebhookSignature(rawWebhook, whSig), true);
    assert.equal(verifyRazorpayWebhookSignature(rawWebhook, "bad"), false);
  });

  it("deducts 2% Razorpay gateway fee when calculating net wallet credit", () => {
    const dep100 = calculateDepositBreakdown(100, 2, 0);
    assert.equal(dep100.feeAmount, 2);
    assert.equal(dep100.netCredit, 98);

    const dep500 = calculateDepositBreakdown(500, 2, 0);
    assert.equal(dep500.feeAmount, 10);
    assert.equal(dep500.netCredit, 490);

    const dep10 = calculateDepositBreakdown(10, 2, 0);
    assert.equal(dep10.feeAmount, 0.2);
    assert.equal(dep10.netCredit, 9.8);
  });

  it("maps external SMM provider statuses cleanly", () => {
    assert.equal(mapProviderStatus("Pending"), "Pending");
    assert.equal(mapProviderStatus("In progress"), "In Progress");
    assert.equal(mapProviderStatus("Completed"), "Completed");
    assert.equal(mapProviderStatus("Canceled"), "Cancelled");
    assert.equal(mapProviderStatus("Partial"), "Partial");
    assert.equal(mapProviderStatus("Refunded"), "Refunded");

    assert.equal(isInsufficientFundsError("Not enough funds on balance"), true);
    assert.equal(isInsufficientFundsError("Insufficient balance"), true);
    assert.equal(isInsufficientFundsError("Low balance, please add funds"), true);
    assert.equal(isInsufficientFundsError("Invalid link format"), false);
  });

  it("normalizes Indian and international phone numbers for OTP signup", () => {
    assert.equal(normalizePhone("9876543210"), "+919876543210");
    assert.equal(normalizePhone("09876543210"), "+919876543210");
    assert.equal(normalizePhone("919876543210"), "+919876543210");
    assert.equal(normalizePhone("+91 98765 43210"), "+919876543210");
    assert.equal(normalizePhone("12345"), null);
  });

  it("formats WhatsApp deep links cleanly with India country code", () => {
    assert.equal(
      buildWhatsappHref("+91 94046 74152", "Hi support"),
      "https://wa.me/919404674152?text=Hi%20support"
    );
    assert.equal(
      buildWhatsappHref("9404674152", "Hi support"),
      "https://wa.me/919404674152?text=Hi%20support"
    );
  });

  it("extracts Instagram handles and evaluates follower-increase reward rules", () => {
    assert.equal(
      extractInstagramUsername("https://www.instagram.com/indsmm.shop/"),
      "indsmm.shop"
    );
    assert.equal(
      normalizeInstagramHandleInput("https://www.instagram.com/@demo_creator/?igsh=123"),
      "demo_creator"
    );

    assert.equal(
      isEligibleForInstagramPromo({
        claimed: false,
      }),
      true
    );
    assert.equal(
      isEligibleForInstagramPromo({
        claimed: true,
      }),
      false
    );

    const noGrowth = evaluateFollowerIncrease({
      baselineFollowers: 100,
      globalLastVerifiedFollowers: 100,
      currentFollowers: 100,
    });
    assert.equal(noGrowth.increased, false);

    const validFollow = evaluateFollowerIncrease({
      baselineFollowers: 100,
      globalLastVerifiedFollowers: 100,
      currentFollowers: 101,
    });
    assert.equal(validFollow.increased, true);
    assert.equal(validFollow.nextHighWaterMark, 101);

    const piggybackBlocked = evaluateFollowerIncrease({
      baselineFollowers: 100,
      globalLastVerifiedFollowers: 101,
      currentFollowers: 101,
    });
    assert.equal(piggybackBlocked.increased, false);

    const secondValidFollow = evaluateFollowerIncrease({
      baselineFollowers: 100,
      globalLastVerifiedFollowers: 101,
      currentFollowers: 102,
    });
    assert.equal(secondValidFollow.increased, true);
    assert.equal(secondValidFollow.nextHighWaterMark, 102);
  });
});

describe("Multi-Link Combo Order Validation", () => {
  it("accepts single link and multi-link payloads while rejecting invalid batches", () => {
    const single = createOrderSchema.safeParse({
      serviceId: "6290",
      link: "https://instagram.com/reel/abc123",
      quantity: 1,
    });
    assert.equal(single.success, true);
    if (single.success) {
      assert.deepEqual(extractOrderLinks(single.data), [
        "https://instagram.com/reel/abc123",
      ]);
    }

    const multi = createOrderSchema.safeParse({
      serviceId: "6290",
      links: [
        " https://instagram.com/reel/one ",
        "https://instagram.com/reel/two",
        "https://instagram.com/reel/three",
      ],
      quantity: 1,
    });
    assert.equal(multi.success, true);
    if (multi.success) {
      assert.deepEqual(extractOrderLinks(multi.data), [
        "https://instagram.com/reel/one",
        "https://instagram.com/reel/two",
        "https://instagram.com/reel/three",
      ]);
    }

    const emptyMissing = createOrderSchema.safeParse({
      serviceId: "6290",
      quantity: 1,
    });
    assert.equal(emptyMissing.success, false);

    const shortElement = createOrderSchema.safeParse({
      serviceId: "6290",
      links: ["https://instagram.com/reel/one", "hi"],
      quantity: 1,
    });
    assert.equal(shortElement.success, false);

    const tooManyLinks = createOrderSchema.safeParse({
      serviceId: "6290",
      links: Array.from({ length: 26 }, (_, i) => `https://instagram.com/reel/${i}`),
      quantity: 1,
    });
    assert.equal(tooManyLinks.success, false);
  });

  it("normalizes custom comments and hides service IDs for Instagram Comment", () => {
    const parsedComments = normalizeCustomComments([
      " Great post! ",
      "Line 1\n\nLine 2 ",
      "   ",
    ]);
    assert.deepEqual(parsedComments, ["Great post!", "Line 1", "Line 2"]);

    const customPayload = createOrderSchema.safeParse({
      serviceId: "6311",
      link: "https://instagram.com/p/test123",
      quantity: 2,
      comments: ["First comment", "Second comment"],
    });
    assert.equal(customPayload.success, true);

    assert.equal(isServiceIdHidden("Instagram Comment"), true);
    assert.equal(isServiceIdHidden("Instagram"), true);
    assert.equal(isServiceIdHidden("Combo Offer"), true);

    assert.equal(
      getServerKeyFromProviderUrl("https://themainsmmprovider.com/api/v2"),
      "server1"
    );
    assert.equal(
      getServerKeyFromProviderUrl("https://smmbin.com/api/v2"),
      "server2"
    );
    assert.equal(
      getServerKeyFromProviderUrl("https://easysmmpanel.com/api/v2"),
      "direct"
    );
  });
});

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  BRAND_NAME,
  buildMetadata,
  HOMEPAGE_SEO_DESCRIPTION,
  HOMEPAGE_SEO_TITLE,
  organizationJsonLd,
  websiteJsonLd,
} from "../lib/seo";

describe("Homepage & Brand SEO Metadata", () => {
  it("keeps homepage title concise, click-worthy, and brand-aligned", () => {
    assert.ok(HOMEPAGE_SEO_TITLE.startsWith("SMM Panel India"));
    assert.ok(HOMEPAGE_SEO_TITLE.includes(BRAND_NAME));
    assert.ok(HOMEPAGE_SEO_TITLE.length <= 60);
    assert.match(HOMEPAGE_SEO_TITLE, /SMM Panel India/i);
    assert.match(HOMEPAGE_SEO_TITLE, /IG|Instagram/i);
    assert.match(HOMEPAGE_SEO_TITLE, /Provider/i);
    assert.match(HOMEPAGE_SEO_TITLE, /₹1/);
    assert.match(HOMEPAGE_SEO_TITLE, /10rs Free/i);
    assert.doesNotMatch(HOMEPAGE_SEO_TITLE, /Indian SMM/i);
  });

  it("includes 10rs free for new user early in meta description within SERP limits", () => {
    assert.ok(HOMEPAGE_SEO_DESCRIPTION.startsWith("SMM Panel India"));
    assert.ok(HOMEPAGE_SEO_DESCRIPTION.includes(BRAND_NAME));
    assert.ok(HOMEPAGE_SEO_DESCRIPTION.includes("indsmm.shop"));
    assert.ok(HOMEPAGE_SEO_DESCRIPTION.length <= 160);
    const offerIdx = HOMEPAGE_SEO_DESCRIPTION.toLowerCase().indexOf(
      "10rs free for new user"
    );
    assert.ok(offerIdx >= 0, "Expected '10rs free for new user' in description");
    assert.ok(
      offerIdx + "10rs free for new user".length <= 120,
      "Expected '10rs free for new user' to fit before mobile truncation"
    );
    assert.match(HOMEPAGE_SEO_DESCRIPTION, /₹1/);
    assert.match(HOMEPAGE_SEO_DESCRIPTION, /genuine profile quality/i);
    assert.match(HOMEPAGE_SEO_DESCRIPTION, /reseller/i);
    assert.doesNotMatch(HOMEPAGE_SEO_DESCRIPTION, /Indian SMM/i);
  });

  it("emits consistent IND SMM brand identity across OG and JSON-LD schemas", () => {
    const meta = buildMetadata({
      title: HOMEPAGE_SEO_TITLE,
      absoluteTitle: true,
      description: HOMEPAGE_SEO_DESCRIPTION,
      path: "/",
    });
    assert.deepEqual(meta.title, { absolute: HOMEPAGE_SEO_TITLE });
    assert.equal(meta.openGraph?.siteName, BRAND_NAME);

    const org = organizationJsonLd();
    const site = websiteJsonLd();
    assert.equal(org.name, BRAND_NAME);
    assert.equal(site.name, BRAND_NAME);
    assert.ok(Array.isArray(site.alternateName));
  });
});

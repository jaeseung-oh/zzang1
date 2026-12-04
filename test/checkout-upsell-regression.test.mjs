import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const checkout = fs.readFileSync(
  new URL("../app/checkout/checkout-content.tsx", import.meta.url),
  "utf8",
);
const products = fs.readFileSync(
  new URL("../lib/course/application-products.ts", import.meta.url),
  "utf8",
);

test("checkout offers one-step basic-to-advanced and advanced-to-counseling upsells", () => {
  assert.match(products, /getUpsellProductForCheckout/);
  assert.match(products, /currentProduct\.price === APPLICATION_PRICES\.PREVENTION_ADVANCED/);
  assert.match(products, /APPLICATION_PRICES\.COUNSELING_COMPREHENSIVE/);
  assert.match(checkout, /upsellShownRef\.current = true/);
  assert.match(checkout, /source: "checkout_upsell"/);
});

test("upsell selection returns to checkout before agreement validation and payment", () => {
  const paymentClick = checkout.slice(checkout.indexOf("const handleCheckoutPaymentClick"), checkout.indexOf("const handleContinueCurrentCheckout"));
  assert.ok(paymentClick.indexOf("setUpsellModalOpen(true)") < paymentClick.indexOf("revealMissingAgreement()"));
  assert.doesNotMatch(checkout, /handleRequestPayment\(\{ categoryId: selectedCategoryId, product: nextProduct \}\)/);
  assert.match(checkout, /setSelectedProductId\(nextProduct\.id\)/);
  assert.match(checkout, /replaceCheckoutSelectionUrl\(selectedCategoryId, nextProduct\.id\)/);
});

test("upsell renders a mobile bottom sheet, fixed actions, price delta, and legal notice", () => {
  assert.match(checkout, /items-end justify-center/);
  assert.match(checkout, /max-h-\[85dvh\]/);
  assert.match(checkout, /env\(safe-area-inset-bottom\)/);
  assert.match(checkout, /기존 대비 \+/);
  assert.match(checkout, /특정한 수사·재판 결과나 양형상 유리한 판단을 보장하지 않습니다/);
  assert.match(checkout, /aria-label="추천 안내를 닫고 기존 과정으로 결제하기"/);
});

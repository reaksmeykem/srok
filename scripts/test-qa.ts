import assert from "node:assert/strict";
import { checkItem, visualLength, ZWSP } from "../packages/core/src/index";
import type { Glossary, TranslationItem } from "../packages/core/src/index";

const glossary: Glossary = { targetLocale: "km", tone: "formal", entries: [] };

function item(source: string, translation: string): TranslationItem {
  return { key: "k", source, translation, status: "draft", qa: [] };
}
const codes = (source: string, translation: string) => checkItem(item(source, translation), glossary).map((f) => f.code);

assert.deepEqual(codes("Add to cart", "បន្ថែម្តង"), []);
assert.deepEqual(codes("Continue", "បន្ត ទៅមុខ"), ["khmer-space"]);
assert.deepEqual(codes("Continue", `បន្ត${ZWSP}ទៅមុខ`), []);
assert.deepEqual(codes("Continue", `បន្ត${ZWSP}ទៅមុខ`), []);
assert.deepEqual(
  codes("Your order has been placed successfully", `ការកម្ម៉ង់របស់អ្នកត្រូវបានដាក់ដោយជោគជ័យាបញ្ជាក់`),
  ["missing-zwsp"],
);
assert.deepEqual(codes("Order 3 items", `កម្ម៉ង់${ZWSP}3${ZWSP}៣${ZWSP}មុខ`), ["mixed-digits"]);
assert.deepEqual(codes("Order 3 items", `កម្ម៉ង់${ZWSP}៣${ZWSP}មុខ`), []);
assert.ok(visualLength("កម្ម៉ង់") === 4, "combining marks do not add width");
assert.deepEqual(codes("Order", "Order"), ["untranslated", "no-khmer"]);

console.log("qa tests passed");

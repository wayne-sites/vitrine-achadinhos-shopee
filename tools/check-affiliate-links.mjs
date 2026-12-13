import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const catalogPath = new URL("../products.json.gz", import.meta.url);
const raw = gunzipSync(readFileSync(catalogPath));
const products = JSON.parse(raw.toString("utf8"));

assert.ok(Array.isArray(products), "O catálogo precisa ser um array.");
assert.ok(products.length > 0, "O catálogo não pode estar vazio.");

const counts = new Map();
const invalid = [];
let missingLink = 0;

function isShopeeAffiliateUrl(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const allowedHost =
      host === "shope.ee" ||
      host === "shopee.com.br" ||
      host.endsWith(".shopee.com.br");
    return url.protocol === "https:" && allowedHost;
  } catch {
    return false;
  }
}

for (let index = 0; index < products.length; index += 1) {
  const product = products[index];
  if (!product || typeof product !== "object") {
    invalid.push({ index, reason: "invalid_product" });
    continue;
  }

  if (typeof product.u !== "string" || !product.u.trim()) {
    missingLink += 1;
    continue;
  }

  try {
    const url = new URL(product.u);
    counts.set(url.hostname.toLowerCase(), (counts.get(url.hostname.toLowerCase()) ?? 0) + 1);
  } catch {
    invalid.push({ index, reason: "invalid_url" });
    continue;
  }

  if (!isShopeeAffiliateUrl(product.u)) {
    invalid.push({ index, reason: "untrusted_affiliate_host" });
  }
}

console.log(`CATALOG_PRODUCTS=${products.length}`);
console.log(`CATALOG_LINKS_MISSING=${missingLink}`);
console.log("AFFILIATE_HOSTS=" + JSON.stringify(Object.fromEntries([...counts].sort())));
console.log(`INVALID_LINKS=${invalid.length}`);

assert.equal(invalid.length, 0, "Há links inválidos ou fora dos domínios oficiais da Shopee.");
assert.ok(products.length >= 1000, "O catálogo ficou inesperadamente pequeno.");
console.log("[SHOPEE CATALOG AUDIT] OK");

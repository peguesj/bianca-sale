#!/usr/bin/env node
// Update the sale site in one step.
//   node tools/update.mjs                 rebuild search data, no-script list and counts from ITEMS
//   node tools/update.mjs changes.json    apply changes first, then rebuild
// changes.json (every key optional):
//   {"price": {"egg": 62}, "sold": ["rabbitr1"], "gone": ["sonyf5000"], "remove": ["upliftdesk"],
//    "note": "What changed, for the owner changelog"}
//   sold = counts in sales, gone = shows as sold but not counted, remove = kept or withdrawn
// Prints the same edits as JSON (old_text/new_text) so they can be sent to the claude.ai sale page.
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const FILE = path.join(ROOT, "index.html");
const html = fs.readFileSync(FILE, "utf8");
const at = html.indexOf("const UPDATED = ");
if (at < 0) throw Error("const UPDATED not found");
let head = html.slice(0, at), js = html.slice(at);
const ch = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2], "utf8")) : {};
const edits = [];
const swap = (a, b) => { const n = js.split(a).length - 1; if (n !== 1) throw Error(`${n} matches, need 1: ${a.slice(0, 100)}`); js = js.replace(a, () => b); if (a !== b) edits.push({old_text: a, new_text: b}); };
const read = () => { const m = js.match(/const ITEMS = (\[[\s\S]*?\n\]);\s*const CATS/); if (!m) throw Error("ITEMS not found"); return (0, eval)(m[1]); };
// The text of an item from its id up to and including its status
const seg = id => { const m = js.match(new RegExp(`id:"${id}", cat:[\\s\\S]{0,600}?status:"\\w+"`)); if (!m) throw Error("no item " + id); return m[0]; };
const dropPay = (id, repriced) => { const m = js.match(/const PAYPAL = (\{.*?\});/), p = (0, eval)(`(${m[1]})`); if (!p[id]) return;
  const e = `"${id}":"${p[id]}"`; swap(m[1].includes(e + ",") ? e + "," : "," + e, "");
  if (repriced) swap("const PAYPAL = {", `/* off, set the amount in PayPal before adding back: ${id} ${p[id]} */\nconst PAYPAL = {`); };
for (const [id, price] of Object.entries(ch.price || {})) {
  const o = seg(id), old = +o.match(/price:(\d+(?:\.\d+)?)/)[1]; if (old === price) continue;
  swap(o, o.replace(/price:\d+(?:\.\d+)?/, `price:${price}` + (/\bwas:/.test(o) || price > old ? "" : `, was:${old}`))); dropPay(id, true);
}
for (const [ids, extra] of [[ch.sold || [], ""], [ch.gone || [], ", countInSales:false"]])
  for (const id of ids) { const o = seg(id); swap(o, o.replace(/status:"\w+"/, 'status:"sold"' + extra)); dropPay(id); }
for (const id of ch.remove || []) {
  const m = js.match(new RegExp(`  \\{\\n    id:"${id}", cat:[\\s\\S]*?\\n  \\},\\n`)) || js.match(new RegExp(`  \\{ ?id:"${id}", cat:.*\\},\\n`));
  if (!m) throw Error("no item block " + id); swap(m[0], ""); dropPay(id);
}
const now = new Date(), tz = {timeZone: "America/New_York"};
if (edits.length) {
  const day = now.toLocaleDateString("en-US", {...tz, month: "short", day: "numeric", year: "numeric"});
  const u = js.match(/const UPDATED = "[^"]*"/)[0]; if (u !== `const UPDATED = "${day}"`) swap(u, `const UPDATED = "${day}"`);
  const iso = now.toLocaleDateString("en-CA", tz);
  swap("const CHANGELOG = [\n", `const CHANGELOG = [\n  ${JSON.stringify({v: `${iso}.${Math.floor(now / 1000)}`, at: now.toISOString(), date: day, types: ["price", "sold"], title: ch.note || "Prices and status updated", items: [ch.note || "Updated with tools/update.mjs"]})},\n`);
}
const ITEMS = read(), av = ITEMS.filter(i => i.status === "available"), seen = new Set();
for (const i of ITEMS) {
  if (seen.has(i.id)) throw Error("duplicate id " + i.id); seen.add(i.id);
  for (const p of i.photos) if (!fs.existsSync(path.join(ROOT, "img", p + ".jpg"))) throw Error(`missing photo ${p} (${i.id})`);
}
const LAB = {tech: "Tech and audio", music: "Music gear", furniture: "Furniture", home: "Home", kitchen: "Kitchen", books: "Books", hobby: "Hobby", plants: "Plants", fitness: "Fitness", pets: "Pets"};
const URL_ = "https://biajpg.behold.digital/", esc = x => x.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const ld = {"@context": "https://schema.org", "@type": "ItemList", name: "Bianca's Moving Sale", url: URL_, numberOfItems: av.length, itemListElement: av.map((i, k) => ({"@type": "ListItem", position: k + 1, item: {"@type": "Product", name: i.title, category: LAB[i.cat], description: i.desc, image: `${URL_}img/${i.photos[0]}.jpg`, offers: {"@type": "Offer", price: String(i.price), priceCurrency: "USD", availability: "https://schema.org/InStock", itemCondition: "https://schema.org/" + (/^New/.test(i.condition) ? "NewCondition" : "UsedCondition"), url: URL_}}}))};
const once = (rx, f) => { if (!rx.test(head)) throw Error("not found: " + rx); head = head.replace(rx, f); };
once(/(<script type="application\/ld\+json" id="ssr-ld">).*?(<\/script>)/, (_, a, b) => a + JSON.stringify(ld).replace(/</g, "\\u003c") + b);
once(/(<section id="ssr-items"[^>]*><h2>)\d+( items still available<\/h2><p>.*?<\/p>).*?(<\/section><\/noscript>)/, (_, a, b, c) => a + av.length + b + Object.entries(LAB).map(([k, l]) => { const L = av.filter(i => i.cat === k); return L.length ? `<h3>${l}</h3><ul>${L.map(i => `<li><strong>${esc(i.title)}</strong>: $${i.price} (${esc(i.condition)}). ${esc(i.desc)}</li>`).join("")}</ul>` : ""; }).join("") + c);
head = head.replace(/\d+ items left \(/g, `${av.length} items left (`);
fs.writeFileSync(FILE, head + js);
const sm = path.join(ROOT, "sitemap.xml"); fs.writeFileSync(sm, fs.readFileSync(sm, "utf8").replace(/<lastmod>.*?</, `<lastmod>${now.toLocaleDateString("en-CA", tz)}<`));
console.error(`${ITEMS.length} items: ${av.length} available, ${ITEMS.filter(i => i.status === "sold").length} sold`);
if (edits.length) console.log(JSON.stringify(edits, null, 1));

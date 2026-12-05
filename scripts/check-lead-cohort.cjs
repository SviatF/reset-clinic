// Tests the real TypeScript implementation using the repository's installed
// TypeScript transpiler. Works with Node 20 CI; no extra runtime dependency.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const ts = require("typescript");

const source = fs.readFileSync(path.join(__dirname, "../lib/lead-cohort.ts"), "utf8");
const output = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const loaded = { exports: {} };
new Function("module", "exports", "require", output)(loaded, loaded.exports, require);
const { kyivMonth, revenueForLead, canBackdateGa4 } = loaded.exports;

assert.equal(kyivMonth("2026-11-30T21:59:59Z"), "2026-11");
assert.equal(kyivMonth("2026-11-30T22:00:00Z"), "2026-12");
assert.equal(kyivMonth("2026-03-31T20:59:59Z"), "2026-03");
assert.equal(kyivMonth("2026-03-31T21:00:00Z"), "2026-04");
assert.equal(kyivMonth("2026-10-31T21:59:59Z"), "2026-10");
assert.equal(kyivMonth("2026-10-31T22:00:00Z"), "2026-11");

const lead = "2026-12-01T09:00:00+02:00";
const payment = (id, paidAt, amountKopiykas, status = "paid") =>
  ({ id, paidAt, amountKopiykas, currency: "UAH", status, source: "cliniccards" });

const result = revenueForLead(lead, [
  payment("before", "2026-12-01T08:59:59+02:00", 1000),
  payment("dec12", "2026-12-12T12:00:00+02:00", 180000),
  payment("dec12", "2026-12-12T12:00:00+02:00", 180000), // duplicate ID
  payment("jan05", "2027-01-05T11:00:00+02:00", 250000),
  payment("void", "2026-12-13T11:00:00+02:00", 80000, "void"),
]);
assert.equal(result.leadMonth, "2026-12");
assert.equal(result.cohortKopiykas, 180000);
assert.equal(result.laterKopiykas, 250000);
assert.equal(result.lifetimeKopiykas, 430000);
assert.equal(result.cohortPayments, 1);
assert.equal(result.laterPayments, 1);
assert.deepEqual(result.paymentsByMonth, { "2026-12": 180000, "2027-01": 250000 });

const gaNow = new Date("2026-12-13T12:00:00Z");
assert.equal(canBackdateGa4("2026-12-12T12:00:00Z", gaNow), true);
assert.equal(canBackdateGa4("2026-12-09T11:59:59Z", gaNow), false);
assert.equal(canBackdateGa4("2026-12-14T00:00:00Z", gaNow), false);
console.log("Lead cohort tests: PASS (Kyiv boundaries, dedupe, LTV, 72h GA4)");

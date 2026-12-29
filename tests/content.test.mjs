import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  recordSchema,
  publishable,
  reviewers,
  editors,
} from "../server/src/policy.ts";
const records = JSON.parse(
  readFileSync(new URL("../shared/content.json", import.meta.url), "utf8"),
);
const quizzes = JSON.parse(
  readFileSync(new URL("../shared/quiz.json", import.meta.url), "utf8"),
);
test("all records conform to API schema and have unique stable IDs", () => {
  assert.equal(new Set(records.map((r) => r.id)).size, records.length);
  for (const r of records) assert.ok(recordSchema.safeParse(r).success, r.id);
});
test("exactly six traditional quarters", () =>
  assert.deepEqual(
    records
      .filter((r) => r.kind === "quarter")
      .map((r) => r.title)
      .sort(),
    ["Iremo", "Moore", "Ilode", "Ilare", "Okerewe", "Iraye"].sort(),
  ));
test("thirteen distinct early settlements", () =>
  assert.equal(records.filter((r) => r.kind === "settlement").length, 13));
test("living, deceased and uncertain biographies represented", () => {
  for (const life of ["living", "deceased", "unknown"])
    assert.ok(records.some((r) => r.kind === "person" && r.life === life));
});
test("published archive excludes unverified evidence", () => {
  for (const r of records.filter((r) => r.verification !== "needs-review"))
    assert.ok(publishable(r), r.id);
  assert.equal(publishable({ sources: [], verification: "sourced" }), false);
  assert.equal(
    publishable({ sources: [{}], verification: "unverified" }),
    false,
  );
});
test("editor roles cannot publish except reviewer roles", () => {
  assert.ok(editors.includes("historian"));
  assert.ok(!reviewers.includes("historian"));
  assert.ok(!reviewers.includes("content-admin"));
  assert.ok(reviewers.includes("cultural-reviewer"));
});
test("bad URL, quarter, ID and coordinates rejected", () => {
  const r = records[0];
  for (const patch of [
    { id: "../evil" },
    { quarter: "Unknown" },
    { latitude: 100 },
    { sources: [{ label: "Bad", url: "javascript:alert(1)" }] },
  ])
    assert.equal(recordSchema.safeParse({ ...r, ...patch }).success, false);
});
test("quiz answers reference existing evidence", () => {
  for (const q of quizzes) {
    assert.ok(q.answer >= 0 && q.answer < q.options.length);
    assert.ok(records.some((r) => r.id === q.record));
  }
});
test("media rights are required", () => {
  assert.equal(
    recordSchema.safeParse({
      ...records[0],
      media: [
        {
          id: "0123456789abcdef01234567",
          mime: "image/jpeg",
          caption: "test",
          rights: "",
        },
      ],
    }).success,
    false,
  );
});

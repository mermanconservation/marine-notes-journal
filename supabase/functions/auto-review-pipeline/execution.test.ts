import { assertEquals, assertRejects } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { classifyUrlStatus, mapBounded, progressPercent } from "./execution.ts";

Deno.test("runs checks concurrently without exceeding the worker bound and preserves result order", async () => {
  let active = 0;
  let peak = 0;
  const values = await mapBounded([1, 2, 3, 4, 5, 6], 3, async (n: number) => {
    active++; peak = Math.max(peak, active);
    await new Promise((resolve) => setTimeout(resolve, 5));
    active--;
    return n * 2;
  });
  assertEquals(peak, 3);
  assertEquals(values, [2, 4, 6, 8, 10, 12]);
});

Deno.test("does not start further checks after an upstream denial", async () => {
  const started: number[] = [];
  await assertRejects(() => mapBounded([1, 2, 3], 1, async (n: number) => {
    started.push(n);
    throw new Error("Access denied");
  }), Error, "Access denied");
  assertEquals(started, [1]);
});

Deno.test("progress reflects completed checks rather than a timer", () => {
  assertEquals(progressPercent(0), 0);
  assertEquals(progressPercent(3), 45);
  assertEquals(progressPercent(6), 90);
});

Deno.test("a website refusing automated checks (403) is not a broken reference", () => {
  assertEquals(classifyUrlStatus(403), "blocked");
  assertEquals(classifyUrlStatus(429), "blocked");
});

Deno.test("only a real not-found counts as a broken reference link", () => {
  assertEquals(classifyUrlStatus(404), "HTTP 404");
  assertEquals(classifyUrlStatus(null), "unknown");
  assertEquals(classifyUrlStatus(503), "unknown");
});

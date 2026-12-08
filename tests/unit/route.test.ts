import { describe, expect, it } from "vitest";
import { isSampleRoute, navigate, readRoute } from "../../src/lib/route";

describe("readRoute", () => {
  it("reads a plain route", () => {
    const route = readRoute("#/reading/2026-12-03");
    expect(route.segments).toEqual(["reading", "2026-12-03"]);
    expect(route.path).toBe("reading/2026-12-03");
    expect(route.sample).toBe(false);
  });

  it("reads query values", () => {
    const route = readRoute("#/safety?mode=high&date=2026-12-03");
    expect(route.segments).toEqual(["safety"]);
    expect(route.query.get("mode")).toBe("high");
    expect(route.query.get("date")).toBe("2026-12-03");
  });

  it("strips the sample prefix", () => {
    const route = readRoute("#/sample/time/future");
    expect(route.sample).toBe(true);
    expect(route.segments).toEqual(["time", "future"]);
    expect(route.path).toBe("time/future");
  });

  it("accepts an empty sample root", () => {
    expect(readRoute("#/sample").segments).toEqual([]);
    expect(readRoute("#/sample").sample).toBe(true);
  });

  it("handles an empty hash", () => {
    expect(readRoute("").segments).toEqual([]);
    expect(readRoute("#").sample).toBe(false);
  });
});

describe("navigate", () => {
  it("keeps the sample prefix when sample mode is open", () => {
    window.location.hash = "#/sample/time/future";
    navigate("/today");
    expect(isSampleRoute()).toBe(true);
    expect(window.location.hash).toBe("#/sample/today");
  });

  it("does not add the sample prefix outside sample mode", () => {
    window.location.hash = "#/today";
    navigate("/calendar");
    expect(window.location.hash).toBe("#/calendar");
  });

  it("does not duplicate the prefix when one is already given", () => {
    window.location.hash = "#/sample/time";
    navigate("#/sample/calendar");
    expect(window.location.hash).toBe("#/sample/calendar");
  });
});

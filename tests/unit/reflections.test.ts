import { it, expect } from "vitest";
import { appData, entry, observation } from "../helpers";
import { ask, insights, memories, pages } from "../../src/lib/reflections";
import { normalizeData } from "../../src/lib/storage";

const today = "2026-12-08";
const dates = [today, "2026-12-01", "2026-11-08"];
const quote = "I walked today.";
const data = appData({
  entries: dates.map(d => entry(d,quote)),
  observations: dates.map(d=>observation(d,"walking","good",{quote})),
  moods: {[today]:"Calm","2026-12-01":"Calm"}
});
it("keeps mood counts restricted to paired days",()=>{
  expect(insights(data,pages(data,today))[0].summary).toContain("2 of 2");
  expect(normalizeData(data)?.moods).toEqual(data.moods);
});
it("finds week and month memories and excludes sensitive pages",()=>{
  expect(memories(pages(data,today),today)).toHaveLength(2);
  expect(pages(appData({entries:[entry(today,"Private",{safetySaved:true})]}),today)).toHaveLength(0);
});
it("grounds answers in matching pages",()=>{
  const e = entry(today,"I smoked after lunch. I enjoyed reading. I felt proud of myself.");
  expect(ask(data,[e],today,"When do I usually smoke?")[0].summary).toContain("after lunch");
  expect(ask(data,[e],today,"What activities do I enjoy most?")[0].summary).toContain("reading");
  expect(ask(data,[e],today,"When did I last mention feeling proud of myself?")[0].sources).toEqual([e]);
  expect(ask(data,[e],today,"skiing")).toEqual([]);
});

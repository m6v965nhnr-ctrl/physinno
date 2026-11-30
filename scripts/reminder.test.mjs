// scripts/reminder.test.mjs  node --test scripts/reminder.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { parseReminderTime } from "../src/lib/reminderTime.ts";

test("時刻の読み取り", () => {
  assert.deepEqual(parseReminderTime("19:00"), { hour: 19, minute: 0 });
  assert.deepEqual(parseReminderTime("07:05"), { hour: 7, minute: 5 });
  for (const v of ["", "24:00", "12:60", "7:5", "abc", "19:00:00"]) assert.equal(parseReminderTime(v), null, v);
});

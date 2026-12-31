import { expect, test } from "bun:test";
import { twemojiName } from "../src/lib/emoji";

test("twemojiName は Twemoji のファイル名にする", () => {
  expect(twemojiName("🐹")).toBe("1f439");
  expect(twemojiName("❤️")).toBe("2764");
  expect(twemojiName("🏳️‍🌈")).toBe("1f3f3-fe0f-200d-1f308");
});

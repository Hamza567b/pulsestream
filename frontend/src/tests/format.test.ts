import { formatTime } from "../format";

describe("formatTime", () => {
  it("formats minutes and seconds", () => expect(formatTime(142)).toBe("2:22"));
  it("formats hours", () => expect(formatTime(3725)).toBe("1:02:05"));
  it("clamps negatives", () => expect(formatTime(-5)).toBe("0:00"));
});

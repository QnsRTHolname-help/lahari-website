import { describe, expect, test } from "vitest";
import { jointPath } from "../../lib/joint";

describe("jointPath", () => {
  test("is a plain rectangle without a joint", () => {
    expect(jointPath({})).toBe("polygon(0 0, 100% 0, 100% 100%, 0 100%)");
  });

  test.each([[{ tail: "right" }], [{ tail: "bottom" }], [{ socket: "left" }], [{ socket: "top" }]] as const)(
    "adds the four corners of a dovetail for %j",
    (joint) => {
      expect(jointPath(joint).match(/--joint-neck/g)).toHaveLength(2);
      expect(jointPath(joint).match(/--joint-end/g)).toHaveLength(2);
    },
  );

  test("cuts the socket wider than the tail, so a gap shows between two photos", () => {
    expect(jointPath({ tail: "bottom" })).not.toContain("--joint-gap");
    expect(jointPath({ socket: "top" })).toContain("--joint-gap");
  });
});

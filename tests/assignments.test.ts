import { describe, expect, it } from "vitest";
import {
  assigneeIds,
  dropItems,
  dropParticipant,
  setItemAssignees,
  toggleAssignee,
} from "@/lib/assignments";

describe("toggleAssignee", () => {
  it("adds a participant to an unassigned item", () => {
    expect(toggleAssignee({}, "i1", "p1")).toEqual({ i1: ["p1"] });
  });

  it("appends to the existing assignees", () => {
    expect(toggleAssignee({ i1: ["p1"] }, "i1", "p2")).toEqual({ i1: ["p1", "p2"] });
  });

  it("removes a participant who is already assigned", () => {
    expect(toggleAssignee({ i1: ["p1", "p2"] }, "i1", "p1")).toEqual({ i1: ["p2"] });
  });

  it("drops the key once nobody is left", () => {
    expect(toggleAssignee({ i1: ["p1"] }, "i1", "p1")).toEqual({});
  });

  it("does not mutate the input", () => {
    const assignments = { i1: ["p1"] };
    toggleAssignee(assignments, "i1", "p2");
    expect(assignments).toEqual({ i1: ["p1"] });
  });
});

describe("setItemAssignees", () => {
  it("replaces the assignee list", () => {
    expect(setItemAssignees({ i1: ["p1"] }, "i1", ["p2", "p3"])).toEqual({ i1: ["p2", "p3"] });
  });

  it("clears an item when given no participants", () => {
    expect(setItemAssignees({ i1: ["p1"], i2: ["p2"] }, "i1", [])).toEqual({ i2: ["p2"] });
  });
});

describe("dropParticipant", () => {
  it("removes the participant from every item", () => {
    const assignments = { i1: ["p1", "p2"], i2: ["p1"], i3: ["p2"] };

    expect(dropParticipant(assignments, "p1")).toEqual({ i1: ["p2"], i3: ["p2"] });
  });
});

describe("dropItems", () => {
  it("removes assignments for deleted items only", () => {
    const assignments = { i1: ["p1"], i2: ["p2"] };

    expect(dropItems(assignments, ["i1"])).toEqual({ i2: ["p2"] });
  });
});

describe("assigneeIds", () => {
  it("returns an empty list for an unassigned item", () => {
    expect(assigneeIds({}, "i1")).toEqual([]);
    expect(assigneeIds({ i1: ["p1"] }, "i1")).toEqual(["p1"]);
  });
});

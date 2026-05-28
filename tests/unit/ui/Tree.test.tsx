import { describe, it, expect } from "vitest";
import { render } from "ink-testing-library";
import { Tree, type TreeItem } from "../../../src/ui/Tree.js";

describe("ui/Tree", () => {
  it("renders nested items with expand markers", () => {
    const items: TreeItem<object>[] = [
      {
        id: "f1",
        label: "auth",
        data: {},
        children: [
          { id: "r1", label: "login", data: {} },
          { id: "r2", label: "refresh", data: {} },
        ],
      },
      {
        id: "f2",
        label: "users",
        data: {},
        children: [{ id: "r3", label: "get-users", data: {} }],
      },
    ];
    const { lastFrame } = render(<Tree items={items} selectedId="r1" expanded={new Set(["f1"])} />);
    expect(lastFrame()).toMatchSnapshot();
  });
});

import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import {
  atom,
  useRecoilState,
  useRecoilValue,
  useResetRecoilState,
} from "../src/atom";

it("shares one value between components, updates from the last and resets", () => {
  const count = atom({ key: "count", default: 1 });
  const writer = renderHook(() => useRecoilState(count));
  const reader = renderHook(() => useRecoilValue(count));
  const reset = renderHook(() => useResetRecoilState(count));

  act(() => {
    writer.result.current[1]((n) => n + 1);
    writer.result.current[1]((n) => n + 1);
  });
  expect(reader.result.current).toBe(3);

  act(() => {
    reset.result.current();
  });
  expect(reader.result.current).toBe(1);
});

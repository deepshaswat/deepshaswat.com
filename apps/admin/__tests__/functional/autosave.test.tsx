import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const { saveDraft } = vi.hoisted(() => ({ saveDraft: vi.fn() }));
vi.mock("@repo/actions", () => ({ saveDraft, PostStatus: {} }));

import { postDataState, postState, useRecoilState } from "@repo/store";
import { useDraftAutosave } from "../../app/(auth)/_components/crud-posts/use-draft-autosave";

const loadedAt = new Date("2026-12-31T10:00:00Z");
const savedAt = new Date("2026-12-31T10:05:00Z");
const stored = (status: string) =>
  ({
    id: `post-${status}`,
    title: "Title",
    content: "as stored",
    status,
    updatedAt: loadedAt,
  }) as never;

function openEditor(status: string) {
  return renderHook(() => {
    const [, setPost] = useRecoilState(postState);
    const [, setData] = useRecoilState(postDataState);
    const note = useDraftAutosave(stored(status));
    return {
      note,
      load: () => {
        setData(stored(status));
        setPost((old) => ({ ...old, title: "Title", content: "as stored" }));
      },
      type: (content: string) => {
        setPost((old) => ({ ...old, content }));
      },
    };
  });
}
const wait = (ms: number): Promise<void> =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });

beforeEach(() => {
  vi.useFakeTimers();
  saveDraft.mockReset().mockResolvedValue({ savedAt });
});
afterEach(() => {
  vi.useRealTimers();
});

it("saves once, five seconds after the last key, with the version it knows", async () => {
  const { result, unmount } = openEditor("DRAFT");
  act(() => {
    result.current.load();
  });
  await wait(20000);
  expect(saveDraft).not.toHaveBeenCalled();

  act(() => {
    result.current.type("one");
  });
  await wait(4000);
  act(() => {
    result.current.type("one two");
  });
  await wait(4000);
  expect(saveDraft).not.toHaveBeenCalled();
  await wait(20000);
  expect(saveDraft).toHaveBeenCalledOnce();
  expect(saveDraft).toHaveBeenCalledWith(
    expect.objectContaining({ content: "one two", knownVersion: loadedAt }),
  );
  expect(result.current.note).toBe("Draft saved");

  act(() => {
    result.current.type("one two three");
  });
  unmount();
  expect(saveDraft).toHaveBeenLastCalledWith(
    expect.objectContaining({
      content: "one two three",
      knownVersion: savedAt,
    }),
  );
});

it("leaves a published post alone", async () => {
  const { result } = openEditor("PUBLISHED");
  act(() => {
    result.current.load();
  });
  act(() => {
    result.current.type("half a sentence");
  });
  await wait(20000);
  expect(saveDraft).not.toHaveBeenCalled();
});

it("stops and says so when a newer version is stored", async () => {
  saveDraft.mockResolvedValue({ savedAt: null });
  const { result, unmount } = openEditor("DRAFT");
  act(() => {
    result.current.load();
  });
  act(() => {
    result.current.type("old text and a word");
  });
  await wait(30000);
  unmount();
  expect(saveDraft).toHaveBeenCalledOnce();
  expect(result.current.note).toContain("newer version");
});

it("tries again after a failure", async () => {
  saveDraft.mockRejectedValueOnce(new Error("offline"));
  const { result } = openEditor("DRAFT");
  act(() => {
    result.current.load();
  });
  act(() => {
    result.current.type("typed offline");
  });
  await wait(5000);
  expect(result.current.note).toContain("trying again");
  await wait(5000);
  expect(saveDraft).toHaveBeenCalledTimes(2);
  expect(result.current.note).toBe("Draft saved");
});

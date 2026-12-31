import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const { updatePost } = vi.hoisted(() => ({ updatePost: vi.fn() }));

vi.mock("@repo/actions", () => ({
  createAuthor: vi.fn().mockResolvedValue({ id: "author-1", name: "A" }),
  createPost: vi.fn(),
  unpublishPost: vi.fn(),
  updatePost,
  PostStatus: { DRAFT: "DRAFT", PUBLISHED: "PUBLISHED" },
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("next/link", () => ({ default: () => null }));
vi.mock("@repo/ui", () => {
  const Plain = ({ children }: { children?: React.ReactNode }) => (
    <>{children}</>
  );
  return {
    Button: Plain,
    Label: Plain,
    Tooltip: Plain,
    TooltipContent: Plain,
    TooltipProvider: Plain,
    TooltipTrigger: Plain,
  };
});
vi.mock(
  "../../app/(auth)/_components/crud-posts/publish-dialog-component",
  () => ({
    default: () => null,
  }),
);
vi.mock(
  "../../app/(auth)/_components/crud-posts/newsletter-resend-dialog",
  () => ({
    NewsletterResendDialog: () => null,
  }),
);

import {
  postDataState,
  postIdState,
  postState,
  useRecoilState,
} from "@repo/store";
import { NavBarPost } from "../../app/(auth)/_components/crud-posts/navbar-post";

let type: (content: string) => void;
let open: (id: string, status: string) => void;

function Editor(): JSX.Element {
  const [, setId] = useRecoilState(postIdState);
  const [, setPost] = useRecoilState(postState);
  const [, setData] = useRecoilState(postDataState);
  type = (content) => {
    setPost((previous) => ({ ...previous, content }));
  };
  open = (id, status) => {
    setId(id);
    setData({ id, status } as never);
    setPost((previous) => ({
      ...previous,
      title: "Title",
      postUrl: "url",
      content: "as stored",
    }));
  };
  return <NavBarPost isOpen toggleSidebar={() => undefined} />;
}

const wait = (ms: number): Promise<void> =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });

beforeEach(() => {
  vi.useFakeTimers();
  updatePost.mockReset().mockResolvedValue({ success: true });
  render(<Editor />);
});
afterEach(() => {
  vi.useRealTimers();
});

it("saves a changed draft once, five seconds after the last key", async () => {
  act(() => {
    open("draft-1", "DRAFT");
  });
  await wait(20000);
  expect(updatePost).not.toHaveBeenCalled();

  act(() => {
    type("one");
  });
  await wait(4000);
  act(() => {
    type("one two");
  });
  await wait(4000);
  expect(updatePost).not.toHaveBeenCalled();

  await wait(20000);
  expect(updatePost).toHaveBeenCalledOnce();
  expect(updatePost.mock.calls[0][0]).toMatchObject({ content: "one two" });
});

it("leaves a published post alone", async () => {
  act(() => {
    open("live-1", "PUBLISHED");
  });
  act(() => {
    type("half a sentence");
  });
  await wait(20000);
  expect(updatePost).not.toHaveBeenCalled();
});

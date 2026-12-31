import { saveDraft, type PostListType } from "@repo/actions";
import {
  postDataState,
  postState,
  useRecoilState,
  useRecoilValue,
} from "@repo/store";
import { useEffect, useRef, useState } from "react";

const PAUSE_MS = 5000;

// Saves title and text of a draft five seconds after the last key, and when the
// editor closes. Published posts are left alone, half a sentence would go live.
// Returns a note for the author.
export function useDraftAutosave(initialPost: PostListType): string {
  const post = useRecoilValue(postState);
  const [data, setData] = useRecoilState(postDataState);
  const text = JSON.stringify([post.title, post.content]);
  const [savedText, setSavedText] = useState(() =>
    JSON.stringify([initialPost.title, initialPost.content]),
  );
  const [note, setNote] = useState("");
  const [attempt, setAttempt] = useState(0);

  const loaded = data?.id === initialPost.id;
  const isDraft = loaded && String(data.status) === "DRAFT";
  const pending = isDraft && text !== savedText && note !== OUTDATED;

  const save = async (): Promise<void> => {
    if (!data) return;
    setNote("Saving...");
    try {
      const result = await saveDraft({
        postId: data.id,
        title: post.title,
        content: post.content,
        knownVersion: data.updatedAt,
      });
      if (!result.savedAt) {
        setNote(OUTDATED);
        return;
      }
      const { savedAt } = result;
      setSavedText(text);
      setData((previous) =>
        previous ? { ...previous, updatedAt: savedAt } : previous,
      );
      setNote("Draft saved");
    } catch {
      setNote("Not saved, trying again");
      setAttempt((count) => count + 1);
    }
  };

  const latest = useRef({ save, pending });
  useEffect(() => {
    latest.current = { save, pending };
  });

  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => {
      void latest.current.save();
    }, PAUSE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [pending, text, attempt]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent): void => {
      if (latest.current.pending) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      if (latest.current.pending) void latest.current.save();
    };
  }, []);

  return note;
}

const OUTDATED =
  "Not saved: a newer version of this post is stored. Copy your changes and reload.";

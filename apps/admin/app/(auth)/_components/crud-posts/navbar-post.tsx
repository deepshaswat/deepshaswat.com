"use client";

import type { PostType } from "@repo/actions";
import {
  createAuthor,
  createPost,
  PostStatus,
  unpublishPost,
  updatePost,
} from "@repo/actions";
import {
  postState,
  postMetadataState,
  postIdState,
  postDataState,
  errorDuplicateUrlState,
  savePostErrorState,
  useRecoilState,
  useRecoilValue,
} from "@repo/store";
import {
  Button,
  Label,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@repo/ui";
import {
  ChevronLeft,
  PanelRightOpen,
  PanelRightClose,
  Save,
  Check,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { NewsletterResendDialog } from "./newsletter-resend-dialog";
import PublishDialog from "./publish-dialog-component";

interface NavBarPostProps {
  isOpen: boolean;
  toggleSidebar: () => void;
}

/**
 *
 *  ToDo:
 * 1. Clicking on the "Drafts" label should navigate to the Posts page. And save the content of the input field to the drafts.
 * 2. Clicking on the "Preview" link should navigate to the Preview page.
 * 3. Clicking on the "Publish" link should navigate to the Pre-publish page.
 *
 */
function renderSaveButtonContent(
  isSaving: boolean,
  isSavingSuccess: boolean,
  savePostError: string | null,
): JSX.Element {
  if (isSaving && !isSavingSuccess) {
    return (
      <>
        <Loader2 className="size-4 mr-1 animate-spin" />
        Saving...
      </>
    );
  }
  if (savePostError) {
    return (
      <span className="flex flex-row items-center text-red-500">
        <AlertTriangle className="size-4 mr-1" />
        Error
      </span>
    );
  }
  if (isSavingSuccess) {
    return (
      <span className="flex flex-row items-center text-green-500">
        <Check className="size-4 mr-1" />
        Saved
      </span>
    );
  }
  return (
    <>
      <Save className="size-4 mr-1" />
      Save
    </>
  );
}

export function NavBarPost({
  isOpen,
  toggleSidebar,
}: NavBarPostProps): JSX.Element {
  const router = useRouter();

  const metadata = useRecoilValue(postMetadataState);
  // useRecoilState (not useRecoilValue) so we can locally flip status to DRAFT after an unpublish.
  const [postFull, setPostData] = useRecoilState(postDataState);
  const post = useRecoilValue(postState);
  const [postId, setPostId] = useRecoilState(postIdState);
  const [errorDuplicateUrl, setErrorDuplicateUrl] = useRecoilState(
    errorDuplicateUrlState,
  );

  const savePostError = useRecoilValue(savePostErrorState);

  const [isSaving, setIsSaving] = useState(false);
  const [isSavingSuccess, setIsSavingSuccess] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  // Local UI state for the two new post actions.
  const [isResendOpen, setIsResendOpen] = useState(false); // controls the resend-newsletter dialog
  const [isUnpublishing, setIsUnpublishing] = useState(false); // in-flight flag for unpublish
  const isDisabled = post.title === "" || post.postUrl === "";
  const text = JSON.stringify([post.title, post.content]);
  const saved = useRef({ id: postId, text });

  useEffect(() => {
    if (postFull) {
      setPostId(postFull.id);
    }
  }, [postFull, setPostId]);

  useEffect(() => {
    // Error state updated - handled by UI
  }, [errorDuplicateUrl]);

  // Returns whether the post is saved, so that nothing is sent or unpublished
  // while the editor still holds other text than the database.
  const handleSave = async (): Promise<boolean> => {
    if (isDisabled) return false;
    setErrorDuplicateUrl(null);
    setIsSaving(true);
    const user = await createAuthor();
    if (!user.id) {
      setIsSaving(false);
      toast.error(user.error);
      return false;
    }

    const data: PostType = {
      ...post,
      metaData: {
        ...metadata,
        authorName: user.name,
      },
      authorId: user.id,
      tags: post.tags,
    };

    if (postId) {
      const result = await updatePost(data, postId);
      setIsSaving(false);
      if ("error" in result) {
        setErrorDuplicateUrl(result.error ?? "Duplicate URL");
        return false;
      } else {
        saved.current = { id: postId, text };
        // The newsletter dialogs read the subject and link from here
        setPostData((prev) =>
          prev ? { ...prev, title: post.title, postUrl: post.postUrl } : prev,
        );
        setIsSavingSuccess(true);
        setTimeout(() => {
          setIsSavingSuccess(false);
        }, 3000);
        // router.push(`/editor/${postId}`);
      }
    } else {
      const result = await createPost(data);
      setIsSaving(false);
      if ("error" in result) {
        setErrorDuplicateUrl(result.error ?? "Duplicate URL");
      } else if ("post" in result && result.post) {
        setPostId(result.post.id);
        setIsSavingSuccess(true);
        setTimeout(() => {
          setIsSavingSuccess(false);
        }, 3000);
        router.push(`/editor/${result.post.id}`);
        return true;
      }
      return false;
    }
    return true;
  };

  // Autosave, five seconds after the last key. For drafts only: in a published
  // post half a sentence would go live.
  const latest = useRef({ save: handleSave, text });
  useEffect(() => {
    latest.current = { save: handleSave, text };
  });
  const isDraft = postFull?.status === PostStatus.DRAFT;
  useEffect(() => {
    if (saved.current.id !== postId) {
      saved.current = { id: postId, text };
      return;
    }
    if (!postId || !isDraft || text === saved.current.text) return;
    const timer = setTimeout(() => {
      if (latest.current.text !== saved.current.text) {
        void latest.current.save();
      }
    }, 5000);
    return () => {
      clearTimeout(timer);
    };
  }, [text, postId, isDraft]);

  const handlePublish = async (): Promise<void> => {
    if (isDisabled) return;
    if (await handleSave()) setIsDialogOpen(true);
  };

  // Unpublish a live post -> revert it to a draft. Only reachable for PUBLISHED posts.
  const handleUnpublish = async (): Promise<void> => {
    if (!postId) return;
    setIsUnpublishing(true);
    try {
      // The page reloads its data afterwards, unsaved edits would be lost
      if (!(await handleSave())) return;
      const result = await unpublishPost(postId);
      if ("error" in result) {
        toast.error(result.error);
      } else {
        toast.success(
          postFull?.isNewsletter
            ? "Moved to drafts. Mail that was sent or scheduled still goes out."
            : "Moved to drafts",
        );
        // Reflect the new status locally so the Unpublish/Resend buttons hide immediately.
        setPostData((prev) =>
          prev ? { ...prev, status: PostStatus.DRAFT } : prev,
        );
      }
    } catch {
      toast.error("Failed to unpublish post");
    } finally {
      setIsUnpublishing(false);
    }
  };

  // useEffect(() => {}, [setIsDialogOpen]);

  return (
    <div className="ml-auto mt-5 mr-2 lg:m-5">
      <nav className="w-full flex flex-row justify-between ml-2">
        <div className="flex flex-row gap-2 lg:gap-10 items-center">
          <Link
            className="flex flex-row items-center text-sm rounded-sm hover:bg-neutral-700 active:bg-gray-200 p-2"
            href="/posts"
            passHref
          >
            <ChevronLeft className="size-4 mr-3" />
            Posts
          </Link>
          <Label className="flex flex-row items-center text-sm font-light text-neutral-400 rounded-sm hover:bg-neutral-700 p-2">
            {postId ? "Drafts" : "New Post"}
          </Label>
        </div>

        {/* Right-aligned section */}
        <div className="flex flex-row items-center gap-2 mr-2">
          <div className="flex flex-row gap-4 items-center">
            {postId ? (
              <Link
                className="flex flex-row items-center text-sm rounded-sm hover:bg-neutral-700 active:bg-gray-200 p-2"
                href={`/preview/${postId}`}
                passHref
                rel="noopener noreferrer"
                target="_blank"
              >
                Preview
              </Link>
            ) : null}
            <Button
              className="flex flex-row items-center text-sm text-green-500 rounded-sm hover:bg-neutral-700 active:bg-gray-200 p-2"
              disabled={isDisabled}
              onClick={() => {
                void handlePublish();
              }}
              size="sm"
              variant="link"
            >
              Publish
            </Button>

            <PublishDialog
              onOpenChange={setIsDialogOpen}
              value={isDialogOpen}
            />

            {/* Unpublish: revert a live post to draft. Shown only for published posts. */}
            {postFull?.status === PostStatus.PUBLISHED ? (
              <Button
                className="flex flex-row items-center text-sm text-red-400 rounded-sm hover:bg-neutral-700 active:bg-gray-200 p-2"
                disabled={isUnpublishing}
                onClick={() => {
                  void handleUnpublish();
                }}
                size="sm"
                variant="link"
              >
                {isUnpublishing ? (
                  <>
                    <Loader2 className="size-4 mr-1 animate-spin" />
                    Unpublishing...
                  </>
                ) : (
                  "Unpublish"
                )}
              </Button>
            ) : null}

            {/* Resend: re-send an already-published newsletter. Only for published newsletters. */}
            {postFull?.status === PostStatus.PUBLISHED &&
            postFull.isNewsletter ? (
              <Button
                className="flex flex-row items-center text-sm rounded-sm hover:bg-neutral-700 active:bg-gray-200 p-2"
                onClick={() => {
                  void handleSave().then((saved) => {
                    if (saved) setIsResendOpen(true);
                  });
                }}
                size="sm"
                variant="link"
              >
                Resend
              </Button>
            ) : null}

            {/* Resend dialog — mounted for published newsletters so `post` is non-null. */}
            {postFull?.status === PostStatus.PUBLISHED &&
            postFull.isNewsletter ? (
              <NewsletterResendDialog
                onOpenChange={setIsResendOpen}
                open={isResendOpen}
                post={postFull}
              />
            ) : null}

            <TooltipProvider>
              <Tooltip>
                <div className="inline-block">
                  {" "}
                  {/* Wrapper div to prevent button nesting */}
                  <TooltipTrigger asChild>
                    <Button
                      aria-label="Save post"
                      className="flex z-50 items-center"
                      disabled={isDisabled}
                      onClick={() => {
                        void handleSave();
                      }}
                      variant="ghost"
                    >
                      {renderSaveButtonContent(
                        isSaving,
                        isSavingSuccess,
                        savePostError,
                      )}
                    </Button>
                  </TooltipTrigger>
                </div>
                <TooltipContent>
                  {isDisabled ? <p>Title and URL are required</p> : null}
                  {!isDisabled ? <p>Click to save</p> : null}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <Button
            aria-label="Toggle sidebar"
            className="flex z-50 items-center"
            onClick={toggleSidebar}
            size="icon"
            variant="ghost"
          >
            {!isOpen ? <PanelRightOpen className="size-5" /> : null}
            {isOpen ? <PanelRightClose className="size-5" /> : null}
          </Button>
        </div>
      </nav>
    </div>
  );
}

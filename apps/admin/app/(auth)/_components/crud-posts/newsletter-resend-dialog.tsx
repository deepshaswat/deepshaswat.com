"use client";

// NewsletterResendDialog
// -----------------------
// Lets an admin re-send an already-published newsletter from the editor navbar.
// Two independent actions:
//   1. Resend to ALL subscribers  -> resendNewsletter({ post, markdown })
//   2. Send to SPECIFIC people     -> sendNewsletterToIndividuals({ post, markdown, emails })
//
// Follows the conventions used by publish-dialog-component.tsx:
//   - dark-theme @repo/ui Dialog primitives
//   - the `useNewsletterMarkdown` hidden-helper pattern to compute email markdown
//     from the post's BlockNote JSON content
//   - toast feedback via sonner

import type { PostListType } from "@repo/actions";
import { resendNewsletter, sendNewsletterToIndividuals } from "@repo/actions";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Button,
  Textarea,
  useNewsletterMarkdown,
} from "@repo/ui";
import { Loader2, Mail, Send, Users } from "lucide-react";
import React, { useState } from "react";
import { toast } from "sonner";

interface NewsletterResendDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  post: PostListType;
}

export function NewsletterResendDialog({
  open,
  onOpenChange,
  post,
}: NewsletterResendDialogProps): JSX.Element {
  // Compute the newsletter markdown from the post's BlockNote JSON content.
  // Rendering the hidden <NewsletterMarkdown /> (returns null) populates `markdown`.
  const { markdown, NewsletterMarkdown } = useNewsletterMarkdown(post.content);

  // Independent loading flags for the two send actions.
  const [isResending, setIsResending] = useState(false);
  const [isConfirmingAll, setIsConfirmingAll] = useState(false);
  const [isSendingToIndividuals, setIsSendingToIndividuals] = useState(false);

  // Raw textarea value for the "specific people" section.
  const [emailsInput, setEmailsInput] = useState("");

  // Section 1 — resend the newsletter to the entire subscriber list.
  const handleResendToAll = async (): Promise<void> => {
    if (!isConfirmingAll) {
      setIsConfirmingAll(true);
      return;
    }
    setIsConfirmingAll(false);
    setIsResending(true);
    try {
      const result = await resendNewsletter({ post, markdown });
      if ("error" in result) {
        toast.error(result.error);
      } else {
        toast.success("Newsletter resent");
      }
    } catch {
      toast.error("Failed to resend newsletter");
    } finally {
      setIsResending(false);
    }
  };

  // Section 2 — parse the textarea into a clean, de-duplicated list and send.
  const handleSendToIndividuals = async (): Promise<void> => {
    // Split on any whitespace/comma, trim, drop empties, and dedupe.
    const emails = Array.from(
      new Set(
        emailsInput
          .split(/[\s,]+/)
          .map((email) => email.trim())
          .filter(Boolean),
      ),
    );

    if (emails.length === 0) {
      toast.error("Enter at least one email address");
      return;
    }

    setIsSendingToIndividuals(true);
    try {
      const result = await sendNewsletterToIndividuals({
        post,
        markdown,
        emails,
      });
      if ("error" in result) {
        toast.error(result.error);
      } else {
        toast.success(
          `Sent to ${result.sent}${result.failed ? `, ${result.failed} not valid` : ""}`,
        );
      }
    } catch {
      toast.error("Failed to send newsletter");
    } finally {
      setIsSendingToIndividuals(false);
    }
  };

  return (
    <>
      {/* Hidden helper — computes `markdown` from the BlockNote content. Renders null. */}
      {Boolean(post.content) && <NewsletterMarkdown />}

      <Dialog onOpenChange={onOpenChange} open={open}>
        <DialogContent className="bg-neutral-900 border border-neutral-800 text-neutral-200 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-neutral-100">
              Resend newsletter
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-8 py-2">
            {/* Section 1: Resend to all subscribers */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Users className="size-4 text-green-500" />
                <h3 className="text-sm font-medium text-neutral-200">
                  Resend to all subscribers
                </h3>
              </div>
              <p className="text-sm text-neutral-400">
                Re-send &ldquo;{post.title}&rdquo; to your entire subscriber
                list.
              </p>
              <Button
                className="bg-green-600 hover:bg-green-700 text-white"
                disabled={isResending}
                onClick={() => {
                  void handleResendToAll();
                }}
              >
                {isResending ? (
                  <>
                    <Loader2 className="size-4 mr-2 animate-spin" />
                    Resending...
                  </>
                ) : (
                  <>
                    <Mail className="size-4 mr-2" />
                    {isConfirmingAll
                      ? "Yes, email every subscriber"
                      : "Resend to all"}
                  </>
                )}
              </Button>
            </div>

            <div className="border-t border-neutral-800" />

            {/* Section 2: Send to specific people */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Send className="size-4 text-green-500" />
                <h3 className="text-sm font-medium text-neutral-200">
                  Send to specific people
                </h3>
              </div>
              <p className="text-sm text-neutral-400">
                Paste up to 100 email addresses, separated by commas or new
                lines.
              </p>
              <Textarea
                className="min-h-[100px] bg-neutral-800 border-neutral-700 text-neutral-200 placeholder:text-neutral-500"
                onChange={(e) => {
                  setEmailsInput(e.target.value);
                }}
                placeholder="jane@example.com, john@example.com"
                value={emailsInput}
              />
              <Button
                className="bg-green-600 hover:bg-green-700 text-white"
                disabled={isSendingToIndividuals}
                onClick={() => {
                  void handleSendToIndividuals();
                }}
              >
                {isSendingToIndividuals ? (
                  <>
                    <Loader2 className="size-4 mr-2 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="size-4 mr-2" />
                    Send to these people
                  </>
                )}
              </Button>
            </div>
          </div>

          <DialogFooter>
            <Button
              className="text-neutral-400 hover:text-white"
              onClick={() => {
                onOpenChange(false);
              }}
              variant="ghost"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default NewsletterResendDialog;

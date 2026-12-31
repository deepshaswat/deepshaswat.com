"use client";

import { fetchMembers } from "@repo/actions";
import { Button, Input, Label } from "@repo/ui";
import { X } from "lucide-react";
import { useEffect, useId, useState } from "react";

interface RecipientPickerProps {
  emails: string[];
  onChange: (emails: string[]) => void;
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// Picks the people who get a newsletter: search the subscribers, or type or
// paste any address.
export function RecipientPicker({
  emails,
  onChange,
}: RecipientPickerProps): JSX.Element {
  const inputId = useId();
  const [text, setText] = useState("");
  const [found, setFound] = useState<string[]>([]);
  const [problem, setProblem] = useState("");
  const search = text.trim();

  useEffect(() => {
    setFound([]);
    if (search.length < 2) return;
    let current = true;
    const timer = setTimeout(() => {
      fetchMembers({
        pageNumber: 0,
        pageSize: 6,
        search,
        filters: { subscriptionStatus: "subscribed" },
      })
        .then((members) => {
          if (current) setFound(members.map((member) => member.email));
        })
        .catch(() => {
          if (current)
            setProblem("The search failed. You can type an address.");
        });
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [search]);

  const add = (input: string): void => {
    const typed = input.split(/[\s,;]+/).filter(Boolean);
    const wrong = typed.filter((email) => !EMAIL.test(email));
    const right = typed.filter((email) => EMAIL.test(email));
    onChange(Array.from(new Set([...emails, ...right])));
    setText(wrong.join(" "));
    setProblem(wrong.length > 0 ? `Not an email: ${wrong.join(", ")}` : "");
  };

  return (
    <div className="space-y-3">
      <Label className="text-sm text-neutral-300" htmlFor={inputId}>
        Search your subscribers, or type any address
      </Label>
      <div className="flex gap-2">
        <Input
          autoComplete="off"
          className="h-11 bg-neutral-800 border-neutral-700 text-neutral-200 placeholder:text-neutral-500"
          id={inputId}
          onChange={(e) => {
            setText(e.target.value);
            setProblem("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add(text);
            }
          }}
          placeholder="jane@example.com"
          value={text}
        />
        <Button
          className="h-11 bg-neutral-700 hover:bg-neutral-600 text-white"
          disabled={search === ""}
          onClick={() => {
            add(text);
          }}
          type="button"
        >
          Add
        </Button>
      </div>
      {problem ? (
        <p className="text-sm text-red-400" role="alert">
          {problem}
        </p>
      ) : null}
      {found
        .filter((email) => !emails.includes(email))
        .map((email) => (
          <button
            className="block w-full min-h-11 rounded-md bg-neutral-800 px-3 text-left text-sm text-neutral-200 hover:bg-neutral-700"
            key={email}
            onClick={() => {
              onChange([...emails, email]);
              setText("");
            }}
            type="button"
          >
            {email}
          </button>
        ))}
      {emails.length > 0 ? (
        <ul aria-label="Recipients" className="flex flex-wrap gap-2">
          {emails.map((email) => (
            <li key={email}>
              <button
                aria-label={`Remove ${email}`}
                className="flex min-h-11 items-center gap-2 rounded-full bg-green-500/10 px-4 text-sm text-green-400 hover:bg-green-500/20"
                onClick={() => {
                  onChange(emails.filter((other) => other !== email));
                }}
                type="button"
              >
                {email}
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

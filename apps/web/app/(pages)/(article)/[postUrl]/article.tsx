"use client";

import dynamic from "next/dynamic";

// The article is drawn in the browser only
export const Article = dynamic(
  () => import("@repo/ui/web").then((m) => m.BlogContent),
  {
    ssr: false,
    loading: () => null,
  },
);

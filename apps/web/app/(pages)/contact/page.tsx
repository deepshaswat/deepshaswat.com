import type { Metadata } from "next";
import { Contact } from "@repo/ui/web";
import { siteConfig } from "../../../lib/site-config";

export const revalidate = 31536000;

const title = "Contact // Shaswat Deep";
const description = siteConfig.description;
const link = "https://www.deepshaswat.com/contact";
const image = "https://www.deepshaswat.com/static/images/links.jpeg";
const siteName = "Shaswat Deep";
const locale = "en_US";
const type = "website";
const twitterCard = "summary_large_image";

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: "/contact",
  },
  openGraph: {
    title,
    description,
    siteName,
    url: link,
    locale,
    type,
    images: [
      {
        url: image,
        width: 1200,
        height: 630,
        alt: title,
      },
    ],
  },
  twitter: {
    card: twitterCard,
    title,
    description,
    images: [image],
  },
};

export default function ContactPage(): JSX.Element {
  return <Contact />;
}

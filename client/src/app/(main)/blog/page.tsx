import { Metadata } from "next";
import { blogPosts } from "@/data/blog";
import BlogPageClient from "@/components/page-clients/BlogPageClient";
import { getCanonicalUrl, getBaseUrl, createOgMetadata, createTwitterMetadata } from "@/lib/seo";

const blogTitle = "Australian Visa News & Study Guides | Everest Education";
const blogDesc =
  "Stay informed with the latest 2026 updates on Australian student visas (Subclass 500), regional PR pathways (190, 491, 191), and AHPRA nursing registration.";

export const metadata: Metadata = {
  title: blogTitle,
  description: blogDesc,
  alternates: {
    canonical: getCanonicalUrl("/blog"),
  },
  keywords: [
    "Australia immigration news 2026",
    "Student visa Subclass 500 updates",
    "Regional PR pathway Australia",
    "AHPRA nursing English requirements",
    "Canberra ACT migration news",
  ],
  openGraph: createOgMetadata({
    title: blogTitle,
    description: blogDesc,
    path: "/blog",
  }),
  twitter: createTwitterMetadata({
    title: blogTitle,
    description: blogDesc,
  }),
};

export default function BlogPage() {
  const baseUrl = getBaseUrl();

  // JSON-LD structured data for the Blog page
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "Everest Education Blog & Insights",
    description:
      "Expert insights on Australian immigration, education, and visa pathways.",
    publisher: {
      "@type": "Organization",
      name: "Everest Education & Visa Services",
    },
    blogPost: blogPosts.map((post) => ({
      "@type": "BlogPosting",
      headline: post.title,
      description: post.excerpt,
      datePublished: post.date,
      author: {
        "@type": "Organization",
        name: post.author,
      },
      url: `${baseUrl}/blog/${post.id}`,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\u003c") }}
      />
      <BlogPageClient posts={blogPosts} />
    </>
  );
}

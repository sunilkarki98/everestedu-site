import { Metadata } from "next";
import { ServiceDetailClient } from "@/components/page-clients/ServiceDetailClient";
import { studyServices } from "@/data/services";
import { getCanonicalUrl, getBaseUrl, createOgMetadata, createTwitterMetadata } from "@/lib/seo";

const DEFAULT_STUDY_KEYWORDS = [
  "study abroad Australia",
  "university admissions Australia fee waiver",
  "international student scholarships Australia 2026",
  "PTE Academic preparation classes",
  "IELTS preparation Canberra Kathmandu",
  "Professional Year program IT Engineering Accounting",
];

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ service?: string }> }): Promise<Metadata> {
  const resolvedParams = await searchParams;
  const serviceId = resolvedParams.service;
  const activeService = studyServices.find(s => s.id === serviceId);

  if (activeService) {
    const title = `${activeService.title} | Study Abroad | Everest Education`;
    const description = activeService.overview || activeService.description;
    return {
      title,
      description,
      keywords: [...(activeService.seoKeywords || []), ...DEFAULT_STUDY_KEYWORDS],
      alternates: {
        canonical: getCanonicalUrl("/abroad-study"),
      },
      openGraph: createOgMetadata({ title, description, path: "/abroad-study" }),
      twitter: createTwitterMetadata({ title, description }),
    };
  }

  const title = "Study Abroad, Admissions & PTE/IELTS | Everest Education";
  const description = "Free university and college admissions, scholarship guidance, career counselling, PTE & IELTS preparation, and Professional Year programs in Australia.";
  return {
    title,
    description,
    keywords: DEFAULT_STUDY_KEYWORDS,
    alternates: {
      canonical: getCanonicalUrl("/abroad-study"),
    },
    openGraph: createOgMetadata({ title, description, path: "/abroad-study" }),
    twitter: createTwitterMetadata({ title, description }),
  };
}

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  "name": "Abroad Study Services — Everest Education",
  "description": "Comprehensive education counseling and university admission services for international students.",
  "itemListElement": studyServices.map((service, index) => ({
    "@type": "Service",
    "position": index + 1,
    "name": service.title,
    "description": service.description,
    "provider": {
      "@type": "Organization",
      "name": "Everest Education & Visa Services",
      "url": getBaseUrl()
    },
    "areaServed": "Australia"
  }))
};

export default async function AbroadStudyPage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const resolvedParams = await searchParams;
  const serviceId = resolvedParams.service;
  const activeService = studyServices.find(s => s.id === serviceId);

  const faqJsonLd = activeService?.faqs && activeService.faqs.length > 0 ? {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": activeService.faqs.map(faq => ({
      "@type": "Question",
      "name": faq.q,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": faq.a
      }
    }))
  } : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\u003c") }}
      />
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\u003c") }}
        />
      )}
      <ServiceDetailClient
        title="Abroad Study Services"
        subtitle="Comprehensive education counseling and university admission services for international students."
        breadcrumbLabel="Abroad Study"
        services={studyServices}
        contactId="contact-us"
      />
    </>
  );
}

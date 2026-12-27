import { Metadata } from "next";
import { ServiceDetailClient } from "@/components/page-clients/ServiceDetailClient";
import { migrationServices } from "@/data/services";
import { getCanonicalUrl, getBaseUrl, createOgMetadata, createTwitterMetadata } from "@/lib/seo";

const DEFAULT_MIGRATION_KEYWORDS = [
  "Australian student visa Subclass 500",
  "skilled migration Australia 189 190 491",
  "Canberra Matrix ACT state nomination",
  "Skills in Demand 482 visa CSOL",
  "Subclass 485 Post-Higher Education Work",
  "partner visa 820 801 Australia",
  "ART visa appeal Australia",
  "migration agent Canberra Perth",
];

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ service?: string }> }): Promise<Metadata> {
  const resolvedParams = await searchParams;
  const serviceId = resolvedParams.service;
  const activeService = migrationServices.find(s => s.id === serviceId);

  if (activeService) {
    const title = `${activeService.title} | Migration Services | Everest Education`;
    const description = activeService.overview || activeService.description;
    return {
      title,
      description,
      keywords: [...(activeService.seoKeywords || []), ...DEFAULT_MIGRATION_KEYWORDS],
      alternates: {
        canonical: getCanonicalUrl("/migration"),
      },
      openGraph: createOgMetadata({ title, description, path: "/migration" }),
      twitter: createTwitterMetadata({ title, description }),
    };
  }

  const title = "Visa & Migration Services Australia | Everest Education";
  const description = "Australian visa and migration services with Registered Migration Agents: Student Visa (500), 485 Graduate, Skilled Migration (189/190/491/191), 482 Skills in Demand, Partner Visas & ART Appeals.";
  return {
    title,
    description,
    keywords: DEFAULT_MIGRATION_KEYWORDS,
    alternates: {
      canonical: getCanonicalUrl("/migration"),
    },
    openGraph: createOgMetadata({ title, description, path: "/migration" }),
    twitter: createTwitterMetadata({ title, description }),
  };
}

// JSON-LD for Service page
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  "name": "Visa & Migration Services — Everest Education",
  "description": "Professional Australian visa and migration services by Registered Migration Agents.",
  "itemListElement": migrationServices.map((service, index) => ({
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

export default async function MigrationPage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const resolvedParams = await searchParams;
  const serviceId = resolvedParams.service;
  const activeService = migrationServices.find(s => s.id === serviceId);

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
        title="Visa & Migration Services"
        subtitle="Professional migration support tailored to your individual circumstances by Registered Migration Agents."
        breadcrumbLabel="Visa & Migration"
        services={migrationServices}
        contactId="contact-us"
      />
    </>
  );
}

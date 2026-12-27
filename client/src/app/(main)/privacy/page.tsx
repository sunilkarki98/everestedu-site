import React from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import GlobalContactSection from "@/components/sections/GlobalContactSection";
import { Metadata } from "next";
import { getCanonicalUrl, createOgMetadata, createTwitterMetadata } from "@/lib/seo";
import { siteConfig } from "@/config/site";

const description =
  "How Everest Education & Visa Services collects, uses, stores and protects your personal information — including our AI chat assistant, lead capture, CRM and tax return processes.";

export const metadata: Metadata = {
  title: "Privacy Policy | Everest Education & Visa Services",
  description,
  alternates: {
    canonical: getCanonicalUrl("/privacy"),
  },
  openGraph: createOgMetadata({
    title: "Privacy Policy | Everest Education & Visa Services",
    description,
    path: "/privacy",
  }),
  twitter: createTwitterMetadata({
    title: "Privacy Policy | Everest Education & Visa Services",
    description,
  }),
};

export default function PrivacyPage() {
  const contact = siteConfig.contact;
  const sections: { title: string; body: React.ReactNode }[] = [
    {
      title: "1. Who we are",
      body: (
        <>
          <p>
            {siteConfig.name} (&ldquo;EEVS&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) is an education and
            migration consultancy operating across Australia (Canberra ACT &amp; Perth WA) and Nepal
            (Kathmandu &amp; Butwal) since {siteConfig.foundedYear}. Our head office is at{" "}
            {contact.address}, Australia. This policy covers personal information collected through this
            website, including its forms, phone links, WhatsApp links and the AI chat assistant
            (&ldquo;Everest Assistant&rdquo;).
          </p>
        </>
      ),
    },
    {
      title: "2. What we collect",
      body: (
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>AI chat lead capture:</strong> your name, email address, and optionally your phone
            number, plus the content of your chat conversation, are used to respond to your enquiry and
            for follow-up by our team.
          </li>
          <li>
            <strong>Contact and enquiry forms:</strong> the details you type into our contact forms.
          </li>
          <li>
            <strong>Tax return form (Australia):</strong> information you submit for tax preparation is
            forwarded to partnered registered tax agents for processing. We do not store your Tax File
            Number (TFN) or bank account details in our general CRM or marketing systems.
          </li>
          <li>
            <strong>Technical data:</strong> standard server/hosting logs (such as IP address) used for
            security, rate limiting and abuse prevention.
          </li>
        </ul>
      ),
    },
    {
      title: "3. How we use your information",
      body: (
        <ul className="list-disc pl-5 space-y-2">
          <li>To answer your questions, provide quotes and arrange consultations (including online and in-person meetings).</li>
          <li>To contact you about your enquiry, application or tax matter.</li>
          <li>To keep a record of our dealings with you so we can assist you consistently across visits.</li>
          <li>To comply with Australian law (including the Privacy Act 1988 (Cth) and the Australian Privacy Principles) and lawful requests from regulators.</li>
        </ul>
      ),
    },
    {
      title: "4. Who we disclose it to",
      body: (
        <ul className="list-disc pl-5 space-y-2">
          <li><strong>Google</strong> (Google Workspace / Google Sheets) stores our CRM records; Google AI (Gemini) may process chat text to generate assistant replies, depending on configuration.</li>
          <li><strong>Other AI providers</strong> (for example OpenAI, NVIDIA NIM or OpenRouter) may process chat text when configured, including as automatic failover if a primary provider is unavailable.</li>
          <li><strong>Partnered registered tax agents</strong> receive the tax information you submit for preparation and lodgement.</li>
          <li><strong>Google Sheets &amp; Vercel</strong> provide hosting, storage and infrastructure for this website.</li>
          <li><strong>Meta (WhatsApp)</strong> is involved if you choose to open a WhatsApp conversation with us.</li>
          <li>We may disclose information where required by law or to protect our legal rights. We do not sell your personal information.</li>
        </ul>
      ),
    },
    {
      title: "5. The AI chat assistant",
      body: (
        <ul className="list-disc pl-5 space-y-2">
          <li>Messages you send are processed by the AI providers listed above to generate replies. Replies are general information, not legal or migration advice.</li>
          <li>Please do not type TFNs, passport numbers, Medicare numbers, bank account/BSB details or dates of birth into the chat. If you do, we will endeavour to redact them from any summary we keep, but you should avoid sharing them in this channel.</li>
          <li>Your chat messages are kept in your browser&apos;s session storage for the duration of the tab session and are not persisted to your device afterwards. A short plain-text summary of your enquiry (no identifiers) may be recorded against your lead in our CRM so our team can help you.</li>
        </ul>
      ),
    },
    {
      title: "6. Retention",
      body: (
        <p>
          Lead records are retained for as long as reasonably necessary to handle your enquiry and for
          record-keeping (generally no more than 24 months after our last interaction, unless we are
          required to keep them longer by law). Chat transcripts stored in your browser&apos;s session
          storage are cleared when the tab is closed. Enquiries you submit through the tax return form
          are handled by our partnered registered tax agents under their own retention obligations.
        </p>
      ),
    },
    {
      title: "7. Security",
      body: (
        <p>
          We use HTTPS, access-controlled CRM storage, cryptographically signed tokens for chat
          authorisation, rate limiting and input sanitisation. No method of transmission or storage is
          100% secure, so we cannot guarantee absolute security, but we work to protect your information
          and will notify you and the OAIC of any eligible data breach as required by law.
        </p>
      ),
    },
    {
      title: "8. Your rights",
      body: (
        <>
          <p>Under the Australian Privacy Principles you may request access to, or correction of, the personal information we hold about you. To exercise these rights, contact us at{" "}
            <a className="text-primary underline underline-offset-2" href={`mailto:${contact.emails.secondary}`}>{contact.emails.secondary}</a> or{" "}
            <a className="text-primary underline underline-offset-2" href={`tel:${contact.phones.main.replace(/\s/g, "")}`}>{contact.phones.main}</a>.
          </p>
          <p className="mt-2">
            If you are unhappy with how we handle your information, you may complain to us and, if not
            satisfied, to the Office of the Australian Information Commissioner (OAIC) at{" "}
            <a className="text-primary underline underline-offset-2" href="https://www.oaic.gov.au" target="_blank" rel="noopener noreferrer">oaic.gov.au</a>.
          </p>
        </>
      ),
    },
    {
      title: "9. Changes to this policy",
      body: (
        <p>
          We may update this page from time to time. The current version is always available at this
          address. Last updated: December 2026.
        </p>
      ),
    },
  ];

  return (
    <main className="min-h-screen bg-white">
      <PageHeader
        title="Privacy Policy"
        subtitle="How we collect, use and protect your personal information"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Privacy Policy" },
        ]}
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="space-y-8 text-gray-700 leading-relaxed">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">{section.title}</h2>
              <div className="text-sm sm:text-[15px] space-y-2">{section.body}</div>
            </section>
          ))}
          <p className="text-xs text-gray-400 border-t border-gray-100 pt-6">
            Questions about this policy? Email{" "}
            <a className="underline" href={`mailto:${contact.emails.secondary}`}>{contact.emails.secondary}</a>{" "}
            or call {contact.phones.main} ({contact.phones.landline}).
          </p>
        </div>
      </div>
      <GlobalContactSection />
    </main>
  );
}

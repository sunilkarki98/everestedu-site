import {
  BriefcaseBusiness, Heart, Scale, GraduationCap,
  Landmark, BookOpen, UserCheck, ShieldCheck, HeartPulse,
  Calculator, ClipboardCheck, Building2, FileText, Handshake, Wrench
} from "lucide-react";
import { LucideIcon } from "lucide-react";

// Icon lookup map for Server→Client serialization
export const iconMap: Record<string, LucideIcon> = {
  FileText, BriefcaseBusiness, Heart, Scale, GraduationCap,
  Landmark, BookOpen, UserCheck, ShieldCheck, HeartPulse,
  Calculator, ClipboardCheck, Building2, Handshake, Wrench,
};

export interface ServiceDetail {
  id: string;
  title: string;
  description: string;
  icon: string; // Name of the Lucide icon (resolved via iconMap in client)
  overview: string;
  eligibility?: string[];
  importantNote?: string;
  keyBenefits: string[];
  processSteps: { title: string; desc: string }[];
  faqs: { q: string; a: string }[];
  seoKeywords?: string[];
}

export const migrationServices: ServiceDetail[] = [
  {
    id: "student-visa",
    title: "Student Visa (Subclass 500)",
    description: "Expert assistance with applying for, renewing, or transitioning your Australian Student Visa.",
    icon: "FileText",
    overview: "The Student Visa (Subclass 500) is your gateway to studying in Australia. Navigating this process requires meticulous attention to detail, particularly regarding the Genuine Student (GS) requirement — a written assessment that demonstrates your genuine intention to study in Australia temporarily. Our Registered Migration Agents have lodged hundreds of successful Student Visa applications and understand exactly what the Department of Home Affairs is looking for. We handle everything from GS statement drafting and Confirmation of Enrolment (CoE) processing to health cover arrangement and biometrics scheduling, ensuring your application is decision-ready from day one.",
    eligibility: [
      "Enrolled in or accepted to a CRICOS-registered course",
      "Adequate financial capacity to cover tuition, living costs, and travel",
      "Meet the Genuine Student (GS) requirement",
      "Hold adequate Overseas Student Health Cover (OSHC)",
      "Meet English language requirements for your course"
    ],
    importantNote: "Under the Genuine Student (GS) requirement (which replaced the former GTE test in March 2024), applicants must answer targeted questions about their study intentions, academic progression, and circumstances rather than submitting a general essay.",
    keyBenefits: [
      "Comprehensive Genuine Student (GS) response drafting and review",
      "Assistance with CoE (Confirmation of Enrolment) processing",
      "Adding dependents or spouses to your visa application",
      "Health cover (OSHC) arrangement at competitive rates"
    ],
    processSteps: [
      { title: "Consultation & Document Checklist", desc: "We review your specific situation, assess risk factors, and provide a tailored list of required documents." },
      { title: "Genuine Student (GS) Preparation", desc: "We help draft and refine clear Genuine Student responses addressing all targeted visa questions." },
      { title: "Application Lodgement", desc: "We submit the complete visa application and liaise directly with the Department of Home Affairs on your behalf." },
      { title: "Post-Lodgement Support", desc: "We respond to any requests for additional information (s56 notices) and keep you updated on progress." }
    ],
    faqs: [
      { q: "Can I work on a Student Visa in Australia?", a: "Yes. Student visa holders can currently work up to 48 hours per fortnight during the academic semester and unlimited hours during scheduled course breaks. Your employer must verify your work rights." },
      { q: "What is the Genuine Student (GS) requirement?", a: "The GS requirement replaced the former GTE test in March 2024. You must answer specific questions about why you chose Australia, your selected course and provider, your current circumstances, and the value of the course to your future. Our agents help you prepare strong, authentic responses." },
      { q: "How long does a Student Visa application take?", a: "Processing times vary by nationality, education sector, and application completeness. We ensure your application is decision-ready to avoid unnecessary delays." },
      { q: "Can I bring my family on a Student Visa?", a: "Yes, you can include your spouse/partner and dependent children under 18 in your Student Visa application. Depending on your course level and current rules, eligible partners may receive work rights, and dependent children can attend Australian schools." },
      { q: "What happens if my visa is refused?", a: "If your Student Visa is refused onshore, you may have the right to apply for merits review with the Administrative Review Tribunal (ART) within the strict statutory deadline stated on your decision letter (commonly 21 days). Our team can assess your prospects and assist with the review process." }
    ],
    seoKeywords: ["Student Visa Subclass 500 Australia", "Genuine Student requirement GS 2026", "Student Visa agent Canberra Perth", "study in Australia visa consultant"]
  },
  {
    id: "skilled-migration",
    title: "Skilled Migration (PR)",
    description: "Pathways for skilled workers to live and work in Australia permanently (Subclass 189, 190, 491).",
    icon: "BriefcaseBusiness",
    overview: "Australia's General Skilled Migration (GSM) program is a primary pathway for qualified professionals to obtain Permanent Residency. The program is points-tested and competitive, with your score determined by factors including age, English proficiency, work experience, and qualifications. We calculate your points accurately, identify the optimal visa subclass (189 Independent, 190 State Nominated, or 491 Skilled Work Regional), and manage your SkillSelect Expression of Interest (EOI) and state nomination (such as ACT Canberra Matrix or WA State Nomination) to maximise your chances.",
    eligibility: [
      "Occupation must be on the relevant Skilled Occupation List (MLTSSL, STSOL, or ROL)",
      "Positive skills assessment from the relevant Australian assessing authority",
      "Minimum 65 points on the Points Test (competitive scores vary by occupation)",
      "Under 45 years of age at time of invitation",
      "Competent English (IELTS 6.0+ in each component or equivalent)"
    ],
    importantNote: "Points thresholds vary significantly across SkillSelect and state/territory invitation rounds (such as the ACT Canberra Matrix and WA Migration Services). State nomination (190/491) adds 5 or 15 bonus points and opens dedicated occupation lists.",
    keyBenefits: [
      "Accurate Points Test calculation and gap analysis",
      "State & Territory Sponsorship (190/491, including ACT Canberra Matrix & WA) support",
      "Expression of Interest (EOI) strategic lodgement",
      "Skills assessment coordination with relevant authorities"
    ],
    processSteps: [
      { title: "Skills Assessment", desc: "We identify the correct assessing authority for your occupation and manage the entire documentation process to obtain a positive assessment." },
      { title: "EOI Lodgement", desc: "We submit your strategically optimised Expression of Interest via SkillSelect, targeting the best possible invitation outcome." },
      { title: "Invitation & Visa Application", desc: "Once you receive an Invitation to Apply (ITA), we prepare and lodge the complete visa application within the strict 60-day deadline." },
      { title: "Decision & Grant", desc: "We manage all correspondence with the Department and prepare you for the grant of your Permanent Residency." }
    ],
    faqs: [
      { q: "How many points do I need for Australian PR?", a: "The minimum pass mark is 65 points, though competitive invitation scores vary widely by occupation, priority sector, and state nomination stream. We conduct a detailed points and state-eligibility assessment for your specific profile." },
      { q: "What is the difference between 189, 190, and 491 visas?", a: "Subclass 189 is fully independent (no sponsor required, live anywhere). Subclass 190 requires state or territory nomination (+5 points, commitment to live and work in the nominating state/territory). Subclass 491 is a 5-year regional provisional visa (+15 points, pathway to permanent Subclass 191 after meeting 3-year regional residence and ATO notice requirements)." },
      { q: "How long does the skilled migration process take?", a: "Timeframes vary depending on your occupation's skills assessment turnaround, SkillSelect/state invitation rounds, and Department processing times." },
      { q: "Do I need a job offer for skilled migration?", a: "No job offer is required for Subclass 189, and many Subclass 190/491 streams do not require one, though Australian employment or state-specific job offers can significantly boost invitation priority." },
      { q: "Can my family be included in my PR application?", a: "Yes, your spouse/partner and dependent children can be included. Your partner's skills and English proficiency can also contribute additional points to your application." }
    ],
    seoKeywords: ["Skilled Migration Australia 189 190 491", "Canberra Matrix ACT state nomination", "PR pathway Australia 2026", "migration agent Canberra Perth"]
  },
  {
    id: "partner-visa",
    title: "Family & Partner Visas",
    description: "Reunite with your family members or bring your spouse to Australia with expert guidance.",
    icon: "Heart",
    overview: "Partner and family visas are closely scrutinised by the Department of Home Affairs. The Department requires comprehensive evidence proving the genuine and continuing nature of your relationship across four key pillars: financial, social, household, and commitment. Our registered migration agents help you build a clear portfolio of evidence, prepare statutory declarations, and present your relationship accurately for both onshore (820/801) and offshore (309/100) partner visas, as well as Parent and Child visa streams.",
    eligibility: [
      "In a genuine and ongoing relationship with an Australian citizen, PR holder, or eligible NZ citizen",
      "Married or in a de facto relationship (minimum 12 months cohabitation, unless relationship is registered)",
      "Meet health and character requirements",
      "Sponsor must be approved and meet character and sponsorship criteria"
    ],
    importantNote: "Partner visa applications require consistent evidence across four relationship pillars: financial (joint accounts, shared expenses), social (photos, statements from friends/family), household (shared living arrangements), and commitment (future plans, joint property). Weak evidence in any pillar can delay or jeopardise an outcome.",
    keyBenefits: [
      "Subclass 820/801 and 309/100 applications",
      "Comprehensive evidence compilation and formatting",
      "Parent and Child visa processing",
      "De facto relationship registration advice"
    ],
    processSteps: [
      { title: "Relationship Evidence Audit", desc: "We thoroughly audit your financial, social, household, and commitment evidence to identify gaps before lodgement." },
      { title: "Statutory Declarations", desc: "We help structure clear applicant, sponsor, and supporting witness statements that accurately reflect your relationship history." },
      { title: "Two-Stage Lodgement", desc: "We lodge the combined temporary and permanent application, ensuring all documents are correctly certified and formatted." },
      { title: "Ongoing Management", desc: "We manage all Department correspondence and prepare you for any potential interview or additional evidence requests." }
    ],
    faqs: [
      { q: "Do we need to be married to apply for a Partner Visa?", a: "No. De facto couples are eligible for Partner Visas. You generally need to prove at least 12 months of living together immediately prior to applying, unless your relationship is officially registered under an eligible Australian state/territory scheme or compelling circumstances apply." },
      { q: "How long does a Partner Visa take to process?", a: "Processing times vary based on case complexity and Departmental queues. Eligible onshore applicants generally receive a Bridging Visa while waiting, and the permanent stage (801) is assessed from 2 years after initial application." },
      { q: "What if we have been in a long-distance relationship?", a: "Long-distance relationships require careful documentation. We help you compile evidence of ongoing communication, visits, future plans, and financial interdependence." },
      { q: "Can my partner work while the visa is being processed?", a: "If you apply onshore while holding a substantive visa, your partner will generally receive a Bridging Visa A with full work rights once it takes effect." },
      { q: "What is the visa application charge?", a: "The standard base Visa Application Charge for a Partner Visa (820/801 or 309/100) is AUD $11,710 for the primary applicant (with an additional AUD $1,500 onshore application charge for applicable onshore main applicants, or reduced fees for Subclass 300 Prospective Marriage holders). Extra charges apply for dependent family members; always confirm exact totals via Home Affairs' official Visa Pricing Estimator prior to lodgement." }
    ],
    seoKeywords: ["Partner Visa 820 801 Australia", "Offshore Partner Visa 309 100", "de facto partner visa checklist 2026", "family visa migration agent Australia"]
  },
  {
    id: "visa-extensions",
    title: "Temporary Graduate (485)",
    description: "Transition from a Student Visa to a Temporary Graduate Visa (Subclass 485).",
    icon: "ShieldCheck",
    overview: "The Temporary Graduate Visa (Subclass 485) allows eligible international graduates to live, study, and work full-time in Australia after completing an Australian qualification. It includes the Post-Higher Education Work stream (for Bachelor's, Master's, and PhD graduates) and the Post-Vocational Education Work stream (for eligible VET/trade graduates). Stay periods are typically 2 years for Bachelor's and coursework Master's degrees, 3 years for Master's by research and Doctoral (PhD) graduates, and up to 18 months for the Post-Vocational Education Work stream—with eligible regional graduates able to apply for a 1–2 year Second Post-Higher Education Work extension.",
    eligibility: [
      "Held a Student Visa (Subclass 500) within the last 6 months",
      "Completed an eligible Australian qualification meeting the Australian Study Requirement",
      "35 years of age or under at time of application (up to 50 for Masters by Research, PhD graduates, and HK/BNO passport holders)",
      "Meet English language requirements (IELTS 6.5 overall with at least 5.5 in each band, or equivalent, taken within 1 year before applying)",
      "Hold valid health insurance (OVHC) and meet AFP/health/character requirements"
    ],
    importantNote: "You must apply for the Subclass 485 visa within 6 months of the date on your official course completion letter — NOT your graduation ceremony date. Missing this deadline means losing eligibility.",
    keyBenefits: [
      "Post-Higher Education Work stream applications (2–3 years standard)",
      "Post-Vocational Education Work stream processing for eligible VET/trade graduates",
      "Second Post-Higher Education Work regional extension (1–2 extra years)",
      "Migration pathway planning post-485"
    ],
    processSteps: [
      { title: "Eligibility Check", desc: "We verify your course meets the Australian Study Requirement (at least 92 CRICOS-registered weeks over at least 16 calendar months) and confirm your age and stream eligibility." },
      { title: "English & AFP Checks", desc: "We organise your valid English test scores (IELTS 6.5+ / PTE equivalent within 12 months), Australian Federal Police (AFP) clearance, and OVHC health insurance." },
      { title: "Application Lodgement", desc: "We prepare and lodge the complete application within the strict 6-month deadline from your course completion date." },
      { title: "Bridging Visa", desc: "Once lodged onshore from a substantive visa, you generally receive a Bridging Visa with full work rights while your 485 is processed." }
    ],
    faqs: [
      { q: "When must I apply for the 485 visa?", a: "You must apply within 6 months of the date on your course completion letter (NOT your graduation ceremony date). We recommend starting the process as soon as you receive your completion letter." },
      { q: "Do I need a skills assessment for the 485?", a: "The Post-Higher Education Work stream does NOT require a skills assessment. However, the Post-Vocational Education Work stream — for eligible VET/trade graduates — requires a provisional skills assessment for an eligible occupation on the MLTSSL." },
      { q: "How long is the 485 visa valid for?", a: "Post-Higher Education Work stream: 2 years for Bachelor's (including honours) and coursework/extended Master's degrees, and 3 years for Master's by research and Doctoral (PhD) graduates (5 years for Hong Kong and BNO passport holders). Eligible regional graduates may qualify for an additional 1–2 years via the Second Post-Higher Education Work stream. Post-Vocational Education Work stream: up to 18 months." },
      { q: "What is the age limit and English requirement for the 485 visa?", a: "Applicants must generally be 35 years of age or under (50 or under for Masters by Research, PhD graduates, and HK/BNO passport holders) and hold at least IELTS 6.5 overall with a minimum of 5.5 in each band (or equivalent) completed within 1 year prior to application." },
      { q: "Can I use the 485 to apply for PR?", a: "Yes, the 485 visa is a key stepping stone. You can use the time to gain Australian skilled work experience, complete a Professional Year (+5 points for eligible IT, Engineering, or Accounting graduates), and improve your English scores while preparing a skilled migration application." }
    ],
    seoKeywords: ["Subclass 485 Temporary Graduate Visa 2026", "485 Post-Higher Education Work stream", "485 visa age limit 35 IELTS 6.5", "485 regional extension Australia"]
  },
  {
    id: "appeals",
    title: "ART Appeals",
    description: "Professional representation for visa refusals and cancellations at the Tribunal.",
    icon: "Scale",
    overview: "Has your visa been refused or cancelled? You may have the right to apply for merits review at the Administrative Review Tribunal (ART). Visa refusals are stressful and time-critical. Our registered migration agents carefully review the Department's decision record, identify legal and factual issues, compile supporting evidence, and prepare detailed submissions to represent your case before the Tribunal.",
    eligibility: [
      "Must have received a formal visa refusal or cancellation notice",
      "Must be within the strict statutory time limit (usually 21 days for onshore applicants)",
      "The decision must be merits-reviewable under the Migration Act"
    ],
    importantNote: "Time is of the essence. You strictly have 21 days (for most onshore decisions) from the date of the refusal notice to lodge an appeal with the ART. If you miss this deadline, you permanently lose your right to appeal and may become unlawful.",
    keyBenefits: [
      "Immediate assessment of appeal prospects and strategy",
      "Preparation of comprehensive legal submissions and witness statements",
      "Expert representation at the ART hearing",
      "Bridging visa reinstatement and work rights management"
    ],
    processSteps: [
      { title: "Decision Review", desc: "We urgently analyze the refusal/cancellation letter and the Department's file to identify legal errors and formulate an appeal strategy." },
      { title: "Tribunal Lodgement", desc: "We lodge the appeal within the strict 21-day timeframe, securing your Bridging Visa to ensure you remain lawful." },
      { title: "Evidence Gathering", desc: "We work with you to compile compelling new evidence, statutory declarations, and expert reports to address the reasons for refusal." },
      { title: "Hearing Representation", desc: "We conduct mock hearings to prepare you, draft detailed legal submissions, and advocate for you before the Tribunal Member." }
    ],
    faqs: [
      { q: "How long do I have to appeal?", a: "Strictly 21 days for most onshore refusals, and sometimes as little as 7 days for cancellations. Miss this deadline, and you lose your right to appeal. Contact us immediately." },
      { q: "Can I stay in Australia during the appeal?", a: "Yes, you will generally be granted a Bridging Visa (usually with the same conditions as your previous visa) that allows you to remain lawfully in Australia until the ART makes a decision." },
      { q: "How long does the ART process take?", a: "Processing times vary significantly depending on the visa subclass. Some appeals take 6-12 months, while others (like Partner Visas) can take 2-3 years. You remain lawful during this entire period." },
      { q: "Can I work while waiting for the ART hearing?", a: "Usually, yes. Your Bridging Visa will typically carry over the work rights of the visa you held before applying. If you don't have work rights, we can often apply for them based on financial hardship." }
    ],
    seoKeywords: ["ART appeal migration agent Australia", "Administrative Review Tribunal visa refusal", "student visa refusal appeal 21 days"]
  },
  {
    id: "citizenship",
    title: "Citizenship Applications",
    description: "Complete support for acquiring Australian Citizenship.",
    icon: "Landmark",
    overview: "Becoming an Australian citizen is the final and most rewarding step in your migration journey. It grants you the right to vote, hold an Australian passport, and live in Australia permanently without visa conditions. While the process may seem straightforward, miscalculating residency periods or failing to provide sufficient character evidence can lead to delays or refusal. We assist eligible permanent residents with their citizenship applications, ensuring all residency, character, and identity requirements are perfectly documented.",
    eligibility: [
      "Hold Australian Permanent Residency",
      "Meet the general residence requirement (4 years lawful residence, including 12 months as a PR)",
      "Be of good character (no serious criminal convictions)",
      "Intend to reside in or maintain a close and continuing association with Australia",
      "Pass the Australian Citizenship Test (unless exempt)"
    ],
    importantNote: "The residency calculator can be complex if you have travelled outside Australia frequently. You must not have been absent for more than 12 months in the past 4 years, and no more than 90 days in the 12 months immediately before applying.",
    keyBenefits: [
      "Accurate residency requirement calculation",
      "Complex character requirement review and submissions",
      "Complete application compilation and lodgement",
      "Citizenship test and interview preparation guidance"
    ],
    processSteps: [
      { title: "Eligibility & Residency Check", desc: "We carefully calculate your travel history to confirm you meet the strict 4-year residency requirement." },
      { title: "Document Compilation", desc: "We compile your identity, character (overseas police clearances), and supporting documents." },
      { title: "Lodgement", desc: "We submit the application and liaise with the Department regarding your interview date." },
      { title: "Citizenship Test", desc: "We provide resources to help you pass the citizenship test and attend the ceremony." }
    ],
    faqs: [
      { q: "When can I apply for Australian citizenship?", a: "You must have lived in Australia on a valid visa for 4 years immediately before applying, including the last 12 months as a Permanent Resident." },
      { q: "Can I leave Australia while waiting for my citizenship?", a: "Yes, but you must have a valid travel facility (Resident Return Visa) on your permanent visa to return to Australia. Citizenship processing can take 6-12 months." },
      { q: "What happens if I fail the citizenship test?", a: "You can retake the test on the same day if time permits, or you can book another appointment. There is no penalty for failing, and you can try again." },
      { q: "Do I need to renounce my current citizenship?", a: "Australia allows dual citizenship. However, you must check if your home country allows it, as some countries automatically revoke your citizenship when you acquire another." }
    ]
  },
  {
    id: "gte-compliance",
    title: "Genuine Student (GS) & Compliance",
    description: "Expert guidance in preparing Genuine Student (GS) responses and adhering to visa conditions.",
    icon: "ShieldCheck",
    overview: "Maintaining your visa status is just as important as obtaining it. The Department of Home Affairs strictly monitors visa conditions, particularly regarding work hours (Condition 8105), course progression (Condition 8202), and maintaining enrolment. We provide proactive Genuine Student (GS) and compliance advice to help you avoid breaches, and if you receive a Show Cause notice or a Notice of Intention to Cancel (NOIC), our agents prepare timely, structured submissions to protect your status.",
    eligibility: [
      "Student Visa (Subclass 500) applicants preparing Genuine Student (GS) responses",
      "Current visa holders subject to specific conditions (e.g., 8105, 8202)",
      "Students facing 'Show Cause' notices from education providers",
      "Individuals issued a 'Notice of Intention to Cancel' (NOIC) by the Department"
    ],
    importantNote: "If you receive a Notice of Intention to Cancel (NOIC) from the Department, strict response deadlines apply (often 5 to 28 days depending on the ground). Seek registered migration advice immediately to protect your status and avoid exclusion periods.",
    keyBenefits: [
      "Tailored Genuine Student (GS) response preparation for complex histories",
      "Urgent response to s56 (Request for Information) notices",
      "Strategic response to Notice of Intention to Cancel (NOIC)",
      "Course change (Standard 7) compliance and release letters"
    ],
    processSteps: [
      { title: "Situation Analysis", desc: "We immediately review your visa conditions, academic progression, or the specific compliance issue raised by the Department." },
      { title: "Document Drafting", desc: "We prepare thorough responses, statutory declarations, or 'Show Cause' submissions on your behalf." },
      { title: "Submission & Liaison", desc: "We submit the response directly to the Department or your education provider and handle all subsequent communication." },
      { title: "Resolution Strategy", desc: "We map out a clear strategy to return you to full compliance and secure your ongoing stay in Australia." }
    ],
    faqs: [
      { q: "What happens if I breach a visa condition?", a: "Your visa may be subject to cancellation, which can affect future Australian visa eligibility and carry a 3-year exclusion period in certain cases. Seek registered migration advice promptly rather than ignoring the issue." },
      { q: "Can I change my course without breaching my visa?", a: "It depends on your visa conditions (such as Condition 8202) and Standard 7 of the National Code. Generally, if you have not completed 6 months of your principal course, you need a 'Release Letter' from your current provider, and changing to a lower AQF level may require a new Student Visa." },
      { q: "What is a 'Show Cause' notice?", a: "A 'Show Cause' notice is issued by your university or college if you are at risk of failing academic progress or attendance requirements. We help you prepare a clear submission with supporting evidence to address the provider's concerns." }
    ],
    seoKeywords: ["Genuine Student GS statement help", "visa compliance condition 8105 8202", "NOIC visa cancellation response Australia", "course change release letter Standard 7"]
  },
  {
    id: "skill-assessment-migration",
    title: "Skill Assessment",
    description: "Assistance with obtaining positive skill assessments for migration purposes.",
    icon: "ClipboardCheck",
    overview: "A positive skill assessment is the mandatory first step for all points-tested skilled migration visas (189, 190, 491) and employer-sponsored visas. Each occupation is assessed by a specific authority (e.g., VETASSESS, TRA, ACS, Engineers Australia, CPA), and each has entirely different rules, evidentiary requirements, and processing times. We manage the entire complex documentation process, ensuring your qualifications and work experience perfectly align with Australian ANZSCO standards.",
    eligibility: [
      "Hold a qualification relevant to your nominated occupation",
      "Possess verifiable post-qualification work experience (requirements vary by authority)",
      "Meet English language requirements specific to the assessing body",
      "Ability to provide detailed tax, superannuation, and employment records"
    ],
    importantNote: "Assessing bodies are extremely strict regarding work experience evidence. Cash-in-hand employment or work experience without corresponding tax/bank records is almost never accepted. We conduct a rigorous audit of your documents before submission.",
    keyBenefits: [
      "Comprehensive document auditing and formatting to authority standards",
      "RPL (Recognition of Prior Learning) and CDR report guidance",
      "Direct liaison with assessing bodies to resolve complex queries",
      "Fast-track processing requests where available"
    ],
    processSteps: [
      { title: "Authority & ANZSCO Identification", desc: "We map your specific background to the correct ANZSCO occupation code and identify the corresponding assessing authority." },
      { title: "Evidence Compilation", desc: "We gather and audit your qualifications, payslips, tax returns, bank statements, and draft detailed employment reference letters." },
      { title: "Submission & Management", desc: "We lodge the assessment and handle any requests for further information (RFI) from the assessor." },
      { title: "Outcome & Next Steps", desc: "Upon receiving a positive assessment, we immediately integrate it into your SkillSelect Expression of Interest." }
    ],
    faqs: [
      { q: "How long does a skills assessment take?", a: "Standard processing ranges from 8 to 16 weeks depending on the authority. Some bodies, like VETASSESS and Engineers Australia, offer fast-track options (10-20 days) for an additional fee." },
      { q: "Do I need a skills assessment for an employer-sponsored visa?", a: "Often, yes. While the 482 visa only requires it for certain trade occupations or specific passports, the permanent 186 visa (Direct Entry) strictly requires a positive skills assessment." },
      { q: "What if my degree is not directly related to my work?", a: "For some authorities (like VETASSESS), a highly relevant degree is required. For others (like ACS), extensive work experience or an RPL report can substitute for a formal IT qualification. We advise you on the best path." }
    ]
  },
  {
    id: "skills-in-demand-482",
    title: "Skills in Demand (482)",
    description: "Employer-sponsored pathway for skilled workers to live and work in Australia temporarily with a route to PR.",
    icon: "Handshake",
    overview: "The Skills in Demand visa (Subclass 482) replaced the former Temporary Skill Shortage (TSS) visa as Australia's primary employer-sponsored work visa. It enables approved Australian businesses to sponsor qualified overseas workers for up to 4 years across the Core Skills, Specialist Skills, and Labour Agreement streams. Eligible 482 holders can transition to Permanent Residency via the Subclass 186 Temporary Residence Transition (TRT) stream. We assist both employers with sponsorship and nomination applications and workers with visa lodgement.",
    eligibility: [
      "Must have an approved Australian employer willing to sponsor you",
      "Occupation must be on the Core Skills Occupation List (CSOL) for the Core Skills stream (or eligible ANZSCO Major Groups 1, 2, 4, 5, or 6 for Specialist Skills)",
      "Minimum 1 year of relevant full-time (or equivalent) work experience (typically within the last 5 years)",
      "Salary must meet the relevant income threshold (CSIT AUD $79,423 or SSIT AUD $146,576 for 2026–27) and the Annual Market Salary Rate (AMSR)",
      "Meet English language (IELTS 5.0 in each component or equivalent unless exempt), health, and character requirements"
    ],
    importantNote: "The employer MUST be approved as a Standard Business Sponsor before nominating a worker. For nominations lodged from 1 July 2026 to 30 June 2027, salaries must meet both the AMSR and the indexed Core Skills Income Threshold (AUD $79,423) or Specialist Skills Income Threshold (AUD $146,576).",
    keyBenefits: [
      "Clear pathway to Permanent Residency (186 TRT) across streams",
      "Up to 4 years stay with full work rights for you and eligible family members",
      "Up to 180 days to find a new sponsor if employment ends",
      "No age limit for the 482 visa itself (age limits apply when transitioning to 186 PR unless exempt)"
    ],
    processSteps: [
      { title: "Standard Business Sponsorship (SBS)", desc: "We assist the employer in applying for SBS approval to legally sponsor overseas workers." },
      { title: "Nomination Lodgement", desc: "We prepare the nomination, proving genuine need, Labour Market Testing (if applicable), and salary compliance." },
      { title: "Visa Application", desc: "We lodge the applicant's visa, managing skills assessments (if required), English tests, and police checks." },
      { title: "PR Transition Planning", desc: "Upon grant, we map out the exact timeline and requirements for your eventual transition to Permanent Residency." }
    ],
    faqs: [
      { q: "What are the visa streams for the 482?", a: "There are three streams: Specialist Skills (for high earners meeting the SSIT of AUD $146,576 in 2026–27 across eligible ANZSCO groups), Core Skills (for CSOL occupations meeting the CSIT of AUD $79,423 in 2026–27), and Labour Agreement (for industry/company-specific agreements)." },
      { q: "Is there an age limit?", a: "No, there is no age limit to apply for the 482 visa. However, when you transition to PR (Subclass 186), you generally must be under 45 years of age, unless a specific exemption applies." },
      { q: "Can I change employers on a 482 visa?", a: "Yes. If you stop working for your sponsoring employer, you generally have up to 180 days at a time to find a new approved sponsor, apply for another visa, or depart Australia, and you can work during that transition window." },
      { q: "Do I need a skills assessment for the 482?", a: "A formal skills assessment is mandatory for specific trade occupations and passport combinations. All applicants must still demonstrate at least 1 year of relevant full-time (or equivalent) work experience." }
    ],
    seoKeywords: ["Skills in Demand Subclass 482 2026", "CSIT 79423 SSIT 146576", "Core Skills Occupation List CSOL", "employer sponsored visa 482 to 186 PR"]
  },
  {
    id: "skilled-regional-191",
    title: "Skilled Regional PR (191)",
    description: "Permanent Residency for provisional visa holders who have lived and worked in regional Australia.",
    icon: "Landmark",
    overview: "The Subclass 191 Permanent Residence (Skilled Regional) visa is the permanent residency pathway for holders of a Subclass 491 or 494 provisional visa. After holding your eligible regional provisional visa and complying with regional residence and work conditions for at least 3 years, this visa grants full permanent residency. There is no points test, no employer sponsorship requirement, and no minimum income threshold—you simply provide ATO Notices of Assessment for 3 income years.",
    eligibility: [
      "Hold an eligible visa (Subclass 491 or 494) for at least 3 years",
      "Have lived, worked, and studied in a designated regional area in compliance with visa conditions (especially Condition 8579)",
      "Provide Notices of Assessment (NOAs) issued by the ATO for 3 income years during the provisional period"
    ],
    importantNote: "The Subclass 191 visa has no minimum taxable income threshold. You must provide 3 ATO Notices of Assessment (for 3 relevant income years) and demonstrate strict compliance with regional residence/work conditions.",
    keyBenefits: [
      "Full Permanent Residency — live and work anywhere in Australia once granted",
      "No points test required for the 191 stage",
      "No employer sponsorship required",
      "Direct pathway to Australian Citizenship after meeting residency requirements"
    ],
    processSteps: [
      { title: "Compliance Audit", desc: "We review your residential and employment history to ensure you have strictly adhered to regional visa conditions." },
      { title: "Document Preparation", desc: "We gather your 3 years of ATO Notices of Assessment, regional evidence (leases, utility bills, payslips), and updated health/character documents." },
      { title: "Visa Lodgement", desc: "We lodge the 191 visa application ensuring a decision-ready submission for faster processing." },
      { title: "Grant & Freedom", desc: "Once granted, your regional restrictions are lifted, granting you unrestricted permanent residency." }
    ],
    faqs: [
      { q: "Do I have to stay in my nominating state?", a: "While on the 491, you must live, work, and study in a designated regional area. Always check your state nomination commitment and update Home Affairs if your address changes. Once the 191 is granted, you can live anywhere in Australia." },
      { q: "What is the minimum income requirement for the 191?", a: "There is no minimum income dollar threshold for the Subclass 191 visa. You must provide 3 ATO Notices of Assessment for relevant income years." },
      { q: "Can I include a partner who wasn't on my original 491?", a: "Yes, you can add a spouse or de facto partner to your 191 application, provided you can prove the relationship is genuine and continuing." }
    ],
    seoKeywords: ["Subclass 191 Permanent Residence Skilled Regional", "491 to 191 PR checklist", "ATO Notice of Assessment 191 visa"]
  },
  {
    id: "training-visa-407",
    title: "Training Visa (407)",
    description: "Temporary visa for workplace-based occupational training and professional development in Australia.",
    icon: "Wrench",
    overview: "The Subclass 407 Training Visa allows individuals to undertake structured, workplace-based occupational training in Australia for up to 2 years. Under 2026 Department of Home Affairs reforms, sponsorship and nomination must be approved before lodging the visa application (effective 11 March 2026), and effective 12 November 2026, applicants must be physically outside Australia both when they apply for the visa and when it is granted.",
    eligibility: [
      "Sponsor must be an approved Temporary Activities Sponsor",
      "Sponsor must hold an approved Training Visa nomination before the visa is lodged (March 2026 rule)",
      "Applicant must be physically outside Australia at lodgement and at grant (November 2026 rule)",
      "Meet occupational training stream, English (Functional English), health, and character requirements"
    ],
    importantNote: "Strict 2026 rules apply: (1) Since 11 March 2026, lodging a 407 visa before sponsorship and nomination are approved makes the application invalid; (2) Since 12 November 2026, applicants must apply and be granted while physically offshore (no onshore bridging visa applies).",
    keyBenefits: [
      "Up to 2 years of structured workplace training",
      "Enhance skills in your current occupation or field of study",
      "Include eligible family members in your application",
      "Gain valuable Australian workplace experience"
    ],
    processSteps: [
      { title: "Sponsorship Approval", desc: "Your employer/organisation must first be approved as a Temporary Activities Sponsor." },
      { title: "Nomination Approval", desc: "Your sponsor lodges and receives approval for a Training Visa nomination." },
      { title: "Offshore Visa Application", desc: "Once both sponsorship and nomination are approved, you lodge your 407 visa application while physically outside Australia." }
    ],
    faqs: [
      { q: "Can I apply for a 407 visa while inside Australia?", a: "Effective 12 November 2026, applicants must be physically outside Australia both at the time of application lodgement and at the time of visa grant." },
      { q: "Can I work outside my training?", a: "No. Condition 8102 strictly limits you to work that is directly related to your approved training program." },
      { q: "Is this a pathway to PR?", a: "No, the 407 is a temporary training visa. However, the skills and experience gained can support future skilled migration or employer-sponsored pathways." },
      { q: "Do I need health insurance?", a: "Yes, you must maintain adequate private health insurance for the entire duration of your stay." }
    ],
    seoKeywords: ["Training Visa Subclass 407 2026", "407 visa November 2026 offshore rule", "407 sponsorship nomination sequential rule"]
  }
];

export const studyServices: ServiceDetail[] = [
  {
    id: "university-admissions",
    title: "University & College Admissions",
    description: "End-to-end support for applying to Australia's top universities and vocational colleges.",
    icon: "Landmark",
    overview: "Choosing the right institution is the foundation of your Australian journey. We partner with over 300 universities, vocational education and training (VET) colleges, and English language schools across Australia and globally. Because we are an authorized representative, we offer priority application processing, application fee waivers at participating institutions, and direct lines of communication with admission teams to help secure your Offer Letter faster. Whether you're aiming for a Group of Eight (Go8) university or an affordable regional institution, we manage the entire enrollment process from application to Confirmation of Enrolment (CoE).",
  eligibility: [
    "Completed high school (Year 12 equivalent) or previous tertiary study",
    "Meet the academic entry requirements for your chosen course",
    "Meet English language requirements (IELTS/PTE)",
    "Provide a valid passport and academic transcripts"
  ],
  importantNote: "Our university admission services are 100% free for international students. We do not charge processing fees to lodge your applications, as we are officially funded by our partner education institutions.",
  keyBenefits: [
    "Free admission processing and application fee waivers (save $100-$150 per application)",
    "Priority processing and direct university liaison",
    "RPL (Recognition of Prior Learning) and credit transfer negotiation",
    "Concurrent CoE packaging (e.g., ELICOS + Bachelor)"
  ],
  processSteps: [
    { title: "Course Matching & Selection", desc: "We align your academic background, budget, and long-term goals with 3-5 suitable institutions." },
    { title: "Document Certification", desc: "We verify and certify your academic transcripts, English scores, and passport." },
    { title: "Direct Lodgement", desc: "We submit your applications directly through our agent portals for priority assessment." },
    { title: "Offer & CoE Issuance", desc: "We guide you through accepting your offer, arranging payment, and securing your CoE for visa lodgement." }
  ],
  faqs: [
    { q: "Is there a fee for your admission services?", a: "No, our admission services are completely free for international students. We are officially appointed representatives funded by the universities." },
    { q: "How long does it take to get an Offer Letter?", a: "Typically 1-2 weeks, but our priority partnerships often result in 48-hour turnarounds for complete applications." },
    { q: "Can I apply to multiple universities at once?", a: "Yes, we usually recommend applying to 2-3 universities to give you options regarding scholarships and campus locations." },
    { q: "What if my English score is too low?", a: "We can package your main course with an ELICOS (English Language Intensive Courses for Overseas Students) program, allowing you to study English first before starting your degree." }
  ]
  },
{
  id: "scholarship",
    title: "Scholarship Assistance",
      description: "Identify and apply for merit-based and regional scholarships to reduce your tuition fees.",
        icon: "GraduationCap",
          overview: "Australian education is a significant investment. We help international students access millions of dollars in available scholarships, grants, and bursaries to significantly reduce tuition costs. Our team maintains an active database of university-specific, government, and regional scholarships. We don't just find the scholarships; we help you craft compelling Statements of Purpose (SOP) and build strong applications to maximize your chances of success.",
            eligibility: [
              "Applied for or holding an offer for an Australian institution",
              "Strong academic record (for merit-based scholarships)",
              "Willingness to study in designated areas (for regional scholarships)",
              "Meet specific nationality or diversity criteria (where applicable)"
            ],
              importantNote: "Many regional universities offer automatic 15% to 30% international student bursaries simply for applying. You do not necessarily need a perfect GPA to receive substantial financial assistance.",
                keyBenefits: [
                  "Access to university tuition reductions and merit scholarships (typically 15%–50%)",
                  "Regional university bursary and campus scholarship profiling",
                  "Vice-Chancellor and faculty merit scholarship applications",
                  "Personalised scholarship matching based on your academic profile"
                ],
                  processSteps: [
                    { title: "Profile Analysis", desc: "We comprehensively assess your GPA, extracurriculars, and background against available scholarship criteria." },
                    { title: "Opportunity Mapping", desc: "We present a curated list of scholarships you are highly likely to secure." },
                    { title: "Statement of Purpose Drafting", desc: "We help you draft, review, and refine compelling scholarship essays and SOPs." },
                    { title: "Application Lodgement", desc: "We submit concurrent scholarship applications alongside your university admissions." }
                  ],
                    faqs: [
                      { q: "Do I need top grades to get a scholarship?", a: "Not always. While Vice-Chancellor merit scholarships require high GPAs, many universities offer automatic 'International Student Bursaries' or 'Regional Campus Scholarships' that grant 15-25% off tuition to eligible applicants." },
                      { q: "When should I apply for scholarships?", a: "Scholarship applications should usually be submitted simultaneously with your course application. Some highly competitive government scholarships close 6-9 months before the semester begins." },
                      { q: "Can I get a full scholarship (100%)?", a: "Full scholarships for international students (like the Australia Awards) are highly competitive and usually require government sponsorship or research funding. Most university scholarships cover 15% to 50% of tuition fees." },
                      { q: "Do scholarships cover living expenses?", a: "Most university scholarships only cover a portion of tuition fees, though select research or government-funded fellowships (such as Australia Awards) also provide living stipends. Note that the former federal Destination Australia scholarship closed to new funding rounds in July 2024, though many regional universities continue to offer their own regional bursaries." }
                    ],
                      seoKeywords: ["international student scholarships Australia 2026", "university tuition bursary regional Australia", "merit scholarship Australia"]
},
{
  id: "counselling",
    title: "Career & Study Counselling",
      description: "Unsure what to study? Let our expert counselors map your education to your career goals.",
        icon: "UserCheck",
          overview: "Your choice of course often dictates your Permanent Residency (PR) eligibility down the line. Our counselors are uniquely trained in both education admissions and migration pathways, ensuring your study plan perfectly aligns with Australia's skilled occupation lists. We take the time to understand your passions, budget, and long-term goals, providing data-driven advice on future job demand, salary expectations, and state-specific migration trends.",
            eligibility: [
              "Open to prospective international students (offshore)",
              "Current international students looking to change courses or providers",
              "Graduates seeking further studies for migration points"
            ],
              importantNote: "Never choose a course solely because it's cheap. We ensure your selected course is CRICOS registered, meets the Australian Study Requirement (ASR) for the 485 visa, and leads to a relevant skills assessment.",
                keyBenefits: [
                  "Strategic PR pathway mapping from Day 1",
                  "Course-to-career alignment based on current skilled occupation lists",
                  "Comprehensive budget planning and cost-of-living analysis",
                  "City and campus selection based on state sponsorship (190/491) trends"
                ],
                  processSteps: [
                    { title: "Discovery Session", desc: "A detailed 1-on-1 consultation to understand your academic history, passions, and long-term migration goals." },
                    { title: "Pathway Mapping", desc: "We present 2-3 tailored study-to-migration pathways, highlighting the pros, cons, and costs of each." },
                    { title: "Institution Selection", desc: "We shortlist the best universities or colleges that fit your chosen pathway and budget." },
                    { title: "Action Plan", desc: "We provide a concrete timeline for English tests, admissions, and visa lodgement to execute the plan." }
                  ],
                    faqs: [
                      { q: "Can I change my course after I arrive in Australia?", a: "Yes, but there are strict visa rules (Standard 7). If you want to change providers within the first 6 months of your principal course, you must obtain a 'Release Letter' from your current university. We can guide you through this." },
                      { q: "What courses offer the best PR pathways?", a: "Currently, occupations in Healthcare (Nursing, Social Work), IT, Engineering, Education (Teaching), and specific Trades (Chef, Automotive) have strong PR pathways. We match these trends to your interests." },
                      { q: "Do I have to study a degree, or can I do a trade course?", a: "Trade courses (like Commercial Cookery or Carpentry) are highly popular and offer excellent PR pathways. They are often cheaper than university degrees but require a specific Job Ready Program (JRP) for the skills assessment." },
                      { q: "Should I study in a regional area?", a: "Studying in a designated regional area (like Adelaide, Perth, or Hobart) provides significant migration benefits, including 5 extra PR points and access to longer post-study work visas (Subclass 485) and State Sponsorship (Subclass 491)." }
                    ]
},
{
  id: "pte-preparation",
    title: "PTE Preparation",
      description: "Comprehensive coaching for Pearson Test of English (PTE) success.",
        icon: "BookOpen",
          overview: "Achieving a high score in the Pearson Test of English (PTE) is often the fastest way to secure crucial migration points (up to 20 points for Superior English). Our structured PTE preparation classes are designed by certified Pearson trainers to help you achieve your target score efficiently. Unlike IELTS, PTE is fully computer-scored, meaning success relies heavily on understanding the algorithm's scoring criteria. We focus heavily on test strategies, time management, algorithmic templates, and extensive AI-scored practice.",
            eligibility: [
              "Open to all international students and migrants",
              "Basic understanding of English required before commencing intensive modules"
            ],
              importantNote: "The PTE algorithm heavily rewards oral fluency and pronunciation in the Speaking module. Hesitation or self-correction can severely impact your score. Our classes utilize specialized software to analyze and correct your pitch and pacing.",
                keyBenefits: [
                  "Small class sizes (max 10) for highly personalized attention",
                  "Unlimited mock tests with instantaneous AI scoring feedback",
                  "Flexible timetable (morning, evening, and weekend batches)",
                  "Targeted templates for writing and speaking modules"
                ],
                  processSteps: [
                    { title: "Diagnostic Test", desc: "You complete a full mock test on day one to assess your baseline score and identify specific weaknesses." },
                    { title: "Intensive Coaching", desc: "We focus on mastering the 20 different question types, prioritizing high-yield sections like Read Aloud and Write from Dictation." },
                    { title: "Template Mastery", desc: "You learn and practice our proven, algorithm-friendly templates for the Essay and Describe Image tasks." },
                    { title: "Mock Exams", desc: "You complete timed mock exams under exact test conditions to build stamina and confidence." }
                  ],
                    faqs: [
                      { q: "Is PTE easier than IELTS?", a: "Many students find it easier to achieve a high score (equivalent to IELTS 7.0 or 8.0) in PTE because the marking is objective and relies on a computer algorithm rather than a human examiner. Writing and Speaking scores are generally easier to maximize in PTE." },
                      { q: "How long does the preparation course take?", a: "Most students achieve their target scores within 4-6 weeks of intensive coaching. However, if you are aiming for 79+ (Superior English), you may need 8-12 weeks depending on your baseline." },
                      { q: "How is the PTE scored?", a: "PTE uses an automated scoring system ranging from 10 to 90. Your overall score is based on your performance across all test items. Crucially, tasks are integrated—for example, Reading Aloud affects both your Reading and Speaking scores." }
                    ]
},
{
  id: "ielts-preparation",
    title: "IELTS Preparation",
      description: "Targeted training to achieve your desired IELTS band score.",
        icon: "BookOpen",
          overview: "Whether you need IELTS for university admission, professional registration (like Nursing or Teaching), or skilled migration, our expert tutors provide the strategies needed to conquer all four test components. We offer tailored streams for both Academic IELTS (required for university and specific skill assessments) and General Training IELTS (often sufficient for PR or trade-based migration). Our curriculum focuses on breaking down the complex grading rubric so you know exactly what the examiners are looking for.",
            eligibility: [
              "Open to all international students and migrants",
              "Intermediate English proficiency recommended before starting"
            ],
              importantNote: "Always check your specific skills assessing or registration authority's current English standards before booking a test. For example, AHPRA/NMBA accepts both Academic IELTS and test-centre PTE Academic (under updated April 2026 score standards: IELTS 7.0 overall with 6.5 Writing and 7.0 L/R/S, or PTE 63 overall with L 58, R 59, W 60, S 76), while AITSL for teaching generally requires Academic IELTS.",
                keyBenefits: [
                  "Classes taught by former IELTS examiners and certified TESOL trainers",
                  "Distinct focus streams for Academic vs. General Training",
                  "Weekly timed writing assessments with detailed, line-by-line feedback",
                  "Extensive library of official Cambridge past papers"
                ],
                  processSteps: [
                    { title: "Initial Assessment", desc: "We conduct a speaking and writing assessment to identify your weak areas across the four bands." },
                    { title: "Skill Development", desc: "We teach specific techniques for the IELTS format, such as skimming/scanning for Reading and structured paragraphing for Writing." },
                    { title: "Speaking Practice", desc: "You participate in weekly 1-on-1 mock speaking interviews focusing on lexical resource and grammatical range." },
                    { title: "Final Review", desc: "You complete full-length practice tests under timed conditions to simulate test-day pressure." }
                  ],
                    faqs: [
                      { q: "What band score do I need?", a: "It depends heavily on your goal. Student visas usually require 5.5-6.0. University admissions generally require 6.5. Skilled migration often requires 'Proficient' (7.0 in all bands) or 'Superior' (8.0 in all bands)." },
                      { q: "Why is IELTS Writing so difficult?", a: "IELTS Writing requires strict adherence to task achievement, coherence, lexical resource, and grammatical accuracy. Many students fail to score 7.0 because they do not directly answer the prompt or fail to structure their essay logically. Our classes focus heavily on this." },
                      { q: "Can I combine scores from two different tests?", a: "No. For migration purposes, you must achieve the required score in a single sitting. However, for certain professional registrations (like Nursing), you may be able to combine scores from two tests taken within 6 months, under strict conditions." }
                    ]
},
{
  id: "professional-year",
    title: "Professional Year (PY)",
      description: "Enhance your employability and earn extra migration points with PY programs.",
        icon: "BriefcaseBusiness",
          overview: "The Professional Year (PY) Program is a highly sought-after 44-week course designed to bridge the gap between full-time study and professional employment in Australia. Approved by the Department of Home Affairs, it is specifically designed for international graduates in IT (ACS), Engineering (Engineers Australia), and Accounting (CPA/CA). Completing a PY not only provides you with a guaranteed 12-week internship in an Australian workplace but also awards you 5 crucial points towards your skilled migration (PR) points test.",
            eligibility: [
              "Graduated with a related degree in Accounting, IT, or Engineering from an Australian institution",
              "Hold or have applied for a Temporary Graduate Visa (Subclass 485)",
              "Possess a valid positive skills assessment for your occupation",
              "Minimum IELTS score of 6.0 (with no band less than 6.0)"
            ],
              importantNote: "The 5 migration points awarded for completing a PY are only valid for 4 years from the course start date. It is critical to time your enrollment strategically to ensure the points are valid when you submit your Expression of Interest (EOI).",
                keyBenefits: [
                  "Earn 5 extra points for Skilled Migration (Subclass 189/190/491)",
                  "Guaranteed 12-week internship placement in an Australian company",
                  "Fulfills the skills assessment requirement for Accounting graduates",
                  "Extensive resume building, interview preparation, and networking"
                ],
                  processSteps: [
                    { title: "Eligibility & Provider Selection", desc: "We confirm your eligibility and help you choose from top-tier PY providers (e.g., Navitas, Performance Education, Monash Professional Pathways) based on your budget and location." },
                    { title: "Enrollment & Visa Linkage", desc: "We handle the enrollment paperwork and ensure your 485 visa status aligns with the course requirements." },
                    { title: "Coursework Phase", desc: "You complete 32 weeks of classroom learning focused on Australian workplace culture, business communication, and WHS." },
                    { title: "Internship Phase", desc: "You complete a 12-week, full-time internship in your specific field, gaining invaluable local experience." }
                  ],
                    faqs: [
                      { q: "Who is eligible for a Professional Year?", a: "Only international graduates who have completed an Australian degree in Accounting, IT, or Engineering and hold a subclass 485 visa are eligible. Other disciplines do not have an approved PY program." },
                      { q: "Is an internship guaranteed?", a: "Yes. All approved PY providers guarantee a 12-week internship placement related to your field of study. In many cases, these internships lead to offers of full-time employment." },
                      { q: "Can I do a PY on a Student Visa?", a: "No. You must have applied for, or currently hold, a Temporary Graduate Visa (Subclass 485) to commence a Professional Year program." },
                      { q: "How much does it cost?", a: "Costs vary significantly by provider and discipline, ranging from $7,000 to $13,000. We often have access to provider scholarships or promotional pricing to reduce this cost." }
                    ]
}
];

export const otherServices: ServiceDetail[] = [
  {
    id: "oshc",
    title: "Health Insurance (OSHC & OVHC)",
    description: "Mandatory health cover secured at competitive rates from major Australian providers.",
    icon: "HeartPulse",
    overview: "Overseas Student Health Cover (OSHC) is a strict mandatory requirement for all Student Visa (Subclass 500) applicants, and Overseas Visitor Health Cover (OVHC) is required for most other temporary visas (like the 485 or 482). Without valid health insurance covering the exact dates of your intended stay, your visa application will be refused. We partner directly with Australia's leading health funds—Bupa, Medibank, NIB, and Allianz—to generate your policy certificate instantly at no extra cost to you.",
    eligibility: [
      "International students applying for or renewing a Student Visa (OSHC)",
      "Temporary workers and graduates on 485, 482, or 407 visas (OVHC)",
      "Couples and families requiring joint policies"
    ],
    importantNote: "Your OSHC policy must strictly align with your visa dates. For students, the policy must generally cover you from the date you arrive in Australia until 1-2 months after your course end date, depending on the course length.",
    keyBenefits: [
      "Instant policy certificate generation for immediate visa lodgement",
      "Couples and Family cover options correctly structured for DIBP requirements",
      "Easy upgrades, extensions, and refunds if your visa is refused",
      "We guarantee the lowest retail price—no hidden agency fees"
    ],
    processSteps: [
      { title: "Needs Assessment", desc: "We determine the exact start and end dates required based on your course CoE and visa type." },
      { title: "Quote Generation", desc: "We provide comparative quotes across Bupa, Medibank, NIB, and Allianz so you can choose the best value." },
      { title: "Purchase & Issuance", desc: "You securely pay the premium, and we generate the official policy certificate instantly." },
      { title: "Visa Integration", desc: "We attach the active policy number directly to your ImmiAccount visa application." }
    ],
    faqs: [
      { q: "Is it cheaper to buy through you than directly from the provider?", a: "We offer the exact same retail price as the providers, guaranteed. We do not charge processing fees; we simply save you the administrative hassle and ensure the dates perfectly match immigration requirements." },
      { q: "What does OSHC actually cover?", a: "OSHC covers out-of-hospital medical treatment (visiting a GP), in-hospital medical treatment, public hospital shared ward accommodation, some prescription medicines, and emergency ambulance services." },
      { q: "Can I get a refund if my visa is refused?", a: "Yes. If your visa is refused or if you decide not to travel to Australia, you are entitled to a full refund of your premium. We process this refund on your behalf." },
      { q: "Do I have to pay the whole amount upfront?", a: "Yes. For Student Visas (OSHC), the Department requires the entire premium for the full duration of your visa to be paid upfront before the visa is lodged. For OVHC (e.g., 485 visa), monthly payments are usually allowed." }
    ]
  },
  {
    id: "taxation",
    title: "Taxation & Accounting",
    description: "Tax File Number (TFN), ABN setup, and annual tax return filing for international students.",
    icon: "Calculator",
    overview: "Working in Australia means dealing with the Australian Taxation Office (ATO). Whether you are working part-time at a café or launching your own freelance business, strict compliance is required. Our partnered registered tax agents ensure you are legally compliant while maximizing your legal tax refunds. From setting up your initial Tax File Number (TFN) to filing your annual returns and claiming your superannuation when you leave, we handle the financial bureaucracy so you don't have to.",
    eligibility: [
      "All international students and temporary visa holders working in Australia",
      "Individuals starting a sole trader business (Uber, food delivery, freelancing)"
    ],
    importantNote: "The Australian financial year runs from July 1st to June 30th. You must lodge a tax return (or a 'non-lodgment advice' if you didn't work) between July 1st and October 31st every year to avoid heavy ATO fines.",
    keyBenefits: [
      "Free initial TFN (Tax File Number) Registration upon arrival",
      "ABN (Australian Business Number) setup for freelancers and contractors",
      "Maximum legal annual tax return filing by registered tax agents",
      "Departing Australia Superannuation Payment (DASP) claims"
    ],
    processSteps: [
      { title: "TFN/ABN Setup", desc: "We apply for your tax identifiers immediately upon your arrival in Australia." },
      { title: "Record Keeping Advice", desc: "We provide a simple guide on what work-related expenses (uniforms, courses, tools) you can legally claim." },
      { title: "Annual Filing", desc: "Between July and October, our accountants calculate your income, apply deductions, and lodge your return." },
      { title: "Refund Processing", desc: "Your tax refund is deposited directly into your Australian bank account by the ATO." }
    ],
    faqs: [
      { q: "Do I need to pay tax on Australian income as an international student?", a: "Yes. If you stay in Australia for more than 6 months, you are generally considered an 'Australian resident for tax purposes' and eligible for the tax-free threshold (currently $18,200), paying 0% income tax on the first $18,200 earned." },
      { q: "Do I need a TFN or an ABN?", a: "If you are an employee (e.g., working in a restaurant or office), you only need a TFN. If you are an independent contractor (e.g., driving for Uber, freelance design, sub-contracting), you need both a TFN and an ABN." },
      { q: "What happens to my superannuation when I leave Australia?", a: "Employers must pay superannuation (retirement fund) on top of your wages. When your temporary visa expires and you leave Australia permanently, we can help you claim this money back through a Departing Australia Superannuation Payment (DASP) application." }
    ],
    seoKeywords: ["international student tax return Australia", "TFN ABN setup Canberra", "DASP superannuation refund Australia"]
  },
  {
    id: "skill-assessment",
    title: "Professional Skill Assessments",
    description: "Guidance through the rigorous documentation process for VETASSESS, TRA, ACS, etc.",
    icon: "ClipboardCheck",
    overview: "Before applying for skilled migration, you must prove your qualifications and experience meet Australian standards. This is often the most difficult, document-heavy part of the migration journey. We manage the entire process across all major assessing authorities, ensuring your portfolio is bulletproof before submission.",
    eligibility: [
      "Graduates seeking post-study migration pathways",
      "Offshore professionals applying for skilled migration"
    ],
    importantNote: "Even a minor discrepancy in employment dates between your reference letters and your tax documents can lead to a refusal. We audit every single document against authority guidelines.",
    keyBenefits: [
      "RPL (Recognition of Prior Learning) guidance for IT professionals",
      "Document auditing, formatting, and statutory declaration drafting",
      "Direct liaison with assessing bodies (VETASSESS, TRA, ACS, CPA)",
      "Fast-track processing requests to beat invitation round deadlines"
    ],
    processSteps: [
      { title: "Authority Identification", desc: "Identify the correct assessing body for your specific ANZSCO code." },
      { title: "Evidence Compilation", desc: "Gather and audit payslips, tax returns, and draft precise reference letters." },
      { title: "Submission & RFI", desc: "Lodge the assessment and rapidly handle any requests for further information (RFI)." },
      { title: "Outcome Verification", desc: "Receive the positive assessment and update your SkillSelect EOI." }
    ],
    faqs: [
      { q: "How long does a skill assessment take?", a: "Standard processing ranges from 4 to 16 weeks depending on the authority. Fast-track options (where available) can reduce this to 10-20 days." },
      { q: "Can I use overseas work experience?", a: "Yes, provided it was completed post-qualification, at the appropriate skill level, and can be fully verified with tax and bank records." }
    ]
  },
  {
    id: "business-setup",
    title: "Business Setup & Advisory",
    description: "Strategic guidance on corporate structures and ASIC compliance for entrepreneurial migrants.",
    icon: "Building2",
    overview: "Looking to start your own business, work as an independent contractor, or invest in Australia? Our business advisory team provides end-to-end setup for international entrepreneurs, ensuring full legal, tax, and visa compliance. Setting up a business in Australia involves strict regulations governed by ASIC (Australian Securities and Investments Commission) and the ATO. We guide you through choosing the right corporate structure—whether a Sole Trader for your freelance work, or a registered Pty Ltd Company to sponsor yourself or others down the line.",
    eligibility: [
      "International students looking to freelance or start a small business",
      "Graduates on a 485 visa seeking self-employment",
      "Migrants looking to establish a Pty Ltd company for sponsorship purposes"
    ],
    importantNote: "While you can legally register a business on a Student Visa, you are still strictly bound by Condition 8105 (the 48-hour per fortnight work limitation). This includes time spent managing your own business. Breaching this condition can lead to visa cancellation.",
    keyBenefits: [
      "Company registration (ASIC) and structuring advice",
      "Business plan drafting for State Sponsorship (Subclass 491 SBO) pathways",
      "ABN, TFN, GST, and PAYG registration",
      "Ongoing corporate secretarial and BAS support"
    ],
    processSteps: [
      { title: "Consultation & Structuring", desc: "We discuss your business model, expected revenue, and visa implications to choose the right structure (Sole Trader vs. Company)." },
      { title: "Registration & Licensing", desc: "We register your company with ASIC, secure your ABN/TFN, and advise on any industry-specific licenses required." },
      { title: "Financial Setup", desc: "We help you set up compliant bookkeeping software (like Xero) and open corporate bank accounts." },
      { title: "Ongoing Compliance", desc: "We provide quarterly BAS (Business Activity Statement) support and annual corporate tax filings." }
    ],
    faqs: [
      { q: "Can I start a business on a student visa?", a: "Yes, you can register an ABN, operate as a sole trader, or even register a company. However, the time you spend working in or managing the business counts towards your 48-hour per fortnight visa restriction during semester." },
      { q: "Can I sponsor myself for a visa if I start a company?", a: "Self-sponsorship (e.g., via a 482 visa) is possible but highly complex. The business must be actively operating, genuinely need the position, and meet strict financial thresholds. We provide specialized advice on this pathway." },
      { q: "Do I need to register for GST?", a: "You only need to register for Goods and Services Tax (GST) if your business's gross income (turnover) reaches or is expected to reach $75,000 per year. If you are an Uber/Rideshare driver, you must register for GST immediately, regardless of your income." }
    ]
  }
];

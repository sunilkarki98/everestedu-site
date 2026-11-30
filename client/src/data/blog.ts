export interface BlogPost {
  id: string;
  title: string;
  excerpt: string;
  content: string; // HTML formatted string
  author: string;
  date: string;
  category: "Migration" | "Study" | "Life in Australia" | "News";
  readTime: string;
  image: string; // Path to cover image
  seoKeywords: string[];
}

export const blogPosts: BlogPost[] = [
  {
    id: "subclass-485-graduate-visa-guide-2026",
    title: "Temporary Graduate Visa (Subclass 485) Guide 2026: Age Limit, Streams & English Rules",
    excerpt: "Graduating in Australia? Learn the 2026 Subclass 485 age limit (35), stay durations (2–3 years + regional extensions), IELTS 6.5 rule, and stream changes.",
    content: `
      <h2>Understanding Subclass 485 Post-Study Work Rights in 2026</h2>
      <p>The <a href="/migration?service=visa-extensions">Temporary Graduate Visa (Subclass 485)</a> allows eligible international graduates to live, work, and study full-time in Australia after completing an Australian qualification that meets the Australian Study Requirement (at least 92 CRICOS-registered weeks over at least 16 calendar months).</p>

      <h3>Stream Names &amp; Stay Durations</h3>
      <ul>
        <li><strong>Post-Higher Education Work stream:</strong> Grants <strong>2 years</strong> for Bachelor's (including honours) and coursework/extended Master's degrees, and <strong>3 years</strong> for Master's by research and Doctoral (PhD) graduates (5 years for Hong Kong and BNO passport holders).</li>
        <li><strong>Post-Vocational Education Work stream:</strong> Grants up to <strong>18 months</strong> for eligible VET/trade graduates with an occupation on the MLTSSL and a provisional skills assessment.</li>
        <li><strong>Second Post-Higher Education Work stream:</strong> Graduates who studied and continue living in a designated regional area can apply for an extra <strong>1 year</strong> (Category 2 cities like Canberra, Perth, Adelaide) or <strong>2 years</strong> (Category 3 regional centres).</li>
      </ul>

      <h3>Age Limit &amp; English Language Requirements</h3>
      <p>Applicants must generally be <strong>35 years of age or under</strong> at the time of application (up to 50 for Master's by research, PhD graduates, and Hong Kong or BNO passport holders). For English proficiency, you must achieve at least <strong>IELTS 6.5 overall</strong> (minimum 5.5 in each band) or equivalent, completed within <strong>1 year</strong> prior to lodging.</p>

      <h3>Don't Miss the 6-Month Completion Deadline</h3>
      <p>You must apply within <strong>6 months of the date on your official course completion letter</strong>—not your graduation ceremony date—and hold Overseas Visitor Health Cover (OVHC) plus AFP clearance. Need help lodging on time? <a href="/contact">Book a free consultation</a> with our team in Canberra or Perth.</p>
    `,
    author: "Everest Migration Team",
    date: "2026-11-28",
    category: "Migration",
    readTime: "3 min read",
    image: "/images/education.jpg",
    seoKeywords: ["Subclass 485 Temporary Graduate Visa 2026", "485 Post-Higher Education Work stream", "485 visa age limit 35 IELTS 6.5", "Second 485 regional extension Australia"]
  },
  {
    id: "skills-in-demand-482-visa-csol-2026",
    title: "Skills in Demand (Subclass 482) Visa 2026–27: CSOL, CSIT & PR Pathway",
    excerpt: "Explore Australia's Subclass 482 Skills in Demand visa streams, 2026–27 salary thresholds (AUD $79,423 CSIT / $146,576 SSIT), 1-year experience rule, and 186 PR.",
    content: `
      <h2>How Employer Sponsorship Works Under Subclass 482</h2>
      <p>The <a href="/migration?service=skills-in-demand-482">Skills in Demand visa (Subclass 482)</a> replaced the former TSS visa as Australia's main employer-sponsored work pathway, enabling approved businesses to sponsor skilled workers for up to 4 years with a transition route to Permanent Residency under Subclass 186 (TRT).</p>

      <h3>Key Streams &amp; 2026–27 Income Thresholds</h3>
      <p>For nominations lodged between <strong>1 July 2026 and 30 June 2027</strong>, salaries must meet the Annual Market Salary Rate (AMSR) and the indexed threshold for your stream:</p>
      <ul>
        <li><strong>Core Skills stream:</strong> Covers occupations on the <strong>Core Skills Occupation List (CSOL)</strong> with a salary of at least the Core Skills Income Threshold (<strong>CSIT: AUD $79,423</strong>).</li>
        <li><strong>Specialist Skills stream:</strong> Open to eligible high earners in ANZSCO Major Groups 1, 2, 4, 5, or 6 earning at least the Specialist Skills Income Threshold (<strong>SSIT: AUD $146,576</strong>).</li>
        <li><strong>Labour Agreement stream:</strong> For employers with an approved industry or company-specific Labour Agreement.</li>
      </ul>

      <h3>1-Year Experience &amp; Employer Mobility</h3>
      <p>Applicants generally need at least <strong>1 year of relevant full-time (or equivalent) work experience</strong> (typically within the last 5 years) and IELTS 5.0 in each component (unless exempt). If you leave your sponsoring employer, you generally have up to <strong>180 days</strong> at a time to find a new approved sponsor, apply for another visa, or depart Australia.</p>

      <p>Whether you are an employer seeking Standard Business Sponsorship or a skilled worker planning your <a href="/migration?service=skilled-migration">PR pathway</a>, <a href="/contact">speak with our registered migration agents</a>.</p>
    `,
    author: "Everest Migration Team",
    date: "2026-11-24",
    category: "Migration",
    readTime: "3 min read",
    image: "/images/business.jpg",
    seoKeywords: ["Skills in Demand Subclass 482 2026", "CSIT 79423 SSIT 146576", "Core Skills Occupation List CSOL", "Subclass 482 to 186 PR pathway"]
  },
  {
    id: "canberra-matrix-vs-wa-state-nomination",
    title: "ACT Canberra Matrix vs. WA State Nomination: Choosing Your 190 & 491 Pathway",
    excerpt: "Comparing Canberra's Matrix scoring and Western Australia's Graduate Stream for Subclass 190 and 491 state nomination.",
    content: `
      <h2>Comparing Two Top Regional Migration Hubs</h2>
      <p>With offices in both <a href="/contact">Belconnen (Canberra ACT) and Perth (WA)</a>, we regularly help international graduates compare state and territory nomination options for <a href="/migration?service=skilled-migration">Subclass 190 and Subclass 491</a> visas.</p>

      <h3>ACT Canberra Matrix (Australian Capital Territory)</h3>
      <p>The ACT uses the <strong>Canberra Matrix</strong>, a separate points-based expression of interest ranking candidates for ACT Subclass 190 and 491 nomination. Points are awarded for length of Canberra residence or study, ACT employment status, English proficiency, qualifications, and close family ties. Invitation rounds occur periodically, with cut-off scores varying by occupation and quota availability.</p>

      <h3>Western Australia (WA) Graduate Stream</h3>
      <p>Western Australia's State Nominated Migration Program (SNMP) includes a dedicated <strong>Graduate Stream</strong> for students who completed at least <strong>2 years</strong> (minimum 87 weeks) of full-time study in WA—either a VET qualification (Certificate III or above) or a higher education degree—whose nominated occupation appears on WA's <strong>Graduate Occupation List (GOL)</strong>.</p>

      <h3>Plan Before You Enrol</h3>
      <p>Choosing the right state and course before starting your studies can add +5 regional study points, +5 or +15 state nomination points, and access to <a href="/migration?service=skilled-regional-191">Subclass 191 permanent residency</a>. Explore <a href="/courses">PR-aligned courses</a> or <a href="/abroad-study?service=counselling">book free study counselling</a> with EEVS.</p>
    `,
    author: "Everest Migration Team",
    date: "2026-11-20",
    category: "Migration",
    readTime: "3 min read",
    image: "/cities/melbourne.png",
    seoKeywords: ["Canberra Matrix ACT 190 491", "WA State Nomination Graduate Stream", "Graduate Occupation List GOL Perth", "migration agent Canberra Perth"]
  },
  {
    id: "international-student-tax-return-dasp-guide",
    title: "International Student Tax Return & Superannuation (DASP) Guide in Australia",
    excerpt: "Working in Australia on a student or 485 visa? Understand the $18,200 tax-free threshold, October 31 ATO deadline, and claiming DASP super refunds.",
    content: `
      <h2>Do International Students Need to Lodge a Tax Return?</h2>
      <p>Australia's financial year runs from <strong>1 July to 30 June</strong>. If you earned any income in Australia during that period—whether part-time hospitality work, retail, or gig work under an ABN—you must lodge a tax return with the Australian Taxation Office (ATO). Self-lodgment is due by <strong>31 October</strong> each year, while clients registered with a <a href="/tax-return">registered tax agent</a> before 31 October can access extended lodgment deadlines.</p>

      <h3>Tax Residency &amp; the $18,200 Tax-Free Threshold</h3>
      <p>International students enrolled in a course of <strong>6 months or longer</strong> are generally classified as <em>Australian residents for tax purposes</em>. This means you typically qualify for the <strong>AUD $18,200 tax-free threshold</strong> (pro-rated if you arrived or departed part-way through the financial year), so you pay 0% income tax on earnings up to that threshold and may receive a refund on tax withheld by your employer.</p>

      <h3>Claiming Your Superannuation When You Leave (DASP)</h3>
      <p>Employers must pay compulsory superannuation on top of eligible wages. If you leave Australia permanently and your temporary visa has expired or been cancelled (with no other active Australian visa), you can claim your balance via the ATO's <strong>Departing Australia Superannuation Payment (DASP)</strong> system. For standard temporary residents like international students, the taxed element is generally subject to a <strong>35%</strong> DASP withholding tax.</p>

      <p>Need help with a TFN, ABN, or annual lodgment? Complete our secure <a href="/tax-return">online Tax Return Form</a> or review our <a href="/other-services?service=taxation">Taxation &amp; Accounting services</a>.</p>
    `,
    author: "Everest Tax & Advisory Team",
    date: "2026-11-18",
    category: "Life in Australia",
    readTime: "3 min read",
    image: "/images/contact.jpg",
    seoKeywords: ["international student tax return Australia", "18200 tax free threshold student", "October 31 ATO tax deadline", "DASP superannuation refund Australia"]
  },
  {
    id: "latest-student-visa-changes-2026",
    title: "Student Visa (Subclass 500) Guide 2026: GS, English & Financial Rules",
    excerpt: "Planning to study in Australia? Learn how the Genuine Student (GS) assessment, English thresholds, and updated living-cost financial capacity rules apply in 2026.",
    content: `
      <h2>Navigating Subclass 500 Requirements in 2026</h2>
      <p>The Genuine Student (GS) requirement—which replaced the former Genuine Temporary Entrant (GTE) requirement in March 2024—remains the cornerstone of every <a href="/migration?service=student-visa">Australian Student Visa (Subclass 500)</a> assessment. Combined with higher English thresholds and updated financial capacity benchmarks, preparing a clear, well-evidenced application is essential.</p>
      
      <h3>What Does the Genuine Student (GS) Assessment Cover?</h3>
      <p>Instead of writing a general GTE essay, applicants answer targeted questions inside the visa application form focusing on:</p>
      <ul>
        <li>Details of your current circumstances (family, employment, and economic ties in your home country).</li>
        <li>Why you chose your specific course, campus, and Australian education provider.</li>
        <li>How the qualification supports your future career and expected remuneration.</li>
        <li>Details of any previous study or visa history in Australia (if applicable).</li>
      </ul>
      
      <h3>English Language &amp; Financial Capacity Benchmarks</h3>
      <p>For standard higher education courses (Bachelor's or Master's degrees), applicants generally need at least an IELTS 6.0 overall (or equivalent PTE score), or IELTS 5.0 when packaged with ELICOS (5.5 for foundation/pathway programs). In addition, primary student applicants must demonstrate access to funds covering tuition, travel, and <strong>AUD $29,710</strong> per year in living costs (plus higher amounts if including a spouse or dependent children), alongside valid <a href="/other-services?service=oshc">OSHC health insurance</a>.</p>
      
      <h3>How Everest Education Can Help</h3>
      <p>Our education counselors and registered migration agents help you select a logical academic progression through our <a href="/abroad-study?service=university-admissions">free university admissions service</a>, verify your financial documentation, and prepare authentic <a href="/migration?service=gte-compliance">Genuine Student (GS) responses</a>.</p>
    `,
    author: "Everest Migration Team",
    date: "2026-11-15",
    category: "News",
    readTime: "3 min read",
    image: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?q=80&w=2070&auto=format&fit=crop",
    seoKeywords: ["Student Visa Subclass 500 2026", "Genuine Student requirement GS", "Australia student visa financial capacity 29710", "Study in Australia from Nepal Canberra"]
  },
  {
    id: "trade-courses-cookery-tra-job-ready-program",
    title: "Trade & Cookery Courses in Australia: How the TRA Job Ready Program Works",
    excerpt: "Studying Commercial Cookery, Carpentry, or Automotive in Australia? Learn how TRA's 1,725-hour Job Ready Program leads to a full skills assessment.",
    content: `
      <h2>Why Trade &amp; Cookery Courses Remain Popular Pathways</h2>
      <p>Australian vocational qualifications in <a href="/courses/cookery">Commercial Cookery</a> and <a href="/courses/trade">Trades (Carpentry, Light Vehicle Mechanical, Plumbing, Electrical)</a> typically cost significantly less per year than university degrees while training students for occupations on Australia's skilled occupation lists (MLTSSL / CSOL).</p>

      <h3>Understanding TRA's Job Ready Program (JRP)</h3>
      <p>For eligible Australian VET graduates (such as chefs and motor mechanics), <a href="/other-services?service=skill-assessment">Trades Recognition Australia (TRA)</a> administers the <strong>Job Ready Program (JRP)</strong>. After completing a <strong>Provisional Skills Assessment (PSA)</strong>, applicants progress through three sequential steps:</p>
      <ol>
        <li><strong>Job Ready Employment (JRE):</strong> Complete at least <strong>1,725 hours</strong> of paid employment in your nominated trade with an approved employer over a minimum of <strong>12 months</strong> (with Skills Progress Reports).</li>
        <li><strong>Job Ready Workplace Assessment (JRWA):</strong> A TRA-approved assessor evaluates your practical, unsupervised trade skills in the workplace.</li>
        <li><strong>Job Ready Final Assessment (JRFA):</strong> TRA verifies your completed hours, payslips, and workplace assessment to issue a full skills assessment for skilled migration.</li>
      </ol>

      <h3>Important Note for Licensed Trades</h3>
      <p>Licensed trades such as <em>Electrician (General/Special Class)</em> and <em>Plumber (General)</em> follow separate licensing/offshore-style assessment arrangements rather than standard JRP. Always confirm your exact assessment pathway and <a href="/migration?service=visa-extensions">Subclass 485 Post-Vocational Education Work stream</a> eligibility before enrolling—<a href="/contact">talk to our counsellors</a> for tailored advice.</p>
    `,
    author: "Everest Admissions Team",
    date: "2026-11-12",
    category: "Study",
    readTime: "3 min read",
    image: "/images/eng.jpg",
    seoKeywords: ["TRA Job Ready Program 1725 hours", "commercial cookery PR pathway Australia", "trade courses Australia international students", "carpentry automotive mechanic skills assessment"]
  },
  {
    id: "top-regional-pr-pathways",
    title: "Top Regional PR Pathways in Australia: Why You Should Study Outside Sydney & Melbourne",
    excerpt: "Discover how studying in designated regional areas like Canberra, Perth, or Adelaide can boost your migration points and open Subclass 190, 491 & 191 pathways.",
    content: `
      <h2>The Advantage of Regional Australia</h2>
      <p>While Sydney and Melbourne are popular destinations for international students, studying in a "Designated Regional Area" offers strong strategic advantages for skilled migration. Cities like <strong>Canberra, Perth, Adelaide, Hobart, and the Gold Coast</strong> qualify as Category 2 regional centres—combining major-city infrastructure with regional migration incentives.</p>
      
      <h3>1. Extra Migration Points</h3>
      <p>If you live and study in a designated regional area for at least two academic years (meeting the Australian Study Requirement), you can claim an additional <strong>5 points</strong> towards your skilled migration points test. In SkillSelect, those 5 points can make a decisive difference.</p>
      
      <h3>2. Extended Post-Study Work Visas (Second 485 Stream)</h3>
      <p>Eligible graduates who study and continue living in designated regional areas can apply for a Second Post-Higher Education Work stream under <a href="/migration?service=visa-extensions">Subclass 485</a>—adding 1 year (for Category 2 cities like Canberra, Perth, and Adelaide) or 2 years (for Category 3 regional centres) to their initial 2–3 year 485 visa.</p>
      
      <h3>3. State &amp; Territory Nomination (Subclass 190, 491 &amp; 191)</h3>
      <p>States and territories such as ACT (via the Canberra Matrix) and Western Australia actively prioritise graduates who live, study, and work locally. Holding a Subclass 491 visa for 3 years in a regional area leads to permanent residency via <a href="/migration?service=skilled-regional-191">Subclass 191</a> without a points test or minimum income threshold.</p>
      
      <h3>Top Regional Universities to Consider</h3>
      <ul>
        <li>Australian National University &amp; University of Canberra (Canberra ACT)</li>
        <li>Adelaide University (Adelaide — formed in 2026 through the merger of the University of Adelaide and UniSA)</li>
        <li>University of Western Australia &amp; Curtin University (Perth)</li>
        <li>University of Tasmania (Hobart)</li>
        <li>Griffith University (Gold Coast)</li>
      </ul>
      <p><a href="/contact">Contact Everest Education</a> in Canberra, Perth, Kathmandu, or Butwal for a free consultation on mapping your regional study pathway, or browse our <a href="/universities">partner universities</a>.</p>
    `,
    author: "Everest Education Team",
    date: "2026-11-10",
    category: "Migration",
    readTime: "3 min read",
    image: "/cities/perth.png",
    seoKeywords: ["Regional PR pathways Australia 2026", "Canberra Matrix ACT 190 491", "WA state nomination Perth", "Subclass 491 to 191 permanent residency"]
  },
  {
    id: "nursing-in-australia",
    title: "A Complete Guide to Studying Nursing in Australia for International Students",
    excerpt: "Nursing remains one of the most in-demand professions in Australia. Learn about 2026 AHPRA English requirements, costs, and the pathway to PR.",
    content: `
      <h2>Why Study Nursing in Australia?</h2>
      <p>Registered Nurses (RNs) remain listed on Australia's Medium and Long-term Strategic Skills List (MLTSSL) and Core Skills Occupation List (CSOL). Studying <a href="/courses/health">nursing in Australia</a> offers both a rewarding healthcare career and one of the most established skilled migration pathways to Permanent Residency (PR).</p>
      
      <h3>Entry &amp; Registration Requirements</h3>
      <p>Gaining admission into an accredited Bachelor of Nursing or Master of Nursing (Practice) is competitive. Key requirements include:</p>
      <ul>
        <li><strong>Academic:</strong> Strong Year 12 results (for Bachelors) or a relevant undergraduate degree (for Masters).</li>
        <li><strong>English Language (2026 AHPRA Standard):</strong> For tests taken on or after 23 April 2026, AHPRA/NMBA registration accepts <strong>IELTS Academic 7.0 overall</strong> (minimum 7.0 in Listening, Reading, and Speaking, and 6.5 in Writing) or <strong>test-centre PTE Academic 63 overall</strong> (Listening 58, Reading 59, Writing 60, Speaking 76)—combinable across up to two sittings within 12 months under NMBA guidelines. Note that individual university admission requirements may still ask for IELTS 7.0 / PTE 65 across bands—check our <a href="/abroad-study?service=pte-preparation">PTE</a> and <a href="/abroad-study?service=ielts-preparation">IELTS preparation</a> programs.</li>
      </ul>
      
      <h3>The Pathway to PR</h3>
      <p>Once you graduate from an AHPRA-approved nursing degree in Australia, the pathway generally follows these steps:</p>
      <ol>
        <li>Register with AHPRA (Australian Health Practitioner Regulation Agency).</li>
        <li>Obtain a positive skills assessment from ANMAC (Australian Nursing and Midwifery Accreditation Council).</li>
        <li>Apply for a <a href="/migration?service=skilled-migration">Subclass 189, 190, or 491</a> skilled visa (or employer-sponsored <a href="/migration?service=skills-in-demand-482">Subclass 482</a> / 186).</li>
      </ol>
      <p>Because healthcare remains a national priority sector across Australian states and territories, nursing graduates continue to enjoy strong skilled migration prospects. <a href="/contact">Speak with our admissions team</a> to compare courses and scholarships.</p>
    `,
    author: "Everest Admissions Team",
    date: "2026-11-05",
    category: "Study",
    readTime: "3 min read",
    image: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?q=80&w=1200&auto=format&fit=crop",
    seoKeywords: ["Study Nursing Australia 2026", "AHPRA nursing PTE IELTS 2026", "ANMAC skills assessment", "Nursing PR pathway Australia"]
  }
];

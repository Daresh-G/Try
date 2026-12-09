export interface SampleRequest {
  id: string;
  title: string;
  category: string;
  summary: string;
  text: string;
}

export const SAMPLE_REQUESTS: SampleRequest[] = [
  {
    id: 'sample-ecommerce-demo',
    title: 'E-Commerce Storefront Request',
    category: 'Vague Client Email',
    summary: 'Demonstrates confirmed features, unclear adjectives/timing, and missing scope decisions.',
    text: 'Build a modern e-commerce website with product listings, a shopping cart and a contact form. The website should be simple and delivered ASAP.',
  },
  {
    id: 'sample-complete-saas',
    title: 'B2B Analytics Portal Brief',
    category: 'Well-Defined Brief',
    summary: 'Contains explicit objectives, audience, budget, timeline, tech constraints, and acceptance criteria.',
    text: `Project goal is to reduce manual weekly spreadsheet reporting by 60% for finance teams.
Target audience is B2B enterprise teams in North America.
Deliver a SaaS web application with user authentication, analytics dashboard, search and filtering, and CSV export.
Timeline of 8 weeks with target launch on October 15, 2026.
Budget is $28,000.
Our team will provide branding assets and sample CSV datasets, and post-launch maintenance is handled by our internal team.
Built with React and PostgreSQL, hosted on AWS with SOC 2 compliance.
Acceptance criteria: must load under 2 seconds and pass UAT with zero critical defects.`,
  },
  {
    id: 'sample-contradictory',
    title: 'Conflicting Mobile & Sync Request',
    category: 'Scope Conflicts',
    summary: 'Triggers conflict detection across timelines, architecture, and platform requirements.',
    text: `We need an iOS-only mobile application for retail shoppers, including an Android app for warehouse staff.
It must work completely offline with no backend, while supporting real-time cloud sync and user accounts.
No third-party integrations are allowed, except Stripe payments and Google Calendar sync.
We need final delivery by May 10, 2026, though the board also approved launching by August 20, 2026.`,
  },
  {
    id: 'sample-marketing-vague',
    title: 'Agency Website Inquiry',
    category: 'High Ambiguity',
    summary: 'Highlights subjective phrasing and missing ownership on a marketing website request.',
    text: 'Hi! Looking for an attractive, professional, and user-friendly company website for our consulting firm. Needs to feel sleek, affordable, and launch soon with a lead capture form, case studies, etc.',
  },
];

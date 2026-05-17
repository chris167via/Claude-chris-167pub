import type { CompanyHit, ContactHit, CompanyEnrichment } from "./zoominfo";

export const FIXTURE_COMPANIES: CompanyHit[] = [
  {
    id: 1001,
    name: "Northwind Logistics",
    website: "northwind.example.com",
    industry: "Transportation & Logistics",
    employeeCount: 1850,
    revenue: "$420M",
    city: "Chicago",
    state: "IL",
    country: "USA",
  },
  {
    id: 1002,
    name: "Helix Biosciences",
    website: "helixbio.example.com",
    industry: "Biotechnology",
    employeeCount: 640,
    revenue: "$95M",
    city: "Cambridge",
    state: "MA",
    country: "USA",
  },
  {
    id: 1003,
    name: "Lumen Software",
    website: "lumen.example.com",
    industry: "B2B SaaS",
    employeeCount: 2200,
    revenue: "$310M",
    city: "Austin",
    state: "TX",
    country: "USA",
  },
  {
    id: 1004,
    name: "Cedar & Stone Capital",
    website: "cedarstone.example.com",
    industry: "Asset Management",
    employeeCount: 380,
    revenue: "$210M",
    city: "New York",
    state: "NY",
    country: "USA",
  },
];

const CONTACTS_BY_COMPANY: Record<number, ContactHit[]> = {
  1001: [
    {
      id: 2001,
      firstName: "Priya",
      lastName: "Raman",
      jobTitle: "Chief Financial Officer",
      managementLevel: "C_Level",
      jobFunction: "Finance",
      email: "priya.raman@northwind.example.com",
      linkedinUrl: "https://www.linkedin.com/in/priya-raman-cfo-example/",
      companyName: "Northwind Logistics",
    },
    {
      id: 2002,
      firstName: "Marcus",
      lastName: "Bell",
      jobTitle: "VP of Finance",
      managementLevel: "VP_Level",
      jobFunction: "Finance",
      email: "marcus.bell@northwind.example.com",
      linkedinUrl: "https://www.linkedin.com/in/marcus-bell-finance-example/",
      companyName: "Northwind Logistics",
    },
    {
      id: 2003,
      firstName: "Jordan",
      lastName: "Park",
      jobTitle: "Corporate Controller",
      managementLevel: "Director",
      jobFunction: "Finance",
      email: "jordan.park@northwind.example.com",
      companyName: "Northwind Logistics",
    },
  ],
  1002: [
    {
      id: 2101,
      firstName: "Elena",
      lastName: "Vasquez",
      jobTitle: "Chief Financial Officer",
      managementLevel: "C_Level",
      jobFunction: "Finance",
      email: "elena.vasquez@helixbio.example.com",
      linkedinUrl: "https://www.linkedin.com/in/elena-vasquez-cfo-example/",
      companyName: "Helix Biosciences",
    },
    {
      id: 2102,
      firstName: "Tom",
      lastName: "Okafor",
      jobTitle: "Controller",
      managementLevel: "Director",
      jobFunction: "Finance",
      email: "tom.okafor@helixbio.example.com",
      companyName: "Helix Biosciences",
    },
  ],
  1003: [
    {
      id: 2201,
      firstName: "Sarah",
      lastName: "Lindqvist",
      jobTitle: "CFO",
      managementLevel: "C_Level",
      jobFunction: "Finance",
      email: "sarah.lindqvist@lumen.example.com",
      linkedinUrl: "https://www.linkedin.com/in/sarah-lindqvist-example/",
      companyName: "Lumen Software",
    },
    {
      id: 2202,
      firstName: "Dev",
      lastName: "Patel",
      jobTitle: "Director of Finance",
      managementLevel: "Director",
      jobFunction: "Finance",
      email: "dev.patel@lumen.example.com",
      linkedinUrl: "https://www.linkedin.com/in/dev-patel-finance-example/",
      companyName: "Lumen Software",
    },
    {
      id: 2203,
      firstName: "Aria",
      lastName: "Nakamura",
      jobTitle: "Assistant Controller",
      managementLevel: "Manager",
      jobFunction: "Finance",
      email: "aria.nakamura@lumen.example.com",
      companyName: "Lumen Software",
    },
  ],
  1004: [
    {
      id: 2301,
      firstName: "Henry",
      lastName: "Whitfield",
      jobTitle: "Chief Financial Officer",
      managementLevel: "C_Level",
      jobFunction: "Finance",
      email: "henry.whitfield@cedarstone.example.com",
      linkedinUrl: "https://www.linkedin.com/in/henry-whitfield-example/",
      companyName: "Cedar & Stone Capital",
    },
    {
      id: 2302,
      firstName: "Naomi",
      lastName: "Chen",
      jobTitle: "VP of Finance",
      managementLevel: "VP_Level",
      jobFunction: "Finance",
      email: "naomi.chen@cedarstone.example.com",
      companyName: "Cedar & Stone Capital",
    },
  ],
};

const ENRICHMENT_BY_COMPANY: Record<number, CompanyEnrichment> = {
  1001: {
    description:
      "Mid-market freight and warehousing operator running ~40 distribution centers across the U.S. and Canada. Recently moved into cold-chain pharma logistics.",
    industry: "Transportation & Logistics",
    revenue: "$420M",
    employeeCount: 1850,
    recentNews: [
      { title: "Northwind opens new cold-chain DC in Memphis", date: "2026-04-22" },
      { title: "Q1 results: revenue up 14% YoY on pharma logistics demand", date: "2026-04-05" },
    ],
    scoops: [
      {
        topic: "Finance hiring",
        description: "Posted req for Sr Manager FP&A focused on cost-to-serve modeling.",
        date: "2026-05-02",
      },
      {
        topic: "Tech stack",
        description: "Reportedly evaluating new close-management tooling to replace spreadsheets.",
        date: "2026-04-18",
      },
    ],
  },
  1002: {
    description:
      "Pre-clinical biotech focused on mRNA delivery platforms. Series C closed in late 2025.",
    industry: "Biotechnology",
    revenue: "$95M",
    employeeCount: 640,
    recentNews: [
      { title: "Helix and AstraZeneca announce co-development deal", date: "2026-05-01" },
      { title: "Helix names new SVP of Corporate Development", date: "2026-03-12" },
    ],
    scoops: [
      {
        topic: "Audit prep",
        description: "Finance team scaling up ahead of expected late-2026 IPO filing.",
        date: "2026-04-30",
      },
    ],
  },
  1003: {
    description:
      "Vertical SaaS for K-12 school administration. ~3,500 districts on the platform; expanding into post-secondary.",
    industry: "B2B SaaS",
    revenue: "$310M",
    employeeCount: 2200,
    recentNews: [
      { title: "Lumen acquires assessment-tooling vendor Brightline for $48M", date: "2026-04-28" },
      { title: "New COO joins from PowerSchool", date: "2026-03-20" },
    ],
    scoops: [
      {
        topic: "Systems consolidation",
        description: "Post-acquisition initiative to merge two billing systems by year-end.",
        date: "2026-05-04",
      },
      {
        topic: "Cost focus",
        description: "Board emphasizing margin expansion in next earnings cycle.",
        date: "2026-04-15",
      },
    ],
  },
  1004: {
    description:
      "Boutique credit-focused alternative asset manager. ~$11B AUM across private credit and special situations.",
    industry: "Asset Management",
    revenue: "$210M",
    employeeCount: 380,
    recentNews: [
      { title: "Cedar & Stone closes Fund IV at $2.4B hard cap", date: "2026-04-09" },
    ],
    scoops: [
      {
        topic: "Operational scaling",
        description: "Hiring across fund accounting and investor reporting following Fund IV close.",
        date: "2026-04-25",
      },
    ],
  },
};

export const DEFAULT_FIXTURE_ENRICHMENT: CompanyEnrichment = {
  description: "Mock company description for dry-run mode.",
  recentNews: [{ title: "Mock recent headline for dry-run mode", date: "2026-05-01" }],
  scoops: [{ topic: "Mock scoop", description: "Placeholder signal for dry-run mode." }],
};

export function fixtureSearchCompanies(query: string): CompanyHit[] {
  const q = query.toLowerCase();
  const hits = FIXTURE_COMPANIES.filter((c) => c.name.toLowerCase().includes(q));
  return hits.length ? hits : FIXTURE_COMPANIES;
}

export function fixtureSearchContacts(companyId: number, titles?: string[]): ContactHit[] {
  const all = CONTACTS_BY_COMPANY[companyId] ?? [];
  if (!titles?.length) return all;
  const lower = titles.map((t) => t.toLowerCase());
  return all.filter((c) =>
    lower.some((t) => (c.jobTitle ?? "").toLowerCase().includes(t)),
  );
}

export function fixtureEnrichCompany(companyId: number): CompanyEnrichment {
  return ENRICHMENT_BY_COMPANY[companyId] ?? DEFAULT_FIXTURE_ENRICHMENT;
}

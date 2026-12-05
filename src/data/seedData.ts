import type {
  ActivityItem,
  AnalyzedDocument,
  ChatMessage,
  PrivacySettings,
  UserProfile,
} from '../types';

export const DEFAULT_USER_PROFILE: UserProfile = {
  fullName: '',
  email: '',
  subtitle: 'Personal Account',
  initials: 'DG',
};

export const DEFAULT_PRIVACY_SETTINGS: PrivacySettings = {
  twoFactorEnabled: true,
  autoDelete24h: true,
  redactPii: true,
};

export const SAMPLE_LEASE_FILENAME = 'Oakwood_Apartments_Lease_2026.pdf';

export const SAMPLE_LEASE_TEXT = `RESIDENTIAL LEASE AGREEMENT
Oakwood Properties LLC · Unit 4B, 1420 Oakwood Ave

1. Parties and Premises.
This Residential Lease Agreement ("Agreement") is entered into on December 1, 2026, between Oakwood Properties LLC ("Landlord") and Maya Lin ("Tenant") for the residential unit located at 1420 Oakwood Avenue, Apt 4B.

2. Term of Lease.
The initial lease term shall commence on January 1, 2027, and continue for twelve (12) months until December 31, 2027.

4. Rent & Adjustments.
Tenant agrees to pay monthly base rent of $2,400 due on the 1st of each calendar month.
4.2 The landlord may increase rent at any time without prior notice.
Late payments received after the 5th day shall incur a $75 administrative charge.

5. Security Deposit.
Upon execution of this Agreement, Tenant shall remit a security deposit of $2,400.
5.1 The $2,400 security deposit shall be retained in full as an administrative and turnover fee upon lease expiration.

6. Utilities.
6.1 Landlord shall provide water, municipal trash, and recycling services. Tenant shall establish and pay electricity and internet accounts directly.

8. Early Termination.
8.3 Early termination by Tenant requires Landlord's sole written approval and payment of all remaining rent or applicable fees.

10. Repairs & Maintenance.
10.1 Tenant shall maintain the premises and all appliances in good working order at Tenant's own expense.

12. Entry & Inspection.
Landlord may enter the premises with 24 hours advance notice for routine repairs or emergency safety checks.`;

export const SEED_DOCUMENTS: AnalyzedDocument[] = [
  {
    id: 'doc-oakwood-lease',
    fileName: 'Oakwood_Apartments_Lease_2026.pdf',
    fileSizeLabel: '2.4 MB',
    category: 'Rental Agreement',
    analysedAt: 'Dec 04, 2026',
    analysedTimestamp: new Date('2026-12-04T14:14:00').getTime(),
    overallScore: 78,
    riskLevel: 'High',
    summary:
      'This lease contains 3 high-impact clauses that expose you to sudden rent increases and deposit forfeiture. Negotiate revisions before signing.',
    pageCount: 3,
    totalClausesInspected: 15,
    documentTitle: 'RESIDENTIAL LEASE AGREEMENT',
    documentSubtitle: 'Oakwood Properties LLC · Unit 4B, 1420 Oakwood Ave',
    counts: { high: 3, medium: 4, low: 8 },
    sections: [
      {
        id: 'sec-1',
        heading: '1. Parties and Premises',
        text: 'This Residential Lease Agreement ("Agreement") is entered into on December 1, 2026, between Oakwood Properties LLC ("Landlord") and Maya Lin ("Tenant") for the residential unit located at 1420 Oakwood Avenue, Apt 4B.',
        page: 1,
      },
      {
        id: 'sec-4',
        heading: '4. Rent & Adjustments',
        text: 'Tenant agrees to pay monthly base rent of $2,400 due on the 1st of each calendar month. 4.2 The landlord may increase rent at any time without prior notice. Late payments received after the 5th day shall incur a $75 administrative charge.',
        page: 1,
      },
      {
        id: 'sec-5',
        heading: '5. Security Deposit',
        text: 'Upon execution of this Agreement, Tenant shall remit a security deposit of $2,400. 5.1 The $2,400 security deposit shall be retained in full as an administrative and turnover fee upon lease expiration.',
        page: 2,
      },
      {
        id: 'sec-6',
        heading: '6. Utilities',
        text: '6.1 Landlord shall provide water, municipal trash, and recycling services. Tenant shall establish and pay electricity and internet accounts directly.',
        page: 2,
      },
      {
        id: 'sec-8',
        heading: '8. Early Termination',
        text: "8.3 Early termination by Tenant requires Landlord's sole written approval and payment of all remaining rent or applicable fees.",
        page: 2,
      },
      {
        id: 'sec-10',
        heading: '10. Repairs & Maintenance',
        text: "10.1 Tenant shall maintain the premises and all appliances in good working order at Tenant's own expense.",
        page: 3,
      },
      {
        id: 'sec-12',
        heading: '12. Landlord Entry & Quiet Enjoyment',
        text: '12.1 Landlord shall provide at least 24 hours written notice before entering the premises for non-emergency inspections or repairs.',
        page: 3,
      },
    ],
    findings: [
      {
        id: 'finding-1',
        risk: 'high',
        title: 'Unrestricted Rent Increase',
        sectionRef: 'Section 4.2',
        page: 1,
        originalClause: '4.2 The landlord may increase rent at any time without prior notice.',
        explanation:
          'This clause gives the landlord broad discretion to increase rent without specifying a notice period or clear conditions.',
        whyItMatters:
          'You may face unexpected financial obligations mid-lease without time to budget or relocate.',
        suggestedAction:
          'Ask for a defined notice period (e.g., 60 days written notice) and clear rent adjustment conditions capped at lease renewal.',
        questionsToAsk: [
          'How much notice will be provided before any rent adjustment?',
          'Is there an annual percentage limit on rent increases?',
        ],
      },
      {
        id: 'finding-2',
        risk: 'high',
        title: 'Non-Refundable Security Deposit',
        sectionRef: 'Section 5.1',
        page: 2,
        originalClause:
          '5.1 The $2,400 security deposit shall be retained in full as an administrative and turnover fee upon lease expiration.',
        explanation:
          'Reclassifies a refundable security deposit into an automatic non-refundable fee regardless of apartment condition.',
        whyItMatters:
          'You lose $2,400 even if you leave the property spotless, and this may conflict with local tenant-protection laws.',
        suggestedAction:
          'Request itemized deduction rules and a 21-day return timeline for the refundable deposit.',
        questionsToAsk: [
          'Will you amend Section 5.1 so the $2,400 deposit is refundable minus documented damages beyond normal wear and tear?',
        ],
      },
      {
        id: 'finding-3',
        risk: 'medium',
        title: 'Unclear Termination Conditions',
        sectionRef: 'Section 8.3',
        page: 2,
        originalClause:
          "8.3 Early termination by Tenant requires Landlord's sole written approval and payment of all remaining rent or applicable fees.",
        explanation:
          'Leaves early exit fees undefined and gives no objective criteria for approval or subleasing.',
        whyItMatters:
          'If you need to move for a job or internship, you could remain liable for every remaining month of rent.',
        suggestedAction:
          "Negotiate a capped break-lease fee (typically 1–2 months' rent) and explicit permission to assign or sublet.",
        questionsToAsk: [
          'What is the exact early termination fee if I provide 60 days notice?',
          'Can I transfer the lease to an approved replacement tenant?',
        ],
      },
      {
        id: 'finding-4',
        risk: 'medium',
        title: 'Missing Maintenance Responsibilities',
        sectionRef: 'Section 10.1',
        page: 3,
        originalClause:
          "10.1 Tenant shall maintain the premises and all appliances in good working order at Tenant's own expense.",
        explanation:
          'Omits landlord responsibility for structural repairs, plumbing, heating, and major appliance failures.',
        whyItMatters:
          'You could be billed for expensive HVAC, refrigerator, or plumbing repairs caused by normal wear and tear.',
        suggestedAction:
          'Add a clause stating Landlord handles structural, plumbing, electrical, and major appliance repairs not caused by tenant negligence.',
        questionsToAsk: [
          'Are major appliance and plumbing repairs covered by the landlord under normal wear and tear?',
        ],
      },
      {
        id: 'finding-5',
        risk: 'low',
        title: 'Standard Utility & Water Allocation',
        sectionRef: 'Section 6.1',
        page: 2,
        originalClause:
          '6.1 Landlord shall provide water, municipal trash, and recycling services. Tenant shall establish and pay electricity and internet accounts directly.',
        explanation:
          'Water and trash collection are covered by the landlord; electricity and internet are billed directly to the tenant. This matches standard residential lease terms.',
        whyItMatters:
          'Clear utility allocation prevents surprise municipal fee pass-throughs during your tenancy.',
        suggestedAction:
          'No revision required — confirm meter separation at move-in inspection.',
        questionsToAsk: [],
      },
      {
        id: 'finding-6',
        risk: 'low',
        title: '24-Hour Notice for Landlord Entry',
        sectionRef: 'Section 12.1',
        page: 3,
        originalClause:
          '12.1 Landlord shall provide at least 24 hours written notice before entering the premises for non-emergency inspections or repairs.',
        explanation:
          'Establishes a standard 24-hour advance written notice requirement before non-emergency entry.',
        whyItMatters:
          'Protects your privacy and ensures maintenance visits are scheduled predictably.',
        suggestedAction: 'Standard fair term; no change needed.',
        questionsToAsk: [],
      },
    ],
  },
  {
    id: 'doc-engineer-offer',
    fileName: 'Senior_Product_Engineer_Offer.docx',
    fileSizeLabel: '1.1 MB',
    category: 'Employment Contract',
    analysedAt: 'Dec 02, 2026',
    analysedTimestamp: new Date('2026-12-02T17:40:00').getTime(),
    overallScore: 48,
    riskLevel: 'Medium',
    summary:
      'Compensation and equity vesting follow market norms, but the intellectual property assignment and post-termination non-compete language are overly broad.',
    pageCount: 4,
    totalClausesInspected: 12,
    documentTitle: 'EMPLOYMENT OFFER & PIIA AGREEMENT',
    documentSubtitle: 'Northstar Systems Inc. · Senior Product Engineer',
    counts: { high: 1, medium: 4, low: 7 },
    sections: [
      {
        id: 'emp-1',
        heading: '1. Role & Compensation',
        text: '1.1 Position as Senior Product Engineer with base salary of $185,000 per year and 15,000 incentive stock options vesting over four years with a 1-year cliff.',
        page: 1,
      },
      {
        id: 'emp-2',
        heading: '4. Intellectual Property Assignment',
        text: '4.2 Employee assigns to Company all inventions, code, and concepts conceived during employment, including projects created on personal equipment outside working hours.',
        page: 2,
      },
      {
        id: 'emp-3',
        heading: '6. Post-Employment Restrictions',
        text: '6.1 For 18 months following separation, Employee shall not solicit any Company customer or work in any competing software vertical.',
        page: 3,
      },
    ],
    findings: [
      {
        id: 'emp-f1',
        risk: 'high',
        title: 'Broad Off-Hours IP Assignment',
        sectionRef: 'Section 4.2',
        page: 2,
        originalClause:
          '4.2 Employee assigns to Company all inventions, code, and concepts conceived during employment, including projects created on personal equipment outside working hours.',
        explanation:
          'Claims ownership over side projects even if built on your own computer during weekends.',
        whyItMatters:
          'Any open-source contributions or personal apps you build while employed could belong to the employer.',
        suggestedAction:
          'Request a carve-out excluding personal projects developed on your own time without company resources or direct business conflict.',
        questionsToAsk: [
          'Can you add an Exhibit A prior-inventions schedule and an off-hours personal project carve-out?',
        ],
      },
      {
        id: 'emp-f2',
        risk: 'medium',
        title: '18-Month Broad Industry Restriction',
        sectionRef: 'Section 6.1',
        page: 3,
        originalClause:
          '6.1 For 18 months following separation, Employee shall not solicit any Company customer or work in any competing software vertical.',
        explanation:
          'Combines non-solicitation with an expansive 18-month restriction across competing software verticals.',
        whyItMatters:
          'May restrict your next career move even where non-competes are narrowly enforced.',
        suggestedAction:
          'Ask to limit Section 6.1 strictly to customer/employee non-solicitation for 12 months.',
        questionsToAsk: [
          'Will HR narrow Section 6.1 to non-solicitation and remove the broad competing-vertical restriction?',
        ],
      },
      {
        id: 'emp-f3',
        risk: 'low',
        title: 'Standard 4-Year Equity Vesting Schedule',
        sectionRef: 'Section 1.1',
        page: 1,
        originalClause:
          '1.1 Position as Senior Product Engineer with base salary of $185,000 per year and 15,000 incentive stock options vesting over four years with a 1-year cliff.',
        explanation:
          'Follows the industry-standard 4-year vesting schedule with a 25% 1-year cliff.',
        whyItMatters:
          'Predictable equity vesting aligned with standard technology offer letters.',
        suggestedAction: 'No changes required; verify option strike price approval date.',
        questionsToAsk: [],
      },
    ],
  },
  {
    id: 'doc-student-sublease',
    fileName: 'Student_Housing_Sublease_Q1.pdf',
    fileSizeLabel: '890 KB',
    category: 'Rental Agreement',
    analysedAt: 'Nov 28, 2026',
    analysedTimestamp: new Date('2026-11-28T11:05:00').getTime(),
    overallScore: 22,
    riskLevel: 'Low',
    summary:
      'Well-balanced student sublease with clear deposit return rules, landlord consent confirmed, and capped late fees.',
    pageCount: 2,
    totalClausesInspected: 9,
    documentTitle: 'ACADEMIC QUARTER SUBLEASE AGREEMENT',
    documentSubtitle: 'Palo Alto Commons · Suite 208',
    counts: { high: 0, medium: 2, low: 7 },
    sections: [
      {
        id: 'sub-1',
        heading: '1. Sublease Term & Landlord Consent',
        text: '1.2 Master Landlord has signed written consent permitting Subtenant occupancy from Jan 5 to Mar 25, 2027 at $1,450/month.',
        page: 1,
      },
      {
        id: 'sub-2',
        heading: '3. Refundable Deposit',
        text: '3.1 The $1,000 security deposit shall be returned within 14 days of move-out inspection with an itemized statement.',
        page: 2,
      },
    ],
    findings: [
      {
        id: 'sub-f1',
        risk: 'low',
        title: 'Written Master Landlord Consent Included',
        sectionRef: 'Section 1.2',
        page: 1,
        originalClause:
          '1.2 Master Landlord has signed written consent permitting Subtenant occupancy from Jan 5 to Mar 25, 2027 at $1,450/month.',
        explanation:
          'Confirms the primary landlord approved the sublease in writing.',
        whyItMatters:
          'Protects you from eviction due to an unauthorized sublet.',
        suggestedAction: 'Keep a signed PDF copy of the landlord consent attached.',
        questionsToAsk: [],
      },
      {
        id: 'sub-f2',
        risk: 'low',
        title: '14-Day Itemized Deposit Return',
        sectionRef: 'Section 3.1',
        page: 2,
        originalClause:
          '3.1 The $1,000 security deposit shall be returned within 14 days of move-out inspection with an itemized statement.',
        explanation:
          'Provides a clear 14-day return window and itemized accounting.',
        whyItMatters:
          'Ensures prompt return of your deposit after the quarter ends.',
        suggestedAction: 'Take move-in photos on day one for your records.',
        questionsToAsk: [],
      },
    ],
  },
  {
    id: 'doc-apex-msa',
    fileName: 'Apex_SaaS_MSA_2026.pdf',
    fileSizeLabel: '3.1 MB',
    category: 'Business Agreement',
    analysedAt: 'Nov 24, 2026',
    analysedTimestamp: new Date('2026-11-24T09:30:00').getTime(),
    overallScore: 64,
    riskLevel: 'Medium',
    summary:
      'Contains an automatic 12-month renewal window with a 60-day cancellation cutoff and an uncapped indemnification obligation for client data claims.',
    pageCount: 7,
    totalClausesInspected: 21,
    documentTitle: 'MASTER SUBSCRIPTION AGREEMENT',
    documentSubtitle: 'Apex Cloud Technologies · Enterprise Plan',
    counts: { high: 1, medium: 5, low: 15 },
    sections: [
      {
        id: 'msa-1',
        heading: '3. Auto-Renewal',
        text: '3.3 Subscription automatically renews for successive 12-month terms unless written non-renewal notice is received at least 60 days prior to expiration.',
        page: 2,
      },
      {
        id: 'msa-2',
        heading: '9. Liability & Indemnity',
        text: '9.4 Customer liability for third-party IP and data indemnity obligations is excluded from the 12-month fee cap.',
        page: 5,
      },
    ],
    findings: [
      {
        id: 'msa-f1',
        risk: 'high',
        title: 'Uncapped Customer Indemnity Carve-Out',
        sectionRef: 'Section 9.4',
        page: 5,
        originalClause:
          '9.4 Customer liability for third-party IP and data indemnity obligations is excluded from the 12-month fee cap.',
        explanation:
          'Removes the liability cap for customer indemnification claims, creating potentially unlimited financial exposure.',
        whyItMatters:
          'A single dispute could exceed your annual contract value by orders of magnitude.',
        suggestedAction:
          'Request a mutual super-cap (e.g., 2x annual fees) on indemnification obligations.',
        questionsToAsk: ['Can Section 9.4 be capped at 2x annual subscription fees?'],
      },
      {
        id: 'msa-f2',
        risk: 'medium',
        title: 'Strict 60-Day Auto-Renewal Window',
        sectionRef: 'Section 3.3',
        page: 2,
        originalClause:
          '3.3 Subscription automatically renews for successive 12-month terms unless written non-renewal notice is received at least 60 days prior to expiration.',
        explanation:
          'Locks you into another full year if you miss the 60-day cancellation deadline.',
        whyItMatters:
          'Easy to miss without automated calendar reminders, forcing unwanted annual spend.',
        suggestedAction:
          'Reduce notice window to 30 days or convert renewal to month-to-month.',
        questionsToAsk: ['Will Apex reduce the renewal notice period to 30 days?'],
      },
    ],
  },
  {
    id: 'doc-auto-loan',
    fileName: 'Campus_Credit_Union_Auto_Loan.pdf',
    fileSizeLabel: '1.4 MB',
    category: 'Loan Agreement',
    analysedAt: 'Nov 19, 2026',
    analysedTimestamp: new Date('2026-11-19T16:20:00').getTime(),
    overallScore: 18,
    riskLevel: 'Low',
    summary:
      'Transparent fixed-rate installment loan with zero prepayment penalty and clear grace-period terms.',
    pageCount: 3,
    totalClausesInspected: 11,
    documentTitle: 'PROMISSORY NOTE & VEHICLE LOAN',
    documentSubtitle: 'Campus Federal Credit Union · 5.49% Fixed APR',
    counts: { high: 0, medium: 1, low: 10 },
    sections: [
      {
        id: 'loan-1',
        heading: '2. Interest & Prepayment',
        text: '2.1 Fixed Annual Percentage Rate of 5.49% over 48 monthly installments. Borrower may prepay principal in part or full at any time without penalty.',
        page: 1,
      },
    ],
    findings: [
      {
        id: 'loan-f1',
        risk: 'low',
        title: 'Zero Prepayment Penalty',
        sectionRef: 'Section 2.1',
        page: 1,
        originalClause:
          '2.1 Fixed Annual Percentage Rate of 5.49% over 48 monthly installments. Borrower may prepay principal in part or full at any time without penalty.',
        explanation:
          'Allows extra payments or early payoff without extra fees.',
        whyItMatters:
          'Saves you interest if you refinance or pay off the vehicle early.',
        suggestedAction: 'Favorable borrower-friendly term; no changes needed.',
        questionsToAsk: [],
      },
    ],
  },
  {
    id: 'doc-freelance-retainer',
    fileName: 'Freelance_Design_Retainer_v3.txt',
    fileSizeLabel: '420 KB',
    category: 'Business Agreement',
    analysedAt: 'Nov 12, 2026',
    analysedTimestamp: new Date('2026-11-12T10:15:00').getTime(),
    overallScore: 81,
    riskLevel: 'High',
    summary:
      'Transfers all copyright before payment clears, imposes Net-60 payment terms with no late fee, and allows client termination without kill-fee compensation.',
    pageCount: 2,
    totalClausesInspected: 10,
    documentTitle: 'INDEPENDENT CONTRACTOR DESIGN RETAINER',
    documentSubtitle: 'Vanguard Retail Group · Product Design Services',
    counts: { high: 3, medium: 3, low: 4 },
    sections: [
      {
        id: 'free-1',
        heading: '3. Payment & Invoicing',
        text: '3.2 Client shall pay undisputed invoices within sixty (60) days of receipt. Client may withhold payment indefinitely if deliverables are deemed unsatisfactory.',
        page: 1,
      },
      {
        id: 'free-2',
        heading: '5. Work Made for Hire',
        text: '5.1 All preliminary sketches, drafts, and final deliverables become exclusive property of Client immediately upon creation regardless of payment status.',
        page: 2,
      },
    ],
    findings: [
      {
        id: 'free-f1',
        risk: 'high',
        title: 'IP Transfers Before Payment',
        sectionRef: 'Section 5.1',
        page: 2,
        originalClause:
          '5.1 All preliminary sketches, drafts, and final deliverables become exclusive property of Client immediately upon creation regardless of payment status.',
        explanation:
          'Gives the client full ownership of your work even if they never pay your invoice.',
        whyItMatters:
          'Removes your primary leverage to collect unpaid invoices.',
        suggestedAction:
          'Tie IP transfer strictly to receipt of full payment for the corresponding milestone.',
        questionsToAsk: [
          'Can Section 5.1 specify that IP ownership transfers only upon receipt of full payment?',
        ],
      },
      {
        id: 'free-f2',
        risk: 'high',
        title: 'Subjective Payment Withholding & Net-60',
        sectionRef: 'Section 3.2',
        page: 1,
        originalClause:
          '3.2 Client shall pay undisputed invoices within sixty (60) days of receipt. Client may withhold payment indefinitely if deliverables are deemed unsatisfactory.',
        explanation:
          'Allows indefinite non-payment based on subjective dissatisfaction with no cure period.',
        whyItMatters:
          'Creates severe cash-flow risk across two months of unpaid work.',
        suggestedAction:
          'Change to Net-15 or Net-30 with a 5-day written cure window and 1.5% monthly late fee.',
        questionsToAsk: [
          'Can we set Net-30 terms with a defined 5-business-day revision window instead of indefinite withholding?',
        ],
      },
    ],
  },
];

export const SEED_ACTIVITIES: ActivityItem[] = [
  {
    id: 'act-1',
    icon: 'alert',
    tone: 'high',
    titleText: '3 high-risk clauses flagged in',
    documentName: 'Oakwood Apartments Lease.',
    timestamp: 'Dec 04, 2026 · 2:14 PM',
    documentId: 'doc-oakwood-lease',
  },
  {
    id: 'act-2',
    icon: 'download',
    tone: 'blue',
    titleText: 'Exported PDF summary for',
    documentName: 'Senior Product Engineer Offer.',
    timestamp: 'Dec 02, 2026 · 5:40 PM',
    documentId: 'doc-engineer-offer',
  },
  {
    id: 'act-3',
    icon: 'check',
    tone: 'low',
    titleText: 'Verified as Low Risk:',
    documentName: 'Student Housing Sublease Q1.',
    timestamp: 'Nov 28, 2026 · 11:05 AM',
    documentId: 'doc-student-sublease',
  },
];

export const INITIAL_CHAT_BY_DOC: Record<string, ChatMessage[]> = {
  'doc-oakwood-lease': [
    {
      id: 'msg-welcome',
      role: 'assistant',
      content:
        "I've reviewed Oakwood_Apartments_Lease_2026.pdf. Ask me about any section, financial obligation, or how to phrase a question to your landlord.",
      timestamp: '2:15 PM',
    },
    {
      id: 'msg-u1',
      role: 'user',
      content: 'Why is this clause risky?',
      timestamp: '2:16 PM',
    },
    {
      id: 'msg-a1',
      role: 'assistant',
      quoteRef: 'Section 4.2 states: "The landlord may increase rent at any time without prior notice."',
      content:
        'Normally, fixed-term leases lock your monthly rent ($2,400) for the full 12-month period. Without a notice requirement or rate cap, your housing cost could rise mid-lease with zero warning.',
      recommendedReply:
        '"Could we update Section 4.2 so rent remains fixed during the 12-month term, with 60 days\' written notice before any renewal adjustment?"',
      timestamp: '2:16 PM',
    },
  ],
};

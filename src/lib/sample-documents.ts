export interface SampleDocument {
  id: string;
  title: string;
  badge: string;
  summary: string;
  content: string;
}

export const SAMPLE_DOCUMENTS: SampleDocument[] = [
  {
    id: "freelance-contract",
    title: "Freelance Contract",
    badge: "Legal & Pay",
    summary: "Contains bank account, salary, email, and risky IP + 90-day payment clauses.",
    content: `INDEPENDENT SOFTWARE CONTRACTOR AGREEMENT

Company: Apex Nova Technologies
Contractor: Sarah Chen
Email: sarah.chen.dev@gmail.com
Phone: +60 12-489-7721
Bank Payout Account: MY8291004455889912

1. Compensation: Apex Nova Technologies will pay Sarah Chen $12,500/month. Invoices will be paid within 90 days after final executive approval.
2. Ownership of Work: All code, tools, side projects, and inventions created by Sarah Chen during the contract—including personal open-source work done on weekends—belong 100% to Apex Nova Technologies forever.
3. Termination: Company may cancel this contract immediately without notice or payment for work already completed in the current month.
4. Non-Compete: Contractor may not work for any software or AI company worldwide for 3 years after ending this agreement.`,
  },
  {
    id: "medical-report",
    title: "Medical Lab Report",
    badge: "Health Privacy",
    summary: "Contains patient name, ID number, contact details, and lab values needing plain-English explanation.",
    content: `CONFIDENTIAL DIAGNOSTIC LAB SUMMARY

Patient: Daniel Tan
Patient ID: MRN-8849201
Phone: +60 17-902-3314
Email: daniel.tan88@outlook.com
Billing Balance: $1,450.00 USD

Lab Observations:
- Fasting Blood Glucose: 118 mg/dL (Slightly above normal range 70-99 mg/dL)
- HbA1c: 6.1% (Pre-diabetic zone)
- LDL Cholesterol: 158 mg/dL (Borderline high)
- Vitamin D (25-OH): 18 ng/mL (Deficient)

Doctor Note: Recommend repeat blood panel in 90 days, reduce refined sugar intake, and begin daily Vitamin D3 supplementation after follow-up consultation.`,
  },
  {
    id: "startup-nda",
    title: "Startup Acquisition NDA",
    badge: "M&A Secret",
    summary: "Contains founder name, secret acquisition price, and harsh penalty clause.",
    content: `MUTUAL NON-DISCLOSURE & TERM PREVIEW

Buyer: Meridian Cloud Corp.
Founder: Amir Rahman
Contact: amir@orbitlabs.io
Passport: A55419820
Proposed Deal Value: $4,800,000 USD

Key Terms Under Review:
1. Exclusivity: Orbit Labs agrees not to talk to any other investors or buyers for 180 days, even if Meridian Cloud Corp. has not signed a binding offer.
2. Liquidated Damages: Any accidental disclosure by Founder Amir Rahman triggers an automatic $250,000 penalty without proof of harm.
3. Payment Split: 30% paid at closing, 70% held in escrow for 4 years tied to revenue targets controlled solely by Buyer.`,
  },
  {
    id: "visa-scholarship",
    title: "Visa & Scholarship App",
    badge: "Global Travel",
    summary: "Contains passport, bank balance, phone, and scholarship bond/repayment conditions.",
    content: `INTERNATIONAL FELLOWSHIP & VISA PACKET

Name: Nadia Lim
Passport: A99214073
Email: nadia.lim.edu@gmail.com
Phone: +60 11-5532-8890
Bank Proof Balance: $28,500 USD
Bank Account: MY44019922883311

Fellowship Terms & Conditions:
1. Tuition Bond: Recipient must sign an automatic 5-year service lock-in or repay a $65,000 penalty within 30 days of graduation.
2. Work Restriction: Student may not accept paid remote research internships during term breaks without written board approval (takes 90 days).
3. Visa Renewal: Passport copy and financial proof must remain valid for at least 18 months prior to arrival.`,
  },
];

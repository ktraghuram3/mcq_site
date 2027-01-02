import type { ExamCategory } from '../types/portal';

export const EXAM_CATEGORIES: ExamCategory[] = [
  {
    id: 'engineering',
    name: 'Engineering Entrance (JEE)',
    shortName: 'JEE & Engg',
    tagline: 'Physics · Chemistry · Mathematics',
    description:
      'NTA JEE Main, JEE Advanced, BITSAT, VITEEE, and state CET practice papers with authentic +4 / -1 negative marking.',
    branches: ['PCM Core', 'JEE Main Paper 1', 'JEE Advanced', 'State Engg CET'],
    targetExams: ['JEE Main', 'JEE Advanced', 'BITSAT', 'MHT-CET', 'KCET', 'WBJEE'],
    iconName: 'Cpu',
  },
  {
    id: 'medical',
    name: 'Medical Entrance (NEET & AIIMS)',
    shortName: 'NEET & Medical',
    tagline: 'Biology · Physics · Chemistry',
    description:
      'NCERT-aligned NEET UG Biology, Chemistry, Physics and NEET PG / INI-CET clinical foundation mock sets.',
    branches: ['Botany & Zoology', 'Medical Chemistry', 'Medical Physics', 'Pre-Clinical NEET PG'],
    targetExams: ['NEET UG', 'NEET PG', 'INI-CET', 'AIIMS', 'FMGE'],
    iconName: 'Stethoscope',
  },
  {
    id: 'civil-services',
    name: 'Civil Services (UPSC & State PSC)',
    shortName: 'UPSC & PSC',
    tagline: 'Polity · History · Geography · Economy',
    description:
      'UPSC CSE Prelims General Studies Paper I, CSAT, CDS, NDA, CAPF, and State PSC objective test papers.',
    branches: ['General Studies I', 'CSAT Paper II', 'Defence (CDS/NDA)', 'State PSC Prelims'],
    targetExams: ['UPSC CSE', 'UPSC CDS', 'UPSC NDA', 'UPPSC', 'MPSC', 'BPSC', 'TNPSC'],
    iconName: 'Landmark',
  },
  {
    id: 'gate',
    name: 'GATE (Engineering Branches)',
    shortName: 'GATE All Branches',
    tagline: 'CSE · ECE · EE · ME · CE',
    description:
      'Branch-wise Graduate Aptitude Test in Engineering objective sets covering core technical papers and Engineering Mathematics.',
    branches: [
      'Computer Science (CS)',
      'Electronics (EC)',
      'Mechanical (ME)',
      'Civil (CE)',
      'Electrical (EE)',
    ],
    targetExams: ['GATE CS/IT', 'GATE DA', 'GATE EC', 'GATE ME', 'GATE CE', 'GATE EE'],
    iconName: 'CircuitBoard',
  },
  {
    id: 'ssc-railways',
    name: 'SSC & Indian Railways (RRB)',
    shortName: 'SSC & Railways',
    tagline: 'Quant · Reasoning · GK · English',
    description:
      'Speed-oriented CBT mock tests for SSC CGL, CHSL, MTS, GD, RRB NTPC, ALP, and Group D recruitment exams.',
    branches: ['SSC CGL / CHSL', 'RRB NTPC / ALP', 'Quantitative Aptitude', 'General Awareness'],
    targetExams: ['SSC CGL', 'SSC CHSL', 'SSC MTS', 'RRB NTPC', 'RRB ALP', 'RRB JE'],
    iconName: 'Train',
  },
  {
    id: 'banking',
    name: 'Banking, RBI & Insurance',
    shortName: 'Banking & RBI',
    tagline: 'Banking Awareness · Quant · Reasoning',
    description:
      'Objective preparation for IBPS PO/Clerk, SBI PO, RBI Grade B, NABARD, and LIC AAO.',
    branches: ['IBPS / SBI PO', 'RBI Grade B', 'Financial Awareness', 'Reasoning & Quant'],
    targetExams: ['IBPS PO', 'SBI PO', 'IBPS Clerk', 'RBI Grade B', 'NABARD', 'LIC AAO'],
    iconName: 'Building2',
  },
  {
    id: 'management-law',
    name: 'Management, Law & CUET',
    shortName: 'CAT · CLAT · CUET',
    tagline: 'Legal Reasoning · Quant · Verbal Logic',
    description:
      'Analytical MCQs for CAT, XAT, CMAT, CLAT UG/PG, AILET, and CUET UG/PG university entrance tests.',
    branches: ['MBA Entrance (CAT/XAT)', 'Law Entrance (CLAT/AILET)', 'CUET General & Domain'],
    targetExams: ['CAT', 'XAT', 'CMAT', 'CLAT', 'AILET', 'CUET UG/PG'],
    iconName: 'Scale',
  },
  {
    id: 'commerce-teaching',
    name: 'Commerce, CA & Teaching (NET/TET)',
    shortName: 'CA · NET · CTET',
    tagline: 'Accounting · Economics · Research Aptitude',
    description:
      'Professional and academic eligibility tests for CA Foundation, CS Executive, UGC NET Paper 1, and CTET/State TET.',
    branches: ['CA Foundation', 'UGC NET Paper 1', 'CTET / Teaching', 'Commerce & Economics'],
    targetExams: ['CA Foundation', 'CS Executive', 'UGC NET', 'CSIR NET', 'CTET'],
    iconName: 'BookOpen',
  },
  {
    id: 'school-foundation',
    name: 'School, Board & Olympiads (Classes 6–12)',
    shortName: 'School & Olympiads',
    tagline: 'NCERT Science · Maths · NTSE · IMO / NSO',
    description:
      'Foundation and board-exam MCQ sets for CBSE/ICSE Classes 6–12, NTSE, and National Science & Math Olympiads.',
    branches: ['Class 9–10 NCERT & NTSE', 'Class 11–12 Boards (PCM/PCB)', 'Science & Math Olympiads'],
    targetExams: ['CBSE Class 10', 'CBSE Class 12', 'NTSE', 'IMO', 'NSO', 'ICSE Boards'],
    iconName: 'GraduationCap',
  },
];

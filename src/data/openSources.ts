import type { OpenMcqSource } from '../types/portal';

export const OPEN_MCQ_SOURCES: OpenMcqSource[] = [
  {
    id: 'medmcqa',
    name: 'MedMCQA (AIIMS & NEET-PG Bank)',
    provider: 'Pal et al. / HuggingFace & GitHub',
    url: 'https://huggingface.co/datasets/openlifescienceai/medmcqa',
    license: 'Apache-2.0 / MIT Mirror',
    commercialStatus: 'commercial-free',
    commercialNote:
      'Permissively licensed open dataset widely used in commercial medical edtech & AI training; include upstream license notice.',
    questionCount: '193,155 MCQs',
    formats: ['Parquet', 'JSONL', 'CSV'],
    categories: ['medical'],
    branchesAndExams: ['NEET PG', 'AIIMS', 'INI-CET', 'FMGE', 'NEET UG (Biology overlap)'],
    hasExplanations: true,
    summary:
      'Large-scale Indian medical entrance exam MCQ dataset spanning 21 medical subjects (Anatomy, Physiology, Biochemistry, Pharmacology, Pathology, Microbiology, Surgery, Medicine) with 4 options and reference explanations.',
    integrationTip:
      'Filter by `subject_name` to extract Botany/Zoology/Physiology/Biochemistry subsets for NEET UG and full 21 subjects for NEET PG.',
  },
  {
    id: 'aqua-rat',
    name: 'AQuA-RAT (Algebraic Quant Aptitude)',
    provider: 'Google DeepMind / GitHub',
    url: 'https://github.com/google-deepmind/AQuA',
    license: 'Apache-2.0',
    commercialStatus: 'commercial-free',
    commercialNote:
      '100% commercially free under Apache-2.0. Keep copyright notice and license file in your portal attribution.',
    questionCount: '100,000+ MCQs',
    formats: ['JSONL'],
    categories: ['ssc-railways', 'banking', 'management-law', 'civil-services'],
    branchesAndExams: [
      'CAT Quantitative Ability',
      'SSC CGL Tier-1 & Tier-2 Quant',
      'IBPS PO / SBI PO Quant',
      'UPSC CSAT',
      'RRB NTPC Math',
    ],
    hasExplanations: true,
    summary:
      'Massive algebraic quantitative aptitude question bank (5-option MCQs easily trimmed to 4 options) with natural-language step-by-step rationales covering percentages, ratios, probability, time-work, speed-distance, and algebra.',
    integrationTip:
      'Map 4 of the 5 choices (preserving the correct answer) to generate unlimited SSC, Banking, CSAT, and CAT quantitative mock tests.',
  },
  {
    id: 'mmlu-pro',
    name: 'MMLU & MMLU-Pro (57 Academic Disciplines)',
    provider: 'Hendrycks et al. / TIGER-Lab',
    url: 'https://huggingface.co/datasets/TIGER-Lab/MMLU-Pro',
    license: 'MIT License',
    commercialStatus: 'commercial-free',
    commercialNote:
      'Unrestricted commercial use under MIT License. Covers STEM, Law, Economics, Accounting, History, and CS.',
    questionCount: '26,000+ MCQs',
    formats: ['Parquet', 'CSV', 'JSON'],
    categories: [
      'engineering',
      'medical',
      'civil-services',
      'gate',
      'management-law',
      'commerce-teaching',
    ],
    branchesAndExams: [
      'JEE Physics / Chem / Math',
      'GATE CSE & EE',
      'UPSC Economy & World History',
      'CLAT Jurisprudence & Law',
      'CA Foundation Accounting & Economics',
      'UGC NET',
    ],
    hasExplanations: false,
    summary:
      'Covers 57 college and high-school subjects: College Physics, Chemistry, Mathematics, Computer Science, Electrical Engineering, Macroeconomics, Microeconomics, Professional Law, Professional Accounting, Management, and Biology.',
    integrationTip:
      'Use `cais/mmlu` (4 options, MIT) directly in CBT format or slice 4 options from `MMLU-Pro` for higher difficulty JEE Advanced / GATE drills.',
  },
  {
    id: 'gsm8k',
    name: 'GSM8K (Grade School & Aptitude Math)',
    provider: 'OpenAI / HuggingFace',
    url: 'https://huggingface.co/datasets/openai/gsm8k',
    license: 'MIT License',
    commercialStatus: 'commercial-free',
    commercialNote: '100% commercially free under MIT License.',
    questionCount: '8,792 Problems',
    formats: ['Parquet', 'JSONL'],
    categories: ['ssc-railways', 'banking', 'civil-services', 'commerce-teaching'],
    branchesAndExams: [
      'SSC CHSL / MTS',
      'RRB Group D & NTPC',
      'IBPS Clerk / PO',
      'UPSC CSAT',
      'CTET Math',
    ],
    hasExplanations: true,
    summary:
      'High-quality multi-step arithmetic and quantitative word problems with clean step-by-step solutions. Easily converted into 4-option MCQs by generating 3 plausible numeric distractors programmatically.',
    integrationTip:
      'Write a deterministic distractor script (±10%, off-by-one step, swapped multiplier) to convert all 8.7k word problems into timed CBT MCQs.',
  },
  {
    id: 'openbookqa',
    name: 'OpenBookQA (Core Science MCQs)',
    provider: 'Allen Institute for AI (AI2)',
    url: 'https://huggingface.co/datasets/allenai/openbookqa',
    license: 'Apache-2.0',
    commercialStatus: 'commercial-free',
    commercialNote: 'Commercially free under Apache-2.0 with attribution notice.',
    questionCount: '5,957 MCQs',
    formats: ['Parquet', 'JSONL'],
    categories: ['ssc-railways', 'civil-services', 'medical', 'commerce-teaching'],
    branchesAndExams: [
      'SSC General Science',
      'RRB ALP & Technician',
      'UPSC Prelims General Science',
      'CTET Science',
      'Foundation NEET',
    ],
    hasExplanations: true,
    summary:
      'Elementary and secondary science MCQs paired with core scientific facts (ideal for Indian General Science sections across SSC, Railways, Defence CDS/NDA, and State PSCs).',
    integrationTip:
      'Use the `fact1` field as the explanation rationale in Practice Mode.',
  },
  {
    id: 'ai2-arc',
    name: 'AI2 ARC (Reasoning Challenge — Easy & Challenge)',
    provider: 'Allen Institute for AI (AI2)',
    url: 'https://huggingface.co/datasets/allenai/ai2_arc',
    license: 'CC-BY-SA 4.0',
    commercialStatus: 'share-alike',
    commercialNote:
      'Commercial use IS permitted under CC-BY-SA 4.0, provided you attribute AI2 and share derivative question edits under CC-BY-SA 4.0.',
    questionCount: '7,787 MCQs',
    formats: ['Parquet', 'JSONL', 'CSV'],
    categories: ['engineering', 'medical', 'ssc-railways', 'civil-services'],
    branchesAndExams: [
      'Foundation JEE / NEET',
      'RRB NTPC / ALP General Science',
      'SSC CGL General Science',
      'NDA / CDS Science',
    ],
    hasExplanations: false,
    summary:
      'Grade 3–9 standardized science exam MCQs split into Easy and Challenge sets testing applied physics, chemistry, earth science, and life sciences.',
    integrationTip:
      'Filter `choices.label.length === 4` to keep strict 4-option Indian CBT consistency.',
  },
  {
    id: 'gate-overflow',
    name: 'GATE Overflow Open Archive & PYQ Community',
    provider: 'GATE Overflow Community',
    url: 'https://gateoverflow.in',
    license: 'CC-BY-SA 4.0',
    commercialStatus: 'share-alike',
    commercialNote:
      'Community content is licensed CC-BY-SA 4.0 (commercial use permitted with attribution and ShareAlike on adapted Q&As). Official IIT GATE PYQs are public exam papers.',
    questionCount: '15,000+ Questions',
    formats: ['HTML / Open Archive', 'Markdown', 'LaTeX'],
    categories: ['gate'],
    branchesAndExams: [
      'GATE CS & IT',
      'GATE DA (Data Science & AI)',
      'GATE ECE',
      'GATE EE',
      'GATE ME',
      'GATE CE',
    ],
    hasExplanations: true,
    summary:
      'The gold-standard Indian GATE engineering question archive covering Algorithms, OS, DBMS, Computer Networks, COA, TOC, Compiler Design, Digital Logic, and Engineering Mathematics with peer-reviewed solutions.',
    integrationTip:
      'Preserve CC-BY-SA 4.0 attribution links to each GATE Overflow discussion thread when reusing community explanations.',
  },
  {
    id: 'openstax-oer',
    name: 'OpenStax Textbooks & Concept Review Questions',
    provider: 'Rice University (OpenStax)',
    url: 'https://openstax.org/subjects',
    license: 'CC-BY 4.0',
    commercialStatus: 'attribution-required',
    commercialNote:
      '100% commercially free under CC-BY 4.0! Simply display "Access for free at openstax.org" attribution.',
    questionCount: '25,000+ Review Items',
    formats: ['XML / CNXML', 'HTML', 'PDF', 'GitHub'],
    categories: [
      'engineering',
      'medical',
      'commerce-teaching',
      'management-law',
      'civil-services',
    ],
    branchesAndExams: [
      'JEE Physics / Chemistry / Calculus',
      'NEET Biology / Anatomy / Microbiology',
      'CA Foundation Accounting & Finance',
      'UPSC & CUET Economics / Sociology',
      'CAT Statistics',
    ],
    hasExplanations: true,
    summary:
      'Peer-reviewed university and senior-secondary textbooks (University Physics, Chemistry 2e, Biology 2e, Calculus, Principles of Accounting, Macroeconomics, Business Law) containing thousands of chapter-end multiple-choice review questions.',
    integrationTip:
      'Parse the GitHub OpenStax CNXML repositories to extract clean chapter-tagged MCQs with zero copyright risk.',
  },
  {
    id: 'indian-official-pyqs',
    name: 'Official Indian Exam PYQs (UPSC, NTA, SSC, IIT GATE, IBPS)',
    provider: 'UPSC / NTA / IITs / State PSCs',
    url: 'https://upsc.gov.in/examinations/previous-question-papers',
    license: 'Official Govt Exam Papers (Sec 52(1)(q))',
    commercialStatus: 'attribution-required',
    commercialNote:
      'Official government question papers & answer keys published by UPSC/NTA/IITs are freely reproducible for educational exam prep; author your own original explanations (never copy coaching explanations).',
    questionCount: '50,000+ Official PYQs',
    formats: ['PDF', 'Official Answer Keys', 'Structured JSON'],
    categories: [
      'civil-services',
      'engineering',
      'medical',
      'gate',
      'ssc-railways',
      'banking',
      'management-law',
      'commerce-teaching',
    ],
    branchesAndExams: [
      'UPSC CSE / CDS / NDA / CAPF',
      'JEE Main & Advanced',
      'NEET UG',
      'GATE All 30 Branches',
      'UGC NET / CUET',
      'State PSCs (UPPSC, MPSC, TNPSC, APPSC, BPSC, KPSC)',
    ],
    hasExplanations: false,
    summary:
      'Primary authoritative source for every Indian exam branch. Download official question booklets and final answer keys directly from upsc.gov.in, nta.ac.in, gate2025.iitr.ac.in, and state PSC portals.',
    integrationTip:
      'Always write original solutions and tag each question with exact exam year + shift (e.g., "UPSC CSE Prelims 2023 Set A Q.14").',
  },
  {
    id: 'ncert-diksha-nroer',
    name: 'DIKSHA / NROER Open Educational Question Banks',
    provider: 'NCERT & Ministry of Education, Govt. of India',
    url: 'https://diksha.gov.in',
    license: 'CC-BY 4.0 (OER Tagged Items)',
    commercialStatus: 'attribution-required',
    commercialNote:
      'Content explicitly tagged CC-BY 4.0 on DIKSHA/NROER allows commercial reuse with attribution. Check individual item license metadata before importing.',
    questionCount: '40,000+ Curriculum Items',
    formats: ['JSON API (Sunbird)', 'ECAR', 'PDF'],
    categories: ['engineering', 'medical', 'civil-services', 'commerce-teaching'],
    branchesAndExams: [
      'NEET UG (NCERT Class 11 & 12 Bio/Chem/Phys)',
      'JEE Main Foundation',
      'UPSC Prelims NCERT Foundation',
      'CUET UG All Domains',
      'CTET & State TET',
    ],
    hasExplanations: true,
    summary:
      'NCERT-aligned Class 6–12 question sets across Science, Mathematics, History, Geography, Political Science, Economics, and Accountancy — the exact foundational syllabus for NEET, UPSC, and CUET.',
    integrationTip:
      'Use Sunbird/DIKSHA public content search filters with `license: "CC BY 4.0"` to import only commercially cleared OER questions.',
  },
  {
    id: 'casehold-legalbench',
    name: 'CaseHOLD & LegalBench (Legal Reasoning MCQs)',
    provider: 'Stanford RegLab / HuggingFace',
    url: 'https://huggingface.co/datasets/nguha/legalbench',
    license: 'CC-BY 4.0 / Apache-2.0',
    commercialStatus: 'attribution-required',
    commercialNote:
      'CaseHOLD is Apache-2.0 and LegalBench tasks are predominantly CC-BY 4.0 / MIT — verify per-task license card for commercial deployment.',
    questionCount: '53,000+ Legal MCQs',
    formats: ['Parquet', 'CSV', 'JSON'],
    categories: ['management-law', 'civil-services'],
    branchesAndExams: ['CLAT UG & PG', 'AILET', 'DU LLB / CUET Law', 'Judicial Services Foundation'],
    hasExplanations: false,
    summary:
      'Multiple-choice legal reasoning, statutory interpretation, contract principles, and case-holding identification questions ideal for adapting into CLAT & AILET legal aptitude passages.',
    integrationTip:
      'Pair with Indian Constitution bare act provisions (public domain, India Code — indiacode.nic.in) for complete Indian law coverage.',
  },
  {
    id: 'jeebench-open',
    name: 'JEEBench & Indian STEM Open Benchmarks',
    provider: 'IIT Delhi / HuggingFace Open Research',
    url: 'https://huggingface.co/datasets/daman1209arora/jeebench',
    license: 'MIT License',
    commercialStatus: 'commercial-free',
    commercialNote:
      'Repository code and benchmark structure released under MIT; underlying IIT-JEE Advanced questions are historical public exam papers.',
    questionCount: '515+ High-Difficulty STEM',
    formats: ['JSON', 'Parquet'],
    categories: ['engineering'],
    branchesAndExams: ['JEE Advanced Physics', 'JEE Advanced Chemistry', 'JEE Advanced Mathematics'],
    hasExplanations: false,
    summary:
      'Curated IIT-JEE Advanced multi-concept Physics, Chemistry, and Mathematics problems formatted in machine-readable JSON with LaTeX math notation.',
    integrationTip:
      'Filter `type == "MCQ"` for single-choice CBT questions and render LaTeX equations cleanly.',
  },
  {
    id: 'opentdb',
    name: 'Open Trivia Database (General Knowledge & Current/Static GK)',
    provider: 'PixelTail Games',
    url: 'https://opentdb.com/api_config.php',
    license: 'CC-BY-SA 4.0',
    commercialStatus: 'share-alike',
    commercialNote:
      'Free public JSON API under CC-BY-SA 4.0 — commercial portals allowed with attribution and ShareAlike.',
    questionCount: '4,200+ Verified MCQs',
    formats: ['REST JSON API'],
    categories: ['ssc-railways', 'banking', 'civil-services'],
    branchesAndExams: [
      'SSC Static GK',
      'RRB NTPC General Awareness',
      'Computers & IT Basics',
      'World Geography & Science GK',
    ],
    hasExplanations: false,
    summary:
      'Clean REST API returning 4-option MCQs across Science & Nature, Computers, Mathematics, History, Geography, and General Knowledge with Easy/Medium/Hard difficulty tags.',
    integrationTip:
      'Cache API responses into your own database rather than calling live per student to stay well within rate limits.',
  },
  {
    id: 'samkarya-open-exam',
    name: 'Samkarya Open Online Exam Questions Schema',
    provider: 'Open-Source GitHub Community',
    url: 'https://github.com/Samkarya/online-exam-questions',
    license: 'Open Source (MIT / Community)',
    commercialStatus: 'commercial-free',
    commercialNote:
      'Community open-source JSON exam schema built specifically for student MCQ portals; verify per-file contributor notes.',
    questionCount: 'Community Growing Bank',
    formats: ['JSON', 'Markdown', 'SVG'],
    categories: ['engineering', 'gate', 'ssc-railways', 'civil-services'],
    branchesAndExams: ['Multi-Exam Indian JSON Schema', 'Computer Science', 'Aptitude', 'STEM'],
    hasExplanations: true,
    summary:
      'Developer-friendly open JSON repository designed for online MCQ test engines with clean support for 4 options, LaTeX, diagrams, difficulty levels, and explanations.',
    integrationTip:
      'Use this exact JSON schema (or ClassTurn MCQ JSON format) as your master ingestion format for bulk question imports.',
  },
  {
    id: 'wikidata-india-gk',
    name: 'Wikidata & India Code (Bare Acts + Static GK Generator)',
    provider: 'Wikimedia Foundation / Govt. of India',
    url: 'https://query.wikidata.org',
    license: 'CC0 1.0 Public Domain',
    commercialStatus: 'commercial-free',
    commercialNote:
      'Wikidata is 100% CC0 Public Domain — zero restrictions, zero attribution legally required, safe for any commercial product.',
    questionCount: 'Unlimited Programmatic',
    formats: ['SPARQL JSON', 'CSV', 'RDF'],
    categories: ['civil-services', 'ssc-railways', 'banking', 'management-law'],
    branchesAndExams: [
      'Indian Geography (Rivers, National Parks, Ramsar Sites)',
      'Indian Polity & Constitutional Articles',
      'Awards, Capitals, Currencies, Organizations',
      'Banking Headquarters & Regulators',
    ],
    hasExplanations: true,
    summary:
      'Query structured factual triples (e.g., all Indian National Parks + States, Constitutional Articles, UNESCO World Heritage Sites in India, RBI/PSB HQs) to programmatically build 100% copyright-free Static GK MCQs.',
    integrationTip:
      'Combine SPARQL queries with deterministic distractor sampling from the same entity class (e.g., 3 other Indian states) for zero-copyright-risk GK banks.',
  },
  {
    id: 'sciq-warning',
    name: 'SciQ / Commercial Scraper Sites (Caution Reference)',
    provider: 'AllenAI SciQ (CC-BY-NC) / Commercial Sites',
    url: 'https://allenai.org/data/sciq',
    license: 'CC-BY-NC 3.0 (Non-Commercial)',
    commercialStatus: 'verify-terms',
    commercialNote:
      'NOT cleared for commercial portals! SciQ uses CC-BY-NC (Non-Commercial only). Similarly, never scrape Sanfoundry, Testbook, IndiaBIX, or GeeksforGeeks — their banks are proprietary copyrighted.',
    questionCount: '13,679 (Research Only)',
    formats: ['JSON'],
    categories: ['engineering', 'medical'],
    branchesAndExams: ['Academic / Non-Commercial Prototypes Only'],
    hasExplanations: true,
    summary:
      'Included intentionally as a compliance safeguard: if you monetize your portal (ads, subscriptions, coaching licenses), avoid CC-BY-NC datasets and never copy proprietary explanations from commercial Indian prep sites.',
    integrationTip:
      'Replace SciQ with OpenBookQA (Apache-2.0), OpenStax (CC-BY 4.0), and MMLU (MIT) for clean commercial clearance.',
  },
];

export const SAMPLE_IMPORT_PACK_JSON = JSON.stringify(
  [
    {
      id: 'imp-sample-1',
      categoryId: 'civil-services',
      examId: 'upsc-prelims-gs',
      examName: 'UPSC CSE Prelims',
      branch: 'Civil Services (IAS / IPS)',
      subject: 'Indian Polity',
      topic: 'Fundamental Rights',
      difficulty: 'Foundation',
      question:
        'Which Article of the Constitution of India abolishes "Untouchability" and forbids its practice in any form?',
      options: ['Article 15', 'Article 16', 'Article 17', 'Article 18'],
      correctIndex: 2,
      explanation:
        'Article 17 of the Indian Constitution abolishes untouchability and declares that enforcement of any disability arising out of untouchability is an offence punishable in accordance with law.',
      sourceAttribution: 'India Code Bare Act (Public Domain)',
      license: 'CC0 1.0 Public Domain',
    },
    {
      id: 'imp-sample-2',
      categoryId: 'gate',
      examId: 'gate-cse',
      examName: 'GATE Computer Science (CS)',
      branch: 'Computer Science & IT',
      subject: 'Algorithms',
      topic: 'Sorting Complexity',
      difficulty: 'Standard',
      question:
        'What is the worst-case time complexity of Merge Sort on an array of n elements?',
      options: ['O(n)', 'O(n log n)', 'O(n²)', 'O(log n)'],
      correctIndex: 1,
      explanation:
        'Merge Sort always divides the array into two halves and merges them in linear time, yielding T(n) = 2T(n/2) + O(n) = O(n log n) in best, average, and worst cases.',
      sourceAttribution: 'MMLU College CS / Open Algorithms',
      license: 'MIT License',
    },
    {
      id: 'imp-sample-3',
      categoryId: 'banking',
      examId: 'ibps-sbi-po',
      examName: 'IBPS PO & SBI PO',
      branch: 'Banking & Finance',
      subject: 'Banking Awareness',
      topic: 'Monetary Policy',
      difficulty: 'Foundation',
      question:
        'Which statutory body in India is responsible for formulating and conducting monetary policy to maintain price stability?',
      options: [
        'Securities and Exchange Board of India (SEBI)',
        'Reserve Bank of India (RBI)',
        'NITI Aayog',
        'Ministry of Corporate Affairs',
      ],
      correctIndex: 1,
      explanation:
        'Under the Reserve Bank of India Act, 1934 (as amended in 2016), the RBI and its Monetary Policy Committee (MPC) formulate monetary policy with the primary objective of price stability.',
      sourceAttribution: 'RBI Public Statutory Mandate',
      license: 'CC0 1.0 Public Domain',
    },
  ],
  null,
  2
);

import type { ExamTrack, McqQuestion } from '../types/portal';

/**
 * Multi-Format, Bilingual (EN + HI), Campus Placement & Modern Exam Pattern Bank.
 * Covers NAT (Numerical Answer Type), MSQ (Multi-Select), Linked Passage & DI Caselets,
 * Assertion-Reason, Match-the-Following, Coding Output Tracing, and Option-by-Option Explanations.
 * All items are original / open-licensed (CC-BY 4.0 / CC0 1.0) for commercial use.
 */
export const ADVANCED_FORMATS_TRACK: ExamTrack = {
  id: 'multi-format-pro-cbt',
  categoryId: 'gate',
  name: 'Multi-Format CBT: NAT, MSQ, Passages, Bilingual & Placements',
  branch: 'JEE · GATE · NEET · UPSC · CAT · CLAT · Campus Placements',
  code: 'CT-PRO-MF',
  description:
    'Experience all modern Indian CBT formats in one paper: GATE/JEE Numerical (NAT) & Multi-Select (MSQ), CAT DI tables, CLAT legal passages, NEET Assertion–Reason, UPSC Match-the-Following, coding output tracing, bilingual Hindi toggle, and option-by-option explanations.',
  durationMinutes: 25,
  markingScheme: { correctMarks: 4, wrongPenalty: 1, label: '+4 / -1 (0 penalty on NAT/MSQ)' },
  subjects: [
    'Numerical (NAT)',
    'Multi-Select (MSQ)',
    'Passages & DI Caselets',
    'Assertion–Reason & Match',
    'Coding & Current Affairs',
  ],
};

export const ADVANCED_FORMAT_QUESTIONS: McqQuestion[] = [
  // ===================== 1. NAT (NUMERICAL ANSWER TYPE — JEE & GATE) =====================
  {
    id: 'adv-nat-1',
    categoryId: 'engineering',
    examId: 'multi-format-pro-cbt',
    examName: ADVANCED_FORMATS_TRACK.name,
    branch: 'Engineering (JEE Main NAT)',
    subject: 'Physics',
    topic: 'Work, Energy & Power',
    difficulty: 'Standard',
    difficultyTier: 'Medium',
    bloomsLevel: 'Apply',
    pyq: { askedPreviously: true, examTag: 'JEE Main Section-B (NAT)', year: 2024 },
    format: 'nat',
    question:
      'A block of mass 4 kg starts from rest and slides down a smooth frictionless incline of vertical height 5 m. Taking g = 10 m/s², calculate the speed of the block (in m/s) when it reaches the bottom of the incline.',
    options: ['10', '20', '5', '14.14'],
    correctIndex: 0,
    numericalAnswer: { value: 10, tolerance: 0.05, unit: 'm/s' },
    explanation:
      'By conservation of mechanical energy on a frictionless surface: ½mv² = mgh ⇒ v = √(2gh) = √(2 × 10 × 5) = √100 = 10 m/s. Note that mass m cancels out.',
    bilingualHi: {
      question:
        '4 kg द्रव्यमान का एक गुटका विराम अवस्था से शुरू होकर 5 m ऊर्ध्वाधर ऊँचाई वाले घर्षणरहित आनत तल पर नीचे फिसलता है। g = 10 m/s² मानते हुए, तल के निचले सिरे पर पहुँचने पर गुटके की चाल (m/s में) ज्ञात कीजिए।',
      explanation:
        'घर्षणरहित सतह पर यांत्रिक ऊर्जा संरक्षण से: ½mv² = mgh ⇒ v = √(2gh) = √(2 × 10 × 5) = √100 = 10 m/s।',
    },
    sourceAttribution: 'ClassTurn Open STEM Bank (CC-BY 4.0)',
    license: 'CC-BY 4.0',
  },
  {
    id: 'adv-nat-2',
    categoryId: 'gate',
    examId: 'multi-format-pro-cbt',
    examName: ADVANCED_FORMATS_TRACK.name,
    branch: 'Computer Science (GATE CS NAT)',
    subject: 'Algorithms & DS',
    topic: 'Binary Trees & Heaps',
    difficulty: 'Standard',
    difficultyTier: 'Medium',
    bloomsLevel: 'Apply',
    pyq: { askedPreviously: true, examTag: 'GATE CS (NAT)', year: 2023 },
    format: 'nat',
    question:
      'A full binary tree has 15 internal nodes (each internal node has strictly 2 children). What is the exact number of leaf nodes in this binary tree? (Enter an integer)',
    options: ['16', '15', '14', '31'],
    correctIndex: 0,
    numericalAnswer: { value: 16, tolerance: 0, unit: 'leaf nodes' },
    explanation:
      'In every non-empty full (strict) binary tree, the number of leaves L satisfies L = I + 1, where I is the number of internal nodes. Thus L = 15 + 1 = 16.',
    bilingualHi: {
      question:
        'एक पूर्ण बाइनरी ट्री (Full Binary Tree) में 15 आंतरिक नोड्स हैं (प्रत्येक के ठीक 2 चाइल्ड नोड हैं)। इस बाइनरी ट्री में लीफ नोड्स (Leaf Nodes) की सटीक संख्या क्या है? (पूर्णांक दर्ज करें)',
      explanation:
        'प्रत्येक पूर्ण बाइनरी ट्री में लीफ नोड्स की संख्या L = I + 1 होती है। अतः L = 15 + 1 = 16।',
    },
    sourceAttribution: 'ClassTurn Open GATE Bank (CC-BY 4.0)',
    license: 'CC-BY 4.0',
  },
  {
    id: 'adv-nat-3',
    categoryId: 'gate',
    examId: 'multi-format-pro-cbt',
    examName: ADVANCED_FORMATS_TRACK.name,
    branch: 'Mechanical Engineering (GATE ME NAT)',
    subject: 'Thermodynamics',
    topic: 'Carnot Cycle Efficiency',
    difficulty: 'Advanced',
    difficultyTier: 'Hard',
    bloomsLevel: 'Evaluate',
    pyq: { askedPreviously: true, examTag: 'GATE ME (NAT)', year: 2024 },
    format: 'nat',
    question:
      'A reversible Carnot heat engine operates between a hot reservoir at 900 K and a cold sink at 300 K, absorbing 600 kJ of heat per cycle. Calculate the net work output (in kJ) produced per cycle. (Use the Virtual GATE Calculator if needed)',
    questionMedia: {
      type: 'diagram',
      diagramId: 'sol-carnot-pv',
      alt: 'Carnot reversible P-V indicator diagram between 900 K and 300 K',
      caption: 'Figure: Carnot reversible heat engine indicator diagram (T_H = 900 K, T_L = 300 K).',
    },
    options: ['400', '200', '300', '450'],
    correctIndex: 0,
    numericalAnswer: { value: 400, tolerance: 0.5, unit: 'kJ' },
    explanation:
      'Carnot thermal efficiency η = 1 − (T_L / T_H) = 1 − (300 / 900) = 2/3 ≈ 66.67%. Therefore net work W_net = η × Q_H = (2/3) × 600 kJ = 400 kJ.',
    bilingualHi: {
      question:
        'एक उत्क्रमणीय कार्नोट ऊष्मा इंजन 900 K के गर्म स्रोत और 300 K के ठंडे सिंक के बीच कार्य करता है और प्रति चक्र 600 kJ ऊष्मा अवशोषित करता है। प्रति चक्र उत्पन्न कुल कार्य (kJ में) ज्ञात कीजिए।',
      explanation:
        'कार्नोट दक्षता η = 1 − (300/900) = 2/3। अतः शुद्ध कार्य W_net = (2/3) × 600 kJ = 400 kJ।',
    },
    sourceAttribution: 'ClassTurn Open Mechanical Engineering Bank (CC-BY 4.0)',
    license: 'CC-BY 4.0',
  },

  // ===================== 2. MSQ (MULTI-SELECT — GATE & JEE ADVANCED) =====================
  {
    id: 'adv-msq-1',
    categoryId: 'gate',
    examId: 'multi-format-pro-cbt',
    examName: ADVANCED_FORMATS_TRACK.name,
    branch: 'Computer Science (GATE CS MSQ)',
    subject: 'Operating Systems',
    topic: 'Deadlocks & Scheduling',
    difficulty: 'Advanced',
    difficultyTier: 'Hard',
    bloomsLevel: 'Evaluate',
    pyq: { askedPreviously: true, examTag: 'GATE CS (MSQ)', year: 2024 },
    format: 'msq',
    question:
      'Which of the following statements about Operating System deadlocks and CPU scheduling are TRUE? (Multiple options may be correct)',
    options: [
      'Circular wait is one of the four Coffman necessary conditions for deadlock.',
      'Round-Robin scheduling can cause indefinite starvation of CPU-bound processes.',
      'Banker’s algorithm performs deadlock avoidance by checking for safe states.',
      'A single-instance resource allocation graph with a cycle guarantees deadlock.',
    ],
    correctIndex: 0,
    correctIndices: [0, 2, 3],
    explanation:
      'Statements A, C, and D are TRUE. Statement B is FALSE because Round-Robin gives every ready process a bounded time quantum, preventing starvation.',
    optionExplanations: [
      'Correct: The four Coffman conditions are Mutual Exclusion, Hold & Wait, No Preemption, and Circular Wait.',
      'Incorrect: Round-Robin is starvation-free because every process in the ready queue receives CPU time within (n−1)q time units.',
      'Correct: Banker’s algorithm simulates resource allocation and grants a request only if the resulting state remains safe.',
      'Correct: When every resource type has exactly one instance, a cycle in the RAG is both necessary and sufficient for deadlock.',
    ],
    bilingualHi: {
      question:
        'ऑपरेटिंग सिस्टम डेडलॉक और CPU शेड्यूलिंग के बारे में निम्नलिखित में से कौन-से कथन सत्य हैं? (एक से अधिक विकल्प सही हो सकते हैं)',
      options: [
        'सर्कुलर वेट (Circular Wait) डेडलॉक के लिए चार कॉफमैन आवश्यक शर्तों में से एक है।',
        'राउंड-रॉबिन शेड्यूलिंग से CPU-बाउंड प्रक्रियाओं का अनिश्चित स्टार्वेशन हो सकता है।',
        'बैंकर का एल्गोरिथ्म सुरक्षित अवस्था (Safe State) की जाँच करके डेडलॉक से बचाव करता है।',
        'सिंगल-इंस्टेंस रिसोर्स एलोकेशन ग्राफ में चक्र (Cycle) डेडलॉक की गारंटी देता है।',
      ],
      explanation:
        'कथन A, C और D सत्य हैं। राउंड-रॉबिन शेड्यूलिंग में प्रत्येक प्रक्रिया को निश्चित समय-क्वांटम मिलता है, इसलिए स्टार्वेशन नहीं होता (B असत्य है)।',
    },
    sourceAttribution: 'ClassTurn Open CS Bank (CC-BY 4.0)',
    license: 'CC-BY 4.0',
  },
  {
    id: 'adv-msq-2',
    categoryId: 'engineering',
    examId: 'multi-format-pro-cbt',
    examName: ADVANCED_FORMATS_TRACK.name,
    branch: 'Engineering (JEE Advanced MSQ)',
    subject: 'Physics',
    topic: 'Electrostatics & Conductors',
    difficulty: 'Advanced',
    difficultyTier: 'Hard',
    bloomsLevel: 'Analyze',
    pyq: { askedPreviously: true, examTag: 'JEE Advanced Paper-2 (MSQ)', year: 2023 },
    format: 'msq',
    question:
      'An isolated solid metallic sphere of radius R carries a net positive charge +Q in electrostatic equilibrium. Which of the following statements are CORRECT? (Select all that apply)',
    options: [
      'The electric field strictly inside the metallic volume (r < R) is zero.',
      'The entire excess charge +Q resides strictly on the outer surface of the sphere.',
      'The electrostatic potential inside the sphere (r < R) is zero everywhere.',
      'The electric field just outside the surface is perpendicular to the surface.',
    ],
    correctIndex: 0,
    correctIndices: [0, 1, 3],
    explanation:
      'In electrostatic equilibrium, E = 0 inside a conductor (A), excess charge lies only on the outer surface (B), and the surface is an equipotential so E is normal to it (D). However, potential inside is constant and equal to kQ/R ≠ 0 (so C is false).',
    optionExplanations: [
      'Correct: Free electrons redistribute until the internal macroscopic electric field cancels to zero.',
      'Correct: By Gauss’s Law applied to any Gaussian sphere inside the conductor (E = 0 ⇒ q_enc = 0), all excess charge resides on the outer surface.',
      'Incorrect: Potential inside is uniform and equal to the surface potential V = kQ/R (non-zero for Q ≠ 0), NOT zero.',
      'Correct: Any tangential field component would cause surface currents, contradicting electrostatic equilibrium.',
    ],
    bilingualHi: {
      question:
        'त्रिज्या R के एक विलगित ठोस धात्विक गोले पर स्थिरवैद्युत संतुलन में शुद्ध धनात्मक आवेश +Q है। निम्नलिखित में से कौन-से कथन सही हैं? (सभी सही विकल्प चुनें)',
      options: [
        'धात्विक आयतन के भीतर (r < R) विद्युत क्षेत्र शून्य होता है।',
        'संपूर्ण अतिरिक्त आवेश +Q गोले की बाहरी सतह पर स्थित होता है।',
        'गोले के भीतर (r < R) हर बिंदु पर विद्युत विभव शून्य होता है।',
        'सतह के ठीक बाहर विद्युत क्षेत्र सतह के लंबवत होता है।',
      ],
      explanation:
        'A, B और D सही हैं। गोले के भीतर विभव शून्य नहीं बल्कि सतह के बराबर (V = kQ/R) नियत होता है, इसलिए C गलत है।',
    },
    sourceAttribution: 'OpenStax University Physics Adapted (CC-BY 4.0)',
    license: 'CC-BY 4.0',
  },
  {
    id: 'adv-msq-3',
    categoryId: 'civil-services',
    examId: 'multi-format-pro-cbt',
    examName: ADVANCED_FORMATS_TRACK.name,
    branch: 'Civil Services (UPSC Multi-Select)',
    subject: 'Indian Polity',
    topic: 'Constitutional Bodies',
    difficulty: 'Standard',
    difficultyTier: 'Medium',
    bloomsLevel: 'Analyze',
    pyq: { askedPreviously: true, examTag: 'UPSC CSE Prelims', year: 2023 },
    format: 'msq',
    question:
      'Which of the following are Constitutional Bodies explicitly established by Articles of the Constitution of India? (Select all that apply)',
    options: [
      'Election Commission of India (Article 324)',
      'NITI Aayog',
      'Finance Commission of India (Article 280)',
      'Comptroller and Auditor General of India (Article 148)',
    ],
    correctIndex: 0,
    correctIndices: [0, 2, 3],
    explanation:
      'Election Commission (Art. 324), Finance Commission (Art. 280), and CAG (Art. 148) are Constitutional Bodies. NITI Aayog is an executive (non-constitutional, non-statutory) body created by a Union Cabinet resolution in 2015.',
    optionExplanations: [
      'Correct: Article 324 establishes the independent Election Commission of India.',
      'Incorrect: NITI Aayog was formed via an executive resolution of the Government of India on 1 January 2015—it is neither constitutional nor statutory.',
      'Correct: Article 280 mandates the President to constitute a Finance Commission every five years.',
      'Correct: Article 148 provides for an independent Comptroller and Auditor General (CAG) of India.',
    ],
    bilingualHi: {
      question:
        'निम्नलिखित में से कौन-से भारत के संविधान के अनुच्छेदों द्वारा स्पष्ट रूप से स्थापित संवैधानिक निकाय हैं? (सभी सही विकल्प चुनें)',
      options: [
        'भारत निर्वाचन आयोग (अनुच्छेद 324)',
        'नीति आयोग (NITI Aayog)',
        'भारत का वित्त आयोग (अनुच्छेद 280)',
        'भारत के नियंत्रक एवं महालेखा परीक्षक — CAG (अनुच्छेद 148)',
      ],
      explanation:
        'निर्वाचन आयोग, वित्त आयोग और CAG संवैधानिक निकाय हैं। नीति आयोग एक गैर-संवैधानिक (कार्यकारी) निकाय है।',
    },
    sourceAttribution: 'Constitution of India Bare Act (CC0 1.0)',
    license: 'CC0 1.0 Public Domain',
  },

  // ===================== 3. LINKED PASSAGES & DATA INTERPRETATION CASELETS =====================
  {
    id: 'adv-passage-di-1',
    categoryId: 'management-law',
    examId: 'multi-format-pro-cbt',
    examName: ADVANCED_FORMATS_TRACK.name,
    branch: 'Management & Banking (CAT / IBPS Mains DI)',
    subject: 'Data Interpretation',
    topic: 'Tabular Revenue & Growth Analysis',
    difficulty: 'Standard',
    difficultyTier: 'Medium',
    bloomsLevel: 'Analyze',
    pyq: { askedPreviously: true, examTag: 'CAT / IBPS PO Mains DI', year: 2023 },
    format: 'passage',
    passage: {
      title: 'Data Caselet: Quarterly Solar Output Across 4 Indian Plants (in GWh)',
      body: 'Study the generation table below for four renewable solar parks across Q1–Q4 and answer the question.',
      tableHeaders: ['Solar Park', 'Q1 (GWh)', 'Q2 (GWh)', 'Q3 (GWh)', 'Q4 (GWh)'],
      tableRows: [
        ['Bhadla (RJ)', '120', '150', '130', '160'],
        ['Pavagada (KA)', '100', '125', '115', '140'],
        ['Kurnool (AP)', '80', '100', '90', '130'],
        ['Rewa (MP)', '60', '90', '85', '105'],
      ],
    },
    question:
      'Which solar park recorded the HIGHEST percentage increase in output from Q1 to Q4?',
    options: ['Bhadla (RJ)', 'Pavagada (KA)', 'Kurnool (AP)', 'Rewa (MP)'],
    correctIndex: 3,
    explanation:
      'Compute % growth from Q1 to Q4: Bhadla = (40/120) = 33.3%; Pavagada = (40/100) = 40.0%; Kurnool = (50/80) = 62.5%; Rewa = (45/60) = 75.0%. Rewa (MP) had the highest percentage growth at 75%.',
    optionExplanations: [
      'Incorrect: Bhadla rose from 120 to 160 GWh (+40/120 = +33.33%).',
      'Incorrect: Pavagada rose from 100 to 140 GWh (+40/100 = +40.0%).',
      'Incorrect: Kurnool rose from 80 to 130 GWh (+50/80 = +62.5%), second highest.',
      'Correct: Rewa rose from 60 to 105 GWh (+45/60 = +75.0%), the highest percentage jump.',
    ],
    bilingualHi: {
      question:
        'किस सोलर पार्क ने Q1 से Q4 तक उत्पादन में सबसे अधिक प्रतिशत वृद्धि दर्ज की?',
      passageBody: 'चार भारतीय सौर ऊर्जा पार्कों के तिमाही उत्पादन (GWh में) की तालिका का अध्ययन करें।',
      explanation:
        'प्रतिशत वृद्धि: भादला = 33.3%, पावागड़ा = 40%, कुरनूल = 62.5%, रीवा = (45/60)×100 = 75% (सर्वाधिक)।',
    },
    sourceAttribution: 'ClassTurn Open Quantitative DI Bank (CC-BY 4.0)',
    license: 'CC-BY 4.0',
  },
  {
    id: 'adv-passage-di-2',
    categoryId: 'management-law',
    examId: 'multi-format-pro-cbt',
    examName: ADVANCED_FORMATS_TRACK.name,
    branch: 'Management & Banking (CAT / IBPS Mains DI)',
    subject: 'Data Interpretation',
    topic: 'Tabular Share & Ratio Analysis',
    difficulty: 'Standard',
    difficultyTier: 'Medium',
    bloomsLevel: 'Apply',
    pyq: { askedPreviously: true, examTag: 'CAT / SBI PO Mains DI', year: 2023 },
    format: 'passage',
    passage: {
      title: 'Data Caselet: Quarterly Solar Output Across 4 Indian Plants (in GWh)',
      body: 'Refer to the same quarterly solar output table for Q1–Q4 across all four parks.',
      tableHeaders: ['Solar Park', 'Q1 (GWh)', 'Q2 (GWh)', 'Q3 (GWh)', 'Q4 (GWh)'],
      tableRows: [
        ['Bhadla (RJ)', '120', '150', '130', '160'],
        ['Pavagada (KA)', '100', '125', '115', '140'],
        ['Kurnool (AP)', '80', '100', '90', '130'],
        ['Rewa (MP)', '60', '90', '85', '105'],
      ],
    },
    question:
      'What is the ratio of total combined output of all four solar parks in Q1 to their combined output in Q4?',
    options: ['24 : 35', '72 : 107', '36 : 53', '12 : 19'],
    correctIndex: 1,
    explanation:
      'Q1 total = 120 + 100 + 80 + 60 = 360 GWh. Q4 total = 160 + 140 + 130 + 105 = 535 GWh. Ratio = 360 : 535. Dividing both by 5 gives 72 : 107 (107 is prime, so fully reduced).',
    optionExplanations: [
      'Incorrect: 24 : 35 would require Q4 total to be 525 GWh, not 535 GWh.',
      'Correct: 360 / 5 = 72 and 535 / 5 = 107; since 107 is prime, 72 : 107 is in simplest form.',
      'Incorrect: 36 : 53 corresponds to 360 : 530, omitting 5 GWh from Rewa’s 105.',
      'Incorrect: 12 : 19 corresponds to 360 : 570.',
    ],
    bilingualHi: {
      question: 'Q1 में सभी चार सोलर पार्कों के कुल उत्पादन का Q4 के कुल उत्पादन से अनुपात क्या है?',
      explanation: 'Q1 कुल = 360 GWh, Q4 कुल = 535 GWh। 5 से भाग देने पर अनुपात = 72 : 107।',
    },
    sourceAttribution: 'ClassTurn Open Quantitative DI Bank (CC-BY 4.0)',
    license: 'CC-BY 4.0',
  },
  {
    id: 'adv-passage-clat-1',
    categoryId: 'management-law',
    examId: 'multi-format-pro-cbt',
    examName: ADVANCED_FORMATS_TRACK.name,
    branch: 'Law Entrance (CLAT UG Passage)',
    subject: 'Legal Reasoning',
    topic: 'Contract Law — Invitation to Treat vs Offer',
    difficulty: 'Standard',
    difficultyTier: 'Medium',
    bloomsLevel: 'Evaluate',
    pyq: { askedPreviously: true, examTag: 'CLAT UG Legal Reasoning', year: 2024 },
    format: 'passage',
    passage: {
      title: 'Legal Principle Passage: Offer vs. Invitation to Offer (Indian Contract Act, 1872)',
      body: 'Under the Indian Contract Act, 1872, a valid contract requires a definite proposal (offer) and its unconditional acceptance. However, courts distinguish between an "offer" and an "invitation to offer" (invitation to treat). Displaying goods with price tags on a shop shelf, publishing a catalog, or issuing a tender notice is merely an invitation to customers to make an offer. The customer makes the offer by presenting the item at the billing counter, and the contract is formed only when the shopkeeper accepts payment.',
    },
    question:
      'Aarav picks up a laptop displayed at a retail store with a misprinted shelf tag of ₹9,999 instead of ₹59,999 and demands to buy it at ₹9,999 at the billing counter. The cashier refuses. Based strictly on the passage, can Aarav sue for breach of contract?',
    options: [
      'Yes, because picking the laptop off the shelf constituted valid acceptance of the store’s offer.',
      'No, because the price tag on the shelf was only an invitation to offer, and the store declined Aarav’s offer at billing.',
      'Yes, because under consumer law every printed price tag is automatically a binding contract.',
      'No, only because laptops are exempt from the Indian Contract Act, 1872.',
    ],
    correctIndex: 1,
    explanation:
      'Applying the passage principle directly: a shelf price tag is an invitation to offer, not an offer. Aarav made an offer at the counter, and the cashier had the legal right to reject it, so no contract was ever formed.',
    optionExplanations: [
      'Incorrect: Picking goods from a shelf does not constitute acceptance; it prepares the customer to make an offer at billing.',
      'Correct: Directly mirrors the classic Pharmaceutical Society v. Boots Cash Chemists principle stated in the passage.',
      'Incorrect: Goes outside the legal principle in the passage and contradicts invitation-to-treat doctrine.',
      'Incorrect: Laptops are movable goods fully governed by contract principles; no such exemption exists.',
    ],
    bilingualHi: {
      question:
        'आरव एक रिटेल स्टोर में शेल्फ पर ₹59,999 के बजाय गलती से ₹9,999 टैग लगा लैपटॉप उठाता है और बिलिंग काउंटर पर ₹9,999 में खरीदने की माँग करता है। कैशियर मना कर देता है। गद्यांश के अनुसार, क्या आरव अनुबंध भंग (Breach of Contract) का मुकदमा कर सकता है?',
      explanation:
        'शेल्फ पर कीमत का टैग केवल "प्रस्ताव का निमंत्रण" (Invitation to Offer) है। बिलिंग काउंटर पर दुकानदार द्वारा स्वीकृति न मिलने से कोई अनुबंध नहीं बना।',
    },
    sourceAttribution: 'ClassTurn Open Legal Reasoning Bank (CC-BY 4.0)',
    license: 'CC-BY 4.0',
  },
  {
    id: 'adv-passage-csat-1',
    categoryId: 'civil-services',
    examId: 'multi-format-pro-cbt',
    examName: ADVANCED_FORMATS_TRACK.name,
    branch: 'Civil Services (UPSC CSAT Passage)',
    subject: 'CSAT Comprehension',
    topic: 'Logical Inference',
    difficulty: 'Advanced',
    difficultyTier: 'Hard',
    bloomsLevel: 'Evaluate',
    pyq: { askedPreviously: true, examTag: 'UPSC CSE CSAT Paper-II', year: 2024 },
    format: 'passage',
    passage: {
      title: 'UPSC CSAT Reading Passage: Groundwater & Crop Diversification',
      body: 'Subsidized agricultural electricity combined with assured procurement of water-intensive paddy has accelerated groundwater depletion across north-western India. While drip irrigation improves field-level water efficiency, studies show farmers often expand cultivated acreage using the saved water, leaving net aquifer extraction largely unchanged unless crop choices and procurement incentives are simultaneously aligned with local agro-climatic water budgets.',
    },
    question:
      'Which of the following is the MOST logical and rational inference that can be drawn from the passage above?',
    options: [
      'Drip irrigation technology is completely ineffective and should be discontinued across India.',
      'Technological water-efficiency measures alone may fail to restore aquifers without reforming economic and crop incentives.',
      'All agricultural electricity subsidies should be abolished immediately in every Indian state.',
      'North-western India receives zero annual monsoon rainfall.',
    ],
    correctIndex: 1,
    explanation:
      'The passage highlights the rebound effect (Jevons paradox): field-level efficiency via drip irrigation does not reduce net extraction unless crop choices and procurement incentives align with local water budgets.',
    optionExplanations: [
      'Incorrect: Too extreme—the passage states drip irrigation improves field-level efficiency, not that it is completely ineffective.',
      'Correct: Accurately captures the central inference linking technological efficiency with aligned economic/crop incentives.',
      'Incorrect: Extreme policy prescription not claimed by the passage.',
      'Incorrect: Factually unsupported by the passage text.',
    ],
    bilingualHi: {
      question: 'उपरोक्त गद्यांश से निम्नलिखित में से कौन-सा सबसे तार्किक और विवेकसंगत निष्कर्ष निकाला जा सकता है?',
      explanation:
        'गद्यांश बताता है कि केवल ड्रिप सिंचाई जैसी तकनीकी दक्षता पर्याप्त नहीं है जब तक फसल चयन और आर्थिक प्रोत्साहन स्थानीय जल बजट के अनुरूप न हों।',
    },
    sourceAttribution: 'ClassTurn Open UPSC CSAT Bank (CC-BY 4.0)',
    license: 'CC-BY 4.0',
  },

  // ===================== 4. ASSERTION–REASON & MATCH-THE-FOLLOWING (NEET / UPSC / CUET) =====================
  {
    id: 'adv-ar-1',
    categoryId: 'medical',
    examId: 'multi-format-pro-cbt',
    examName: ADVANCED_FORMATS_TRACK.name,
    branch: 'Medical UG (NEET Assertion–Reason)',
    subject: 'Biology',
    topic: 'Human Physiology — Breathing & Exchange',
    difficulty: 'Standard',
    difficultyTier: 'Medium',
    bloomsLevel: 'Analyze',
    pyq: { askedPreviously: true, examTag: 'NEET UG', year: 2023 },
    format: 'assertion-reason',
    assertionReason: {
      assertion:
        'In the alveoli of human lungs, conditions strongly favor the formation of oxyhaemoglobin (HbO₂).',
      reason:
        'Alveoli have high pO₂, low pCO₂, lesser H⁺ concentration (higher pH), and lower temperature compared to metabolically active tissues.',
    },
    question: 'Choose the most appropriate option regarding Assertion (A) and Reason (R):',
    options: [
      'Both (A) and (R) are true, and (R) is the correct explanation of (A).',
      'Both (A) and (R) are true, but (R) is NOT the correct explanation of (A).',
      '(A) is true, but (R) is false.',
      '(A) is false, but (R) is true.',
    ],
    correctIndex: 0,
    explanation:
      'High pO₂, low pCO₂, low H⁺, and lower temperature in pulmonary alveoli shift the oxygen-haemoglobin dissociation curve to the left, directly causing O₂ binding to form oxyhaemoglobin.',
    optionExplanations: [
      'Correct: Both statements are NCERT-exact, and the four alveolar physicochemical factors directly explain oxyhaemoglobin formation.',
      'Incorrect: Reason (R) is not merely an independent fact—it is the exact physiological mechanism driving (A).',
      'Incorrect: Reason (R) accurately lists all four alveolar conditions.',
      'Incorrect: Assertion (A) is true; alveoli are the primary site of oxyhaemoglobin loading.',
    ],
    bilingualHi: {
      question: 'अभिकथन (A) और कारण (R) के संबंध में सबसे उपयुक्त विकल्प चुनें:',
      options: [
        '(A) और (R) दोनों सत्य हैं, और (R), (A) की सही व्याख्या है।',
        '(A) और (R) दोनों सत्य हैं, लेकिन (R), (A) की सही व्याख्या नहीं है।',
        '(A) सत्य है, लेकिन (R) असत्य है।',
        '(A) असत्य है, लेकिन (R) सत्य है।',
      ],
      explanation:
        'फेफड़ों की कूपिकाओं (Alveoli) में उच्च pO₂, कम pCO₂, कम H⁺ और कम तापमान सीधे ऑक्सीहीमोग्लोबिन निर्माण को बढ़ावा देते हैं।',
    },
    sourceAttribution: 'OpenStax Anatomy & Physiology / NCERT Aligned (CC-BY 4.0)',
    license: 'CC-BY 4.0',
  },
  {
    id: 'adv-ar-2',
    categoryId: 'commerce-teaching',
    examId: 'multi-format-pro-cbt',
    examName: ADVANCED_FORMATS_TRACK.name,
    branch: 'CUET / CA Economics (Assertion–Reason)',
    subject: 'Business Economics',
    topic: 'Price Elasticity & Total Revenue',
    difficulty: 'Advanced',
    difficultyTier: 'Hard',
    bloomsLevel: 'Evaluate',
    pyq: { askedPreviously: true, examTag: 'CUET UG Economics', year: 2024 },
    format: 'assertion-reason',
    assertionReason: {
      assertion:
        'When demand for a commodity is price-inelastic (|Ed| < 1), a small increase in price leads to an increase in the seller’s total revenue.',
      reason:
        'When |Ed| < 1, the percentage drop in quantity demanded is smaller than the percentage increase in price.',
    },
    question: 'Evaluate Assertion (A) and Reason (R) and select the correct option:',
    options: [
      'Both (A) and (R) are true, and (R) is the correct explanation of (A).',
      'Both (A) and (R) are true, but (R) is NOT the correct explanation of (A).',
      '(A) is true, but (R) is false.',
      'Both (A) and (R) are false.',
    ],
    correctIndex: 0,
    explanation:
      'Total Revenue TR = P × Q. Because |%ΔQ| < |%ΔP| under inelastic demand, the gain from higher price outweighs the loss from slightly lower volume, increasing TR.',
    optionExplanations: [
      'Correct: Directly expresses the Total Outlay / Expenditure relationship for inelastic demand.',
      'Incorrect: (R) directly proves mathematically why TR = P × Q increases in (A).',
      'Incorrect: (R) is the exact definition of |Ed| = |%ΔQ / %ΔP| < 1.',
      'Incorrect: Both statements are fundamental microeconomic truths.',
    ],
    bilingualHi: {
      question: 'अभिकथन (A) और कारण (R) का मूल्यांकन करें और सही विकल्प चुनें:',
      options: [
        '(A) और (R) दोनों सत्य हैं, और (R), (A) की सही व्याख्या है।',
        '(A) और (R) दोनों सत्य हैं, लेकिन (R), (A) की सही व्याख्या नहीं है।',
        '(A) सत्य है, लेकिन (R) असत्य है।',
        '(A) और (R) दोनों असत्य हैं।',
      ],
      explanation:
        'बेलोचदार माँग (|Ed| < 1) में कीमत बढ़ने की तुलना में मात्रा में गिरावट कम होती है, जिससे कुल राजस्व (TR = P × Q) बढ़ता है।',
    },
    sourceAttribution: 'OpenStax Principles of Economics (CC-BY 4.0)',
    license: 'CC-BY 4.0',
  },
  {
    id: 'adv-match-1',
    categoryId: 'civil-services',
    examId: 'multi-format-pro-cbt',
    examName: ADVANCED_FORMATS_TRACK.name,
    branch: 'Civil Services (UPSC Match-the-Following)',
    subject: 'Indian Polity',
    topic: 'Constitutional Writs (Article 32)',
    difficulty: 'Standard',
    difficultyTier: 'Medium',
    bloomsLevel: 'Understand',
    pyq: { askedPreviously: true, examTag: 'UPSC CSE / State PSC', year: 2022 },
    format: 'match',
    matchPairs: {
      leftTitle: 'List I (Constitutional Writ)',
      rightTitle: 'List II (Literal Meaning / Purpose)',
      leftItems: [
        '1. Habeas Corpus',
        '2. Mandamus',
        '3. Quo Warranto',
        '4. Certiorari',
      ],
      rightItems: [
        'a. "We command" a public official to perform legal duty',
        'b. "To have the body of" (against unlawful detention)',
        'c. "To be certified / quash" an excess-jurisdiction order',
        'd. "By what authority" one holds a public office',
      ],
    },
    question: 'Match List I with List II and select the correct code:',
    options: [
      '1-b, 2-a, 3-d, 4-c',
      '1-a, 2-b, 3-c, 4-d',
      '1-b, 2-d, 3-a, 4-c',
      '1-c, 2-a, 3-d, 4-b',
    ],
    correctIndex: 0,
    explanation:
      'Habeas Corpus = "to have the body of" (1-b); Mandamus = "we command" (2-a); Quo Warranto = "by what authority" (3-d); Certiorari = "to be certified / quash lower tribunal order" (4-c).',
    optionExplanations: [
      'Correct: All four writs under Articles 32 & 226 match their exact Latin legal meanings.',
      'Incorrect: Swaps Habeas Corpus with Mandamus and Quo Warranto with Certiorari.',
      'Incorrect: Swaps Mandamus (we command) and Quo Warranto (by what authority).',
      'Incorrect: Swaps Habeas Corpus with Certiorari.',
    ],
    bilingualHi: {
      question: 'सूची I को सूची II से सुमेलित कीजिए और सही कूट चुनिए:',
      explanation:
        'बंदी प्रत्यक्षीकरण (1-b), परमादेश (2-a), अधिकार पृच्छा (3-d), और उत्प्रेषण (4-c) सही सुमेलन है।',
    },
    sourceAttribution: 'Constitution of India Bare Act (CC0 1.0)',
    license: 'CC0 1.0 Public Domain',
  },
  {
    id: 'adv-match-2',
    categoryId: 'school-foundation',
    examId: 'multi-format-pro-cbt',
    examName: ADVANCED_FORMATS_TRACK.name,
    branch: 'School & Science (NCERT Match-the-Following)',
    subject: 'Chemistry',
    topic: 'Acids, Bases & Industrial Compounds',
    difficulty: 'Foundation',
    difficultyTier: 'Easy',
    bloomsLevel: 'Remember',
    pyq: { askedPreviously: true, examTag: 'CBSE Class 10 / SSC CGL', year: 2024 },
    format: 'match',
    matchPairs: {
      leftTitle: 'List I (Common Name)',
      rightTitle: 'List II (Chemical Formula)',
      leftItems: [
        '1. Baking Soda',
        '2. Washing Soda',
        '3. Bleaching Powder',
        '4. Plaster of Paris',
      ],
      rightItems: [
        'a. CaOCl₂',
        'b. NaHCO₃',
        'c. CaSO₄·½H₂O',
        'd. Na₂CO₃·10H₂O',
      ],
    },
    question: 'Match the common chemical names in List I with their correct formulas in List II:',
    options: [
      '1-b, 2-d, 3-a, 4-c',
      '1-d, 2-b, 3-a, 4-c',
      '1-b, 2-a, 3-d, 4-c',
      '1-b, 2-d, 3-c, 4-a',
    ],
    correctIndex: 0,
    explanation:
      'Baking Soda is Sodium Hydrogen Carbonate (NaHCO₃, 1-b); Washing Soda is Na₂CO₃·10H₂O (2-d); Bleaching Powder is CaOCl₂ (3-a); Plaster of Paris is Calcium Sulphate Hemihydrate CaSO₄·½H₂O (4-c).',
    optionExplanations: [
      'Correct: Every compound matches its exact NCERT chemical formula.',
      'Incorrect: Swaps Baking Soda (NaHCO₃) and Washing Soda (Na₂CO₃·10H₂O).',
      'Incorrect: Incorrectly pairs Washing Soda with CaOCl₂.',
      'Incorrect: Swaps Bleaching Powder (CaOCl₂) and Plaster of Paris (CaSO₄·½H₂O).',
    ],
    bilingualHi: {
      question: 'सूची I के सामान्य रासायनिक नामों को सूची II के सही सूत्रों से सुमेलित कीजिए:',
      explanation:
        'बेकिंग सोडा = NaHCO₃ (1-b), धोने का सोडा = Na₂CO₃·10H₂O (2-d), विरंजक चूर्ण = CaOCl₂ (3-a), प्लास्टर ऑफ पेरिस = CaSO₄·½H₂O (4-c)।',
    },
    sourceAttribution: 'OpenStax Chemistry / NCERT Aligned (CC-BY 4.0)',
    license: 'CC-BY 4.0',
  },

  // ===================== 5. CAMPUS PLACEMENT CODING & CURRENT AFFAIRS =====================
  {
    id: 'adv-placement-1',
    categoryId: 'gate',
    examId: 'multi-format-pro-cbt',
    examName: ADVANCED_FORMATS_TRACK.name,
    branch: 'Campus Placements (TCS NQT / Coding Aptitude)',
    subject: 'Coding & Algorithms',
    topic: 'Pseudocode & Loop Complexity',
    difficulty: 'Standard',
    difficultyTier: 'Medium',
    bloomsLevel: 'Analyze',
    pyq: { askedPreviously: true, examTag: 'TCS NQT / GATE CS', year: 2024 },
    format: 'passage',
    passage: {
      title: 'Code Tracing Snippet (Campus Placement Technical Round)',
      body: 'int sum = 0;\nfor (int i = 1; i <= n; i = i * 2) {\n    sum = sum + i;\n}\nprint(sum);',
    },
    question:
      'For n = 16, what is the exact output printed AND what is the asymptotic time complexity of this loop in terms of n?',
    options: [
      'Output: 31, Time Complexity: O(log n)',
      'Output: 16, Time Complexity: O(n)',
      'Output: 32, Time Complexity: O(log n)',
      'Output: 15, Time Complexity: O(√n)',
    ],
    correctIndex: 0,
    explanation:
      'The variable i doubles each iteration: 1, 2, 4, 8, 16 (5 iterations, since i ≤ 16). Sum = 1 + 2 + 4 + 8 + 16 = 31. Because i grows geometrically (2^k ≤ n), the loop executes ⌊log₂ n⌋ + 1 times ⇒ O(log n).',
    optionExplanations: [
      'Correct: i takes values 1, 2, 4, 8, 16 summing to 2⁵ − 1 = 31 in Θ(log n) steps.',
      'Incorrect: i doubles rather than incrementing by 1, so complexity is logarithmic, not O(n).',
      'Incorrect: 1 + 2 + 4 + 8 + 16 equals 31, not 32 (common off-by-one trap).',
      'Incorrect: Stops early at i = 8; misses the i = 16 iteration allowed by i <= 16.',
    ],
    bilingualHi: {
      question:
        'n = 16 के लिए, ऊपर दिए गए कोड का सटीक आउटपुट क्या होगा और इसकी टाइम कॉम्प्लेक्सिटी क्या है?',
      explanation:
        'i के मान 1, 2, 4, 8, 16 होंगे। कुल योग = 31 और प्रत्येक चरण में i दोगुना होने के कारण समय जटिलता O(log n) है।',
    },
    sourceAttribution: 'ClassTurn Open CS Placement Bank (CC-BY 4.0)',
    license: 'CC-BY 4.0',
  },
  {
    id: 'adv-placement-2',
    categoryId: 'gate',
    examId: 'multi-format-pro-cbt',
    examName: ADVANCED_FORMATS_TRACK.name,
    branch: 'Campus Placements (TCS NQT / Tech Interviews)',
    subject: 'Coding & Algorithms',
    topic: 'SQL Joins & Aggregation',
    difficulty: 'Standard',
    difficultyTier: 'Medium',
    bloomsLevel: 'Apply',
    pyq: { askedPreviously: true, examTag: 'Infosys / GATE CS DBMS', year: 2024 },
    format: 'mcq',
    question:
      'In SQL, which clause is specifically used to filter grouped aggregate results (such as COUNT(*) > 5) AFTER a GROUP BY operation has been performed?',
    options: ['WHERE', 'HAVING', 'ORDER BY', 'DISTINCT'],
    correctIndex: 1,
    explanation:
      'WHERE filters individual rows BEFORE grouping, whereas HAVING filters groups AFTER GROUP BY aggregation using aggregate functions like COUNT, SUM, or AVG.',
    optionExplanations: [
      'Incorrect: WHERE runs before GROUP BY and cannot reference aggregate functions directly.',
      'Correct: HAVING is evaluated after GROUP BY specifically to filter grouped aggregate rows.',
      'Incorrect: ORDER BY only sorts the final result set; it does not filter rows.',
      'Incorrect: DISTINCT removes duplicate rows from the SELECT projection.',
    ],
    bilingualHi: {
      question:
        'SQL में, GROUP BY के बाद समूहीकृत परिणामों (जैसे COUNT(*) > 5) को फ़िल्टर करने के लिए किस क्लॉज़ का उपयोग किया जाता है?',
      options: ['WHERE', 'HAVING', 'ORDER BY', 'DISTINCT'],
      explanation:
        'WHERE समूहीकरण से पहले पंक्तियों को फ़िल्टर करता है, जबकि HAVING का उपयोग GROUP BY के बाद एग्रीगेट परिणामों को फ़िल्टर करने के लिए होता है।',
    },
    sourceAttribution: 'ClassTurn Open DBMS & Placement Bank (CC-BY 4.0)',
    license: 'CC-BY 4.0',
  },
  {
    id: 'adv-ca-1',
    categoryId: 'banking',
    examId: 'multi-format-pro-cbt',
    examName: ADVANCED_FORMATS_TRACK.name,
    branch: 'Banking & Current Affairs (RBI / SSC / UPSC)',
    subject: 'Current Affairs & Digital Public Infrastructure',
    topic: 'NPCI & Payment Systems',
    difficulty: 'Foundation',
    difficultyTier: 'Easy',
    bloomsLevel: 'Understand',
    pyq: { askedPreviously: true, examTag: 'IBPS PO / SBI PO GA', year: 2024 },
    format: 'mcq',
    question:
      'India’s Unified Payments Interface (UPI), RuPay, and National Electronic Toll Collection (FASTag) are all operated by which umbrella organization promoted by RBI and IBA?',
    options: [
      'SEBI (Securities and Exchange Board of India)',
      'NPCI (National Payments Corporation of India)',
      'SIDBI (Small Industries Development Bank of India)',
      'NABARD (National Bank for Agriculture and Rural Development)',
    ],
    correctIndex: 1,
    explanation:
      'NPCI (established in 2008 as a not-for-profit Section 8 company under RBI & Indian Banks’ Association) operates UPI, IMPS, RuPay, AePS, BBPS, and NETC FASTag.',
    optionExplanations: [
      'Incorrect: SEBI regulates capital and securities markets in India, not retail payment rails.',
      'Correct: NPCI is the umbrella retail payments and settlement infrastructure operator in India.',
      'Incorrect: SIDBI is the principal development financial institution for MSMEs.',
      'Incorrect: NABARD is the apex institution for agriculture and rural development credit.',
    ],
    bilingualHi: {
      question:
        'भारत का UPI, RuPay और FASTag (NETC) किस मुख्य संगठन द्वारा संचालित किए जाते हैं जिसे RBI और IBA द्वारा प्रवर्तित किया गया है?',
      options: ['SEBI', 'NPCI (भारतीय राष्ट्रीय भुगतान निगम)', 'SIDBI', 'NABARD'],
      explanation:
        'NPCI भारत में खुदरा भुगतान प्रणालियों (UPI, IMPS, RuPay, FASTag) का संचालन करने वाला प्रमुख संगठन है।',
    },
    sourceAttribution: 'RBI / NPCI Public Institutional Fact Bank (CC0 1.0)',
    license: 'CC0 1.0 Public Domain',
  },
  {
    id: 'adv-ca-2',
    categoryId: 'ssc-railways',
    examId: 'multi-format-pro-cbt',
    examName: ADVANCED_FORMATS_TRACK.name,
    branch: 'SSC & Railways (Bilingual GK & Speed Quant)',
    subject: 'Quantitative Aptitude',
    topic: 'Time, Speed & Average Speed',
    difficulty: 'Standard',
    difficultyTier: 'Medium',
    bloomsLevel: 'Apply',
    pyq: { askedPreviously: true, examTag: 'SSC CGL Tier-1', year: 2024 },
    format: 'mcq',
    question:
      'A Vande Bharat train travels from Station A to Station B at a constant speed of 60 km/h and returns along the exact same route from B to A at 90 km/h. What is its average speed for the entire round trip?',
    options: ['75 km/h', '72 km/h', '70 km/h', '78 km/h'],
    correctIndex: 1,
    explanation:
      'When equal distances are covered at speeds x and y, Average Speed = 2xy / (x + y) = (2 × 60 × 90) / (60 + 90) = 10800 / 150 = 72 km/h.',
    optionExplanations: [
      'Incorrect: 75 km/h is the arithmetic mean (60+90)/2—classic SSC trap! Equal distance requires the harmonic mean.',
      'Correct: Harmonic mean 2(60)(90)/(60+90) = 72 km/h.',
      'Incorrect: Underestimates the harmonic mean.',
      'Incorrect: Average speed over equal distances is always strictly less than the arithmetic mean 75 km/h.',
    ],
    bilingualHi: {
      question:
        'एक वंदे भारत ट्रेन स्टेशन A से स्टेशन B तक 60 km/h की समान चाल से जाती है और उसी मार्ग से 90 km/h की चाल से वापस लौटती है। पूरी यात्रा की औसत चाल क्या है?',
      options: ['75 km/h', '72 km/h', '70 km/h', '78 km/h'],
      explanation:
        'समान दूरी के लिए औसत चाल = 2xy / (x + y) = (2 × 60 × 90) / 150 = 72 km/h।',
    },
    sourceAttribution: 'ClassTurn Open Quant Bank (CC-BY 4.0)',
    license: 'CC-BY 4.0',
  },
];

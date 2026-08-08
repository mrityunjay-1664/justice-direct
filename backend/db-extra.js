// Extra entries for the previously-empty categories.
// Single source of truth: used by db.js (fresh installs) and backfill-extra.js (existing DB).
// Shape mirrors db.js E(...): cat, slug, title {en,hi,hinglish}, plain {en,hi},
//   article {en,hi}, section {en,hi}, procedure [{en,hi}], documents [en strings],
//   authority {en,hi}, timeline, keywords (comma string), popular (0/1)

export const EXTRA_ENTRIES = [
  // ── FAMILY ──
  {
    cat: "family", slug: "divorce", popular: 1,
    title: { en: "Divorce", hi: "तलाक़", hinglish: "Talaak" },
    plain: { en: "Ending a marriage legally — grounds, procedure, and how to file.", hi: "विवाह को कानूनी रूप से समाप्त करना — आधार, प्रक्रिया और फाइल कैसे करें।" },
    article: { en: "Article 21 — right to live with dignity.", hi: "अनुच्छेद 21 — गरिमा के साथ जीने का अधिकार।" },
    section: { en: "Hindu Marriage Act 1955; Special Marriage Act 1954; personal laws for other communities.", hi: "हिंदू विवाह अधिनियम 1955; विशेष विवाह अधिनियम 1954; अन्य समुदायों के व्यक्तिगत कानून।" },
    procedure: [
      { en: "Grounds: cruelty, desertion, or mutual consent (living apart 1 year+).", hi: "आधार: क्रूरता, परित्याग, या आपसी सहमति (1 वर्ष+ अलग रहना)।" },
      { en: "File a divorce petition in the Family Court of your district.", hi: "अपने जिले की फैमिली कोर्ट में तलाक की याचिका दायर करें।" },
      { en: "Mutual consent: first motion → 6-month cooling period → final decree.", hi: "आपसी सहमति: प्रथम आवेदन → 6 माह की शांत अवधि → अंतिम डिक्री।" },
    ],
    documents: ["Wedding certificate / invitation", "ID proof of both", "Proof of cruelty / desertion if any", "Salary / income proof if alimony asked"],
    authority: { en: "Family Court of the district.", hi: "जिले की फैमिली कोर्ट।" },
    timeline: "Mutual consent 6–12 months; contested 1–3 years",
    keywords: "divorce, talaak, mutual consent, alimony, family court, shaadi, separation",
  },
  {
    cat: "family", slug: "child-custody", popular: 0,
    title: { en: "Child Custody / Visiting Rights", hi: "बच्चे की कस्टडी / मुलाकात", hinglish: "Bache Ki Custody / Mulaqat" },
    plain: { en: "Where the child lives after separation, and the other parent's visiting rights.", hi: "अलगाव के बाद बच्चा किसके साथ रहेगा और दूसरे माता-पिता के मिलने के अधिकार।" },
    article: { en: "Article 21 — child's welfare is the top priority.", hi: "अनुच्छेद 21 — बच्चे का हित सबसे पहले।" },
    section: { en: "Hindu Minority & Guardianship Act 1956; Guardians and Wards Act 1890.", hi: "हिंदू अलपवयस्कता व संरक्षकता अधिनियम 1956; अभिभावक और वार्ड अधिनियम 1890।" },
    procedure: [
      { en: "File a custody petition in the Family Court.", hi: "फैमिली कोर्ट में कस्टडी की याचिका दायर करें।" },
      { en: "Show you care for the child — school, medical, routine, stability.", hi: "बच्चे की देखभाल के प्रमाण रखें — स्कूल, चिकित्सा, दिनचर्या।" },
      { en: "The other parent usually gets regular visiting (mulaqat) rights.", hi: "आम तौर पर दूसरे माता-पिता को मुलाकात का अधिकार मिलता है।" },
    ],
    documents: ["Birth certificate of child", "School records", "Both parents' ID", "Proof of upbringing"],
    authority: { en: "Family Court / guardianship court.", hi: "फैमिली कोर्ट।" },
    timeline: "Interim order in weeks; final in months",
    keywords: "custody, child, bachcha, visiting, mulaqat, guardian, maa, pita",
  },

  // ── CRIMINAL ──
  {
    cat: "criminal", slug: "first-information-report", popular: 1,
    title: { en: "Registering an FIR", hi: "FIR दर्ज कराना", hinglish: "FIR Kaise Kare" },
    plain: { en: "A written report of a crime to the police — the starting point of a criminal case.", hi: "अपराध की लिखित सूचना पुलिस को — आपराधिक मामले की शुरुआत।" },
    article: { en: "Right to an FIR for a cognizable offence is mandatory and cannot be refused.", hi: "संज्ञेय अपराध की FIR दर्ज कराना अधिकार है — मना नहीं किया जा सकता।" },
    section: { en: "Bharatiya Nagarik Suraksha Sanhita (BNSS) — mandatory recording of information for cognizable offences.", hi: "भारतीय नागरिक सुरक्षा संहिता (BNSS) — संज्ञेय अपराध की सूचना दर्ज करना अनिवार्य।" },
    procedure: [
      { en: "Go to the nearest police station where the offence happened.", hi: "घटना वाले नजदीकी थाने में जाएं।" },
      { en: "Tell the officer the whole incident — they must write it down and read it to you.", hi: "पूरी घटना बताएं — अधिकारी को लिखना और पढ़कर सुनाना है।" },
      { en: "Sign the FIR and get a free copy — note the FIR number.", hi: "FIR पर हस्ताक्षर करें, निःशुल्क प्रति और FIR नंबर लें।" },
      { en: "Refused? See 'Police Refusing FIR' guide under Police Rights.", hi: "मना करें तो 'Police Refusing FIR' गाइड देखें।" },
    ],
    documents: ["Written statement of incident", "ID proof", "Name of accused if known", "Witness names / evidence"],
    authority: { en: "Police station → SP/Commissioner → Magistrate (on refusal).", hi: "थाना → पुलिस अधीक्षक/आयुक्त → मजिस्ट्रेट।" },
    timeline: "FIR on the spot; case in months",
    keywords: "FIR, police, crime, report, complaint, filing FIR, report karna",
  },
  {
    cat: "criminal", slug: "getting-bail", popular: 0,
    title: { en: "Getting Bail", hi: "ज़मानत पाना", hinglish: "Zamnaat / Bail" },
    plain: { en: "Temporary release of an arrested person on a bond promising to appear in court.", hi: "गिरफ्तार व्यक्ति की अदालत में उपस्थिति के वचन पर अस्थायी रिहाई।" },
    article: { en: "Article 21 & 22 — personal liberty and fair process.", hi: "अनुच्छेद 21 व 22 — व्यक्तिगत स्वतंत्रता।" },
    section: { en: "BNSS bail provisions; anticipatory bail where one fears arrest.", hi: "भारतीय नागरिक सुरक्षा संहिता — ज़मानत प्रावधान।" },
    procedure: [
      { en: "Regular bail: apply before the trial court through a lawyer.", hi: "रेगुलर ज़मानत: वकील के माध्यम से अदालत में अर्जी लगाएं।" },
      { en: "Anticipatory bail (before arrest): file in the Sessions Court / High Court.", hi: "एंटीसिपेटरी ज़मानत: गिरफ्तारी से पहले सेशन/उच्च न्यायालय में।" },
      { en: "Bail is usually granted on a surety and a bond.", hi: "ज़मानत आम तौर पर ज़मानतदार और बॉन्ड पर मिलती है।" },
    ],
    documents: ["Arrest record / case copy", "Bail application", "Surety details", "ID of surety"],
    authority: { en: "Magistrate / Sessions Court → High Court.", hi: "मजिस्ट्रेट/सेशन कोर्ट → उच्च न्यायालय।" },
    timeline: "Bail in days — a few weeks",
    keywords: "bail, jamanat, release, surety, arrest, guarantee",
  },

  // ── CONSTITUTIONAL ──
  {
    cat: "constitutional", slug: "free-legal-aid", popular: 1,
    title: { en: "Free Legal Aid (Article 39A)", hi: "निःशुल्क कानूनी सहायता", hinglish: "Free Legal Aid" },
    plain: { en: "If you cannot afford a lawyer, the State must provide free legal aid — rights don't depend on money.", hi: "अगर आप वकील नहीं खरीद सकते, राज्य निःशुल्क कानूनी सहायता दे — अधिकार पैसे पर निर्भर नहीं।" },
    article: { en: "Article 39A — equal justice and free legal aid to the poor.", hi: "अनुच्छेद 39A — समान न्याय और निर्धनों को निःशुल्क कानूनी सहायता।" },
    section: { en: "Legal Services Authorities Act 1987; National Legal Services Authority (NALSA).", hi: "कानूनी सेवा प्राधिकरण अधिनियम 1987; राष्ट्रीय कानूनी सेवा प्राधिकरण (नालसा)।" },
    procedure: [
      { en: "Contact your District Legal Services Authority (DLSA) at the court campus.", hi: "अदालत परिसर में जिला कानूनी सेवा प्राधिकरण से संपर्क करें।" },
      { en: "Apply with ID and income proof — you may qualify based on eligibility criteria.", hi: "पहचान व आय प्रमाण के साथ आवेदन करें।" },
      { en: "A lawyer is assigned free; helpline 15100.", hi: "निःशुल्क वकील मिलता है; हेल्पलाइन 15100।" },
    ],
    documents: ["ID proof", "Income certificate (if any)", "Case / arrest record", "Residence proof"],
    authority: { en: "District Legal Services Authority (DLSA) → helpline 15100.", hi: "जिला कानूनी सेवा प्राधिकरण → हेल्पलाइन 15100।" },
    timeline: "Immediate entitlement; allocation in days",
    keywords: "legal aid, free lawyer, nalsa, dlsa, muft vakil, poor, legal help",
  },

  // ── FINANCIAL & BANKING ──
  {
    cat: "financial", slug: "recovery-harassment", popular: 1,
    title: { en: "Loan / EMI Recovery Harassment", hi: "ऋण वसूली उत्पीड़न", hinglish: "Karz Vasooli" },
    plain: { en: "Bank agents threatening, abusing or repeatedly visiting for loan/EMI recovery beyond legal limits.", hi: "बैंक एजेंट कर्ज/किस्त वसूली के लिए धमकाना, गाली देना कानून की सीमा से बाहर है।" },
    article: { en: "Article 21 — dignity; fair dealing in recovery.", hi: "अनुच्छेद 21 — गरिमा और उचित व्यवहार।" },
    section: { en: "RBI Board Guidelines — no recovery before 7 am / after 7 pm, no threats, no public shaming.", hi: "आरबीआई निर्देश — सुबह 7 से पहले/रात 7 के बाद नहीं, धमकी नहीं।" },
    procedure: [
      { en: "Keep logs of calls/visits, messages and recordings — evidence of harassment.", hi: "हर कॉल/मुलाकात का समय, संदेश और रिकॉर्डिंग रखें।" },
      { en: "Write to the bank's grievance officer with the evidence and ask them to stop harsh recovery.", hi: "साक्ष्य के साथ बैंक के शिकायत अधिकारी को पत्र लिखें।" },
      { en: "If threats continue — complain to the RBI Ombudsman; if lives are threatened, file an FIR.", hi: "फिर भी धमकी — RBI ओम्बड्समैन; जान का खतरा हो तो FIR।" },
    ],
    documents: ["Call logs / recordings", "Message screenshots", "Loan account statement", "Grievance complaint copy"],
    authority: { en: "Bank's Grievance Officer → RBI Banking Ombudsman → Police (if threatened).", hi: "बैंक शिकायत → RBI ओम्बड्समैन → पुलिस।" },
    timeline: "Grievance 1 month; RBI 2–3 months",
    keywords: "loan, recovery, karz, EMI, threat, dhamki, vasooli, rbi, ombudsman",
  },

  // ── HEALTHCARE ──
  {
    cat: "healthcare", slug: "medical-records", popular: 0,
    title: { en: "Getting Your Medical Records", hi: "अपने मेडिकल रिकॉर्ड पाना", hinglish: "Medical Records" },
    plain: { en: "Every patient has the right to copies of their own medical records — for treatment or legal use.", hi: "हर मरीज़ को अपना मेडिकल रिकॉर्ड पाने का अधिकार है।" },
    article: { en: "Article 21 — right to health and information about your care.", hi: "अनुच्छेद 21 — स्वास्थ्य और जानकारी का अधिकार।" },
    section: { en: "NMC (National Medical Commission) regulations require hospitals to give records on request.", hi: "राष्ट्रीय चिकित्सा आयोग (NMC) विनियम — अस्पताल को रिकॉर्ड देना है।" },
    procedure: [
      { en: "Write a formal request to the hospital for copies of your case file, reports, x-rays.", hi: "अस्पताल को लिखित आवेदन में रिकॉर्ड मांगें।" },
      { en: "They may charge a nominal fee for photocopying — not for the content.", hi: "फोटोकॉपी का नाममात्र शुल्क लग सकता है।" },
      { en: "Refused? Write to the Medical Superintendent, then the state medical council.", hi: "मना करें तो मेडिकल सुपरिंटेंडेंट, फिर राज्य चिकित्सा परिषद।" },
    ],
    documents: ["Written request copy", "ID proof", "Payment receipt if charged", "Hospital complaint"],
    authority: { en: "Hospital → Medical Superintendent → State Medical Council.", hi: "अस्पताल → मेडिकल सुपरिंटेंडेंट → चिकित्सा परिषद।" },
    timeline: "Copies in days; complaint in weeks",
    keywords: "medical, record, report, hospital, copy, health, case file",
  },

  // ── EDUCATION ──
  {
    cat: "education", slug: "fee-refund", popular: 0,
    title: { en: "College Refusing Fee Refund", hi: "कॉलेज फीस वापस नहीं दे रहा", hinglish: "Fee Wapsi" },
    plain: { en: "Left college early or admission cancelled — colleges must refund unused fees under refund norms.", hi: "जल्दी छोड़ने या प्रवेश रद्द होने पर कॉलेज को बची फीस लौटानी है।" },
    article: { en: "Article 21 — education and fairness in refunds.", hi: "अनुच्छेद 21 — शिक्षा और फीस में निष्पक्षता।" },
    section: { en: "UGC refund regulations; university admission norms.", hi: "यूजीसी शुल्क वापसी विनियम।" },
    procedure: [
      { en: "Read the college's admission / refund policy — the refund window is written there.", hi: "कॉलेज की प्रवेश/रिफंड नीति पढ़ें।" },
      { en: "Give written notice of withdrawal to the registrar — the date matters for refund %.", hi: "रजिस्ट्रार को लिखित रूप से छोड़ने की सूचना दें।" },
      { en: "Not refunded? Complain to the university, then the Consumer Commission.", hi: "न मिले तो विश्वविद्यालय, फिर उपभोक्ता आयोग में शिकायत।" },
    ],
    documents: ["Fee receipt", "Admission / refund policy copy", "Withdrawal notice", "Bank details"],
    authority: { en: "College Registrar → University → Consumer Commission.", hi: "कॉलेज → विश्वविद्यालय → उपभोक्ता आयोग।" },
    timeline: "Refund window + a few weeks",
    keywords: "fees, refund, college, admission, university, fee wapsi, cancel admission",
  },

  // ── ENVIRONMENT ──
  {
    cat: "environment", slug: "waste-dumping", popular: 0,
    title: { en: "Pollution / Waste Dumping Near Home", hi: "घर के पास प्रदूषण / कचरा", hinglish: "Pradushan Ghar Ke Paas" },
    plain: { en: "Garbage, sewage or industry waste dumped near your home making you sick — you have remedies.", hi: "घर के पास कचरा/गंदगी से बीमारी — आपके पास उपाय हैं।" },
    article: { en: "Article 21 — right to a healthy, clean environment.", hi: "अनुच्छेद 21 — स्वच्छ पर्यावरण का अधिकार।" },
    section: { en: "Air (Prevention) Act; Water Act; Environment (Protection) Act; NGT remedies.", hi: "वायु (रोकथाम) अधिनियम; जल अधिनियम; पर्यावरण (संरक्षण) अधिनियम।" },
    procedure: [
      { en: "Take dated photos/videos of the dumping with the source.", hi: "तारीख के साथ कचरे और स्रोत की फोटो/वीडियो लें।" },
      { en: "Complain in writing to the municipal corporation and the state pollution board.", hi: "नगर निगम और राज्य प्रदूषण बोर्ड को लिखित शिकायत दें।" },
      { en: "No action? File a complaint with the National Green Tribunal (NGT) online.", hi: "कार्रवाई न हो तो राष्ट्रीय हरित अधिकरण (NGT) में शिकायत करें।" },
    ],
    documents: ["Photos / videos", "Dates and locations", "Municipal complaint copy", "Health reports if ill"],
    authority: { en: "Municipal corporation → State Pollution Board → NGT.", hi: "नगर निगम → प्रदूषण बोर्ड → NGT।" },
    timeline: "Municipal notice in days; NGT in months",
    keywords: "pollution, waste, garbage, kurad, drain, swachchh, ngt",
  },

  // ── SENIOR CITIZENS ──
  {
    cat: "senior-citizens", slug: "parents-maintenance", popular: 1,
    title: { en: "Maintenance of Parents & Senior Citizens", hi: "माता-पिता का भरण-पोषण", hinglish: "Maa-Baap Ka Palan-Poshan" },
    plain: { en: "Children legally must support aged parents — a fast, simple tribunal enforces this.", hi: "बच्चों का कानूनी दायित्व है कि वृद्ध माता-पिता का भरण-पोषण करें।" },
    article: { en: "Article 41 — state and family duty toward the aged.", hi: "अनुच्छेद 41 — वृद्धों की देखभाल।" },
    section: { en: "Maintenance & Welfare of Parents and Senior Citizens Act 2007.", hi: "भरण-पोषण और वरिष्ठ नागरिक कल्याण अधिनियम 2007।" },
    procedure: [
      { en: "File an application before the Tribunal (usually the Sub-Divisional Magistrate) of your area.", hi: "अपने क्षेत्र के अधिकरण (आम तौर पर एसडीएम) में आवेदन दें।" },
      { en: "The order can include monthly maintenance and even cancel a property transfer made under pressure.", hi: "आदेश में मासिक भरण-पोषण और दबाव में की गई संपत्ति का हस्तांतरण रद्द हो सकता है।" },
      { en: "Elderline 14567 for support and guidance.", hi: "बुजुर्ग हेल्पलाइन 14567।" },
    ],
    documents: ["Age/ID proof", "Relationship details (children's names)", "Income details of children", "Residence proof"],
    authority: { en: "District Magistrate / SDM Tribunal → Elderline 14567.", hi: "जिला मजिस्ट्रेट/एसडीएम अधिकरण → हेल्पलाइन 14567।" },
    timeline: "Fast-track — often within months",
    keywords: "maintenance, parents, senior, poshan, varishth, elder, 14567",
  },

  // ── SOCIAL JUSTICE ──
  {
    cat: "social-justice", slug: "caste-atrocity", popular: 1,
    title: { en: "Caste-based Atrocity (SC-ST)", hi: "जाति आधारित अत्याचार (SC-ST)", hinglish: "Jaati Atyachar" },
    plain: { en: "Harmful or oppressive acts on a Scheduled Caste/Tribe person — a special law with sharper penalties.", hi: "अनुसूचित जाति/जनजाति पर अपमानजनक कृत्य — विशेष कानून, कड़ी सजा।" },
    article: { en: "Article 17 — untouchability abolished; Articles 15 & 46.", hi: "अनुच्छेद 17 — अस्पृश्यता समाप्त; अनुच्छेद 15 व 46।" },
    section: { en: "SC/ST (Prevention of Atrocities) Act 1989 (amended 2018).", hi: "अत्याचार निवारण (अनुसूचित जाति/जनजाति) अधिनियम 1989।" },
    procedure: [
      { en: "An FIR must be recorded — refusal is itself a punishable offence under the Act.", hi: "FIR दर्ज होना अनिवार्य है — मना करना स्वयं दंडनीय है।" },
      { en: "You are entitled to legal aid and protection of witnesses.", hi: "आपको निःशुल्क कानूनी सहायता और गवाह सुरक्षा मिलती है।" },
      { en: "The case goes to a special court for speedy trial.", hi: "मामला तेज सुनवाई के लिए विशेष न्यायालय में जाता है।" },
    ],
    documents: ["FIR copy", "Evidence (photos, medical)", "Witness statements", "Legal aid application"],
    authority: { en: "Police (nearest) → Special Court → NHRC / SC/ST Commission.", hi: "थाना → विशेष न्यायालय → आयोग।" },
    timeline: "Speedy trial in special courts",
    keywords: "atrocity, caste, sc, st, dalit, crime, caste-based, untouchability",
  },
];

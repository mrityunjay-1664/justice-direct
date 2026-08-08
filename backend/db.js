// Justice Direct — SQLite via built-in node:sqlite (no native deps)
import { DatabaseSync } from 'node:sqlite';
import { EXTRA_ENTRIES } from './db-extra.js';

const db = new DatabaseSync(new URL('./justice.db', import.meta.url).pathname);
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,          -- JSON {en, hi, hinglish}
  icon TEXT,
  color TEXT,
  ord INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,          -- JSON {en, hi, hinglish}
  plain TEXT NOT NULL,          -- JSON {en, hi}
  article TEXT,                 -- JSON {en, hi}
  section TEXT,                 -- JSON {en, hi}
  procedure TEXT,               -- JSON array of steps {en, hi}
  documents TEXT,               -- JSON array {en}
  authority TEXT,               -- JSON {en}
  timeline TEXT,
  keywords TEXT,                -- comma-separated search terms (hindi + hinglish + english)
  popular INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS cases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entry_id INTEGER REFERENCES entries(id) ON DELETE SET NULL,
  owner_phone TEXT,             -- per-user isolation (auth)
  case_title TEXT NOT NULL,
  case_no TEXT,
  status TEXT DEFAULT 'draft',  -- draft | filed | in_progress | resolved
  filed_with TEXT,
  next_date TEXT,
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS case_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  type TEXT,                    -- created | filed | hearing | note
  detail TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS case_documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS helplines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  number TEXT NOT NULL,
  purpose TEXT,
  emergency INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  fields TEXT NOT NULL          -- JSON array of input field definitions
);
`);

// ── migrate: add owner_phone to existing cases (idempotent) ──
const caseCols = db.prepare("PRAGMA table_info(cases)").all().map(c => c.name);
if (!caseCols.includes('owner_phone')) {
  db.exec("ALTER TABLE cases ADD COLUMN owner_phone TEXT");
  // existing demo rows belong to the demo user
  db.prepare("UPDATE cases SET owner_phone = '9876543210' WHERE owner_phone IS NULL").run();
}

// ── seed only when empty ──
const n = db.prepare('SELECT COUNT(*) c FROM categories').get().c;
if (n === 0) {
  db.exec('BEGIN');
  const catIns = db.prepare('INSERT INTO categories (slug, name, icon, color, ord) VALUES (?,?,?,?,?)');
  const entIns = db.prepare(`INSERT INTO entries
    (category_id, slug, title, plain, article, section, procedure, documents, authority, timeline, keywords, popular)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`);

  // ---- CATEGORIES (full 15-category taxonomy) ----
  const cats = [
    ['property', {en:'Property & Land',hi:'संपत्ति और ज़मीन',hinglish:'Property aur Zameen'},'🏠','#1B3A5C',1],
    ['womens-safety',{en:'Women’s Safety & Rights',hi:'महिला सुरक्षा और अधिकार',hinglish:'Mahila Suraksha aur Adhikaar'},'👩','#D64545',2],
    ['cyber-crime',{en:'Cyber Crime',hi:'साइबर अपराध',hinglish:'Cyber Crime'},'💻','#3E8A5C',3],
    ['consumer',{en:'Consumer Rights',hi:'उपभोक्ता अधिकार',hinglish:'Consumer Adhikaar'},'🛒','#E8A33D',4],
    ['employment',{en:'Employment & Labor',hi:'रोज़गार और श्रम',hinglish:'Rozgar aur Shram'},'💼','#1B3A5C',5],
    ['police-rights',{en:'Police & Arrest Rights',hi:'पुलिस और गिरफ़्तारी अधिकार',hinglish:'Police aur Giraftaari Adhikaar'},'🚔','#1B3A5C',6],
    ['family',{en:'Family Law',hi:'पारिवारिक कानून',hinglish:'Parivaarik Kanoon'},'👨‍👩‍👧','#D64545',7],
    ['criminal',{en:'Criminal Matters',hi:'आपराधिक मामले',hinglish:'Aparadhmulak Mamle'},'⚖️','#2B2D33',8],
    ['constitutional',{en:'Constitutional Rights',hi:'संवैधानिक अधिकार',hinglish:'Samvidhaanik Adhikaar'},'📜','#1B3A5C',9],
    ['financial',{en:'Financial & Banking',hi:'वित्त और बैंकिंग',hinglish:'Vitt aur Banking'},'🏦','#3E8A5C',10],
    ['healthcare',{en:'Healthcare & Medical',hi:'स्वास्थ्य और चिकित्सा',hinglish:'Swasthya aur Chikitsa'},'🏥','#E8A33D',11],
    ['education',{en:'Education',hi:'शिक्षा',hinglish:'Shiksha'},'🎓','#1B3A5C',12],
    ['environment',{en:'Environment & Public',hi:'पर्यावरण और जनहित',hinglish:'Paryaavaran aur Janhit'},'🌱','#3E8A5C',13],
    ['senior-citizens',{en:'Senior Citizens',hi:'वरिष्ठ नागरिक',hinglish:'Varishth Nagrik'},'👴','#E8A33D',14],
    ['social-justice',{en:'Caste & Social Justice',hi:'जाति और सामाजिक न्याय',hinglish:'Jaati aur Samajik Nyay'},'🤝','#D64545',15],
  ];
  const catId = {};
  for (const c of cats) catId[c[0]] = catIns.run(c[0], JSON.stringify(c[1]), c[2], c[3], c[4]).lastInsertRowid;

  // ---- ENTRIES (deep on the 6 priority categories) ----
  const E = (cat, slug, title, plain, article, section, proc, docs, auth, time, kw, pop) =>
    entIns.run(catId[cat], slug, JSON.stringify(title), JSON.stringify(plain),
      article ? JSON.stringify(article) : null, section ? JSON.stringify(section) : null,
      JSON.stringify(proc), JSON.stringify(docs), auth ? JSON.stringify(auth) : null, time, kw, pop);

  // A. PROPERTY
  E('property','kabza',{en:'Illegal Possession (Kabza)',hi:'अवैध कब्ज़ा',hinglish:'Kabza'},
    {en:'Someone is occupying your property without your permission.',hi:'कोई आपकी संपत्ति पर बिना अनुमति के कब्ज़ा कर रहा है।'},
    {en:'Article 300A — no person shall be deprived of property save by authority of law.',hi:'अनुच्छेद 300A — बिना कानूनी अधिकार के किसी की संपत्ति नहीं छीनी जा सकती।'},
    {en:'BNS 317 (criminal trespass), 328 (house-trespass), 351 (criminal force to dispossess).',hi:'BNS धारा 317 (आपराधिक अतिचार), 328 (गृह-अतिचार), 351 (बलपूर्वक बेदखल करना)।'},
    [
      {en:'Report at your local police station (nearest to the property) — keep a copy of the complaint.',hi:'अपने स्थानीय थाने में शिकायत दर्ज कराएं — शिकायत की कॉपी रखें।'},
      {en:'Collect proof of ownership: sale deed, registry, electricity bill, property tax receipt.',hi:'स्वामित्व प्रमाण जुटाएं: बैनामा, रजिस्ट्री, बिजली बिल, संपत्ति कर रसीद।'},
      {en:'If police refuses to act, approach the Superintendent of Police or file a complaint before the Magistrate.',hi:'यदि पुलिस कार्रवाई न करे तो पुलिस अधीक्षक या मजिस्ट्रेट के समक्ष शिकायत दर्ज कराएं।'},
      {en:'File a civil suit for possession + injunction in the court with jurisdiction over the property location.',hi:'संपत्ति के क्षेत्राधिकार वाली अदालत में कब्ज़ा + निषेधाज्ञा के लिए दीवानी वाद दायर करें।'},
    ],
    ['Sale deed / registry','Property tax receipts','Photos of the property','Original allotment/possession letter if any'],
    {en:'Nearest police station → SDM/Tehsildar office → Civil court (jurisdictional).',hi:'नजदीकी थाना → एसडीएम/तहसीलदार कार्यालय → सिविल कोर्ट (क्षेत्राधिकार)।'},
    '2–8 months',
    'kabza, kabza ho gaya, encroachment, illegal possession, property, jameen, zameen, encroacher, bolero, danda',
    1);

  E('property','boundary',{en:'Boundary / Land Measurement Dispute',hi:'सीमा / भूमि माप विवाद',hinglish:'Seema / Jameen Map Vivad'},
    {en:'Your neighbour disputes where your land ends and theirs begins.',hi:'पड़ोसी आपकी और अपनी ज़मीन की सीमा को लेकर विवाद कर रहा है।'},
    {en:'Article 300A — right to property under law.',hi:'अनुच्छेद 300A — कानून के तहत संपत्ति का अधिकार।'},
    {en:'Specific Relief Act 1963 — suit for declaration and injunction.',hi:'विशिष्ट उपचार अधिनियम 1963 — घोषणा और निषेधाज्ञा के लिए वाद।'},
    [
      {en:'Get a certified copy of your registered sale deed / khatauni / jamabandi.',hi:'अपने पंजीकृत बैनामा / खतौनी / जमाबंदी की प्रमाणित प्रति प्राप्त करें।'},
      {en:'Ask the patwari/amin to measure the land in your presence.',hi:'पटवारी/अमीन से आपकी उपस्थिति में ज़मीन की नाप करवाएं।'},
      {en:'File a suit for declaration of title and permanent injunction in civil court.',hi:'सिविल कोर्ट में ब्योरा घोषणा और स्थायी निषेधाज्ञा के लिए वाद दायर करें।'},
    ],
    ['Sale deed / registry','Khatauni / Jamabandi','Site map (naksha)','Witness statements'],
    {en:'Patwari office → Tehsildar → Civil court.',hi:'पटवारी कार्यालय → तहसीलदार → सिविल कोर्ट।'},
    '3–12 months',
    'boundary, sima, seema, naap, land measurement, border dispute, had',
    0);

  E('property','tenant',{en:'Tenant–Landlord Dispute (Eviction)',hi:'किरायेदार-मकान मालिक विवाद (बेदखली)',hinglish:'Kiraayedaar-Maalik Vivad'},
    {en:'Tenant not vacating, not paying rent, or refusing to return the property.',hi:'किरायेदार खाली नहीं कर रहा, किराया नहीं दे रहा, या संपत्ति वापस करने से मना कर रहा है।'},
    {en:'Article 300A — right to property.',hi:'अनुच्छेद 300A — संपत्ति का अधिकार।'},
    {en:'State Rent Control Acts; Transfer of Property Act 1882 (lease).',hi:'राज्य किराया नियंत्रण अधिनियम; संपत्ति हस्तांतरण अधिनियम 1882।'},
    [
      {en:'Serve a written legal notice terminating the tenancy (as per your state act).',hi:'किरायेदारी समाप्त करने की लिखित कानूनी नोटिस दें।'},
      {en:'If tenant refuses, file an eviction suit in the Rent Controller / civil court.',hi:'मना करने पर किराया नियंत्रक / सिविल कोर्ट में बेदखली वाद दायर करें।'},
      {en:'Collect proof: rent agreement, rent receipts, bank transfers, notices.',hi:'प्रमाण जुटाएं: किराया समझौता, रसीदें, बैंक हस्तांतरण, नोटिस।'},
    ],
    ['Rent agreement','Rent receipts / payment history','Legal notice copy','ID proof of tenant'],
    {en:'Rent Controller / Small Causes Court of your area.',hi:'आपके क्षेत्र का किराया नियंत्रक / स्मॉल कॉज़ कोर्ट।'},
    '3–9 months',
    'tenant, kiraaya, rent, eviction, malik, vacate, deposit, advance',
    0);

  // B. WOMEN'S SAFETY
  E('womens-safety','domestic-violence',{en:'Domestic Violence',hi:'घरेलू हिंसा',hinglish:'Gharelu Hinsa'},
    {en:'Physical, verbal, emotional or economic abuse inside the family or shared household.',hi:'परिवार या साझा घर में शारीरिक, मौखिक, भावनात्मक या आर्थिक शोषण।'},
    {en:'Article 21 — right to life & dignity; Article 14, 15(3).',hi:'अनुच्छेद 21 — जीवन और गरिमा का अधिकार; अनुच्छेद 14, 15(3)।'},
    {en:'Protection of Women from Domestic Violence Act 2005; BNS 85 (cruelty by husband/relatives).',hi:'महिला घरेलू हिंसा संरक्षण अधिनियम 2005; BNS धारा 85 (पति/रिश्तेदारों द्वारा क्रूरता)।'},
    [
      {en:'Call Women Helpline 181 or 1091 (24×7) — you can get immediate help.',hi:'महिला हेल्पलाइन 181 या 1091 (24×7) पर कॉल करें।'},
      {en:'File a complaint under the DV Act before the Protection Officer / Magistrate — you can stay in the shared household.',hi:'डीवी अधिनियम के तहत संरक्षण अधिकारी / मजिस्ट्रेट के समक्ष शिकायत करें — साझा घर में रह सकती हैं।'},
      {en:'Seek a protection order, residence order, and monetary relief.',hi:'संरक्षण आदेश, निवास आदेश और मौद्रिक राहत मांगें।'},
      {en:'For criminal cruelty, file an FIR under BNS 85.',hi:'आपराधिक क्रूरता के लिए BNS धारा 85 के तहत FIR दर्ज कराएं।'},
    ],
    ['Medical reports (if injured)','Photos / videos of abuse','WhatsApp/message evidence','Bank statements (economic abuse)'],
    {en:'Protection Officer / Magistrate → Local police station (FIR).',hi:'संरक्षण अधिकारी / मजिस्ट्रेट → स्थानीय थाना (FIR)।'},
    'Immediate help now; order in 2–6 months',
    'domestic violence, gharelu hinsa, abuse, maar pitai, dowry, saas, pati, torture',
    1);

  E('womens-safety','online-harassment-women',{en:'Online Harassment / Stalking',hi:'ऑनलाइन उत्पीड़न / पीछा',hinglish:'Online Utpeedan / Peecha'},
    {en:'Repeated unwanted messages, calls, following you online, or sharing your info without consent.',hi:'बार-बार अवांछित संदेश, कॉल, ऑनलाइन पीछा, या बिना सहमति जानकारी साझा करना।'},
    {en:'Article 21 — right to privacy (Puttaswamy case).',hi:'अनुच्छेद 21 — गोपनीयता का अधिकार (पुट्टास्वामी मामला)।'},
    {en:'BNS 79 (stalking), 356 (obscene words/acts online); IT Act 67 & 66A replacement — Section 79 intermediaries.',hi:'BNS धारा 79 (पीछा), 356 (ऑनलाइन अश्लीलता); आईटी अधिनियम।'},
    [
      {en:'Save all evidence — screenshots, messages, call logs, profile links.',hi:'सभी सबूत सुरक्षित करें — स्क्रीनशॉट, संदेश, कॉल लॉग, प्रोफाइल लिंक।'},
      {en:'Block and report on the platform; set accounts private.',hi:'प्लेटफ़ॉर्म पर ब्लॉक और रिपोर्ट करें; अकाउंट प्राइवेट करें।'},
      {en:'Report at cybercrime.gov.in (1930 helpline) or file an FIR at the local police station.',hi:'cybercrime.gov.in पर रिपोर्ट करें (हेल्पलाइन 1930) या स्थानीय थाने में FIR दर्ज कराएं।'},
    ],
    ['Screenshots of all messages','Profile URLs','Call logs','Email/app verification'],
    {en:'cybercrime.gov.in portal → Cyber cell → Local police station.',hi:'cybercrime.gov.in पोर्टल → साइबर सेल → स्थानीय थाना।'},
    '1–3 months',
    'stalking, online, instagram, whatsapp, harassment, utpeedan, peecha, messages, threats',
    1);

  E('womens-safety','dowry',{en:'Dowry Harassment',hi:'दहेज उत्पीड़न',hinglish:'Dahej Utpeedan'},
    {en:'Demand for dowry or harassment after marriage over dowry.',hi:'दहेज की मांग या विवाह के बाद दहेज को लेकर उत्पीड़न।'},
    {en:'Article 14, 15(3), 21.',hi:'अनुच्छेद 14, 15(3), 21।'},
    {en:'Dowry Prohibition Act 1961; BNS 80 (dowry death), 85 (cruelty).',hi:'दहेज निषेध अधिनियम 1961; BNS धारा 80, 85।'},
    [
      {en:'Call 181 Women Helpline for immediate counselling/help.',hi:'तुरंत सहायता के लिए 181 महिला हेल्पलाइन पर कॉल करें।'},
      {en:'File FIR under Dowry Prohibition Act + BNS 85.',hi:'दहेज निषेध अधिनियम + BNS धारा 85 के तहत FIR दर्ज कराएं।'},
      {en:'Give list of dowry items to police; keep proof of demands (messages, witnesses).',hi:'दहेज वस्तुओं की सूची पुलिस को दें; मांग के प्रमाण रखें।'},
    ],
    ['List of dowry items','Marriage photos/records','Messages showing demands','Family witnesses'],
    {en:'Women cell police station / local police station.',hi:'महिला थाना / स्थानीय थाना।'},
    'As per FIR investigation',
    'dowry, dahej, saas, pati, harassment, demands, gifting, torture',
    0);

  // C. CYBER CRIME
  E('cyber-crime','upi-fraud',{en:'UPI / Online Payment Fraud',hi:'यूपीआई / ऑनलाइन भुगतान धोखाधड़ी',hinglish:'UPI / Online Payment Fraud'},
    {en:'Money taken from your account via a scam — fake link, OTP trick, or wrong transfer.',hi:'स्कैम के जरिए आपके खाते से पैसे निकाले गए — नकली लिंक, ओटीपी चाल, या गलत ट्रांसफर।'},
    {en:'Article 21 — right to privacy & property.',hi:'अनुच्छेद 21 — गोपनीयता और संपत्ति का अधिकार।'},
    {en:'IT Act 2000 (66D — cheating by personation using computer); BNS 318 (cheating).',hi:'आईटी अधिनियम 2000 (धारा 66D); BNS धारा 318 (धोखाधड़ी)।'},
    [
      {en:'Call 1930 (cyber helpline) IMMEDIATELY — within 2 hours of the fraud, best chance to freeze the amount.',hi:'तुरंत 1930 (साइबर हेल्पलाइन) पर कॉल करें — धोखाधड़ी के 2 घंटे के भीतर राशि फ्रीज़ हो सकती है।'},
      {en:'Report on cybercrime.gov.in within 48 hours.',hi:'48 घंटे के भीतर cybercrime.gov.in पर रिपोर्ट करें।'},
      {en:'Get a written acknowledgment / complaint number.',hi:'लिखित स्वीकृति / शिकायत नंबर प्राप्त करें।'},
      {en:'Inform your bank to freeze/block the account and dispute the transaction.',hi:'बैंक को राशि फ्रीज़ करने और ट्रांज़ैक्शन विवादित करने की सूचना दें।'},
    ],
    ['Transaction ID & UTR number','Screenshots of messages/links','Bank SMS alerts','Account statement'],
    {en:'1930 helpline → cybercrime.gov.in → Bank fraud desk.',hi:'1930 हेल्पलाइन → cybercrime.gov.in → बैंक फ्रॉड डेस्क।'},
    'Immediate call; resolution 1–3 months',
    'upi, fraud, scam, phonepe, gpay, paytm, otp, phishing, paisa, transaction, utr',
    1);

  E('cyber-crime','identity-theft',{en:'Identity Theft / Fake Profile',hi:'पहचान चोरी / नकली प्रोफ़ाइल',hinglish:'Pehchaan Chori / Nakli Profile'},
    {en:'Someone is using your photos/name to create fake accounts or misuse your documents.',hi:'कोई आपकी तस्वीरों/नाम से नकली अकाउंट बना रहा है या आपके दस्तावेज़ों का दुरुपयोग कर रहा है।'},
    {en:'Article 21 — privacy.',hi:'अनुच्छेद 21 — गोपनीयता।'},
    {en:'IT Act 66C (identity theft), 66D (impersonation).',hi:'आईटी अधिनियम 66C (पहचान चोरी), 66D (प्रतिरूपण)।'},
    [
      {en:'Screenshot the fake profile/account and the URL.',hi:'नकली प्रोफ़ाइल/अकाउंट और URL का स्क्रीनशॉट लें।'},
      {en:'Report to the platform (Instagram/Facebook report identity theft) — they remove it.',hi:'प्लेटफ़ॉर्म पर रिपोर्ट करें (पहचान चोरी) — वे हटा देंगे।'},
      {en:'File complaint at cybercrime.gov.in with the fake account link.',hi:'नकली अकाउंट लिंक के साथ cybercrime.gov.in पर शिकायत करें।'},
    ],
    ['Screenshots of fake profile','Original ID proof','Account creation date if known','Report reference number'],
    {en:'Platform report → cybercrime.gov.in.',hi:'प्लेटफ़ॉर्म रिपोर्ट → cybercrime.gov.in।'},
    '1–2 months',
    'identity theft, fake profile, clone, impersonation, pehchaan chori, nakli, aadhar misuse',
    0);

  // D. CONSUMER
  E('consumer','no-refund',{en:'Defective Product / No Refund',hi:'खराब उत्पाद / रिफंड न मिलना',hinglish:'Kharab Product / Refund Nahi'},
    {en:'Product is defective, not delivered, or the seller refuses a refund/return.',hi:'उत्पाद खराब है, डिलीवरी नहीं हुई, या विक्रेता रिफंड/रिटर्न से मना कर रहा है।'},
    {en:'—',hi:'—'},
    {en:'Consumer Protection Act 2019 — right to redressal; e-commerce rules.',hi:'उपभोक्ता संरक्षण अधिनियम 2019 — उपचार का अधिकार; ई-कॉमर्स नियम।'},
    [
      {en:'Write to the seller/company — keep emails and chat records.',hi:'विक्रेता/कंपनी को लिखें — ईमेल और चैट रिकॉर्ड रखें।'},
      {en:'Call National Consumer Helpline 1915 to mediate.',hi:'राष्ट्रीय उपभोक्ता हेल्पलाइन 1915 पर कॉल करें।'},
      {en:'File a complaint on consumerhelpline.gov.in.',hi:'consumerhelpline.gov.in पर शिकायत दर्ज करें।'},
      {en:'For amount above ₹50,000 file in the District Consumer Commission (e-filing available).',hi:'₹50,000 से अधिक के लिए जिला उपभोक्ता आयोग में शिकायत करें (ई-फाइलिंग उपलब्ध)।'},
    ],
    ['Order invoice / receipt','Photos/videos of defect','Emails & chat with seller','Delivery status screenshot'],
    {en:'Company grievance desk → 1915 helpline → District Consumer Commission.',hi:'कंपनी शिकायत डेस्क → 1915 हेल्पलाइन → जिला उपभोक्ता आयोग।'},
    '1–4 months',
    'refund, return, defective, kharab, scam, order, product, company, consumer, replacement',
    1);

  E('consumer','ecommerce-fraud',{en:'E-commerce Delivery Fraud',hi:'ई-कॉमर्स डिलीवरी धोखाधड़ी',hinglish:'Online Delivery Fraud'},
    {en:'Ordered online — not delivered, wrong item, or payment taken and no product.',hi:'ऑनलाइन ऑर्डर किया — डिलीवरी नहीं, गलत वस्तु, या पैसा लेकर उत्पाद नहीं।'},
    {en:'—',hi:'—'},
    {en:'Consumer Protection Act 2019; IT Act for online fraud.',hi:'उपभोक्ता संरक्षण अधिनियम 2019; आईटी अधिनियम।'},
    [
      {en:'Keep order ID, tracking, and payment proof.',hi:'ऑर्डर ID, ट्रैकिंग और भुगतान प्रमाण रखें।'},
      {en:'Complain to the platform customer care; escalate to their grievance officer.',hi:'प्लेटफ़ॉर्म कस्टमर केयर में शिकायत करें; ग्रिवेंस ऑफिसर तक बढ़ाएं।'},
      {en:'File at consumerhelpline.gov.in or District Consumer Commission.',hi:'consumerhelpline.gov.in या जिला उपभोक्ता आयोग में शिकायत करें।'},
    ],
    ['Order confirmation','Payment receipt','Tracking page','Chat with support'],
    {en:'Platform support → 1915 → Consumer Commission.',hi:'प्लेटफ़ॉर्म सपोर्ट → 1915 → उपभोक्ता आयोग।'},
    '1–3 months',
    'ecommerce, delivery, flipkart, amazon, myntra, order, fraud, delivery nahi hua, courier',
    0);

  // E. EMPLOYMENT
  E('employment','salary-non-payment',{en:'Salary Not Paid',hi:'वेतन नहीं मिला',hinglish:'Salary Nahi Mili'},
    {en:'Employer has not paid your salary/wages for work done.',hi:'नियोक्ता ने किए गए काम का वेतन नहीं दिया।'},
    {en:'Article 23 — right against exploitation.',hi:'अनुच्छेद 23 — शोषण के विरुद्ध अधिकार।'},
    {en:'Payment of Wages Act 1936 / Code on Wages 2019; Shops & Establishments Act.',hi:'वेतन भुगतान अधिनियम 1936 / वेतन संहिता 2019; दुकान और प्रतिष्ठान अधिनियम।'},
    [
      {en:'Send a written demand to the employer (email + registered post).',hi:'नियोक्ता को लिखित मांग भेजें (ईमेल + रजिस्टर्ड पोस्ट)।'},
      {en:'Complain to the Labour Commissioner / Inspector of your state.',hi:'अपने राज्य के श्रम आयुक्त / निरीक्षक से शिकायत करें।'},
      {en:'If still unpaid, file before the Labour Court / Wage Authority.',hi:'फिर भी न मिले तो श्रम न्यायालय / वेतन प्राधिकारी में वाद दायर करें।'},
    ],
    ['Offer letter / appointment letter','Salary slips','Bank statements','Attendance records'],
    {en:'Labour Commissioner office → Labour Court.',hi:'श्रम आयुक्त कार्यालय → श्रम न्यायालय।'},
    '2–6 months',
    'salary, vetan, payment, wages, employer, kam, naukri, PF, pending salary, labh',
    1);

  E('employment','wrongful-termination',{en:'Wrongful Termination',hi:'गलत तरीके से नौकरी से निकाला गया',hinglish:'Galat Termination'},
    {en:'Fired without notice, reason, or compensation that the law requires.',hi:'बिना नोटिस, कारण या कानूनी मुआवज़े के नौकरी से निकाला गया।'},
    {en:'Article 14, 21.',hi:'अनुच्छेद 14, 21।'},
    {en:'Industrial Disputes Act 1947 (retrenchment rules); Shops & Establishments Act; Standing Orders Act.',hi:'औद्योगिक विवाद अधिनियम 1947; दुकान और प्रतिष्ठान अधिनियम।'},
    [
      {en:'Check your appointment letter for notice period and termination clause.',hi:'नोटिस पीरियड और टर्मिनेशन क्लॉज़ के लिए अपॉइंटमेंट लेटर देखें।'},
      {en:'Ask for a written termination letter with reasons.',hi:'कारणों सहित लिखित टर्मिनेशन लेटर मांगें।'},
      {en:'Complain to the Labour Commissioner; for retrenchment without compensation, claim before Labour Court.',hi:'श्रम आयुक्त से शिकायत करें; मुआवज़े के बिना छंटनी के लिए श्रम न्यायालय में दावा करें।'},
    ],
    ['Appointment letter','Last pay slips','Termination letter / email','Attendance & leave records'],
    {en:'Labour Commissioner → Labour Court.',hi:'श्रम आयुक्त → श्रम न्यायालय।'},
    '3–9 months',
    'termination, fired, naukari chhoot gayi, retrenchment, layoff, notice period, removal',
    0);

  // F. POLICE & ARREST RIGHTS
  E('police-rights','arrest-rights',{en:'Rights During Arrest',hi:'गिरफ़्तारी के समय अधिकार',hinglish:'Giraftaari ke Samay Adhikaar'},
    {en:'What police must do when arresting you, and what you are entitled to.',hi:'पुलिस को गिरफ़्तारी के समय क्या करना है और आपको क्या अधिकार हैं।'},
    {en:'Article 22 — right against arrest & detention without grounds; Article 20(3) — no self-incrimination.',hi:'अनुच्छेद 22 — गिरफ़्तारी के कारण जानने का अधिकार; अनुच्छेद 20(3) — आत्म-दोषारोपण से मुक्ति।'},
    {en:'BNS + Criminal Procedure (Bharatiya Nagarik Suraksha Sanhita) — grounds of arrest must be informed; production before magistrate in 24 hrs.',hi:'भारतीय नागरिक सुरक्षा संहिता — गिरफ़्तारी का कारण बताना अनिवार्य; 24 घंटे में मजिस्ट्रेट के समक्ष पेशी।'},
    [
      {en:'You have the right to know the grounds of arrest immediately.',hi:'आपको गिरफ़्तारी का कारण तुरंत जानने का अधिकार है।'},
      {en:'Right to inform a friend/family member of your arrest and location.',hi:'गिरफ़्तारी और स्थान की जानकारी मित्र/परिवार को देने का अधिकार।'},
      {en:'Right to consult a lawyer — you may meet the lawyer at any time.',hi:'वकील से परामर्श का अधिकार — किसी भी समय वकील से मिल सकते हैं।'},
      {en:'Free legal aid (Article 39A) — if you cannot afford a lawyer, one must be provided.',hi:'निःशुल्क कानूनी सहायता (अनुच्छेद 39A) — वकील नहीं खरीद सकते तो निःशुल्क वकील दिया जाएगा।'},
      {en:'Production before magistrate within 24 hours of arrest.',hi:'गिरफ़्तारी के 24 घंटे के भीतर मजिस्ट्रेट के समक्ष पेशी।'},
    ],
    ['Arrest memo / grounds copy','Identity of arresting officer','Medical check request'],
    {en:'Magistrate — right to be produced; call 112 for complaint.',hi:'मजिस्ट्रेट — पेशी का अधिकार; शिकायत के लिए 112 पर कॉल करें।'},
    'Immediate rights; bail 24–72 hrs',
    'arrest, giraftaari, police, detention, lawyer, vakeel, bail, 24 hour, magistrate, article 22',
    1);

  E('police-rights','fir-refused',{en:'Police Refusing to Register FIR',hi:'पुलिस FIR दर्ज करने से मना कर रही है',hinglish:'Police FIR Mana Kar Rahi'},
    {en:'Police officer refuses to record your FIR for a cognizable offence.',hi:'पुलिस अधिकारी संज्ञेय अपराध की FIR दर्ज करने से मना कर रहा है।'},
    {en:'Article 21, 14.',hi:'अनुच्छेद 21, 14।'},
    {en:'BNSS (Criminal Procedure) — mandatory FIR registration for cognizable offence; Zero FIR; remedy via Magistrate (section 175/156 equivalent).',hi:'भारतीय नागरिक सुरक्षा संहिता — संज्ञेय अपराध की FIR दर्ज करना अनिवार्य; ज़ीरो FIR; मजिस्ट्रेट के समक्ष उपाय।'},
    [
      {en:'Ask the SHO to register the FIR in writing — you are entitled to a copy.',hi:'एसएचओ से लिखित में FIR दर्ज करने को कहें — आपको प्रति पाने का अधिकार है।'},
      {en:'If refused, go to the Superintendent of Police / Commissioner.',hi:'मना करे तो पुलिस अधीक्षक / आयुक्त के पास जाएं।'},
      {en:'File a private complaint before the Magistrate who can order an investigation.',hi:'मजिस्ट्रेट के समक्ष निजी शिकायत दर्ज करें जो जांच का आदेश दे सकते हैं।'},
    ],
    ['Written complaint (2 copies)','ID proof','Any evidence of the offence','Statement of refusal if written'],
    {en:'SHO → SP/Commissioner → Magistrate.',hi:'एसएचओ → एसपी/आयुक्त → मजिस्ट्रेट।'},
    'Immediate; magistrate order in weeks',
    'FIR, police, mana kar raha, refused, zero fir, complaint, shikayat, magistrate, sp office',
    1);

  // G. Previously-empty categories (db-extra.js)
  for (const ex of EXTRA_ENTRIES) {
    entIns.run(
      catId[ex.cat], ex.slug,
      JSON.stringify(ex.title),
      JSON.stringify(ex.plain),
      ex.article ? JSON.stringify(ex.article) : null,
      ex.section ? JSON.stringify(ex.section) : null,
      JSON.stringify(ex.procedure),
      JSON.stringify(ex.documents),
      ex.authority ? JSON.stringify(ex.authority) : null,
      ex.timeline, ex.keywords, ex.popular || 0
    );
  }

  // ---- Helplines ----
  const hl = db.prepare('INSERT INTO helplines (name, number, purpose, emergency) VALUES (?,?,?,?)');
  hl.run('Emergency Police','112','All-emergency number (police/ambulance/fire) — dial anywhere in India.',1);
  hl.run('Women Helpline','181','24×7 national women helpline — domestic violence, harassment, rescue.',1);
  hl.run('Women Emergency','1091','Women in distress — immediate police assistance.',1);
  hl.run('Cyber Crime Helpline','1930','Report online fraud/UPI scams — call within 2 hours of fraud.',1);
  hl.run('National Consumer Helpline','1915','Consumer complaints and mediation.',0);
  hl.run('Child Helpline','1098','For children in need of care and protection.',1);
  hl.run('Senior Citizens Helpline','14567','Help for senior citizens — Elder Line.',1);
  hl.run('NCRB Cyber Reporting','cybercrime.gov.in','Online portal for all cyber crime complaints.',0);
  hl.run('RTI Online','rtionline.gov.in','File RTI applications online.',0);
  hl.run('National Legal Services Authority','15100','Free legal aid — NALSA helpline.',0);

  // ---- Document Templates ----
  const t = db.prepare('INSERT INTO templates (slug, name, fields) VALUES (?,?,?)');
  t.run('police-complaint','Police Complaint (First Information)',JSON.stringify([
    {key:'complainant',label:'Your full name',type:'text'},
    {key:'address',label:'Your address',type:'textarea'},
    {key:'incident',label:'What happened (date, place, details)',type:'textarea'},
    {key:'accused',label:'Name of accused (if known)',type:'text'},
    {key:'witnesses',label:'Witnesses / evidence',type:'textarea'},
  ]));
  t.run('rti','RTI Application',JSON.stringify([
    {key:'applicant',label:'Your name',type:'text'},
    {key:'address',label:'Address',type:'textarea'},
    {key:'dept',label:'Public authority / department',type:'text'},
    {key:'query',label:'Information you seek (specific questions)',type:'textarea'},
  ]));
  t.run('consumer-complaint','Consumer Complaint',JSON.stringify([
    {key:'consumer',label:'Your name',type:'text'},
    {key:'address',label:'Address',type:'textarea'},
    {key:'company',label:'Company / seller name',type:'text'},
    {key:'orderid',label:'Order / invoice no.',type:'text'},
    {key:'problem',label:'The problem (defect, non-delivery, refund refused)',type:'textarea'},
    {key:'amount',label:'Amount involved (₹)',type:'text'},
  ]));
  t.run('legal-notice','Legal Notice Draft',JSON.stringify([
    {key:'from',label:'Your name',type:'text'},
    {key:'fromaddr',label:'Your address',type:'textarea'},
    {key:'to',label:'Recipient name',type:'text'},
    {key:'toaddr',label:'Recipient address',type:'textarea'},
    {key:'demand',label:'What you want (repay / vacate / compensate)',type:'textarea'},
    {key:'amount',label:'Amount demanded (₹)',type:'text'},
  ]));

  try {
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
} else {
  // ensure WAL is checkpointed even on reseed skip
  db.exec('PRAGMA wal_checkpoint(PASSIVE)');
}

export default db;

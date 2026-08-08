// Emergency & helplines + offline "know your rights" quick cards
import { Router } from 'express';
import db from '../../db.js';

const router = Router();

// GET /api/emergency/helplines
router.get('/helplines', (req, res) => {
  const em = db.prepare('SELECT name, number, purpose FROM helplines WHERE emergency = 1 ORDER BY id').all();
  const other = db.prepare('SELECT name, number, purpose FROM helplines WHERE emergency = 0 ORDER BY id').all();
  res.json({ emergency: em, others: other });
});

// GET /api/emergency/arrest?lang= — offline rights card (works without network)
const ARREST = {
  en: {
    title: 'Know your rights during arrest',
    points: [
      'Right to know the grounds of arrest immediately.',
      'Right to inform a friend / family member of your arrest and location.',
      'Right to consult and meet your lawyer at any time.',
      'Right to free legal aid if you cannot afford a lawyer (Article 39A).',
      'Right to be produced before a Magistrate within 24 hours.',
      'Right against self-incrimination — you do not have to be a witness against yourself.',
    ],
    emergency: 'If police refuse to follow these rights, call 112 or approach the Magistrate immediately.',
  },
  hinglish: {
    title: 'Arrest ke dauran apne rights janiye',
    points: [
      'Arrest ke grounds turant jaanne ka adhikaar.',
      'Apne dost / parivar ko arrest aur location batane ka adhikaar.',
      'Kisi bhi samay apne lawyer se milne aur salah lene ka adhikaar.',
      'Agar lawyer nahi afford kar sakte, toh free legal aid (Article 39A).',
      '24 ghante ke andar Magistrate ke samne pesh hone ka adhikaar.',
      'Apne khilaf gawahi dene se inkar karne ka adhikaar (self-incrimination se suraksha).',
    ],
    emergency: 'Agar police in rights ko follow nahi karti, toh 112 par call karein ya Magistrate ke paas jayein.',
  },
  hi: {
    title: 'गिरफ़्तारी के दौरान अपने अधिकार जानें',
    points: [
      'गिरफ़्तारी के कारण तुरंत जानने का अधिकार।',
      'अपने मित्र / परिवार को गिरफ़्तारी और स्थान बताने का अधिकार।',
      'किसी भी समय अपने वकील से मिलने और परामर्श लेने का अधिकार।',
      'वकील खर्च न कर सकने पर निःशुल्क कानूनी सहायता का अधिकार (अनुच्छेद 39A)।',
      '24 घंटे के भीतर मजिस्ट्रेट के समक्ष पेश किए जाने का अधिकार।',
      'अपने विरुद्ध गवाही देने से मना करने का अधिकार (आत्म-दोषारोपण से सुरक्षा)।',
    ],
    emergency: 'यदि पुलिस इन अधिकारों का पालन न करे तो 112 पर कॉल करें या मजिस्ट्रेट के पास जाएँ।',
  },
};
router.get('/arrest', (req, res) => {
  res.json(ARREST[req.query.lang] || ARREST.en);
});

export default router;
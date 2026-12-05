import type {
  AwarenessTopic,
  ChecklistItem,
  PersonaGuidance,
  QuizQuestion,
  RelationshipType,
  SafetyPersonaKey,
} from '../types/family';

export const RELATIONSHIP_OPTIONS: RelationshipType[] = [
  'Father',
  'Mother',
  'Grandparent',
  'Brother',
  'Sister',
  'Child',
  'Other',
];

export const LANGUAGE_OPTIONS = [
  'English',
  'Hindi',
  'Tamil',
  'Telugu',
  'Bengali',
  'Marathi',
  'Gujarati',
  'Kannada',
  'Malayalam',
  'Punjabi',
];

export function defaultPersonaForRelationship(rel: RelationshipType): SafetyPersonaKey {
  switch (rel) {
    case 'Father':
    case 'Mother':
      return 'parents';
    case 'Grandparent':
      return 'grandparents';
    case 'Brother':
    case 'Sister':
    case 'Child':
      return 'students';
    default:
      return 'first_time_users';
  }
}

export const PERSONA_GUIDANCE: Record<SafetyPersonaKey, PersonaGuidance> = {
  parents: {
    key: 'parents',
    title: 'Safety Guidance for Parents',
    subtitle: 'Focused on banking alerts, KYC messages, OTP safety, and fake authority calls.',
    topThreats: [
      {
        threat: 'Fake bank calls',
        whatToWatchFor:
          'Callers claiming your debit card, credit card, or NetBanking will stop working tonight unless you confirm your card number or CVV.',
        safeHabit:
          'Hang up and call only the official customer care number printed on the back of your bank card.',
      },
      {
        threat: 'KYC update scams',
        whatToWatchFor:
          'SMS or WhatsApp links saying your PAN, Aadhaar, or bank KYC has expired and asking you to log in through a web link.',
        safeHabit:
          'Never click KYC links in messages. Check your KYC status only inside your official bank app or at your local bank branch.',
      },
      {
        threat: 'OTP theft',
        whatToWatchFor:
          'Anyone asking for a 4-digit or 6-digit OTP to "cancel a charge", "verify your refund", or "update rewards points".',
        safeHabit:
          'Remember: an OTP is only for approving a payment or login you started yourself. Never read it out to anyone.',
      },
      {
        threat: 'Digital arrest threats',
        whatToWatchFor:
          'Video or phone callers pretending to be Police, CBI, TRAI, or Customs claiming your Aadhaar is linked to a crime and telling you not to tell family.',
        safeHabit:
          'Indian police and courts never conduct "digital arrest" over video calls or ask for money to clear your name. Disconnect and talk to family immediately.',
      },
    ],
    familyTip:
      'Agree on a simple family rule: whenever a call creates fear about bank accounts or police cases, pause and call a family member before doing anything.',
  },
  grandparents: {
    key: 'grandparents',
    title: 'Safety Guidance for Grandparents & Seniors',
    subtitle: 'Clear protection against fear calls, prize traps, fake family emergencies, and remote-control apps.',
    topThreats: [
      {
        threat: 'Fake police calls',
        whatToWatchFor:
          'Loud or strict callers claiming a parcel, SIM card, or bank account in your name is in trouble and warning you not to hang up.',
        safeHabit:
          'Do not stay on the call out of politeness or fear. Hang up right away and tell your son, daughter, or grandchild.',
      },
      {
        threat: 'Lottery and prize scams',
        whatToWatchFor:
          'Messages or calls saying you won a cash prize, car, or lucky draw, and asking for a small "processing fee" or "tax" first.',
        safeHabit:
          'Real prizes never ask you to pay money first to receive winnings. Ignore and delete the message.',
      },
      {
        threat: 'Family emergency money requests',
        whatToWatchFor:
          'Messages from an unknown number saying a grandchild or relative had an accident and needs money sent urgently without calling.',
        safeHabit:
          'Always call your relative on their old saved phone number first—even if the message tells you not to call.',
      },
      {
        threat: 'Remote-access application scams',
        whatToWatchFor:
          'Helpful-sounding callers asking you to download apps like AnyDesk, TeamViewer, or QuickSupport so they can "fix" your phone or pension.',
        safeHabit:
          'Never install screen-sharing apps for strangers. Sharing your screen lets scammers see your bank app and OTPs.',
      },
    ],
    familyTip:
      'Write down your family’s trusted phone numbers and helpline 1930 on paper near your phone so you never have to search in a hurry.',
  },
  students: {
    key: 'students',
    title: 'Safety Guidance for Students & Young Adults',
    subtitle: 'Protection against fake internships, job registration fees, scholarship traps, and clone websites.',
    topThreats: [
      {
        threat: 'Fake internships',
        whatToWatchFor:
          'Messages offering guaranteed remote internships at well-known companies without an interview, asking for certificate or onboarding charges.',
        safeHabit:
          'Verify internships on the company’s official careers page or through your college placement cell.',
      },
      {
        threat: 'Job registration fee scams',
        whatToWatchFor:
          'Recruiters asking for Rs. 500 to Rs. 5,000 as a "refundable security deposit", "laptop dispatch fee", or "document verification fee".',
        safeHabit:
          'Genuine employers do not ask candidates to pay money to get hired or receive work equipment.',
      },
      {
        threat: 'Scholarship fraud',
        whatToWatchFor:
          'Forms promising instant government or private scholarships if you pay a registration fee or enter your UPI PIN.',
        safeHabit:
          'Apply only through official portals such as scholarships.gov.in or your university’s verified website.',
      },
      {
        threat: 'Fake educational websites',
        whatToWatchFor:
          'Look-alike websites with slight spelling changes offering admit cards, exam results, or discounted course certificates.',
        safeHabit:
          'Check the web address carefully (look for official .gov.in, .ac.in, or .edu domains) before entering Aadhaar, roll numbers, or payments.',
      },
    ],
    familyTip:
      'Before paying any fee for a job, course, or internship found on WhatsApp or Telegram, double-check the company’s official domain and ask a parent or mentor.',
  },
  first_time_users: {
    key: 'first_time_users',
    title: 'Safety Guidance for First-Time Smartphone Users',
    subtitle: 'Easy everyday rules for WhatsApp messages, links, UPI payments, and customer care calls.',
    topThreats: [
      {
        threat: 'Suspicious WhatsApp messages',
        whatToWatchFor:
          'Unknown numbers sending urgent warnings, free gift offers, or APK files (like "wedding-card.apk" or "bank-update.apk").',
        safeHabit:
          'Never tap unknown files or forward unverified warning messages. If you do not know the sender, ignore or block them.',
      },
      {
        threat: 'Unknown links',
        whatToWatchFor:
          'Shortened or unfamiliar links in SMS or WhatsApp promising cashback, electricity bill updates, or parcel redelivery.',
        safeHabit:
          'Do not open links from unknown senders. Open the official app you already use to check bills or deliveries.',
      },
      {
        threat: 'UPI payment requests',
        whatToWatchFor:
          'Someone buying an item from you online and sending a QR code or "Collect Request", saying "Enter your UPI PIN to receive money".',
        safeHabit:
          'You NEVER enter your UPI PIN or scan a QR code to RECEIVE money. Entering your PIN always SENDS money out of your bank.',
      },
      {
        threat: 'Fake customer support calls',
        whatToWatchFor:
          'Phone numbers found in random internet search results or social media comments claiming to be bank, UPI, or courier customer care.',
        safeHabit:
          'Find customer support numbers only inside the official app or on the official company website—never from random search snippets.',
      },
    ],
    familyTip:
      'Keep one simple habit: never enter your UPI PIN when someone on the phone is instructing you step by step.',
  },
};

export const AWARENESS_TOPICS: AwarenessTopic[] = [
  {
    id: 'digital-arrest',
    title: 'Digital Arrest Awareness',
    shortTitle: 'Digital Arrest',
    whatItLooksLike:
      'A caller claims to be from Mumbai Police, CBI, Narcotics, ED, or TRAI and says a parcel, bank account, or SIM card in your name is linked to a crime. They move you onto a WhatsApp or Skype video call and tell you that you are under "digital arrest".',
    howScammersManipulate:
      'They wear fake uniforms, show forged arrest warrants with your name, forbid you from disconnecting or talking to family, and keep you scared until you transfer money to a "government verification account".',
    realisticExample:
      '"Inspector Sharma speaking. A parcel with illegal drugs was caught under your Aadhaar. Stay on this video call with your camera on and transfer Rs. 95,000 for RBI clearance within 30 minutes, or local police will arrest you."',
    warningSigns: [
      'Caller claims you are under "digital arrest" or must stay on video call',
      'Orders you not to inform your spouse, children, or friends',
      'Demands money transfer to "verify" innocence or clear a case',
    ],
    staySafeSteps: [
      'Hang up immediately—no Indian police agency or court conducts digital arrests over video calls.',
      'Do not transfer money to any "verification" or "RBI safe" account.',
      'Tell a trusted family member right away and report the number at cybercrime.gov.in or 1930.',
    ],
  },
  {
    id: 'upi-fraud',
    title: 'UPI Fraud Awareness',
    shortTitle: 'UPI Fraud',
    whatItLooksLike:
      'A stranger sends you a UPI collect request or QR code while pretending to send you a refund, cashback, prize, or payment for an item you are selling online.',
    howScammersManipulate:
      'They rush you on the phone and tell you that entering your UPI PIN is required to "accept" or "claim" the money into your account.',
    realisticExample:
      '"Sir, I am sending Rs. 8,000 for the sofa you listed. Just scan this QR code and enter your UPI PIN so the money enters your bank account."',
    warningSigns: [
      'Being asked to enter your UPI PIN to receive money',
      'Receiving a "Pay" or "Collect" notification when expecting a credit',
      'Caller staying on the line telling you which buttons to tap quickly',
    ],
    staySafeSteps: [
      'Remember the golden rule: UPI PIN is ONLY needed to send money, never to receive money.',
      'Decline any unexpected UPI collect requests immediately.',
      'If money is debited fraudulently, call 1930 and your bank right away.',
    ],
  },
  {
    id: 'fake-bank-kyc',
    title: 'Fake Bank & KYC Messages',
    shortTitle: 'Bank & KYC',
    whatItLooksLike:
      'An SMS or WhatsApp alert warning that your bank account, NetBanking, PAN, or FASTag will be blocked tonight unless you click a link to update KYC.',
    howScammersManipulate:
      'They use official-sounding bank names and tight midnight deadlines so fear of losing access to your savings pushes you to enter your login, ATM PIN, and OTP on a fake page.',
    realisticExample:
      '"URGENT: Your bank account will be frozen at 11:59 PM today due to pending PAN KYC. Update immediately at http://bank-kyc-update-in.com"',
    warningSigns: [
      'Threats of immediate account suspension unless you click a link today',
      'Unfamiliar website addresses that do not match your bank’s official domain',
      'Forms asking for ATM PIN, CVV, NetBanking password, or OTP',
    ],
    staySafeSteps: [
      'Never click links inside SMS or WhatsApp messages to update KYC.',
      'Open your official bank app directly or visit your bank branch to check if anything is needed.',
      'Never enter your ATM PIN or OTP on any web link.',
    ],
  },
  {
    id: 'ai-voice-cloning',
    title: 'AI Voice Cloning Scams',
    shortTitle: 'AI Voice Cloning',
    whatItLooksLike:
      'You receive a short, panicked phone call or voice note from an unknown number that sounds remarkably like your child, parent, or friend crying for urgent money.',
    howScammersManipulate:
      'Scammers can copy a few seconds of someone’s voice from social media videos or normal phone calls to generate a convincing fake voice clip, then create panic so you transfer money before checking.',
    realisticExample:
      'A brief voice note sounding like your cousin says: "I lost my phone and had an accident, please send Rs. 15,000 to this medical UPI right now, don’t tell Mom yet!"',
    warningSigns: [
      'Calls from an unknown or "friend’s" number claiming a sudden crisis',
      'Very short audio with background noise and refusal to answer a normal callback',
      'Urgent request to send money to a stranger’s UPI or bank account',
    ],
    staySafeSteps: [
      'Hang up and call your relative directly on their regular saved phone number.',
      'Ask a personal family question that only your real relative would know.',
      'Remember that transcript tools cannot detect cloned voices—always verify through a direct callback.',
    ],
  },
  {
    id: 'fake-jobs',
    title: 'Fake Job & Internship Offers',
    shortTitle: 'Fake Jobs',
    whatItLooksLike:
      'An email or WhatsApp message offering a high-paying work-from-home job, part-time task income, or big-company internship without a proper interview.',
    howScammersManipulate:
      'They exploit excitement and competition ("only 3 seats left today") to make candidates pay a "refundable" security deposit, laptop fee, or task recharge.',
    realisticExample:
      '"Congratulations! You are selected for Remote Data Analyst (Rs. 65,000/month). Pay Rs. 2,999 refundable laptop verification fee within 2 hours to confirm your offer."',
    warningSigns: [
      'Asking candidates to pay registration, training, or equipment fees upfront',
      'Communication from free Gmail/WhatsApp numbers instead of an official company domain',
      'Job offer given immediately without a real interview',
    ],
    staySafeSteps: [
      'Never pay money to get a job or internship.',
      'Verify openings on the company’s official careers website.',
      'Do not send Aadhaar, PAN, or bank passbook photos to unverified recruiters.',
    ],
  },
  {
    id: 'online-shopping',
    title: 'Online Shopping Scams',
    shortTitle: 'Shopping Scams',
    whatItLooksLike:
      'Social media ads or forwarded links offering expensive phones, sarees, shoes, or electronics at 70%–90% off with a countdown timer, requiring prepaid UPI payment.',
    howScammersManipulate:
      'Heavy discounts and fake "limited stock" timers push shoppers to pay quickly on unknown websites that either never deliver or ship empty boxes.',
    realisticExample:
      'An ad on social media shows branded wireless earbuds worth Rs. 6,000 for Rs. 499 "Closing Sale Today Only — UPI Prepaid Only".',
    warningSigns: [
      'Unbelievable discounts (70%–90% off) on new branded items',
      'No Cash-on-Delivery option and no verifiable customer support address',
      'Recently created store links shared through random ads or WhatsApp forwards',
    ],
    staySafeSteps: [
      'Shop on trusted platforms or verified brand websites you type yourself.',
      'Check independent reviews and look for clear return policies and physical contact details.',
      'Prefer Cash on Delivery or secure card payment gateways when trying an unfamiliar store.',
    ],
  },
  {
    id: 'fake-emergency',
    title: 'Fake Emergency Calls',
    shortTitle: 'Emergency Calls',
    whatItLooksLike:
      'Someone calls or messages pretending to be a relative, doctor, or police officer saying a loved one has been hospitalized or detained and needs money immediately.',
    howScammersManipulate:
      'Emotional shock and fear for a family member’s safety make people act fast without checking whether the relative is actually safe.',
    realisticExample:
      '"Your brother met with an accident near the highway. The hospital needs Rs. 25,000 advance right now on this UPI before starting surgery."',
    warningSigns: [
      'Caller insists you keep the line open or do not call the relative directly',
      'Requests payment to an unrelated personal UPI ID',
      'Gives vague details about which hospital or doctor is treating them',
    ],
    staySafeSteps: [
      'Take a deep breath and call your relative directly on their saved phone number.',
      'Call another family member nearby to check where your relative is.',
      'Never send emergency money to an unverified personal UPI ID before speaking to your family.',
    ],
  },
  {
    id: 'otp-pin-protection',
    title: 'OTP & PIN Protection',
    shortTitle: 'OTP & PIN Safety',
    whatItLooksLike:
      'A polite caller claiming to be from your bank, electricity board, courier company, or mobile network asks for a quick verification code (OTP) sent to your SMS.',
    howScammersManipulate:
      'They sound calm and routine ("just tell me the 6-digit code to reschedule your parcel" or "to stop an auto-debit"), hiding the fact that the OTP actually authorizes a bank transfer or SIM swap.',
    realisticExample:
      '"Hello Ma’am, your parcel could not be delivered. Please share the 6-digit code just sent to your phone so our delivery boy can confirm your address."',
    warningSigns: [
      'Anyone asking for an OTP, ATM PIN, UPI PIN, or NetBanking password over call or chat',
      'SMS text actually mentions a bank transaction, card limit, or login—not a parcel',
      'Caller insists the code expires in 30 seconds',
    ],
    staySafeSteps: [
      'Read the full SMS text around every OTP—it tells you what the code is really approving.',
      'Never share an OTP, ATM PIN, CVV, or UPI PIN with anyone, even if they claim to be bank staff or police.',
      'If you accidentally shared an OTP, call your bank and 1930 immediately.',
    ],
  },
];

export const SAFETY_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    audience: 'Parents & Seniors',
    scenario:
      'You receive an SMS saying: "Your bank account will be blocked tonight at 11:59 PM. Click this link to update your PAN KYC."',
    question: 'What is the safest thing to do?',
    options: [
      'Click the link right away and enter your details so your account stays open',
      'Ignore the link and check directly inside your official bank app or branch',
      'Reply to the SMS with your PAN number and date of birth',
      'Call the mobile number written inside the SMS',
    ],
    correctIndex: 1,
    explanation:
      'Banks do not send threatening last-minute SMS links asking for PINs or logins. Always check directly inside your official bank app or visit the branch.',
    improvementTip: 'Never click KYC links in SMS or WhatsApp; always open your official bank app directly.',
  },
  {
    id: 'q2',
    audience: 'Everyone',
    scenario:
      'A video caller wearing a police uniform says your Aadhaar was used in a drug parcel and tells you that you are under "digital arrest" and must not tell your family.',
    question: 'What should you do?',
    options: [
      'Stay on the video call and pay the verification deposit to clear your name',
      'Keep quiet and do not tell your family as instructed',
      'Disconnect the call immediately, inform your family, and report on 1930 or cybercrime.gov.in',
      'Share your bank balance screenshot so they see you are innocent',
    ],
    correctIndex: 2,
    explanation:
      'There is no such thing as "digital arrest" in Indian law. Real police never ask you to stay on a video call or transfer money for clearance.',
    improvementTip: 'Remember that digital arrest calls are always scams—hang up and talk to your family immediately.',
  },
  {
    id: 'q3',
    audience: 'First-Time Smartphone Users',
    scenario:
      'You are selling an old bicycle online. A buyer says they are sending Rs. 4,000 via UPI and sends you a QR code, saying "Scan and enter your UPI PIN to receive the money."',
    question: 'Should you enter your UPI PIN?',
    options: [
      'Yes, because scanning the QR code lets the money enter your bank',
      'No—you never enter your UPI PIN or scan a QR code to receive money',
      'Yes, if the buyer sounds polite on the phone',
      'Enter the PIN only if the amount shown is Rs. 4,000',
    ],
    correctIndex: 1,
    explanation:
      'Entering your UPI PIN always sends money out of your bank account. Receiving money into your account never requires your PIN.',
    improvementTip: 'Never enter your UPI PIN or scan a QR code to receive money.',
  },
  {
    id: 'q4',
    audience: 'Students',
    scenario:
      'You receive an email offering a work-from-home internship at a top IT company with Rs. 40,000 stipend. They ask for Rs. 1,500 as a "refundable laptop security deposit" today.',
    question: 'What does this indicate?',
    options: [
      'A normal company policy for remote work',
      'A likely job/internship scam—real employers do not charge candidates to get hired',
      'A guaranteed job if you pay within 1 hour',
      'Safe as long as they promise it is refundable',
    ],
    correctIndex: 1,
    explanation:
      'Legitimate employers never ask students or job seekers to pay registration, laptop, or security fees before hiring.',
    improvementTip: 'Never pay upfront fees for jobs, internships, or scholarships.',
  },
  {
    id: 'q5',
    audience: 'Grandparents & Parents',
    scenario:
      'Someone claiming to be your cousin messages from an unknown number saying they had an accident and need Rs. 20,000 urgently on a stranger’s UPI ID. They say "Please don’t call right now."',
    question: 'What is the safest step?',
    options: [
      'Send half the money right away to help quickly',
      'Call your cousin directly on their regular saved phone number or check with other family members',
      'Reply asking for their bank passbook photo',
      'Forward the UPI ID to your neighbors',
    ],
    correctIndex: 1,
    explanation:
      'Scammers impersonate relatives from unknown numbers and tell you not to call so you cannot check the truth. Always call your relative on their known saved number first.',
    improvementTip: 'Verify family emergency requests by calling your relative on their saved number first.',
  },
  {
    id: 'q6',
    audience: 'Seniors & Parents',
    scenario:
      'A helpful-sounding caller claiming to be from your electricity company asks you to install "AnyDesk" or "TeamViewer" so they can help update your bill.',
    question: 'Why is this dangerous?',
    options: [
      'It only slows down your phone battery',
      'Remote-access apps let the caller see and control your phone screen, including banking apps and OTPs',
      'It updates your electricity meter automatically',
      'It is safe as long as you stay on speakerphone',
    ],
    correctIndex: 1,
    explanation:
      'Remote-access / screen-sharing apps allow strangers to watch your screen and steal bank logins or approve transactions.',
    improvementTip: 'Never install screen-sharing or remote-access apps when told to by an unknown caller.',
  },
  {
    id: 'q7',
    audience: 'Everyone',
    scenario:
      'A courier delivery caller says your parcel is waiting outside and asks you to read out a 6-digit OTP just sent to your phone to confirm delivery.',
    question: 'What should you do first?',
    options: [
      'Read out the 6-digit code quickly so the delivery person does not leave',
      'Never share an OTP without checking what the SMS is actually for—bank and login OTPs should never be shared',
      'Share only the first 3 digits',
      'Give them your ATM PIN instead',
    ],
    correctIndex: 1,
    explanation:
      'Scammers disguise bank transaction or account-takeover OTPs as courier or address confirmation codes. Never share bank or login OTPs with callers.',
    improvementTip: 'Read every OTP SMS carefully and never share banking or account OTPs over the phone.',
  },
  {
    id: 'q8',
    audience: 'Everyone',
    scenario:
      'A family member realizes they accidentally shared an OTP and Rs. 35,000 was just debited from their bank account.',
    question: 'What should they do immediately?',
    options: [
      'Wait 3 days to see if the money comes back automatically',
      'Call the national cybercrime helpline 1930 immediately, report at cybercrime.gov.in, and call the bank’s official helpline to freeze accounts',
      'Reply to the scammer asking them to return the money',
      'Delete the bank SMS alerts so no one worries',
    ],
    correctIndex: 1,
    explanation:
      'Quick reporting in the first few hours gives banks and cybercrime teams the best chance to freeze stolen funds. Always keep screenshots and transaction IDs.',
    improvementTip: 'Keep 1930 and cybercrime.gov.in handy and act immediately if money is lost.',
  },
  {
    id: 'q9',
    audience: 'Students & Families',
    scenario:
      'You hear a short 4-second voice note from an unknown number that sounds like your uncle asking for urgent money, followed by silence when you try to call back.',
    question: 'Can you assume it is definitely your uncle because the voice sounded familiar?',
    options: [
      'Yes, voice recordings cannot be faked',
      'No—short voices can be cloned with AI or impersonated; always verify by calling his saved number or meeting/speaking directly',
      'Yes, if the message uses your nickname',
      'Only if the profile picture shows his face',
    ],
    correctIndex: 1,
    explanation:
      'Scammers can clone short voice clips using AI tools or steal profile photos. Always verify directly using a known trusted phone number.',
    improvementTip: 'Do not trust voice notes from unknown numbers alone—call the person on their saved number.',
  },
  {
    id: 'q10',
    audience: 'First-Time Smartphone Users',
    scenario:
      'You need your bank’s customer care number because a card transaction failed. Where is the safest place to find the number?',
    question: 'Which source should you trust?',
    options: [
      'The first phone number posted in a public comment on social media',
      'The official customer care number printed on the back of your debit/credit card or inside the official bank app',
      'A sponsored ad result from an unfamiliar website',
      'A number forwarded in a WhatsApp group',
    ],
    correctIndex: 1,
    explanation:
      'Scammers plant fake customer care numbers in search ads and social media comments. Always use the number printed on your physical bank card or inside the official app.',
    improvementTip: 'Use only customer care numbers from your physical bank card or official bank app.',
  },
];

export const FAMILY_CHECKLIST_ITEMS: ChecklistItem[] = [
  {
    id: 'otp-pin',
    label: 'Never share OTP or UPI PIN',
    helperText: 'No bank, courier, or government officer ever needs your OTP or PIN.',
  },
  {
    id: 'remote-apps',
    label: 'Never install unknown remote-access applications',
    helperText: 'Avoid installing AnyDesk, TeamViewer, or QuickSupport on a stranger’s request.',
  },
  {
    id: 'verify-callers',
    label: 'Verify suspicious callers independently',
    helperText: 'Hang up and call back using a saved family number or official bank card number.',
  },
  {
    id: 'no-pressure-money',
    label: 'Never transfer money under pressure',
    helperText: 'Pause whenever someone creates panic, secrecy, or a strict countdown deadline.',
  },
  {
    id: 'official-apps',
    label: 'Use official banking applications',
    helperText: 'Check balances, KYC, and support only inside official apps—never via SMS links.',
  },
  {
    id: 'avoid-links',
    label: 'Avoid suspicious links',
    helperText: 'Do not tap shortened links, prize links, or unknown APK files in messages.',
  },
  {
    id: 'discuss-family',
    label: 'Discuss suspicious requests with a trusted family member',
    helperText: 'A quick 30-second check with family breaks a scammer’s secrecy trap.',
  },
];

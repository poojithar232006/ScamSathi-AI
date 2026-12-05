import type { SampleScenario } from '../types/scam';

export const SAMPLE_SCENARIOS: SampleScenario[] = [
  {
    id: 'digital-arrest',
    title: 'Fake Digital Arrest Call',
    shortLabel: 'Digital Arrest Call',
    channel: 'call_transcript',
    description: 'Caller posing as Mumbai Crime Branch / CBI claiming a seized parcel and demanding a video call.',
    content:
      'Caller: Good afternoon. I am Inspector Vikram Rathore calling from Mumbai Cyber Crime Branch. An international FedEx parcel booked in your name with your Aadhaar number was intercepted at Delhi Airport containing illegal passports and 400 grams of narcotic substances. A non-bailable warrant is being processed in your name. Do not disconnect this call and do not inform anyone in your family, because this is a confidential national security investigation. You are now under digital arrest. Stay on Skype video call with your camera on and transfer Rs. 1,45,000 into the RBI verification account within 45 minutes for clearance, otherwise local police will reach your home to arrest you.',
  },
  {
    id: 'bank-kyc',
    title: 'Fake Bank KYC Suspension SMS',
    shortLabel: 'Bank KYC Block SMS',
    channel: 'sms',
    description: 'Urgent SMS warning that your bank account will be frozen tonight unless you update KYC via a link.',
    content:
      'URGENT ALERT: Dear Customer, your SBI YONO NetBanking and Debit Card will be permanently BLOCKED today at 11:59 PM because your PAN Card and Aadhaar KYC verification has expired. To avoid account freeze and Rs. 2,500 penalty, immediately update your KYC details at http://sbi-kyc-verify-portal.in/login and enter your registered mobile number, ATM PIN, and 6-digit OTP sent to your phone.',
  },
  {
    id: 'relative-emergency',
    title: 'Relative Urgent Money Request',
    shortLabel: 'Relative Emergency',
    channel: 'whatsapp',
    description: 'Message from an unknown number claiming to be a family member in an accident needing instant UPI.',
    content:
      'Hi Beta, this is Mama ji. My phone battery died and it fell in water so I am messaging you from my friend’s number. I just met with a minor road accident near the highway toll and the hospital needs Rs. 28,000 advance deposit right now before starting treatment. My UPI app is blocked because of the new SIM. Please do not call me right now because the doctor is inside, just send Rs. 28,000 urgently to this UPI ID: ramesh.clinic99@okaxis and I will return it tonight as soon as I reach home.',
  },
  {
    id: 'job-fee',
    title: 'Fake Job Offer Registration Fee',
    shortLabel: 'Job Registration Fee',
    channel: 'email',
    description: 'High-paying work-from-home offer requiring refundable security deposit or training kit fee.',
    content:
      'Congratulations! Your resume has been shortlisted by Tata Consultancy Services HR Recruitment Desk for the Remote Data Analyst role (Salary: Rs. 68,000/month, Work From Home, Laptop provided). Because 140 candidates applied for 4 final slots, your offer letter will expire in 3 hours. To lock your seat and dispatch your company laptop today, please pay a 100% refundable security and document verification fee of Rs. 3,499 via UPI to hr-onboarding-desk@ybl and reply with your Aadhaar copy, PAN card photo, and bank passbook front page.',
  },
];

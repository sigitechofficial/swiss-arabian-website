import type { CheckoutQuestionOption } from "../types/checkout";

/**
 * A sample of the COUNTRY options exactly as the backend sends them (UAE-G671): output of
 * `storefrontQuestion` (backend `checkout-questions.core.ts`) for a UAE checkout with the
 * default pinned list, cut down to the countries the search tests need. The suggested group
 * (pinned) comes first, then the rest sorted by name; places with no permanent population
 * (e.g. British Indian Ocean Territory) are not sent.
 */
export const COUNTRY_OPTIONS_EN: CheckoutQuestionOption[] = [
  {"value": "AE", "label": "United Arab Emirates", "keywords": ["AE", "ARE", "UAE", "U.A.E", "Emirati", "Emarati", "Emirates", "Emirate", "Emiratis", "Emirati Arab", "United Arab Emirate", "United Arab Emirati", "امارات", "اماراتي", "الامارات العربيه", "دوله الامارات", "الإمارات العربية المتحدة"], "pinned": true},
  {"value": "IN", "label": "India", "keywords": ["IN", "IND", "Indian", "Indain", "Indan", "Indin", "Inidan", "Indien", "Indienne", "Bharat", "Bharatiya", "Hindustani", "Republic of India", "هندي", "هندستان", "الهند", "هندية"], "pinned": true},
  {"value": "PK", "label": "Pakistan", "keywords": ["PK", "PAK", "Pakistani", "Paki", "Paksitan", "Pakisthan", "Pakstan", "Pakistan citizen", "Islamic Republic of Pakistan", "پاکستان", "پاکستانی", "باكستان", "باكستاني", "باكستانية"], "pinned": true},
  {"value": "SA", "label": "Saudi Arabia", "keywords": ["SA", "SAU", "KSA", "SAR", "Saudi", "Saudia", "Saudi Arabian", "Saudia Arabia", "Saudi Arab", "Kingdom of Saudi Arabia", "Saoudien", "Saoudienne", "Saudian", "Suadi", "Sudia", "سعودي", "السعوديه", "المملكه العربيه السعوديه", "المملكه", "سعوديا", "المملكة العربية السعودية"], "pinned": true},
  {"value": "GB", "label": "United Kingdom", "keywords": ["GB", "GBR", "UK", "U.K", "British", "Britain", "Great Britain", "England", "English", "Scottish", "Scotland", "Welsh", "Wales", "Northern Irish", "Northern Ireland", "United Kingdom of Great Britain and Northern Ireland", "Britsh", "Brittish", "بريطانيا", "بريطاني", "انجلترا", "انجليزي", "المملكة المتحدة"], "pinned": true},
  {"value": "EG", "label": "Egypt", "keywords": ["EG", "EGY", "Egyptian", "Egyption", "Egyptain", "Egyptien", "Egyptienne", "Egypte", "Egypt Arab Republic", "Egipt", "Egebt", "Egyptian Arab", "مصر", "مصري", "مصرية"], "pinned": true},
  {"value": "PH", "label": "Philippines", "keywords": ["PH", "PHL", "PHIL", "Filipino", "Filipina", "Philippine", "Phillipine", "Phillipines", "Philipines", "Phillippines", "Philippino", "Pilipino", "Pilipina", "Pinoy", "Pinay", "فلبيني", "فلبين", "الفلبين", "فلبينية"], "pinned": true},
  {"value": "VG", "label": "British Virgin Islands", "keywords": ["VG", "VGB", "British Virgin Islander", "جزر فيرجن البريطانية"]},
  {"value": "HN", "label": "Honduras", "keywords": ["HN", "HND", "Honduran", "هندوراس", "هندوراسي", "هندوراسية"]},
  {"value": "KW", "label": "Kuwait", "keywords": ["KW", "KWT", "Kuwaiti", "Kuwaity", "Kuwaitie", "Kuwit", "Kuwiat", "Kuweit", "Kuw", "State of Kuwait", "كويتي", "الكويت", "كويتية"]},
  {"value": "OM", "label": "Oman", "keywords": ["OM", "OMN", "Omani", "Omanian", "Sultanate of Oman", "عماني", "سلطنه عمان", "عُمان", "عمانية"]},
  {"value": "QA", "label": "Qatar", "keywords": ["QA", "QAT", "Qatari", "Qatary", "Katar", "Qatarian", "State of Qatar", "قطري", "قطر", "قطرية"]},
  {"value": "UA", "label": "Ukraine", "keywords": ["UA", "UKR", "Ukrainian", "Ukranian", "Ukrainien", "Ukrainienne", "Ukraina", "أوكرانيا", "أوكراني", "أوكرانية"]},
  {"value": "US", "label": "United States", "keywords": ["US", "USA", "U.S.A", "U.S", "American", "America", "United States", "United States of America", "Americain", "Americaine", "امريكا", "امريكي", "الولايات المتحده", "الولايات المتحدة"]},
];

/** The same sample on an Arabic page (names in Arabic; English names among the keywords). */
export const COUNTRY_OPTIONS_AR: CheckoutQuestionOption[] = [
  {"value": "AE", "label": "الإمارات العربية المتحدة", "keywords": ["AE", "ARE", "UAE", "U.A.E", "Emirati", "Emarati", "Emirates", "Emirate", "Emiratis", "Emirati Arab", "United Arab Emirate", "United Arab Emirati", "امارات", "اماراتي", "الامارات العربيه", "دوله الامارات", "United Arab Emirates"], "pinned": true},
  {"value": "IN", "label": "الهند", "keywords": ["IN", "IND", "Indian", "Indain", "Indan", "Indin", "Inidan", "Indien", "Indienne", "Bharat", "Bharatiya", "Hindustani", "Republic of India", "هندي", "هندستان", "India", "هندية"], "pinned": true},
  {"value": "PK", "label": "باكستان", "keywords": ["PK", "PAK", "Pakistani", "Paki", "Paksitan", "Pakisthan", "Pakstan", "Pakistan citizen", "Islamic Republic of Pakistan", "پاکستان", "پاکستانی", "Pakistan", "باكستاني", "باكستانية"], "pinned": true},
  {"value": "SA", "label": "المملكة العربية السعودية", "keywords": ["SA", "SAU", "KSA", "SAR", "Saudi", "Saudia", "Saudi Arabian", "Saudia Arabia", "Saudi Arab", "Kingdom of Saudi Arabia", "Saoudien", "Saoudienne", "Saudian", "Suadi", "Sudia", "سعودي", "السعوديه", "المملكه العربيه السعوديه", "المملكه", "سعوديا", "Saudi Arabia"], "pinned": true},
  {"value": "GB", "label": "المملكة المتحدة", "keywords": ["GB", "GBR", "UK", "U.K", "British", "Britain", "Great Britain", "England", "English", "Scottish", "Scotland", "Welsh", "Wales", "Northern Irish", "Northern Ireland", "United Kingdom of Great Britain and Northern Ireland", "Britsh", "Brittish", "بريطانيا", "بريطاني", "انجلترا", "انجليزي", "United Kingdom"], "pinned": true},
  {"value": "EG", "label": "مصر", "keywords": ["EG", "EGY", "Egyptian", "Egyption", "Egyptain", "Egyptien", "Egyptienne", "Egypte", "Egypt Arab Republic", "Egipt", "Egebt", "Egyptian Arab", "Egypt", "مصري", "مصرية"], "pinned": true},
  {"value": "PH", "label": "الفلبين", "keywords": ["PH", "PHL", "PHIL", "Filipino", "Filipina", "Philippine", "Phillipine", "Phillipines", "Philipines", "Phillippines", "Philippino", "Pilipino", "Pilipina", "Pinoy", "Pinay", "فلبيني", "فلبين", "Philippines", "فلبينية"], "pinned": true},
  {"value": "KW", "label": "الكويت", "keywords": ["KW", "KWT", "Kuwaiti", "Kuwaity", "Kuwaitie", "Kuwit", "Kuwiat", "Kuweit", "Kuw", "State of Kuwait", "كويتي", "Kuwait", "كويتية"]},
  {"value": "US", "label": "الولايات المتحدة", "keywords": ["US", "USA", "U.S.A", "U.S", "American", "America", "United States", "United States of America", "Americain", "Americaine", "امريكا", "امريكي", "الولايات المتحده"]},
  {"value": "UA", "label": "أوكرانيا", "keywords": ["UA", "UKR", "Ukrainian", "Ukranian", "Ukrainien", "Ukrainienne", "Ukraina", "Ukraine", "أوكراني", "أوكرانية"]},
  {"value": "VG", "label": "جزر فيرجن البريطانية", "keywords": ["VG", "VGB", "British Virgin Islander", "British Virgin Islands"]},
  {"value": "OM", "label": "عُمان", "keywords": ["OM", "OMN", "Omani", "Omanian", "Sultanate of Oman", "عماني", "سلطنه عمان", "Oman", "عمانية"]},
  {"value": "QA", "label": "قطر", "keywords": ["QA", "QAT", "Qatari", "Qatary", "Katar", "Qatarian", "State of Qatar", "قطري", "Qatar", "قطرية"]},
  {"value": "HN", "label": "هندوراس", "keywords": ["HN", "HND", "Honduran", "Honduras", "هندوراسي", "هندوراسية"]},
];

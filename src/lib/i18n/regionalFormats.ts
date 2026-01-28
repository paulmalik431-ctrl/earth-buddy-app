import { RegionalFormat } from './types';

// Regional formatting by country code
export const regionalFormats: Record<string, RegionalFormat> = {
  // Americas
  US: {
    dateFormat: "MM/DD/YYYY",
    timeFormat: "12h",
    numberSeparators: { decimal: ".", thousands: "," },
    currencySymbol: "$",
    currencyPosition: "before",
  },
  CA: {
    dateFormat: "YYYY-MM-DD",
    timeFormat: "12h",
    numberSeparators: { decimal: ".", thousands: "," },
    currencySymbol: "$",
    currencyPosition: "before",
  },
  MX: {
    dateFormat: "DD/MM/YYYY",
    timeFormat: "12h",
    numberSeparators: { decimal: ".", thousands: "," },
    currencySymbol: "$",
    currencyPosition: "before",
  },
  BR: {
    dateFormat: "DD/MM/YYYY",
    timeFormat: "24h",
    numberSeparators: { decimal: ",", thousands: "." },
    currencySymbol: "R$",
    currencyPosition: "before",
  },
  AR: {
    dateFormat: "DD/MM/YYYY",
    timeFormat: "24h",
    numberSeparators: { decimal: ",", thousands: "." },
    currencySymbol: "$",
    currencyPosition: "before",
  },
  
  // Europe
  GB: {
    dateFormat: "DD/MM/YYYY",
    timeFormat: "24h",
    numberSeparators: { decimal: ".", thousands: "," },
    currencySymbol: "£",
    currencyPosition: "before",
  },
  DE: {
    dateFormat: "DD.MM.YYYY",
    timeFormat: "24h",
    numberSeparators: { decimal: ",", thousands: "." },
    currencySymbol: "€",
    currencyPosition: "after",
  },
  FR: {
    dateFormat: "DD/MM/YYYY",
    timeFormat: "24h",
    numberSeparators: { decimal: ",", thousands: " " },
    currencySymbol: "€",
    currencyPosition: "after",
  },
  ES: {
    dateFormat: "DD/MM/YYYY",
    timeFormat: "24h",
    numberSeparators: { decimal: ",", thousands: "." },
    currencySymbol: "€",
    currencyPosition: "after",
  },
  IT: {
    dateFormat: "DD/MM/YYYY",
    timeFormat: "24h",
    numberSeparators: { decimal: ",", thousands: "." },
    currencySymbol: "€",
    currencyPosition: "after",
  },
  PT: {
    dateFormat: "DD/MM/YYYY",
    timeFormat: "24h",
    numberSeparators: { decimal: ",", thousands: " " },
    currencySymbol: "€",
    currencyPosition: "after",
  },
  NL: {
    dateFormat: "DD-MM-YYYY",
    timeFormat: "24h",
    numberSeparators: { decimal: ",", thousands: "." },
    currencySymbol: "€",
    currencyPosition: "before",
  },
  PL: {
    dateFormat: "DD.MM.YYYY",
    timeFormat: "24h",
    numberSeparators: { decimal: ",", thousands: " " },
    currencySymbol: "zł",
    currencyPosition: "after",
  },
  RU: {
    dateFormat: "DD.MM.YYYY",
    timeFormat: "24h",
    numberSeparators: { decimal: ",", thousands: " " },
    currencySymbol: "₽",
    currencyPosition: "after",
  },
  CH: {
    dateFormat: "DD.MM.YYYY",
    timeFormat: "24h",
    numberSeparators: { decimal: ".", thousands: "'" },
    currencySymbol: "CHF",
    currencyPosition: "before",
  },
  SE: {
    dateFormat: "YYYY-MM-DD",
    timeFormat: "24h",
    numberSeparators: { decimal: ",", thousands: " " },
    currencySymbol: "kr",
    currencyPosition: "after",
  },
  NO: {
    dateFormat: "DD.MM.YYYY",
    timeFormat: "24h",
    numberSeparators: { decimal: ",", thousands: " " },
    currencySymbol: "kr",
    currencyPosition: "after",
  },
  DK: {
    dateFormat: "DD-MM-YYYY",
    timeFormat: "24h",
    numberSeparators: { decimal: ",", thousands: "." },
    currencySymbol: "kr",
    currencyPosition: "after",
  },
  FI: {
    dateFormat: "DD.MM.YYYY",
    timeFormat: "24h",
    numberSeparators: { decimal: ",", thousands: " " },
    currencySymbol: "€",
    currencyPosition: "after",
  },
  
  // Asia
  JP: {
    dateFormat: "YYYY/MM/DD",
    timeFormat: "24h",
    numberSeparators: { decimal: ".", thousands: "," },
    currencySymbol: "¥",
    currencyPosition: "before",
  },
  CN: {
    dateFormat: "YYYY-MM-DD",
    timeFormat: "24h",
    numberSeparators: { decimal: ".", thousands: "," },
    currencySymbol: "¥",
    currencyPosition: "before",
  },
  KR: {
    dateFormat: "YYYY-MM-DD",
    timeFormat: "24h",
    numberSeparators: { decimal: ".", thousands: "," },
    currencySymbol: "₩",
    currencyPosition: "before",
  },
  IN: {
    dateFormat: "DD/MM/YYYY",
    timeFormat: "12h",
    numberSeparators: { decimal: ".", thousands: "," },
    currencySymbol: "₹",
    currencyPosition: "before",
  },
  ID: {
    dateFormat: "DD/MM/YYYY",
    timeFormat: "24h",
    numberSeparators: { decimal: ",", thousands: "." },
    currencySymbol: "Rp",
    currencyPosition: "before",
  },
  TH: {
    dateFormat: "DD/MM/YYYY",
    timeFormat: "24h",
    numberSeparators: { decimal: ".", thousands: "," },
    currencySymbol: "฿",
    currencyPosition: "before",
  },
  VN: {
    dateFormat: "DD/MM/YYYY",
    timeFormat: "24h",
    numberSeparators: { decimal: ",", thousands: "." },
    currencySymbol: "₫",
    currencyPosition: "after",
  },
  MY: {
    dateFormat: "DD/MM/YYYY",
    timeFormat: "12h",
    numberSeparators: { decimal: ".", thousands: "," },
    currencySymbol: "RM",
    currencyPosition: "before",
  },
  SG: {
    dateFormat: "DD/MM/YYYY",
    timeFormat: "12h",
    numberSeparators: { decimal: ".", thousands: "," },
    currencySymbol: "$",
    currencyPosition: "before",
  },
  PH: {
    dateFormat: "MM/DD/YYYY",
    timeFormat: "12h",
    numberSeparators: { decimal: ".", thousands: "," },
    currencySymbol: "₱",
    currencyPosition: "before",
  },
  
  // Middle East & Africa
  AE: {
    dateFormat: "DD/MM/YYYY",
    timeFormat: "12h",
    numberSeparators: { decimal: ".", thousands: "," },
    currencySymbol: "د.إ",
    currencyPosition: "before",
  },
  SA: {
    dateFormat: "DD/MM/YYYY",
    timeFormat: "12h",
    numberSeparators: { decimal: ".", thousands: "," },
    currencySymbol: "﷼",
    currencyPosition: "before",
  },
  EG: {
    dateFormat: "DD/MM/YYYY",
    timeFormat: "12h",
    numberSeparators: { decimal: ".", thousands: "," },
    currencySymbol: "ج.م",
    currencyPosition: "before",
  },
  ZA: {
    dateFormat: "YYYY/MM/DD",
    timeFormat: "24h",
    numberSeparators: { decimal: ",", thousands: " " },
    currencySymbol: "R",
    currencyPosition: "before",
  },
  NG: {
    dateFormat: "DD/MM/YYYY",
    timeFormat: "12h",
    numberSeparators: { decimal: ".", thousands: "," },
    currencySymbol: "₦",
    currencyPosition: "before",
  },
  KE: {
    dateFormat: "DD/MM/YYYY",
    timeFormat: "24h",
    numberSeparators: { decimal: ".", thousands: "," },
    currencySymbol: "KSh",
    currencyPosition: "before",
  },
  TZ: {
    dateFormat: "DD/MM/YYYY",
    timeFormat: "24h",
    numberSeparators: { decimal: ".", thousands: "," },
    currencySymbol: "TSh",
    currencyPosition: "before",
  },
  
  // Australia & Oceania
  AU: {
    dateFormat: "DD/MM/YYYY",
    timeFormat: "12h",
    numberSeparators: { decimal: ".", thousands: "," },
    currencySymbol: "$",
    currencyPosition: "before",
  },
  NZ: {
    dateFormat: "DD/MM/YYYY",
    timeFormat: "12h",
    numberSeparators: { decimal: ".", thousands: "," },
    currencySymbol: "$",
    currencyPosition: "before",
  },
};

// Default format (US English)
const defaultFormat: RegionalFormat = {
  dateFormat: "DD/MM/YYYY",
  timeFormat: "24h",
  numberSeparators: { decimal: ".", thousands: "," },
  currencySymbol: "$",
  currencyPosition: "before",
};

// Get regional format for a country
export const getRegionalFormat = (countryCode: string): RegionalFormat => {
  return regionalFormats[countryCode] || defaultFormat;
};

// Format a number according to regional settings
export const formatNumber = (value: number, countryCode: string): string => {
  const format = getRegionalFormat(countryCode);
  const parts = value.toFixed(2).split(".");
  const integerPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, format.numberSeparators.thousands);
  const decimalPart = parts[1];
  return `${integerPart}${format.numberSeparators.decimal}${decimalPart}`;
};

// Format currency according to regional settings
export const formatCurrency = (value: number, countryCode: string): string => {
  const format = getRegionalFormat(countryCode);
  const formattedNumber = formatNumber(value, countryCode);
  
  if (format.currencyPosition === "before") {
    return `${format.currencySymbol}${formattedNumber}`;
  } else {
    return `${formattedNumber} ${format.currencySymbol}`;
  }
};

// Format date according to regional settings
export const formatDate = (date: Date, countryCode: string): string => {
  const format = getRegionalFormat(countryCode);
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  
  return format.dateFormat
    .replace("DD", day)
    .replace("MM", month)
    .replace("YYYY", String(year));
};

// Format time according to regional settings
export const formatTime = (date: Date, countryCode: string): string => {
  const format = getRegionalFormat(countryCode);
  
  if (format.timeFormat === "12h") {
    return date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
  } else {
    return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
  }
};

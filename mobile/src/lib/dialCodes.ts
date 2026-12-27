// Country calling codes for the phone sign-in field, picked from the phone's
// region. The user can still type any other code.
const CODES: Record<string, string> = {
  KE: '254', TZ: '255', UG: '256', RW: '250', BI: '257', ET: '251', SO: '252', SS: '211', SD: '249',
  NG: '234', GH: '233', CI: '225', SN: '221', CM: '237', CD: '243', CG: '242', ZA: '27', ZM: '260',
  ZW: '263', MW: '265', MZ: '258', BW: '267', NA: '264', AO: '244', MA: '212', DZ: '213', TN: '216',
  EG: '20', LY: '218', ML: '223', BF: '226', NE: '227', TG: '228', BJ: '229', LR: '231', SL: '232',
  GM: '220', GN: '224', MG: '261', MU: '230',
  US: '1', CA: '1', MX: '52', BR: '55', AR: '54', CO: '57', CL: '56', PE: '51', VE: '58', EC: '593',
  GB: '44', IE: '353', FR: '33', DE: '49', IT: '39', ES: '34', PT: '351', NL: '31', BE: '32', CH: '41',
  AT: '43', SE: '46', NO: '47', DK: '45', FI: '358', PL: '48', RO: '40', GR: '30', TR: '90', UA: '380', RU: '7',
  AE: '971', SA: '966', QA: '974', KW: '965', OM: '968', BH: '973', IL: '972', JO: '962', LB: '961', IQ: '964', IR: '98',
  IN: '91', PK: '92', BD: '880', LK: '94', NP: '977', CN: '86', HK: '852', JP: '81', KR: '82', TW: '886',
  ID: '62', MY: '60', SG: '65', TH: '66', VN: '84', PH: '63', AU: '61', NZ: '64',
};

export function dialCodeFor(region: string | null | undefined): string {
  return `+${CODES[(region ?? '').toUpperCase()] ?? '254'}`;
}

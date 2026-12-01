/**
 * Enum mappings for ISO 3166-1 alpha-2 country codes and numeric-to-alpha-2 country lookups.
 *
 * Responsibilities:
 * - Defines a frozen `ISOCountryCode` map of two-letter country codes (`AD` through `ZW`).
 * - Maps three-digit ISO numeric country codes (such as those returned by IGDB company records) to `ISOCountryCode` values.
 *
 * Dependencies: None
 * Used by: ../managers/utils, ./initializationErrorHandler
 */
const ISOCountryCode = Object.freeze({
    AD: 'AD', AE: 'AE', AF: 'AF', AG: 'AG', AI: 'AI', AL: 'AL', AM: 'AM', AO: 'AO', AQ: 'AQ', AR: 'AR', AS: 'AS', AT: 'AT', AU: 'AU', AW: 'AW', AX: 'AX', AZ: 'AZ',
    BA: 'BA', BB: 'BB', BD: 'BD', BE: 'BE', BF: 'BF', BG: 'BG', BH: 'BH', BI: 'BI', BJ: 'BJ', BL: 'BL', BM: 'BM', BN: 'BN', BO: 'BO', BQ: 'BQ', BR: 'BR', BS: 'BS', BT: 'BT', BV: 'BV', BW: 'BW', BY: 'BY', BZ: 'BZ',
    CA: 'CA', CC: 'CC', CD: 'CD', CF: 'CF', CG: 'CG', CH: 'CH', CI: 'CI', CK: 'CK', CL: 'CL', CM: 'CM', CN: 'CN', CO: 'CO', CR: 'CR', CU: 'CU', CV: 'CV', CW: 'CW', CX: 'CX', CY: 'CY', CZ: 'CZ',
    DE: 'DE', DJ: 'DJ', DK: 'DK', DM: 'DM', DO: 'DO', DZ: 'DZ',
    EC: 'EC', EE: 'EE', EG: 'EG', EH: 'EH', ER: 'ER', ES: 'ES', ET: 'ET',
    FI: 'FI', FJ: 'FJ', FK: 'FK', FM: 'FM', FO: 'FO', FR: 'FR',
    GA: 'GA', GB: 'GB', GD: 'GD', GE: 'GE', GF: 'GF', GG: 'GG', GH: 'GH', GI: 'GI', GL: 'GL', GM: 'GM', GN: 'GN', GP: 'GP', GQ: 'GQ', GR: 'GR', GS: 'GS', GT: 'GT', GU: 'GU', GW: 'GW', GY: 'GY',
    HK: 'HK', HM: 'HM', HN: 'HN', HR: 'HR', HT: 'HT', HU: 'HU',
    ID: 'ID', IE: 'IE', IL: 'IL', IM: 'IM', IN: 'IN', IO: 'IO', IQ: 'IQ', IR: 'IR', IS: 'IS', IT: 'IT',
    JE: 'JE', JM: 'JM', JO: 'JO', JP: 'JP',
    KE: 'KE', KG: 'KG', KH: 'KH', KI: 'KI', KM: 'KM', KN: 'KN', KP: 'KP', KR: 'KR', KW: 'KW', KY: 'KY', KZ: 'KZ',
    LA: 'LA', LB: 'LB', LC: 'LC', LI: 'LI', LK: 'LK', LR: 'LR', LS: 'LS', LT: 'LT', LU: 'LU', LV: 'LV', LY: 'LY',
    MA: 'MA', MC: 'MC', MD: 'MD', ME: 'ME', MF: 'MF', MG: 'MG', MH: 'MH', MK: 'MK', ML: 'ML', MM: 'MM', MN: 'MN', MO: 'MO', MP: 'MP', MQ: 'MQ', MR: 'MR', MS: 'MS', MT: 'MT', MU: 'MU', MV: 'MV', MW: 'MW', MX: 'MX', MY: 'MY', MZ: 'MZ',
    NA: 'NA', NC: 'NC', NE: 'NE', NF: 'NF', NG: 'NG', NI: 'NI', NL: 'NL', NO: 'NO', NP: 'NP', NR: 'NR', NU: 'NU', NZ: 'NZ',
    OM: 'OM',
    PA: 'PA', PE: 'PE', PF: 'PF', PG: 'PG', PH: 'PH', PK: 'PK', PL: 'PL', PM: 'PM', PN: 'PN', PR: 'PR', PS: 'PS', PT: 'PT', PW: 'PW', PY: 'PY',
    QA: 'QA',
    RE: 'RE', RO: 'RO', RS: 'RS', RU: 'RU', RW: 'RW',
    SA: 'SA', SB: 'SB', SC: 'SC', SD: 'SD', SE: 'SE', SG: 'SG', SH: 'SH', SI: 'SI', SJ: 'SJ', SK: 'SK', SL: 'SL', SM: 'SM', SN: 'SN', SO: 'SO', SR: 'SR', SS: 'SS', ST: 'ST', SV: 'SV', SX: 'SX', SY: 'SY', SZ: 'SZ',
    TC: 'TC', TD: 'TD', TF: 'TF', TG: 'TG', TH: 'TH', TJ: 'TJ', TK: 'TK', TL: 'TL', TM: 'TM', TN: 'TN', TO: 'TO', TR: 'TR', TT: 'TT', TV: 'TV', TW: 'TW', TZ: 'TZ',
    UA: 'UA', UG: 'UG', UM: 'UM', US: 'US', UY: 'UY', UZ: 'UZ',
    VA: 'VA', VC: 'VC', VE: 'VE', VG: 'VG', VI: 'VI', VN: 'VN', VU: 'VU',
    WF: 'WF', WS: 'WS',
    YE: 'YE', YT: 'YT',
    ZA: 'ZA', ZM: 'ZM', ZW: 'ZW'
});

const ISONumericCountryCode = Object.freeze({
    '004': ISOCountryCode.AF, '008': ISOCountryCode.AL, '010': ISOCountryCode.AQ, '012': ISOCountryCode.DZ, '016': ISOCountryCode.AS, '020': ISOCountryCode.AD, '024': ISOCountryCode.AO, '028': ISOCountryCode.AG, '031': ISOCountryCode.AZ, '032': ISOCountryCode.AR,
    '036': ISOCountryCode.AU, '040': ISOCountryCode.AT, '044': ISOCountryCode.BS, '048': ISOCountryCode.BH, '050': ISOCountryCode.BD, '051': ISOCountryCode.AM, '052': ISOCountryCode.BB, '056': ISOCountryCode.BE, '060': ISOCountryCode.BM, '064': ISOCountryCode.BT,
    '068': ISOCountryCode.BO, '070': ISOCountryCode.BA, '072': ISOCountryCode.BW, '074': ISOCountryCode.BV, '076': ISOCountryCode.BR, '084': ISOCountryCode.BZ, '086': ISOCountryCode.IO, '090': ISOCountryCode.SB, '092': ISOCountryCode.VG, '096': ISOCountryCode.BN,
    '100': ISOCountryCode.BG, '104': ISOCountryCode.MM, '108': ISOCountryCode.BI, '112': ISOCountryCode.BY, '116': ISOCountryCode.KH, '120': ISOCountryCode.CM, '124': ISOCountryCode.CA, '132': ISOCountryCode.CV, '136': ISOCountryCode.KY, '140': ISOCountryCode.CF,
    '144': ISOCountryCode.LK, '148': ISOCountryCode.TD, '152': ISOCountryCode.CL, '156': ISOCountryCode.CN, '158': ISOCountryCode.TW, '162': ISOCountryCode.CX, '166': ISOCountryCode.CC, '170': ISOCountryCode.CO, '174': ISOCountryCode.KM, '175': ISOCountryCode.YT,
    '178': ISOCountryCode.CG, '180': ISOCountryCode.CD, '184': ISOCountryCode.CK, '188': ISOCountryCode.CR, '191': ISOCountryCode.HR, '192': ISOCountryCode.CU, '196': ISOCountryCode.CY, '203': ISOCountryCode.CZ, '204': ISOCountryCode.BJ, '208': ISOCountryCode.DK,
    '212': ISOCountryCode.DM, '214': ISOCountryCode.DO, '218': ISOCountryCode.EC, '222': ISOCountryCode.SV, '226': ISOCountryCode.GQ, '231': ISOCountryCode.ET, '232': ISOCountryCode.ER, '233': ISOCountryCode.EE, '234': ISOCountryCode.FO, '238': ISOCountryCode.FK,
    '239': ISOCountryCode.GS, '242': ISOCountryCode.FJ, '246': ISOCountryCode.FI, '248': ISOCountryCode.AX, '250': ISOCountryCode.FR, '254': ISOCountryCode.GF, '258': ISOCountryCode.PF, '260': ISOCountryCode.TF, '262': ISOCountryCode.DJ, '266': ISOCountryCode.GA,
    '268': ISOCountryCode.GE, '270': ISOCountryCode.GM, '275': ISOCountryCode.PS, '276': ISOCountryCode.DE, '288': ISOCountryCode.GH, '292': ISOCountryCode.GI, '296': ISOCountryCode.KI, '300': ISOCountryCode.GR, '304': ISOCountryCode.GL, '308': ISOCountryCode.GD,
    '312': ISOCountryCode.GP, '316': ISOCountryCode.GU, '320': ISOCountryCode.GT, '324': ISOCountryCode.GN, '328': ISOCountryCode.GY, '332': ISOCountryCode.HT, '334': ISOCountryCode.HM, '336': ISOCountryCode.VA, '340': ISOCountryCode.HN, '344': ISOCountryCode.HK,
    '348': ISOCountryCode.HU, '352': ISOCountryCode.IS, '356': ISOCountryCode.IN, '360': ISOCountryCode.ID, '364': ISOCountryCode.IR, '368': ISOCountryCode.IQ, '372': ISOCountryCode.IE, '376': ISOCountryCode.IL, '380': ISOCountryCode.IT, '384': ISOCountryCode.CI,
    '388': ISOCountryCode.JM, '392': ISOCountryCode.JP, '398': ISOCountryCode.KZ, '400': ISOCountryCode.JO, '404': ISOCountryCode.KE, '408': ISOCountryCode.KP, '410': ISOCountryCode.KR, '414': ISOCountryCode.KW, '417': ISOCountryCode.KG, '418': ISOCountryCode.LA,
    '422': ISOCountryCode.LB, '426': ISOCountryCode.LS, '428': ISOCountryCode.LV, '430': ISOCountryCode.LR, '434': ISOCountryCode.LY, '438': ISOCountryCode.LI, '440': ISOCountryCode.LT, '442': ISOCountryCode.LU, '446': ISOCountryCode.MO, '450': ISOCountryCode.MG,
    '454': ISOCountryCode.MW, '458': ISOCountryCode.MY, '462': ISOCountryCode.MV, '466': ISOCountryCode.ML, '470': ISOCountryCode.MT, '474': ISOCountryCode.MQ, '478': ISOCountryCode.MR, '480': ISOCountryCode.MU, '484': ISOCountryCode.MX, '492': ISOCountryCode.MC,
    '496': ISOCountryCode.MN, '498': ISOCountryCode.MD, '499': ISOCountryCode.ME, '500': ISOCountryCode.MS, '504': ISOCountryCode.MA, '508': ISOCountryCode.MZ, '512': ISOCountryCode.OM, '516': ISOCountryCode.NA, '520': ISOCountryCode.NR, '524': ISOCountryCode.NP,
    '528': ISOCountryCode.NL, '531': ISOCountryCode.CW, '533': ISOCountryCode.AW, '534': ISOCountryCode.SX, '535': ISOCountryCode.BQ, '540': ISOCountryCode.NC, '548': ISOCountryCode.VU, '554': ISOCountryCode.NZ, '558': ISOCountryCode.NI, '562': ISOCountryCode.NE,
    '566': ISOCountryCode.NG, '570': ISOCountryCode.NU, '574': ISOCountryCode.NF, '578': ISOCountryCode.NO, '580': ISOCountryCode.MP, '581': ISOCountryCode.UM, '583': ISOCountryCode.FM, '584': ISOCountryCode.MH, '585': ISOCountryCode.PW, '586': ISOCountryCode.PK,
    '591': ISOCountryCode.PA, '598': ISOCountryCode.PG, '600': ISOCountryCode.PY, '604': ISOCountryCode.PE, '608': ISOCountryCode.PH, '612': ISOCountryCode.PN, '616': ISOCountryCode.PL, '620': ISOCountryCode.PT, '624': ISOCountryCode.GW, '626': ISOCountryCode.TL,
    '630': ISOCountryCode.PR, '634': ISOCountryCode.QA, '638': ISOCountryCode.RE, '642': ISOCountryCode.RO, '643': ISOCountryCode.RU, '646': ISOCountryCode.RW, '652': ISOCountryCode.BL, '654': ISOCountryCode.SH, '659': ISOCountryCode.KN, '660': ISOCountryCode.AI,
    '662': ISOCountryCode.LC, '663': ISOCountryCode.MF, '666': ISOCountryCode.PM, '670': ISOCountryCode.VC, '674': ISOCountryCode.SM, '678': ISOCountryCode.ST, '682': ISOCountryCode.SA, '686': ISOCountryCode.SN, '688': ISOCountryCode.RS, '690': ISOCountryCode.SC,
    '694': ISOCountryCode.SL, '702': ISOCountryCode.SG, '703': ISOCountryCode.SK, '704': ISOCountryCode.VN, '705': ISOCountryCode.SI, '706': ISOCountryCode.SO, '710': ISOCountryCode.ZA, '716': ISOCountryCode.ZW, '724': ISOCountryCode.ES, '728': ISOCountryCode.SS,
    '729': ISOCountryCode.SD, '732': ISOCountryCode.EH, '740': ISOCountryCode.SR, '744': ISOCountryCode.SJ, '748': ISOCountryCode.SZ, '752': ISOCountryCode.SE, '756': ISOCountryCode.CH, '760': ISOCountryCode.SY, '762': ISOCountryCode.TJ, '764': ISOCountryCode.TH,
    '768': ISOCountryCode.TG, '772': ISOCountryCode.TK, '776': ISOCountryCode.TO, '780': ISOCountryCode.TT, '784': ISOCountryCode.AE, '788': ISOCountryCode.TN, '792': ISOCountryCode.TR, '795': ISOCountryCode.TM, '796': ISOCountryCode.TC, '798': ISOCountryCode.TV,
    '800': ISOCountryCode.UG, '804': ISOCountryCode.UA, '807': ISOCountryCode.MK, '818': ISOCountryCode.EG, '826': ISOCountryCode.GB, '831': ISOCountryCode.GG, '832': ISOCountryCode.JE, '833': ISOCountryCode.IM, '834': ISOCountryCode.TZ, '840': ISOCountryCode.US,
    '850': ISOCountryCode.VI, '854': ISOCountryCode.BF, '858': ISOCountryCode.UY, '860': ISOCountryCode.UZ, '862': ISOCountryCode.VE, '876': ISOCountryCode.WF, '882': ISOCountryCode.WS, '887': ISOCountryCode.YE, '894': ISOCountryCode.ZM
});

module.exports = {
    ISOCountryCode,
    ISONumericCountryCode
};
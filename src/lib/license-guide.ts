import type { Locale } from './i18n';

const families = {
  mit: {
    ko: '수정과 재배포가 가능합니다. 복제본이나 소스의 상당 부분에 저작권과 허가 고지를 유지해야 합니다.',
    en: 'Modification and redistribution are permitted. Retain the copyright and permission notices in copies or substantial portions.',
  },
  apache: {
    ko: '수정과 재배포가 가능합니다. 라이선스와 적용되는 고지를 유지하고 수정한 파일을 표시해야 합니다.',
    en: 'Modification and redistribution are permitted. Include the license, retain applicable notices, and mark changed files.',
  },
  bsd: {
    ko: '수정과 재배포가 가능합니다. 배포할 때 저작권, 라이선스 조건, 면책 문구를 유지해야 합니다.',
    en: 'Modification and redistribution are permitted. Preserve copyright, license conditions, and disclaimers on redistribution.',
  },
  bsd3: {
    ko: '수정과 재배포가 가능합니다. 배포할 때 고지를 유지하며 허가 없이 저작권자나 기여자의 이름을 홍보에 쓸 수 없습니다.',
    en: 'Modification and redistribution are permitted. Retain notices and get permission before using contributor or copyright holder names to endorse a product.',
  },
  gpl: {
    ko: 'GPL 적용 프로그램을 배포할 때 해당 라이선스와 고지를 유지하고 대응하는 소스 코드를 제공해야 합니다.',
    en: 'When distributing a covered program, preserve the applicable GPL and notices and provide its corresponding source.',
  },
  agpl: {
    ko: '배포에는 소스 제공 조건이 적용됩니다. 수정한 프로그램을 네트워크로 이용하는 사용자에게도 대응하는 소스를 받을 방법을 제공해야 합니다.',
    en: 'Distribution carries source obligations. Offer corresponding source to users who interact with a modified program over a network.',
  },
  mpl: {
    ko: '배포할 때 MPL이 적용되는 파일과 그 수정본의 소스를 MPL로 제공해야 합니다. 다른 파일에는 별도 라이선스를 적용할 수 있습니다.',
    en: 'On distribution, make MPL-covered files and their modifications available under the MPL. Separate files can use different terms.',
  },
  cern: {
    ko: '공개 하드웨어 설계에 적용됩니다. 설계 파일이나 제품을 배포할 때 적용되는 소스 제공과 고지 조건을 원문에서 확인하세요.',
    en: 'Applies to open hardware designs. Check the source availability and notice terms when distributing design files or products.',
  },
} satisfies Record<string, Record<Locale, string>>;

type Family = keyof typeof families;

const licenses = new Map<string, Family>([
  ['MIT', 'mit'],
  ['Apache-2.0', 'apache'],
  ['BSD-2-Clause', 'bsd'],
  ['BSD-3-Clause', 'bsd3'],
  ['GPL-2.0', 'gpl'],
  ['GPL-2.0-only', 'gpl'],
  ['GPL-2.0-or-later', 'gpl'],
  ['GPL-3.0', 'gpl'],
  ['GPL-3.0-only', 'gpl'],
  ['GPL-3.0-or-later', 'gpl'],
  ['AGPL-3.0', 'agpl'],
  ['AGPL-3.0-only', 'agpl'],
  ['AGPL-3.0-or-later', 'agpl'],
  ['MPL-2.0', 'mpl'],
  ['CERN-OHL-W-2.0', 'cern'],
]);

export const licenseMessages = {
  ko: {
    guide: '라이선스 사용 범위',
    commercial: '상업적 사용',
    permitted: '조건을 지키면 가능',
    restricted: '별도 허가 필요',
    unknown: '원문 확인 필요',
    reviewed: '주요 조건',
    close: '라이선스 설명 닫기',
    standard: '표준 라이선스 안내',
    clauseLines: '원문 {lines}행',
    missingTerms: '라이선스 정보가 확인되지 않았습니다. 저장소에서 적용되는 조건을 확인하세요.',
    otherTerms: '별도 조건이나 예외가 있을 수 있습니다. 저장소의 라이선스 원문을 확인하세요.',
    source: '라이선스 원문',
    repository: 'GitHub에서 확인',
  },
  en: {
    guide: 'License terms',
    commercial: 'Commercial use',
    permitted: 'Permitted under the terms',
    restricted: 'Separate permission required',
    unknown: 'Check the original terms',
    reviewed: 'Key conditions',
    close: 'Close license terms',
    standard: 'Standard license guide',
    clauseLines: 'Source lines {lines}',
    missingTerms: 'License details are unavailable. Check the repository for applicable terms.',
    otherTerms: 'Additional terms or exceptions may apply. Check the original license in the repository.',
    source: 'License text',
    repository: 'Check on GitHub',
  },
} satisfies Record<Locale, Record<string, string>>;

export function licenseGuide(license: string | null, locale: Locale) {
  const labels = licenseMessages[locale];
  const family = license ? licenses.get(license) : undefined;
  return {
    commercial: family ? labels.permitted : labels.unknown,
    conditions: family ? families[family][locale] : license ? labels.otherTerms : labels.missingTerms,
    source: family ? `https://spdx.org/licenses/${license}.html` : null,
  };
}

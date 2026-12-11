const NON_HOTEL_TYPE_KEYWORDS = [
  'اقامتگاه',
  'بومگردی',
  'بوم گردی',
  'بوم‌گردی',
  'مهمانسرا',
  'مهمانپذیر',
  'خانه مسافر',
  'کاروانسرا',
  'کلبه',
  'پانسیون',
  'هاستل',
];

export function extractResidenceTypeName(
  residenceType?: string | { title?: string; name?: string } | null,
): string {
  if (!residenceType) return '';
  if (typeof residenceType === 'string') return residenceType.trim();
  return (residenceType.title || residenceType.name || '').trim();
}

export function getResidenceTitle(
  name: string,
  residenceType?: string | { title?: string; name?: string } | null,
): { prefix: string; label: string } {
  const cleanName = (name || '').trim();
  const cleanType = extractResidenceTypeName(residenceType);

  if (!cleanName) {
    return { prefix: '', label: '' };
  }

  const hasHotelInName =
    cleanName.startsWith('هتل ') ||
    cleanName.startsWith('هتل‌') ||
    cleanName === 'هتل' ||
    cleanName.includes('بوتیک هتل') ||
    cleanName.includes('هتل بوتیک') ||
    cleanName.includes('هتل آپارتمان') ||
    cleanName.includes('هتل سنتی');

  const isExplicitNonHotelType =
    Boolean(cleanType) &&
    !cleanType.includes('هتل') &&
    NON_HOTEL_TYPE_KEYWORDS.some((keyword) => cleanType.includes(keyword));

  const isAccommodationName = NON_HOTEL_TYPE_KEYWORDS.some((keyword) =>
    cleanName.includes(keyword),
  );

  if (isExplicitNonHotelType || (!hasHotelInName && isAccommodationName)) {
    if (cleanName.startsWith('اقامتگاه ') || cleanName.startsWith('اقامتگاه‌')) {
      return {
        prefix: 'اقامتگاه',
        label: cleanName.replace(/^اقامتگاه[\s\u200c]+/, ''),
      };
    }

    const startsWithSpecificType = [
      'مهمانسرا',
      'مهمانپذیر',
      'خانه مسافر',
      'بومگردی',
      'بوم گردی',
      'بوم‌گردی',
      'کاروانسرا',
      'کلبه',
      'پانسیون',
      'هاستل',
    ].some((prefix) => cleanName.startsWith(prefix));

    if (startsWithSpecificType) {
      return {
        prefix: '',
        label: cleanName,
      };
    }

    return {
      prefix: 'اقامتگاه',
      label: cleanName,
    };
  }

  if (hasHotelInName) {
    if (cleanName.startsWith('هتل ') || cleanName.startsWith('هتل‌')) {
      return {
        prefix: 'هتل',
        label: cleanName.replace(/^هتل[\s\u200c]+/, ''),
      };
    }
    return {
      prefix: '',
      label: cleanName,
    };
  }

  return {
    prefix: 'هتل',
    label: cleanName,
  };
}

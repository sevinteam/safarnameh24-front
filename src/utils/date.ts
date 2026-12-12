import moment from 'jalali-moment';

// Creating and exporting a function which takes current time in tehran and returns formated time and date of it as an object.
export function getTodayDate(): {
  date: string;
  time: { hour: string; minute: string };
} {
  const now = new Date();

  const tehranTime = new Intl.DateTimeFormat('fa-IR', {
    timeZone: 'Asia/Tehran',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const hour = tehranTime.find((part) => part.type === 'hour')?.value || '00';
  const minute =
    tehranTime.find((part) => part.type === 'minute')?.value || '00';

  const persianDate = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    timeZone: 'Asia/Tehran',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);

  const isPM = parseInt(hour, 10) >= 12;
  const period = isPM ? 'PM' : 'AM';

  return {
    date: `TEH ${period} - ${persianDate}`,
    time: { hour, minute },
  };
}

export function isMinutesPassed(
  jalaliDateStr: string,
  minute: number,
): boolean {
  const date = moment(jalaliDateStr, 'jYYYY/jMM/jDD HH:mm');

  if (date.isValid()) {
    const addedMinuteToDate = date.clone().add(minute, 'minutes');
    const now = moment();

    return addedMinuteToDate.isBefore(now);
  } else {
    return false;
  }
}

function parseDateTarget(iso?: string | null): moment.Moment | null {
  if (!iso) return null;
  const trimmed = String(iso).trim();
  const hasTime = trimmed.includes('T') || /\d{2}:\d{2}/.test(trimmed);
  if (/^(13|14)\d{2}[-/]/.test(trimmed)) {
    const target = hasTime
      ? moment(trimmed, ['jYYYY/jMM/jDD HH:mm:ss', 'jYYYY/jMM/jDD HH:mm', 'jYYYY-jMM-jDD HH:mm:ss', 'jYYYY-jMM-jDD HH:mm'])
      : moment(trimmed, ['jYYYY/jMM/jDD', 'jYYYY-jMM-jDD']).endOf('day');
    return target.isValid() ? target : null;
  }
  const target = hasTime
    ? moment(trimmed)
    : moment(trimmed, 'YYYY-MM-DD').endOf('day');
  return target.isValid() ? target : null;
}

export function isExpiredISO(iso?: string | null): boolean {
  const target = parseDateTarget(iso);
  if (!target) return false;
  return target.isBefore(moment());
}

export function isNearISO(
  iso: string,
  threshold: { value: number; unit: moment.unitOfTime.DurationConstructor } = { value: 7, unit: "day" }
) {
  if (isExpiredISO(iso)) return false;
  const t = parseDateTarget(iso);
  if (!t) return false;
  const now = moment();
  const diff = t.diff(now, threshold.unit);
  return diff >= 0 && diff <= threshold.value;
}

export function getRemainingDaysISO(iso?: string | null): number | null {
  const target = parseDateTarget(iso);
  if (!target) return null;
  const todayStart = moment().startOf('day');
  const targetStart = target.clone().startOf('day');
  return targetStart.diff(todayStart, 'days');
}

import { numberToWords } from '@persian-tools/persian-tools';

export default function num2persian(num: number | string): string {
  try {
    const res = numberToWords(num);
    return typeof res === 'string' ? res : String(num);
  } catch {
    return String(num);
  }
}

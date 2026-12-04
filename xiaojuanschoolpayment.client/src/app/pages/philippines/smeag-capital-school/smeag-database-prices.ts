// SMEAG Capital's database prices: the page and the cross-school comparison both lay the database's 4-week
// prices over the content document's courses and rooms this way. Keep it free of Angular, DOM and storage.
import type { SchoolFeeDTO } from '../../../../interfaces/school-fees.dto';
import type { SchoolLessonDTO } from '../../../../interfaces/school-lessons.dto';
import type { SchoolRoomDTO } from '../../../../interfaces/school-rooms.dto';
import type { CiaQuotePricing } from '../cia-school/cia-quote-engine';

/** Database school names, newest first; the search “SMEAG Capital” must never pick Encanto. */
export const SMEAG_SCHOOL_NAMES = ['菲律宾宿务SMEAG Capital语言学校', 'SMEAG Capital Campus', 'SMEAG Capital', 'SMEAG Global Education'];

/**
 * Database course names to the content document's course ids. The database keeps one row for IELTS and TOEFL and
 * one for ESL 2 and Speaking Master (same price), while the 2026 price list lists them separately.
 */
export function smeagCourseIds(name: string): string[] {
  const text = name.replace(/\s/g, '').toUpperCase();
  if (text.includes('TOEFL/IELTS')) return text.includes('预备') ? ['ielts-pre', 'toefl-pre'] : ['ielts-regular', 'toefl-regular'];
  if (text.includes('TOEIC')) return text.includes('预备') ? ['toeic-pre'] : ['toeic-regular'];
  if (text.includes('SPEAKINGMASTER')) return text.includes('CAE') ? ['speaking-master-cae', 'esl-2-cae'] : ['speaking-master-ket-pet-fce', 'esl-2'];
  if (text.includes('ESLJUNIOR2')) return ['esl-junior-2'];
  if (text.includes('ESLJUNIOR')) return ['esl-junior'];
  if (text.includes('ESL')) return text.includes('CAE') ? ['esl-cae'] : ['esl-regular-ket-pet-fce'];
  if (text.includes('BUSINESS')) return ['business'];
  if (text.includes('儿童')) return ['children'];
  if (text.includes('监护人')) return ['guardian'];
  return [];
}

/** Database room names (校内／校外酒店 + 单人间…五人间) to room ids. */
export function smeagRoomId(name: string): string {
  const place = name.includes('酒店') ? 'hotel' : 'campus';
  const size = name.includes('五人') ? 'five' : name.includes('四人') ? 'quad' : name.includes('三人') ? 'triple'
    : name.includes('双人') ? 'twin' : name.includes('单人') ? 'single' : '';
  return size ? `${place}-${size}` : '';
}

/** The database still supplies 4-week prices; names, schedules and notes come from the content document. */
export function applySmeagDatabasePrices(
  pricing: Pick<CiaQuotePricing, 'courseFees' | 'roomFees' | 'registrationFee'>,
  lessons: readonly SchoolLessonDTO[],
  rooms: readonly SchoolRoomDTO[],
  fees: readonly SchoolFeeDTO[],
): void {
  for (const lesson of lessons.filter(item => item.week === 4 && item.price > 0)) {
    for (const id of smeagCourseIds(lesson.name)) {
      const course = pricing.courseFees.find(item => item.id === id);
      if (course) {
        // The database holds the 2026 list; the 2027 list (registrations from 2027-01-01) stays in tuition2027.
        course.tuition = lesson.price;
      }
    }
  }
  for (const room of rooms.filter(item => item.week === 4 && item.price > 0)) {
    const option = pricing.roomFees.find(item => item.id === smeagRoomId(room.name));
    if (option) option.fee = room.price;
  }
  const registration = fees.find(item => item.name === '注册费')?.fee;
  if (registration !== undefined) pricing.registrationFee = registration;
}

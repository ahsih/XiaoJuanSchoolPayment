// MONOL Sparta's database prices: the page and the cross-school comparison both lay the database's 4-week
// prices over the content document's courses and rooms this way. Keep it free of Angular, DOM and storage.
import type { SchoolFeeDTO } from '../../../../interfaces/school-fees.dto';
import type { SchoolLessonDTO } from '../../../../interfaces/school-lessons.dto';
import type { SchoolRoomDTO } from '../../../../interfaces/school-rooms.dto';
import type { CiaQuotePricing } from '../cia-school/cia-quote-engine';

/** Database school names, newest first; the seed renames older records to the first one. */
export const MONOL_SPARTA_SCHOOL_NAMES = ['菲律宾碧瑶MONOL斯巴达校区', 'MONOL Sparta Campus', 'MONOL Sparta'];

/** Database course and room names (the seed's English lookup names) to the content document's ids. */
const COURSE_IDS: Record<string, string> = { 'booster esl': 'booster-esl', 'master ielts': 'master-ielts' };
const ROOM_IDS: Record<string, string> = {
  'premium single room': 'premium-single-room',
  'standard single room': 'standard-single-room',
  'semi single room': 'semi-single-room',
  'double room': 'double-room',
  'triple room': 'triple-room',
};

/** The database still supplies 4-week prices; names, schedules and notes come from the content document. */
export function applyMonolSpartaDatabasePrices(
  pricing: Pick<CiaQuotePricing, 'courseFees' | 'roomFees' | 'registrationFee'>,
  lessons: readonly SchoolLessonDTO[],
  rooms: readonly SchoolRoomDTO[],
  fees: readonly SchoolFeeDTO[],
): void {
  for (const lesson of lessons.filter(item => item.week === 4 && item.price > 0)) {
    const course = pricing.courseFees.find(item => item.id === COURSE_IDS[lesson.name.trim().toLowerCase()]);
    if (course) {
      course.tuition = lesson.price;
      course.tuition2027 = lesson.price;
    }
  }
  for (const room of rooms.filter(item => item.week === 4 && item.price > 0)) {
    const option = pricing.roomFees.find(item => item.id === ROOM_IDS[room.name.trim().toLowerCase()]);
    if (option) option.fee = room.price;
  }
  const registration = fees.find(item => item.name === '注册费')?.fee;
  if (registration !== undefined) pricing.registrationFee = registration;
}

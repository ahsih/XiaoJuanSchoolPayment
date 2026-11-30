import { SIDA_CONSULTANT_MEDIA } from '../../../../components/sida-consultants';
import { EMERALD_PROFILE } from './emerald-page-content';
import { EmeraldPlanInput, EmeraldQuoteInput, buildEmeraldSheet, computeEmeraldPlan, defaultEmeraldPlan, defaultEmeraldQuote } from './emerald-quote';

const TODAY = '2026-11-30';
const CONTACT = { name: 'Jenny', title: '英爱留学规划', phone: '132 4982 7686', qrSrc: SIDA_CONSULTANT_MEDIA.Jenny.qrSrc };

function quote(plans: Array<Partial<EmeraldPlanInput>> = [{}], changes: Partial<EmeraldQuoteInput> = {}): EmeraldQuoteInput {
  return { ...defaultEmeraldQuote(TODAY), ...changes, plans: plans.map(plan => ({ ...defaultEmeraldPlan(TODAY), ...plan })) };
}

function plan(changes: Partial<EmeraldPlanInput>) {
  const input = quote([changes]);
  return computeEmeraldPlan(input, input.plans[0]);
}

function amount(result: ReturnType<typeof computeEmeraldPlan>, key: string) {
  return result.required.find(line => line.key === key)?.amount;
}

describe('Emerald quote engine', () => {
  it('prices 4 weeks of Integrated English 20 with a single host family room and arrival transfer', () => {
    const result = plan({ course: 'gen1', start: '2027-03-01', weeks: 4, stayType: 'homestay', room: 'single', stayWeeks: 4, transfer: 'arrival' });
    expect(result.issues).toEqual([]);
    expect(amount(result, 'tuition')).toBe(390 * 4);
    expect(amount(result, 'stay')).toBe(300 * 4);
    expect(amount(result, 'placement')).toBe(100);
    expect(amount(result, 'transfer')).toBe(115);
    expect(result.total).toBe(1560 + 100 + 55 + 35 + 1200 + 100 + 115);
    expect(result.warnings.some(warning => warning.includes('圣帕特里克节'))).toBeTrue();
  });

  it('prices 12 weeks of Speaking Skills 26 in the residence, with June weeks at the summer price', () => {
    const result = plan({ course: 'gen4', start: '2027-04-05', weeks: 12, stayType: 'residence', stayWeeks: 12, transfer: 'none' });
    expect(result.issues).toEqual([]);
    expect(amount(result, 'tuition')).toBe(430 * 12);
    expect(amount(result, 'stay')).toBe(395 * 9 + 415 * 3);
    expect(result.total).toBe(5160 + 100 + 55 + 35 + 4800 + 100);
    expect(result.optional.some(row => row.key === 'medical')).toBeTrue();
  });

  it('builds a two-plan comparison with one total per plan', () => {
    const input = quote([
      { course: 'gen1', start: '2027-03-01', weeks: 4, stayType: 'homestay', stayWeeks: 4, transfer: 'arrival' },
      { course: 'gen1', start: '2027-03-01', weeks: 4, stayType: 'residence', stayWeeks: 4, transfer: 'arrival' },
    ]);
    const sheet = buildEmeraldSheet(input, '2026年11月30日', { eurToCny: 8, date: '2026-11-30' }, CONTACT);
    expect(sheet.issues).toEqual([]);
    expect(sheet.requiredTotals).toEqual([3165, 1560 + 100 + 55 + 35 + 395 * 4 + 100 + 115]);
    expect(sheet.requiredTotalsCny[0]).toBe(3165 * 8);
    expect(sheet.currencyLabel).toBe('欧元');
  });

  it('prices the academic year as the 25-week price plus extra weeks, with PEL left to the consultant', () => {
    const result = plan({ course: 'ayp1', start: '2027-01-11', weeks: 30, stayType: 'none' });
    expect(result.issues).toEqual([]);
    expect(amount(result, 'tuition')).toBe(6600 + 5 * 255);
    expect(amount(result, 'medical')).toBe(170);
    expect(amount(result, 'exam-deposit')).toBe(180);
    expect(result.optional.find(row => row.key === 'pel')?.price).toBe('金额请咨询顾问');
    expect(result.total).toBe(7875 + 100 + 55 + 35 + 170 + 180 + 115);
    expect(amount(plan({ course: 'ayp2', start: '2027-01-11', weeks: 35, stayType: 'none' }), 'tuition')).toBe(12050);
  });

  it('runs Cambridge preparation only on its fixed dates', () => {
    const result = plan({ course: 'gen5a', start: '2027-03-15', weeks: 12, stayType: 'none', transfer: 'none' });
    expect(result.issues).toEqual([]);
    expect(amount(result, 'tuition')).toBe(340 * 12);
    expect(plan({ course: 'gen5a', start: '2027-03-22', stayType: 'none' }).issues.length).toBe(1);
  });

  it('adds the summer homestay supplement for June to September stays of up to 11 weeks', () => {
    const june = plan({ course: 'gen1', start: '2027-06-07', weeks: 4, stayType: 'homestay', stayWeeks: 4 });
    expect(june.issues).toEqual([]);
    expect(amount(june, 'stay-summer')).toBe(40 * 4);
    expect(amount(plan({ course: 'gen1', start: '2027-09-27', weeks: 1, stayType: 'homestay', stayWeeks: 1 }), 'stay-summer')).toBe(40);
    expect(amount(plan({ course: 'gen1', start: '2027-05-24', weeks: 4, stayType: 'homestay', stayWeeks: 4 }), 'stay-summer')).toBe(40 * 2);
    expect(amount(plan({ course: 'gen1', start: '2027-07-05', weeks: 12, stayType: 'homestay', stayWeeks: 12 }), 'stay-summer')).toBeUndefined();
  });

  it('counts the Christmas closure as ordinary course weeks', () => {
    const result = plan({ course: 'gen1', start: '2027-12-06', weeks: 4, stayType: 'homestay', stayWeeks: 4 });
    expect(result.issues).toEqual([]);
    expect(result.warnings.some(warning => warning.includes('照常计入课程周数'))).toBeTrue();
    expect(amount(result, 'tuition')).toBe(390 * 4);
    expect(amount(result, 'stay-christmas')).toBe(75 * 2);
    expect(result.dateText).toContain('12月31日');
    expect(result.total).toBe(1560 + 100 + 55 + 35 + 1200 + 150 + 100 + 115);
  });

  it('starts on Tuesday when Monday is a public holiday', () => {
    expect(plan({ course: 'gen1', start: '2027-05-03', weeks: 1, stayType: 'none' }).dateText).toContain('周二开课');
  });

  it('keeps contact details and absolute claims off the page text', () => {
    const text = JSON.stringify(EMERALD_PROFILE);
    for (const banned of ['eci.ie', '@', '+353', 'D06', '最好', '第一', '唯一', '保证', '100%']) {
      expect(text.includes(banned)).withContext(banned).toBeFalse();
    }
  });
});

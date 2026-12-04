import { SIDA_CONSULTANT_MEDIA } from '../../../../components/sida-consultants';
import { GEC_COURSES, GEC_PRICE_WEEKS, GEC_STAYS, gecStayPrice, gecStayWeeks, gecTransferFee } from './gec-pricing';
import {
  GecPlanInput,
  GecQuoteInput,
  buildGecSheet,
  computeGecPlan,
  defaultGecPlan,
  defaultGecQuote,
  gecAge,
  gecDefaultStayWeeks,
  gecStarts,
} from './gec-quote';

const TODAY = '2026-11-30';
const CONTACT = { name: 'Perrin', title: '菲律宾与东南亚游学', phone: '153 6765 9331', qrSrc: SIDA_CONSULTANT_MEDIA.Perrin.qrSrc };

function quote(changes: Partial<GecQuoteInput> = {}, plans: Array<Partial<GecPlanInput>> = [{}]): GecQuoteInput {
  return { ...defaultGecQuote(TODAY), ...changes, plans: plans.map(plan => ({ ...defaultGecPlan(TODAY), ...plan })) };
}

function amount(result: ReturnType<typeof computeGecPlan>, key: string) {
  return result.required.find(line => line.key === key)?.amount;
}

describe('GEC prices', () => {
  it('matches the course rows of the school price list (file dated 2026-04-30)', () => {
    const rows: Record<string, number[]> = {
      iep: [280, 560, 840, 1120, 1680, 2240, 2800, 3360, 6720],
      ielts: [310, 620, 930, 1240, 1860, 2480, 3100, 3720, 7440],
      toefl: [310, 620, 930, 1240, 1860, 2480, 3100, 3720, 7440],
      children: [280, 560, 840, 1120, 1680, 2240, 2800, 3360, 6720],
      'young-learners': [150, 300, 450, 600, 900, 1200, 1500, 1800, 3600],
      volunteer: [280, 560, 840, 1120, 1680, 2240, 2800, 3360, 6720],
      internship: [50, 100, 150, 200, 300, 400, 500, 600, 1200],
    };
    expect([...GEC_PRICE_WEEKS]).toEqual([1, 2, 3, 4, 6, 8, 10, 12, 24]);
    for (const course of GEC_COURSES) expect(course.listed).withContext(course.id).toEqual(rows[course.id]);
    expect(GEC_COURSES.find(course => course.id === 'young-learners')!.registration).toBe(250);
    expect(GEC_COURSES.filter(course => course.id !== 'young-learners').every(course => course.registration === 300)).toBeTrue();
  });

  it('matches the accommodation rows of the school price list', () => {
    const rows: Record<string, Array<number | null>> = {
      'gec-hotel': [150, 280, 410, 350, 610, 700, 960, 1050, 2100],
      tune: [170, 320, 470, 450, 770, 900, 1220, 1350, 2700],
      courtyard: [null, null, null, 700, null, 1400, null, 2100, 4200],
      homestay: [190, 370, 550, 500, 860, 1000, 1360, 1500, 3000],
      'bay-studio': [250, 500, 750, 950, 1450, 1900, 2400, 2850, 5700],
      'bay-2br': [350, 700, 1050, 1200, 1900, 2400, 3100, 3600, 7200],
      jq: [450, 900, 1350, 1500, 2400, 3000, 3900, 4500, 9000],
    };
    const deposits: Record<string, number> = { 'gec-hotel': 50, tune: 50, courtyard: 100, homestay: 50, 'bay-studio': 100, 'bay-2br': 100, jq: 100 };
    for (const stay of GEC_STAYS) {
      expect(stay.listed).withContext(stay.id).toEqual(rows[stay.id]);
      expect(stay.deposit).withContext(stay.id).toBe(deposits[stay.id]);
    }
  });

  it('prices unlisted stay lengths at the 4-week weekly average, which the listed 8, 12 and 24 weeks already follow', () => {
    const stay = (id: string) => GEC_STAYS.find(item => item.id === id)!;
    for (const item of GEC_STAYS) {
      const fourWeeks = item.listed[3]!;
      for (const weeks of [8, 12, 24]) expect(gecStayPrice(item, weeks)).withContext(`${item.id} ${weeks}`).toBe(fourWeeks / 4 * weeks);
      expect(gecStayPrice(item, 6)).withContext(item.id).toBe(item.listed[4]);
    }
    expect(gecStayPrice(stay('gec-hotel'), 5)).toBe(438); // 350 ÷ 4 × 5 = 437.5
    expect(gecStayPrice(stay('gec-hotel'), 7)).toBe(613); // 612.5
    expect(gecStayPrice(stay('tune'), 9)).toBe(1013); // 450 ÷ 4 × 9 = 1,012.5
    expect(gecStayPrice(stay('homestay'), 11)).toBe(1375);
    expect(gecStayPrice(stay('jq'), 13)).toBe(4875);
    expect(gecStayPrice(stay('gec-hotel'), 25)).toBeNull();
    expect(gecStayWeeks(stay('gec-hotel')).length).toBe(24);
    // Courtyard Hotel: the price list marks every other column "-", so only its listed lengths can be booked.
    expect(gecStayWeeks(stay('courtyard'))).toEqual([4, 8, 12, 24]);
    expect([3, 5, 6, 10, 13].map(weeks => gecStayPrice(stay('courtyard'), weeks))).toEqual([null, null, null, null, null]);
  });

  it('charges the family airport transfer of the price list: 75 dollars for 1–4 people, 20 for each additional member', () => {
    expect([1, 4, 5, 8].map(gecTransferFee)).toEqual([75, 75, 95, 155]);
  });
});

describe('GEC quote engine', () => {
  it('prices a 4-week IEP with the GEC Hotel and airport transfer, with the 15% discount from 2026-12-01', () => {
    const input = quote({}, [{ course: 'iep', start: '2026-12-07', weeks: 4, stay: 'gec-hotel', stayWeeks: 4, transfer: true }]);
    const result = computeGecPlan(input, input.plans[0]);
    expect(result.issues).toEqual([]);
    expect(amount(result, 'tuition')).toBe(1120);
    expect(amount(result, 'discount')).toBe(-168);
    expect(amount(result, 'registration')).toBe(300);
    expect(amount(result, 'textbooks')).toBe(75);
    expect(amount(result, 'stay')).toBe(350);
    expect(amount(result, 'transfer')).toBe(75);
    expect(amount(result, 'lunch')).toBeUndefined();
    expect(result.total).toBe(1120 - 168 + 300 + 75 + 350 + 75);
  });

  it('prices a 12-week IEP with homestay and no transfer', () => {
    const input = quote({}, [{ course: 'iep', start: '2027-01-04', weeks: 12, stay: 'homestay', stayWeeks: 12, transfer: false }]);
    const result = computeGecPlan(input, input.plans[0]);
    expect(result.issues).toEqual([]);
    expect(result.total).toBe(3360 - 504 + 300 + 75 + 1500);
  });

  it('takes 15% off every course from 2026-12-01 starts, rounded to the dollar, and nothing before', () => {
    const before = quote({}, [{ course: 'iep', start: '2026-11-30', weeks: 4 }]);
    expect(amount(computeGecPlan(before, before.plans[0]), 'discount')).toBeUndefined();
    const ielts = quote({}, [{ course: 'ielts', start: '2027-01-04', weeks: 4 }]);
    const result = computeGecPlan(ielts, ielts.plans[0]);
    expect(amount(result, 'tuition')).toBe(1240);
    expect(amount(result, 'discount')).toBe(-186);
    const toefl = quote({}, [{ course: 'toefl', start: '2027-01-04', weeks: 1 }]);
    expect(amount(computeGecPlan(toefl, toefl.plans[0]), 'discount')).toBe(-47); // 46.5
  });

  it('prices English and Volunteer like a course: 280 a week, 15% off, registration and textbooks, 18 and over only', () => {
    const input = quote({}, [{ course: 'volunteer', start: '2027-01-04', weeks: 4, stay: 'gec-hotel', stayWeeks: 4, transfer: true }]);
    const result = computeGecPlan(input, input.plans[0]);
    expect(result.issues).toEqual([]);
    expect(amount(result, 'tuition')).toBe(1120);
    expect(amount(result, 'discount')).toBe(-168);
    expect(amount(result, 'registration')).toBe(300);
    expect(amount(result, 'textbooks')).toBe(75);
    expect(result.total).toBe(1120 - 168 + 300 + 75 + 350 + 75);
    expect(result.includes.some(item => item.key === 'volunteer')).toBeTrue();
    for (const age of ['seventeen', 'fifteen', 'teen'] as const) {
      const young = quote({ age }, [{ course: 'volunteer', start: '2027-01-04', weeks: 4 }]);
      expect(computeGecPlan(young, young.plans[0]).issues.length).withContext(age).toBe(1);
    }
  });

  it('quotes the internship fee the consultant entered: 4 weeks of IEP, then 4 weeks of internship', () => {
    const input = quote({}, [{
      course: 'iep', start: '2027-01-04', weeks: 4, stay: 'gec-hotel', stayWeeks: 8, transfer: true, internshipWeeks: 4,
      internshipTiming: 'after', internshipFee: 200, internshipFeeNote: '  每周50美元\n × 4周 ',
    }]);
    const result = computeGecPlan(input, input.plans[0]);
    expect(result.issues).toEqual([]);
    expect(result.warnings).toEqual([]);
    expect(result.title).toBe('IEP·4周＋实习4周');
    expect(amount(result, 'tuition')).toBe(1120);
    expect(amount(result, 'internship')).toBe(200);
    expect(result.required.find(line => line.key === 'internship')!.note).toBe('每周50美元 × 4周；注册费不另收');
    // The 15% is taken from the tuition only; the consultant's fee is what the student pays.
    expect(amount(result, 'discount')).toBe(-168);
    expect(result.required.find(line => line.key === 'discount')!.label).toBe('思达启航优惠：学费减15%');
    expect(result.required.filter(line => line.key === 'registration').map(line => line.amount)).toEqual([300]);
    expect(amount(result, 'stay')).toBe(700); // 8 weeks: course and internship
    expect(result.total).toBe(1120 + 200 - 168 + 300 + 75 + 700 + 75);
    expect(result.dateText).toContain('实习：2027年2月1日');
    const sheet = buildGecSheet(input, TODAY, { usdToCny: 7, date: TODAY }, CONTACT);
    expect(sheet.title).toBe('GEC 4周＋实习4周报价');
    expect(sheet.subtitle).toContain('国际英语课程（IEP）＋实习');

    // A weekend fee without a note, rounded to the dollar; the row says only that registration is not charged again.
    const weekend = quote({}, [{ course: 'iep', start: '2027-01-04', weeks: 3, internshipWeeks: 1, internshipFee: 59.6 }]);
    const weekendResult = computeGecPlan(weekend, weekend.plans[0]);
    expect(amount(weekendResult, 'internship')).toBe(60);
    expect(weekendResult.required.find(line => line.key === 'internship')!.note).toBe('注册费不另收');
    expect(amount(weekendResult, 'discount')).toBe(-126);
  });

  it('blocks the quote until a consultant enters the internship fee', () => {
    for (const fee of [undefined, null, Number.NaN, -1]) {
      const input = quote({}, [{ course: 'iep', start: '2027-01-04', weeks: 4, internshipWeeks: 2, internshipFee: fee }]);
      const result = computeGecPlan(input, input.plans[0]);
      expect(result.issues).withContext(String(fee)).toEqual(['实习费按工作类型和安排收费，需由顾问向学校确认后填写']);
      expect(amount(result, 'internship')).withContext(String(fee)).toBeUndefined();
      expect(result.total).withContext(String(fee)).toBeNull();
    }
    const free = quote({}, [{ course: 'iep', start: '2027-01-04', weeks: 4, internshipWeeks: 2, internshipFee: 0 }]);
    expect(computeGecPlan(free, free.plans[0]).issues).toEqual([]);
    // Without an internship nothing is asked.
    const none = quote({}, [{ course: 'iep', start: '2027-01-04', weeks: 4 }]);
    expect(computeGecPlan(none, none.plans[0]).issues).toEqual([]);
  });

  it('lets students of 15 and over add the internship, noting that it is usually 18 and over', () => {
    const plan = { course: 'iep' as const, start: '2027-01-04', weeks: 4, internshipWeeks: 2, internshipFee: 100 };
    const note = '实习常规18岁以上，15–17岁需顾问向学校确认后安排';
    for (const age of ['seventeen', 'fifteen'] as const) {
      const input = quote({ age }, [plan]);
      const result = computeGecPlan(input, input.plans[0]);
      expect(result.issues).withContext(age).toEqual([]);
      expect(amount(result, 'internship')).withContext(age).toBe(100);
      expect(buildGecSheet(input, TODAY, { usdToCny: 7, date: TODAY }, CONTACT).requiredRows
        .find(row => row.label === '实习费')!.detail).withContext(age).toContain(note);
    }
    const adult = quote({}, [plan]);
    expect(computeGecPlan(adult, adult.plans[0]).includes.some(item => item.value === note)).toBeFalse();
    const young = quote({ age: 'teen' }, [plan]);
    const youngResult = computeGecPlan(young, young.plans[0]);
    expect(youngResult.internshipWeeks).toBe(0);
    expect(amount(youngResult, 'internship')).toBeUndefined();
    expect(gecAge('fifteen').lunchRequired).toBeTrue();
    expect(gecAge('teen').name).toBe('13–14岁');
  });

  it('keeps a weekend internship inside the course weeks and the stay at the course length', () => {
    const input = quote({}, [{
      course: 'iep', start: '2027-01-04', weeks: 4, stayWeeks: 4, internshipWeeks: 4, internshipTiming: 'weekends', internshipFee: 120,
    }]);
    const result = computeGecPlan(input, input.plans[0]);
    expect(result.issues).toEqual([]);
    expect(result.warnings).toEqual([]);
    expect(amount(result, 'internship')).toBe(120);
    expect(result.dateText).not.toContain('实习：');
    const tooLong = quote({}, [{
      course: 'iep', start: '2027-01-04', weeks: 2, internshipWeeks: 3, internshipTiming: 'weekends', internshipFee: 90,
    }]);
    expect(computeGecPlan(tooLong, tooLong.plans[0]).issues.length).toBe(1);
  });

  it('warns when the stay does not cover an after-course internship, and counts it toward the 3-month visa', () => {
    const input = quote({}, [{ course: 'iep', start: '2027-01-04', weeks: 10, stayWeeks: 10, internshipWeeks: 4, visa: '3' }]);
    const warnings = computeGecPlan(input, input.plans[0]).warnings;
    expect(warnings.some(text => text.includes('课程和实习共14周'))).toBeTrue();
    expect(warnings.some(text => text.startsWith('课程和实习超过3个月'))).toBeTrue();
  });

  it('charges compulsory lunch to an 8-year-old in English for Children at the Tune Hotel, whose bus is included', () => {
    const input = quote({ age: 'child' }, [{ course: 'children', start: '2027-01-04', weeks: 4, stay: 'tune', stayWeeks: 4, transfer: true }]);
    const result = computeGecPlan(input, input.plans[0]);
    expect(result.issues).toEqual([]);
    expect(amount(result, 'discount')).toBe(-168);
    expect(amount(result, 'lunch')).toBe(120);
    expect(amount(result, 'shuttle')).toBeUndefined();
    expect(result.includes.find(item => item.key === 'shuttle')?.value).toContain('已含');
    expect(result.total).toBe(1120 - 168 + 300 + 75 + 450 + 120 + 75);
  });

  it('prices Young Learners with the 250-dollar registration fee and offers no airport transfer without school accommodation', () => {
    const input = quote({ age: 'young' }, [{ course: 'young-learners', start: '2027-01-04', weeks: 2, stay: 'none', transfer: true }]);
    const result = computeGecPlan(input, input.plans[0]);
    expect(result.issues).toEqual([]);
    expect(amount(result, 'transfer')).toBeUndefined();
    expect(result.optional.some(row => row.key === 'transfer')).toBeFalse();
    expect(result.includes.find(item => item.key === 'transfer')?.value).toContain('不提供接机');
    expect(result.total).toBe(300 - 45 + 250 + 75 + 60);
  });

  it('lets a 6-year-old take English for Children or Young Learners', () => {
    for (const course of ['children', 'young-learners'] as const) {
      const input = quote({ age: 'six' }, [{ course, start: '2027-01-04', weeks: 4 }]);
      const result = computeGecPlan(input, input.plans[0]);
      expect(result.issues).withContext(course).toEqual([]);
      expect(amount(result, 'lunch')).withContext(course).toBe(120);
    }
  });

  it('adds the weekly K Avenue bus, 100 dollars, when booked (user decision 2026-12-02)', () => {
    const input = quote({}, [{ course: 'iep', start: '2027-01-04', weeks: 6, stay: 'bay-studio', stayWeeks: 6, shuttle: true, transfer: false }]);
    const result = computeGecPlan(input, input.plans[0]);
    expect(amount(result, 'stay')).toBe(1450);
    expect(amount(result, 'shuttle')).toBe(600);
    expect(result.total).toBe(1680 - 252 + 300 + 75 + 1450 + 600);
    const without = quote({}, [{ course: 'iep', start: '2027-01-04', weeks: 6, stay: 'bay-2br', stayWeeks: 6, shuttle: false, transfer: false }]);
    const withoutResult = computeGecPlan(without, without.plans[0]);
    expect(amount(withoutResult, 'shuttle')).toBeUndefined();
    expect(withoutResult.optional.find(row => row.key === 'shuttle')?.price).toBe('每周100美元');
  });

  it('offers the JQ Apartments bus as an optional 50 dollars a week (user decision 2026-12-02)', () => {
    const input = quote({}, [{ course: 'iep', start: '2027-01-04', weeks: 4, stay: 'jq', stayWeeks: 4, shuttle: true, transfer: false }]);
    const result = computeGecPlan(input, input.plans[0]);
    expect(amount(result, 'shuttle')).toBe(200);
    expect(result.includes.some(item => item.key === 'shuttle')).toBeFalse();
    expect(result.total).toBe(1120 - 168 + 300 + 75 + 1500 + 200);
    const without = quote({}, [{ course: 'iep', start: '2027-01-04', weeks: 4, stay: 'jq', stayWeeks: 4, shuttle: false, transfer: false }]);
    const withoutResult = computeGecPlan(without, without.plans[0]);
    expect(amount(withoutResult, 'shuttle')).toBeUndefined();
    expect(withoutResult.optional.find(row => row.key === 'shuttle')?.price).toBe('每周50美元');
    expect(withoutResult.total).toBe(1120 - 168 + 300 + 75 + 1500);
  });

  it('prices the bus by pick-up point for students in their own accommodation', () => {
    const jq = quote({}, [{ course: 'iep', start: '2027-01-04', weeks: 2, stay: 'none', shuttle: true, shuttleRoute: 'jq', transfer: false }]);
    expect(amount(computeGecPlan(jq, jq.plans[0]), 'shuttle')).toBe(100);
    const bay = quote({}, [{ course: 'iep', start: '2027-01-04', weeks: 2, stay: 'none', shuttle: true, shuttleRoute: 'bay', transfer: false }]);
    expect(amount(computeGecPlan(bay, bay.plans[0]), 'shuttle')).toBe(200);
  });

  it('prices a family of five: one 8-year-old studies, the others stay free in the apartment, the transfer is 95 dollars', () => {
    const input = quote({ age: 'child', party: 5 },
      [{ course: 'children', start: '2027-01-04', weeks: 4, stay: 'bay-2br', stayWeeks: 4, shuttle: false, transfer: true }]);
    const result = computeGecPlan(input, input.plans[0]);
    expect(result.issues).toEqual([]);
    expect(amount(result, 'transfer')).toBe(95);
    expect(result.includes.find(item => item.key === 'family')?.value).toContain('同住不另收住宿费');
    expect(result.total).toBe(1120 - 168 + 300 + 75 + 1200 + 120 + 95);
    const four = quote({ age: 'child', party: 4 }, [{ course: 'children', start: '2027-01-04', weeks: 4, stay: 'bay-2br', stayWeeks: 4 }]);
    expect(amount(computeGecPlan(four, four.plans[0]), 'transfer')).toBe(75);
  });

  it('adds visa fees: 6 months includes the medical insurance', () => {
    const input = quote({}, [{ course: 'iep', start: '2027-01-04', weeks: 24, stay: 'none', transfer: false, visa: '6' }]);
    const result = computeGecPlan(input, input.plans[0]);
    expect(amount(result, 'visa')).toBe(450);
    expect(amount(result, 'visa-medical')).toBe(80);
    expect(amount(result, 'visa-insurance')).toBe(100);
    const three = quote({}, [{ course: 'iep', start: '2027-01-04', weeks: 16, stay: 'none', transfer: false, visa: '3' }]);
    const threeResult = computeGecPlan(three, three.plans[0]);
    expect(amount(threeResult, 'visa')).toBe(250);
    expect(amount(threeResult, 'visa-insurance')).toBeUndefined();
    expect(threeResult.warnings.join()).toContain('延期');
  });

  it('blocks a Courtyard Hotel stay the price list does not offer', () => {
    for (const stayWeeks of [3, 6]) {
      const input = quote({}, [{ course: 'iep', start: '2027-01-04', weeks: 6, stay: 'courtyard', stayWeeks }]);
      const result = computeGecPlan(input, input.plans[0]);
      expect(result.issues.join()).withContext(String(stayWeeks)).toContain('4、8、12、24周');
      expect(result.total).withContext(String(stayWeeks)).toBeNull();
    }
  });

  it('prices a 5-week IEP with a 5-week GEC Hotel stay at the 4-week average, and warns about a shorter stay', () => {
    expect(gecDefaultStayWeeks('gec-hotel', 5)).toBe(5);
    expect(gecDefaultStayWeeks('courtyard', 6)).toBe(8);
    expect(gecDefaultStayWeeks('courtyard', 2)).toBe(4);
    const input = quote({}, [{ course: 'iep', start: '2027-01-04', weeks: 5, stay: 'gec-hotel', stayWeeks: 5, transfer: true }]);
    const result = computeGecPlan(input, input.plans[0]);
    expect(result.issues).toEqual([]);
    expect(amount(result, 'stay')).toBe(438);
    expect(result.required.find(line => line.key === 'stay')?.note).toContain('每周均价');
    expect(result.total).toBe(1400 - 210 + 300 + 75 + 438 + 75);
    const shorter = quote({}, [{ course: 'iep', start: '2027-01-04', weeks: 5, stay: 'gec-hotel', stayWeeks: 4 }]);
    const shorterResult = computeGecPlan(shorter, shorter.plans[0]);
    expect(amount(shorterResult, 'stay')).toBe(350);
    expect(shorterResult.warnings.join()).toContain('其余1周');
  });

  it('rejects a course that does not fit the age group', () => {
    const input = quote({ age: 'child' }, [{ course: 'iep' }]);
    expect(computeGecPlan(input, input.plans[0]).issues.join()).toContain('儿童英语');
  });

  it('builds a sheet in US dollars that keeps the deposit out of the total', () => {
    const input = quote({ studentName: '王同学' }, [{ course: 'iep', start: '2026-12-07', weeks: 4, stay: 'jq', stayWeeks: 4 }]);
    const sheet = buildGecSheet(input, '2026年11月30日', { usdToCny: 7.1, date: '2026-11-27' }, CONTACT);
    expect(sheet.currencyLabel).toBe('美元');
    expect(sheet.title).toBe('GEC 4周报价');
    expect(sheet.issues).toEqual([]);
    expect(sheet.requiredTotals).toEqual([1120 - 168 + 300 + 75 + 1500 + 75]);
    expect(sheet.requiredTotalsCny).toEqual([Math.round((1120 - 168 + 300 + 75 + 1500 + 75) * 7.1)]);
    expect(sheet.requiredRows.find(row => row.label.startsWith('住宿'))?.detail).toContain('押金：入住时付现金100美元');
    expect(sheet.contact.website).toBe('sidaqihang.com');
  });

  it('puts what each fee covers under its row and turns a stay booked elsewhere into one note', () => {
    const input = quote({ party: 2 }, [
      { course: 'iep', start: '2027-01-04', weeks: 4, stay: 'tune', stayWeeks: 4, internshipWeeks: 2, internshipFee: 100 },
      { course: 'iep', start: '2027-01-04', weeks: 4, stay: 'none', transfer: false },
    ]);
    const sheet = buildGecSheet(input, '2026年12月4日', { usdToCny: 7, date: '2026-12-03' }, CONTACT);
    const row = (prefix: string) => sheet.requiredRows.find(item => item.label.startsWith(prefix))!;
    expect(row('课程学费').detail).toContain('每周约25小时');
    expect(row('住宿').detail).toBe('方案一：大床房，独立卫浴，含床单毛巾，不含餐；陪读家人{{同住不另收住宿费}}，只按学生本人收费，床位以所订房型为准；押金：入住时付现金50美元（也可以付150林吉特），退房交还钥匙、房间正常即退还，不在合计内；{{已含周一至周五往返学校班车}}');
    expect(row('实习费').detail).toBe('方案一：{{课程结束后实习}}，可以填3个意向（如酒店、旅行社、大学、商场、餐厅、诊所），学校尽量按意向安排，实习单位和时间以学校实际安排为准');
    expect(sheet.notes[0]).toBe('方案二：住宿自己安排；不住学校安排的住宿，学校不提供接机，需自己安排。');
  });

  it('matches a school invoice of 2026-11 (4-week IEP from 2027-01-25, JQ Apartments, transfer) and carries its terms', () => {
    const input = quote({}, [{ course: 'iep', start: '2027-01-25', weeks: 4, stay: 'jq', stayWeeks: 4, transfer: true, shuttle: false }]);
    const sheet = buildGecSheet(input, '2026年12月2日', { usdToCny: 7.1, date: '2026-12-01' }, CONTACT);
    expect(sheet.requiredTotals).toEqual([952 + 75 + 300 + 75 + 1500]);
    const dates = sheet.info.find(item => item.label.startsWith('日期'))?.value ?? '';
    expect(dates).toContain('住宿：2027年1月23日（周六）–2月20日（周六）');
    const stayDetail = sheet.requiredRows.find(row => row.label.startsWith('住宿'))?.detail ?? '';
    expect(stayDetail).toContain('100美元（也可以付400林吉特）');
    expect(sheet.requiredRows.find(row => row.label.startsWith('课程学费'))?.detail).toContain('旺季可能最多约18人');
    expect(sheet.notes.some(note => note.startsWith('所有费用要在到校前付清'))).toBeTrue();
    expect(sheet.notes.some(note => note.includes('开课前超过14天书面取消，学费全退') && note.includes('注册费、住宿费、签证费和保险费不退'))).toBeTrue();
    expect(sheet.requiredRows.find(row => row.label.startsWith('机场接送'))?.note ?? '').toContain('提前24小时');
    // One set of books; the next set is paid for again (user, 2026-12-02).
    expect(sheet.requiredRows.find(row => row.label === '教材和学习材料')?.note ?? '').toContain('学完换新一套时另付');
    // The short image: each fact once, what each fee covers under its own row (no 费用包含 table, user 2026-12-04).
    expect(sheet.compact).toBeTrue();
    expect(sheet.includeRows).toEqual([]);
    expect(sheet.notes.some(note => note.includes('人民币') || note.includes('押金') || note.includes('思达启航优惠'))).toBeFalse();
    expect(sheet.info.map(item => item.label)).toEqual(['学生', '日期（课程4周）']);
    expect(sheet.examples).toEqual([]);
  });

  it('offers start Mondays from the next Monday', () => {
    const starts = gecStarts(TODAY);
    expect(starts[0]).toBe('2026-12-07');
    expect(starts.every(date => new Date(`${date}T00:00:00Z`).getUTCDay() === 1)).toBeTrue();
  });
});

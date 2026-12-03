import { IbreezeStudentQuote } from './ibreeze-student-quote';
import { IBREEZE_ROOM_OFFER_KIND, createDefaultIbreezeContentConfig, cloneIbreezeContentConfig } from './ibreeze-content-config';
import { IBREEZE_COURSES, IBREEZE_ROOMS } from './ibreeze-catalog';

describe('I.BREEZE monthly offers from November 2026 and 2027 registration prices', () => {
  const make = (registration = '2026-11-10', arrival = '2026-11-15', weeks = 4, course = 'power-esl', room = 'twin-main') => {
    const config = createDefaultIbreezeContentConfig();
    const q = new IbreezeStudentQuote({ courseOptions: IBREEZE_COURSES, roomOptions: IBREEZE_ROOMS,
      registrationFee: 150, seasonalFeePerWeek: 40, usdToCny: 7, phpPerCny: 9, exchangeRateDate: '2026-11-10', exchangeRateLive: true,
      contentConfig: () => config });
    q.selectedRegistrationDate = registration;
    q.quotePlan.courses[0] = { id: 1, optionId: course, startDate: arrival, weeks };
    q.quotePlan.rooms[0] = { id: 2, optionId: room, startDate: arrival, weeks };
    return { q, config };
  };
  it('switches the entire student catalogue by registration date, including old registrations arriving in 2027', () => {
    const {q} = make('2026-12-31', '2027-02-07');
    expect(q.tuitionForSelectedWeeks).toBe(990); expect(q.roomFeeForSelectedWeeks).toBe(900);
    expect(q.roomOfferDiscount).toBe(100);
    q.selectedRegistrationDate = '2027-01-01';
    expect(q.tuitionForSelectedWeeks).toBe(1040); expect(q.roomFeeForSelectedWeeks).toBe(950);
    expect(q.roomOfferDiscount).toBe(0); expect(q.quoteUsd).toBe(2040.5);
  });
  it('matches the official four-week course and room rows, including unchanged prices', () => {
    const {q} = make('2027-01-01', '2027-02-07');
    expect(IBREEZE_COURSES.map(c => { q.quotePlan.courses[0].optionId = c.id; return q.tuitionForSelectedWeeks; }))
      .toEqual([770,890,890,1040,1040,1040,1190,1020,1290]);
    expect(IBREEZE_ROOMS.map(r => { q.quotePlan.rooms[0].optionId = r.id; return q.roomFeeForSelectedWeeks; }))
      .toEqual([720,790,950,1350,750,990,1390,1490,1450,1050,1100,890]);
  });
  it('uses exact short-stay tuition and room amounts instead of invented ratios', () => {
    const {q} = make('2027-01-01', '2027-02-07', 1, 'power-esl', 'single-main');
    expect(q.tuitionForSelectedWeeks).toBe(400); expect(q.roomFeeForSelectedWeeks).toBe(550);
    expect(q.quoteUsd).toBe(1052.5); expect(q.quoteError).toBe('');
    q.quotePlan.updateWeeks('course', 1, 2); q.quotePlan.rooms[0].optionId = 'twin-main';
    expect(q.tuitionForSelectedWeeks).toBe(650); expect(q.roomFeeForSelectedWeeks).toBe(595);
    q.quotePlan.updateWeeks('course', 1, 3); q.quotePlan.courses[0].optionId = 'ielts-starter'; q.quotePlan.rooms[0].optionId = 'twin-ib2';
    expect(q.tuitionForSelectedWeeks).toBe(890); expect(q.roomFeeForSelectedWeeks).toBe(810);
    expect(q.quoteUsd).toBe(1765); expect(q.quoteError).toBe('');
  });
  it('applies the school course lengths and prices 2026 short stays from the 2026 tables', () => {
    const {q} = make('2027-01-01', '2027-02-07', 2, 'ielts-starter');
    expect(q.quoteError).toContain('雅思起步最少报名3周');
    q.quotePlan.updateWeeks('course', 1, 3); q.quotePlan.courses[0].optionId = 'ielts-target'; expect(q.quoteError).toContain('雅思目标最少报名4周');
    q.quotePlan.updateWeeks('course', 1, 12); q.quotePlan.courses[0].optionId = 'ielts-starter'; expect(q.quoteError).toContain('最长8周');
    q.quotePlan.courses[0].optionId = 'general-business-and-bec'; expect(q.quoteError).toContain('最长4周');
    q.selectedRegistrationDate = '2026-12-31'; q.quotePlan.updateWeeks('course', 1, 2);
    expect(q.quoteError).toBe(''); expect(q.tuitionForSelectedWeeks).toBe(570); expect(q.roomFeeForSelectedWeeks).toBe(595);
  });
  it('prices one-week segments within a longer plan using the student total-course tier', () => {
    const {q} = make('2027-01-01', '2027-02-07');
    q.quotePlan.courses = [{id:1, optionId:'power-esl',startDate:'2027-02-07',weeks:1}, {id:3,optionId:'light-esl',startDate:'2027-02-14',weeks:3}];
    expect(q.tuitionForSelectedWeeks).toBe(927.5); expect(q.roomFeeForSelectedWeeks).toBe(950);
    expect(q.quoteError).toBe('');
    q.quotePlan.courses = [{id:1,optionId:'power-esl',startDate:'2027-02-07',weeks:20}]; q.quotePlan.rooms[0].weeks=20;
    expect(q.tuitionForSelectedWeeks).toBe(5200); expect(q.roomFeeForSelectedWeeks).toBe(4750);
  });
  it('limits the agency deduction to 5% of tuition and rooms before school offers, without other fees', () => {
    const {q,config} = make();
    expect(q.sidaDiscountAmount).toBe(94.5); expect(q.roomOfferDiscount).toBe(100); expect(q.quoteUsd).toBe(1845.5);
    config.quoteSettings.promotions.find(p=>p.id==='sida-discount')!.discountValue=10;
    expect(q.sidaDiscountAmount).toBe(94.5);
    q.returningStudent=true; expect(q.sidaDiscountAmount).toBe(94.5); expect(q.quoteUsd).toBe(1695.5);
  });
  it('honours both registration endpoints and the inclusive last arrival date', () => {
    const {q} = make('2026-11-01','2027-05-02'); expect(q.roomOfferDiscount).toBe(100);
    q.selectedRegistrationDate='2026-12-31'; expect(q.roomOfferDiscount).toBe(100);
    q.selectedRegistrationDate='2026-10-31'; expect(q.roomOfferDiscount).toBe(0);
    q.selectedRegistrationDate='2027-01-01'; expect(q.roomOfferDiscount).toBe(0);
    q.selectedRegistrationDate='2026-11-10'; q.quotePlan.updateStartDate('course',1,'2027-05-09'); expect(q.roomOfferDiscount).toBe(0);
  });
  it('removes only the three blackout weeks and stacks Christmas once', () => {
    const {q} = make('2026-11-10','2026-12-20',8);
    expect(q.roomOfferDiscount).toBe(125); expect(q.christmasPromotionDiscount).toBe(100); expect(q.quoteUsd).toBe(3516);
    expect(q.schoolPaymentItems.find(item=>item.label==='11月双人间住宿优惠')!.note).not.toContain('三人间');
    q.quotePlan.updateStartDate('course',1,'2027-01-03'); q.quotePlan.updateWeeks('course',1,4);
    expect(q.roomOfferDiscount).toBe(25); expect(q.christmasPromotionDiscount).toBe(0);
    q.quotePlan.rooms[0].optionId='quad-main'; expect(q.roomOfferDiscount).toBe(50);
    q.quotePlan.updateStartDate('course',1,'2027-01-24'); expect(q.roomOfferDiscount).toBe(200);
  });
  it('does not change accommodation savings when an identical room is split into segments', () => {
    const {q} = make('2026-11-10','2026-12-20',8); const discount=q.roomOfferDiscount;
    q.quotePlan.rooms=[{id:2,optionId:'twin-main',startDate:'2026-12-20',weeks:1},{id:4,optionId:'twin-main',startDate:'2026-12-27',weeks:7}];
    expect(q.roomOfferDiscount).toBe(discount);
    q.quotePlan.rooms[1].optionId='off-campus-family'; expect(q.roomOfferDiscount).toBe(25);
  });
  it('confirms the school-specific 40-dollar summer rate, minimum stay and family-only condo restriction', () => {
    const {q} = make('2027-01-01','2027-06-27',8,'power-esl','off-campus-standard-single');
    expect(q.seasonalSurcharge).toBe(280); expect(q.quoteError).toContain('仅接受家庭');
    q.familyTravel=true; expect(q.quoteError).toBe('');
    q.quotePlan.updateWeeks('course',1,3); expect(q.quoteError).toContain('最短报名4周');
    q.quotePlan.updateWeeks('course',1,4); q.quotePlan.updateStartDate('course',1,'2027-08-08'); expect(q.seasonalSurcharge).toBe(40);
    q.quotePlan.updateStartDate('course',1,'2027-08-15'); expect(q.seasonalSurcharge).toBe(0);
  });
  // User rule 2026-12-02: I.BREEZE issues a new offer every month, so November's ends on 2026/11/30 and December's
  // (2026/12/01–12/31, arrival by 2027/05/02) is its own rule without November's 2027/01/03–01/23 exclusion.
  it('moves a 2026-11-23 publication onto the December notice once, keeping fees and employee text', () => {
    const old=createDefaultIbreezeContentConfig(); old.quoteSettings.ibreezePolicyVersion=20261123;
    const rule=(config: typeof old, id: string)=>config.quoteSettings.promotions.find(p=>p.id===id);
    old.quoteSettings.promotions=old.quoteSettings.promotions.filter(p=>!p.id.startsWith('december-'));
    for (const id of ['november-twin','november-multi']) { delete rule(old,id)!.ruleKind; rule(old,id)!.registrationEnd='2026-12-31'; }
    rule(old,'november-twin')!.description='2026/11/01–12/31报名，最晚2027/05/02入学；IB1/IB2双人间优惠100美元／4周，2027/01/03–01/23住宿不计优惠。';
    rule(old,'november-multi')!.description='员工改过的说明';
    rule(old,'christmas-2026')!.description='2026/12/27–2027/01/02期间在读，每位学生减100美元；课程须连续覆盖，只有住宿覆盖或课程间断不适用。';
    old.localFees[0].amount=8001;
    const next=cloneIbreezeContentConfig(old);
    expect(rule(next,'november-twin')!.registrationEnd).toBe('2026-11-30');
    expect(rule(next,'november-multi')!.registrationEnd).toBe('2026-11-30');
    expect(rule(next,'november-twin')!.ruleKind).toBe(IBREEZE_ROOM_OFFER_KIND);
    expect(rule(next,'november-twin')!.description).toContain('2026/11/01–11/30报名');
    expect(rule(next,'november-multi')!.description).toBe('员工改过的说明');
    expect(rule(next,'december-twin')!.registrationStart).toBe('2026-12-01');
    expect(rule(next,'december-multi')!.description).not.toContain('01/03');
    expect(rule(next,'christmas-2026')!.description).toContain('住单人间和公寓也适用');
    expect(next.localFees[0].amount).toBe(8001);
    expect(next.quoteSettings.ibreezePolicyVersion).toBe(20261202);
    rule(next,'december-twin')!.description='员工改的12月说明';
    expect(rule(cloneIbreezeContentConfig(next),'december-twin')!.description).toBe('员工改的12月说明');
    expect(cloneIbreezeContentConfig(next).quoteSettings.promotions.filter(p=>p.id.startsWith('december-')).length).toBe(2);
  });
  it('gives December registrations the full room offer over January and keeps the exclusion for November registrations', () => {
    const {q}=make('2026-12-02','2026-12-27',8);
    expect(q.roomOfferDiscount).toBe(200); expect(q.christmasPromotionDiscount).toBe(100);
    expect(q.schoolPaymentItems.map(item=>item.label)).toContain('12月双人间住宿优惠');
    q.quotePlan.rooms[0].optionId='quad-main'; expect(q.roomOfferDiscount).toBe(400);
    expect(q.schoolPaymentItems.map(item=>item.label)).toContain('12月三/四人间住宿优惠');
    q.quotePlan.rooms[0].optionId='single-main'; expect(q.roomOfferDiscount).toBe(0); expect(q.christmasPromotionDiscount).toBe(100);
    q.quotePlan.rooms[0].optionId='off-campus-family'; expect(q.roomOfferDiscount).toBe(0); expect(q.christmasPromotionDiscount).toBe(100);
    q.quotePlan.rooms[0].optionId='twin-main'; q.selectedRegistrationDate='2026-11-20';
    expect(q.roomOfferDiscount).toBe(125); expect(q.schoolPaymentItems.map(item=>item.label)).toContain('11月双人间住宿优惠');
    q.selectedRegistrationDate='2026-12-01'; expect(q.roomOfferDiscount).toBe(200);
    q.selectedRegistrationDate='2026-11-30'; expect(q.roomOfferDiscount).toBe(125);
  });
  it('upgrades a legacy publication once while keeping employee notes, 2026 rates and unrelated fees', () => {
    const old=createDefaultIbreezeContentConfig(); delete old.quoteSettings.ibreezePolicyVersion;
    old.courses[0].tuition=777; old.courses[0].tuition2027=777; old.courses[0].note='员工课程说明';
    old.rooms[0].fee2027=123; old.localFees[0].amount=8001;
    old.quoteSettings.promotions=old.quoteSettings.promotions.filter(p=>!p.id.startsWith('november-'));
    old.quoteSettings.promotions.find(p=>p.id==='sida-discount')!.discountValue=10;
    old.quoteImageSettings.benefits[1]={title:'价格保护',text:'更低价退差价'};
    const next=cloneIbreezeContentConfig(old);
    expect(next.courses[0].tuition).toBe(777); expect(next.courses[0].tuition2027).toBe(770); expect(next.courses[0].note).toBe('员工课程说明');
    // The school's 2026-11 fee sheet replaces every built-in local-fee rule once.
    expect(next.localFees[0].amount).toBe(createDefaultIbreezeContentConfig().localFees[0].amount);
    expect(next.quoteSettings.promotions.filter(p=>p.id.startsWith('november-')).length).toBe(2);
    expect(next.quoteSettings.promotions.find(p=>p.id==='sida-discount')!.discountValue).toBe(5);
    expect(JSON.stringify(next.quoteImageSettings.benefits)).not.toContain('退差价');
    next.courses[0].tuition2027=780; expect(cloneIbreezeContentConfig(next).courses[0].tuition2027).toBe(780);
    expect(old.courses[0].tuition2027).toBe(777);
  });
  // User rules 2026-12-02: from 15 a minor takes any regular course at its own price; 5–14 must take Junior.
  it('prices minors at the chosen course in each price year and keeps the 青少年管理费 outside discounts', () => {
    const {q}=make('2027-01-01','2027-02-07'); q.selectedAgeGroup='15-17';
    expect(q.tuitionForSelectedWeeks).toBe(1040); expect(q.minorManagementFee).toBe(0);
    expect(q.sidaDiscountAmount).toBe(99.5); expect(q.optionalFeeItems[0].amount).not.toBe('已含');
    q.minorWithoutParent=true; expect(q.minorManagementFee).toBe(100); expect(q.optionalFeeItems[0].amount).toBe('已含');
    q.selectedRegistrationDate='2026-12-31'; expect(q.tuitionForSelectedWeeks).toBe(990);
    q.selectedAgeGroup='under-15'; expect(q.quoteError).toContain('未满15岁须选择青少年英语课程');
    q.quotePlan.courses[0].optionId='junior-english'; expect(q.quoteError).toBe(''); expect(q.tuitionForSelectedWeeks).toBe(1290);
    q.selectedAgeGroup='adult'; expect(q.minorManagementFee).toBe(0);
  });
  // User decisions 2026-12-02: 25 dollars for every enrolled week, never rounded up to a 4-week block, only without parents.
  it('charges the 青少年管理费 at 25 dollars per enrolled week only to minors without parents', () => {
    const {q}=make('2026-12-02','2027-01-10',6,'light-esl','quad-main'); q.selectedAgeGroup='15-17'; q.minorWithoutParent=true;
    expect(q.minorManagementFee).toBe(150);
    expect(q.schoolPaymentItems.find(item=>item.label==='青少年管理费')!.note).toContain('25美元／周 × 6周');
    q.quotePlan.updateWeeks('course',1,9); q.quotePlan.updateWeeks('room',2,9);
    expect(q.minorManagementFee).toBe(225);
    q.minorWithoutParent=false; expect(q.minorManagementFee).toBe(0);
    expect(q.schoolPaymentItems.some(item=>item.label==='青少年管理费')).toBeFalse();
  });
  it('keeps course-length limits for 15–17-year-olds', () => {
    const {q}=make('2027-01-01','2027-02-07',12,'ielts-starter','quad-main'); q.selectedAgeGroup='15-17';
    expect(q.quoteError).toContain('雅思起步课程最长8周');
    q.quotePlan.courses[0].optionId='general-business-and-bec'; expect(q.quoteError).toContain('商务英语课程最长4周');
    q.quotePlan.courses[0].optionId='power-esl'; expect(q.quoteError).toBe('');
  });
});

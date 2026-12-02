import { textbookGroups, textbookPeriods } from '../school-textbook-estimate';
import { SchoolQuotePlan, quoteMoney } from '../../../components/school-quote-plan';
import { CiaContentConfig, CiaLocalFeeRule, CiaPromotionRule } from '../cia-school/cia-content-config';
import { IBREEZE_COURSES, IBREEZE_ROOMS } from './ibreeze-catalog';
import { IBREEZE_ROOM_OFFER_KIND, createDefaultIbreezeContentConfig } from './ibreeze-content-config';
import { IBREEZE_PRICE_REGISTRATION_START, IBREEZE_PROMOTION_BLACKOUT } from './ibreeze-pricing-2027';

const DEFAULT_IBREEZE_CONTENT = createDefaultIbreezeContentConfig();
const localDate = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const nextSunday = () => { const date = new Date(); date.setDate(date.getDate() + (7 - date.getDay()) % 7); return localDate(date); };

export interface IbreezeQuotePrices {
  courseOptions: typeof IBREEZE_COURSES;
  roomOptions: typeof IBREEZE_ROOMS;
  registrationFee: number;
  seasonalFeePerWeek: number;
  usdToCny: number;
  phpPerCny: number;
  exchangeRateDate: string;
  exchangeRateLive: boolean;
  contentConfig?: () => CiaContentConfig;
}
interface LocalFee { item: string; amount: string; note: string; quantity: number; total: number; waived?: boolean; }
export type IbreezeVisaType = 30 | 59 | 'student' | 'work' | 'srrv' | 'sirv';

/** One person owns all their periods. Concurrent students never share overlap validation. */
export class IbreezeStudentQuote {
  constructor(private readonly prices: IbreezeQuotePrices) {}
  get courseOptions() { return this.prices.courseOptions; }
  get roomOptions() { return this.prices.roomOptions; }
  get registrationFee() { return this.prices.registrationFee; }
  get seasonalFeePerWeek() { return this.prices.seasonalFeePerWeek; }
  get usdToCny() { return this.prices.usdToCny; }
  get phpPerCny() { return this.prices.phpPerCny; }
  get exchangeRateDate() { return this.prices.exchangeRateDate; }
  get exchangeRateLive() { return this.prices.exchangeRateLive; }
  private get contentConfig() { return this.prices.contentConfig?.() ?? DEFAULT_IBREEZE_CONTENT; }
  private promotion(id: string): CiaPromotionRule | undefined { return this.contentConfig.quoteSettings.promotions.find(item => item.id === id); }
  get sidaDiscountRate() {
    const rule = this.promotion('sida-discount');
    const percent = Number.isFinite(rule?.discountValue) ? rule!.discountValue : 5;
    return rule?.enabled === false ? 1 : 1 - Math.min(5, Math.max(0, percent)) / 100;
  }
  readonly weekOptions = [1, 2, 3, 4, 8, 12, 16, 20, 24];
  returningStudent = false;
  readonly visaOptions: { value: IbreezeVisaType; label: string }[] = [
    { value: 30, label: '30天旅游签证' }, { value: 59, label: '59天旅游签证' },
    { value: 'student', label: '学生签证' }, { value: 'work', label: '工作签证' },
    { value: 'srrv', label: 'SRRV绿卡' }, { value: 'sirv', label: 'SIRV卡' },
  ];
  visaType: IbreezeVisaType = 30;
  get initialVisaDays(): 30 | 59 { return this.visaType === 59 ? 59 : 30; }
  set initialVisaDays(value: 30 | 59) { this.visaType = value; }
  get visaLabel() { return this.visaOptions.find(option => option.value === this.visaType)?.label ?? ''; }
  get isLongTermVisa() { return ['student', 'work', 'srrv', 'sirv'].includes(String(this.visaType)); }
  get visaExemptionNote() { return `${this.visaLabel}暂按免收预估；各校要求及政策可能不同，须由顾问向学校确认是否免收。`; }
  get selectedStartDate() { return this.quotePlan.startDate; }
  selectedRegistrationDate = localDate();
  familyTravel = false;
  get uses2027Prices() { return this.selectedRegistrationDate >= IBREEZE_PRICE_REGISTRATION_START; }
  get priceYearText() { return this.uses2027Prices ? '2027价目表' : '2026价目表'; }
  /** User rule 2026-12-02: from 15 a student may take any regular course at its own price; 5–14 must take Junior. */
  private ageGroup: 'adult' | '15-17' | 'under-15' = 'adult';
  get selectedAgeGroup() { return this.ageGroup; }
  set selectedAgeGroup(value: 'adult' | '15-17' | 'under-15') {
    this.ageGroup = value;
    if (value === 'adult') this.minorWithoutParent = false;
  }
  minorWithoutParent = false;

  readonly quotePlan = new SchoolQuotePlan('intensive-speaking', 'quad-main', nextSunday(), this.weekOptions,
    kind => kind === 'course'
      ? this.courseOptions.map(course => ({ id: course.id, name: course.name, details: course.lessons }))
      : this.roomOptions.map(room => ({ id: room.id, name: room.name, details: room.note })),
    (kind, row) => {
      // Every age pays the price of the course it takes (minors no longer pay Junior tuition for other courses).
      const id = row.optionId;
      const course = this.contentConfig.courses.find(item => item.id === id);
      const room = this.contentConfig.rooms.find(item => item.id === id);
      // Under four course weeks the school lists exact short-stay prices; from four weeks every period is proportional.
      if (row.weeks < 4) return this.shortStayTable(kind === 'course' ? course : room)?.[String(row.weeks)] ?? 0;
      const rate = kind === 'course'
        ? (this.uses2027Prices ? course?.tuition2027 : this.courseOptions.find(item => item.id === id)?.tuition) ?? 0
        : (this.uses2027Prices ? room?.fee2027 : this.roomOptions.find(item => item.id === id)?.fee) ?? 0;
      return this.roundMoney(rate * row.weeks / 4);
    });

  private shortStayTable(item?: { feeByWeeks?: Record<string, number>; feeByWeeks2027?: Record<string, number> }) {
    return this.uses2027Prices ? item?.feeByWeeks2027 : item?.feeByWeeks;
  }
  /** School minimums: IELTS Starter runs 3–8 weeks, IELTS Target at least 4. */
  minimumWeeks(courseId: string) { return courseId === 'ielts-target' ? 4 : courseId === 'ielts-starter' ? 3 : 1; }
  get tuitionForSelectedWeeks() { return this.quotePlan.total('course'); }
  get roomFeeForSelectedWeeks() { return this.quotePlan.total('room'); }
  get isMinor() { return this.selectedAgeGroup !== 'adult'; }
  get courseAndRoomBase() { return this.tuitionForSelectedWeeks + this.roomFeeForSelectedWeeks; }
  get sidaDiscountAmount() { return this.roundMoney(this.courseAndRoomBase * (1 - this.sidaDiscountRate)); }
  get afterSidaDiscount() { return this.courseAndRoomBase - this.sidaDiscountAmount; }
  get registrationAmount() {
    const rule = this.promotion('returning-registration');
    return this.returningStudent && rule?.enabled !== false ? 0 : this.registrationFee;
  }
  roomPromotionRate(id: string) {
    const rule = this.septemberRules.find(item => item.enabled && item.eligibleRoomIds?.includes(id));
    return rule?.discountValue ?? 0;
  }
  private get septemberRules() { return ['september-twin', 'september-multi'].map(id => this.promotion(id)).filter((item): item is CiaPromotionRule => !!item); }
  private promotionDateEligible(rule: CiaPromotionRule): boolean {
    return (!rule.registrationStart || this.selectedRegistrationDate >= rule.registrationStart)
      && (!rule.registrationEnd || this.selectedRegistrationDate <= rule.registrationEnd)
      && (!rule.arrivalStart || this.selectedStartDate >= rule.arrivalStart)
      && (!rule.arrivalEnd || this.selectedStartDate <= rule.arrivalEnd);
  }
  get septemberPromotionEligible() {
    return this.septemberRules.some(rule => rule.enabled && this.promotionDateEligible(rule));
  }
  get septemberPromotionDiscount() {
    return this.septemberRules.filter(rule => rule.enabled && this.promotionDateEligible(rule)).reduce((total, rule) => total
      + this.quotePlan.rooms.filter(row => rule.eligibleRoomIds?.includes(row.optionId))
        .reduce((sum, row) => sum + Math.floor(row.weeks / (rule.incrementWeeks ?? 4)) * (rule.incrementValue ?? rule.discountValue), 0), 0);
  }
  get septemberPromotionText() {
    const descriptions = this.septemberRules.filter(item => item.enabled).map(item => item.description);
    return descriptions.join(' ');
  }
  /**
   * Monthly room offers (user 2026-12-02): each month's rules carry `IBREEZE_ROOM_OFFER_KIND` and apply by their own
   * registration and arrival dates, so an expired month's offer only reaches students who registered in that month.
   * Only November's offer leaves out the 2027/01/03–01/23 accommodation weeks.
   */
  private roomOfferAmount(rule: CiaPromotionRule): number {
    if (!rule.enabled || !this.promotionDateEligible(rule) || this.quotePlan.roomWeeks < (rule.minimumAccommodationWeeks || 0)) return 0;
    const rows = this.quotePlan.rooms.filter(row => rule.eligibleRoomIds?.includes(row.optionId));
    const blackoutWeeks = rule.id.startsWith('november-')
      ? this.quotePlan.overlapWeeks(IBREEZE_PROMOTION_BLACKOUT.start, IBREEZE_PROMOTION_BLACKOUT.end, rows) : 0;
    const weeks = this.quotePlan.weekStarts(rows).length - blackoutWeeks;
    return this.roundMoney(Math.max(0, weeks) * (rule.incrementValue ?? rule.discountValue) / (rule.incrementWeeks ?? 4));
  }
  /** The room offers this student's dates and rooms qualify for, each with its own name, note and amount. */
  get roomOffers(): Array<{ rule: CiaPromotionRule; amount: number }> {
    return this.contentConfig.quoteSettings.promotions.filter(rule => rule.ruleKind === IBREEZE_ROOM_OFFER_KIND)
      .map(rule => ({ rule, amount: this.roomOfferAmount(rule) })).filter(item => item.amount > 0);
  }
  get roomOfferDiscount() { return this.roundMoney(this.roomOffers.reduce((sum, item) => sum + item.amount, 0)); }
  get christmasPromotionDiscount() {
    const rule = this.promotion('christmas-2026');
    return rule?.enabled && rule.coverageStart && rule.coverageEnd && this.quotePlan.covers(rule.coverageStart, rule.coverageEnd)
      ? rule.discountValue : 0;
  }
  get christmasPromotionText() { return this.promotion('christmas-2026')?.description ?? '2026/12/27–2027/01/02期间在读，每位学生额外优惠100美元。'; }
  get peakSeasonWeeks() {
    const ranges = this.contentConfig?.quoteSettings.peakSeasonRanges.filter(item => item.enabled)
      ?? [{ start: '2026-06-28', end: '2026-08-15' }, { start: '2027-06-27', end: '2027-08-14' }];
    return ranges.reduce((sum, range) => sum + this.quotePlan.overlapWeeks(range.start, range.end), 0);
  }
  get seasonalSurcharge() { return this.peakSeasonWeeks * this.seasonalFeePerWeek; }
  get guardianRequired() { return this.isMinor && this.minorWithoutParent; }
  /**
   * 青少年管理费 per week (user decisions 2026-12-02): 25 dollars for every enrolled week, not rounded up to 4-week
   * blocks, for every student under 18 who comes without parents; a minor with parents pays none. The employee editor
   * stores it per 4 weeks (未成年管理费（美元/4周）, default 100), so a week is a quarter.
   */
  get minorManagementFeePerWeek() { return this.roundMoney((this.contentConfig?.quoteSettings.minorManagementFeePerPeriod ?? 100) / 4); }
  get minorManagementFee() { return this.guardianRequired ? this.roundMoney(this.quotePlan.stayWeeks * this.minorManagementFeePerWeek) : 0; }
  get minorManagementFeeRateText() { return `${this.formatUsd(this.minorManagementFeePerWeek)}美元／周 × ${this.quotePlan.stayWeeks}周`; }
  get guardianNote() { return '无父母陪同时收取，含机场接机和每4周一次跳岛游。'; }
  get quoteError() {
    if (this.quotePlan.error) return this.quotePlan.error;
    if (!this.visaOptions.some(option => option.value === this.visaType)) return '请选择有效的签证类型。';
    if (this.selectedAgeGroup === 'under-15' && this.quotePlan.courses.some(row => row.optionId !== 'junior-english')) return '未满15岁须选择青少年英语课程，请调整课程安排后再生成报价。';
    if (!this.quotePlan.date(this.selectedRegistrationDate)) return '请选择有效的报名注册日期。';
    if (this.selectedRegistrationDate > this.selectedStartDate) return '报名日不能晚于入学日期，请核对日期。';
    // Course lengths belong to the course, so they also hold for 15–17-year-olds.
    const courseWeeks = (id: string) => this.quotePlan.courses.filter(row => row.optionId === id).reduce((sum, row) => sum + row.weeks, 0);
    for (const id of ['ielts-target', 'ielts-starter']) {
      const weeks = courseWeeks(id);
      if (weeks > 0 && weeks < this.minimumWeeks(id)) return `${this.courseName(id)}最少报名${this.minimumWeeks(id)}周，请调整课程周数。`;
    }
    if (courseWeeks('ielts-starter') > 8) return '雅思起步课程最长8周，之后可升入雅思目标课程，请调整课程安排。';
    if (courseWeeks('general-business-and-bec') > 4) return '商务英语课程最长4周，请调整课程安排。';
    if (this.quotePlan.courseWeeks < 4) {
      const tier = String(this.quotePlan.courseWeeks);
      for (const row of this.quotePlan.courses) {
        const course = this.contentConfig.courses.find(item => item.id === row.optionId);
        if (!this.shortStayTable(course)?.[tier]) return '所选课程没有该周数的短期价格，请调整课程或周数。';
      }
      for (const row of this.quotePlan.rooms) {
        const room = this.contentConfig.rooms.find(item => item.id === row.optionId);
        if (!this.shortStayTable(room)?.[tier]) return '所选房型没有该周数的短期价格，请联系顾问确认。';
      }
    }
    const summerWeeks = this.quotePlan.overlapWeeks('2027-06-27', '2027-08-14', [...this.quotePlan.courses, ...this.quotePlan.rooms]);
    if (summerWeeks && this.quotePlan.courseWeeks < 4) return '2027暑期最短报名4周，请调整学习周数。';
    if (!this.familyTravel && this.quotePlan.overlapWeeks('2027-06-27', '2027-08-14', this.quotePlan.rooms.filter(row => row.optionId.startsWith('off-campus-')))) return '2027暑期公寓仅接受家庭学生，请确认家庭同行或选择校内宿舍。';
    return '';
  }
  private courseName(id: string) { return (this.contentConfig.courses.find(item => item.id === id)?.name ?? id).split(' ')[0]; }
  get courseEligibilityText() {
    if (this.selectedAgeGroup === 'under-15') return '5–14岁：须读青少年英语课程。';
    if (this.selectedAgeGroup === '15-17') return '15–17岁：可选所有常规课程，课程费按所选课程计算。';
    return '18岁及以上：按所选课程收费。';
  }
  get quoteUsd() {
    return Math.max(0, this.roundMoney(this.registrationAmount + this.afterSidaDiscount + this.seasonalSurcharge
      + this.minorManagementFee - this.septemberPromotionDiscount - this.roomOfferDiscount - this.christmasPromotionDiscount));
  }
  get quoteUsdText() { return `${this.formatUsd(this.quoteUsd)} 美元`; }
  get quoteCnyText() { return `约 ${Math.round(this.quoteUsd * this.usdToCny).toLocaleString('zh-CN')} 元`; }
  get exchangeRateText() { return this.exchangeRateLive && this.exchangeRateDate ? `汇率日期 ${this.exchangeRateDate}` : '暂按备用汇率估算'; }
  get campusWeeks() { return this.quotePlan.rooms.filter(row => !row.optionId.startsWith('off-campus-')).reduce((sum, row) => sum + row.weeks, 0); }
  get condoWeeks() { return this.quotePlan.roomWeeks - this.campusWeeks; }
  get visaExtensionCount() { return this.isLongTermVisa ? 0 : Math.max(0, Math.ceil((this.quotePlan.stayWeeks * 7 - this.initialVisaDays) / 30)); }
  get visaExtensionTotal() {
    const fee = this.contentConfig?.localFees.find(item => item.id === 'visa-extension');
    return (fee?.rates ?? [6410, 4440, 5040, 4440, 5040]).slice(0, this.visaExtensionCount).reduce((sum, amount) => sum + amount, 0);
  }
  get localFees(): LocalFee[] {
    const fees = this.contentConfig.localFees.filter(item => item.enabled && item.includeInTotal).sort((a, b) => a.sortOrder - b.sortOrder);
    return fees.map(fee => this.calculateLocalFee(fee));
  }
  get localFeesTotal() { return this.localFees.reduce((sum, fee) => sum + fee.total, 0); }
  get localFeesCnyText() { return `约 ${Math.round(this.localFeesTotal / this.phpPerCny).toLocaleString('zh-CN')} 元`; }
  get depositAmount() {
    const settings = this.contentConfig?.quoteSettings;
    return this.quotePlan.roomWeeks >= 8 ? settings?.roomDeposit8WeeksOrMore ?? 5000 : settings?.roomDepositUnder8Weeks ?? 3000;
  }
  get optionalFeeItems() {
    const settings = this.contentConfig?.quoteSettings;
    const sundayPickup = settings?.airportPickupSundayUsd ?? 30;
    const saturdayPickup = settings?.airportPickupSaturdayUsd ?? 50;
    return [
      { label: '宿务麦克坦机场接机', amount: this.guardianRequired ? '已含' : `周日${quoteMoney(sundayPickup)}美元／周六${quoteMoney(saturdayPickup)}美元`,
        cnyAmount: this.guardianRequired ? '' : `约人民币 ${Math.round(sundayPickup * this.usdToCny)}／${Math.round(saturdayPickup * this.usdToCny)} 元`,
        note: this.guardianRequired ? '已包含在青少年管理费中，不重复收费' : '可选，也可自行前往；不计入学杂费合计' },
      { label: '房间押金（可退）', amount: this.formatPhp(this.depositAmount),
        cnyAmount: `约人民币 ${Math.round(this.depositAmount / this.phpPerCny).toLocaleString('zh-CN')} 元`,
        note: '不足8周3,000比索，8周及以上5,000比索；无损坏及无欠费时可退' },
    ];
  }
  get schoolPaymentItems() {
    const sidaRule = this.promotion('sida-discount');
    const christmasRule = this.promotion('christmas-2026');
    const peakRanges = this.contentConfig.quoteSettings.peakSeasonRanges.filter(item => item.enabled);
    return [
      { icon: '注', label: '注册费', amount: `${this.formatUsd(this.registrationAmount)} 美元`, note: '一次性费用，老学员返校免费' },
      ...(sidaRule?.enabled === false ? [] : [{ icon: '折', label: '思达启航折扣', amount: `− ${this.formatUsd(this.sidaDiscountAmount)} 美元`, note: `官方课程费和住宿费合计优惠${Math.round((1 - this.sidaDiscountRate) * 100)}%；注册费、当地费用及其他费用不参与。` }]),
      ...(this.septemberPromotionDiscount ? [{ icon: '惠', label: '9月住宿优惠', amount: `− ${this.formatUsd(this.septemberPromotionDiscount)} 美元`, note: this.septemberPromotionText }] : []),
      ...this.roomOffers.map(({ rule, amount }) => ({ icon: '惠', label: rule.name, amount: `− ${this.formatUsd(amount)} 美元`, note: rule.description })),
      ...(this.christmasPromotionDiscount ? [{ icon: '惠', label: christmasRule?.name ?? '圣诞特别优惠', amount: `− ${this.formatUsd(this.christmasPromotionDiscount)} 美元`, note: this.christmasPromotionText }] : []),
      ...(this.seasonalSurcharge ? [{ icon: '附', label: '暑期附加费', amount: `${this.formatUsd(this.seasonalSurcharge)} 美元`, note: `${this.formatUsd(this.seasonalFeePerWeek)}美元／周，本次覆盖${this.peakSeasonWeeks}周；${peakRanges.map(item => `${item.start.replace(/-/g, '/')}–${item.end.slice(5).replace('-', '/')}${item.label.includes('预估') ? '预估' : '适用'}`).join('；')}` }] : []),
      ...(this.guardianRequired ? [{ icon: '青', label: '青少年管理费', amount: `${this.formatUsd(this.minorManagementFee)} 美元`, note: `${this.minorManagementFeeRateText}；${this.guardianNote}` }] : []),
    ];
  }

  formatUsd(value: number) { return quoteMoney(value); }
  formatPhp(value: number) { return `${quoteMoney(value)} 比索`; }
  private calculateLocalFee(fee: CiaLocalFeeRule): LocalFee {
    const periodWeeks = fee.periodWeeks ?? 4;
    const relevantWeeks = ['electricity', 'water'].includes(fee.id) ? this.campusWeeks : fee.id === 'condo-electricity' ? this.condoWeeks
      : fee.billingRule === 'per-course-period' ? this.quotePlan.courseWeeks : this.quotePlan.roomWeeks;
    const periodQuantity = fee.id === 'books' ? textbookPeriods(this.quotePlan.courses, periodWeeks, fee.rounding === 'proportional' ? 'proportional' : 'ceil') : fee.rounding === 'proportional' ? relevantWeeks / periodWeeks : Math.ceil(relevantWeeks / periodWeeks);
    const extensions = this.visaExtensionCount;
    const waived = this.isLongTermVisa && fee.waiveForLongTermVisa;
    let quantity = 1;
    let total = fee.amount;
    if (waived) { quantity = 0; total = 0; }
    else if (fee.billingRule === 'per-accommodation-period' || fee.billingRule === 'per-course-period') { quantity = periodQuantity; total = fee.amount * quantity; }
    else if (fee.billingRule === 'first-visa-extension') { quantity = extensions > 0 ? 1 : 0; total = fee.amount * quantity; }
    else if (fee.billingRule === 'long-term-or-first-extension') { quantity = this.isLongTermVisa || extensions > 0 ? 1 : 0; total = fee.amount * quantity; }
    else if (fee.billingRule === 'visa-extension-schedule') { quantity = extensions; total = (fee.rates ?? [fee.amount]).slice(0, extensions).reduce((sum, value) => sum + value, 0); }
    const amount = fee.billingRule === 'per-accommodation-period' || fee.billingRule === 'per-course-period'
      ? `${quoteMoney(fee.amount)} 比索／${periodWeeks === 1 ? '' : periodWeeks}周`
      : fee.billingRule === 'visa-extension-schedule' && extensions > 1 ? '按续签次数累计' : `${quoteMoney(fee.amount)} 比索／次`;
    const touristVisaNote = `按${this.initialVisaDays}天旅游签证预估`;
    const editableVisaNote = fee.note.split('；长期签证')[0].trim();
    const note = waived ? this.visaExemptionNote : fee.billingRule === 'visa-extension-schedule'
      ? extensions
        ? `${touristVisaNote}；${editableVisaNote} 本次${extensions}次：${(fee.rates ?? [fee.amount]).slice(0, extensions).map(value => quoteMoney(value)).join('、')}比索。`
        : `${touristVisaNote}；${editableVisaNote} 本次无需续签。`
      : fee.billingRule === 'first-visa-extension' && !this.isLongTermVisa ? `${touristVisaNote}；${fee.note}` : fee.note;
    return { item: fee.name, amount, quantity, total: this.roundMoney(total), note, ...(waived ? { waived: true } : {}) };
  }
  private roundMoney(value: number) { return Math.round(value * 100) / 100; }
  private isDateBetween(value: string, start: string, end: string) { return value >= start && value <= end; }
}

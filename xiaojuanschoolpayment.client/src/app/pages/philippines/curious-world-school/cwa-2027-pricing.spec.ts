import {
  CWA_FOUR_WEEK_FEES,
  CwaCourseId,
  CwaRoomId,
  cwaLocalFeeKnownTotal,
  cwaLocalFeeLines,
  cwaPackageFee,
  cwaWorkcationAllowed,
} from './cwa-2027-pricing';

// Rows copied cell by cell from the school's 2027 Price List (1–24 weeks).
const PRICE_TABLE_ROWS: Array<[CwaCourseId, CwaRoomId, number[]]> = [
  ['esl-standard', 'single', [945, 1365, 1785, 2100, 2625, 3150, 3675, 4180, 4705, 5230, 5755, 6260, 6785, 7310, 7835, 8340, 8865, 9390, 9915, 10420, 10945, 11470, 11995, 12500]],
  ['esl-standard', 'quad', [630, 910, 1190, 1400, 1750, 2100, 2450, 2780, 3130, 3480, 3830, 4160, 4510, 4860, 5210, 5540, 5890, 6240, 6590, 6920, 7270, 7620, 7970, 8300]],
  ['esl-intensive', 'twin', [810, 1170, 1530, 1800, 2250, 2700, 3150, 3580, 4030, 4480, 4930, 5360, 5810, 6260, 6710, 7140, 7590, 8040, 8490, 8920, 9370, 9820, 10270, 10700]],
  ['esl-super-intensive', 'triple', [810, 1170, 1530, 1800, 2250, 2700, 3150, 3580, 4030, 4480, 4930, 5360, 5810, 6260, 6710, 7140, 7590, 8040, 8490, 8920, 9370, 9820, 10270, 10700]],
  ['test-standard', 'single', [990, 1430, 1870, 2200, 2750, 3300, 3850, 4380, 4930, 5480, 6030, 6560, 7110, 7660, 8210, 8740, 9290, 9840, 10390, 10920, 11470, 12020, 12570, 13100]],
  ['test-intensive', 'quad', [765, 1105, 1445, 1700, 2125, 2550, 2975, 3380, 3805, 4230, 4655, 5060, 5485, 5910, 6335, 6740, 7165, 7590, 8015, 8420, 8845, 9270, 9695, 10100]],
  ['test-super-intensive', 'single', [1125, 1625, 2125, 2500, 3125, 3750, 4375, 4980, 5605, 6230, 6855, 7460, 8085, 8710, 9335, 9940, 10565, 11190, 11815, 12420, 13045, 13670, 14295, 14900]],
  ['workcation', 'single', [855, 1235, 1615, 1900, 2375, 2850, 3325, 3780, 4255, 4730, 5205, 5660, 6135, 6610, 7085, 7540, 8015, 8490, 8965, 9420, 9895, 10370, 10845, 11300]],
  ['workcation', 'quad', [540, 780, 1020, 1200, 1500, 1800, 2100, 2380, 2680, 2980, 3280, 3560, 3860, 4160, 4460, 4740, 5040, 5340, 5640, 5920, 6220, 6520, 6820, 7100]],
];

// TOTAL column (59-day visa) of the school's 2027 Local Fee List, 1–24 weeks.
const LOCAL_FEE_TOTALS_59 = [
  17900, 19900, 21900, 23900, 25900, 27900, 29900, 31900, 43530, 45530, 47530, 49530,
  57930, 59930, 61930, 63930, 71360, 73360, 75360, 77360, 83790, 85790, 87790, 89790,
];

describe('CWA 2027 pricing', () => {
  it('reproduces the school price table for every week from 1 to 24', () => {
    for (const [course, room, row] of PRICE_TABLE_ROWS) {
      row.forEach((expected, index) => {
        expect(cwaPackageFee(CWA_FOUR_WEEK_FEES[course][room], index + 1))
          .withContext(`${course} ${room} ${index + 1}W`)
          .toBe(expected);
      });
    }
  });

  it('refuses weeks outside the table', () => {
    expect(cwaPackageFee(2100, 0)).toBeNaN();
    expect(cwaPackageFee(2100, 25)).toBeNaN();
  });

  it('reproduces the 59-day local fee totals', () => {
    LOCAL_FEE_TOTALS_59.forEach((expected, index) => {
      const lines = cwaLocalFeeLines(index + 1, 'tourist59');
      expect(cwaLocalFeeKnownTotal(lines)).withContext(`${index + 1}W`).toBe(expected);
      expect(lines.some(line => line.amount === null)).toBeFalse();
    });
  });

  it('charges ACR from week 5 on a 30-day entry and leaves the extension amount open', () => {
    expect(cwaLocalFeeLines(4, 'tourist30').some(line => line.item === 'ACR I-Card')).toBeFalse();
    const five = cwaLocalFeeLines(5, 'tourist30');
    expect(five.find(line => line.item === 'ACR I-Card')?.amount).toBe(4500);
    expect(five.find(line => line.item === '签证延期')?.amount).toBeNull();
  });

  it('allows Workcation only inside the low season', () => {
    expect(cwaWorkcationAllowed('2027-04-04', 4)).toBeTrue();
    expect(cwaWorkcationAllowed('2027-09-05', 12)).toBeTrue();
    expect(cwaWorkcationAllowed('2027-01-03', 4)).toBeTrue();
    expect(cwaWorkcationAllowed('2027-01-24', 2)).toBeFalse();
    expect(cwaWorkcationAllowed('2027-06-20', 2)).toBeFalse();
    expect(cwaWorkcationAllowed('2027-02-07', 1)).toBeFalse();
  });
});

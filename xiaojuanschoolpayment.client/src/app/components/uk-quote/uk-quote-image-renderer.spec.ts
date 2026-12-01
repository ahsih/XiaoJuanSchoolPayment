// The original UK quote image (one consultant, include rows), still used by ATC and Babel. Burlington and
// St Giles draw the newer sheet in components/uk-quote-v2, which has its own spec.
import {
  buildAtcSheet,
  defaultAtcPlan,
  defaultAtcQuote,
  type AtcProgramme,
} from '../../pages/overseas-study-tour/ireland-schools/atc/atc-quote';
import { drawUkQuoteImage, ukQuoteImageHeight } from './uk-quote-image-renderer';
import { SIDA_CONSULTANT_MEDIA } from '../sida-consultants';

const CONTACT = { name: 'Jenny', title: '英爱留学规划', phone: '132 4982 7686', qrSrc: SIDA_CONSULTANT_MEDIA.Jenny.qrSrc };
const TODAY = '2026-12-05';

function sheet(plans: number, programme: AtcProgramme = 'course') {
  const input = defaultAtcQuote(TODAY, programme);
  input.plans = Array.from({ length: plans }, () => defaultAtcPlan(programme, TODAY));
  return buildAtcSheet(input, '2026年12月5日', { eurToCny: 8, date: '2026-12-04' }, CONTACT);
}

describe('UK quote image renderer', () => {
  const context = () => document.createElement('canvas').getContext('2d')!;

  it('sizes the image to its rows and grows with a second plan', () => {
    const one = ukQuoteImageHeight(context(), sheet(1));
    const two = ukQuoteImageHeight(context(), sheet(2));
    expect(one).toBeGreaterThan(1200);
    expect(two).toBeGreaterThanOrEqual(one);
  });

  for (const programme of ['course', 'renewal'] as const) {
    it(`draws a complete ${programme} image down to the footer`, () => {
      const data = sheet(2, programme);
      const canvas = document.createElement('canvas');
      const height = ukQuoteImageHeight(canvas.getContext('2d')!, data);
      canvas.width = 1032;
      canvas.height = height;
      const drawing = canvas.getContext('2d')!;
      expect(() => drawUkQuoteImage<HTMLImageElement>(drawing, data, {}, height)).not.toThrow();
      const footer = drawing.getImageData(40, height - 50, 1, 1).data;
      expect([footer[0], footer[1], footer[2]]).toEqual([15, 74, 47]);
    });
  }
});

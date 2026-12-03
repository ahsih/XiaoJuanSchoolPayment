import { courierTracking } from './courier-tracking';

describe('courierTracking (查物流)', () => {
  it('has no link without a number', () => {
    expect(courierTracking('顺丰', '')).toBeNull();
    expect(courierTracking(null, '   ')).toBeNull();
  });

  it('passes a known courier and asks 顺丰 for phone digits', () => {
    expect(courierTracking('圆通快递', 'YT 1234 5678')).toEqual({ url: 'https://www.kuaidi100.com/chaxun?com=yuantong&nu=YT12345678', needsPhoneDigits: false });
    expect(courierTracking('顺丰速运', 'SF1234567890')).toEqual({ url: 'https://www.kuaidi100.com/chaxun?com=shunfeng&nu=SF1234567890', needsPhoneDigits: true });
    expect(courierTracking('邮政EMS', '1234')!.url).toContain('com=ems&');
  });

  it('lets 快递100 recognise an unknown courier, but knows an SF number', () => {
    expect(courierTracking('', '78123456789')!.url).toBe('https://www.kuaidi100.com/chaxun?nu=78123456789');
    expect(courierTracking('其他', 'sf1234')!.needsPhoneDigits).toBeTrue();
  });

  it('encodes odd characters', () => {
    expect(courierTracking(null, 'A&B')!.url).toBe('https://www.kuaidi100.com/chaxun?nu=A%26B');
  });
});

/**
 * One-click courier lookup for the SIM card (user request 2026-12-03): a link to 快递100's free query page with the number filled
 * in, so the consultant sees the tracking without copying anything. No API, account or cost; our page does not read the result.
 * 快递100 recognises the courier from the number by itself; a known courier name is passed along so similar numbers are not
 * mixed up. 顺丰 then asks for the last 4 digits of the sender's or the recipient's phone.
 */
export interface CourierTracking {
  url: string;
  /** 顺丰 asks for 4 phone digits before it shows the tracking. */
  needsPhoneDigits: boolean;
}

const COURIERS: ReadonlyArray<{ names: string[]; code: string }> = [
  { names: ['顺丰', 'sf'], code: 'shunfeng' },
  { names: ['圆通'], code: 'yuantong' },
  { names: ['中通'], code: 'zhongtong' },
  { names: ['申通'], code: 'shentong' },
  { names: ['韵达'], code: 'yunda' },
  { names: ['京东'], code: 'jd' },
  { names: ['ems'], code: 'ems' },
];

export function courierTracking(carrier: string | null | undefined, trackingNumber: string | null | undefined): CourierTracking | null {
  const number = (trackingNumber ?? '').replace(/\s+/g, '');
  if (!number) return null;
  const name = (carrier ?? '').toLowerCase();
  let code = name ? COURIERS.find((courier) => courier.names.some((word) => name.includes(word)))?.code : undefined;
  if (!code && number.toUpperCase().startsWith('SF')) code = 'shunfeng';
  return {
    url: `https://www.kuaidi100.com/chaxun?${code ? `com=${code}&` : ''}nu=${encodeURIComponent(number)}`,
    needsPhoneDigits: code === 'shunfeng',
  };
}

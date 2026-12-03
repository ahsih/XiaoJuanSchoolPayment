/**
 * Student intake helpers for the consultant (user decisions 2026-12-02): the passport pinyin pre-filled from the Chinese name, and
 * the text a student sends back in WeChat (our information template) split into the record's fields. Both only pre-fill: the
 * consultant still checks them, and the order's checks flag what looks wrong.
 */
const COMPOUND_SURNAMES = ['欧阳', '司马', '上官', '诸葛', '东方', '皇甫', '尉迟', '公孙', '慕容', '长孙', '宇文', '司徒', '令狐', '夏侯', '轩辕', '端木', '独孤', '南宫', '西门', '百里', '呼延'];

/** ZHANG XIAOMING style, as printed on mainland Chinese passports (ü is written YU: 吕 → LYU). Empty when the name is not Chinese. */
export async function passportPinyin(chineseName: string): Promise<string> {
  const name = chineseName.replace(/\s+/g, '');
  if (!/^[一-龥]{2,6}$/.test(name)) return '';
  const { pinyin } = await import('pinyin-pro');
  const syllables = pinyin(name, { toneType: 'none', type: 'array', surname: 'head' }) as string[];
  const clean = syllables.map((item) => item.replace(/ü/g, 'yu').replace(/v/g, 'yu').toUpperCase());
  const surnameLength = COMPOUND_SURNAMES.some((surname) => name.startsWith(surname)) && name.length > 2 ? 2 : 1;
  return `${clean.slice(0, surnameLength).join('')} ${clean.slice(surnameLength).join('')}`.trim();
}

/** Same letters, ignoring spaces, slashes and case. */
export function samePassportName(a: string, b: string): boolean {
  const key = (value: string) => value.toUpperCase().replace(/[^A-Z]/g, '');
  return key(a) === key(b);
}

export interface StudentPasteFields {
  chineseName?: string;
  phone?: string;
  email?: string;
  weChat?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
}

/**
 * Reads lines such as “姓名：张三”, “电话 13800000000”, “邮箱：a@b.com”, “紧急联系人：李四 13900000000” or
 * “紧急联系人电话：139…”. Labels may use ：, :, or a space; unknown lines are ignored.
 */
export function parseStudentPaste(text: string): StudentPasteFields {
  const result: StudentPasteFields = {};
  const phoneOf = (value: string) => value.match(/\+?\d[\d\s-]{6,}\d/)?.[0].replace(/[\s-]/g, '');
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const match = line.match(/^([^:：\d]{1,12})[:：\s]\s*(.+)$/);
    if (!match) continue;
    const label = match[1].replace(/\s/g, '');
    const value = match[2].trim();
    if (/紧急联系人(电话|手机|联系方式)/.test(label)) result.emergencyContactPhone = phoneOf(value) ?? result.emergencyContactPhone;
    else if (/紧急联系人/.test(label)) {
      result.emergencyContactName = value.replace(/\+?\d[\d\s-]{6,}\d/, '').replace(/[，,（）()关系:：]/g, ' ').trim().split(/\s+/)[0] || result.emergencyContactName;
      result.emergencyContactPhone = phoneOf(value) ?? result.emergencyContactPhone;
    } else if (/^(学生)?(中文)?姓名$|^名字$/.test(label)) result.chineseName = value.split(/\s+/)[0];
    else if (/电话|手机|联系方式/.test(label)) result.phone = phoneOf(value) ?? result.phone;
    else if (/邮箱|email|e-mail/i.test(label)) result.email = value.match(/[^\s@]+@[^\s@]+\.[^\s@]+/)?.[0] ?? result.email;
    else if (/微信/.test(label)) result.weChat = value.split(/\s+/)[0];
  }
  return result;
}

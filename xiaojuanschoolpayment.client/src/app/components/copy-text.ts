import { studentCurrencyName, studentMoney } from '../../interfaces/student-application.dto';
import { SchoolPayeeAccountDTO } from '../../interfaces/money.dto';

/** Copies text to the clipboard; falls back to a hidden textarea, then to a prompt the user copies from. Resolves true when copied. */
export function copyText(text: string): Promise<boolean> {
  const fallback = (): boolean => {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    if (!ok) window.prompt('复制下面的内容：', text);
    return ok;
  };
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text).then(() => true, () => fallback());
  return Promise.resolve(fallback());
}

/**
 * A school's receiving account ready to send to whoever goes to the bank (user decision 2026-12-03): every account line, the
 * amount, and the student and order as the transfer note.
 */
export function payeeCopyText(snapshot: string, amount?: number | null, currencyCode?: string | null, studentName?: string | null, orderNumber?: string | null): string {
  const lines = snapshot.split('\n').map((line) => line.trim()).filter(Boolean)
    .map((line) => line.replace(/^币种：([A-Za-z]{3})$/, (_, code: string) => `币种：${studentCurrencyName(code)}（${code.toUpperCase()}）`));
  if (amount != null && currencyCode) lines.push(`付款金额：${studentMoney(amount, currencyCode)}`);
  const note = [studentName, orderNumber].filter(Boolean).join(' ');
  if (note) lines.push(`付款备注：${note}`);
  return lines.join('\n');
}

/** The same lines the server keeps as a request's account snapshot. */
export function accountSnapshot(account: SchoolPayeeAccountDTO): string {
  return [
    `户名：${account.accountName}`,
    `银行：${account.bankName}`,
    `账号：${account.accountNumber}`,
    account.swiftCode ? `SWIFT：${account.swiftCode}` : '',
    account.bankAddress ? `银行地址：${account.bankAddress}` : '',
    account.currencyCode ? `币种：${account.currencyCode}` : '',
  ].filter(Boolean).join('\n');
}

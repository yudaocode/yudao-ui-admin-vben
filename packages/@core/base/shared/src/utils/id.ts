/**
 * 解析数字 ID，超出安全范围时保留字符串
 *
 * 返回类型兼容现有 number 声明，大 ID 在运行时仍为 string；无效值返回 undefined
 */
export function parseId(value: unknown): number | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw === 'number') {
    if (!Number.isSafeInteger(raw) || raw < 0) return undefined;
    return (raw < Number.MAX_SAFE_INTEGER ? raw : String(raw)) as number;
  }
  if (typeof raw !== 'string' || !/^(?:0|[1-9]\d*)$/.test(raw))
    return undefined;
  const id = Number(raw);
  return (id < Number.MAX_SAFE_INTEGER ? id : raw) as number;
}

/** 判断 ID 的值类型（number 或 string），不代替合法性校验；静态类型同 parseId 按 number 收窄 */
export function isIdType(value: unknown): value is number {
  return typeof value === 'number' || typeof value === 'string';
}

/** 判断必须大于零的业务 ID */
export function isPositiveId(value: unknown): value is number | string {
  if (!isIdType(value)) return false;
  const id = parseId(value);
  return id !== undefined && id !== 0;
}

/** 精确比较数字 ID，空游标按零比较 */
export function compareId(
  a?: null | number | string,
  b?: null | number | string,
): number {
  const left = a == null ? 0 : parseId(a);
  const right = b == null ? 0 : parseId(b);
  if (left === undefined || right === undefined) throw new Error('无效的 ID');
  const x = String(left);
  const y = String(right);
  if (x.length !== y.length) return x.length - y.length;
  if (x === y) return 0;
  return x < y ? -1 : 1;
}

const hexList: string[] = [];
for (let i = 0; i <= 15; i++) {
  hexList[i] = i.toString(16);
}

/** 生成 32 位不带连字符的 UUID v4 */
export function buildUUID(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID().replaceAll('-', '');
  }
  let uuid = '';
  for (let i = 1; i <= 36; i++) {
    switch (i) {
      case 9:
      case 14:
      case 19:
      case 24: {
        uuid += '-';
        break;
      }
      case 15: {
        uuid += 4;
        break;
      }
      case 20: {
        uuid += hexList[(Math.random() * 4) | 8];
        break;
      }
      default: {
        uuid += hexList[Math.trunc(Math.random() * 16)];
      }
    }
  }
  return uuid.replaceAll('-', '');
}

let unique = 0;
/** 生成短编号，格式为 `${prefix}_${随机数}${自增序号}${时间戳}` */
export function buildShortId(prefix = ''): string {
  const time = Date.now();
  const random = Math.floor(Math.random() * 1_000_000_000);
  unique++;
  return `${prefix}_${random}${unique}${String(time)}`;
}

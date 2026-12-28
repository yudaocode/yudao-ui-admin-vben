import { describe, expect, it } from 'vitest';

import {
  checkFileSize,
  checkFileType,
  formatFileSize,
  getAcceptString,
  getUploadLimit,
  isImageFile,
} from '../file';

function createFile(name: string, type = '') {
  return new File(['x'], name, { type });
}

const MB = 1024 * 1024;

describe('checkFileType', () => {
  it('should allow any file when accepts is empty', () => {
    expect(checkFileType(createFile('a.exe'), [])).toBe(true);
  });

  it('should match extensions exactly, with or without dot', () => {
    expect(checkFileType(createFile('a.pdf'), ['pdf'])).toBe(true);
    expect(checkFileType(createFile('A.PDF'), ['.pdf'])).toBe(true);
    expect(checkFileType(createFile('a.xpdf'), ['.pdf'])).toBe(false);
    expect(checkFileType(createFile('a.pdf.exe'), ['pdf'])).toBe(false);
    expect(checkFileType(createFile('a.p12'), ['p12'])).toBe(true);
    expect(checkFileType(createFile('a.p1'), ['p12'])).toBe(false);
  });

  it('should allow docx, xlsx and pptx for doc, xls and ppt', () => {
    expect(checkFileType(createFile('a.docx'), ['doc'])).toBe(true);
    expect(checkFileType(createFile('a.xlsx'), ['xls'])).toBe(true);
    expect(checkFileType(createFile('a.pptx'), ['.ppt'])).toBe(true);
    expect(checkFileType(createFile('a.doc'), ['docx'])).toBe(false);
  });

  it('should match MIME types and wildcards', () => {
    expect(checkFileType(createFile('a', 'image/png'), ['image/png'])).toBe(
      true,
    );
    expect(checkFileType(createFile('a.png', 'image/png'), ['image/*'])).toBe(
      true,
    );
    expect(
      checkFileType(createFile('a.png', 'image/png'), ['image/jpeg']),
    ).toBe(false);
    expect(
      checkFileType(createFile('a.mp4', 'video/mp4'), ['image/*', 'mp4']),
    ).toBe(true);
  });

  it('should infer MIME accepts from extension when the browser gives no MIME', () => {
    expect(checkFileType(createFile('a.jpg'), ['image/jpeg'])).toBe(true);
    expect(checkFileType(createFile('a.svg'), ['image/svg+xml'])).toBe(true);
    expect(checkFileType(createFile('a.webp'), ['image/*'])).toBe(true);
    expect(checkFileType(createFile('a.pdf'), ['application/pdf'])).toBe(true);
    expect(checkFileType(createFile('a.png'), ['image/jpeg'])).toBe(false);
    expect(checkFileType(createFile('a.mp4'), ['video/*'])).toBe(false);
    expect(checkFileType(createFile('README'), ['image/png'])).toBe(false);
  });
});

describe('checkFileSize', () => {
  it('should allow files equal to the limit and reject larger ones', () => {
    expect(checkFileSize({ size: 2 * MB }, 2)).toBe(true);
    expect(checkFileSize({ size: 2 * MB + 1 }, 2)).toBe(false);
    expect(checkFileSize({ size: 0 }, 2)).toBe(true);
  });

  it('should not limit when maxSize is omitted or not positive', () => {
    expect(checkFileSize({ size: 100 * MB })).toBe(true);
    expect(checkFileSize({ size: 100 * MB }, 0)).toBe(true);
    expect(checkFileSize({ size: 100 * MB }, -1)).toBe(true);
    expect(checkFileSize({}, 2)).toBe(true);
  });
});

describe('getUploadLimit', () => {
  it('should keep positive finite numbers', () => {
    expect(getUploadLimit(1)).toBe(1);
    expect(getUploadLimit(5)).toBe(5);
  });

  it('should not limit when maxNumber is omitted, not positive or Infinity', () => {
    expect(getUploadLimit()).toBeUndefined();
    expect(getUploadLimit(0)).toBeUndefined();
    expect(getUploadLimit(-1)).toBeUndefined();
    expect(getUploadLimit(Infinity)).toBeUndefined();
  });
});

describe('getAcceptString', () => {
  it('should add dots and new Office extensions, keep MIME types', () => {
    expect(getAcceptString(['doc', '.XLS', 'ppt', 'pdf'])).toBe(
      '.doc,.docx,.xls,.xlsx,.ppt,.pptx,.pdf',
    );
    expect(getAcceptString(['image/jpeg', 'png'])).toBe('image/jpeg,.png');
    expect(getAcceptString([])).toBe('');
    expect(getAcceptString([' ', 'p12'])).toBe('.p12');
  });

  it('should keep wildcard MIME types and remove duplicates', () => {
    expect(getAcceptString(['image/*', 'video/mp4'])).toBe('image/*,video/mp4');
    expect(getAcceptString(['DOC', 'DOCX', 'doc'])).toBe('.doc,.docx');
  });

  it('should cover the knowledge document types (old generateAcceptedFileTypes)', () => {
    expect(
      getAcceptString(['TXT', 'MARKDOWN', 'PDF', 'XLSX', 'XLS', 'DOC', 'MD']),
    ).toBe('.txt,.markdown,.pdf,.xlsx,.xls,.doc,.docx,.md');
  });
});

describe('isImageFile', () => {
  it('should judge by file extension', () => {
    expect(isImageFile('a.PNG')).toBe(true);
    expect(isImageFile('a.pdf')).toBe(false);
    expect(isImageFile('')).toBe(false);
    expect(isImageFile(undefined)).toBe(false);
  });

  it('should support MIME, dotted and plain accepts', () => {
    expect(isImageFile('a.jpg', ['image/jpeg'])).toBe(true);
    expect(isImageFile('a.svg', ['image/*'])).toBe(true);
    expect(isImageFile('a.png', ['.png'])).toBe(true);
    expect(isImageFile('a.png', ['jpg'])).toBe(false);
    expect(isImageFile('a.png', [])).toBe(false);
  });
});

describe('formatFileSize', () => {
  it('空值、负数和非有限值返回空串', () => {
    expect(formatFileSize()).toBe('');
    expect(formatFileSize(null)).toBe('');
    expect(formatFileSize(-1)).toBe('');
    expect(formatFileSize(Number.NaN)).toBe('');
  });

  it('b 取整，0 显示 0 B', () => {
    expect(formatFileSize(0)).toBe('0 B');
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(1023.6)).toBe('1024 B');
  });

  it('kB 及以上固定保留 2 位小数', () => {
    expect(formatFileSize(1024)).toBe('1.00 KB');
    expect(formatFileSize(1234)).toBe('1.21 KB');
    expect(formatFileSize(1536)).toBe('1.50 KB');
    expect(formatFileSize(5 * 1024 * 1024)).toBe('5.00 MB');
  });
});

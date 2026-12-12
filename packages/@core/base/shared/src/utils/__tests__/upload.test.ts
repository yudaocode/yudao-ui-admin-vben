import { describe, expect, it } from 'vitest';

import { checkFileType } from '../upload';

function createFile(name: string, type = '') {
  return new File(['x'], name, { type });
}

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
});

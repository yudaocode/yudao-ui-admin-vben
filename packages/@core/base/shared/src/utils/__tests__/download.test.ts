import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  download,
  downloadFileFromImageUrl,
  downloadFileFromUrl,
} from '../download';

describe('downloadFileFromUrl', () => {
  let clicked: string[] = [];
  let links: { attached: boolean; rel: string; target: string }[] = [];
  const originalUserAgent = window.navigator.userAgent;

  function useChromeUserAgent() {
    Object.defineProperty(window.navigator, 'userAgent', {
      configurable: true,
      value:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    });
  }

  beforeEach(() => {
    clicked = [];
    links = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
      function mockClick(this: HTMLAnchorElement) {
        clicked.push(this.download);
        links.push({
          attached: this.isConnected,
          rel: this.rel,
          target: this.target,
        });
      },
    );
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(window.navigator, 'userAgent', {
      configurable: true,
      value: originalUserAgent,
    });
  });

  it('derives a decoded file name without the query string', async () => {
    useChromeUserAgent();

    await downloadFileFromUrl({
      source: 'https://cdn.example.com/files/%E6%8A%A5%E5%91%8A.pdf?token=abc',
    });

    expect(clicked).toEqual(['报告.pdf']);
  });

  it('keeps a plain file name and honours an explicit one', async () => {
    useChromeUserAgent();

    await downloadFileFromUrl({
      source: 'https://cdn.example.com/files/report.pdf',
    });
    await downloadFileFromUrl({
      fileName: 'custom.pdf',
      source: 'https://cdn.example.com/files/report.pdf?v=2',
    });

    expect(clicked).toEqual(['report.pdf', 'custom.pdf']);
  });

  it('downloads same-origin, blob and data urls in place', async () => {
    const blobUrl = URL.createObjectURL(new Blob(['x']));
    const revoke = vi.spyOn(URL, 'revokeObjectURL');
    const open = vi.spyOn(window, 'open');

    await downloadFileFromUrl({ source: '/admin-api/infra/file/4/get/a.txt' });
    await downloadFileFromUrl({ fileName: 'b.txt', source: blobUrl });
    await downloadFileFromUrl({ source: 'data:text/plain;base64,eA==' });
    await new Promise((resolve) => setTimeout(resolve, 150));

    expect(clicked).toEqual(['a.txt', 'b.txt', 'downloaded_file']);
    expect(links).toEqual(
      Array.from({ length: 3 }, () => ({
        attached: true,
        rel: '',
        target: '',
      })),
    );
    expect(document.querySelectorAll('a')).toHaveLength(0);
    // 调用方传入的 blob: 地址由调用方自己释放
    expect(revoke).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
  });

  it('opens cross-origin urls in a new window without opener', async () => {
    const open = vi.spyOn(window, 'open');

    await downloadFileFromUrl({
      source: 'https://cdn.example.com/files/report.pdf',
    });

    expect(links).toEqual([
      { attached: true, rel: 'noopener', target: '_blank' },
    ]);
    expect(open).not.toHaveBeenCalled();
  });

  it('rejects empty or unparsable urls', async () => {
    await expect(downloadFileFromUrl({ source: '' })).rejects.toThrow(
      'Invalid URL.',
    );
    await expect(downloadFileFromUrl({ source: 'http://[' })).rejects.toThrow(
      'Invalid URL.',
    );
    expect(clicked).toEqual([]);
  });
});

describe('downloadFileFromImageUrl', () => {
  let clicked: string[] = [];

  /**
   * 用假的 Image 与 canvas 打通 url -> data url 链路，toDataURL 固定返回给定内容
   */
  function stubImagePipeline(
    dataUrl = 'data:image/png;base64,AAAA',
    event: 'error' | 'load' = 'load',
  ) {
    class FakeImage {
      crossOrigin = '';
      height = 10;
      source = '';
      width = 10;
      get src() {
        return this.source;
      }

      set src(value: string) {
        this.source = value;
        setTimeout(() => this.listeners[event]?.(), 0);
      }

      private listeners: Record<string, () => void> = {};

      addEventListener(type: string, cb: () => void) {
        this.listeners[type] = cb;
      }
    }
    vi.stubGlobal('Image', FakeImage);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage: () => {},
    } as unknown as CanvasRenderingContext2D);
    Object.defineProperty(HTMLCanvasElement.prototype, 'toDataURL', {
      configurable: true,
      value: () => dataUrl,
    });
  }

  beforeEach(() => {
    clicked = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
      function mockClick(this: HTMLAnchorElement) {
        clicked.push(this.download);
      },
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(HTMLCanvasElement.prototype, 'toDataURL');
  });

  it('names the rasterised image with the extension of the produced data url', async () => {
    stubImagePipeline();

    await downloadFileFromImageUrl({
      source: 'https://cdn.example.com/imgs/logo-v1.webp',
    });

    expect(clicked).toEqual(['logo-v1.png']);
  });

  it('still adds an extension when the url carries no file name', async () => {
    stubImagePipeline();

    await downloadFileFromImageUrl({ source: 'https://cdn.example.com/imgs/' });

    expect(clicked).toEqual(['downloaded_file.png']);
  });

  it('honours an explicit file name', async () => {
    stubImagePipeline();

    await downloadFileFromImageUrl({
      fileName: 'vben-logo.png',
      source: 'https://cdn.example.com/imgs/logo-v1.webp',
    });

    expect(clicked).toEqual(['vben-logo.png']);
  });

  it('does not name the file after a data url payload', async () => {
    stubImagePipeline();

    await downloadFileFromImageUrl({
      source: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAA',
    });

    expect(clicked).toEqual(['downloaded_file.png']);
  });

  it('rejects when the image fails to load', async () => {
    stubImagePipeline(undefined, 'error');

    await expect(
      downloadFileFromImageUrl({ source: 'https://cdn.example.com/404.png' }),
    ).rejects.toThrow('Failed to load image');
    expect(clicked).toEqual([]);
  });
});

describe('download', () => {
  const DOCX_MIME_TYPE =
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  let blobs: Blob[] = [];
  let clicked: string[] = [];

  beforeEach(() => {
    blobs = [];
    clicked = [];
    vi.spyOn(URL, 'createObjectURL').mockImplementation((source) => {
      if (source instanceof Blob) {
        blobs.push(source);
      }
      return `blob:mock/${blobs.length}`;
    });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
      function mockClick(this: HTMLAnchorElement) {
        clicked.push(this.download);
      },
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it.each([
    ['excel', 'application/vnd.ms-excel'],
    ['zip', 'application/zip'],
    ['json', 'application/json'],
    [
      'pptx',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    ],
    ['pdf', 'application/pdf'],
  ] as const)(
    '%s rewraps the blob with its MIME type and keeps bytes and file name',
    async (method, mimeType) => {
      const bytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x00, 0xff]);

      download[method](
        new Blob([bytes], { type: 'text/plain' }),
        `报表.${method}`,
      );
      const [buffer] = await Promise.all(
        blobs.map((blob) => blob.arrayBuffer()),
      );

      expect(clicked).toEqual([`报表.${method}`]);
      expect(blobs.map((blob) => blob.type)).toEqual([mimeType]);
      expect(buffer && new Uint8Array(buffer)).toEqual(bytes);
    },
  );

  it('file defaults to octet-stream and honours an explicit MIME type', () => {
    download.file(new Blob(['a'], { type: 'application/json' }), 'a.bin');
    download.file(new Blob(['b']), 'b.docx', DOCX_MIME_TYPE);

    expect(clicked).toEqual(['a.bin', 'b.docx']);
    expect(blobs.map((blob) => blob.type)).toEqual([
      'application/octet-stream',
      DOCX_MIME_TYPE,
    ]);
  });

  it('revokes the object url after the click instead of immediately', () => {
    vi.useFakeTimers();
    const revoke = vi
      .spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => {});

    download.excel(new Blob(['x']), 'list.xls');

    expect(clicked).toEqual(['list.xls']);
    expect(revoke).not.toHaveBeenCalled();
    vi.advanceTimersByTime(100);
    expect(revoke).toHaveBeenCalledWith('blob:mock/1');
    expect(document.querySelectorAll('a')).toHaveLength(0);
  });
});

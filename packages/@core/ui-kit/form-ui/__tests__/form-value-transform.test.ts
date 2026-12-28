import { describe, expect, it } from 'vitest';

import {
  applyFormValueFormats,
  formatFormValues,
  transformRangeTimeValues,
} from '../src/form-value-transform';

describe('form value transforms', () => {
  it('maps array and range fields without mutating input values', () => {
    const input = {
      period: [1_710_000_000_000, 1_720_000_000_000],
      tags: ['admin', 'editor'],
    };

    const result = transformRangeTimeValues(
      input,
      [['period', ['startTime', 'endTime'], null]],
      ['tags'],
    );

    expect(result).toEqual({
      endTime: 1_720_000_000_000,
      startTime: 1_710_000_000_000,
      tags: 'admin,editor',
    });
    expect(input).toEqual({
      period: [1_710_000_000_000, 1_720_000_000_000],
      tags: ['admin', 'editor'],
    });
  });

  it('formats range times and passes through values formatDate cannot parse', () => {
    const result = transformRangeTimeValues(
      {
        business: [new Date(2024, 0, 1, 9, 5), new Date(2024, 0, 1, 18, 30)],
        period: ['09:00', '18:00'],
      },
      [
        ['business', ['openingTime', 'closingTime'], 'HH:mm'],
        ['period', ['startTime', 'endTime'], 'HH:mm'],
      ],
    );

    expect(result).toEqual({
      closingTime: '18:30',
      endTime: '18:00',
      openingTime: '09:05',
      startTime: '09:00',
    });
  });

  it('formats array children with row and root paths', () => {
    const values = {
      contacts: [{ name: ' Ada ' }, { name: ' Grace ' }],
    };
    const schema = [
      {
        children: [
          {
            component: 'text',
            fieldName: 'name',
            valueFormat(value: string, setValue: any, _values: any, ctx: any) {
              setValue('$row.normalizedName', value.trim());
              setValue('$root.lastRow', ctx.rowIndex);
            },
          },
        ],
        fieldName: 'contacts',
        type: 'array',
      },
    ] as any;

    const result = applyFormValueFormats(values, schema);

    expect(result).toEqual({
      contacts: [{ normalizedName: 'Ada' }, { normalizedName: 'Grace' }],
      lastRow: 1,
    });
    expect(values).toEqual({
      contacts: [{ name: ' Ada ' }, { name: ' Grace ' }],
    });
  });

  it('formats fields nested inside groups', () => {
    const schema = [
      {
        children: [
          {
            component: 'text',
            fieldName: 'email',
            valueFormat: (value: string) => value.trim().toLowerCase(),
          },
        ],
        title: 'Contact',
        type: 'group',
      },
    ] as any;

    const result = applyFormValueFormats(
      { email: ' Ada@Example.com ' },
      schema,
    );

    expect(result).toEqual({ email: 'ada@example.com' });
  });

  it('runs the unified formatting pipeline in a stable order', () => {
    const result = formatFormValues(
      {
        period: [1, 2],
        tags: ['admin', 'editor'],
        title: ' Ada ',
      },
      [
        {
          component: 'text',
          fieldName: 'title',
          valueFormat: (value: string) => value.trim(),
        },
      ],
      [['period', ['startTime', 'endTime'], null]],
      ['tags'],
    );

    expect(result).toEqual({
      endTime: 2,
      startTime: 1,
      tags: 'admin,editor',
      title: 'Ada',
    });
  });
});

/**
 * Test: CVLDecoder
 *
 * Verifies that CVLDecoder correctly decodes CVL token sequences
 * to human-readable descriptions using vocabulary v1.1
 */

import { CVLDecoder } from '../../../src/core/CVLDecoder';
import type { CVLSequence } from '../../../src/types/CVL';

describe('CVLDecoder', () => {
  let decoder: CVLDecoder;

  beforeEach(() => {
    decoder = new CVLDecoder();
  });

  describe('decode() - Basic decoding', () => {
    test('should decode element tokens', () => {
      expect(decoder.decode('E.BTN')).toBe('Button element');
      expect(decoder.decode('E.LNK')).toBe('Anchor/link element');
      expect(decoder.decode('E.INP')).toBe('Input field');
      expect(decoder.decode('E.CHK')).toBe('Checkbox input');
      expect(decoder.decode('E.RAD')).toBe('Radio button input');
      expect(decoder.decode('E.SEL')).toBe('Select dropdown');
      expect(decoder.decode('E.TXA')).toBe('Textarea input');
    });

    test('should decode color tokens', () => {
      expect(decoder.decode('C.BLU')).toBe('Blue color (primary actions)');
      expect(decoder.decode('C.RED')).toBe('Red color (danger, close)');
      expect(decoder.decode('C.GRN')).toBe('Green color (success, claim)');
      expect(decoder.decode('C.PUR')).toBe('Purple color (premium, accent)');
      expect(decoder.decode('C.ORG')).toBe('Orange/yellow color (warning, accent)');
    });

    test('should decode shape tokens', () => {
      expect(decoder.decode('S.RND')).toBe('Rounded corners (border-radius > 4px)');
      expect(decoder.decode('S.SQR')).toBe('Square/sharp corners (border-radius <= 4px)');
      expect(decoder.decode('S.CIR')).toBe('Circular (border-radius >= 50%)');
    });

    test('should decode action tokens', () => {
      expect(decoder.decode('A.CLK')).toBe('Clickable element (cursor: pointer)');
      expect(decoder.decode('A.SUB')).toBe('Submits form or data');
      expect(decoder.decode('A.NAV')).toBe('Navigates to another page');
      expect(decoder.decode('A.DIS')).toBe('Disabled/inactive state');
    });

    test('should decode context tokens', () => {
      expect(decoder.decode('X.NAV')).toBe('In navigation bar/menu');
      expect(decoder.decode('X.FRM')).toBe('Inside form element');
      expect(decoder.decode('X.HDR')).toBe('In page header');
      expect(decoder.decode('X.TBL')).toBe('In table/data grid');
      expect(decoder.decode('X.LST')).toBe('In list (ul/ol)');
    });

    test('should decode multiple tokens', () => {
      const result = decoder.decode('E.BTN C.BLU S.RND Z.MD A.CLK');
      expect(result).toContain('Button element');
      expect(result).toContain('Blue color');
      expect(result).toContain('Rounded corners');
      expect(result).toContain('Medium size');
      expect(result).toContain('Clickable element');
    });

    test('should handle CVLSequence object', () => {
      const sequence: CVLSequence = {
        tokens: ['E.BTN', 'T.LOG', 'C.BLU'],
        raw: 'E.BTN T.LOG C.BLU',
        categories: ['E', 'T', 'C']
      };
      const result = decoder.decode(sequence);
      expect(result).toContain('Button element');
      expect(result).toContain('Login-related text');
      expect(result).toContain('Blue color');
    });
  });

  describe('decodeStructured() - Structured output', () => {
    test('should decode login button', () => {
      const result = decoder.decodeStructured('E.BTN T.LOG C.BLU S.RND Z.MD A.CLK X.FRM');

      expect(result.element).toBe('Button element');
      expect(result.text).toBe('Login-related text');
      expect(result.color).toBe('Blue color (primary actions)');
      expect(result.shape).toBe('Rounded corners (border-radius > 4px)');
      expect(result.size).toBe('Medium size (32-64px height)');
      expect(result.actions).toContain('Clickable element (cursor: pointer)');
      expect(result.context).toBe('Inside form element');
    });

    test('should decode checkbox input', () => {
      const result = decoder.decodeStructured('E.CHK Z.SM A.CLK X.FRM');

      expect(result.element).toBe('Checkbox input');
      expect(result.size).toBe('Small size (< 32px height)');
      expect(result.actions).toContain('Clickable element (cursor: pointer)');
      expect(result.context).toBe('Inside form element');
    });

    test('should decode disabled button', () => {
      const result = decoder.decodeStructured('E.BTN C.GRY A.DIS');

      expect(result.element).toBe('Button element');
      expect(result.color).toBe('Gray color (neutral, disabled)');
      expect(result.actions).toContain('Disabled/inactive state');
    });

    test('should decode table cell', () => {
      const result = decoder.decodeStructured('E.TXT Z.SM X.TBL');

      expect(result.element).toBe('Text label or span');
      expect(result.size).toBe('Small size (< 32px height)');
      expect(result.context).toBe('In table/data grid');
    });

    test('should decode list item', () => {
      const result = decoder.decodeStructured('E.LNK T.MNU X.LST A.NAV');

      expect(result.element).toBe('Anchor/link element');
      expect(result.text).toBe('Menu-related text');
      expect(result.context).toBe('In list (ul/ol)');
      expect(result.actions).toContain('Navigates to another page');
    });
  });

  describe('decodeToSentence() - Natural language', () => {
    test('should decode login button to sentence', () => {
      const sentence = decoder.decodeToSentence('E.BTN T.LOG C.BLU S.RND Z.MD A.CLK X.FRM');

      expect(sentence).toContain('A Button element');
      expect(sentence).toContain('with Login-related text');
      expect(sentence).toContain('in Blue color');
      expect(sentence).toContain('with Rounded corners');
      expect(sentence).toContain('of Medium size');
      expect(sentence).toContain('that is Clickable');
      expect(sentence).toContain('located in Inside form element');
    });

    test('should decode checkbox to sentence', () => {
      const sentence = decoder.decodeToSentence('E.CHK Z.SM A.CLK');

      expect(sentence).toContain('A Checkbox input');
      expect(sentence).toContain('of Small size');
      expect(sentence).toContain('that is Clickable');
    });

    test('should decode disabled button to sentence', () => {
      const sentence = decoder.decodeToSentence('E.BTN C.GRY A.DIS');

      expect(sentence).toContain('A Button element');
      expect(sentence).toContain('in Gray color');
      expect(sentence).toContain('that is Disabled/inactive state');
    });
  });

  describe('getTokenDefinition()', () => {
    test('should get token definition', () => {
      const def = decoder.getTokenDefinition('E.CHK');
      expect(def).toBeDefined();
      expect(def.label).toBe('checkbox');
      expect(def.description).toBe('Checkbox input');
    });

    test('should get purple color definition', () => {
      const def = decoder.getTokenDefinition('C.PUR');
      expect(def).toBeDefined();
      expect(def.label).toBe('purple');
      expect(def.description).toBe('Purple color (premium, accent)');
    });

    test('should get disabled action definition', () => {
      const def = decoder.getTokenDefinition('A.DIS');
      expect(def).toBeDefined();
      expect(def.label).toBe('disabled');
      expect(def.description).toBe('Disabled/inactive state');
    });

    test('should return null for invalid token', () => {
      const def = decoder.getTokenDefinition('X.INVALID');
      expect(def).toBeUndefined();
    });
  });

  describe('getTokensInCategory()', () => {
    test('should get all element tokens', () => {
      const tokens = decoder.getTokensInCategory('E');
      expect(tokens).toContain('E.BTN');
      expect(tokens).toContain('E.CHK');
      expect(tokens).toContain('E.RAD');
      expect(tokens).toContain('E.SEL');
      expect(tokens).toContain('E.TXA');
      expect(tokens).toHaveLength(12); // 8 original + 4 new
    });

    test('should get all color tokens', () => {
      const tokens = decoder.getTokensInCategory('C');
      expect(tokens).toContain('C.BLU');
      expect(tokens).toContain('C.PUR');
      expect(tokens).toContain('C.ORG');
      expect(tokens).not.toContain('C.YLW'); // Removed
      expect(tokens).toHaveLength(8);
    });

    test('should get all action tokens', () => {
      const tokens = decoder.getTokensInCategory('A');
      expect(tokens).toContain('A.CLK');
      expect(tokens).toContain('A.DIS');
      expect(tokens).not.toContain('A.TOG'); // Removed
      expect(tokens).not.toContain('A.SRC'); // Removed
      expect(tokens).toHaveLength(4);
    });

    test('should get all context tokens', () => {
      const tokens = decoder.getTokensInCategory('X');
      expect(tokens).toContain('X.TBL');
      expect(tokens).toContain('X.LST');
      expect(tokens).toHaveLength(9);
    });

    test('should get all shape tokens', () => {
      const tokens = decoder.getTokensInCategory('S');
      expect(tokens).toContain('S.RND');
      expect(tokens).toContain('S.SQR');
      expect(tokens).toContain('S.CIR');
      expect(tokens).not.toContain('S.RCT'); // Removed
      expect(tokens).toHaveLength(3);
    });
  });

  describe('Backward compatibility', () => {
    test('should not decode removed tokens', () => {
      expect(decoder.decode('T.NAV')).toBe('');
      expect(decoder.decode('T.HDR')).toBe('');
      expect(decoder.decode('T.FTR')).toBe('');
      expect(decoder.decode('S.RCT')).toBe('');
      expect(decoder.decode('A.TOG')).toBe('');
      expect(decoder.decode('A.SRC')).toBe('');
      expect(decoder.decode('C.YLW')).toBe('');
    });

    test('should handle mixed old and new tokens gracefully', () => {
      const result = decoder.decode('E.BTN T.NAV C.BLU'); // T.NAV removed
      expect(result).toContain('Button element');
      expect(result).toContain('Blue color');
      expect(result).not.toContain('navigation'); // T.NAV ignored
    });
  });
});

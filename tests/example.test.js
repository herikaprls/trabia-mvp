const fc = require('fast-check');

describe('Example Test Suite', () => {
  describe('Unit Tests', () => {
    test('basic arithmetic should work correctly', () => {
      expect(2 + 2).toBe(4);
    });

    test('string concatenation should work', () => {
      const result = 'hello' + ' ' + 'world';
      expect(result).toBe('hello world');
    });

    test('array operations should work', () => {
      const arr = [1, 2, 3];
      expect(arr.length).toBe(3);
      expect(arr[0]).toBe(1);
    });
  });

  describe('Property-Based Tests', () => {
    test('addition should be commutative', () => {
      fc.assert(
        fc.property(fc.integer(), fc.integer(), (a, b) => {
          return a + b === b + a;
        })
      );
    });

    test('multiplication should be associative', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: -100, max: 100 }),
          fc.integer({ min: -100, max: 100 }),
          fc.integer({ min: -100, max: 100 }),
          (a, b, c) => {
            return (a * b) * c === a * (b * c);
          }
        )
      );
    });

    test('string reversal should be reversible', () => {
      fc.assert(
        fc.property(fc.string(), (str) => {
          const reversed = str.split('').reverse().join('');
          const doubleReversed = reversed.split('').reverse().join('');
          return doubleReversed === str;
        })
      );
    });

    test('array sorting should preserve length', () => {
      fc.assert(
        fc.property(fc.array(fc.integer()), (arr) => {
          const sorted = [...arr].sort((a, b) => a - b);
          return sorted.length === arr.length;
        })
      );
    });
  });
});

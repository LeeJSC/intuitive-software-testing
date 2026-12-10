// Ready-made Java-subset methods for the mutation lab (our own versions of classic examples).
export const PROGRAMS = {
  min: {
    title: 'min — the book’s Figure 5.1 method',
    src: `int min(int a, int b) {
  int minVal;
  minVal = a;
  if (b < a) {
    minVal = b;
  }
  return minVal;
}`,
    tests: [{ args: '5, 7', expect: '5' }],
  },
  isEven: {
    title: 'isEven — weak vs strong',
    src: `boolean isEven(int x) {
  if (x < 0) {
    x = 0 - x;
  }
  return x % 2 == 0;
}`,
    tests: [{ args: '4', expect: 'true' }, { args: '-6', expect: 'true' }],
  },
  sum: {
    title: 'sum of an array',
    src: `int sum(int[] x) {
  int s = 0;
  for (int i = 0; i < x.length; i++) {
    s = s + x[i];
  }
  return s;
}`,
    tests: [{ args: '[1, 2, 3]', expect: '6' }],
  },
  lastIndexOf: {
    title: 'lastIndexOf — last position of a value',
    src: `int lastIndexOf(int[] numbers, int val) {
  int found = -1;
  for (int i = 0; i < numbers.length; i++) {
    if (numbers[i] == val) {
      found = i;
    }
  }
  return found;
}`,
    tests: [{ args: '[4, 7, 4], 4', expect: '2' }, { args: '[1, 2], 9', expect: '-1' }],
  },
  clamp: {
    title: 'clamp — keep x inside [lo, hi]',
    src: `int clamp(int x, int lo, int hi) {
  int r = x;
  if (x < lo) {
    r = lo;
  } else if (x > hi) {
    r = hi;
  }
  return r;
}`,
    tests: [{ args: '5, 0, 10', expect: '5' }, { args: '-3, 0, 10', expect: '0' }],
  },
  inRange: {
    title: 'inRange — a compound condition',
    src: `boolean inRange(int x, int lo, int hi) {
  boolean ok = lo <= x && x <= hi;
  return ok;
}`,
    tests: [{ args: '5, 1, 9', expect: 'true' }],
  },
};

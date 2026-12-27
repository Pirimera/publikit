import { afterEach, expect } from 'bun:test';
import * as matchers from '@testing-library/jest-dom/matchers';
import { cleanup } from '@testing-library/react';

declare module 'bun:test' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type, @typescript-eslint/no-unused-vars -- merge Bun's generic matcher interface
  interface Matchers<T> extends matchers.TestingLibraryMatchers<typeof expect.stringContaining, void> {}
}

expect.extend(matchers);
afterEach(cleanup);

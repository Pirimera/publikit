import { expect, it } from 'bun:test';
import { actorInitials } from '../src';

it('keeps the first two initials intact across scripts and combining marks', () => {
  expect(actorInitials('  𠮷田 A\u0301da More ')).toBe('𠮷A\u0301');
  expect(actorInitials('مُحمد علي')).toBe('مُع');
  expect(actorInitials('  ')).toBe('?');
  expect(actorInitials('Ada Yılmaz', 'AYZ')).toBe('AYZ');
});

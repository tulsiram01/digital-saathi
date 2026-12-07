
import { describe, expect, it } from 'vitest';
import {
  getAccountItems,
  getBottomItems,
  PUBLIC_NAV,
} from './navigation';

const paths = (items: { to: string }[]) =>
  items.map((item) => item.to);

describe('navigation', () => {
  it('lists the thirteen public sections in order', () => {
    expect(paths(PUBLIC_NAV)).toEqual([
      '/',
      '/services',
      '/government',
      '/students',
      '/farmers',
      '/money',
      '/documents',
      '/tools',
      '/digital-safety',
      '/emergency',
      '/local-help',
      '/about',
      '/contact',
    ]);
  });

  it('adds the admin entry only for signed-in admins', () => {
    expect(
      paths(getAccountItems('authenticated', true))
    ).toEqual([
      '/dashboard',
      '/profile',
      '/notifications',
      '/admin/services',
      '/admin',
      '/admin/farmers',
      '/admin/safety',
      '/admin/emergency',
      '/admin/local-help',
    ]);

    expect(
      paths(getAccountItems('anonymous', true))
    ).toEqual([
      '/sign-in',
      '/sign-up',
    ]);
  });

  it('gives moderators the service editor but not user management', () => {
    expect(
      paths(getAccountItems('authenticated', false, true))
    ).toEqual([
      '/dashboard',
      '/profile',
      '/notifications',
      '/admin/services',
    ]);

    expect(
      paths(getAccountItems('authenticated'))
    ).toEqual([
      '/dashboard',
      '/profile',
      '/notifications',
    ]);
  });

  it('keeps emergency in the bottom bar for everyone', () => {
    expect(
      paths(getBottomItems('unconfigured'))
    ).toEqual([
      '/',
      '/services',
      '/emergency',
    ]);

    expect(
      paths(getBottomItems('authenticated'))
    ).toEqual([
      '/',
      '/services',
      '/emergency',
      '/dashboard',
    ]);
  });
});

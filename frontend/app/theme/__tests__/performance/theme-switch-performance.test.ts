// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { describe, it, expect } from 'vitest';
import { createThemeManager } from '../../theme-factory';

describe('Theme Switch Performance', () => {
  it('should switch theme in less than 16ms (60fps)', () => {
    const manager = createThemeManager();
    manager.initialize();

    const start = performance.now();
    manager.setMode('dark');
    const end = performance.now();

    const duration = end - start;
    expect(duration).toBeLessThan(16);

    manager.destroy();
  });

  it('should switch theme in less than 50ms (plan target)', () => {
    const manager = createThemeManager();
    manager.initialize();

    const times: number[] = [];

    for (let i = 0; i < 10; i++) {
      const start = performance.now();
      manager.setMode(i % 2 === 0 ? 'dark' : 'light');
      const end = performance.now();
      times.push(end - start);
    }

    const avg = times.reduce((a, b) => a + b, 0) / times.length;
    const max = Math.max(...times);

    console.log(`Average theme switch time: ${avg.toFixed(2)}ms`);
    console.log(`Max theme switch time: ${max.toFixed(2)}ms`);

    expect(avg).toBeLessThan(50);
    expect(max).toBeLessThan(100);

    manager.destroy();
  });

  it('should handle 100 rapid theme switches without memory leak', () => {
    const manager = createThemeManager();
    manager.initialize();

    const initialMemory = (performance as any).memory?.usedJSHeapSize || 0;

    for (let i = 0; i < 100; i++) {
      manager.setMode(i % 2 === 0 ? 'light' : 'dark');
    }

    const finalMemory = (performance as any).memory?.usedJSHeapSize || 0;
    const memoryIncrease = finalMemory - initialMemory;

    console.log(`Memory increase after 100 switches: ${(memoryIncrease / 1024 / 1024).toFixed(2)} MB`);

    expect(memoryIncrease).toBeLessThan(5 * 1024 * 1024);

    manager.destroy();
  });

  it('should apply theme to DOM efficiently', () => {
    const manager = createThemeManager();
    manager.initialize();

    const measureApplyTime = () => {
      const start = performance.now();
      manager.setMode('dark');
      const end = performance.now();
      return end - start;
    };

    const applyTimes = Array.from({ length: 5 }, measureApplyTime);
    const avgApplyTime = applyTimes.reduce((a, b) => a + b, 0) / applyTimes.length;

    console.log(`Average DOM apply time: ${avgApplyTime.toFixed(2)}ms`);
    expect(avgApplyTime).toBeLessThan(50);

    manager.destroy();
  });

  it('should not cause layout thrashing during theme switch', () => {
    const manager = createThemeManager();
    manager.initialize();

    let layoutCount = 0;
    const originalGetComputedStyle = window.getComputedStyle;

    window.getComputedStyle = function(...args) {
      layoutCount++;
      return originalGetComputedStyle.apply(window, args);
    } as typeof window.getComputedStyle;

    manager.setMode('dark');
    manager.setMode('light');

    window.getComputedStyle = originalGetComputedStyle;

    console.log(`Layout operations during theme switch: ${layoutCount}`);

    expect(layoutCount).toBeLessThan(100);

    manager.destroy();
  });

  it('should clean up resources properly on destroy', () => {
    const manager = createThemeManager();
    manager.initialize();

    const initialMemory = (performance as any).memory?.usedJSHeapSize || 0;

    manager.setMode('dark');
    manager.setMode('light');
    manager.destroy();

    const finalMemory = (performance as any).memory?.usedJSHeapSize || 0;
    const memoryLeak = finalMemory - initialMemory;

    console.log(`Memory after cleanup: ${(memoryLeak / 1024).toFixed(2)} KB`);

    expect(memoryLeak).toBeLessThan(1 * 1024 * 1024);
  });
});


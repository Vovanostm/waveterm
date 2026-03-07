/**
 * Playwright конфигурация для тестирования Wave Terminal
 * @see https://playwright.dev/docs/test-configuration
 */

export default {
    testDir: './',
    testMatch: ['**/*.spec.js', '**/*.spec.ts'],
    timeout: 60000,
    fullyParallel: false,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: 1,
    reporter: [
        ['html', { outputFolder: 'test-results/html' }],
        ['list']
    ],
    use: {
        trace: 'on-first-retry',
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
    },
    outputDir: 'test-results',
};

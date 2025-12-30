import { test, expect } from '@playwright/test';

/**
 * E2E Test Skeleton for HotelOps Platform
 * 
 * These tests cover the core user flows:
 * 1. Login flow
 * 2. Dashboard navigation
 * 3. Booking creation
 */

test.describe('Authentication', () => {
    test('should display login page', async ({ page }) => {
        await page.goto('/login');

        await expect(page.locator('h3')).toContainText('HotelOps');
        await expect(page.locator('input[type="email"]')).toBeVisible();
        await expect(page.locator('input[type="password"]')).toBeVisible();
        await expect(page.locator('button[type="submit"]')).toBeVisible();
    });

    test('should login successfully with valid credentials', async ({ page }) => {
        await page.goto('/login');

        await page.fill('input[type="email"]', 'admin@hotel.com');
        await page.fill('input[type="password"]', 'password123');
        await page.click('button[type="submit"]');

        // Should redirect to dashboard
        await expect(page).toHaveURL('/dashboard');
        await expect(page.locator('h1')).toContainText('Welcome back');
    });

    test('should show error with invalid credentials', async ({ page }) => {
        await page.goto('/login');

        await page.fill('input[type="email"]', 'wrong@email.com');
        await page.fill('input[type="password"]', 'wrongpassword');
        await page.click('button[type="submit"]');

        // Should show error message
        await expect(page.locator('.text-destructive')).toBeVisible();
    });

    test('should redirect unauthenticated users to login', async ({ page }) => {
        await page.goto('/dashboard');

        // Should redirect to login
        await expect(page).toHaveURL('/login');
    });
});

test.describe('Dashboard', () => {
    test.beforeEach(async ({ page }) => {
        // Login before each test
        await page.goto('/login');
        await page.fill('input[type="email"]', 'admin@hotel.com');
        await page.fill('input[type="password"]', 'password123');
        await page.click('button[type="submit"]');
        await page.waitForURL('/dashboard');
    });

    test('should display dashboard with stats', async ({ page }) => {
        await expect(page.locator('h1')).toContainText('Welcome back');

        // Check for stat cards
        await expect(page.locator('text=Today\'s Check-ins')).toBeVisible();
        await expect(page.locator('text=Occupied Rooms')).toBeVisible();
    });

    test('should navigate to bookings page', async ({ page }) => {
        await page.click('text=Bookings');

        await expect(page).toHaveURL('/bookings');
        await expect(page.locator('h1')).toContainText('Bookings');
    });

    test('should logout successfully', async ({ page }) => {
        await page.click('text=Logout');

        await expect(page).toHaveURL('/login');
    });
});

test.describe('Bookings', () => {
    test.beforeEach(async ({ page }) => {
        // Login and navigate to bookings
        await page.goto('/login');
        await page.fill('input[type="email"]', 'admin@hotel.com');
        await page.fill('input[type="password"]', 'password123');
        await page.click('button[type="submit"]');
        await page.waitForURL('/dashboard');
        await page.click('text=Bookings');
        await page.waitForURL('/bookings');
    });

    test('should display bookings list', async ({ page }) => {
        await expect(page.locator('h1')).toContainText('Bookings');
        await expect(page.locator('text=New Booking')).toBeVisible();
    });

    test('should open booking form', async ({ page }) => {
        await page.click('text=New Booking');

        await expect(page.locator('text=Guest Information')).toBeVisible();
        await expect(page.locator('input#guestFirstName')).toBeVisible();
        await expect(page.locator('input#guestEmail')).toBeVisible();
    });

    test('should validate booking form fields', async ({ page }) => {
        await page.click('text=New Booking');

        // Try to submit empty form
        await page.click('button:has-text("Create Booking")');

        // Should show validation errors
        await expect(page.locator('text=First name is required')).toBeVisible();
    });

    test('should create a booking successfully', async ({ page }) => {
        await page.click('text=New Booking');

        // Fill in the form
        await page.fill('input#guestFirstName', 'Test');
        await page.fill('input#guestLastName', 'Guest');
        await page.fill('input#guestEmail', 'test@example.com');
        await page.selectOption('select#roomTypeId', { index: 1 });

        await page.click('button:has-text("Create Booking")');

        // Form should close and booking should appear in list
        await expect(page.locator('text=Test Guest')).toBeVisible({ timeout: 10000 });
    });
});

test.describe('Responsive Design', () => {
    test('should work on mobile viewport', async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 667 });

        await page.goto('/login');
        await page.fill('input[type="email"]', 'admin@hotel.com');
        await page.fill('input[type="password"]', 'password123');
        await page.click('button[type="submit"]');

        await page.waitForURL('/dashboard');

        // Mobile menu should be visible
        await expect(page.locator('[data-testid="mobile-menu"]')).toBeVisible();
    });
});

import {test, expect} from '@playwright/test';

test('selector demo', async ({ page }) => {
    await page.goto('https://www.saucedemo.com/');
    await page.pause()
    //using any object property as selector
    await page.click('id=user-name')
    await page.locator('id=user-name').fill('standard_user')
    await page.locator('[id="user-name"]').fill('Debanjan')
    //using css selector
    //#login-button
    await page.locator('#login-button').click()
})
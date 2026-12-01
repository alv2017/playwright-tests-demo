import { readFile } from "fs/promises";
import { test, expect } from "../../fixtures/fixtures.registry";
import { standardUser, standardPassword } from "../../config/credentials";
import { InventoryPage } from "../../pages/InventoryPage";
import { CheckoutCompletePage } from "../../pages/CheckoutPages";

test("Check: the Checkout Complete Page is not accessible without making a purchase", async ({
    loginPage,
    page,
}) => {
    await loginPage.login(standardUser, standardPassword);
    await expect(
        page,
        "On successful login the user is redirected to the Inventory Page",
    ).toHaveURL(InventoryPage.url);

    await page.goto(CheckoutCompletePage.url);
    await expect(
        page,
        "The Checkout Complete page must not be accessible without making a purchase",
    ).not.toHaveURL(CheckoutCompletePage.url);
});

const productsCount = [1, 2, 6];

test.describe("Checkout Complete Page: Page Structure", () => {
    // parametrization: checking out with different number of products in the order
    for (const numberOfProducts of productsCount) {
        test.describe(`Checking out ${numberOfProducts} product(s): `, () => {
            test.use({ numberOfProducts });

            test(`Check: page structure with ${numberOfProducts} products`, async ({
                checkoutCompletePage,
                page,
            }) => {
                await test.step("Check: page url", async () => {
                    await expect(page).toHaveURL(checkoutCompletePage.url);
                });

                await test.step("Check: the cart is empty", async () => {
                    const shoppingCartButton =
                        checkoutCompletePage.pageHeader.locateShoppingCartButton();

                    await expect(shoppingCartButton).toHaveAccessibleName(
                        "Cart, empty",
                    );
                });

                await test.step("Check: page header", async () => {
                    const expectedSecondaryHeader = "Checkout: Complete!";
                    const actualSecondaryHeader =
                        checkoutCompletePage.locateSecondaryHeader();

                    await expect(actualSecondaryHeader).toHaveText(
                        expectedSecondaryHeader,
                    );
                });

                await test.step("Check: order completion header", async () => {
                    const expectedContent = "Thank you for your order!";
                    const orderCompletionHeader =
                        checkoutCompletePage.locateOrderCompletionHeader();

                    await expect(orderCompletionHeader).toHaveText(
                        expectedContent,
                    );
                });

                await test.step("Check: order completion text", async () => {
                    const expectedContent = /^Your order has been dispatched/;
                    const orderCompletionText =
                        checkoutCompletePage.locateOrderCompletionText();

                    await expect(orderCompletionText).toHaveText(
                        expectedContent,
                    );
                });

                await test.step("Check: page contains 'Back Home' button", async () => {
                    const backHomeButton =
                        checkoutCompletePage.locateBackHomeButton();
                    await expect(backHomeButton).toHaveCount(1);
                    await expect(backHomeButton).toBeVisible();
                });

                await test.step("Check: page contains 'Generate PDF' button", async () => {
                    const generatePDFButton =
                        checkoutCompletePage.locateGeneratePDFButton();
                    await expect(generatePDFButton).toHaveCount(1);
                    await expect(generatePDFButton).toBeVisible();
                });
            });
        });
    }
});

test.describe("Checkout Complete Page: Navigation", () => {
    // parametrization: checking out with different number of products
    for (const numberOfProducts of productsCount) {
        test.describe(`Checking out ${numberOfProducts} product(s): `, () => {
            test.use({ numberOfProducts });

            test("Check: Back Home button sends user to InventoryPage", async ({
                checkoutCompletePage,
                page,
            }) => {
                const backHomeButton =
                    checkoutCompletePage.locateBackHomeButton();
                await backHomeButton.click();
                await expect(page).toHaveURL(InventoryPage.url);
            });

            test("Check: Generate PDF Order button downloads order invoice in pdf format", async ({
                checkoutCompletePage,
                page,
            }) => {
                const generatePDFButton =
                    checkoutCompletePage.locateGeneratePDFButton();
                const downloadPromise = page.waitForEvent("download");

                await generatePDFButton.click();
                const download = await downloadPromise;

                expect(await download.failure()).toBeNull();
                const pdfFile = await readFile(await download.path());

                expect(download.suggestedFilename()).toMatch(
                    /^swag-labs-order-\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.pdf$/,
                );

                expect(pdfFile.subarray(0, 5).toString()).toBe("%PDF-");

                await expect(page).toHaveURL(checkoutCompletePage.url);
            });
        });
    }
});

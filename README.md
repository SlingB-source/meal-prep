# Big Batch

Plans high protein meals, tells you when to cook them and walks you through the cook. It installs on a phone from the browser. Everything the phone gets is in `app/`. There is no build step.

**This repository is public. Never commit a backup file.** Plans live only on the phone.

## Rules
1. `app/plan.js` holds every planning rule and no page code. The unit tests run it on hundreds of different settings.
2. Food safety: cooked food is planned for the fridge for at most 3 days, then only dishes that freeze. Boiled eggs in their shells may wait 6 days. Storage times and temperatures follow Health Canada ([storage](https://www.canada.ca/en/health-canada/services/general-food-safety-tips/safe-food-storage.html), [cooking](https://www.canada.ca/en/health-canada/services/general-food-safety-tips/safe-internal-cooking-temperatures.html)).
3. Nutrition is calculated from ingredients, never typed in. Values come from USDA FoodData Central through a [CC0 copy](https://github.com/DavidArthur2/food-nutrition-dataset), built by `scripts/foods.mjs`.
4. A standard portion has at least 35 g of protein for mains, 25 g for breakfasts and 14 g for snacks.
5. The app can't alert a phone while it is closed. Reminders are calendar files made by `scripts/reminders.mjs` when publishing. Never promise more in the app.
6. No outside scripts, fonts or requests. Keep backups readable by older and newer versions.

## Checks
| Step | Done by | When |
|---|---|---|
| Planner rules and every screen on 3 phone profiles | GitHub Actions, no model | Every change. Nothing is published if one fails |
| Run tests, sort out failures | `test-runner`, Haiku | After a change |
| Look at every screen, light and dark | `screen-checker`, Haiku | After a change to the look |
| Use the app and try to break it | `app-user`, Sonnet | Before showing a version |
| Confirm findings, fix, decide | Main model | Always |

`/check-app` runs all of it. By hand: `npm ci`, `npx playwright install`, `npm test`.

Icons: Fluent Emoji Flat, (c) Microsoft Corporation, MIT License. Font: Lilita One, (c) Juan Montoreano, SIL Open Font License.

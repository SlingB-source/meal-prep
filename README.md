# Big Batch

Plans high protein meals for a household, tells you when to cook them and walks you through the cook. Everyone eats the same dishes, in portions sized for their own calorie and protein goals. It installs on a phone from the browser. Everything the phone gets is in `app/`. There is no build step.

**This repository is public. Never commit a backup file, a kitchen code, or anyone's real goals.** Plans live on the phone, and in the shared database only when someone turns sharing on.

## Rules
1. `app/plan.js` holds every planning rule and no page code. The unit tests run it on hundreds of different settings.
2. Food safety: cooked food is planned for the fridge for at most 3 days, then only dishes that freeze. Boiled eggs in their shells may wait 6 days. Storage times and temperatures follow Health Canada ([storage](https://www.canada.ca/en/health-canada/services/general-food-safety-tips/safe-food-storage.html), [cooking](https://www.canada.ca/en/health-canada/services/general-food-safety-tips/safe-internal-cooking-temperatures.html)).
3. Nutrition is calculated from ingredients, never typed in. Values come from USDA FoodData Central through a [CC0 copy](https://github.com/DavidArthur2/food-nutrition-dataset), built by `scripts/foods.mjs`.
4. A standard portion has at least 35 g of protein for mains, 25 g for breakfasts and 14 g for snacks.
5. The app can't alert a phone while it is closed. Reminders are calendar files made by `scripts/reminders.mjs` when publishing. Never promise more in the app.
6. No outside scripts, fonts or requests, except the shared database. Keep backups and saved plans from every earlier version readable.
7. Goals: the calorie estimate is for adults only, aims at most 15% below maintenance, and never goes below resting energy or 1,200 calories. Someone with a low weight for their height is set to maintain. Magnets and quests (`app/fun.js`) reward cooking, protein, variety and landing near a goal. They never reward eating less, and going over is never scolded.

## Sharing between phones
`app/link.js` keeps one encrypted file per kitchen in a free Firestore database. The kitchen code is the key. It never goes to the database, which sees only scrambled text under a name made from the code. Phones check for news every 15 seconds while the app is open. `app/sync.js` merges two plans: each record carries the time it last changed, and the newest wins. A running cook pauses syncing on that phone.

The project ID in `app/link.js` is public by design. These rules protect the database, and `tests/sync.spec.js` has a stand-in that follows them:
```
match /kitchens/{id} {
  allow get: if id.matches('^[a-f0-9]{64}$');
  allow create, update: if id.matches('^[a-f0-9]{64}$')
    && request.resource.data.keys().hasOnly(['v', 'n'])
    && request.resource.data.v is string && request.resource.data.v.size() < 700000
    && request.resource.data.n is int;
}
```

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

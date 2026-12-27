# Grocery Budget: Product Requirements

Last updated: 2026-12-27

## 1. Summary

A web app that builds a personal grocery price database from your receipts, tracks a monthly budget, and tells you whether a new price is better than what you have paid before.

It has two purposes: to be useful for real shopping in Ontario (Food Basics and Metro), and to be a resume project for software engineering internship applications.

## 2. Problem

It is hard to remember what you usually pay, so you cannot tell whether a price is good. Different package sizes and stores make it harder.

## 3. Users

| User | Needs |
| --- | --- |
| Owner (first real user) | Record purchases with little effort and compare prices while shopping |
| Other signed-up users | The same, with data only they can see |
| Recruiter or interviewer | Try the app in under a minute without an account |

## 4. Goals

- Turn receipt photos into a searchable price history.
- Compare prices fairly across package sizes and stores.
- Show spending against a monthly budget.
- Demonstrate full-stack, SQL and access control skills that the owner can explain in an interview.

## 5. Not in v1

- Web scraping
- Store price APIs (neither Food Basics nor Metro appears to offer an official public one)
- Meal planning and recipes
- Spending categories

## 6. Requirements

### Manual prices and comparison (built)

- Add a price with product, store, price, size, unit and date.
- Units: g, kg, lb, mL, L and each.
- Compare a new price per 100 g, per 100 mL or per item with the latest price at each store, showing the date of each.
- Do not compare weight, volume and count with each other.
- View and delete price history.

### Monthly budget (built, except receipt items)

- Set a monthly grocery budget.
- Show the amount spent and remaining for the current month.
- Mark a saved price as a purchase, with a quantity and the amount paid. A price without this was only seen.
- Count only purchases as spending. Both purchases and seen prices are used in comparisons.
- Receipt items become purchases.

### Demo mode (built)

- Open the app with made-up data and no login.
- Demo changes never affect real users' data.

### Accounts

- Sign up, sign in and sign out.
- Each user can read and change only their own data.

### Receipt upload

- Upload a receipt photo, which is stored privately.
- Read the store, date, items and prices from it.
- Let the user correct mistakes before anything is saved.
- Keep the image as proof of purchase. The database, not the image, is what gets searched.

### Item matching

- Suggest a product for each receipt item name.
- The user confirms it once, and the app remembers it for that store.

## 7. Architecture

| Part | Choice |
| --- | --- |
| Frontend | React and TypeScript (Vite) |
| Frontend hosting | Proposed: Vercel |
| Backend | Supabase Edge Functions (TypeScript) |
| Database | Supabase Postgres, with row level security so users see only their own rows |
| Receipt images | Supabase Storage, private bucket |
| Receipt reading | Gemini API (paid tier), called from an Edge Function with the owner's key kept as a server secret |
| Logins | Supabase Auth with email and password; addresses are not verified |

Supabase replaced AWS on 2026-12-27, before any AWS part was built.

Today the app is deployed on Vercel with a Supabase database. There are no backend functions or image storage yet.

## 8. Constraints

- **Cost:** up to about $5 a month.
- **Pausing:** a free Supabase project pauses after a week of low activity, which would break sign-in and saved data until it is resumed. Demo mode runs in the browser, so it keeps working.
- **Limits:** the free plan includes 500 MB of database and 1 GB of file storage.
- **Privacy:** cover card and loyalty numbers on test receipts, and keep receipt photos out of Git.
- **Schedule:** a first version in about a day, then polish.

## 9. Milestones

| Step | Scope | Status | Needs from owner |
| --- | --- | --- | --- |
| 1 | App skeleton, manual prices, comparison | Built | |
| 2 | Monthly budget and demo mode | Built | |
| 3 | Supabase database, logins and deployment | Built and deployed, with email sign-in | |
| 4 | Receipt upload, receipt reading, item matching | Not started | 5–10 Food Basics or Metro receipts |

After step 4: use it for a week or two, improve matching from real failures, and have the owner write some of those improvements.

## 10. Done when

- A real receipt can go from photo to saved prices, with corrections.
- A confirmed item name is matched automatically on the next receipt from that store.
- A visitor can try a comparison in the public demo without signing in.
- One user cannot access another user's data.
- The owner can explain the architecture, the unit price logic, the matching design and one problem they solved.

## 11. Open questions

1. **Receipt tax and discounts.** Proposed: count the receipt total as spending, so tax and receipt-wide discounts are included.
2. **Weighed items.** How receipts print produce and meat sold by weight needs checking against real examples.
3. **Duplicate receipts.** Proposed: warn when the store, date and total match an earlier upload.
4. **Receipt limit per user.** The number of receipts each user may upload per month.
5. **Supabase region.** Proposed: Canada.

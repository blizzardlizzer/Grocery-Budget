# Grocery Budget: Product Requirements

Last updated: 2026-12-27

## 1. Summary

A web app that builds a personal grocery price database from what you record, keeps photos of your receipts, tracks a monthly budget, and tells you whether a new price is better than what you have paid before.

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

- Keep a searchable price history and a private record of receipt photos.
- Compare prices fairly across package sizes and stores.
- Show spending against a monthly budget.
- Demonstrate full-stack, SQL and access control skills that the owner can explain in an interview.

## 5. Not in v1

- Web scraping
- Reading items or prices from receipt photos (AI or OCR)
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

### Monthly budget (built)

- Set a monthly grocery budget.
- Show the amount spent and remaining for the current month.
- Mark a saved price as a purchase, with a quantity and the amount paid. A price without this was only seen.
- Count only purchases as spending. Both purchases and seen prices are used in comparisons.

### Demo mode (built)

- Open the app with made-up data and no login.
- Demo changes never affect real users' data.

### Accounts

- Sign up, sign in and sign out.
- Each user can read and change only their own data.

### Receipt saving (built)

- Upload a receipt photo with its store and date; it is stored privately.
- Shrink the photo and remove its metadata before upload.
- View and delete saved receipts.
- Receipts do not count as spending; only purchases do.

## 7. Architecture

| Part | Choice |
| --- | --- |
| Frontend | React and TypeScript (Vite) |
| Frontend hosting | Proposed: Vercel |
| Database | Supabase Postgres, with row level security so users see only their own rows |
| Receipt images | Supabase Storage, private bucket |
| Logins | Supabase Auth with email and password; addresses are not verified |

Supabase replaced AWS on 2026-12-27, before any AWS part was built.

Today the app is deployed on Vercel with a Supabase database. The app has no backend functions of its own.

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
| 4 | Receipt photo saving | Built | Run the receipts SQL in Supabase |

Next: use it for a week or two, fix what gets in the way, and have the owner write some of those improvements.

## 10. Done when

- A receipt photo can be saved, viewed again later and deleted.
- A visitor can try a comparison in the public demo without signing in.
- One user cannot access another user's data.
- The owner can explain the architecture, the unit price logic, the access rules and one problem they solved.

## 11. Open questions

1. **Upload limit per user.** Email addresses are not verified, so anyone can sign up and use the free plan's 1 GB of file storage.
2. **Supabase region.** Proposed: Canada.

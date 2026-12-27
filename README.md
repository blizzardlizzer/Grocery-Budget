# Grocery Budget

Track what you pay for groceries, check whether a new price is a good one and keep photos of your receipts.

## Run locally

```sh
cd web
npm install
npm run dev
```

For sign-in, copy `web/.env.example` to `web/.env.local` and fill in your Supabase project's values. Run the SQL in `supabase/migrations` in the Supabase SQL Editor and enable email sign-in with "Confirm email" turned off. The demo (`?demo`) needs none of this.

`npm test` runs the tests and `npm run build` type-checks and builds.

Signed-in users' prices, budget and receipt photos are saved in Supabase, protected by row level security. Receipt photos are kept in a private bucket.

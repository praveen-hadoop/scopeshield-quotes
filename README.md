# ScopeShield Quotes

Build a mobile-first web app called "ScopeShield" for freelance web designers and small web agencies. It creates quotes and invoices and protects freelancers from scope creep. Keep the first version small and working end to end.

Problem it solves: Freelancers do unpaid extra work because quotes are vague and clients keep asking for "just one more thing". ScopeShield writes quotes with a clear Included and Not Included list, then checks any later client request against that scope and drafts a priced change order.

Auth and data: Email and password sign up and login. Each user sees only their own data (row-level security). Use the built-in Lovable Cloud database.

Currency: The user can choose a currency: USD, EUR, GBP, INR, AED, QAR, CAD, AUD. Default is USD. Show all amounts in the chosen currency.

Entities:
- profiles: id, business_name, currency, default_tax_percent, payment_terms
- clients: id, user_id, name, email
- quotes: id, user_id, client_id, title, scope_summary, revision_policy, currency, tax_percent, status (draft, sent, approved, invoiced), share_token
- quote_items: id, quote_id, description, quantity, unit_price
- scope_items: id, quote_id, type (included or excluded), text
- change_orders: id, quote_id, request_text, description, amount, status (pending or approved)
- approvals: id, quote_id, change_order_id (optional), client_name, approved_at
- invoices: id, quote_id, invoice_number, issue_date, due_date, total, status

Screens, in order:

1. Login / Sign up.

2. Dashboard: list of quotes and invoices with status and total, a large "New quote" button, and a friendly empty state.

3. New Quote (MUST-HAVE, build this first and make it excellent): fields for client name, client email, and a large text box for a rough job description, for example "Five page website for a bakery with logo, contact form and hosting setup". A "Generate quote with AI" button calls an AI model through a backend edge function (never expose keys in the frontend) and returns: a project title, a short scope summary, itemized line items (description, quantity, unit price), an INCLUDED list of deliverables with quantities, a NOT INCLUDED list (for example copywriting, stock photos, extra pages, post-launch maintenance, SEO audits, hosting and domain fees), and a revision policy line such as "2 rounds of revisions included". Everything is editable before saving. Show subtotal, optional tax percent, and total.

4. Quote Detail: shows the full quote and change orders. Actions: edit, copy client share link, "Client asked for something extra", and "Convert to invoice".

5. Scope-Creep Shield (MUST-HAVE, the differentiator): opened by "Client asked for something extra". The freelancer pastes the client's request. The AI compares it to the Included list, Not Included list, and revision policy, and returns: a verdict (In scope or Out of scope), a one-line reason, and if out of scope a priced change order (description, quantity, price) plus a short polite message the freelancer can copy and send. A button adds the change order to the quote with status Pending.

6. Client View (public page, no login, read only): opened from the share link. Shows the quote, Included and Not Included lists, and change orders. Has an "Approve" button for the quote and for each change order. Approval asks for the client's typed name and records the date.

7. Invoice View: created by one click from an approved quote, including all approved change orders. Shows invoice number, issue date, due date, line items, tax, total, and a clean printable layout.

8. Settings: business name, default currency, default tax percent, default payment terms.

AI behavior: Outputs must be concise, professional, and specific to web design and development work. Always produce a Not Included list. Never invent legal terms. Return AI results as structured JSON so the UI can render them.

Design: Clean, modern, mobile-first, lots of whitespace, one calm accent color, rounded cards, large tap targets. It should look like a finished product, not a template.

Out of scope for now: payment processing, reminders, recurring invoices, accounting integrations, team accounts.

Build order: (1) login and data model, (2) New Quote with AI generation, (3) Scope-Creep Shield, (4) client share link and approval, (5) convert to invoice, (6) settings and currency.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/ee98af00-06a0-48cc-9fe3-45931bb551c4).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

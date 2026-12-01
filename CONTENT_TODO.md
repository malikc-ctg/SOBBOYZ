# CONTENT_TODO.md

Items below are currently gated behind `SHOW_UNCONFIRMED = false` in `content/flags.ts` (or per-item `confirmed: false` flags in `content/site.ts` and `content/projects.ts`) so nothing unverified is shown on the live public site.

To publish an item once confirmed, flip its `confirmed` boolean to `true` in `content/site.ts` or `content/projects.ts` (or flip `SHOW_UNCONFIRMED = true` in `content/flags.ts` once **all** items below are approved).

---

## 1. `[CONFIRM]` items

### Company and operations (`content/site.ts`)
- [ ] **`info@seaofblue.ca` mailbox receives mail** (`company.emailConfirmed`). Currently hidden from footer, legal pages, and JSON-LD `LocalBusiness` until confirmed.
- [ ] **Operating hours: 7 days a week, 9 AM to 9 PM** (`company.hoursConfirmed`). Currently hidden from footer and `LocalBusiness` `openingHours` schema until confirmed.
- [ ] **Background-checked cleaners** (`company.backgroundCheckedConfirmed`). Confirm this is true for every cleaner today before showing "background-checked" in the homepage trust bar, footer description, `/commercial` trust badges, and `/residential` metadata/FAQ.
- [ ] **Residential add-on rate-card alignment** (`residential.addOns` in `content/site.ts`). Rates shown on `/residential#add-ons` pull from `lib/pricing/constants.ts` (`inside_fridge` $30, `inside_oven` $30, `inside_cabinets` $40, `laundry_appliances` $30, `balcony` $25, `carpet_steam_room` $60/room, `interior_windows` $50, plus junk removal quoted by load size). Confirm these match current consumer pricing and confirm whether laundry covers appliance cleaning only or wash-and-fold.
- [ ] **Residential quote validity ("valid for 14 days")** (`wizardCopy.home.priceNote` in `content/quote-paths.ts`). Kept from the existing widget; confirm 14-day validity matches current policy.
- [ ] **Airbnb turnovers**. Currently excluded per spec; confirm if Airbnb / short-term rental turnovers should be added later.
- [ ] **Monthly quality scorecard**. Currently removed everywhere; confirm whether a monthly scorecard is actually delivered so it can be restored on `/commercial` and `/property-management` only.

### Service & SLA promises (`content/site.ts`)
- [ ] **Construction finishing work** (`construction.finishing.confirmed`): prime and painting, drywall patch and repair. Confirm crew readiness before enabling on `/construction`.
- [ ] **Construction proposal turnaround promise**: confirm turnaround window before adding a timeframe to Step 2 on `/construction`.
- [ ] **Construction nights and weekends** (`construction.faq` in `content/site.ts`): confirm nights-and-weekends scheduling before expanding the after-hours FAQ answer.
- [ ] **Property management superintendent scope wording** (`propertyManagement.services` in `content/site.ts`): confirm exact scope wording ("Building super coverage for day-to-day operations and resident issues").
- [ ] **Commercial proposal turnaround ("inside two business days")** (`commercial.process` in `content/site.ts`): confirm before enabling timeframe in Step 2.

### Completed & in-progress projects (`content/projects.ts`)
Confirm written publicity permission (and check subcontract publicity clauses) for each client and GC before setting `confirmed: true`:
- [ ] **Tim Hortons**, 1 Richmond St, downtown Toronto, for **Crudo Canada** (`completed`)
- [ ] **Splitsville**, Pickering City Centre, for **Terco Construction** (`completed`)
- [ ] **Anytime Fitness**, Gerrard St, Toronto, for **Apex Edge Builders** (`completed`)
- [ ] **Canna Cabana**, two new stores, for **Krown Retail Construction** (`completed`)
- [ ] **Home renovation**, GTA, for **JDT Construction** (`completed`)
- [ ] **Church property**, King City area, private owner (`completed`)
- [ ] **Celeste Condominiums**, George St, Toronto, for **Alterra** (`in_progress`)
- [ ] **Pok Pok office fit-out**, George St, Toronto, for **Starna Build Group** (`in_progress`)
- *Note:* **Walmart Stouffville** and **Lululemon Eaton Centre** are commented out in `content/projects.ts` with `status: "upcoming"` and `published: false`. Keep unpublished until work starts and permission is granted.

### Recurring clients (`content/site.ts`)
Confirm client permission before setting `confirmed: true`:
- [ ] **Hullmark** (109 to 117 George St, Toronto) on `/property-management`
- [ ] **M&R Holdings** on `/property-management`
- [ ] **Celeste Condominiums / Alterra** (in progress) on `/property-management`
- [ ] **Canadian Tire** (PartSource, Brampton and Guelph) on `/commercial`
- [ ] **Kal Tire** (Brampton) on `/commercial`
- [ ] **HearCANADA** (Milton) on `/commercial`

### "Trusted by" logo wall (`logoWall` in `content/site.ts`)
- [ ] Written logo permission for **Anytime Fitness**
- [ ] Written logo permission for **Terco Construction**
- [ ] Written logo permission for **Alterra**
- [ ] Written logo permission for **HKC Construction**
- [ ] Written logo permission and exact legal entity name for **JLL** (e.g. JLL Canada / Jones Lang LaSalle)

### Reviews (`reviews` in `content/site.ts`)
- [x] Added verified Google reviews from **Romoy Brown** (post-construction clean), **Derrell Thomson** (commercial food processing facility), **Aruveka Balamurali**, **Biraj Xettri**, and **Lina** alongside the existing three residential reviews (**Bushra M. Khan**, **Nathalie Toussaint**, **Jessica R.**).
- [ ] Confirm the earlier three residential reviews (**Bushra M. Khan**, **Nathalie Toussaint**, **Jessica R.**) are also on the Google Business Profile.
- [ ] Supply the live Google review count (`reviews.liveCount`) and Google Business Profile link (`company.social.googleBusinessProfile`).

### Legal pages review (`app/terms/page.tsx`, `app/privacy/page.tsx`)
- [ ] Founders / counsel review of `/terms` and `/privacy`: legacy `seaofblue.app` and "dispatch and operations platform" references were updated to `seaofblue.ca` and "cleaning and facility services", and the marketplace/independent-provider framing in `/terms` section 2 should be reviewed against Sea of Blue Inc.'s current operating model.

---

## 2. Missing image files

Place real project photography (never stock photos) at these paths under `public/`:

### Project before/after photos (`public/images/projects/`)
- [ ] `/public/images/projects/tim-hortons-1-richmond-before.jpg`
- [ ] `/public/images/projects/tim-hortons-1-richmond-after.jpg`
- [ ] `/public/images/projects/splitsville-pickering-before.jpg`
- [ ] `/public/images/projects/splitsville-pickering-after.jpg`
- [ ] `/public/images/projects/anytime-fitness-gerrard-before.jpg`
- [ ] `/public/images/projects/anytime-fitness-gerrard-after.jpg`
- [ ] `/public/images/projects/canna-cabana-before.jpg`
- [ ] `/public/images/projects/canna-cabana-after.jpg`
- [ ] `/public/images/projects/jdt-home-renovation-before.jpg`
- [ ] `/public/images/projects/jdt-home-renovation-after.jpg`
- [ ] `/public/images/projects/king-city-church-before.jpg`
- [ ] `/public/images/projects/king-city-church-after.jpg`
- [ ] `/public/images/projects/celeste-condominiums-before.jpg`
- [ ] `/public/images/projects/celeste-condominiums-after.jpg`
- [ ] `/public/images/projects/pok-pok-office-before.jpg`
- [ ] `/public/images/projects/pok-pok-office-after.jpg`

### Client logos (`public/images/logos/`)
- [ ] `/public/images/logos/anytime-fitness.svg`
- [ ] `/public/images/logos/terco-construction.svg`
- [ ] `/public/images/logos/alterra.svg`
- [ ] `/public/images/logos/hkc-construction.svg`
- [ ] `/public/images/logos/jll.svg`

---

## 3. Social & profile URLs needed (`company.social` in `content/site.ts`)

Add verified URLs so they populate `LocalBusiness.sameAs` JSON-LD on `/`:
- [ ] Google Business Profile URL (`company.social.googleBusinessProfile`)
- [ ] Facebook page URL (`company.social.facebook`)
- [ ] Instagram profile URL (`company.social.instagram`)
- [ ] TikTok profile URL (`company.social.tiktok`)

---

## 4. Backend follow-ups (outside public marketing scope)

- [ ] **Sales OS B2B pipeline filter (`app/api/sales/leads/`):** Website B2B leads are saved to `leads` with `source` values `website_construction`, `website_pm`, `website_business`, and `website_vendor_docs` (and `Pipeline: b2b` in `notes`). They appear immediately in Inbound CRM (`/sobadmin/leads`), but the Sales OS B2B queue currently filters `source.in.(phone_sales_os,contact_import,apollo)`. Update that API filter when ready to surface website B2B leads inside the Sales OS Kanban/queue.
- [ ] **Private storage bucket for construction bid drawings (`ENABLE_BID_UPLOAD` in `content/flags.ts`):** Provision a private `bid-documents` bucket in Supabase Storage with signed upload URLs before flipping `ENABLE_BID_UPLOAD = true`.

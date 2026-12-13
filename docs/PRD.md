# Fandauk Darbar Sharif: Product Requirements (PRD)

PRD draft · 13 December 2026

## Goals

- Present the Darbar's identity, history and events in a modern, Bangla-first website
- Keep all accounts and member records private and in one place
- Let anyone donate online and request a mahfil booking

## Users and access

| User | Can do |
| --- | --- |
| Visitor | Read pages, use Islamic tools, donate, request a booking |
| Donor or member | Everything a visitor can, plus view own history and receipts |
| Accountant | Record and review income and expenses |
| Content editor | Manage pages, notices, gallery and calendar |
| Super admin | Manage users, roles, settings and all modules |

## Overview

The system has two parts that share one database:

- **Public website (ওয়েবসাইট):** information, the mahfil calendar and booking requests.
- **Admin panel (অ্যাডমিন প্যানেল):** accounts, members, safar, institutions, activities and messaging. Login is required.

## Part 1: Public website

### Information pages

- পরিচিতি (About the Darbar)
- ইতিহাস (History)
- Other content pages, added and edited from the admin panel

### Mahfil calendar (মাহফিলের ক্যালেন্ডার)

- View the monthly (মাসিক) and yearly (বাৎসরিক) mahfil schedule
- See open slots
- Anyone can request a booking for an open slot; an admin confirms it

### Gallery (গ্যালারি)

- Photo and video albums, grouped by mahfil, safar, institution and year
- Publish photos of orphans and students only with guardian consent

### Donations (দান)

- Donation purposes: orphanage, madrasas, complex projects, mahfil and general fund
- Pay online through shurjoPay (mobile banking and cards); bank transfer details are also listed
- Complete online payment in phase 1, with a receipt and an option to stay anonymous
- Donor names and amounts are never shown publicly without permission

### Other pages

- **Home (হোম):** upcoming mahfil, latest notices and a donate button
- **Notices and news (নোটিশ ও সংবাদ):** announcements and event updates
- **Institutions (প্রতিষ্ঠান):** a page each for the madrasas and other institutions
- **Activities and safar (কার্যক্রম ও সফর):** upcoming programs and trip registration requests
- **Membership (সদস্যপদ):** application form for donor and complex membership
- **Contact (যোগাযোগ):** address, map, phone numbers and a message form

### Donor login

- Donors sign in to see their own donation history and receipts
- Each donor sees only their own records

### Language

- Bangla and English, with Bangla as the default

## Part 2: Admin panel

### Website content and mahfil management

- Create and edit website pages, notices and contact details
- Upload and organize gallery albums
- Add and update mahfil schedules
- Manage open slots and booking requests
- Verify online donations and post them to the accounts
- Review membership applications, safar registrations and contact messages

### Accounts (দরবারের হিসাব কিতাব)

This is the main accounts system. All other modules post their income and expenses here. All accounting is private. An admin can choose to show selected totals on the website.

- Orphanage donations (এতিমখানা দান)
- Donor member donations (দাতা সদস্যদের দান)
- Safar payments and expenses
- Institution income and expenses

### Members and committees (সদস্য ও কমিটি)

- Lifetime donor members (আজীবন দাতা সদস্য)
- Donor member list with each member's history
- Complex (project) members: there can be multiple projects, and one person can belong to several
- Complex management committees (কমপ্লেক্স পরিচালনা কমিটি)
- Custom committee and member types, created as needed

### Safar (সফর)

For trips to different places, such as মুছাপুর:

- Trip records by destination
- Details of everyone who went, with a headcount
- Payment history of those who paid
- Trip expenses

### Activities (বাৎসরিক কার্যক্রম)

- Village-based meeting list (গ্রাম ভিত্তিক সভা)
- Darbar activities (দরবারের কার্যক্রম)
- Recurring activities: bimonthly (দ্বিমাসিক), quarterly (ত্রৈমাসিক) and others

### Institutions (প্রতিষ্ঠান)

| Institution | Phase 1 | Phase 2 |
| --- | --- | --- |
| Hafizi Madrasa (হাফিজী মাদ্রাসা) | Income and expenses, posted to main accounts | Student memorization tracking and certification |
| Alia Madrasa (আলিয়া মাদ্রাসা) | Income and expenses, posted to main accounts | None stated |
| Other institutions | Income and expenses, posted to main accounts | None stated |

### Messaging (মেসেজিং সিস্টেম)

- Contact number database
- Send messages to contacts by SMS and WhatsApp

## Islamic tools

- **Prayer times:** by district, with Sehri and Iftar times and an admin-set calculation method
- **Hijri calendar:** with an admin adjustment for local moon sighting
- **Qibla finder:** using the phone's compass, with a map fallback
- **Zakat calculator:** with nisab rates updated by an admin
- **Digital tasbih:** a counter saved on the device
- **Duas and Quran reader:** from a verified source, reviewed by the Darbar's scholars

## Design and experience

- Mobile first, with Bangla typography tested using real content
- A calm visual identity based on Islamic geometric patterns
- Three.js hero scene on the home page, such as a slowly moving geometric pattern or dome
- Scroll and page transitions that are short and never block reading
- Static image fallback on weak devices, and reduced motion respected
- No heavy animation in the donation flow or admin panel

## Technical approach

| Area | Choice |
| --- | --- |
| Frontend | Next.js with TypeScript and Tailwind CSS |
| Animation | React Three Fiber for Three.js, Motion or GSAP for transitions |
| Languages | next-intl, Bangla default and English |
| Backend | Django with Django REST Framework |
| Database | PostgreSQL |
| Background jobs | Celery with Redis, for messages and reports |
| Payments | shurjoPay, started and verified only by the backend |

## Quality requirements

- Main content appears within 2.5 seconds on a typical mobile connection
- Three.js loads after the page content
- Role-based access is enforced by the backend
- Every financial change is logged, and data is backed up daily
- A donation counts as paid only after server-side verification with shurjoPay

## Delivery plan

1. **Frontend, public website:** all pages, tools, donor area and payment screens, using sample data
2. **Frontend, admin panel:** screens for every module, using sample data
3. **Backend:** login and roles, content, calendar, accounts and shurjoPay, then safar, institutions and messaging
4. **Phase 2:** Hifz memorization tracking and certificates

## Success criteria

- A visitor can donate from a phone and receive a receipt
- Admins can update content and the calendar without a developer
- Account totals match the recorded transactions

## Suggested additions

These are not in the original list. Please confirm whether to include them.

- **User roles and permissions:** so that only authorized people can see private accounting records
- **Activity log:** who added or changed each financial entry
- **Receipts and reports:** donation receipts, plus monthly and yearly summaries
- **Single person profile:** one record per person, linked to memberships, donations, safar and messaging

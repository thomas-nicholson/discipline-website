# Persuasive design, research and product truth

Research and implementation date: 27 November 2026. This page replaces the earlier bare waitlist with a promotional product story. The goal remains one intentional email signup.

## Research used before implementation

- **Robert Cialdini:** offer something genuinely useful first; make the requested commitment small, active and voluntary; speak to recognisable situations. Social proof, scarcity and authority require genuine supporting evidence. They are not a licence to invent popularity, deadlines or endorsements. [1][2]
- **B. J. Fogg:** use his motivation/ability/prompt model as a design lens: explain the value, keep signup easy and make the notification request clear. This is an implementation hypothesis, not a measured conversion effect for this site. [3]
- **Nielsen Norman Group:** explain the offering and its distinct value, show representative examples, use descriptive action labels, and offer useful content before demanding personal information. The reciprocity article also distinguishes raw submissions from trustworthy information and long-term relationships. [4][5]

We do not claim the site or app has a scientifically demonstrated conversion or behaviour-change result. The research informs presentation; actual product-specific effects would require a separate, privacy-compatible experiment.

## How that becomes this page

- Desired outcome first: “Turn ‘I will’ into ‘I did’”, immediately explained with concrete days, reminder/deadline and check-in choices.
- Actual app components shown as labelled development previews, not decorative art or fabricated phone interfaces.
- Three concise mechanism/benefit pairs, then a focused Today explanation.
- An ungated commitment template and example visitors can use without giving us an email.
- One maintained form with a specific **Notify me at launch** action; later invitations return to its email field. No account, payment, quiz or extra data is required to join.
- Availability/email-use questions address real uncertainty. Planned Android/iOS icons do not imply published store availability.
- No fabricated testimonials, users, reviews, badges, efficacy statistics, limited capacity, closing date, countdown, priority access, discount, popups or tracking.

## Product claim boundaries

Source authority: consolidated Discipline source `220598a3bb73df65d6e1e99477b4273284db7aef`, not the older dirty development checkout.

- Daily or selected-weekday recurrence: `shared/weekdays.ts`, `modals/HabitModal/HabitModal.tsx`, `docs/PRODUCT_GUIDE.md` sections1 and3.
- Separate reminder/deadline: `mobile-notifications/commitmentReminder.ts`, builder timing controls, guide section4. No promise of perfectly timed delivery on every device.
- Self-report/photo/foreground location check-in: actual `PhotoCheckInSheet`/`LocationCheckInSheet` and guide section5. Location is an explicit check-in, not all-day tracking; photo assessment is not infallible. No claim that all methods are already accepted on every platform.
- Today shows due occurrences: `components/TodayScreen.tsx`, guide section4. No invented History tab, streak dashboard or one-off/monthly support.
- “No account or payment needed” is explicitly about **joining the email list**, not app activation. The app requires authentication to activate commitments. No app pricing or global financial-feature eligibility is promised here.

## Screenshot provenance

`assets/previews/provenance.json` records source pins, capture method, dimensions and hashes for the shipped preview images. They use synthetic example data and actual current app components rendered through React Native Web. They are **not physical-device or Android/iOS native screenshots**, nor evidence of camera/location/OS, backend or payment acceptance. The visitor-facing captions say **Development preview**; the final native apps may differ. No engineering diagnostic image is repackaged as a successful app capture.

## Sources

All five canonical URLs were retrieved successfully with HTTP200 and their relevant text read before website implementation. Raw source snapshots and retrieval receipts are retained outside this public repository.

1. Cialdini Institute, *Robert Cialdini’s 7 Principles of Persuasion, Explained*, undated. https://cialdini.com/principles
2. Influence at Work, *Dr. Robert Cialdini’s Seven Principles of Persuasion*, undated. https://www.influenceatwork.com/7-principles-of-persuasion/
3. B. J. Fogg, *Fogg Behavior Model*, author-maintained explanation, undated. https://www.behaviormodel.org/
4. Huei-Hsin Wang, Nielsen Norman Group, *Homepage Design: 5 Fundamental Principles*, 15 March 2024. https://www.nngroup.com/articles/homepage-design-principles/
5. Raluca Budiu, Nielsen Norman Group, *The Reciprocity Principle: Give Before You Take in Web Design*, 16 February 2014. https://www.nngroup.com/articles/reciprocity-principle/

The original ACM paper link was blocked and not treated as a reviewed full paper. An old Baymard signup article now redirects to a collection and was excluded rather than cited from a search snippet.

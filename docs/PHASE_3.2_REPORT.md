# Shourya Phase 3.2 implementation report

## Landing page

The previous page placed a static aircraft photograph beside a text column and followed it with separate product sections. The new opening is a single full-viewport composition. As the visitor scrolls, the aircraft approaches, banks across the frame and recedes toward the upper left. The horizon translates and scales independently. The opening headline gives way to the preparation message before the landing page moves into an asymmetric AFCAT and CDS spread. The product preview then rises into view and provides real Shourya workspace screenshots with clearly labelled illustrative data. The final horizon scene returns to the established tagline, Built by discipline.

Two browser-rendered concepts were evaluated. The editorial cut placed a framed formation photograph beside large type and moved into the examination spread through a hard visual cut. The selected flight concept is more continuous. Its moving aircraft, visible horizon and typography carry the visitor from the opening into the story. Compare [flight opening](../visual-review/phase-3.2-concepts/flight-opening.png), [editorial cut](../visual-review/phase-3.2-concepts/editorial-cut.png), and [editorial cut on mobile](../visual-review/phase-3.2-concepts/editorial-cut-mobile.png).

### Aerospace references

The ten supplied primary URLs were opened in Edge, with wheel scrolling attempted on each. LAT, Tinywins, Wisk, Boom, Manual and the Radian listing advanced during the recorded sampling. Scroll movement was limited on SpaceX and Communication Arts, and the first wheel samples did not advance Joby’s live page or Dogstudio’s case study. The published case studies filled in the detail about their techniques.

| Reference | Selection for Shourya |
| --- | --- |
| [LAT Aerospace](https://www.lat.com/) | Lead with the aircraft and explain the purpose in one short line. |
| [SpaceX](https://www.spacex.com/) | Use distinct, restrained scene typography. The live page gave only a limited scroll sample. |
| [Joby Aviation](https://www.jobyaviation.com/), [Tinywins](https://joby.tinywins.com/), [Communication Arts](https://www.commarts.com/webpicks/joby-aviation) | The documented impression of lift, receding typography and camera movement informed the relationship between the aircraft, horizon and copy. |
| [Virgin Galactic by Dogstudio](https://dogstudio.co/cases/virgin-galactic/) | Its documented two-way pinning and clipping informed the reversible sticky stage and transition into denser content. |
| [Wisk by Goodspeed](https://goodspeed.studio/casestudy/wisk) | Its case study treats scroll movement as part of understanding the aircraft. The Shourya sequence similarly takes the plane through distinct positions and compositions. |
| [Boom](https://boomsupersonic.com/), [Manual](https://manual.studio/work/boom) | The speed and precision references informed the restrained graphics, blue-hour tone and left-aligned type. |
| [Radian Aerospace showcase](https://webflow.com/made-in-webflow/website/radian-staging) | The showcase supplied an additional aerospace composition reference. The recorded browser sample was of the Webflow listing. |

Supplementary sources included [Awwwards](https://www.awwwards.com/), [CSS Design Awards](https://www.cssdesignawards.com/), [Landing Love](https://www.landing.love/), [Framer Gallery](https://www.framer.com/community/gallery/), [21st.dev](https://21st.dev/), [Aceternity Hero Parallax](https://ui.aceternity.com/components/hero-parallax) and the components recorded in the [component registry](COMPONENT_REGISTRY.md). The Codrops request returned HTTP 403. Source code and imagery from the reference sites were not imported.

### Motion and media

[Motion useScroll](https://motion.dev/docs/react-use-scroll) and useTransform map native scroll position to four sets of aircraft transform values and the product reveal. CSS sticky positioning holds the opening in view for the sequence. The reduced-motion layout shows a static aircraft and both messages and leaves the full landing and navigation available. Mobile uses a shorter sequence and its own aircraft framing.

[GSAP ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/) was considered for timeline pinning. Motion already supplied the required progress mapping without a second animation engine. Lenis was considered for smoothing. Native scrolling preserves normal wheel, keyboard and touch input. A multi-frame sequence would need angle and lighting continuity across frames. Three.js and React Three Fiber would require an optimized, licensed model. Video would require a suitably licensed clip and posters. The shipped implementation composes two separate raster layers. Its banking and camera effect use scale, translation and in-plane rotation.

The original ImageGen aircraft and atmosphere are optimized WebP files, around 149 KiB and 39 KiB at source. The Rafale-inspired aircraft is identified as artwork. The AFCAT spread uses the earlier generated formation, and the CDS spread uses the credited documentary photograph of the Chetwode Building at the Indian Military Academy. Refer to [image provenance and licences](IMAGE_ASSETS.md). Image generation was available. Footage, a 3D model and a multi-frame sequence were not produced.

## Private application editor

Add and Edit use a wide dialog with two columns on desktop, one column on mobile, and a persistent Cancel and Save footer. Only examination name and category are required. New records default to the account’s local date, Live and Pending. Calendar and month inputs handle examination and SSB dates. The SSB control appears only for Defence. The normal exam status options are Pending, Completed and Not Appeared. The result is a short free-text input. Supporting documents use one Google Drive URL.

The editor hides separate eligibility and syllabus source URLs, date precision controls, detailed attempt and score fields, and outcome metadata. Owner-scoped dotted updates with a revision check preserve hidden record values. Legacy statuses remain intact until changed, and stored tentative months remain intact when an exact date is absent. The private applications table and its owner-only access remain available. The inspected checkout stores credentials externally and disables internal credential storage. Creating or editing a record requires no credential setup. Existing external password-manager references are retained. No production records or environment secrets were edited.

## Evidence

- [Before](../visual-review/phase-3.2-before/)
- [Concepts](../visual-review/phase-3.2-concepts/)
- [After](../visual-review/phase-3.2-after/)
- [Flight walkthrough](../visual-review/phase-3.2-motion/flight-walkthrough.webm)
- [Private application workflow with fictional data](../visual-review/phase-3.2-motion/private-workspace.webm)

No deployment or remote push was performed.

## Manual acceptance

1. Open `/` signed out. Scroll from the opening through the bank to the departure, then reverse direction. Check the aircraft and horizon return to the opening frame. Open the Workspace preview, switch to Mock Tests, and verify the illustrative label. Use the header links to open sign-in and registration.
2. Repeat on a narrow viewport with the mobile navigation and system reduced motion enabled. Confirm the static opening, subsequent sections and authentication links are available.
3. In the isolated owner fixture, open Exam Applications and save a Government Job record with only its name and category. Reopen it and verify the default date and statuses. Change it to Defence, enter an exam date and SSB month, then save and reopen. Confirm existing records retain any prior attempt and score data.
4. Sign in as a nonowner fixture and verify the application workspace is missing from navigation and its direct page, API and export return 404.

## Performance observation

During a recorded, 1440 × 900 headless Edge run on this workspace, a 1.6-second requestAnimationFrame sample spanning two wheel inputs and screenshot capture returned 92 intervals. The median was 16.7 ms and the 95th percentile was 16.9 ms. This measures callback intervals on this machine, with recording enabled. It does not establish a guaranteed frame rate or mobile performance. The desktop and narrow layout checks used the same local browser.

## Verification results

- Final npm lint, typecheck and production build passed. Vitest passed 62 tests across 11 files.
- The complete isolated Playwright run discovered 32 tests. It passed 31 and identified one landing regression when resizing an open tab to 390 pixels. The artwork layers could leak into the browser's horizontal scroll area. The landing now clips horizontal artwork overflow without adding a scroll container. The subsequent focused rerun passed both the previously failing responsive landing regression and the forward, reverse and reduced-motion flight sequence. The complete suite was run once during this resumption, with the two affected tests rerun after the final fix.
- A separate isolated acceptance run passed all three cases for landing navigation and responsive captures, private owner and application lifecycle, and flight motion. Application coverage included creation with only name and category, native date and month inputs, conditional SSB visibility, save controls in view, legacy attempt and score preservation, CSV exclusions, owner-only API and export access, archival and restoration.
- Edge captures were inspected at desktop, tablet and mobile sizes. The editor was captured in both themes at 1920 × 1080, 1440 × 900, 1280 × 800, 768 × 1024 and 390 × 844. The landing uses one cinematic palette. The inspection led to a stronger bank-stage text shadow, single-line mobile navigation labels, more desktop editor body space and a static reduced-motion override that also works when switching preferences after scrolling.
- The [mobile reduced-motion opening](../visual-review/phase-3.2-after/flight-reduced-mobile.png), [desktop bank](../visual-review/phase-3.2-after/flight-bank.png), [desktop editor](../visual-review/phase-3.2-after/entry-1440-dark.png) and [mobile editor](../visual-review/phase-3.2-after/entry-390-dark.png) show the final states. Recordings use the isolated fixture and the public illustrative product preview. No real application records or credentials are shown.

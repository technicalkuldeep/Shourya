# Component registry

## Phase 2 preparation workspaces

- The chapter artwork grid and compact list are original Shourya components. The image-first hierarchy follows the Apple Cards Carousel pattern already used in the preview. The Phase 2 route links to a stable chapter URL. [Aceternity Apple Cards Carousel](https://ui.aceternity.com/components/apple-cards-carousel)
- Shadcn's published Data Table and Calendar examples were reviewed for filters, pagination, and date navigation. The local catalogue uses native disclosure, forms and server-side search. The planner uses date links and a native date input. No source was copied. [Data Table](https://ui.shadcn.com/docs/components/data-table) · [Calendar](https://ui.shadcn.com/docs/components/calendar)
- Vibrant Design's compact toolbar and dashboard examples informed grouping. The review used public gallery entries without importing visual assets or code. [Vibrant Design](https://vibrant.design/)
- Phase 2 reuses the local Chapter Artwork conventions, existing Recharts chart, Lucide icons, theme tokens and motion preferences. No new third-party code or runtime dependency was introduced.

## Phase 1.2 authentication candidates

| Candidate | Exact reference | Disposition |
| --- | --- | --- |
| SmoothUI Auth Form | [21st.dev public example](https://preview.21st.dev/@educalvolpz/components/auth-form) | Reviewed provider action placement and feedback. Layout pattern only. |
| Modern Animated Sign In | [21st.dev public example](https://preview.21st.dev/@arunachalam/components/modern-animated-sign-in) | Reviewed public sample and account-mode transition. Component source is gated. No code copied. |
| Signup Form | [Aceternity example](https://ui.aceternity.com/components/signup-form) | Reviewed grouped labels, social options and hover treatment. Grouping informed registration. No code copied. |
| Login block | [shadcn/ui Login](https://ui.shadcn.com/blocks/login) | Reviewed form reading order and semantics. |
| Field | [shadcn/ui Field](https://ui.shadcn.com/docs/components/field) | Reference for persistent labels, input controls and validation placement. |
| Input Group | [shadcn/ui](https://ui.shadcn.com/docs/components/input-group) | Reference for the inset password visibility control. |
| Input OTP | [shadcn/ui registry source](https://raw.githubusercontent.com/shadcn-ui/ui/main/apps/v4/registry/new-york-v4/ui/input-otp.tsx) and [input-otp package source](https://raw.githubusercontent.com/guilhermerodz/input-otp/master/packages/input-otp/src/input.tsx) | MIT. Integrated `OTPInput` and `REGEXP_ONLY_DIGITS` from input-otp. Original Shourya slot markup and styles keep six visual slots over one autofill-compatible field, with native paste and formatting. Loaded as part of the auth client UI. |
| Blur Fade | [Magic UI](https://magicui.design/docs/components/blur-fade) | Motion reference only. Registry endpoint was unavailable. The local single image settle uses CSS. |
| Tabs | [Animate UI](https://animate-ui.com/docs/primitives/radix-ui/tabs) | Screened for switching sign-in methods. Text links and focused secondary pages handle the actual form states. |
| Theme Toggler | [Animate UI](https://animate-ui.com/docs/components/buttons/theme-toggler) | Reference for the existing animated theme control. |
| Transition Panel | [Motion Primitives](https://motion-primitives.com/docs/transition-panel) | Documentation returned 403. No code used. |
| Blur Text | [React Bits](https://reactbits.dev/components/blur-text) | Screened and kept as a reference. Labels stay stable during form state transitions. |
| AnimatePresence | [Motion](https://motion.dev/docs/react-animate-presence) | Screened. The auth surface uses a short CSS arrival to limit extra client animation work. |

Vibrant Design was consulted as an editorial gallery. Its direct sign-in category attempt and the requested Kokonut UI host were unavailable. Concepts A, B, and C are original prototypes. Installed auth dependencies are the MIT `input-otp` primitive and `@node-rs/argon2` for server-side password hashing. Existing Lucide icons and Motion-based ThemeControls remain in use.

## Phase 1.1 selection

The table distinguishes imported primitives, directly adapted source and independently implemented patterns. Browser-accessible catalogues and published example source informed the evaluation. Availability gaps are recorded below.

| Component or pattern | Library and exact source | Licence or use | Location, adaptation and cost |
| --- | --- | --- | --- |
| Apple Cards Carousel | [Aceternity registry source](https://ui.aceternity.com/registry/apple-cards-carousel.json) | Pattern reference | Objective shelf. Native snap scrolling, smaller controls and optimized artwork. No carousel package. |
| Expandable Cards | [Aceternity example and code](https://ui.aceternity.com/components/expandable-card) | Pattern reference | Objective details. A named Radix dialog and Motion artwork handoff replace document-level scroll management. |
| Number Ticker | [Magic UI registry source](https://magicui.design/r/number-ticker.json) | [MIT](https://github.com/magicuidesign/magicui/blob/main/LICENSE.md), adapted | Overall preparation. Viewport-triggered MotionValue and spring, stable server markup, a static accessible label and reduced-motion handling. No animation-frame React renders. |
| Animated Circular Progress Bar | [Magic UI registry source](https://magicui.design/r/animated-circular-progress-bar.json) | [MIT](https://github.com/magicuidesign/magicui/blob/main/LICENSE.md), pattern reference | Subject progress dial. One CSS-token track, one Motion SVG stroke and an accessible value. |
| Dialog | [shadcn/ui registry source](https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/new-york-v4/ui/dialog.tsx), [Radix source](https://github.com/radix-ui/primitives/tree/main/packages/react/dialog) | MIT, existing adaptation and dependency | Chapter details, command search and mobile navigation share portal, focus trap, Escape and exit behavior. |
| Command | [shadcn/ui registry source](https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/new-york-v4/ui/command.tsx) | MIT, pattern reference | Search filters local route labels, supports keyboard focus and uses native links. No additional command dependency. |
| Sidebar | [Aceternity Sidebar](https://ui.aceternity.com/components/sidebar) | Pattern reference | Workspace rail. Collapsible geometry, persistent landmarks and a shared active indicator. |
| Sliding tab indicator | [Animate UI Radix Tabs](https://animate-ui.com/docs/primitives/radix-ui/tabs) | Pattern reference | Activity metric control. Two pressed-state buttons and a shared-layout indicator using existing Motion. |
| Theme Toggler | [Animate UI component catalogue and example](https://animate-ui.com/docs/components/buttons/theme-toggler) | Pattern reference | Theme control. Highlights the selected setting, includes system mode and uses next-themes persistence. |
| Auth Form provider feedback | [SmoothUI on 21st.dev](https://preview.21st.dev/%40educalvolpz/components/auth-form) | MIT listing, pattern reference | Google button. Real server-action pending state, one provider, no simulated sign-in and no credential form. |
| Content Skeleton | [SmoothUI catalogue](https://smoothui.dev/docs/components) | Pattern reference | Chart placeholder uses a fixed-size SVG outline while the client chunk loads. |
| Layout transitions | [Motion source and API example](https://motion.dev/docs/react-layout-animations) | MIT, existing dependency | Objective artwork, sidebar, appearance and analytics indicators share layout using low-bounce springs. |
| Area chart and tooltip | [Recharts AreaChart API](https://recharts.github.io/en-US/api/AreaChart/) | MIT, existing dependency | Thin gridlines, custom active marker and download-free text disclosure. The chart loads as a separate client chunk when sample data exists. |

The login spread, exam diptych, chart-data disclosure, consistency panel, revision strip, and account layout are original Shourya components.

### 34 candidates screened

| Platform | Candidates and disposition |
| --- | --- |
| [Aceternity](https://ui.aceternity.com/) | Apple Cards Carousel, Expandable Cards and Sidebar informed selected patterns. Floating Navbar and Bento Grid would compete with the persistent workspace navigation and chapter hierarchy. |
| [Magic UI](https://magicui.design/) | Number Ticker was adapted. Circular Progress informed the smaller SVG dial. Both registry sources were inspected. |
| [Animate UI](https://animate-ui.com/) | Tabs and Theme Toggler informed selected patterns. Sidebar, Drawer, Progress and Tooltip informed primitive evaluation. Existing dialog and CSS cover drawer and tooltip needs. The alternate registry URL for tabs did not resolve. |
| [shadcn/ui](https://ui.shadcn.com/) | Dialog and Command suit keyboard navigation. Skeleton, Dropdown Menu, Calendar and Chart were screened. Calendar has no authorized planning workflow in this phase. Existing Recharts and native disclosure cover the other cases. |
| [SmoothUI](https://smoothui.dev/docs/components) | Auth Form and Content Skeleton informed selected patterns. Digit Roll, Hover Expand and Contribution Graph were compared at catalogue level. Some direct pages and the auth registry URL could not be fetched. |
| [Radix](https://www.radix-ui.com/primitives) | Tooltip, Popover and Accordion were compared. The existing Dialog and native disclosure met the requirements with the current dependencies. |
| [React Bits](https://reactbits.dev/) | Animated List and Image Trail were screened. Extra scroll and pointer effects would distract in the daily workspace. |
| [Hover.dev](https://www.hover.dev/components/modals) | Drag Close Drawer and Spring Modal were compared. Radix offered a better fit for current focus and keyboard handling. |
| [21st.dev](https://21st.dev/) | SmoothUI Auth Form and Modern Animated Sign In were examined through public examples. The latter introduces email/password interaction and external image dependencies. |
| [Motion Primitives](https://github.com/ibelick/motion-primitives) | Morphing Dialog was compared through the public repository. Its documentation returned 403. |

Kokonut UI and Cult UI direct catalogue URLs were unavailable during review. Origin UI redirected to the coss UI catalogue. Vibrant Design was consulted as a gallery. These platforms did not supply integrated source. Paid and gated components were excluded. Interactive demos that depend on client scripts were reviewed via their public descriptions, captures and available code, with the redesigned interactions exercised in local Chromium.

| Source | Licence or status | Application |
| --- | --- | --- |
| [shadcn/ui Dialog source](https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/new-york-v4/ui/dialog.tsx) | MIT | Reviewed the Radix portal, overlay, title and close composition. The local WorkspaceDialog applies Shourya styling and supports mobile navigation and search. |
| [Aceternity Apple Cards Carousel](https://ui.aceternity.com/components/apple-cards-carousel) | Reference only | Reviewed image-led card composition. Objective cards use original source and a responsive grid. |
| [21st.dev](https://21st.dev/) | Catalogue, component-specific terms | Reviewed sign-in, navigation and card categories. |
| [Vibrant Design](https://vibrant.design/) | Inspiration gallery | Reviewed editorial layout and login categories. |
| [Magic UI](https://magicui.design/) | Free and Pro catalogue | Considered effects and number animation. |
| [Animate UI](https://animate-ui.com/) | Primitive catalogue | Considered animated tabs, switch and accordion. |
| [Motion](https://motion.dev/) | MIT | MotionConfig and useReducedMotion coordinate user preferences and chart behavior. |
| [Recharts](https://recharts.org/) | MIT | ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid and Tooltip. Colors and tooltip styling use shared tokens. |
| [Lucide](https://lucide.dev/) | ISC | Workspace and status icons. |
| [next-themes](https://github.com/pacocoursey/next-themes) | MIT | ThemeProvider, useTheme and browser persistence. |

## shadcn/ui licence

Copyright (c) 2023 shadcn

Copyright (c) Magic UI

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the “Software”), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## Phase 2.2 candidate review

| Candidate demonstration or source | Decision and terms |
| --- | --- |
| [shadcn Command](https://ui.shadcn.com/docs/components/command) | MIT reference. Retain a visible chapter list with one filter and button selection. |
| [shadcn Drawer](https://ui.shadcn.com/docs/components/drawer) | MIT reference. Reuse the existing Radix modal wrapper for trapped focus and Escape. |
| [shadcn Table](https://ui.shadcn.com/docs/components/table) | MIT reference. Use a responsive grid for sortable controls and a semantic table for read-only data. |
| [shadcn Checkbox](https://ui.shadcn.com/docs/components/checkbox) | MIT reference. Keep native form semantics and add confirmation feedback. |
| [shadcn Tooltip](https://ui.shadcn.com/docs/components/tooltip) | MIT reference. Keep visible action labels or accessible names. |
| [shadcn Skeleton](https://ui.shadcn.com/docs/components/skeleton) | MIT reference. Reserve chart dimensions and summarize data in text. |
| [Magic UI Number Ticker](https://magicui.design/docs/components/number-ticker) | MIT. Reuse the existing adapted ticker with optional decimal precision for coverage. |
| [Magic UI Circular Progress](https://magicui.design/docs/components/animated-circular-progress-bar) | Reference. Horizontal bars keep multiple subjects comparable. |
| [Magic UI Animated List](https://magicui.design/docs/components/animated-list) | Reference. Keep full checklist contents immediately visible. |
| [Animate UI Tabs](https://animate-ui.com/docs/primitives/radix-ui/tabs) | Reference. An animated selection background uses the existing Motion package. |
| [Animate UI Checkbox](https://animate-ui.com/docs/primitives/radix-ui/checkbox) | Reference. Use a short CSS confirmation with the native checkbox. |
| [Animate UI Dialog](https://animate-ui.com/docs/primitives/radix-ui/dialog) | Reference. Use the existing Radix source adaptation. |
| [Aceternity Animated Tabs](https://ui.aceternity.com/components/tabs) | Reference. A quiet selected segment fits the persistent planner better than layered cards. |
| [Aceternity Hover Effect](https://ui.aceternity.com/components/card-hover-effect) | Reference. Use contained image zoom and restrained surfaces. |
| [Aceternity Animated Tooltip](https://ui.aceternity.com/components/animated-tooltip) | Reference. Recharts owns data hover and its companion table supplies textual access. |
| [Motion Primitives](https://github.com/ibelick/motion-primitives) | Animated number, tabs and in-view demos were attempted. Documentation responses were unavailable. Existing Motion utilities cover those use cases. |
| [Motion layout](https://motion.dev/docs/react-layout-animations) | MIT direct integration. Shared indicator follows the planner subject. |
| [Motion AnimatePresence](https://motion.dev/docs/react-animate-presence) | MIT reference. Native disclosure and existing Radix lifecycle are adequate. |
| [Motion useReducedMotion](https://motion.dev/docs/react-use-reduced-motion) | MIT direct integration. Disables optional chart and subject motion. |
| [Motion Reorder](https://motion.dev/docs/react-reorder) | MIT reference. Prefer dnd-kit sensors for this sortable admin workflow. |
| [React Bits Animated List](https://reactbits.dev/components/animated-list) | Reference. Avoid introducing an additional command/list abstraction. |
| [React Bits Count Up](https://reactbits.dev/text-animations/count-up) | Reference. Reuse the local Magic UI adaptation. |
| [Kokonut UI Swipe Tabs](https://kokonutui.com/docs/navigation/smooth-tab) | Reference. Use one familiar segmented selector without swipe-only actions. |
| [21st.dev registry](https://21st.dev/) | Discovery reference. Terms depend on the component author. No code imported in this phase. |
| [Vibrant](https://vibrant.design/) | Editorial gallery reference. No code imported. |
| [dnd-kit useSortable](https://github.com/clauderic/dnd-kit/blob/master/packages/sortable/src/hooks/useSortable.ts) | MIT direct integration. Stable IDs, compact handle, optimistic display and database revision check. |
| [Recharts Bar](https://github.com/recharts/recharts/blob/main/src/cartesian/Bar.tsx) | MIT direct integration. Stacked target totals use accessible summaries, custom axes and a theme-aware tooltip. |

## Phase 2.2 integrated components and primitives

| Source and licence | Direct usage or adaptation | Placement |
| --- | --- | --- |
| [dnd-kit source](https://github.com/clauderic/dnd-kit/tree/master/packages) · [MIT](https://github.com/clauderic/dnd-kit/blob/master/LICENSE) | DndContext, SortableContext, useSortable, PointerSensor, KeyboardSensor and sortableKeyboardCoordinates. | Catalogue list, six-dot handles, touch and keyboard input. |
| [Radix Dialog](https://github.com/radix-ui/primitives/tree/main/packages/react/dialog) · MIT | WorkspaceDialog reuses the existing shadcn-derived portal wrapper. The chapter editor restores focus to its invoking control. | Chapter edit dialog. |
| [Motion source](https://github.com/motiondivision/motion) · [MIT](https://github.com/motiondivision/motion/blob/main/LICENSE.md) | motion shared layout, useReducedMotion. Existing Magic UI adaptation uses useInView, useMotionValue and useSpring. | Planner subject selection, metric tickers and charts. |
| [Recharts source](https://github.com/recharts/recharts/tree/main/src) · [MIT](https://github.com/recharts/recharts/blob/main/LICENSE) | ResponsiveContainer, BarChart, Bar, CartesianGrid, XAxis, YAxis and Tooltip. | Target performance on Overview, Progress and Study History. |

The picker, inline forms, coverage bar, consistency heatmap and examination cards are application code. The dnd-kit packages are the only new runtime dependencies. Upstream references above point to source paths; the installed versions are fixed by the lockfile.

The lockfile adds dnd-kit core 6.3.1, sortable 10.0.0, utilities 3.2.2 and transitive accessibility 3.1.1. Existing dependency versions match the checkpoint.

Additional candidates examined were [Radix Progress](https://www.radix-ui.com/primitives/docs/components/progress), [Motion hover gestures](https://motion.dev/docs/react-hover-animation), and [Recharts Tooltip](https://recharts.github.io/en-US/api/Tooltip/). The app keeps native progress bars and CSS image hover. Recharts Tooltip is directly integrated and themed.

## Phase 3 research and source disposition

| Candidate | Application decision |
| --- | --- |
| [21st landing components](https://21st.dev/community/components/explore/landing-page-components) | Discovery. Reviewed categories and public layouts. Licence varies by author. |
| [Resizable Navbar](https://ui.aceternity.com/components/resizable-navbar) | Inspiration. Use a compact sticky masthead with reading links. |
| [Container Scroll](https://ui.aceternity.com/components/container-scroll-animation) | Inspiration. Keep the framed product preview upright for legibility. |
| [Animated Tabs](https://ui.aceternity.com/components/tabs) | Inspiration for persistent chart modes. |
| [Apple Cards Carousel](https://ui.aceternity.com/components/apple-cards-carousel) | Inspiration for contained media. Keep actual workspace data together. |
| [Card Hover Effect](https://ui.aceternity.com/components/card-hover-effect) | Inspiration for image-specific hover and action feedback. |
| [Animated Tooltip](https://ui.aceternity.com/components/animated-tooltip) | Inspiration. Use data-specific Recharts tooltip. |
| [Expandable Card](https://ui.aceternity.com/components/expandable-card) | Inspiration. Native history disclosures retain keyboard behavior. |
| [Magic UI Number Ticker](https://magicui.design/docs/components/number-ticker) | Existing MIT adaptation reused for coverage and streak. |
| [Bento Grid](https://magicui.design/docs/components/bento-grid) | Inspiration for the asymmetric landing feature panel. |
| [Circular Progress](https://magicui.design/docs/components/animated-circular-progress-bar) | Inspiration. Native/CSS progress keeps the completion ring readable with a text label. |
| [Safari](https://magicui.design/docs/components/safari) | Inspiration. Build the frame with HTML so the product remains responsive. |
| [Blur Fade](https://magicui.design/docs/components/blur-fade) | Inspiration. Use restrained movement with readable initial opacity. |
| [Animated List](https://magicui.design/docs/components/animated-list) | Reviewed. Keep all planned records in the document flow. |
| [Magic Card](https://magicui.design/docs/components/magic-card) | Reviewed. Keep working surfaces quiet without pointer-tracking effects. |
| [Animate UI Tabs](https://animate-ui.com/docs/primitives/radix-ui/tabs) | Inspiration for the selected metric indicator. |
| [Animate UI Checkbox](https://animate-ui.com/docs/primitives/radix-ui/checkbox) | Reviewed. Reuse native optimistic checkbox and its Phase 2.2 treatment. |
| [Animate UI Dialog](https://animate-ui.com/docs/primitives/radix-ui/dialog) | Reviewed. Reuse the installed Radix dialog composition. |
| [shadcn Calendar](https://ui.shadcn.com/docs/components/calendar) | MIT reference. Adapt calendar structure as a server-selected monthly view with daily counts. |
| [shadcn Chart](https://ui.shadcn.com/docs/components/chart) | MIT reference for tokens, grid lines and data summaries. |
| [shadcn Dialog](https://ui.shadcn.com/docs/components/dialog) | Existing MIT adaptation reused for test entry and confirmation. |
| [shadcn Command](https://ui.shadcn.com/docs/components/command) | MIT reference. Existing workspace navigation and search already cover command access. |
| [shadcn Skeleton](https://ui.shadcn.com/docs/components/skeleton) | MIT reference. Chart dimensions are reserved and empty data gets an explanatory state. |
| [shadcn Tooltip](https://ui.shadcn.com/docs/components/tooltip) | MIT reference. Calendar status stays available in accessible text. |
| [shadcn Select](https://ui.shadcn.com/docs/components/select) | MIT reference. Use the native select for short form choices. |
| [shadcn Progress](https://ui.shadcn.com/docs/components/progress) | MIT reference. Native indicators render the underlying counts. |
| [Motion Primitives source](https://github.com/ibelick/motion-primitives) | Reviewed transition and animated content patterns. No source copied. |
| [React Bits Count Up](https://reactbits.dev/text-animations/count-up) | Reviewed. Reuse the local Magic UI adaptation. |
| [React Bits Animated List](https://reactbits.dev/components/animated-list) | Reviewed. Keep disclosure and ordering native. |
| [Kokonut UI Swipe Tabs](https://kokonutui.com/docs/navigation/smooth-tab) | Inspiration for predictable metric selection. |
| [Motion scroll animation](https://motion.dev/docs/react-scroll-animations) | MIT direct API use for viewport entry. |
| [Motion useInView](https://motion.dev/docs/react-use-in-view) | MIT existing ticker feature. Considered for reveal triggers. |
| [Motion shared layout](https://motion.dev/docs/react-layout-animations) | MIT direct API use for the selected chart metric. |
| [Motion reduced motion](https://motion.dev/docs/react-use-reduced-motion) | MIT direct API use for chart and reveal behavior. |
| [Motion hover](https://motion.dev/docs/react-hover-animation) | Reviewed. CSS pointer media queries fit these media crops. |
| [Recharts AreaChart](https://github.com/recharts/recharts/blob/main/src/chart/AreaChart.tsx) | MIT direct package use for score and historical trends. |
| [Recharts Tooltip](https://github.com/recharts/recharts/tree/main/src/component) | MIT direct package use for data tooltips and hover points. |

### Actual implementation

- **Direct Motion API use** uses motion elements, viewport entry, shared layout and reduced-motion detection. [Motion source and licence](https://github.com/motiondivision/motion/blob/main/LICENSE.md)
- **Direct Recharts API use** uses the responsive container, area chart, area, active point, Cartesian grid, both axes and tooltip. Chart summaries and the metric control are local additions. [Recharts source and licence](https://github.com/recharts/recharts/blob/main/LICENSE)
- **Existing adaptations reused** include the Magic UI Number Ticker, Radix/shadcn WorkspaceDialog and Motion sidebar selection. [Magic UI registry](https://magicui.design/docs/components/number-ticker) · [Radix Dialog source](https://github.com/radix-ui/primitives/tree/main/packages/react/dialog)
- **Application code** supplies the editorial hero, product frame, examination ratio, progress ring, calendar, activity comparison, native history disclosure, target bar series and the landing feature grid. References classified as inspiration supplied no copied source. Gated Pro examples were excluded. No new component package was added.

## Phase 3.1 landing and tracker review

| Candidate | Decision |
| --- | --- |
| [21st landing collection](https://21st.dev/community/components/explore/landing-page-components) | Discovery. Review section hierarchy. Terms are per component. |
| [Aceternity Tabs](https://ui.aceternity.com/components/tabs) | Reference for persistent showcase selection. |
| [Aceternity Hero Parallax](https://ui.aceternity.com/components/hero-parallax) | Keep the primary image stable for text and framing. |
| [Aceternity Container Scroll](https://ui.aceternity.com/components/container-scroll-animation) | Product framing reference. Keep the screenshot legible in plane. |
| [Aceternity Navbar](https://ui.aceternity.com/components/resizable-navbar) | Sticky header reference. No source copied. |
| [Aceternity Carousel](https://ui.aceternity.com/components/apple-cards-carousel) | Reference for framing multiple product views. |
| [Aceternity Card Hover](https://ui.aceternity.com/components/card-hover-effect) | Reference for a calm list active state. |
| [Aceternity Expandable Card](https://ui.aceternity.com/components/expandable-card) | Review only. Use trapped focus in a standard modal. |
| [Magic UI Safari](https://magicui.design/docs/components/safari) | Inspiration for the browser frame. Use local HTML around a true screenshot. |
| [Magic UI Bento Grid](https://magicui.design/docs/components/bento-grid) | Evaluate feature hierarchy. Use an image/text editorial section. |
| [Magic UI Blur Fade](https://magicui.design/docs/components/blur-fade) | Reference for a short image and view reveal. |
| [Magic UI Number Ticker](https://magicui.design/docs/components/number-ticker) | Review only. Keep private totals immediately readable. |
| [Magic UI Magic Card](https://magicui.design/docs/components/magic-card) | Avoid tracking visual effects in the data table. |
| [Animate UI Tabs](https://animate-ui.com/docs/primitives/radix-ui/tabs) | Reference for shared selection motion. |
| [Animate UI Dialog](https://animate-ui.com/docs/primitives/radix-ui/dialog) | Review only. Existing Radix supports focus and Escape. |
| [Animate UI Checkbox](https://animate-ui.com/docs/primitives/radix-ui/checkbox) | Review only. Native controls fit compact columns. |
| [shadcn Data Table](https://ui.shadcn.com/docs/components/data-table) | MIT reference for sorting, columns and toolbar. Native table with owner-only data, no TanStack dependency. |
| [shadcn Dialog](https://ui.shadcn.com/docs/components/dialog) | Existing MIT adaptation reused and enhanced with optional focus restoration. |
| [shadcn Sheet](https://ui.shadcn.com/docs/components/sheet) | Compare drawer and modal size. Use the existing modal. |
| [shadcn Checkbox](https://ui.shadcn.com/docs/components/checkbox) | Review only. Native control carries column state. |
| [shadcn Popover](https://ui.shadcn.com/docs/components/popover) | Reference for filters. Native disclosure stays operable at narrow widths. |
| [Motion shared layout](https://motion.dev/docs/react-layout-animations) | Direct package integration for the selected showcase row. |
| [Motion AnimatePresence](https://motion.dev/docs/react-animate-presence) | Direct package integration for changing screenshots. |
| [Motion scroll](https://motion.dev/docs/react-scroll-animations) | Reuse viewport entry on the showcase section. |
| [Motion Primitives GitHub](https://github.com/ibelick/motion-primitives) | Source catalogue reference. Documentation host returned 403. |
| [React Bits Animated List](https://reactbits.dev/components/animated-list) | Review only. Keep each showcase selector immediately available. |
| [Kokonut Swipe Tabs](https://kokonutui.com/docs/navigation/smooth-tab) | Reference. The www root was unavailable. |
| [Vibrant hero and features](https://vibrant.design/) | Editorial reference only. |

Actual implementation uses Motion MIT for layoutId, AnimatePresence, motion elements and useReducedMotion in the public selector. The existing shadcn-derived Radix dialog is reused for private entry, editing and confirmation, with visible-field autofocus and optional focus restoration. The browser frame and native application table are original layout code. No paid components or new UI packages were installed. [Motion licence](https://github.com/motiondivision/motion/blob/main/LICENSE.md) · [Radix Dialog source](https://github.com/radix-ui/primitives/tree/main/packages/react/dialog) · [shadcn source and licence](https://github.com/shadcn-ui/ui/blob/main/LICENSE.md)

## Phase 3.2 reuse

| Source | Licence | Use |
| --- | --- | --- |
| [Motion useScroll](https://motion.dev/docs/react-use-scroll) and [useTransform](https://motion.dev/docs/react-use-transform) | MIT | Direct API integration for the native-scroll aircraft timeline and product reveal. Original Shourya choreography. |
| [Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog) and [shadcn Dialog](https://ui.shadcn.com/docs/components/dialog) | MIT | Existing dialog reused with an application-specific width, compact field grid and visible footer. |
| [shadcn Sheet](https://ui.shadcn.com/docs/components/sheet), [Aceternity Hero Parallax](https://ui.aceternity.com/components/hero-parallax) and [Magic UI Blur Fade](https://magicui.design/docs/components/blur-fade) | Evaluation only | Reviewed as patterns. No source copied. |

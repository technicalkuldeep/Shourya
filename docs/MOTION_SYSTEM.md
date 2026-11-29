# Motion system

The workspace uses short interaction motion. CSS durations cover press (100ms), hover (150ms), panels (220ms) and dialogs (280ms). TypeScript tokens cover 500ms chart and dial changes and a 380ms shared-element spring with low bounce.

- Staging separates the login photograph from the sign-in form using one short crop settle and a 13px panel arrival.
- Squash and stretch appears as a small press compression. The chapter artwork has a separate hover scale and lifts independently of its text.
- Slow in and slow out appear in the shared artwork and navigation transitions. A low-bounce spring lets the active indicator carry momentum into its destination.
- Follow-through and secondary action appear in the palette backdrop and panel, which settle independently. The dialog includes a short exit state while Radix releases the focus trap.
- The chart and dial animate within fixed layout bounds. Ticker text updates independently of the React render loop. The media query disables decorative CSS durations and MotionConfig follows the system preference.
- The review records actual Chromium frames during expansion, collapse, and command search. Native horizontal scrolling remains available through touch, keyboard focus, and the shelf controls.

Motion elapsed times are design targets. The application's controls remain available during presentation transitions.

Phase 1.2 adds a one-shot transform and opacity settle to the aviation photograph, a short form arrival and an independent feedback transition. Password visibility leaves the field in place. OTP focus moves across a single native control rendered as six visual slots. Pending submissions retain their button dimensions. These transitions follow reduced-motion preferences and appear in the Phase 1.2 browser recording.

## Phase 2.2

The planner selection indicator uses Motion shared layout. dnd-kit handles dragging, auto-scroll and keyboard displacement. Reduce optional layout, image and chart motion for prefers-reduced-motion. Use a subtle surface response and the existing press and focus tokens. Recharts animates target bars over approximately 500 ms and provides a readable totals table.

## Phase 3

The public hero uses a short entrance with a static reduced-motion version. The product panel can reveal on viewport entry. Overview uses contained image zoom on actionable exam surfaces and reuses the metric ticker. Chart selectors use Motion shared layout and Recharts uses a 500 ms area transition for standard motion preference.

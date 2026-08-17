# Decisions

Things the brief left open, and what was chosen instead. Each one names the reason, so it can be
argued with.

---

## 1. How the support person reaches `/support`

**Open:** the brief requires a separate `/support` route, requires that no reviewer UI ever
appears on Eric's screen, and forbids any storage. Those three together leave no stated way in:
a fresh page load at `/support` starts a new in-memory session and sees nothing.

**Chosen:** two entrances, both aimed at an adult, neither on Eric's map.

- A quiet link at the bottom of **State 0**. That screen is the one moment the brief designs for
  two people at once — every card on it is written *about* the support person by name
  ("Eric's results wait for his support person…"), so they are present there by design.
- **Ctrl/Cmd + Shift + S** from anywhere, for when the device has already been handed over —
  notably from the gated waiting screen, which must show Eric no reviewer chrome at all.

Loading `/support` cold shows an empty state that explains the session is in memory and how to
open it properly, rather than looking broken.

**Rejected:** sessionStorage. It is a different API from localStorage but the same idea, and the
brief's "no localStorage" is a statement about where this prototype's state lives.

---

## 2. The support person has a name

**Open:** the brief writes "[Name]" and "[support person]" but never says where a name comes from.

**Chosen:** a **"Who is helping today?"** field on State 0, pre-filled with "Sam" so it costs
nothing to skip. Blank falls back to "your support person" and every sentence still reads.

---

## 3. Tapping a node does two things, in a fixed order

**Open:** State 2 says tapping generates the next layer; it does not say what selection does.

**Chosen:** one rule, stated once — **a tap always picks the node; the first tap on an unopened
node also opens it.** Tapping an open node toggles the pick and leaves the children alone.
Nothing a tap does is ever destructive.

**Rejected:** separate controls for "pick" and "open". Two targets on one node halves the tap
area and asks Eric to hold a distinction the map does not otherwise make.

---

## 4. Arrow keys follow branches, not pixels

**Open:** "arrow keys move between nodes".

**Chosen:** in the tree states, the arrows follow the tree — up is the node this one grew from,
down is inside it, left/right are its neighbours. Deterministic and teachable in one sentence,
which matters more here than matching what the eye sees on a radial layout. In the field, where
there is no tree, the arrows move to the nearest card in that direction.

---

## 5. The whole direction card is the love control

**Open:** the brief specifies a bloom button on each card.

**Chosen:** the card *is* the button, and the flower inside it is the affordance and the
indicator. That makes the target 320×208 instead of 40×40, which is the difference that matters
for a user whose motor precision varies. The flower still opens on a spring when tapped.

Loved is carried three ways at once — the flower opens (shape), the outline turns bloom (colour),
and the label changes to "Loved" (text) — so colour is never doing the work alone.

---

## 6. What `--bloom` on a border means

**Open:** "`--bloom` … must never appear on a button, a border, or a heading" sits against the
fact that the loved state needs to be visible, and that `--bloom-deep` exists specifically for
"bloom used behind text" — which presumes bloom is a surface somewhere.

**Read as:** bloom may never appear as *chrome* — a button's fill, a decorative border, a
heading — where it would mean anything other than "Eric loved this". Where the meaning is exactly
that, it is the correct colour.

Bloom therefore appears in exactly six places in the codebase, and all six are the loved state:
the opened flower's fill, the loved card's outline, the loved card in State 4, the edges
connecting loved directions to the theme, and the "Eric loved this" pill in the support view
(on `--bloom-deep`, white text, 6.09:1). It appears on no primary button, no headline, and no
generic border anywhere.

---

## 7. The validator ignores a tag when Eric has said both sides of it

**Not in the brief. Found while testing, and it mattered.**

Eric picked "Taking tickets" (tagged *the same thing each day*) **and** "New faces every day"
(tagged *something different each day*). Those are opposite ends of one axis. The first version of
the validator treated every stated tag as a hard constraint, so each half of that pair suppressed
the other's directions: **11 of 19 directions were held back**, including the three best matches
in the whole catalogue.

An over-eager validator is not a safe validator. Everything it removes is invisible to the one
person it belongs to. So: where Eric's own picks disagree with each other, the product has no
signal, and having no signal means holding nothing back. Same walkthrough now holds back four
directions, and every one of them is a genuine contradiction.

Related: the **Movies** interest is deliberately *not* tagged `indoors`. Liking movies is a taste,
not a statement about where you want to spend a day, and a tag inferred that loosely went on to
suppress every outdoor direction in the field.

---

## 8. Two zoom floors, not one

**Open:** the brief asks for a "fit everything on screen" button and for smooth panning.

**Chosen:**

- **"Fit everything"** is allowed to go all the way out to 0.28. It is an overview, and seeing
  the whole shape of a map you grew is worth a small render of it. Eric asked for it.
- **Everything automatic** — opening a state, panning to a new bloom — never goes below the size
  the type reads at. The field and every state on a phone open at **full size** and pan, rather
  than shrinking to fit. Zooming out to make a layout work would quietly break the 17px floor,
  and the floor is the part of this design that is not negotiable.

The consequence on a phone is that the map does not fit on screen at once. That is the honest
trade: a map you can read and move around beats a map you can see all of and can't.

---

## 9. Stall detection asks twice, whatever the answer

**Open:** the brief specifies the "I'm fine" path (reset to 90s, then stop) but not what happens
after "Show me what to do" or "Ask for help".

**Chosen:** every dismissal spends one of two asks. Saying "I'm fine" additionally widens the
window to 90 seconds. Offering help twice is help; offering it a third time is nagging, and
nagging someone who is thinking is another way of telling them they are too slow.

---

## 10. What "move counting" is for

The map tracks a move count. It is used only in the support view's session record. **Eric is never
shown a count of anything** — no steps, no progress bar, no "2 of 4". The map being visibly bigger
than it was is the only progress indicator in the product.

---

## 11. Demo parameters exist; a demo mode does not

`?stall`, `?field`, `?reduce` and `?motion` are URL parameters with no UI. They exist so each
safety mechanism can be shown in a meeting without waiting 45 seconds, and so the reduced-motion
build can be reviewed without changing a system preference. There is no visible switch, nothing
in the interface changes, and Eric can never reach them.

`?motion=off` in particular is a testing aid: it lands every animation on its final frame, which
is how the layout was checked in headless runs where the frame loop doesn't tick.

---

## Two bugs worth recording, because both were silent

**The bloom stagger was collapsing to zero.** "Is this node new?" was answered by a `Set` mutated
during render. React's development double-invoked render marked every node as already-seen on the
first pass, so the second pass computed a delay of 0 for all of them — the edge delay and the
60ms stagger both vanished and all four children sprang in together. Nothing errored; it just
quietly stopped being the one memorable thing in the product. It now lives in map state
(`bloomBatch`), and the fix is verified by sampling each child's scale frame by frame in a real
browser: at t=189ms the first child is at 0.34 while the fourth is still at 0.

**Focus was scrolling the canvas out from under itself.** The canvas is an `overflow-hidden` box,
and the browser's "scroll the focused element into view" will scroll one of those — with no
scrollbar to show it happened. Tabbing to an off-screen node slid the entire map sideways
permanently. Now every programmatic focus passes `preventScroll`, any scroll of the viewport is
zeroed immediately, and focus brings the map to the node by panning — so Tab, a screen reader's
cursor, and a tap all move the map the same way.


---

## v1.1 — the hotfix, and why each fix took the shape it did

Four defects found by QA after v1 shipped. Two of them defeated safety mechanisms this repo's own
documentation claims work, which is why they were patched before any v2 feature work began.

### C1 — the field accumulated instead of replacing

`build-field` only ever pushed new ids, and the field phase rendered *every* node of kind
`direction`. Building a second field left the first one underneath it — and the ideas the validator
had just held back stayed on Eric's screen while the support view recorded a field he was never
shown. §6.2 exists to prevent exactly that.

Fixed with `MapState.fieldIds`: membership, not existence. **The nodes are deliberately kept** — a
direction dropped from a rebuilt field must retain its heart in case it returns, because "hearts
survive every back navigation" is a locked promise. Only what is on screen changes.

### C2 — the comprehension check could not read "don't"

`checkComprehension` matched positive keywords and stopped looking, so *"I don't want to be
outside"* scored identically to *"I want to be outside a lot"* — and the product told Eric his
indoor choice was too indoor for him. A safety net that returns a confidently reversed answer, to
the one user the product assumes cannot catch it, is worse than no safety net.

Two rules now, and the second is a port of one that was already in this file:

- **Negation scoping.** A matched tag is dropped when a negator sits within four words before it.
  Dropped, not inverted — "not outdoors" does not reliably mean "indoors", and §7 below is the
  standing principle: where there is no signal, say nothing.
- **Both sides of one axis cancel.** Exactly the rule §7 applies to Eric's *picks*, now applied to
  his *words*. It was never ported, which is how this bug survived next to a solved version of
  itself. If a rule is right about someone's choices it is usually right about their sentences.

Verified against the real product with `v2/qa/regress-c2-negation.mjs`, 7/7. One case in that suite
is worth keeping: *"I like people but I want quiet time"* against a busy job **must still fire** —
those are two different axes, not both sides of one, and quiet-versus-busy is a real mismatch. The
cancel rule is narrow on purpose.

### C3 — a repeat tap during generation silently un-picked the node

A second press inside the 900–1400ms generation window fell through to the toggle, so the node
opened but stopped counting as a pick, and the field was built from a selection Eric never made.
The research this project already cites documents 3–4× repeat tapping as characteristic of this
population, and specifies a 600ms guard that was never built.

`TAP_GUARD_MS` now absorbs a repeat press on the same node. It is keyed per node, so tapping two
different nodes quickly is unaffected. **`noteInteraction()` still fires on an absorbed press** — he
was present, and the stall timer must not treat a swallowed tap as silence.

This is not the same fix as monotonic tap, and both are wanted. The guard absorbs the burst; monotonic
tap removes the toggle-off entirely. Monotonic tap cannot land until "No thanks" exists, or there
would be no way to un-pick anything at all.

### M4 — the reflection reached AT users by no channel at all

§6.1's reflection is the whole mechanism, and for a screen-reader or keyboard user it was silently
inert: focus dropped to `<body>`, the panel was not a live region, and `announce()` was never called.

Now two channels, deliberately not three: the text is announced through the shared live region, then
focus lands on the first answer so he is standing where the choice is. Marking the panel `role=status`
as well would read the same sentence twice.


---

## 12. The session record is a file, not device storage

**Open:** the brief forbade storage entirely; the counselor's top practical finding was that
nothing leaves the room — no resume, no export, so an interrupted session is lost and a finished
one cannot reach an IEP or a service note. Those cannot both stand.

**Chosen:** nothing persists on its own. An adult presses save and gets a file.

The deciding argument is an asymmetry, not a preference: **you can add device storage later behind
a district setting; you cannot un-write data already on a device.** These run on shared school
hardware, often a shared browser profile. Ambient `localStorage` means the next student opens the
app and finds the previous student's interests, their own words about what excited them, and the
flags where the software thought they had misunderstood something. That is a dignity harm before it
is a compliance one.

What it trades away is smaller and mitigable: losing work to an accidental close is frustration,
not disclosure, and a `beforeunload` guard covers most of it while storing nothing.

Three things fall out of it, and all three are improvements:

- **One mechanism, both needs.** The same file resumes the session and is the counselor's record.
- **The friction objection mostly dissolves.** The person handling a file is the adult, and State 0
  already establishes an adult in the room by design.
- **The consent sentence becomes short and permanently true** — *"Nothing is saved unless [Helper]
  saves it to a file."* That sentence is the only place the product tells Eric what happens to his
  own words, and every previous version of it went stale the moment scope moved. This one does not
  depend on a capability that might get deferred.

**Placement.** Save lives on `/support`; open lives on State 0. Nothing was added to Eric's map,
because a save control is not reviewer chrome but it is still chrome, and the map holds one primary
action per state. Whether he should be able to save from State 4 himself is a real question and is
left for UX to rule on.

**Parsing is deliberately suspicious.** A support person picks a file out of a folder of other
files. Failure is a plain sentence — *"That file is not a saved map."* — and a refusal to load,
because a session that restores *partly* is worse than one that does not restore at all: nobody can
see which half is missing.

**One thing the verification caught.** The hidden file input shipped first as `sr-only`, which
dropped Lighthouse from 100 to 95: an `sr-only` input is still in the accessibility tree and still
focusable, so one control became two tab stops and an unlabelled field. It is `display: none` now,
which removes it from the tree entirely and still works with a programmatic `.click()`.


---

## 13. State 3 is a list, because the canvas kept spending the words

An auto-fitting canvas has exactly one free variable — the size of the text — and it will always
spend it. In v1 it did: loving a single card re-framed everything to scale 0.633 and put 35 strings
under the 17px floor, with the day-in-the-life sentence at 10.8px. The same conflict was filed
separately as three defects (a resize bug, a 200%-zoom bug, an iPad bug). They were one design
conflict, and no amount of tuning the framing maths would have fixed it.

With the floor held at full size, eight cards cannot fit any viewport. So they scroll. Scroll is a
gesture every user of this product already owns; canvas pan is not.

**Automatic framing may no longer zoom out at all.** `MIN_AUTO_SCALE` is 1. The product never makes
the words smaller on its own initiative — only "Fit it all", which Eric presses, may go below 1, and
that is an overview he chose.

Two departures from the UX spec, both taken on purpose:

- **The spec put his picks behind the list at 35% opacity, "drifted to the edges".** At 1280 the
  list is centred and 1024 wide, so the edges are 128px of margin — narrower than a chip — and the
  ghosted chips rendered straight through the middle of the cards. Faded decoration that collides
  with the content it sits behind is worse than an honest row, so they are an in-flow row above the
  list at full contrast. v1's 2.71:1 dimmed-text finding is the precedent: this product does not get
  to fade text for effect.
- **The prompt scrolls itself into view with `block: 'center'`, not `nearest`.** `nearest` moves the
  page as little as possible, which is normally right — but the action band is a fixed overlay and
  the scroll container cannot know it covers the bottom ~110px. He would have said yes and found the
  question underneath a button. Centring clears both bands without modelling either.

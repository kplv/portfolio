# Design rules

Taste the owner has stated, each with the reason. Written from corrections, so
every rule is something an agent got wrong once. If a rule here conflicts with
what you were about to build, the rule wins; ask before breaking it.

## Spacing & layout

- **A sideways gallery opens on its first picture, left-aligned. It never opens centred with empty space on the left.**
  Why: the first picture is the lead. If the next one peeks in, that tells people there is more.
  <!-- 2026-11-17: "i think initial state should be a first card and when u can scroll further to rest of them"; confirmed why: "yes because reason correct" -->

- **The project gallery's pictures (`MediaGallery`, direction A) are the full column wide, 4:3, with a 2px gap and 2px corners.** To make them bigger, make them taller, never wider.
  Why: the owner tuned these on /canvas and said "this is good default"; pictures keep their own aspect ratio, and taller is how they grow.
  <!-- 2026-11-18: "this is good default" (A: width 100, gap 2, corner radius 2); "i'd rather have them taller a bit then if they need to be bigger"; "it about width but also about preserving picture aspect ratio"; "let's remove corners from pictures actually maybe just a 2px" -->

- **If the spring pager (direction C) is ever used, its pictures are 80% of the column wide with a 44px gap, so the next one peeks in.**
  Why: the owner's tuned values for C.
  <!-- 2026-11-17: "i like setting from a second one" (width 80, gap 44, side pictures 0.6, bounce 0.15, click edge 25) -->

- **A project page ends with the other projects as the home page's grid cards (`NextProjects` → `ProjectList`), one per row at the column's full width. On the home page and here, a card's name and description are centred under its picture.** Two cards: the next two visible projects in home order, never this one and never a hidden one.
  Why: the owner wants the ending to read as the home page's cards, not a new kind of card.
  <!-- 2026-11-19: "at the end of case there are two floating cards ... trade and sber"; "same cards and same header below same behevaiour floating wise" -->
  <!-- 2026-12-10: replaced by the home cards: "and the end of project can we show from home page but perhaps align centrally this time instead of showing this cards"; "project cards should take full width in a project" -->

## Interaction

- **While a home card's picture loads, a light pulses through the card's own text, then the picture rises a little on a spring. A project picture waits in a pulsing box. When a caption changes length, what is below glides to its new place on a 0.3s spring with no bounce; the text itself does not animate.**
  Why: the words are there first, so they carry the wait; the glide keeps the page from jumping under the reader.
  <!-- 2026-12-08: "for loading… do a pulse shimmer through text and once loaded… image spring into a view but just a bit"; "for pictureloading i like preset from pic" (Pulsing box); "this a good settings leave as default… use just 220" (0.22s, bounce 0.3, rise 8px, from 0.96) -->

- **Nothing on a first load may wait for JavaScript to be seen: the page arrives visible and its entrance runs in CSS (`useSectionEntrance`).**
  Why: with sections sent invisible, a slow connection showed a blank page for over six seconds.
  <!-- 2026-12-08: "i feel like intial load takes too long" -->
  <!-- 2026-12-08: "svg mask as a skeleton i mean"; of the shimmer style, "this is good apply as default"; "move block below with animiation as well i think it'd be layout animation" -->

- **A gallery's counter and caption change at once on a click; after a swipe, only once the pictures have landed.**
  Why: a click has already chosen; a number that turns while a picture is still being dragged reports a choice not yet made.
  <!-- 2026-12-08: "add a logic so that only rolls after finger released or image snapped"; "on click we can swap number immediatly"; the digit changes with torph's blur in 200ms: "lets do blur for now" (NumberFlow before that) -->

- **A gallery caption swaps instantly, with no animation.**
  Why: it is a paragraph; animating it rearranges text that is being read.
  <!-- 2026-12-08: "let's not have it on text we need some simple and relaable"; "perhaps no animation on text swap at all?" -->

- **A project picture and the controls under it always fit the screen's height together. On a short screen the picture gets narrower, centred in the column, rather than spilling past the bottom.**
  Why: arrows that are off screen while the picture is in view cannot be used.
  <!-- 2026-12-08: "i think we need to somehow avoid situations like this when image and controls doesn't fit vh" -->

- **The project media block (`ProjectMediaBlock`) uses `MediaGallery`, direction A: the browser's own horizontal scroll with scroll-snap. A trackpad swipe is sped up 1.5x; the settle onto a picture is a 0.7s spring that pulls a swipe that stops within 60% of half a picture onto it; the left and right 18% of the gallery are click targets (mouse only). Do not replace it with the spring pager (direction C) without asking.** This is for this gallery only; other galleries are different and do not follow it.
  Why: on an iPad A was the most performant and snappy, and C felt slow and sometimes missed gestures. The values are the owner's tuned defaults.
  On touch screens snapping is mandatory, so a swipe never rests between pictures. <!-- 2026-12-08: "it often get stuck in the middle and requires lots of swiping" -->
  <!-- 2026-11-18: "A is most performant and feeling snappy C feels slow and sometimes doesnt catch gestures"; "snapping is too strong and fast" (settle slowed, pull added); "this is good default"; "let's use a gallery in project"; scope: "only for this one galleries are different" -->

- **A media gallery never wraps around. Asked to go past the first or last picture (arrow button or edge click), the picture gives a little and springs back, as on an iPad: 32px out over 120ms, back over 400ms, no overshoot.**
  Why: the bounce says the gallery scrolls and the tap worked, and that these are all the pictures there are.
  <!-- 2026-12-08: "u shan't be able to tap on left and be scrolled to othre side of carousel"; "as on Ipad bounce image a bit back to indicate it scrollable and works but just these are all the pictures there is"; "i like apple rubber band" -->

- **Over the clickable left and right edges of a gallery the cursor is `pointer`, the same one the arrow buttons under the gallery show. Never an arrow cursor, and not a custom cursor image.**
  Why: the edges do the same thing as the arrow buttons, so they show the same cursor; an arrow over the picture is noise.
  <!-- 2026-11-18: "though i dont we think i'd show an arrow on hover"; "2 is just no arrow at all, i'd think of other to show that u can tap"; "when hoevered on clickable area how bout changing cursor? as a hint that u can scroll"; tried a custom finger image and then grab/grabbing; final: "we want same cursor that shown when on hover on arrow button below" -->

- **A media gallery is always judged with videos as well as images. Only the current picture and its neighbours load, and a video plays only while it is the current one.**
  Why: performant loading.
  <!-- 2026-11-17: "plus id test with a video as well? we need to think about performant loading of one" -->

## Home links

- On hover with a mouse, each name glitches (torph, 180ms) into block characters, one per letter (v3 from the Links panel, 10 December 2026). On 30% of hovers it turns into 3 to 5 emoji instead (the hover after a surprise brings fresh emoji once more, and the one after that always shows the signs, so emoji never show more than twice running), in their own colours, arriving and leaving in smoke. They come from one of the hovered link's three small themes (LinkedIn: office, growth, people; Are.na: pictures, collecting, finds; About: rides, days, making), so they read together as a little joke about the link; "Emoji from: Any pack" in the panel draws from every emoji pack instead. Each hover draws one colour at random from Polychrome, Negative, Blue chips, Mult, Spectral and Lucky card, run across the signs and flowing at medium speed; the icon takes the same colour. The settings live as plain values in `src/components/social-link/morph/home-links.ts`, which the dev Links panel (DialKit) shows and its Save changes writes back to. Copy (LinkedIn → "More work", Are.na → "More pics", About → "More me") stays one of the signs to choose.
- The links stay close: 32px apart on desktop, 24px on phones (16px at 320px). A hovered link widens to its line as it morphs (200ms, ease in out) and the links after it slide along, keeping the gap before the next; they slide back on leave. Only for words (Copy) and emoji: signs that come one per letter of the name (Blocks, Shapes and the rest) keep its width and the row stays still. Room is only made with a mouse. On touch, a press rolls the signs (never the emoji, so the row never needs the room); they stay 0.9s after the finger lifts, so they can be read before the link opens. (10 December 2026, from an Agentation comment: "we only need to reserve space if there is a mouse, so let's aim to have them closer".)
- No fade on hover: the morph is the hover.

## End of a project

- The two cards wait until the section's top is a tenth of the way up the screen, then come in together, one after the other (140ms apart, 875ms each: 1.75 times the home page's pace, since they are seen once at the end of a read). Same on a phone. No movement under reduced motion.

## Go Back

- On a project the glass is tinted by the project's colour and the arrow takes its gradient. The words take the colour too, darkened on the light page (72% colour, rest black) and lightened on the dark one (55% colour, rest white), never the raw gradient, which drops to 1.8:1 on some projects. Every project reads at 5:1 or more in both themes (measured 10 December 2026); the focus ring uses the same colour.
- A focused home link turns mint: `--mint-700` on the light page, `--mint-500` on the dark one (5.4 and 5.8:1).

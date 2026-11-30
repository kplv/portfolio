# Design rules

Taste the owner has stated, each with the reason. Written from corrections, so
every rule is something an agent got wrong once. If a rule here conflicts with
what you were about to build, the rule wins; ask before breaking it.

## Spacing & layout

- **A sideways gallery opens on its first picture, left-aligned. It never opens centred with empty space on the left.**
  Why: the first picture is the lead. If the next one peeks in, that tells people there is more.
  <!-- 2026-11-17: "i think initial state should be a first card and when u can scroll further to rest of them"; confirmed why: "yes because reason correct" -->

- **The project gallery's pictures (`MediaGallery`, direction A) are the full column wide, 4:3, with a 2px gap and 2px corners.** To make them bigger, make them taller, never wider.
  Why: the owner tuned these on /plush-jungle and said "this is good default"; pictures keep their own aspect ratio, and taller is how they grow.
  <!-- 2026-11-18: "this is good default" (A: width 100, gap 2, corner radius 2); "i'd rather have them taller a bit then if they need to be bigger"; "it about width but also about preserving picture aspect ratio"; "let's remove corners from pictures actually maybe just a 2px" -->

- **If the spring pager (direction C) is ever used, its pictures are 80% of the column wide with a 44px gap, so the next one peeks in.**
  Why: the owner's tuned values for C.
  <!-- 2026-11-17: "i like setting from a second one" (width 80, gap 44, side pictures 0.6, bounce 0.15, click edge 25) -->

- **A project page ends with the other projects as the home page's floating cards: the same cards, the same name under them, the same floating behaviour (it is the home carousel, `NextProjects`).** Two cards: the next two visible projects in carousel order, never this one and never a hidden one.
  Why: the owner wants the ending to read as the home page's cards, not a new kind of card.
  <!-- 2026-11-19: "at the end of case there are two floating cards ... trade and sber"; "same cards and same header below same behevaiour floating wise" -->

## Interaction

- **The project media block (`ProjectMediaBlock`) uses `MediaGallery`, direction A: the browser's own horizontal scroll with scroll-snap. A trackpad swipe is sped up 1.5x; the settle onto a picture is a 0.7s spring that pulls a swipe that stops within 60% of half a picture onto it; the left and right 18% of the gallery are click targets (mouse only). Do not replace it with the spring pager (direction C) without asking.** This is for this gallery only; other galleries are different and do not follow it.
  Why: on an iPad A was the most performant and snappy, and C felt slow and sometimes missed gestures. The values are the owner's tuned defaults.
  <!-- 2026-11-18: "A is most performant and feeling snappy C feels slow and sometimes doesnt catch gestures"; "snapping is too strong and fast" (settle slowed, pull added); "this is good default"; "let's use a gallery in project"; scope: "only for this one galleries are different" -->

- **Over the clickable left and right edges of a gallery the cursor is `pointer`, the same one the arrow buttons under the gallery show. Never an arrow cursor, and not a custom cursor image.**
  Why: the edges do the same thing as the arrow buttons, so they show the same cursor; an arrow over the picture is noise.
  <!-- 2026-11-18: "though i dont we think i'd show an arrow on hover"; "2 is just no arrow at all, i'd think of other to show that u can tap"; "when hoevered on clickable area how bout changing cursor? as a hint that u can scroll"; tried a custom finger image and then grab/grabbing; final: "we want same cursor that shown when on hover on arrow button below" -->

- **A media gallery is always judged with videos as well as images. Only the current picture and its neighbours load, and a video plays only while it is the current one.**
  Why: performant loading.
  <!-- 2026-11-17: "plus id test with a video as well? we need to think about performant loading of one" -->

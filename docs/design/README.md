# Design reference template

`reference-template.html` is the single-file HTML template supplied by the
project owner (dark emerald + gold, glass surfaces, bilingual BN/EN,
Hind Siliguri / Tiro Bangla / Cinzel Decorative / Cormorant Garamond /
Plus Jakarta Sans / Amiri). It is kept verbatim as the design reference.

The Next.js app in `apps/web` is the production implementation: its design
system (`apps/web/src/app/globals.css` tokens + `src/components/ui`) follows
this template's palette, typography and component patterns (gold gradient
primary actions, glass cards, hairline gold borders, aurora/grain ambience)
while preserving the app's routes, i18n, donation flow and Islamic tools.
Do not serve the reference file directly; port changes into the Next.js
design tokens/components instead.

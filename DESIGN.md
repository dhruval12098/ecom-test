# Design of the shop

The rules every page follows. The values live in `components/ui/styles.ts`; use them instead of typing classes again.

## Colours
| Use | Value |
| --- | --- |
| Brand green: active, links, icons, footer | `#266000` (soft background: the same at 10%) |
| Main button, add to cart | `yellow-500`, text `gray-900`, hover `yellow-600` |
| Page | white; lists, cart, account and every second part `gray-50` |
| Text | titles `gray-900`, text `gray-600` or `gray-700` |
| Lines | `gray-200`. Never black around a box |
| Meaning only | red = discount or error, amber = waiting, green = good |

## Space
- Every part of a page uses `section`: 16 px above and below on a phone, 24 px on a tablet, 32 px on a computer.
  Two parts are therefore 32, 48 or 64 px apart, everywhere. Never add a margin or an empty block between parts.
- Title of a part: `sectionTitle`. 16 px below it on a phone, 24 px on larger screens.
- Between cards: 12 px on a phone, 16 px from a tablet up.
- Inside a card: 12 to 20 px. Inside a large box: 20 to 32 px.
- Width: `max-w-7xl` with 16 px at the sides. Text to read: `max-w-4xl`.

## Shape
- Cards: `card` (white, thin grey line, 16 px corners, no shadow). Hover makes the line darker; nothing jumps.
- Buttons: `mainButton` (one per choice) and `plainButton`. 12 px corners.
- Small labels: fully round.
- Shadows only for things that float above the page: menus, pop-ups, messages.

## Letters
- Plus Jakarta Sans. Page title 30 to 36 px, title of a part 24 to 30 px, text 16 px, details 14 px, never under 12 px except small labels.

## Cards
- Product: square picture, labels top left, two lines of name, price and a round yellow plus. Cards in one row have the same height.
- Category: square picture with a colour behind it, name below on white.
- Offer: picture with a dark fade behind white text.

## Prices
- Prices include VAT. Totals show "Including €… VAT (…%)" in small grey text below the total. VAT is never a line that adds up.

## Movement
- Only colour changes and small, short movements. Everything stands still for people who asked for less movement.

# Lantern Street

A night market tycoon in a single static web page. Eight empty plots, $500
and a street that wakes at dusk: build food stalls, set their prices, hire
hands, keep the ingredient store full and the queues moving — rent and
wages land every midnight. Reach a net worth of $3,000 to become a Market
Legend; end a night in the red and the street is gone.

## Play

Open `game/index.html` in a desktop browser (no build step, no network), or
serve the folder with the bundled dev server:

```
node serve.ts          # then open http://localhost:8080
node main.ts           # builds the make.fun dossier into /output
```

- **Click an empty plot**, then a stall card, to build: Noodle Stall,
  Bubble Tea Cart, Skewer Grill, Dessert House, Toy & Gift Shop — each
  with its build cost and base price on the card.
- **Click a stall** to set its price and upgrade it. Demand bends with
  price: bargains pack the queue and starve the margin, rip-offs empty
  the street. Levels serve faster and draw bigger crowds.
- **Staff tab**: hire and let go hands ($25 a night each), buy ingredient
  packs, or switch on auto-buy. A stall with no hand — or a food stall
  with no ingredients — does not trade.
- **Ledger tab**: tonight's sales, costs and crowd, live.
- Every midnight the **Night Report** lands: sales, ingredients, wages,
  rent, and the net. Rain, festivals, heat waves and weekend rushes bend
  each night's footfall — and a heat wave bends tastes, too.

## How it is put together

Plain ES modules under `game/src/`, one job each:

- `config.js` — the whole economy: stalls, prices, wages, rent, events.
- `state.js` — the market object: plots, staff roster, books, street geometry.
- `customers.js` — the crowd: choosing stalls, queueing, paying, judging.
- `economy.js` — the night cycle, the midnight report, every purchase.
- `render.js` — all canvas drawing: lanterns, booths, crowd, coin floats.
- `ui.js` — the DOM around the street: info strip, tabs, title, report.
- `input.js` — plot selection and the keyboard clock.
- `shots.js` — the staged scenes behind the screenshots in `screenshots/`.
- `main.js` — boot and the frame loop.

MIT licensed — see `LICENSE`.

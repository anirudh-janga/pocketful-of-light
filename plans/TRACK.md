# The track, close up

*Begun: the new track has a bed of stones. All plans: [README.md](README.md). Pictures: [references](../references/README.md#track).*

**The wish, from the owner.** Add depth to the train tracks themselves, from
pictures of real ones.

You walk beside the line, wait on platforms next to it and photograph from the ground.

## How it is today

Look at `track` in the catalogue, with its detail held at 4. It was drawn again for the demo.

- **Better than before:** sleepers lie in the bed and do not float. There are loose stones close by, four different lengths, a polished top on the rail, and a plate and bolts on each sleeper.
- **Rails have straight sides,** all one grey, with no rust and no joints.
- **The stones** are small balls, thinly spread, over a smooth bed of one colour.
- **The edge is a line.** Grass stops and grey begins.
- **Bridges** carry the same track, without timbers or guard rails. They curve with the line.

## What real track looks like

| Part | Details to draw | Picture |
|---|---|---|
| Stones | Sharp, many greys with some brown and green. They fill the gaps up to the top of the sleepers, then slope away at the sides | [stones](../references/track/stones-and-timber.jpg), [bank](../references/track/laying-track.jpg) |
| Sleepers | Sunk in the stones so only the top shows. Weathered grey-brown, split along the grain, no two quite alike | [chairs](../references/track/chairs-and-keys.jpg) |
| Rail | A waist between head and foot. Rusty sides, one bright polished line along the top | [joint](../references/track/rail-joint.jpg) |
| Fastenings | A cast iron chair with bolts on every sleeper, or a flat plate with spikes | [chairs](../references/track/chairs-and-keys.jpg), [plates](../references/track/sleepers-on-stone.jpg) |
| Joints | A small gap, and a plate with four square nuts, at regular distances | [joint](../references/track/rail-joint.jpg) |
| Edges | Ragged: plants creeping in, old sleepers and plates left lying | [woods](../references/track/track-through-woods.jpg), [plates](../references/track/old-fishplates.jpg) |
| Bridges | Long timbers, and a second pair of guard rails inside the running rails | [viaduct](../references/track/viaduct-deck.jpg), [truss](../references/track/girder-bridge.jpg) |
| Extras | Buffer stops and small ground signals near stations | [timber](../references/track/buffer-stop-timber.jpg), [rail](../references/track/buffer-stop-rail.jpg), [signal](../references/track/ground-signal.jpg) |

## The stories

- [ ] **1. A bed of stones.** *I want the line to sit in the ground.*
  - Stones have height, their own shapes and mixed colours near you, and become a quiet pattern further off with no visible change.
  - Many more of them, sharp and not round, up to the top of the sleepers. Nothing floats, on level ground, banks and bridges.
  - The sides slope, and grass and flowers creep in unevenly.
- [ ] **2. Rails and what holds them.** *I want to kneel down and find it is all there.*
  - Rail with a waist, rusty sides and a bright top that catches the low sun.
  - Chairs or plates on every sleeper, and a bolted joint at regular distances.
  - Sleepers differ in colour, wear and grain. A few are newer.
- [ ] **3. Each place's own line.** *I want the track to belong where it is.*
  - Snow between the rails in Snowbell, sand blown over it in Saltwhistle, red leaves in Coppermill, petals in Edelbrook, neat brick edging in Port Marigold.
  - Buffer stops, a ground signal, a stack of spare sleepers and a boarded crossing where a lane meets the line.
  - It is part of each place's description on the map, never a place named in the engine. The first four come with their places; Firnmere can have the crossing, the buffer stop and winter snow now.

**Done when:** pictures from standing and kneeling height, by day, at sunset
and at night, hold up beside the photographs; wheels still sit on the rails;
nothing is higher than the wheels can clear; and the frame rate is no worse
from the train. Real sizes (rail height, sleeper size and spacing, rail length,
depth of stone) are looked up and cited in `test/standards.ts` first,
with a check that measures ours against them.

**How.** A piece of track is a thing, `src/things/track.ts`, two units long and laid end to end. All pieces share four sets of
shapes, and only near ones have stones. Ragged edges need the ground and the grass to know about the line, so they are done in
`src/map/colours.ts` and `src/style/grass.ts`.

**Order.** It does not wait for [RAILWAY.md](RAILWAY.md), as the track is laid along whatever line it is given.

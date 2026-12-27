# A room in every carriage

*Planned, not started. All plans: [README.md](README.md). The five rooms there are now: [INTERIORS.md](INTERIORS.md). The trains outside: [TRAINS.md](TRAINS.md).*

**The wish, from the owner.** Every carriage has its own interior, not just one on each train.

You will be able to get on at one end of a train, walk through it to the other,
and find something worth a picture in every carriage.

## Why there is only one today

It was a shortcut. A room is furnished by hand, so one was made for each train to
begin with, and pressing **Inside** always takes you to that one. Three of the
five are also only part of their carriage. Nothing in the way the game works
prevents more: it already draws a room only while you are in it.

## Every carriage

Thirteen carriages have walls and a roof. "Part" means a room exists, but fills
only some of the carriage. Lengths are in game units; one is about 3 metres.

### Lakeside Express: a grand day out

Crimson, gold and polished wood. Open gangways join all five.

| Carriage | Today | Its room | Only here |
|---|---|---|---|
| 1. First coach | None | **Compartments and corridor.** Three small rooms with sliding doors, and a corridor of windows on the lake side | Leather window straps, framed views of the island's towns, a travelling rug and a half-finished game of chess |
| 2. Second coach | None | **Parlour.** Big swivelling armchairs, each by its own window | Chairs that turn, stained glass at the top of the windows, a wall of pressed flowers |
| 3. Dining car | **Whole** (4.3 of 4.4) | Tables laid for dinner, as now | Add the **kitchen** behind its small windows: copper pans, a range, pies cooling |
| 4. Third coach | None | **Reading room.** Shelves with rails, green lamps, a map table | A large map of the island, a globe, picture books left open |
| 5. Observation car | None | **Sofas facing the glass end** | A door to the **brass balcony**, where you can stand outside over the rails |

The three coaches look the same from outside today. Each gets its own name board
and curtains, so you can tell which is which from the platform.

### Meadow Local: a village on wheels

Small, golden and homely. You step from one to the next across open balconies.

| Carriage | Today | Its room | Only here |
|---|---|---|---|
| 1. Luggage carriage | None | **Parcels and baggage.** Slatted shelves, a parcel desk, scales | Baskets of homing pigeons, a bicycle, a cello case, a dog asleep in the dog box |
| 2. Carriage | Part (1.75 of 3.95) | The blue compartment, as now, with **a second one** beside it | The second is third class: scrubbed wooden benches, a jar of wild flowers, knitting |
| 3. Milk van | None | **Churns and cheeses.** Light falls in stripes through the slatted sides | Brass-labelled churns, rounds of cheese, butter in leaves, a cat |

### Mountain Goods: the working train

| Carriage | Today | Its room | Only here |
|---|---|---|---|
| Guard's van | **Whole** (3.3 of 3.5) | Stove, bunk and desk, as now | Add the **rear platform**, to stand on and look back down the line |

The five loaded wagons have no rooms. See the questions below.

### Tea Garden Railcar: windows all round

| Carriage | Today | Its room | Only here |
|---|---|---|---|
| Railcar | Part (3.7 of 6.75) | The front saloon, as now, then **a middle lobby and a rear saloon** | Lobby: ski and basket racks, a folding tea counter. Rear saloon: the second driver's desk, looking back at where you have been |

Its trailer of tea chests is open, with no room.

### Moonlight Sleeper: for the night

Midnight blue, brass and inlaid wood. Gangways join all three.

| Carriage | Today | Its room | Only here |
|---|---|---|---|
| 1. Sleeping car | Part (2.3 of 4.7) | The compartment, as now, with **the corridor and a second compartment** | The second has both beds down and the blind up for stargazing. In the corridor: folding seats, a bell board, slippers outside doors |
| 2. Saloon | None | **Night lounge.** Velvet chairs, small lamps, a bar of cut glass | Moulded glass panels of grapes, a piano with its lid up, cocoa on a tray |
| 3. Last car | None | **Stargazer's suite.** One large room with a desk and a deep window seat | A brass telescope, star charts, a skylight, the moon-shaped tail sign glowing outside the end window |

**In total:** eight carriages with no room yet, three to be completed, and two to be added to.

## True for every room

- It matches its carriage: windows and doors are where they are outside, and it fills the whole length.
- It is modelled on photographs of a real one, kept or linked in [references](../references/README.md#interiors).
- It shares no wood, cloth, light or main piece of furniture with any other room. Rooms on one train do share a family feeling: its colours, its brass, its lettering.
- At least three things in it move with the train, and at least five are worth a picture from half a metre away.
- Something shows that somebody was just here: a warm cup, an open book. Never a person.
- It is clear by day, by night and in a tunnel, with a soft strip of light, and never burnt out.

## The stories

One story is one pull request.

- [ ] **1. The right room, wherever you step in.** *When I turn into a carriage I want to be in that one.*
  - Each carriage names its own room. Until it has one, you are taken to the nearest that does, as now.
  - Turning or zooming into a carriage, or climbing aboard by its door, puts you in that carriage, where you came in.
  - The compartment, the railcar and the sleeping car get their full length: walls, floor and windows. Stories 4 to 6 furnish the added parts.
  - Each room is a file of its own, by train. `inside.js` only shows them.
  - *Checks:* for every carriage, window and door positions inside and outside agree to within 5 cm on the real thing. The five rooms of today look the same where they have not been changed.
- [ ] **2. Walk through the train.** *I want to stroll from one end to the other.*
  - Doors slide open as you come near, and close behind you. Gangways sway a little on curves, and you hear the wind and the rails there.
  - On the Meadow Local you cross in the open air, between the balconies.
  - The next carriage can be seen through the glass of its door. No more than two rooms are drawn at once.
  - Nobody gets stuck: a check walks every train from end to end and back, standing and moving, straight and on curves.
- [ ] **3. Lakeside Express.** Its three coaches, the observation car with its balcony, and the kitchen.
- [ ] **4. Meadow Local.** The luggage carriage, the second compartment and the milk van.
- [ ] **5. Moonlight Sleeper.** The corridor and second compartment, the night lounge, and the stargazer's suite.
- [ ] **6. Railcar and guard's van.** The lobby, the rear saloon and the rear platform.
- [ ] **7. Worth photographing.** *I want a reason to visit every carriage.*
  - Every room is a page in the journal, and each train has a new moment, such as the moon through the telescope window, or steam seen from the brass balcony.
  - Pictures name the carriage: "Reading room, Lakeside Express".
  - Views through the windows are as sharp and complete as those outside.

*Stories 3 to 6 are each done when* everything in their rows is there, every line of
"True for every room" holds, and pictures by day, at sunset, at night and in a
tunnel have been looked at, from standing height and from half a metre away.

## How it will be built

- **Shared parts, different rooms.** Chairs, lamps, shelves, curtains and doors come from a small library that is told size, shape and cloth. A room lists what stands where. That is how eight more can be made without copying.
- **One truth for each carriage.** Length, windows and doors are written once, and both the outside and the inside are drawn from it.
- **Balconies are outdoors.** The weather, the wind and the whole landscape are there, with a rail you cannot walk through.
- **Speed.** A room is made the first time you go in. The two nearest are kept; the rest are let go.

## What to study first

Look at pictures before drawing, and write down what makes each one itself.

| For | Real thing | Where |
|---|---|---|
| Parlour, observation car | Pere Marquette parlor car No. 25, about 1900; an observation parlor, about 1905 | Already in [references](../references/README.md#interiors) |
| Sleeping corridor and suite | Wagons-Lits sleeping car No. 3792, with a measured drawing | Already in references |
| Night lounge | Glass panels René Lalique made for the *Côte d'Azur* Pullman cars of 1929: figures with grapes | [Musée Lalique](https://www.musee-lalique.com/en/exhibit-month/life-size-model-of-the-cote-dazur-pullman-express/) |
| Milk van | Metropolitan Railway milk van No. 3, 1896, with sides open to the air to keep the milk cool | [London Transport Museum](https://ltmuseum.co.uk/collections/collections-online/vehicles/item/1981-540) |
| Luggage carriage | Great Western full brake No. 933, which had boxes for dogs at one end | [Didcot Railway Centre](https://didcotrailwaycentre.org.uk/article.php/135/no-933-dean-full-brake) |
| Compartments, reading room, kitchen, railcar | Still to be found | |

Draw our own designs. The glass panels in the lounge are inspired by the real
ones, not copies of them.

## Questions for the owner

1. **The engines.** Would you like to stand in the cabs too: fire, gauges and levers? Four engines have one. It would be an eighth story.
2. **The open wagons.** Should you be able to ride on the hay wagon, or among the tea chests? It would be a cheerful place for pictures.

## When

After the railway joins the towns ([RAILWAY.md](RAILWAY.md)): journeys are longer
then, so there is time to explore. It does not depend on it, and can come sooner.

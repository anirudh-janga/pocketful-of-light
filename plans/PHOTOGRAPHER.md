# The photographer

*The current direction. All plans: [README.md](README.md). What there is today: [DEMO.md](DEMO.md). Places: [ISLAND.md](ISLAND.md). Trains: [TRAINS.md](TRAINS.md).*

This is an open world game. You are a photographer on holiday on the island, seeing it through your own
eyes. Ride any train, sit in it or walk about in it, get down at any station,
wander through the meadows and along the lanes to anybody's door, take a boat
out, and photograph whatever you find. When you have seen enough, wait for the
next train.

**What stays.** You can also look at the train you ride from outside. Today that is from
beside it and from above. Views from ahead, by the line, and of trains and boats you are not on, come back with story 2.

**What stays true.** The hand-drawn look, no people, no timers, no scores, no
way to fail. You never see your own feet, but the world knows you are there.

## A day out

*The aim. Boats, the map and the journal are not in the new game yet.*

1. Wait on the platform for a train, or pick one on the map. Watch from outside or go in.
2. Walk along the carriage, sit by a window, take a picture of the lake.
3. Get down at the station. Follow a lane, or cut across the meadow.
4. Photograph a fox, a doorstep, a boat. The journal quietly fills in.
5. Row out on the water for the view back to the shore.
6. Climb aboard the next train, or walk over the hills to another town.

## Measured against the real world

One unit is about 3 metres.

| Thing | In the game | Real |
|---|---|---|
| Eye height | 0.55 units, 1.65 m | About the eyes of a grown person. Not yet checked against a source |
| Walking | 0.95 units a second, 2.9 m/s | About 1.4 m/s ([walking pace](https://en.wikipedia.org/wiki/Preferred_walking_speed)). Twice as quick, so a meadow is not a chore |
| Hurrying (Shift) | 2.3 units a second, 6.8 m/s | For crossing the whole valley |
| Steepest ground you can climb | About 49 degrees | Steeper turns you gently aside |
| The train | 2.6 units a second, 28 km/h | A slow mountain train |
| It waits at the station | 24 seconds | Long enough to reach the door |

The numbers are at the top of `src/player/walk.ts` and `src/world/timetable.ts`.

## Controls

As they are now. What they will become is in [DESKTOP.md](DESKTOP.md).

| Doing | Touch | Mouse and keyboard |
|---|---|---|
| Walk | Hold the lower left of the screen and slide | WASD or up and down arrows; Shift hurries |
| Look round | Drag | Click once, then move the mouse; Esc lets go. Or drag, or the left and right arrows |
| Come closer | Pinch | Wheel, or + and - |
| Get on, get off | The button, which appears when you can | E, or the button |
| Look from outside | The button, on board | V |
| Take a picture | The round red button | Space, or click while the mouse looks round |

## The stories

### Built

- [x] **1. On foot.** *I want to get down from the train and walk.*
  - One button gets you on or off while the train waits. On foot you go anywhere dry, over bridges and platforms, and slide round what is in the way.
  - Grass and flowers lean out of your way and slowly stand up again behind you.
  - You never fall in the water, walk through a house or tree, or get hurt by a train.
  - *Checks:* `test/world.ts` walks from the platform to every farmhouse and viewpoint, by the same steps you take.
  - *Still to come:* being told when the next train is due, and letting the wait pass.

### To build

- [ ] **2. On board.** *I want to look closely at the train, inside and out.*
  - Walk about in every carriage: [INTERIORS.md](INTERIORS.md) and [CARRIAGES.md](CARRIAGES.md).
  - More views from outside: from ahead, and from beside the line as the train comes past.
- [ ] **3. Take a boat.** *I want to see the island from the water.*
  - A rowing boat waits on every stretch of open water big enough to row on. Row it anywhere and step ashore wherever there is dry ground.
  - Steamers, sailing boats and fishing boats take you along on their rounds and bring you back to where you got on.
  - Boats have views from outside too: alongside and from above. Where a lake is frozen, you walk on it.
  - *Checks:* each boat is reached on foot, and rowed for a while without touching land. The ride is smooth, as `test/ride.ts` measures it for the train.
  - The first is on Firnmere's lake ([VALLEY.md](VALLEY.md) story 5).
- [ ] **4. Wildlife, close up.** *I want to photograph animals well.*
  - **Looks.** Each animal is set beside photographs of the real one and gets the details in the table below. It must hold up when it fills the frame.
  - **Steps and wings** come first, in [DETAILS.md](DETAILS.md) stories 1 and 2.
  - **Small and cute.** They stay rounded storybook animals. Correct markings, gentle shapes.
  - **They notice you.** Cow and fox already look at you when you come near. Stroll and they look up and stay; hurry and they hop, trot or fly off, then come back when you are still. Farm animals and cats are never frightened, and may come nearer.
  - **They are caught doing things.** Every kind has at least three: grazing, washing, drinking, sleeping, playing, looking straight at you.
  - **The picture knows.** The album says what the animal was doing, and the journal has a page of them. At least one new moment for a rare one.
  - **Nothing jumps.** Changing from one thing to another is smooth, and nobody walks through water, walls or each other.
  - *Checks:* each kind really does all its things within a few minutes; a stroll past leaves it there and a run does not; it comes back; the existing rule that nobody stands in the wrong place still holds. Close portraits of every kind looked at.
  - *How:* each animal is a thing of its own in `src/things/`, let in through the gate when it is right. Habits they share, such as wandering, noticing and flying, go in `src/abilities/`.

  | Animal | Details to get right |
  |---|---|
  | Fox | Black stockings, white bib and tail tip, dark backs to the ears, narrow muzzle, whiskers |
  | Deer and fawn | Pale rump, black nose, big ears, slim legs with dark hooves, spots only on the fawn |
  | Rabbit | Long ears lined pink, white underside to the tail, big hind feet, twitching nose |
  | Squirrel | Ear tufts, tail arched over the back, small hands holding a nut |
  | Hedgehog | Separate spines with pale tips, soft furry face, long wet nose, claws |
  | Marmot | Upright on watch, dark face, orange front teeth, black-tipped tail |
  | Swan and cygnets | Orange bill with a black knob and mask, folded wing feathers, grey young |
  | Ducks | A drake with a green head and white ring, a streaked brown mother, a blue wing patch |
  | Songbirds | Three real kinds told apart by markings, thin legs and claws, folded wing bars |
  | Eagle | Spread wing-tip feathers, golden nape, hooked bill |
  | Cow, sheep, goat | Hooves, nostrils, ear tags or bells, udder; curled horns and beard on the goat |
  | Cat, hen and chicks | Whiskers and striped coat; comb, wattles, scaly legs and layered feathers |
  | Butterflies | Patterned wings of real kinds, resting on flowers with wings shut |
  | One place only | Dolphin, stork, beaver, donkey, seal, puffin, reindeer and the snow bear with her cubs, to the same standard |

  Pictures to draw from are in [references](../references/README.md#wildlife) for the fox, deer, rabbit, squirrel, hedgehog, marmot, swan, robin, ibex and eagle. Find the rest the same way. iNaturalist's public API gives research-grade photographs marked CC0. Wikimedia Commons asked us to slow down, so go gently and stop when it refuses. Mind the kind: one swan there is a mute swan, ours, and the others are whoopers with yellow bills.
- [ ] **5. The camera.** *I want a simple camera of my own.*
  - One button lifts the camera and the edges of its viewfinder come into view. Lower it the same way.
  - It focuses by itself on what is in the middle, with a small frame that settles on it. Tap to choose something else.
  - A quiet line of text says what it is looking at: "Fox, washing".
  - Pinch to zoom. The button takes the picture. The picture is what was in the frame.
  - It works from everywhere: on foot, in a train, on a boat, and from the views outside.
  - The finer controls of the first game (height, tilt, soft background, frame shapes, *Hold the moment*) come back, tucked behind one button.
  - No battery, film to run out, score or grade.
  - *Checks:* the name shown matches what the album records (it already keeps what was in the picture); the subject is in focus in the saved picture; every button is at least 44 px and clear of the thumb stick on a phone.
- [ ] **6. Homes and lanes, close up.** *I want to reach a home and find it lived in.*
  - Every kind of home has a doorstep worth a picture: boots, a watering can, a sleeping cat, bread cooling, firewood, washing on a line.
  - These belong to their place: nets in Port Marigold, clogs in Windmere, snow shovels in Snowbell.
  - Benches to sit on, facing something. Signposts at crossings that name real places and point the right way.
  - Through a lit window you can make out a room.
  - Nothing looks unfinished from an arm's length away: door handles, window bars, roof edges, the backs of houses.
  - *Checks:* no doorstep blocks its door; every signpost points where it says; every bench can be reached. Each design photographed from arm's length on all four sides.
- [ ] **7. The whole island.** *I want to explore every part.*
  - One map with every place on it ([ISLAND.md](ISLAND.md)), joined by its railway ([RAILWAY.md](RAILWAY.md)), and played right across on foot, by train and by boat.

## Perhaps later

Not promised, and not to be started without asking: lenses and film, a
bicycle, weather that changes by itself, an exhibition of your own pictures in a
station waiting room.

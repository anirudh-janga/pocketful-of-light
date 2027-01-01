// Things that once looked wrong, or easily could, and what keeps them from doing so.
// Each one can be watched by itself in the catalogue at `watch`, under the group
// "Oddities". When you see a new one, write it down here first, then mend it.
export interface Oddity {
  id: string;
  name: string;
  /** what a player would notice */
  seen: string;
  why: string;
  cure: string;
  /** the code that does it */
  where: readonly string[];
  /** the check that would catch it coming back, or null if only eyes can */
  check: string | null;
  mended: boolean;
}

export const ODDITIES: readonly Oddity[] = [
  {
    id: 'swap', name: 'Things change shape as you come near', mended: true,
    seen: 'A tree or a house turns into another one in front of you.',
    why: 'A rough shape was taken away and a finer one put in its place.',
    cure: 'Finer detail grows out of the rough shape and nothing is taken away. How much there is goes only by how large it looks.',
    where: ['src/core/shape.ts', 'src/style/surfaces.ts', 'src/draw/crowd.ts', 'src/detail/sizer.ts'], check: 'test/shapes.ts',
  },
  {
    id: 'dice', name: 'Fine detail moves the rough parts', mended: true,
    seen: 'Boughs or windows jump sideways when finer ones arrive.',
    why: 'Fine parts took numbers from the same dice as the rough parts, so every later number moved on.',
    cure: 'Each level of detail throws numbers of its own, and then puts the dice back as they were.', where: ['src/lib/dice.ts',
      'src/core/shape.ts'], check: 'test/shapes.ts',
  },
  {
    id: 'late', name: 'Detail arrives late, all at once', mended: true,
    seen: 'You walk up to a plain wall, and its boards appear in one blink.',
    why: 'The shape was still being made when you got there.',
    cure: 'Shapes are asked for before they are needed, the nearest first, and grow in from nothing even if they come late.',
    where: ['src/detail/store.ts', 'src/draw/crowd.ts'], check: null,
  },
  {
    id: 'grass', name: 'Grass shivers as you walk or turn', mended: true,
    seen: 'Blades jump, thin out or change length when you move.',
    why: 'Which blades were drawn went by squares of ground, and by which way you looked.',
    cure: 'Each blade keeps its own spot, and grows in or shrinks away by its own distance from you.',
    where: ['src/style/grass.ts', 'src/style/shaders/grass.ts'], check: 'check/demo.cjs',
  },
  {
    id: 'flowers', name: 'Flowers wink in and out', mended: true,
    seen: 'Clumps of flowers appear a little way ahead of you.',
    why: 'They were left out below a certain size.',
    cure: 'They rise out of the grass as they come near.', where: ['src/draw/crowd.ts'], check: null,
  },
  {
    id: 'shadows', name: 'The edges of shadows crawl', mended: true,
    seen: 'The edge of a shadow boils as you walk past, or is cut in ledges like a stair.',
    why: 'The picture of the shadows slid along with you, by less than one of its dots. And each edge was drawn sharp, dot by dot.',
    cure: 'It moves in whole dots, and never goes by which way you look. Each spot asks five by five dots, and the edge stays as soft as they say.',
    where: ['src/style/sky.ts', 'src/style/light.ts'], check: 'check/catalogue.cjs',
  },
  {
    id: 'hearts', name: 'Green blobs in winter trees', mended: true,
    seen: 'In winter smooth green balls with caps of snow hang in the maples, among a few last tufts of green leaves.',
    why: 'A crown is filled out from inside by round shapes, so that it is not thin in summer. The leaves fell, but nobody told the shapes behind them.',
    cure: 'They are "leafy": they go gold and shrink away as the leaves fall. All the leaves come down, and twigs are left.',
    where: ['src/things/trees.ts', 'src/style/surfaces.ts'], check: 'test/year.ts',
  },
  {
    id: 'patches', name: 'Square patches on the cows', mended: true,
    seen: 'A red and white cow wears a brown rectangle, as if a cloth were laid on its back.',
    why: 'A shape is made of flat pieces, and each piece had one colour. The edges of the pieces showed.',
    cure: 'Each corner of a "pied" shape knows how far inside a patch it is. The edge is found between them for every dot, and made to wander.',
    where: ['src/things/cow.ts', 'src/style/paint.ts', 'src/style/surfaces.ts'], check: null,
  },
  {
    id: 'sundial', name: 'Shadows stutter as the sun moves', mended: true,
    seen: 'You stand still, and the edge of a shadow on the grass jumps about instead of gliding.',
    why: 'The picture of the shadows is made of dots, laid out from the middle of the valley. As the sun moved they turned about that far spot, and '
      + 'near you they slipped by up to half a dot in every frame.',
    cure: 'The dots are laid out from a spot close to you, and the sun turns them about that.', where: ['src/style/steady.ts', 'src/style/sky.ts'],
    check: 'test/style.ts',
  },
  {
    id: 'loose', name: 'Shadows come loose from what throws them', mended: true,
    seen: 'A bright gap lies between a thing and its shadow, and the edge of the shadow has teeth like a saw.',
    why: 'Shadows began half a metre behind what throws them, to keep speckles off. And each spot looked at only five dots of the picture of the shadows.',
    cure: 'They begin a few centimetres behind. Each spot looks at twelve dots, and the soft edge that gives is drawn clear again.',
    where: ['src/style/sky.ts', 'src/style/light.ts'], check: 'test/style.ts',
  },
  {
    id: 'halo', name: 'A dark glow round things', mended: true,
    seen: 'Flowers, trees and animals have a dirty, jagged rim round them, as if something dark shone from behind.',
    why: 'A pencil line was drawn on both sides of an edge: on the thing, and again on whatever stood behind it. On a phone that made it three dots wide.',
    cure: 'A line is only ever drawn on the thing itself, in a darker shade of its own colour, and it runs unbroken where the thing stands in grass.',
    where: ['src/style/shaders/finish.ts'], check: 'check/catalogue.cjs',
  },
  {
    id: 'thin', name: 'Small things have no shadow', mended: true,
    seen: 'A lamp stands without the shadow of its post, a cow without that of its ears, and a hare or a flower with none at all.',
    why: 'The picture of the shadows had 10 cm to a dot, and its soft edge rubbed out whatever is only a dot or two wide.',
    cure: 'A second, finer picture holds the ground near you, 2 cm to a dot. It goes over into the wide one little by little.',
    where: ['src/style/sky.ts', 'src/style/light.ts', 'src/draw/crowd.ts'], check: 'check/catalogue.cjs',
  },
  {
    id: 'curtain', name: 'The village is missing when the game begins', mended: true,
    seen: 'The first view is empty meadow, and a moment later all the houses are there.',
    why: 'Shapes are taken in three to a frame, so that nothing stutters. The game waited for them to be made, but not to be taken in.',
    cure: 'Before the curtain goes up, all of them are taken in at once.',
    where: ['src/draw/view.ts', 'src/draw/crowd.ts'], check: 'check/demo.cjs',
  },
  {
    id: 'grain', name: 'Fine marks shimmer far away', mended: true,
    seen: 'Shingles, boards or gravel sparkle in the distance.',
    why: 'The pattern is finer than one dot of the screen.',
    cure: 'Marks fade out before they get that small.', where: ['src/style/shaders/wind.ts', 'src/style/surfaces.ts'], check: null,
  },
  {
    id: 'feet', name: 'Animals glide', mended: true,
    seen: 'Legs move, but the feet slide over the ground.',
    why: 'Legs were moved by the clock.',
    cure: 'Legs go by how far the animal has walked, and a foot that is down stays where it is.',
    where: ['src/abilities/legs.ts', 'src/abilities/roam.ts'], check: 'test/animals.ts',
  },
  {
    id: 'flat', name: 'Light with no shape to it', mended: true,
    seen: 'A bridge or a wall is one even colour, as if cut from paper.',
    why: 'The shaded side got as much light as the sunny side.',
    cure: 'The sky lights the shade from above, and it is darker near the ground.', where: ['src/style/light.ts', 'src/style/surfaces.ts'], check: null,
  },
  {
    id: 'lamps', name: 'Lamps glow like blobs', mended: true,
    seen: 'At night a window is a patch of white, with nothing in it.',
    why: 'The lamplight was brighter than the picture could hold.',
    cure: 'Lamps are soft, and only a little of their light spreads.', where: ['src/style/painter.ts', 'src/style/surfaces.ts'], check: null,
  },
  {
    id: 'ride', name: 'The train ride jerks', mended: true,
    seen: 'On a curve the view from the train turns in little jerks, and from outside the camera jumps.',
    why: 'The line is kept as spots, and the train went straight from one to the next, turning all at once at each.',
    cure: 'A smooth curve is drawn through the spots, so place, heading and slope all change little by little.',
    where: ['src/map/railway.ts'], check: 'test/ride.ts',
  },
  {
    id: 'bridge', name: 'A straight bridge under a curved line', mended: true,
    seen: 'The track runs in a curve over a bridge that is straight, and nearly leaves it at the ends.',
    why: 'Every bridge was one straight shape, laid at the middle of the crossing.',
    cure: 'A shape can be bent. Each bridge, and the floor you walk on, curves as much as the line it carries.',
    where: ['src/things/bridges.ts', 'src/core/shape.ts', 'src/lib/matrix.ts'], check: 'test/world.ts',
  },
  {
    id: 'water', name: 'Water in the wrong place', mended: true,
    seen: 'Land in the lake, a stream that runs uphill, or a bridge under water.',
    why: 'Land, water and railway were each laid without asking the others.',
    cure: 'They are laid in one order, each reading the ones before it.', where: ['src/map/land.ts', 'src/map/streams.ts', 'src/map/railway.ts'],
    check: 'test/map.ts',
  },
  {
    id: 'mirror', name: 'The lake breaks into specks far off', mended: true,
    seen: 'What the lake mirrors is torn into dark and pale specks at the far shore, and lies as thickly on the water at your feet.',
    why: 'Far ripples are smaller than a dot of the screen, and each dot picked one of them by chance. They moved things aside as much as up and down.',
    cure: 'Ripples too small to draw make soft upright streaks instead. You see into near water, and far water mirrors more.',
    where: ['src/style/shaders/water.ts'], check: 'check/water.cjs',
  },
  {
    id: 'foam', name: 'White sheets along the shore', mended: true,
    seen: 'Stand by the lake, and flat white shapes as wide as a door lie on the edge of the water. A few more float off it, like planks.',
    why: 'All water less than half a metre deep was foam, cut out in large round pieces.',
    cure: 'Shallow water is clear, with the sand and the stones of the bed under it. Foam is a thin broken line where small waves lap.',
    where: ['src/style/shaders/water.ts'], check: 'check/water.cjs',
  },
  {
    id: 'brook', name: 'White cut-outs on the streams', mended: true,
    seen: 'Flat white shapes with hard edges slide down the streams, all at one speed. Where it is steep they break up into flickering stripes.',
    why: 'Foam was cut out with a hard edge. Its speed changed from spot to spot, so the pattern was pulled out further with every minute, until it was '
      + 'finer than a dot.',
    cure: 'White water stays in its place and swells, and only thin soft glints travel. The water is clear, and thins out over its stones.',
    where: ['src/style/shaders/water.ts', 'src/style/water.ts', 'src/draw/water.ts'], check: 'check/water.cjs',
  },
  {
    id: 'blades', name: 'Black grass at your feet', mended: true,
    seen: 'Look down, and some of the blades around your feet are black.',
    why: 'Blades turn to face you, but not those right below you. The backs of those were lit as if they faced into the ground.',
    cure: 'Both sides of a blade are lit from above.', where: ['src/style/grass.ts'], check: 'check/style.cjs',
  },
  {
    id: 'paving', name: 'Grass through the platform', mended: true,
    seen: 'Grass and flowers come up between the stones of the station platform, and through the ends of footbridges.',
    why: 'You could walk on those floors, but the land was never told that they were there.',
    cure: 'A floor that lies on the ground is told to the land, and nothing grows within it.',
    where: ['src/world/site.ts', 'src/map/colours.ts', 'src/things/ground.ts'], check: 'test/world.ts',
  },
  {
    id: 'bare', name: 'Bare green between the blades', mended: true,
    seen: 'Look down at your feet, or at the edge of a lane, and a few blades with their ends cut square stand on flat, bright green.',
    why: 'The ground had nothing on it, and the edge of a lane had fewer blades than the meadow.',
    cure: 'The ground under the blades lies in their shade. Blades are narrow at the root, and the edge of a lane is as thick as the meadow.',
    where: ['src/style/grass.ts', 'src/style/shaders/land.ts'], check: 'check/style.cjs',
  },
  {
    id: 'sprouting', name: 'Grass grows as you walk', mended: true,
    seen: 'Walk through a meadow and look a few steps ahead: new blades rise out of the ground.',
    why: 'Far grass has fewer blades. Each one that joined as you came near started with no height.',
    cure: 'A new blade is nearly as tall as the rest but thin as a hair, and thickens as you come.',
    where: ['src/style/shaders/grass.ts'], check: 'test/world.ts',
  },
  {
    id: 'crossing', name: 'Blades cut through each other', mended: true,
    seen: 'In the wind, blades that stand side by side swing through one another.',
    why: 'Each blade leaned its own way and swayed to its own beat.',
    cure: 'Neighbours lie the same way and sway as one, in ripples that run through the field. A few still touch, most of them at the root.',
    where: ['src/style/shaders/grass.ts'], check: null,
  },
  {
    id: 'hanging', name: 'Pieces that hang in the air', mended: true,
    seen: 'The steps of a carriage, a bell or a lamp float beside what they belong to, with nothing between.',
    why: 'Everything is drawn from small shapes, each put in its place by numbers. Nobody checked that they touch.',
    cure: 'Each thing is taken apart into its pieces, and every one has to touch another, down to the ground. What hung in the air has been given a '
      + 'bracket, a post or a strap, as on a real one.',
    where: ['src/things/train.ts', 'src/things/joinery.ts', 'src/things/station.ts', 'legacy/lib/house.js'], check: 'test/touching.ts',
  },
  {
    id: 'boxes', name: 'Green boxes among the flowers', mended: true,
    seen: 'The flowers on the station platform, and those under the windows, stand in plain green blocks with sharp corners.',
    why: 'A block stood in for all the leaves. That is enough from across the lane, but it was still there when you bent over it.',
    cure: 'A box is open, with soil in it, and its plants are leaves and blossom all through. In winter only the soil is left.',
    where: ['src/things/window-box.ts'], check: 'test/shapes.ts',
  },
  {
    id: 'pegs', name: 'A lawn like a board of pegs', mended: true,
    seen: 'Look down at a mown lawn on a phone: round pegs stand in rows where soft grass should be.',
    why: 'The thickness of a lawn was worked out as one upright blade to each square of a grid. On a phone too few real blades stood over it to hide that.',
    cure: 'The ground under a lawn is painted as cropped blades that lie every way, one over another, as in a photograph of one.',
    where: ['src/style/clippings.ts', 'src/style/shaders/turf.ts'], check: 'check/demo.cjs',
  },
  {
    id: 'flash', name: 'Leaves change colour in a flash', mended: true,
    seen: 'From the train, whole clumps of leaves turn lighter or darker at once as you go by.',
    why: 'Leaves are drawn on flat cards that face you. Each took its light from one spot, and asked the fine picture of the shadows, which comes '
      + 'along with you. And where two cards crossed, one came out before the other all at once.',
    cure: 'A card lies a little the way its crown faces, and is lit and shaded as a round piece of it. Leaves ask only the wide picture of the shadows.',
    where: ['src/style/surfaces.ts'], check: 'check/flash.cjs',
  },
  {
    id: 'judder', name: 'The lake trembles as you go past', mended: true,
    seen: 'From the train, what the lake mirrors shakes and flickers. At sunset, bright patches with hard edges slide over the water.',
    why: 'Ripples stay where they are on the water, and each tugged at what was mirrored behind it as you passed. '
      + 'And on a ride the reflection was drawn only in every second frame.',
    cure: 'The lake lies calm: ripples only soften what it mirrors, and the sun and the moon lie on it as soft streaks. It is drawn in every frame. '
      + 'On a phone, where it still rests, far things stay where they stood.',
    where: ['src/style/shaders/water.ts', 'src/draw/turns.ts', 'src/draw/crowd.ts', 'src/style/mirror.ts'], check: 'check/water.cjs',
  },
  {
    id: 'cuts', name: 'Leaves cut through one another', mended: true,
    seen: 'Close to a tree, one clump of leaves goes into the next along a straight line, right across its leaves.',
    why: 'Each clump is a picture on a flat card. Cards lie at a slant, so that none comes out before another all at once, and two that slant cross.',
    cure: 'Close by, each leaf on a card is as far from you all over as its middle is. So it lies whole over the next leaf, or whole under it.',
    where: ['src/style/surfaces.ts', 'src/style/boughs.ts', 'src/style/leaves.ts'], check: 'check/cuts.cjs',
  },
];

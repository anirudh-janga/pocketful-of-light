# Desktop first, on the web

*Partly built with [the demo](DEMO.md). All plans: [README.md](README.md). Controls today: [PHOTOGRAPHER.md](PHOTOGRAPHER.md#controls).*

**The decision, from the owner.** The game is for the web, and a desktop
computer comes first.

## What it means

- **Design, look and test on a desktop browser first,** at 1440 x 900, 1920 x 1080 and on a sharp 4K screen: Chrome, Edge, Safari and Firefox.
- **Mouse and keyboard are the main way to play.** Every action has a key, and the game tells you which.
- **Use the power a desktop has.** Finer grass, longer views, sharper shadows and more animals, chosen by what the computer can do.
- **Tablets and phones still work.** They come second: same game, touch controls, less drawn. Nothing that works there today is taken away.
- **It stays a web page.** Open a link and play. Nothing to install.

## How it is today

| Thing | Today |
|---|---|
| Walking | WASD or the arrows, Shift to hurry. By touch, hold the lower left of the screen and slide. No stick is drawn |
| Looking | Click once, then move the mouse; Esc gives it back. Dragging and the left and right arrows work too. By touch, drag |
| Other keys | E, Space, V, T, Y, B, M, + and -. E is always written on its button, the rest while the mouse looks round |
| Quality | Five steps in `src/draw/pace.ts`: how sharp, how much grass, how early details come. It starts from what the computer says it is, goes down if frames are slow, and up once |
| Saved pictures | 2560 dots on the long side, always at full quality |
| Browser checks | Run in a small window with no graphics chip, so they say nothing about real speed |

## The stories

- [ ] **1. Mouse and keyboard.** *I want it to feel natural at my desk.*
  - *Done:* click once and the mouse looks round without holding a button, on foot, on the train and from outside; a click then takes a picture, and Esc lets go. Dragging still works for those who like it better. It is in `src/player/gaze.ts`.
  - Keys: each button shows its key without needing the mouse on it. The keys of today stay. New ones are chosen as the camera, map and journal arrive.
  - By touch, a faint ring shows where the thumb went down. It is never seen on a desktop.
  - Everything can be reached and seen with the keyboard alone, and looking speed can be set.
  - *Checks:* a whole outing with the keyboard and mouse only (walk, photograph, get on, ride, get off), and the same with touch only.
- [ ] **2. Made for a large screen.** *I want to be in the valley, not looking at buttons.*
  - Buttons and text sit well at every size above. They fade away when you are walking or looking, and come back when the mouse moves to them.
  - A full screen button. The album, and later the map and journal, use the room they have.
  - Help and hints talk about the mouse and keys on a desktop, and about touch on a tablet.
- [ ] **3. As good as your computer can draw.** *I want it to look its best here.*
  - The steps are there. What is missing is a setting to choose for yourself, and proof that each step is right for the computers it is meant for.
  - The highest has denser and further grass, sharper shadows and reflections, a longer view before things get simpler, and the full sharpness of the screen.
  - Moving between levels is never seen as a jump.
  - Saved pictures can be 3840 pixels wide.
  - *Goal:* 60 frames a second on an ordinary laptop at a middle step, and on a strong one, such as an M5 Max, at the highest. Measured on real computers, with the results written here.
- [ ] **4. Every main browser.** *I want it to work whatever I use.*
  - Played through in Chrome, Edge, Safari and Firefox on a desktop, then once on an iPad and a phone.
  - What was tried, on which computer and how fast it ran is listed in this file.

## What cannot be checked from the cloud

The computers that build the game have no graphics chip. Speed, the feel of the
mouse and Safari itself need the owner, or anybody with a real computer, to try.

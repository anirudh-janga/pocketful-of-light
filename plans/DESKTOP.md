# Desktop first, on the web

*Planned, not started. All plans: [README.md](README.md). Controls today: [PHOTOGRAPHER.md](PHOTOGRAPHER.md#controls).*

**The decision, from the owner.** The game is for the web, and a desktop
computer comes first.

It was built for an iPad in Safari until now. That set how much is drawn, how
big the buttons are, and what the text says ("thumb stick", "pinch").

## What it means

- **Design, look and test on a desktop browser first,** at 1440 x 900, 1920 x 1080 and on a sharp 4K screen: Chrome, Edge, Safari and Firefox.
- **Mouse and keyboard are the main way to play.** Every action has a key, and the game tells you which.
- **Use the power a desktop has.** Finer grass, longer views, sharper shadows and more animals, chosen by what the computer can do.
- **Tablets and phones still work.** They come second: same game, touch controls, less drawn. Nothing that works there today is taken away.
- **It stays a web page.** Open a link and play. Nothing to install.

## How it is today

| Thing | Today |
|---|---|
| Walking | Arrow keys or WASD, Shift to hurry. The thumb stick is drawn for everybody |
| Looking | Hold the mouse button and drag |
| Sharpness | The picture on screen is at most about 1500 lines high, and starts at 1200 |
| Quality | One set of amounts for grass, shadows and distance, lowered if frames are slow. It is never raised for a strong computer |
| Saved pictures | 2560 pixels on the long side |
| Browser checks | Run in small windows with no graphics chip, so they say nothing about real speed |

## The stories

- [ ] **1. Mouse and keyboard.** *I want it to feel natural at my desk.*
  - On foot, click once and the mouse looks round without holding a button; Esc lets go. Dragging still works for those who like it better.
  - Keys: WASD or arrows to walk, Shift to hurry, E to do what the button offers, C for the camera, Space or click to take the picture, M map, J journal, number keys for the views. Each button shows its key.
  - The thumb stick is drawn only once a screen has been touched, and goes away when the mouse or keys are used.
  - Everything can be reached and seen with the keyboard alone, and looking speed can be set.
  - *Checks:* a whole outing with the keyboard and mouse only (ride, get down, walk, row, photograph, climb aboard), and the same with touch only.
- [ ] **2. Made for a large screen.** *I want to be in the valley, not looking at buttons.*
  - Buttons and text sit well at every size above. They fade away when you are walking or looking, and come back when the mouse moves to them.
  - A full screen button. The map, album and journal use the room they have.
  - Help and hints talk about the mouse and keys on a desktop, and about touch on a tablet.
- [ ] **3. As good as your computer can draw.** *I want it to look its best here.*
  - Three levels, low, medium and high, picked by measuring the first few seconds, and a setting to choose for yourself. Today's look is medium.
  - High has denser and further grass, sharper shadows and reflections, a longer view before things get simpler, and the full sharpness of the screen.
  - Moving between levels is never seen as a jump.
  - Saved pictures can be 3840 pixels wide.
  - *Goal:* 60 frames a second on an ordinary laptop at medium, and on a computer with a graphics card at high. Measured on real computers, with the results written here.
- [ ] **4. Every main browser.** *I want it to work whatever I use.*
  - Played through in Chrome, Edge, Safari and Firefox on a desktop, then once on an iPad and a phone.
  - What was tried, on which computer and how fast it ran is listed in this file.

## What cannot be checked from the cloud

The computers that build the game have no graphics chip. Speed, the feel of the
mouse and Safari itself need the owner, or anybody with a real computer, to try.

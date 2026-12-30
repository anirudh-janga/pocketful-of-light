# The meadow before the grass was redrawn (POL-6)

64 pictures of one patch of meadow in version `e94f9a4`, with what each cost to draw. **Never change or refresh them:** later versions are compared with these.
They are not part of the game. Nothing in `src/` may use them, and the build leaves them out.

Each folder is `e94f9a4/<light>/<view>/<window>/<quality>/` and holds:

- `frame.png`: the settled picture, dot for dot
- `told.json`: camera, state, settings, frame times, blades, triangles, unfinished work, machine and checksums

`told.json` also names `crop.png` and `export.jpg`, a close cut of the frame and the picture the game's own camera saved. They are left out to save room.
`crop` in `told.json` says where to cut the frame. Both come back when the pictures are taken again.

- The `ground` view is for study only: a player cannot get that low. The others can all be reached in the game.
- Frame times come from a software renderer (SwiftShader) on an Apple M5 Max, with no graphics chip. They compare versions drawn the same way. They do not say how fast the game plays.
- The first of the five timings is always the slowest, so compare the middle one.

## Taking them again

The places are in `check/archive/route.json`, as they were at `db8897d`. In a copy of `e94f9a4`, run `npm ci` and `npx vite build`. From there, for each window and quality:

    FLAGS="--single-process --no-zygote" node PATH/TO/check/archive/shoot.cjs OUT e94f9a4 1440x900 highest

Windows: `1440x900` and `1920x1080`. Qualities: `highest` and `lowest`. `ONLY=winter/eye` takes one view.
The flags were needed in a closed-off session on a Mac; leave them out elsewhere. Another renderer may give slightly different dots.

## What was measured

| Light | View | Window | Quality | Drawn | Blades | Triangles | Draw calls | Waiting | Middle frame, ms | Worst, ms | Patch in view | Pictures |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| daylight | ground | 1440×900 | highest | 1440×900 | 591,288 | 9,476,188 | 738 | 0 | 6926.3 | 14444.2 | yes | [frame](e94f9a4/daylight/ground/1440x900/highest/frame.png) [told](e94f9a4/daylight/ground/1440x900/highest/told.json) |
| daylight | ground | 1440×900 | lowest | 1200×750 | 207,030 | 5,283,920 | 692 | 0 | 2899.2 | 6330.1 | yes | [frame](e94f9a4/daylight/ground/1440x900/lowest/frame.png) [told](e94f9a4/daylight/ground/1440x900/lowest/told.json) |
| daylight | ground | 1920×1080 | highest | 1920×1080 | 622,232 | 10,076,798 | 737 | 0 | 7671.6 | 15244.2 | yes | [frame](e94f9a4/daylight/ground/1920x1080/highest/frame.png) [told](e94f9a4/daylight/ground/1920x1080/highest/told.json) |
| daylight | ground | 1920×1080 | lowest | 1265×712 | 217,878 | 5,341,592 | 701 | 0 | 3019.9 | 6518.9 | yes | [frame](e94f9a4/daylight/ground/1920x1080/lowest/frame.png) [told](e94f9a4/daylight/ground/1920x1080/lowest/told.json) |
| daylight | eye | 1440×900 | highest | 1440×900 | 554,628 | 8,998,660 | 744 | 0 | 6857.1 | 14125.3 | yes | [frame](e94f9a4/daylight/eye/1440x900/highest/frame.png) [told](e94f9a4/daylight/eye/1440x900/highest/told.json) |
| daylight | eye | 1440×900 | lowest | 1200×750 | 194,226 | 5,109,302 | 685 | 0 | 2695 | 5873.2 | yes | [frame](e94f9a4/daylight/eye/1440x900/lowest/frame.png) [told](e94f9a4/daylight/eye/1440x900/lowest/told.json) |
| daylight | eye | 1920×1080 | highest | 1920×1080 | 584,956 | 9,725,338 | 732 | 0 | 7530.4 | 15839.4 | yes | [frame](e94f9a4/daylight/eye/1920x1080/highest/frame.png) [told](e94f9a4/daylight/eye/1920x1080/highest/told.json) |
| daylight | eye | 1920×1080 | lowest | 1265×712 | 204,850 | 5,206,716 | 697 | 0 | 2911.5 | 6334.8 | yes | [frame](e94f9a4/daylight/eye/1920x1080/lowest/frame.png) [told](e94f9a4/daylight/eye/1920x1080/lowest/told.json) |
| daylight | train | 1440×900 | highest | 1440×900 | 626,971 | 10,206,657 | 849 | 0 | 7407.6 | 15347.1 | yes | [frame](e94f9a4/daylight/train/1440x900/highest/frame.png) [told](e94f9a4/daylight/train/1440x900/highest/told.json) |
| daylight | train | 1440×900 | lowest | 1200×750 | 219,538 | 5,090,346 | 831 | 0 | 3039.8 | 6497.8 | yes | [frame](e94f9a4/daylight/train/1440x900/lowest/frame.png) [told](e94f9a4/daylight/train/1440x900/lowest/told.json) |
| daylight | train | 1920×1080 | highest | 1920×1080 | 648,659 | 10,907,333 | 877 | 0 | 7799.6 | 16156.8 | yes | [frame](e94f9a4/daylight/train/1920x1080/highest/frame.png) [told](e94f9a4/daylight/train/1920x1080/highest/told.json) |
| daylight | train | 1920×1080 | lowest | 1265×712 | 227,134 | 5,193,978 | 878 | 0 | 3022.2 | 6502.3 | yes | [frame](e94f9a4/daylight/train/1920x1080/lowest/frame.png) [told](e94f9a4/daylight/train/1920x1080/lowest/told.json) |
| daylight | zoom | 1440×900 | highest | 1440×900 | 393,962 | 8,647,704 | 408 | 0 | 4323 | 9038.4 | yes | [frame](e94f9a4/daylight/zoom/1440x900/highest/frame.png) [told](e94f9a4/daylight/zoom/1440x900/highest/told.json) |
| daylight | zoom | 1440×900 | lowest | 1200×750 | 137,940 | 5,135,036 | 430 | 0 | 1877.5 | 4069.7 | yes | [frame](e94f9a4/daylight/zoom/1440x900/lowest/frame.png) [told](e94f9a4/daylight/zoom/1440x900/lowest/told.json) |
| daylight | zoom | 1920×1080 | highest | 1920×1080 | 393,962 | 8,811,138 | 419 | 0 | 4677.7 | 9743.7 | yes | [frame](e94f9a4/daylight/zoom/1920x1080/highest/frame.png) [told](e94f9a4/daylight/zoom/1920x1080/highest/told.json) |
| daylight | zoom | 1920×1080 | lowest | 1265×712 | 137,940 | 5,127,346 | 439 | 0 | 1876.3 | 4116.7 | yes | [frame](e94f9a4/daylight/zoom/1920x1080/lowest/frame.png) [told](e94f9a4/daylight/zoom/1920x1080/lowest/told.json) |
| backlight | ground | 1440×900 | highest | 1440×900 | 591,288 | 9,554,524 | 755 | 0 | 7103.9 | 14725.1 | yes | [frame](e94f9a4/backlight/ground/1440x900/highest/frame.png) [told](e94f9a4/backlight/ground/1440x900/highest/told.json) |
| backlight | ground | 1440×900 | lowest | 1200×750 | 207,030 | 5,362,256 | 709 | 0 | 2901.2 | 6285.5 | yes | [frame](e94f9a4/backlight/ground/1440x900/lowest/frame.png) [told](e94f9a4/backlight/ground/1440x900/lowest/told.json) |
| backlight | ground | 1920×1080 | highest | 1920×1080 | 622,232 | 10,155,134 | 754 | 0 | 7409.4 | 15374.4 | yes | [frame](e94f9a4/backlight/ground/1920x1080/highest/frame.png) [told](e94f9a4/backlight/ground/1920x1080/highest/told.json) |
| backlight | ground | 1920×1080 | lowest | 1265×712 | 217,878 | 5,419,928 | 718 | 0 | 3051.3 | 6614.3 | yes | [frame](e94f9a4/backlight/ground/1920x1080/lowest/frame.png) [told](e94f9a4/backlight/ground/1920x1080/lowest/told.json) |
| backlight | eye | 1440×900 | highest | 1440×900 | 554,628 | 9,076,996 | 761 | 0 | 6745.9 | 14146.5 | yes | [frame](e94f9a4/backlight/eye/1440x900/highest/frame.png) [told](e94f9a4/backlight/eye/1440x900/highest/told.json) |
| backlight | eye | 1440×900 | lowest | 1200×750 | 194,226 | 5,187,638 | 702 | 0 | 2762.1 | 5957.9 | yes | [frame](e94f9a4/backlight/eye/1440x900/lowest/frame.png) [told](e94f9a4/backlight/eye/1440x900/lowest/told.json) |
| backlight | eye | 1920×1080 | highest | 1920×1080 | 584,956 | 9,803,674 | 749 | 0 | 7276.1 | 15307 | yes | [frame](e94f9a4/backlight/eye/1920x1080/highest/frame.png) [told](e94f9a4/backlight/eye/1920x1080/highest/told.json) |
| backlight | eye | 1920×1080 | lowest | 1265×712 | 204,850 | 5,285,052 | 714 | 0 | 2945.7 | 6434.6 | yes | [frame](e94f9a4/backlight/eye/1920x1080/lowest/frame.png) [told](e94f9a4/backlight/eye/1920x1080/lowest/told.json) |
| backlight | train | 1440×900 | highest | 1440×900 | 626,971 | 10,261,953 | 861 | 0 | 7368.3 | 15270.3 | yes | [frame](e94f9a4/backlight/train/1440x900/highest/frame.png) [told](e94f9a4/backlight/train/1440x900/highest/told.json) |
| backlight | train | 1440×900 | lowest | 1200×750 | 219,538 | 5,145,642 | 843 | 0 | 3032.5 | 6511.6 | yes | [frame](e94f9a4/backlight/train/1440x900/lowest/frame.png) [told](e94f9a4/backlight/train/1440x900/lowest/told.json) |
| backlight | train | 1920×1080 | highest | 1920×1080 | 648,659 | 10,962,629 | 889 | 0 | 7701.3 | 15929.5 | yes | [frame](e94f9a4/backlight/train/1920x1080/highest/frame.png) [told](e94f9a4/backlight/train/1920x1080/highest/told.json) |
| backlight | train | 1920×1080 | lowest | 1265×712 | 227,134 | 5,249,274 | 890 | 0 | 3104.1 | 6695.4 | yes | [frame](e94f9a4/backlight/train/1920x1080/lowest/frame.png) [told](e94f9a4/backlight/train/1920x1080/lowest/told.json) |
| backlight | zoom | 1440×900 | highest | 1440×900 | 393,962 | 8,730,648 | 426 | 0 | 4540.8 | 9420.9 | yes | [frame](e94f9a4/backlight/zoom/1440x900/highest/frame.png) [told](e94f9a4/backlight/zoom/1440x900/highest/told.json) |
| backlight | zoom | 1440×900 | lowest | 1200×750 | 137,940 | 5,217,980 | 448 | 0 | 2000.3 | 4605.4 | yes | [frame](e94f9a4/backlight/zoom/1440x900/lowest/frame.png) [told](e94f9a4/backlight/zoom/1440x900/lowest/told.json) |
| backlight | zoom | 1920×1080 | highest | 1920×1080 | 393,962 | 8,894,082 | 437 | 0 | 4636.8 | 9713.4 | yes | [frame](e94f9a4/backlight/zoom/1920x1080/highest/frame.png) [told](e94f9a4/backlight/zoom/1920x1080/highest/told.json) |
| backlight | zoom | 1920×1080 | lowest | 1265×712 | 137,940 | 5,210,290 | 457 | 0 | 1915.6 | 4175.9 | yes | [frame](e94f9a4/backlight/zoom/1920x1080/lowest/frame.png) [told](e94f9a4/backlight/zoom/1920x1080/lowest/told.json) |
| dusk | ground | 1440×900 | highest | 1440×900 | 591,288 | 9,600,604 | 765 | 0 | 6988.5 | 14419.1 | yes | [frame](e94f9a4/dusk/ground/1440x900/highest/frame.png) [told](e94f9a4/dusk/ground/1440x900/highest/told.json) |
| dusk | ground | 1440×900 | lowest | 1200×750 | 207,030 | 5,408,336 | 719 | 0 | 2975.7 | 6383.5 | yes | [frame](e94f9a4/dusk/ground/1440x900/lowest/frame.png) [told](e94f9a4/dusk/ground/1440x900/lowest/told.json) |
| dusk | ground | 1920×1080 | highest | 1920×1080 | 622,232 | 10,201,214 | 764 | 0 | 7705.4 | 15872.3 | yes | [frame](e94f9a4/dusk/ground/1920x1080/highest/frame.png) [told](e94f9a4/dusk/ground/1920x1080/highest/told.json) |
| dusk | ground | 1920×1080 | lowest | 1265×712 | 217,878 | 5,466,008 | 728 | 0 | 3018.9 | 6572 | yes | [frame](e94f9a4/dusk/ground/1920x1080/lowest/frame.png) [told](e94f9a4/dusk/ground/1920x1080/lowest/told.json) |
| dusk | eye | 1440×900 | highest | 1440×900 | 554,628 | 9,127,684 | 772 | 0 | 6812.6 | 14050.1 | yes | [frame](e94f9a4/dusk/eye/1440x900/highest/frame.png) [told](e94f9a4/dusk/eye/1440x900/highest/told.json) |
| dusk | eye | 1440×900 | lowest | 1200×750 | 194,226 | 5,238,326 | 713 | 0 | 2791.4 | 6067.5 | yes | [frame](e94f9a4/dusk/eye/1440x900/lowest/frame.png) [told](e94f9a4/dusk/eye/1440x900/lowest/told.json) |
| dusk | eye | 1920×1080 | highest | 1920×1080 | 584,956 | 9,854,362 | 760 | 0 | 7093.8 | 14778.2 | yes | [frame](e94f9a4/dusk/eye/1920x1080/highest/frame.png) [told](e94f9a4/dusk/eye/1920x1080/highest/told.json) |
| dusk | eye | 1920×1080 | lowest | 1265×712 | 204,850 | 5,335,740 | 725 | 0 | 2899 | 6310.8 | yes | [frame](e94f9a4/dusk/eye/1920x1080/lowest/frame.png) [told](e94f9a4/dusk/eye/1920x1080/lowest/told.json) |
| dusk | train | 1440×900 | highest | 1440×900 | 626,971 | 10,308,033 | 871 | 0 | 7419 | 15330.6 | yes | [frame](e94f9a4/dusk/train/1440x900/highest/frame.png) [told](e94f9a4/dusk/train/1440x900/highest/told.json) |
| dusk | train | 1440×900 | lowest | 1200×750 | 219,538 | 5,191,722 | 853 | 0 | 2942.9 | 6374.1 | yes | [frame](e94f9a4/dusk/train/1440x900/lowest/frame.png) [told](e94f9a4/dusk/train/1440x900/lowest/told.json) |
| dusk | train | 1920×1080 | highest | 1920×1080 | 648,659 | 11,008,709 | 899 | 0 | 7983.4 | 16239.6 | yes | [frame](e94f9a4/dusk/train/1920x1080/highest/frame.png) [told](e94f9a4/dusk/train/1920x1080/highest/told.json) |
| dusk | train | 1920×1080 | lowest | 1265×712 | 227,134 | 5,295,354 | 900 | 0 | 3073.6 | 6695.3 | yes | [frame](e94f9a4/dusk/train/1920x1080/lowest/frame.png) [told](e94f9a4/dusk/train/1920x1080/lowest/told.json) |
| dusk | zoom | 1440×900 | highest | 1440×900 | 393,962 | 8,767,512 | 434 | 0 | 4455.5 | 9315.9 | yes | [frame](e94f9a4/dusk/zoom/1440x900/highest/frame.png) [told](e94f9a4/dusk/zoom/1440x900/highest/told.json) |
| dusk | zoom | 1440×900 | lowest | 1200×750 | 137,940 | 5,254,844 | 456 | 0 | 1861.2 | 4055 | yes | [frame](e94f9a4/dusk/zoom/1440x900/lowest/frame.png) [told](e94f9a4/dusk/zoom/1440x900/lowest/told.json) |
| dusk | zoom | 1920×1080 | highest | 1920×1080 | 393,962 | 8,930,946 | 445 | 0 | 4561.4 | 9546.5 | yes | [frame](e94f9a4/dusk/zoom/1920x1080/highest/frame.png) [told](e94f9a4/dusk/zoom/1920x1080/highest/told.json) |
| dusk | zoom | 1920×1080 | lowest | 1265×712 | 137,940 | 5,247,154 | 465 | 0 | 1899.7 | 4120 | yes | [frame](e94f9a4/dusk/zoom/1920x1080/lowest/frame.png) [told](e94f9a4/dusk/zoom/1920x1080/lowest/told.json) |
| winter | ground | 1440×900 | highest | 1440×900 | 0 | 6,144,340 | 881 | 0 | 1132.4 | 2731.9 | yes | [frame](e94f9a4/winter/ground/1440x900/highest/frame.png) [told](e94f9a4/winter/ground/1440x900/highest/told.json) |
| winter | ground | 1440×900 | lowest | 1200×750 | 0 | 4,244,866 | 836 | 0 | 813.9 | 2099.4 | yes | [frame](e94f9a4/winter/ground/1440x900/lowest/frame.png) [told](e94f9a4/winter/ground/1440x900/lowest/told.json) |
| winter | ground | 1920×1080 | highest | 1920×1080 | 0 | 6,655,762 | 1010 | 0 | 1319.6 | 3150.5 | yes | [frame](e94f9a4/winter/ground/1920x1080/highest/frame.png) [told](e94f9a4/winter/ground/1920x1080/highest/told.json) |
| winter | ground | 1920×1080 | lowest | 1265×712 | 0 | 4,283,758 | 932 | 0 | 852.7 | 2203.5 | yes | [frame](e94f9a4/winter/ground/1920x1080/lowest/frame.png) [told](e94f9a4/winter/ground/1920x1080/lowest/told.json) |
| winter | eye | 1440×900 | highest | 1440×900 | 0 | 5,932,048 | 890 | 0 | 1103.7 | 2684.4 | yes | [frame](e94f9a4/winter/eye/1440x900/highest/frame.png) [told](e94f9a4/winter/eye/1440x900/highest/told.json) |
| winter | eye | 1440×900 | lowest | 1200×750 | 0 | 4,171,996 | 833 | 0 | 796.9 | 2084.4 | yes | [frame](e94f9a4/winter/eye/1440x900/lowest/frame.png) [told](e94f9a4/winter/eye/1440x900/lowest/told.json) |
| winter | eye | 1920×1080 | highest | 1920×1080 | 0 | 6,566,548 | 991 | 0 | 1296.5 | 3119.5 | yes | [frame](e94f9a4/winter/eye/1920x1080/highest/frame.png) [told](e94f9a4/winter/eye/1920x1080/highest/told.json) |
| winter | eye | 1920×1080 | lowest | 1265×712 | 0 | 4,247,074 | 913 | 0 | 816.4 | 2123.4 | yes | [frame](e94f9a4/winter/eye/1920x1080/lowest/frame.png) [told](e94f9a4/winter/eye/1920x1080/lowest/told.json) |
| winter | train | 1440×900 | highest | 1440×900 | 0 | 6,549,964 | 1108 | 0 | 1266.9 | 3063.6 | yes | [frame](e94f9a4/winter/train/1440x900/highest/frame.png) [told](e94f9a4/winter/train/1440x900/highest/told.json) |
| winter | train | 1440×900 | lowest | 1200×750 | 0 | 3,898,312 | 1075 | 0 | 816.2 | 2106.3 | yes | [frame](e94f9a4/winter/train/1440x900/lowest/frame.png) [told](e94f9a4/winter/train/1440x900/lowest/told.json) |
| winter | train | 1920×1080 | highest | 1920×1080 | 0 | 7,177,174 | 1164 | 0 | 1453.7 | 3451.6 | yes | [frame](e94f9a4/winter/train/1920x1080/highest/frame.png) [told](e94f9a4/winter/train/1920x1080/highest/told.json) |
| winter | train | 1920×1080 | lowest | 1265×712 | 0 | 3,968,980 | 1083 | 0 | 832 | 2151.4 | yes | [frame](e94f9a4/winter/train/1920x1080/lowest/frame.png) [told](e94f9a4/winter/train/1920x1080/lowest/told.json) |
| winter | zoom | 1440×900 | highest | 1440×900 | 0 | 6,014,170 | 540 | 0 | 976.7 | 2440.5 | yes | [frame](e94f9a4/winter/zoom/1440x900/highest/frame.png) [told](e94f9a4/winter/zoom/1440x900/highest/told.json) |
| winter | zoom | 1440×900 | lowest | 1200×750 | 0 | 4,313,680 | 558 | 0 | 682.3 | 1726.8 | yes | [frame](e94f9a4/winter/zoom/1440x900/lowest/frame.png) [told](e94f9a4/winter/zoom/1440x900/lowest/told.json) |
| winter | zoom | 1920×1080 | highest | 1920×1080 | 0 | 6,171,472 | 621 | 0 | 1133.2 | 2723.4 | yes | [frame](e94f9a4/winter/zoom/1920x1080/highest/frame.png) [told](e94f9a4/winter/zoom/1920x1080/highest/told.json) |
| winter | zoom | 1920×1080 | lowest | 1265×712 | 0 | 4,322,038 | 621 | 0 | 681.5 | 1711.6 | yes | [frame](e94f9a4/winter/zoom/1920x1080/lowest/frame.png) [told](e94f9a4/winter/zoom/1920x1080/lowest/told.json) |

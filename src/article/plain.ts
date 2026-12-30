// The article's explanations for people who do not write code. The build puts
// one of these under each pair of listings, in order.

export interface Step {
  /** Lines of the original, then of ours, that this explains: "3-5 andi.b" is lines 3 to 5, and line 3 starts like that. */
  asm?: string;
  ts?: string;
  text: string;
}
export interface Plain { about: string; steps: Step[] }

export const PLAIN: Plain[] = [
  {
    about: 'The game counts its frames. Every so often the count comes round to zero, and the piece drops a row. It works like a kitchen timer, set shorter on each level. The odd part is where the setting is kept. It is not written on a note beside the timer, it is scratched into the timer itself, and nobody scratches it back for a new game.',
    steps: [
      { asm: '0-1 lev:', text: 'Keep the count between 0 and 31, so it goes round and round like the hand of a clock. <code>$1f</code> is how a programmer writes 31. This is the number that sets the speed, and it is part of the instruction itself.' },
      { asm: '2-3 tst.w', text: 'Is the count at zero? If not, skip ahead, and the piece stays where it is for now. With 50 frames a second and a count of 32, a row takes 0.64 seconds.' },
      { asm: '5-6 setlev:', ts: '3-3 private setSpeed', text: 'This part sets the speed for a level. It starts by finding the exact spot, inside the first instruction above, where the number is kept.' },
      { asm: '7-9 cmpi.w', ts: '0-0 const SPEEDS', text: 'Is this level 2? Then write 31 on that spot. The original asks about each level in turn, and ours keeps all the numbers in one list.' },
      { asm: '10-13 .1544:', ts: '4-4 this.mask', text: 'Is it level 3? Then write 15, and the pieces fall twice as fast. More of the same follows, up to level 6. Ours looks the level up in its list. Neither has anything for level 1, so it keeps whatever was there before. That is the bug.' },
      { ts: '5-5 for (const s', text: 'Show the level’s number on the screen. The original does this too, a little further down.' },
    ],
  },
  {
    about: 'The game rolls a dice to choose the next shape. There are seven shapes, but a computer finds it much easier to roll a dice with eight sides. So the eighth side repeats a shape that is already on another side, and that one turns up twice as often.',
    steps: [
      { asm: '0-1 move.w', ts: '0-2 next()', text: 'Ask the Atari’s operating system for a random number. <code>$11</code> says which job we want done, and <code>trap</code> rings the bell for service. Ours does the same sum that the Atari did: multiply the last number by a huge one, add 1, and ignore the last few digits.' },
      { asm: '2-2 addq.l', text: 'Tidy away the note that said which job we wanted.' },
      { asm: '3-3 andi.l', ts: '4-4 shape()', text: 'Keep only a small piece of the random number, the part that can count from 0 to 7. This is the eight-sided dice.' },
      { asm: '4-6 lea', text: 'Find that shape in the table. Each one takes up 16 bytes, so multiply by 16 and count that far along. Moving a number 4 places to the left multiplies it by 16, just as adding a zero to the end of a normal number multiplies it by 10.' },
      { asm: '7-7 lea', text: 'Find the space kept for the new piece, ready to copy the shape into it.' },
    ],
  },
  {
    about: 'Sliding a picture sideways by one pixel was slow work for an Atari. So before the game starts, it makes 16 photocopies of the logo, each slid along a little more than the last. To make the logo wobble, it takes every line from whichever copy is already in the right place.',
    steps: [
      { asm: '0-1 pre:', text: 'Get ready to count 1,280 pieces. The counter starts at 1,279 because it also counts zero.' },
      { asm: '2-4 pre1:', text: 'Photocopy the logo, 4 bytes at a time, until all 5,120 bytes are done. Each new copy is made from the one before it.' },
      { asm: '5-7 movea.l', text: 'Go back to the start of the new copy, and remember where that is.' },
      { asm: '8-8 bsr.w', text: 'Slide the new copy along by one pixel. The picture is stored as four layers that mix to make the colours, and this slides the first. Three more lines like it do the rest.' },
      { ts: '0-0 for (let y', text: 'From here on, the game is running. Do the following for each of the logo’s 32 lines.' },
      { asm: '10-11 move.b', ts: '1-1 const shift', text: 'Look up how far along this line should be right now. It is a number from 0 to 15, one for each photocopy. The original counts back from the last copy, which has moved the furthest, so ours takes the number away from 15.' },
      { asm: '12-14 mulu.w', ts: '2-2 let from', text: 'Work out where that copy is, and find this line in it. Ours has only one logo, so it just finds the line.' },
      { ts: '3-4 for (let g', text: 'Ours slides the line while drawing it, 16 pixels at a time, borrowing what it needs from the next 16. A modern computer does this without noticing.' },
    ],
  },
  {
    about: 'Imagine the wallpaper printed around a cardboard tube. Turn the tube and the pattern slides sideways, and whatever disappears on one side comes back on the other. The Atari’s processor has a single instruction that does exactly that to 32 pixels at once, so a whole moving background costs very little.',
    steps: [
      { asm: '0-0 move.w', ts: '0-0 const from', text: 'Find this row of the pattern. The original also picks up its first 16 pixels here.' },
      { asm: '1-2 swap', ts: '1-1 const row', text: 'Move those over to make room, and pick up the next 16 beside them. Now all 32 pixels are in one place.' },
      { asm: '3-4 move.w', text: 'Look up how far to turn the tube, from 0 to 31 pixels. The numbers come from a long table, which is what makes the pattern drift.' },
      { asm: '5-5 ror.l', ts: '2-2 const turned', text: 'Turn the tube. What falls off the right comes back on the left. JavaScript has no instruction for this, so ours slides the row both ways and joins the two parts.' },
      { asm: '6-8 move.w', ts: '3-3 const left', text: 'Split the row back into its two halves, and put each one where it belongs.' },
    ],
  },
  {
    about: 'An Atari screen has a border at the bottom where nothing can be drawn. The video chip decides to stop at one exact moment. Distract it right then, and it forgets to stop. The hard part is the timing, which has to be right to about a millionth of a second. So the program checks how far the picture has got, and then waits exactly as long as it needs to.',
    steps: [
      { asm: '0-0 clr.b', text: 'Turn off the alarm that got us here, so that it cannot go off again halfway through.' },
      { asm: '1-4 hble1:', text: 'Ask the video chip how far along it is, over and over, until it passes a certain point.' },
      { asm: '5-6 lea', text: 'Use its answer to choose where to jump to. The later we are, the further we jump, and the less waiting is left to do.' },
      { asm: '7-8 hble2:', text: '<code>nop</code> means “do nothing”. There is a long row of them here, and each wastes the same tiny moment. Where we jumped in decides how many are left.' },
      { asm: '10-10 move.b', text: 'Now, at just the right time, tell the chip to draw 60 pictures a second.' },
      { asm: '11-11 nop', text: 'Wait for a moment.' },
      { asm: '13-13 move.b', text: 'Go back to 50 pictures a second. The chip has missed its cue to stop, so it carries on drawing into the border.' },
      { ts: '0-2 export const', text: 'Ours has nothing to trick. It just says that the picture is 240 lines tall, and that a normal one would have stopped at 200.' },
    ],
  },
  {
    about: 'Before drawing the cursor, the game takes a photo of what is behind it, so that it can put it back later. But the photo it takes is one size, and the one it puts back is twice as wide. So the wrong bits go back in the wrong places. Nobody noticed, because there was never anything behind the cursor.',
    steps: [
      { asm: '0-0 move.l', text: 'Write down where on the screen the cursor is about to go.' },
      { asm: '1-1 move.w', text: 'Take the photo of this line. It is one word, which is 16 pixels of one of the four layers that make the colours.' },
      { asm: '2-2 adda.l', text: 'Move down to the next line, ready to do the same again.' },
      { asm: '4-4 movea.l', ts: '0-2 private restoreUnderCursor', text: 'Later on, look up where the cursor was. Ours checks first that there is anything to put back.' },
      { asm: '5-5 move.l', ts: '6-7 screen[w]', text: 'Put the photo back, but two words at a time instead of one. This is the mistake. The first line gets its own piece and the next line’s as well, and from then on everything is out of step.' },
      { asm: '6-6 adda.l', ts: '5-5 for (let i', text: 'Move down a line, and go again until all 16 are done.' },
    ],
  },
];

// Every word of the book. Pure data: importable in Node.
export const INTRO = [
  'Oona is a very old whale.',
  'So old that an island grew on her back.',
  'But Oona is forgetting her stories.',
  'Will you help her remember?',
];

const page = (title, ...lines) => ({ title, lines });
export const STORY = {
  shells: page('The Best Shell', 'When Oona was small, she collected shells.', 'She gave the best one to a crab.', 'The crab still wears it as a hat.'),
  frogs: page('The Sea Song', 'One spring, frogs fell asleep on her back.', 'They woke up far out at sea.', 'So she taught them a sea song, and they stayed.'),
  fireflies: page('The Line of Light', 'One night there was no moon.', 'The fireflies made a line of light.', 'Oona followed it all the way home.'),
  magpie: page('The Birthday', 'A magpie borrowed Oona\'s spoon.', 'Then a hat, a key and a bell.', 'On Oona\'s birthday she gave them all back, wrapped.'),
  bridge: page('The Two Halves', 'A storm split the island in two.', 'Everyone carried one plank.', 'By supper the two halves could share soup.'),
  crab: page('The First Map', 'A crab got lost on Oona\'s back.', 'It asked the way: left, left, forward.', 'It was the first map ever drawn of her.'),
  bottles: page('The Letter', 'Oona cannot write. She has no hands.', 'So she hummed letters into bottles.', 'Somebody far away wrote back: HELLO.'),
  moth: page('The Dance', 'A moth landed by the water and saw another moth.', 'It was only her reflection.', 'Oona held very still, so they could dance.'),
};

// total = pieces found so far so far. Each entry is [fewest pieces, line].
const SAYS = [
  [0, 'Hello, little one. Sit with me.'],
  [1, 'Oh! That one feels warm.'],
  [3, 'What a page! I remember it now.'],
  [5, 'My island is waking up.'],
  [8, 'You are good at keeping things.'],
  [11, 'I can see so much more now.'],
  [12, 'Listen. The waves know my name.'],
  [16, 'I hummed a little today.'],
  [20, 'Stay a while, my friend.'],
  [23, 'I dreamed a new song for you.'],
  [24, 'What a day we could have. Thank you.'],
];
// Pieces never run out, so after the list Oona's words go round, a new one every second piece.
const ALWAYS = [
  'I was never forgetful. I was full.',
  'Thank you for carrying some of it for me.',
  'Something new is on my island today.',
  'Another trip, another story.',
  'The waves are humming our song.',
];
const LAST = SAYS.at(-1)[0];
export const OONA_SAYS = total => (total > LAST ? ALWAYS[((total - LAST - 1) >> 1) % ALWAYS.length]
  : SAYS.findLast(([n]) => total >= n)?.[1] ?? SAYS[0][1]);

// Between places Oona says where the story goes next. It never runs out: after the third place a new part begins.
export const OONA_NEXT = (n, place) => `${['First', 'Then', 'And now'][n] ?? 'Next'}: ${place}.`;
export const OONA_MORE = 'Look! More of the story.';
export const OONA_ELSEWHERE = place => `Let's see somewhere new. Next: ${place}.`;

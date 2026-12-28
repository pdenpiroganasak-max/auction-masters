// Story content. CONFIRMED facts come from the design bible. Everything marked PROPOSAL was written for AUCTION MASTERS and is not LOST FRONTIER canon.
export const LEGENDS = {
  aren: { name: 'Aren Vale', earth: 'Earth-770', role: 'Protagonist of Part 13, THE BEACON', canon: ['The name is Aren Vale.', 'Comes from Earth-770.', 'The protagonist of Part 13, LOST FRONTIER: THE BEACON.', 'One of four revealed characters of the God Challenge.'], prop: ['Look, voice, pronouns and fighting style in this game', 'Everything said in the tower'] },
  rowan: { name: 'Rowan Pike', earth: 'Earth-110', role: 'Contender for Earth-110', canon: ['Comes from Earth-110.', 'Competing with Edda Rowan for the position of god of Earth-110. Neither holds it.', 'One of four revealed characters of the God Challenge.'], prop: ['Look, voice, pronouns and fighting style in this game', 'The reasons for wanting the seat'] },
  edda: { name: 'Edda Rowan', earth: 'Earth-110', role: 'Contender for Earth-110', canon: ['Comes from Earth-110.', 'Competing with Rowan Pike for the position of god of Earth-110. Neither holds it.', 'One of four revealed characters of the God Challenge.'], prop: ['Look, voice, pronouns and fighting style in this game', 'The reasons for wanting the seat'] },
  alex: { name: 'Alexander Vale', earth: 'Earth-001', role: 'God of Earth-001', canon: ['He is the god of Earth-001 after Part 19.', 'One of four revealed characters of the God Challenge.', 'He is the final boss of AUCTION MASTERS.'], prop: ['His look, voice and fighting style in this game', 'The bells and decrees of Earth-001 shown here', 'His reasons, as he explains them in Chapter 5'] },
};
export const CHAPTERS = [
  { id: 'c1', name: 'The Invitation', note: 'A letter with no sender arrives at the rooftop.', need: (s) => s.stats.won >= 1 ? '' : 'Win your first auction lot', reward: 300 },
  { id: 'c2', name: 'The Light That Stays', note: 'Aren Vale tests you before anyone else can.', need: (s) => s.fight.clears.t1 ? '' : 'Clear Trial I at the Arena Gate', reward: 0 },
  { id: 'c3', name: 'One Seat, Two Claims', note: 'Rowan Pike and Edda Rowan both want Earth-110.', need: () => '', reward: 0 },
  { id: 'c4', name: 'The Quiet World', note: 'Walk through Earth-001 and listen.', need: () => '', reward: 600 },
  { id: 'c5', name: 'The Last Bid', note: 'Alexander Vale, god of Earth-001.', need: () => '', reward: 0 },
];
const L = (who, text, o = {}) => ({ who, text, ...o });
/** Scenes: set, cast with places, and lines. cam: [eye, look-at]. */
export const SCENES = {
  c1: { set: 'gate', cast: { you: [0, 3.2, Math.PI], aren: [0.2, -3.4, 0] }, start: { aren: 'hide' }, lines: [
    L('', 'The letter has no stamp and no sender. It says: “Rooftop. Bring something you chose for yourself.”', { cam: [[5.2, 2.6, 8.2], [0, 1.6, -2]] }),
    L('', 'The old ring behind the Sky Lounge is lit. Nobody in the tower remembers it working.', { cam: [[0, 1.5, 5.8], [0, 2.6, -8]] }),
    L('aren', 'You came up. Most people send the letter back.', { show: 'aren', act: 'wave', cam: [[1.9, 1.7, -0.7], [0.1, 1.45, -3.6]] }),
    L('aren', 'Aren Vale. Earth-770. I keep a light burning for a living, more or less.', { cam: [[1.5, 1.6, -1.2], [0.1, 1.5, -3.5]] }),
    L('you', 'And the ring?', { act: 'shrug', cam: [[-1.8, 1.7, 0.6], [0, 1.4, 3.2]] }),
    L('aren', 'It’s called the God Challenge. The name is grander than the thing. Someone with too much power has to stand in a ring, and someone without any gets to answer.', { act: 'talk', cam: [[2.6, 1.9, 0.6], [0, 1.4, -3.2]] }),
    L('you', 'Why me? I buy old vases.', { act: 'talk', cam: [[-1.6, 1.6, 0.8], [0, 1.4, 3.2]] }),
    L('aren', 'Because all day long you decide what things are worth, and nobody tells you the answer. There is a world where that has stopped happening.', { act: 'think', cam: [[1.1, 1.6, -1.6], [0.15, 1.55, -3.5]] }),
    L('aren', 'Learn to stand in a ring first. Clear one trial downstairs. Then come back and try to put my light out.', { act: 'nod', cam: [[4.6, 2.2, 4.4], [0, 1.4, -2]] }) ] },
  c2a: { set: 'gate', cast: { you: [0, 2.4, Math.PI], aren: [0, -2.4, 0] }, lines: [
    L('aren', 'Rules are simple. I won’t hurt you on purpose, and I won’t go easy on purpose.', { act: 'talk', cam: [[2.4, 1.7, 0.4], [0, 1.45, -2.4]] }),
    L('you', 'And if I win?', { act: 'think', cam: [[-1.7, 1.6, 0.2], [0, 1.4, 2.4]] }),
    L('aren', 'Then I stop worrying about sending you to the next door. Mind the light. It always shows you where it’s about to be.', { act: 'nod', cam: [[1.2, 1.6, -0.8], [0, 1.5, -2.5]] }) ] },
  c2b: { set: 'gate', cast: { you: [0, 2.0, Math.PI], aren: [0, -1.6, 0] }, lines: [
    L('aren', 'Good. You looked at my feet instead of my sword. Somebody taught you that, or you’ve watched a lot of liars.', { act: 'clap', cam: [[1.9, 1.7, 0.2], [0, 1.45, -1.7]] }),
    L('you', 'I sit across from Victor Gold every five minutes.', { act: 'shrug', cam: [[-1.6, 1.6, 0.2], [0, 1.4, 2.0]] }),
    L('aren', 'That would do it. Here: the Fight Pass has a skill called the Creator Dimension Portal. Open one side near you, the other opens behind your opponent. Whatever goes in comes out.', { act: 'talk', cam: [[2.9, 1.9, 1.8], [0, 1.4, -1]] }),
    L('aren', 'It will not win a fight for you. It will give you one honest chance at something that can’t be blocked. Remember that when you meet someone who can’t be told no.', { act: 'think', cam: [[1.1, 1.6, -0.1], [0, 1.5, -1.8]] }) ] },
  c3a: { set: 'gate', cast: { you: [0, 3.4, Math.PI], rowan: [-1.9, -1.8, 0.5], edda: [1.9, -1.8, -0.5] }, lines: [
    L('rowan', 'Earth-110 needs a god who shows up. Floods, harvests, arguments about fences. I’ll carry it on my back if I have to.', { act: 'talk', cam: [[-0.2, 1.7, 0.9], [-1.9, 1.45, -1.9]] }),
    L('edda', 'He would, too. And in ten years nobody on Earth-110 would remember how to carry anything themselves.', { act: 'shrug', cam: [[0.2, 1.7, 0.9], [1.9, 1.45, -1.9]] }),
    L('rowan', 'You’d let them drown for the lesson.', { act: 'point', cam: [[3.6, 1.8, 0.8], [-1.2, 1.4, -1.8]] }),
    L('edda', 'I’d teach them boats.', { act: 'think', cam: [[0.6, 1.6, 0.4], [1.9, 1.5, -1.9]] }),
    L('you', 'So who holds the seat now?', { act: 'think', cam: [[-1.6, 1.6, 1.4], [0, 1.4, 3.4]] }),
    L('edda', 'Nobody. That is the part we agree on.', { act: 'nod', cam: [[0.1, 2.0, 3.0], [0, 1.4, -1.8]] }),
    L('rowan', 'Stand in the ring with each of us. We don’t need a judge. We need a witness.', { act: 'talk', cam: [[-0.4, 1.7, 0.6], [-1.9, 1.5, -1.9]], pick: ['rowan', 'edda'] }) ] },
  c3b: { set: 'gate', cast: { you: [0, 3.0, Math.PI], rowan: [-1.7, -1.4, 0.5], edda: [1.7, -1.4, -0.5] }, lines: [
    L('rowan', 'You hit like someone who has paid for things.', { act: 'clap', cam: [[-0.2, 1.7, 1.0], [-1.7, 1.45, -1.5]] }),
    L('edda', 'And you never once asked which of us should win. Thank you for that.', { act: 'nod', cam: [[0.2, 1.7, 1.0], [1.7, 1.45, -1.5]] }),
    L('rowan', 'It isn’t settled. It may not be for a long time.', { act: 'shrug', cam: [[-3.4, 1.8, 1.0], [0.8, 1.4, -1.4]] }),
    L('edda', 'Better a long argument than a short answer. Go and see Earth-001. They had the short answer.', { act: 'think', cam: [[0.6, 1.6, 0.6], [1.7, 1.5, -1.5]] }) ] },
  c4a: { set: 'gate', cast: { you: [0, 2.6, Math.PI], aren: [1.8, -0.6, -0.6] }, lines: [
    L('aren', 'Nobody there will stop you. Nobody there will be unkind. Walk, and listen to what people don’t say.', { act: 'talk', cam: [[-0.6, 1.7, 1.6], [1.8, 1.45, -0.7]] }),
    L('aren', 'When you’ve heard enough, the long stairs lead to the court.', { act: 'point', cam: [[3.8, 2.0, 4.0], [0.4, 1.8, -5]] }) ] },
  c4b: { set: 'city', cast: { you: [0, 19.4, 0], alex: [0, 23, Math.PI] }, start: { alex: 'hide' }, lines: [
    L('', 'The bell stops. So does everyone in the square, all on the same foot.', { cam: [[7, 3.4, 9], [0, 1.6, 0]] }),
    L('alex', 'You have been asking my people questions.', { show: 'alex', cam: [[1.7, 1.8, 20.3], [0.1, 1.75, 23]] }),
    L('you', 'They kept apologising for not having answers.', { act: 'shrug', cam: [[-1.4, 1.6, 21.3], [0, 1.45, 19.4]] }),
    L('alex', 'They no longer need them. No one here has gone hungry, or been cheated, or regretted a purchase. Can your tower say as much?', { act: 'talk', cam: [[-1.5, 1.9, 20.5], [0, 1.8, 23]] }),
    L('alex', 'Come up to the court when you are ready. The stairs are clear. I had them cleared.', { act: 'nod', cam: [[4.4, 2.4, 17.6], [0, 1.6, 22]] }) ] },
  c5a: { set: 'throne', cast: { you: [0, 6.4, Math.PI], alex: [0, -4.6, 0] }, lines: [
    L('alex', 'Do you know what I hear, when I listen to your auctions? People guessing. Paying too much. Walking away from the thing they loved, for a hundred coins.', { act: 'talk', cam: [[3.0, 2.0, 0.6], [0, 1.8, -4.6]] }),
    L('you', 'And coming back the next day.', { act: 'talk', cam: [[-1.6, 1.6, 4.4], [0, 1.45, 6.4]] }),
    L('alex', 'I could tell you the true value of everything you will ever hold. You would never lose again.', { act: 'present', cam: [[1.4, 1.9, -2.6], [0, 1.85, -4.7]] }),
    L('you', 'Then what would I need to be there for?', { act: 'think', cam: [[-1.2, 1.6, 4.7], [0, 1.5, 6.4]] }),
    L('alex', 'That is what everyone asks. In the beginning.', { cam: [[0.9, 1.85, -3.2], [0, 1.9, -4.7]] }),
    L('alex', 'I never hurt them. I want you to understand that. I carried every choice they had, because I could see how much the choices weighed.', { act: 'talk', cam: [[-2.6, 2.2, -1.2], [0, 1.8, -4.6]] }),
    L('you', 'Some of them would like the weight back.', { act: 'nod', cam: [[-1.5, 1.6, 4.4], [0, 1.45, 6.4]] }),
    L('alex', 'Then this is the last bid. Yours against mine. Going once.', { act: 'bid', cam: [[5.8, 3.2, 7.4], [0, 1.7, -1]] }) ] },
  e1: { set: 'throne2', cast: { you: [0, 2.6, Math.PI], alex: [0, -1.4, 0] }, dawn: 1, lines: [
    L('', 'The halo comes apart slowly, like a crowd that has been told it can go home.', { pose: 'down', cam: [[4.8, 2.6, 4.6], [0, 0.9, -1]] }),
    L('alex', 'It’s loud. When did it get so loud?', { pose: 'down', cam: [[1.6, 1.1, 0.4], [0, 0.95, -1.4]] }),
    L('you', 'That’s people. They’re deciding what to have for breakfast.', { act: 'shrug', cam: [[-1.5, 1.5, 0.8], [0, 1.45, 2.6]] }),
    L('alex', 'They’ll get it wrong.', { pose: 'down', cam: [[1.1, 1.0, -0.1], [0, 1.0, -1.5]] }),
    L('you', 'Yes.', { act: 'nod', cam: [[-1.0, 1.55, 1.2], [0, 1.5, 2.6]] }),
    L('alex', 'And you came all this way so that they could.', { cam: [[3.0, 1.7, 1.6], [0, 1.4, -1.0]] }),
    L('', 'He does not vanish, and he is not forgiven. He sits down on the steps of his own court, and for the first time nobody waits for him to speak.', { pose: 'down', cam: [[6.4, 4.4, 8.6], [0, 1.2, -3]] }) ] },
  e2: { set: 'city', cast: { you: [0, 15, Math.PI], aren: [1.7, 14.2, -2.3] }, free: 1, lines: [
    L('', 'Earth-001, the first morning without a bell.', { cam: [[16, 9, 18], [0, 1.5, 0]] }),
    L('', 'Two people argue about where a bench should go. They are both enjoying it.', { cam: [[-3.4, 2.0, 11.2], [-7.4, 1.3, 6.2]] }),
    L('', 'Someone paints a door yellow, looks at it, and paints it again.', { cam: [[8.6, 2.0, 2.4], [12.4, 1.4, -2.4]] }),
    L('aren', 'It won’t stay this easy. Some of them will miss him. Some will want a new one by winter.', { act: 'talk', cam: [[0.1, 1.7, 12.2], [1.6, 1.45, 14.3]] }),
    L('you', 'And then?', { act: 'think', cam: [[1.4, 1.6, 12.8], [0, 1.45, 15]] }),
    L('aren', 'Then they’ll have to talk about it. That’s the whole prize. I know it doesn’t look like much.', { act: 'nod', cam: [[0.4, 1.6, 12.8], [1.7, 1.5, 14.2]] }) ] },
  e3: { set: 'gate', cast: { you: [0, 3.0, Math.PI], rowan: [-2.2, -1.2, 0.7], edda: [2.2, -1.2, -0.7], aren: [0, -2.6, 0] }, lines: [
    L('rowan', 'We heard. Earth-110 heard. Half of them are celebrating and half have asked for a committee.', { act: 'talk', cam: [[-0.4, 1.7, 1.2], [-2.2, 1.45, -1.3]] }),
    L('edda', 'We’re still arguing about the seat. We’ve decided to do it in public. Anyone may interrupt.', { act: 'nod', cam: [[0.4, 1.7, 1.2], [2.2, 1.45, -1.3]] }),
    L('aren', 'The ring stays lit, in case somebody needs it again. I hope it gets dusty.', { act: 'talk', cam: [[1.4, 1.7, 0.2], [0, 1.45, -2.7]] }),
    L('you', 'What happens to everything he took charge of?', { act: 'think', cam: [[-1.5, 1.6, 1.0], [0, 1.4, 3.0]] }),
    L('aren', 'It goes back to the people who were living in it. Slowly, and with a lot of mistakes. Same as your auctions.', { act: 'shrug', cam: [[4.6, 2.4, 5.6], [0, 1.3, -1.4]] }) ] },
};
/** The last words, over the real tower. The final line is quoted from the design bible. */
export const EPILOGUE = ['Down in the hall the auctioneer clears his throat. There is a lot to sell.', 'Nobody in the room knows what it is worth. Forty paddles are already in the air.', 'Every world has a story. And every story deserves a future.'];
/** Earth-001 before and after. where: x, z, yaw */
export const CITY = [
  { id: 'baker', name: 'Baker', at: [-13, 5, 1.2], look: 'citizen_a', col: '#c9ccd2', a: ['Good morning. It is a good morning. We were told at six.', 'I bake forty loaves. Forty people eat. I used to make one with cinnamon. I can’t recall whether I stopped or was asked to.'], b: ['Forty loaves, and then I thought: cinnamon. Seven people hated it!', 'Seven! They came back to tell me. It was the best morning of my life.'] },
  { id: 'teacher', name: 'Teacher', at: [-6.5, 13, 2.4], look: 'citizen_c', col: '#c4cad4', a: ['The children are very well behaved. They raise their hands and then forget the question.', 'I don’t mind. It is peaceful. Please don’t ask me what I would rather teach.'], b: ['A child asked why the sky is blue and another said it wasn’t. They argued for an hour.', 'I let them. I had to sit down in the corridor for a minute, I was so happy.'] },
  { id: 'gardener', name: 'Gardener', at: [12.5, 6, -1.6], look: 'citizen_f', col: '#c6ccc8', a: ['All white. White was found to upset the fewest people.', 'I kept one red seed. It isn’t forbidden. Nothing is forbidden. You just notice yourself not planting it.'], b: ['It came up red. Then someone brought orange. It clashes terribly.', 'I’m going to leave it.'] },
  { id: 'clerk', name: 'Clerk of Choices', at: [7.5, -13.5, 0.2], look: 'citizen_e', col: '#cfd0d6', a: ['My office receives requests. He answers them before they are written, so I file blank pages.', 'Eleven years of blank pages. They are in excellent order.'], b: ['We had four hundred requests by noon and no idea what to do with any of them.', 'I’ve asked for a bigger desk. I asked myself, and I said yes.'] },
  { id: 'old', name: 'Old Woman', at: [-8, -13, 0.6], look: 'citizen_d', col: '#c8c6cc', a: ['I was going to leave my husband, you know. Then the bells began, and we were both content.', 'He’s a kind man. I would have liked to find that out myself.'], b: ['We talked. Properly, with shouting. He’s sleeping at his brother’s.', 'He sent flowers. Orange ones. We’ll see.'] },
  { id: 'child', name: 'Boy with a Ball', at: [1.6, 9.5, 3.0], look: 'citizen_b', col: '#cbd2dc', a: ['The ball goes where it should. So we stopped playing.', 'Do you want it? I’m allowed to give it away. I’m allowed everything.'], b: ['I MISSED. Did you see? I missed it by a mile!', 'I’m going to miss again. Watch.'] },
];
export const NOTICE = 'Today: Clear skies. Mild contentment. The seventh bell will be the last. Thank you for not asking.';
/** What the four say if you happen to meet them inside the tower. Rare. after: once the story is finished. */
export const VISITS = {
  aren: { L: [5, 2, 1], lines: [['I came for the view. A light looks different when somebody else is keeping it.', 'Don’t tell the café I said so, but the coffee on Earth-770 is worse.'], ['I watched one of your auctions from the back row. A man paid double and danced. I’ve been thinking about it all day.', 'If the ring calls you, go when you’re ready, not when you’re told.']], after: [['The ring is getting dusty. Good.', 'I might bid on something. I have never owned anything I didn’t need.']] },
  rowan: { L: [4, 1, 3], lines: [['I’m not here officially. I don’t have an official. That’s rather the point.', 'If you see Edda, tell her I’m resting. Don’t tell her where.'], ['Your staff carry chairs up four floors and nobody asks them to be a god about it. I like it here.', 'Nothing’s decided on Earth-110. Anyone who says otherwise is selling something.']], after: [['Public debates. Every week. I’ve lost three. I’m told I lose well.', 'The seat’s still empty. People have started using it for coats.']] },
  edda: { L: [3, 2, 5], lines: [['I collect maps with mistakes in them. The mistakes are where someone went and looked.', 'Rowan is here, isn’t he? He always thinks he’s hiding.'], ['Nobody holds Earth-110. Say it slowly. It’s a lovely sentence.', 'Your gallery has empty cases. Leave one empty. It gives people somewhere to put an idea.']], after: [['I won an argument yesterday and changed my mind this morning. Nobody rang a bell about it.', 'I’m buying a boat. For lessons.']] },
  alex: { L: [1, 5], lines: [['Do not get up. I only wished to see the room.', 'Every person here is uncertain. How do you all bear it so cheerfully?'], ['I know what the next lot will fetch. I will not tell you. Consider that a courtesy between professionals.', 'We will speak again, somewhere quieter.']], after: [['I guessed the price of a lamp this morning. I was wrong by half.', 'I find I would like to try again tomorrow.']] },
};
// ---------- BEACON CHAPTER PASS: "The Long Watch". An original side story written for AUCTION MASTERS. It does not retell Part 13 and is not canon.
export const BEACON = [
  { id: 'b1', name: 'The Island', note: 'Aren needs somebody who can carry oil and ask questions.' },
  { id: 'b2', name: 'Keep the Light', note: 'One night, four waves, one lamp.' },
  { id: 'b3', name: 'The Gloam', note: 'What the light has been holding back.' },
];
Object.assign(SCENES, {
  b1: { set: 'gate', cast: { you: [0, 2.6, Math.PI], aren: [0, -2.0, 0] }, lines: [
    L('aren', 'I need a favour, and it’s a dull one. Somebody has to mind a light for a night.', { act: 'talk', cam: [[2.2, 1.7, 0.4], [0, 1.45, -2.0]] }),
    L('you', 'You keep a light for a living.', { act: 'think', cam: [[-1.6, 1.6, 0.6], [0, 1.4, 2.6]] }),
    L('aren', 'I do. I’ve also been awake for four days. I’m told that’s how lights go out.', { act: 'shrug', cam: [[1.1, 1.6, -0.4], [0, 1.5, -2.1]] }),
    L('aren', 'It’s a small island on Earth-770. Find three jars of oil, talk to anyone who’s up, and meet me at the tower door.', { act: 'point', cam: [[3.6, 2.0, 3.6], [0, 1.5, -2]] }) ] },
  b2: { set: 'shore', cast: { you: [0.9, 9.6, 0], aren: [-0.6, 10.6, Math.PI] }, lines: [
    L('aren', 'That’s all of it? Good. Up there the lamp drinks faster when things are near it.', { act: 'talk', cam: [[-2.9, 1.7, 8.7], [-0.5, 1.45, 10.5]] }),
    L('you', 'Things.', { act: 'think', cam: [[-1.0, 1.6, 11.4], [0.9, 1.4, 9.6]] }),
    L('aren', 'Dimmers. They aren’t wicked. They’re what you get when nobody looks at the dark for a while. Knock them down, then stand by the lamp and let it catch its breath.', { act: 'shrug', cam: [[-2.1, 1.6, 9.0], [-0.55, 1.5, 10.6]] }),
    L('aren', 'If it goes out, light it again. That’s the whole job. That has always been the whole job.', { act: 'nod', cam: [[4.4, 2.2, 6.0], [0, 1.8, 11]] }) ] },
  b3: { set: 'light', cast: { you: [2.2, 4.4, Math.PI * 1.15], aren: [-1.8, 4.2, Math.PI * 0.8] }, lines: [
    L('aren', 'You hear that? It’s stopped raining. It hasn’t stopped raining.', { act: 'think', cam: [[0.6, 1.7, 7.2], [-1.8, 1.5, 4.2]] }),
    L('', 'Out past the railing the dark leans in, the way a tall person leans over a desk.', { cam: [[3.5, 2.2, 7.5], [-2, 3.4, -7]] }),
    L('you', 'How big is it?', { act: 'point', cam: [[0.2, 1.6, 6.4], [2.2, 1.45, 4.4]] }),
    L('aren', 'As big as you let it be. I’ll hold the door. You hold the light.', { act: 'nod', cam: [[0.5, 1.6, 6.0], [-1.8, 1.5, 4.2]] }) ] },
  b4: { set: 'shore', cast: { you: [1.2, 5.6, 2.6], aren: [-0.4, 6.4, 1.9] }, lines: [
    L('', 'Morning. The island looks smaller, and the sea looks like a sea.', { cam: [[9, 4.2, -9], [0, 3.2, 12]] }),
    L('aren', 'I slept. Can you believe it? I slept through the whole thing.', { act: 'stretch', cam: [[1.0, 1.6, 4.4], [-0.4, 1.45, 6.4]] }),
    L('you', 'It went out twice.', { act: 'shrug', cam: [[-0.6, 1.6, 4.6], [1.2, 1.4, 5.6]] }),
    L('aren', 'And?', { cam: [[0.8, 1.6, 4.9], [-0.4, 1.5, 6.4]] }),
    L('you', 'I lit it again.', { act: 'nod', cam: [[-0.2, 1.6, 4.4], [1.2, 1.45, 5.6]] }),
    L('aren', 'Then you know everything I know. Take the lantern. It’s yours, you’ve earned it, and I have eleven of them.', { act: 'clap', cam: [[4.2, 2.1, 1.6], [0.2, 1.4, 6.2]] }) ] },
});
export const SHORE = [
  { id: 'fisher', name: 'Night Fisher', at: [6.5, -13, 2.6], look: 'citizen_b', col: '#4d6b7a', a: ['Fish don’t mind the dark. It’s the coming home that needs a light.', 'There’s a jar by the upturned boat. I was using it as a seat.'], b: ['Best catch in months. I could see what I was doing.', 'Tell the keeper there’s breakfast.'] },
  { id: 'baker2', name: 'Lamplighter’s Aunt', at: [-9.2, 5.6, 1.2], look: 'citizen_d', col: '#8a5a4a', a: ['Oil? Behind the red house, unless the cat has moved it. The cat can’t move it. I say that every time.', 'You’re not from here. You’re standing like someone who’s waiting to be sold something.'], b: ['You did well. I watched from the window, with the kettle on.', 'The cat has moved the jar. I owe somebody an apology.'] },
  { id: 'kid', name: 'Girl Who Counts', at: [9.6, 2.2, -1.2], look: 'citizen_c', col: '#c99a3f', a: ['The light goes round every nine seconds. I count it so I can sleep.', 'Yesterday it was ten once. I didn’t like that.'], b: ['Nine. Nine. Nine. Nine.', 'I’m only checking. I trust you.'] },
];
export const JARS = [[8.6, -10.6], [-15.4, 7.0], [14.6, 5.8]];

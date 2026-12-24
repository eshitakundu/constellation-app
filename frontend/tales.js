/* How twelve constellations got there, six pages each. Slots: {name}, {friend}, {akind},
   and from the name's own stars {stars}, {bright}, {place}, and {when}, which is
   when the light we see left the bright one. */
(function (root) {
  "use strict";
  const tales = {
    moth: {
      title: "The Moth Who Took a Bite of the Night",
      pages: [
        "Once a king found that a moth called {name} had eaten his velvet cloak, one hole at a time, until it looked like the night. He made {name} a duke. {name} only wondered what the real one tasted like.",
        "So {name} went out of the window and took one small bite of the sky. It was dark, and soft, and a little like blackcurrant. Light came through the hole. That hole was {bright}. It has never been mended.",
        "“That was the night,” said somebody. It was {friend}, {akind}, who had seen everything. {name} tried to look like a duke. “It had a hole in it when I got here,” said {name}, with a full mouth.",
        "“One hole is an accident,” said {friend}. “But {stars}, in the right places, is a constellation.” So they went up and down by {place}, feeling for the best bit, and talking in low voices, like people choosing curtains.",
        "There was only one word {name} could spell. {name} ate it, one hole to a letter, while {friend} said left a bit. They stood back, and it was a moth. “Is it meant to be like that?” asked a fox. “Yes,” they said together.",
        "Everybody said how nice the new stars looked, and had they taken long. “Ages,” said {name}. {friend} looked at the ceiling. Then {name} blew out the candle, and slept the deep sleep of somebody who has got away with it.",
      ],
    },
    owl: {
      title: "The Owl Who Was Never Asked",
      pages: [
        "High in a tree full of clocks sat an owl called {name}, who knew the answer. The question was: what do you call those stars over there, by {place}? {name} had been ready since clocks were invented. Nobody had asked.",
        "Thinking the trouble might be the tree, {name} went and sat on a signpost, right underneath the stars in question. “Ask me something,” said {name} to the dark. The Moon looked as if it might, and then thought better of it.",
        "“Excuse me,” said {akind} called {friend}. {name} stood up very straight. This was it. “Is this the way to the ferry?” It was. That was an answer, certainly, but it was not the answer.",
        "They went together, since {name} knew the way. {friend} asked whether trees get bored, and who invented Tuesday. {name} knew both. On the jetty {friend} stopped and looked up. “And what’s that one called?” said {friend}. “The one like an owl?”",
        "“{name},” said {name}. It sounded splendid out loud. {friend} looked at the stars, and at {name}, and at the stars. It was a remarkable likeness. “And what’s your name?” said {friend}. It was the same answer. It had been worth the wait.",
        "Back among the clocks, {name} had nothing left to say, and enjoyed it very much. {friend}, who had missed the ferry, sat on the next branch saying “{bright}” over and over, so as not to lose it. “What time is it?” said {friend}. “Late,” said {name}.",
      ],
    },
    jellyfish: {
      title: "The Jellyfish Who Lived with the Moon",
      pages: [
        "Far out at sea, a jellyfish called {name} lived with the Moon. It was the Moon’s reflection, really. Everybody in the sea knew this except {name}, and everybody had agreed, without holding a meeting, to say nothing.",
        "One night {name} climbed out on a rock to choose a star to give the Moon. {name} rather liked {bright}. But there, not far away, was another Moon. It had the same face. {name} sat down to think.",
        "“Do you see that?” said {name}. {friend}, {akind} who happened to be passing in a small boat, looked at the sky, and at the sea, and at {name}, and saw what the matter was. {friend} took a breath.",
        "“That,” said {friend}, “is the reflection.” “Oh,” said {name}, and felt sorry for it, up there with only stars to talk to, and all of them so far off. “We could wave.” So they rowed out to the middle and waved.",
        "Nobody had ever waved to the Moon before. It asked {friend} who that was. Then it hung up {stars} by {place}, in the shape of a jellyfish, and called it {name}, so as to have somebody to wave to on the way past.",
        "So now there was one {name} in the sky and one in the sea. Everybody down there agreed, without holding a meeting, that the top one must be the reflection. {friend} rowed home gently, so as not to break anything. The Moon stayed right to the end.",
      ],
    },
    whale: {
      title: "The Whale Who Kept a Light On",
      pages: [
        "There used to be two lighthouses here. A whale called {name} swallowed the other one, by accident, while yawning. It still worked. Ships steered by the light behind {name}’s teeth, and got home. {name} had not slept since.",
        "It is hard to sleep with the light on, and harder when it is on inside you. {name} tried the bottom of the sea, where it is always dark. It stopped being dark when {name} got there. Several fish asked if it was morning.",
        "“You look tired,” said {friend}, {akind} with good manners, and did not follow it with a question about fog. {name} opened wide and showed {friend} the light, the stairs, and the keeper, who waved.",
        "“Ships only want something bright that stays put,” said {friend}. “Does it have to be you?” {name} had never asked. They looked for something higher. They looked up as far as {place}, where there was a space about the size of a whale.",
        "{bright} could start at once. It had sent its light off {when}, in case. The others drew up around it in the shape of a whale, and signed it {name}, so no sailor would think it was the wrong lighthouse. A fox tested it from the pier.",
        "Now the ships could steer by {stars}. So {friend} said goodnight, and {name} asked the keeper to put out the big light. It was beautifully dark. Then {name} asked the keeper to leave on the little one, on the stairs.",
      ],
    },
    snail: {
      title: "The Snail Who Was Winning",
      pages: [
        "Here is the news from the race. In the year 602 a snail called {name} set off against the dawn, and tonight {name} is still running. The dawn is said to be close. {name} has not looked round.",
        "Conditions were good: dark, damp, and downhill later. Overhead went some light from {bright}, which had set off {when} and was coming the same way. {name} wished it luck, and did not speed up.",
        "“Who’s winning?” called {name}, not stopping. The question was put to {friend}, {akind}, who looked at {name}, and then looked carefully all round the sky for the dawn. “Well,” said {friend}, “I can’t see anybody else.”",
        "{friend} came along for the next stretch, to set the pace. They passed a tree. Some time later they passed another tree. In between, the light from {bright} had gone a billion miles. “Show-off,” said {friend}.",
        "In a long race somebody ought to put up the score. The stars did it, over by {place}: one snail, first, and the name, {name}. The light from {bright} got in just afterwards, and was very nice about it. A fox sat down to watch.",
        "{name} ended the night eleven inches further on, which is a good night, and lay down underneath those stars, so as not to lose the place. {friend} kept a look-out behind. There was no sign of the dawn. It wasn’t even up yet.",
      ],
    },
    cat: {
      title: "The Cat Who Would Not Move",
      pages: [
        "Regarding the map of the heavens: a cat called {name} was sitting on it. The astronomers needed it to draw the stars on, and had said please. They had said it in Latin. {name} looked out over the rooftops and got heavier.",
        "So the astronomers drew round the edges. That night {name} went out on the roof to inspect the sky. It was all there, very neat, except by {place}, where there was a large dark patch in the shape of a cat.",
        "“They’ve missed a bit,” said {friend}. This was {akind} with some experience of maps. “They have not,” said {name}. “That’s me.” They both studied it. It was a good likeness, particularly the way it wasn’t moving.",
        "“Somebody will trip over that,” said {friend}. They went round by the chimneys to see it from the other side. From the other side it was also in the way. So {friend} knocked at a skylight. Had the astronomers any stars left over?",
        "They had {stars}. By midnight these were pinned all round the gap, with {bright} where nobody could miss it, and a label, as there would be on wet paint. The label said {name}. A fox came to look, and very sensibly went round.",
        "{name} went home, turned round three times, and settled. {friend} had just one more thing to do before bed, which was to add the new stars to the map. It was important, and it was already late, and {name} was sitting on it.",
      ],
    },
    swan: {
      title: "The Swan Who Tried On a Crown",
      pages: [
        "In the middle of the lake sat a swan called {name} in somebody else’s crown. It was set with stars, and they were real ones. {name} had only wanted to know how it felt. It felt correct. That was three weeks ago.",
        "Nobody mentions it about crowns, but you cannot tuck your head in. {name} tried it on the left side, and then on the right. Something came loose, and went up past the trees. It was {bright}, the big one from the front.",
        "“Is that yours?” said {friend}. “It is now,” said {name}. {friend} was {akind}, and not easily impressed. “May I?” said {friend}, and put it on. It was correct on {friend} too, which {name} had not expected.",
        "They took turns with it round the lake, one lap each. Whoever had the crown bowed to the ducks, and at every bow another star got away. By midnight they were arguing about whose turn it wasn’t.",
        "Meanwhile the castle had looked up. There were its missing stars, by {place}, in the exact shape of the swan who had them last, with a name to it: {name}. You could not have a clearer notice. {name} asked if there were copies.",
        "{name} promised to give the rest back in the morning. Then {name} found out that if you hold your neck just so, and have {friend} to lean on, you can sleep in a crown. The castle thought the stars looked better where they were.",
      ],
    },
    koi: {
      title: "The Koi Who Went Up",
      pages: [
        "Up went a koi called {name}, up a waterfall, to see the stars close to. At the top was another waterfall. So up went {name}. At the top of that one was, well. You see how the day was going.",
        "Above the ninth waterfall there was a flat rock, and above the rock there were the stars, exactly as far off as before. {name} looked about for the next bit. There did not seem to be a next bit.",
        "“Is this the top?” said {name}. “I was going to ask you,” said {friend}, {akind} who had come up the other side. They compared waterfalls. {friend} had had eleven. Each one, they agreed, had looked like the last.",
        "They searched the rock to make certain. They looked underneath {friend}, and there was the small wet place where all the waterfalls began. It was the size of a plate, and it had {bright} in it, shining. So that was close to. They were delighted.",
        "Naturally there was a visitors’ book. It was the sky. {name} signed it over by {place}, one star to a letter: {name}. It came out rather like a fish. {friend} blotted it. Under Remarks, {name} put: “Steep.”",
        "Down was the same waterfalls, only quicker. At the bottom lay a flat bit of water, with {stars} in it, spelling {name}. “Again?” said {friend}. “Tomorrow,” said {name}, and lay down among them. They had come all that way too.",
      ],
    },
    stag: {
      title: "The Stag Who Minded Lost Things",
      pages: [
        "Lost stars go to a stag called {name}, who keeps them in a pair of antlers at the edge of the wood. To get yours back you must show the ticket. Nobody has ever had the ticket. {name} is very good about it.",
        "One night nobody came at all. {name} stood there with both antlers full, and gave a small cough, and the stars jingled. Somebody had handed in {bright} {when}, and it was still waiting. It had not occurred to people to ask a stag.",
        "“I’ve lost something,” said {friend}, {akind} in a bit of a state. “Colour?” said {name}. {friend} couldn’t say. “Size?” {friend} couldn’t say that either. {name} looked along all the shelves. “Show me where you last had it.”",
        "They went back through the wood, looking under every fern. They found a glove, a spoon, and somebody’s good scissors. Where the trees stopped, {friend} stopped. “I know where I am,” said {friend}. “That’s what it was. I’d lost my way.”",
        "“What you need,” said {friend}, “is a sign.” So {name} hung up {stars} from the antlers, {bright} first: one stag, and {name} in good clear letters, so people would know where to ask. A fox came at once, about a scarf.",
        "They came all night. You go towards {place}, and stop at the stag. Not one of them had the ticket. If there is anything you couldn’t find today, {name} has it. It will be quite safe there until the morning.",
      ],
    },
    beetle: {
      title: "The Beetle Who Worked Nights",
      pages: [
        "Every evening a beetle called {name} rolls the Moon up a hill, and all the stars come out to look at it. Every morning {name} lets go. The hours are poor, but it is outdoors, and the Moon is no trouble.",
        "At the top there was always a sandwich. That night {name} looked at it and thought: I have only ever seen the Moon from underneath. The stars seem to like it. But I have never asked what it is for.",
        "“Need a hand?” said {friend}, {akind} with a free evening. “No, thank you,” said {name}, very glad to be asked. “But you go about at night. When that’s up there. Does it do anything?”",
        "{friend} thought it would be quicker to show than tell. Down in the valley there was a silver river, and a silver road, and somebody walking home along it without a lantern. There was {friend}, not bumping into anything. “Oh,” said {name}.",
        "“Do they know it’s you?” said {friend}. They did not. The stars were mortified. They had thought the Moon just came up. So {stars} got together by {place}, and there it was, for everybody to see: one beetle, and, in good clear letters, {name}.",
        "{name} gave {friend} half the sandwich, and they looked at it for some time. {bright} was particularly well done. It was a good job, and it was finished. Far down in the valley a door opened, and closed, and somebody was home.",
      ],
    },
    octopus: {
      title: "The Octopus Who Was Expecting a Letter",
      pages: [
        "Dear {friend}, I am an octopus called {name}, and I am writing you eight letters at once. Seven are going by post. This one is going by starlight, which is slower, but it never gets wet. Do write back. Yours, {name}.",
        "Dear {friend}, No answer yet. I have come ashore to see if the post is stuck. I have had all eight arms in the pillar box. I look towards {place} each night, but that one won’t be here for ages. Yours, {name}.",
        "Dear {friend}, You are standing in front of me as I write this. How well you look. You are {akind}, which I should have put on the envelope. You say no letters ever came. I have just looked in my bag. Ah.",
        "Dear {friend}, Thank you for carrying half the post. I am writing as we go, so excuse the wobble. That was a lamp-post. You have read all seven, and laughed at one. You ask what became of the eighth. Yours, {name}.",
        "Dear {friend}, Look up. That’s it, by {place}. It has {stars} in it, one to a letter, and it says {name}. The light left {bright} {when}, so I was early for once. A fox is reading it too. Yours, as above.",
        "Dear {name}, All your letters are lovely, even the weather. The one in the sky is best. I can read it from bed. I did mean to write sooner. Now put down the pens and go to sleep. Yours, {friend}. P.S. Tell me when you’re home.",
      ],
    },
    serpent: {
      title: "The Serpent Who Forgot the Secret",
      pages: [
        "Somebody once asked a serpent called {name} to guard a secret. {name} said certainly, and curled round the keyhole, and forgot what it was. It could have been anything. So {name} guarded the steps as well, and some of the moss.",
        "On clear nights {name} went round the garden and tried to remember. It was about somebody. It was something to do with the stars. There may have been cake. {name} guarded the pond while thinking, and also the Moon, in case it was that.",
        "“What are you guarding?” said {friend}. “I can’t say,” said {name}, which was true. {friend}, {akind} trying to look ordinary, asked what day it was, and gave a small jump. “Come this way,” said {friend}. “For no reason.”",
        "They went the long way, twice round the maze. “Lovely hedges,” said {friend} in a loud voice, and kept looking up at {place}. {name} guarded {friend}, to be safe. “{bright} is late,” said {friend}. “I mean, nice evening.”",
        "“Now!” said {friend}, and out came {stars}, and there was {name}, right across the sky. {bright} had set off {when}, to be in time. That was the secret. Nobody could have kept it from {name} better than {name}.",
        "There was cake. {name} took a slice home, curled round the keyhole, and thought: I must remember this. By midnight it had gone completely. {friend} doesn’t mind a bit. The stars have promised to do the same one again tomorrow.",
      ],
    },
  };
  root.Tales = tales;
  if (typeof module !== "undefined") module.exports = tales;
})(globalThis);

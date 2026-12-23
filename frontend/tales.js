/* Twelve bedtime tales, six pages each. Slots: {name}, {friend}, {kind}, {akind}. */
(function (root) {
  "use strict";
  const tales = {
    moth: {
      title: "The Moth Who Took a Bite of the Night",
      pages: [
        "Once a king found that his velvet cloak had been eaten by a moth called {name}, one hole at a time, until it looked like the night. He made {name} a duke. There was no castle. There was a candle.",
        "One evening, still a little hungry after supper, {name} went out of the window. It was dark out there, and soft, and nobody seemed to be wearing it. {name} took one small bite of the sky. Light came through.",
        "“That was the night,” said somebody. It was {friend}, {akind}, who had seen everything. {name} tried to look like a duke. “It had a hole in it when I got here,” said {name}, with a full mouth.",
        "“One hole is an accident,” said {friend}. “A great many holes is a pattern.” So they went up and down the night together, feeling for the best bit, and talking in low voices, like people choosing curtains.",
        "There was only one word {name} could spell. {name} ate it, letter by letter, while {friend} said left a bit. It came out very well. “Is it meant to be like that?” asked a fox. “Yes,” they said together.",
        "Everybody said how nice the sky looked, and had it taken long. “Ages,” said {name}. {friend} looked at the ceiling. Then {name} blew out the candle and slept the deep sleep of somebody who has got away with it.",
      ],
    },
    owl: {
      title: "The Owl Who Was Never Asked",
      pages: [
        "High in a tree full of clocks sat an owl called {name}, who knew the answer. It was a good one. {name} had kept it ready since clocks were invented, and dusted it on Sundays. Nobody had asked.",
        "Thinking the trouble might be the tree, {name} went and sat on a signpost, where people have questions. “Ask me something,” said {name} to the dark. The Moon looked as if it might, and then thought better of it.",
        "“Excuse me,” said {akind} called {friend}. {name} stood up very straight. This was it. “Is this the way to the ferry?” It was. That was an answer, certainly, but it was not the answer.",
        "They went together, since {name} knew the way. {friend} asked whether trees get bored, and who invented Tuesday. {name} knew both. On the jetty {friend} stopped. “I should have asked before,” said {friend}. “What is your name?”",
        "“{name},” said {name}. So that was what the answer was. It sounded splendid out loud. The sky, which never forgets a face but is hopeless with names, wrote it down at once, in case anybody asked again.",
        "Back among the clocks, {name} had nothing left to say, and enjoyed it very much. {friend}, who had missed the ferry, was on the next branch. “What time is it?” said {friend}. {name} looked at all the clocks. “Late,” said {name}.",
      ],
    },
    jellyfish: {
      title: "The Jellyfish Who Lived with the Moon",
      pages: [
        "Far out at sea, a jellyfish called {name} lived with the Moon. It was the Moon’s reflection, really. Everybody in the sea knew this except {name}, and everybody had agreed, without holding a meeting, to say nothing.",
        "One night {name} climbed out on a rock to find a present for the Moon, and looked up, and there was another one. It was the same size. It had the same face. {name} sat down to think.",
        "“Do you see that?” said {name}. {friend}, {akind} who happened to be passing in a small boat, looked at the sky, and at the sea, and at {name}, and saw what the matter was. {friend} took a breath.",
        "“That,” said {friend}, “is the reflection.” “Oh,” said {name}, and felt sorry for it, all that way up with nobody to talk to. “We could wave.” So they rowed out to the middle and waved. {name} had plenty to do it with.",
        "The Moon had been up there a long time, lighting things, and nobody had ever waved. It hardly knew where to look. It asked {friend} who that was, and hung {name}’s name up close by, in stars, for company.",
        "“You will never guess,” said {name}, and told the Moon in the water all about it, including the dull parts. {friend} rowed home very gently, so as not to break anything. The Moon in the water stayed right to the end.",
      ],
    },
    whale: {
      title: "The Whale Who Kept a Light On",
      pages: [
        "There used to be two lighthouses here. A whale called {name} swallowed the other one, by accident, while yawning. It still worked. Ships steered by the light behind {name}’s teeth, and got home. {name} had not slept since.",
        "It is hard to sleep with the light on, and harder when it is on inside you. {name} tried the bottom of the sea, where it is always dark. It stopped being dark when {name} got there. Several fish asked if it was morning.",
        "“You look tired,” said {friend}, {akind} with good manners, and did not follow it with a question about fog. {name} opened wide and showed {friend} the light, the stairs, and the keeper, who waved.",
        "{friend} thought about it, all along the harbour wall. “Ships only want something bright that stays put,” said {friend}. “Does it have to be you?” {name} had never asked. They looked for something higher. They looked quite a long way up.",
        "The stars were not busy. They drew up in the shape of a whale and spelled out {name}, so that no sailor would think it was the wrong lighthouse. A fox tested it from the pier. It could be read for miles.",
        "So {friend} said goodnight, and {name} asked the keeper to put out the big light. It was beautifully dark. {name} lay in it for a minute. Then {name} asked the keeper to leave on the little one, on the stairs.",
      ],
    },
    snail: {
      title: "The Snail Who Was Winning",
      pages: [
        "Here is the news from the race. In the year 602 a snail called {name} set off against the dawn, and tonight {name} is still running. The dawn is said to be close. {name} has not looked round.",
        "Conditions on the road were good: dark, damp, and downhill later. But there was no crowd on this stretch, and no clock. After all these centuries {name} had begun to wonder, only slightly, what the score was.",
        "“Who’s winning?” called {name}, not stopping. The question was put to {friend}, {akind}, who looked at {name}, and then looked carefully all round the sky for the dawn. “Well,” said {friend}, “I can’t see anybody else.”",
        "{friend} came along for the next stretch, to set the pace. They passed a tree. Some time later they passed another tree. A milestone put up a fight. “You’re flying,” said {friend}, who had stopped for lunch and caught up.",
        "In a long race somebody ought to put up the score. The stars did it, in large letters, with the leader’s name at the top: {name}. There was no second place to report. A fox sat down to watch the finish.",
        "{name} ended the night eleven inches further on, which is a good night, and lay down on the road, so as not to lose the place. {friend} kept a look-out behind. There was no sign of the dawn. It wasn’t even up yet.",
      ],
    },
    cat: {
      title: "The Cat Who Would Not Move",
      pages: [
        "Regarding the map of the heavens: a cat called {name} was sitting on it. The astronomers needed it to draw the stars on, and had said please. They had said it in Latin. {name} looked out over the rooftops and got heavier.",
        "So the astronomers drew round the edges. That night {name} went out on the roof to inspect the work. It was all there, very neat, except in the middle, where there was a large dark patch in the shape of a cat.",
        "“They’ve missed a bit,” said {friend}. This was {akind} with some experience of maps. “They have not,” said {name}. “That’s me.” They both studied it. It was a good likeness, particularly the way it wasn’t moving.",
        "“Somebody will trip over that,” said {friend}. They went round by the chimneys to see it from the other side. From the other side it was also in the way. So {friend} knocked at a skylight, and had a word with the astronomers.",
        "By midnight there were stars all round the gap, and a label on it, as there would be on wet paint. The label said {name}. A fox came to look, and very sensibly went round.",
        "{name} went home, turned round three times, and settled. {friend} had just one more thing to do before bed. It was important, and it was already late, and {name} was sitting on it.",
      ],
    },
    swan: {
      title: "The Swan Who Tried On a Crown",
      pages: [
        "In the middle of the lake, where everyone could see, sat a swan called {name} in somebody else’s crown. {name} had only wanted to know how it felt. It felt correct. That was three weeks ago.",
        "There was one difficulty. Nobody mentions it about crowns, but you cannot tuck your head in. {name} went round and round the lake at bedtime, tired and magnificent, and tried it on the left side, and then on the right.",
        "“Is that yours?” said {friend}. “It is now,” said {name}. {friend} was {akind}, and not easily impressed. “May I?” said {friend}, and put it on. It was correct on {friend} too, which {name} had not expected.",
        "They took turns with it round the lake, one lap each. Whoever had the crown bowed to the ducks. Whoever did not had a cool head and a lovely time. By midnight they were arguing about whose turn it wasn’t.",
        "Meanwhile the castle had found the empty cushion, and put up a notice where nobody could miss it. WANTED, it said, and there in stars was the swan, and there was the name, {name}. {name} asked if there were copies.",
        "{name} promised to give it back first thing in the morning. Then {name} found out that if you hold your neck just so, and have {friend} to lean on, it is quite possible to sleep in a crown. Nobody told the castle.",
      ],
    },
    koi: {
      title: "The Koi Who Went Up",
      pages: [
        "Up went a koi called {name}, up a waterfall, to see what was at the top. At the top was another waterfall. So up went {name}. At the top of that one was, well. You see how the day was going.",
        "Above the ninth waterfall there was a flat rock, and above the rock there was only the night. {name} looked about for the next bit. There did not seem to be a next bit. It was very quiet without the splashing.",
        "“Is this the top?” said {name}. “I was going to ask you,” said {friend}, {akind} who had come up the other side. They compared waterfalls. {friend} had had eleven. Each one, they agreed, had looked like the last.",
        "They searched the rock to make certain. They looked behind the fern. They looked underneath {friend}, and there was the small wet place where all the waterfalls began. It was about the size of a plate. They were delighted.",
        "Naturally there was a visitors’ book. It was the sky. {name} signed it right across, because there was plenty of room, and because of the nine waterfalls. {friend} blotted it. Under Remarks, {name} put: “Steep.”",
        "Down was the same waterfalls, only quicker. “Again?” said {friend}, at the bottom. “Tomorrow,” said {name}. There would be another waterfall tomorrow. There generally is. But this was a flat bit, and {name} lay on it.",
      ],
    },
    stag: {
      title: "The Stag Who Minded Lost Things",
      pages: [
        "Lost stars go to a stag called {name}, who keeps them in a pair of antlers at the edge of the wood. To get yours back you must show the ticket. Nobody has ever had the ticket. {name} is very good about it.",
        "One night nobody came at all. {name} stood at the counter with both antlers full, and gave a small cough, and the stars jingled. Everywhere people were looking under sofas. It had not occurred to them to look for a stag.",
        "“I’ve lost something,” said {friend}, {akind} in a bit of a state. “Colour?” said {name}. {friend} couldn’t say. “Size?” {friend} couldn’t say that either. {name} looked along all the shelves. “Show me where you last had it.”",
        "They went back through the wood, looking under every fern. They found a glove, a spoon, and somebody’s good scissors. Where the trees stopped, {friend} stopped. “I know where I am,” said {friend}. “That’s what it was. I’d lost my way.”",
        "“What you need,” said {friend}, “is a sign.” So {name} hung up all the stars that nobody had called for: one stag, and {name} in bright letters, so people would know where to ask. A fox came at once, about a scarf.",
        "They came all night, and not one of them had the ticket. {friend} stamped them anyway. Now it is quiet in the wood. If there is anything you couldn’t find today, {name} has it. It will be quite safe there until the morning.",
      ],
    },
    beetle: {
      title: "The Beetle Who Worked Nights",
      pages: [
        "Every evening a beetle called {name} rolls the Moon up a hill. Every morning {name} lets go. The hours are poor, but it is outdoors, and the Moon is no trouble. It sleeps most of the way.",
        "At the top there was always a sandwich. That night {name} looked at it and thought: I have only ever seen the Moon from underneath. I have never asked what it is for. I do hope somebody is using it.",
        "“Need a hand?” said {friend}, {akind} with a free evening. “No, thank you,” said {name}, very glad to be asked. “But you go about at night. When that’s up there. Does it do anything?”",
        "{friend} thought it would be quicker to show than tell. Down in the valley there was a silver river, and a silver road, and somebody walking home along it without a lantern. There was {friend}, not bumping into anything. “Oh,” said {name}.",
        "“Do they know it’s you?” said {friend}. They did not. The sky was mortified. It had thought the Moon just came up. It put things right that same night, in stars: one beetle, and, in good clear letters, {name}.",
        "{name} gave {friend} half the sandwich. It was a good job, and it was done. Tomorrow it would all need doing again, like the washing-up. Far down in the valley a door opened, and closed, and somebody was home.",
      ],
    },
    octopus: {
      title: "The Octopus Who Was Expecting a Letter",
      pages: [
        "Dear {friend}, I am an octopus called {name}, and I am writing you eight letters at once. This is the good one. The others are mostly about the weather, which down here is wet. Do write back. Yours, {name}.",
        "Dear {friend}, No answer yet. I have come ashore to see if the post is stuck. I have had all eight arms in the pillar box. I expect you are busy. I am not counting the days. It is nineteen. Yours, {name}.",
        "Dear {friend}, You are standing in front of me as I write this. How well you look. You are {akind}, which I should have put on the envelope. You say no letters ever came. I have just looked in my bag. Ah.",
        "Dear {friend}, Thank you for carrying half the post. I am writing as we go, so excuse the wobble. That was a lamp-post. You have read four already, and laughed at one. I shall not ask which. Which? Yours, {name}.",
        "Dear {friend}, You asked where to send a reply, so I have put my name at the top, as one should, in stars, which don’t run. It says {name}. I am generally underneath. A fox is reading this too. Yours, as above.",
        "Dear {name}, All eight letters are lovely, even the weather. I have put them where I can see them. I did mean to write sooner. Now put down the pens and go to bed. Yours, {friend}. P.S. Tell me when you’re home.",
      ],
    },
    serpent: {
      title: "The Serpent Who Forgot the Secret",
      pages: [
        "Somebody once asked a serpent called {name} to guard a secret. {name} said certainly, and curled round the keyhole, and forgot what it was. It could have been anything. So {name} guarded the steps as well, and some of the moss.",
        "On clear nights {name} went round the garden and tried to remember. It was about somebody. It was on a particular day. There may have been cake. {name} guarded the pond while thinking, and also the Moon, in case it was that.",
        "“What are you guarding?” said {friend}. “I can’t say,” said {name}, which was true. {friend}, {akind} trying to look ordinary, asked what day it was, and gave a small jump. “Come this way,” said {friend}. “For no reason.”",
        "They went the long way, twice round the maze. {friend} talked about hedges in a loud voice and kept looking at the sky. {name} guarded {friend}, to be safe. “Nearly ready,” said {friend}. “Nearly there, I mean.”",
        "“Now!” said {friend}, and there was {name}, in stars, right across the sky, name and all. That was the secret. It was a surprise, and it was for {name}, and nobody could have kept it from {name} better than {name}.",
        "There was cake. {name} took a slice home, curled round the keyhole, and thought: I must remember this. By midnight it had gone completely. {friend} doesn’t mind a bit. It means they can do the same one next year.",
      ],
    },
  };
  root.Tales = tales;
  if (typeof module !== "undefined") module.exports = tales;
})(globalThis);

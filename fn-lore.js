// Starter lore for The Four Nations: general knowledge of the world in an age four or five
// Avatar cycles before Aang. Offered on the Codex (Lore section): the party picks the pieces
// that suit the campaign, and each one is added as an ordinary entry, tagged "starter lore",
// that anyone can edit or strike out afterwards. Original writing, made for this campaign.
//
// Each piece: key (stable id), name, nation (water | earth | fire | air | spirit | none),
// gist (one line), detail (the entry text; [[Name]] links to another entry by its name),
// tags, links (keys of related pieces), rumour (true = hearsay, shown with a ?), when.

export const LORE_ERA = 'four or five Avatar cycles before Aang';

export const LORE = [
  // ---------------------------------------------------------------- the Avatar and the spirits
  { key: 'avatar-cycle', name: 'The Avatar Cycle', nation: 'spirit', tags: ['avatar'], links: ['avatar-state', 'spirit-world', 'fire-sages'],
    gist: 'One spirit, born again and again, each time into the next nation in turn.',
    detail: `Air, then Water, then Earth, then Fire, and round again. When an Avatar dies, the spirit is born anew in the next nation of the cycle, and that nation's elders go looking for the child. They often use an old test: a few keepsakes of past Avatars hidden among a heap of ordinary toys, to see which ones the child reaches for.

An Avatar learns their own element first, then spends their youth travelling to find masters of the other three. Nobody agrees on how many Avatars there have been. The oldest records argue with one another, and the oldest of all are only stories.

See also [[The Avatar State]] and [[The Spirit World]].` },

  { key: 'avatar-state', name: 'The Avatar State', nation: 'spirit', tags: ['avatar'], links: ['avatar-cycle'],
    gist: "When the Avatar's eyes blaze white, every past life fights alongside them.",
    detail: `Those who have seen it describe a voice made of many voices, and more power than any single bender could ever hold. It answers danger as much as it answers will, and an Avatar who hasn't learned to master it can do terrible harm before it lets go.

The sages teach one hard warning with it: an Avatar killed while in that state would end the cycle for good. There would be no Avatar after them, ever again.` },

  { key: 'spirit-world', name: 'The Spirit World', nation: 'spirit', tags: ['spirits'], links: ['avatar-cycle', 'spirit-places', 'koh'],
    gist: 'The world beside ours, home to spirits. The living mostly reach it in dreams.',
    detail: `It lies close by and out of reach. Spirits still cross into the mortal world wherever the line runs thin: old forests, deep water, high and lonely places, anywhere the land has been left alone a long time. On the solstices the line thins further, and things walk about in the open that are better left unmet.

Only the Avatar crosses at will, by meditating until the spirit steps out of the body. The body stays behind, breathing and helpless, so an Avatar's friends had better keep watch over it.` },

  { key: 'spirit-places', name: 'Spirits and Their Places', nation: 'spirit', tags: ['spirits'], links: ['spirit-world'],
    gist: "Fell a spirit's forest or foul its river, and the nearest village pays for it.",
    detail: `Most spirits ignore people entirely, and most people return the favour. The trouble starts when someone takes from a spirit's place without asking: timber from its grove, fish from its pool, stone from its hill. An angry spirit may carry off livestock, travellers or whole houses.

Villages near the old places leave offerings at the boundary, keep the old courtesies, and send for the Avatar only when nothing else has worked. Wise travellers ask permission out loud before taking anything, even if they feel silly doing it.` },

  { key: 'koh', name: 'Koh the Face Stealer', nation: 'spirit', tags: ['spirits'], links: ['spirit-world'], rumour: true, aliases: ['Koh'],
    gist: 'An ancient spirit said to take the face of anyone who shows him a feeling.',
    detail: `Stories from every nation agree on one rule, if on little else: in his presence, keep your face perfectly still. A flicker of fear, surprise or even delight, and he takes your face for his collection, and you go home without one, if you go home at all.

He is said to be very old and to know a great deal. The few sages who have ever needed to speak with him practised for years first.` },

  { key: 'lion-turtles', name: 'Lion Turtles', nation: 'spirit', tags: ['legends'], links: ['avatar-cycle'], rumour: true, when: 'Before the nations',
    gist: 'Island-sized turtles from the oldest stories, said to have given people the elements.',
    detail: `The oldest legends, older than any of the four nations, tell of great lion turtles carrying whole cities on their backs through a world overrun by wild spirits. They gave people the power of the elements to survive the wilds, and took it back when they came home.

No one living has seen one. Fishermen still name certain islands after them, and some of those islands have a way of not being where the charts left them.` },

  // ---------------------------------------------------------------- water
  { key: 'ocean-and-moon', name: 'The Ocean and the Moon', nation: 'water', tags: ['spirits', 'waterbending'], links: ['waterbending', 'water-tribes'],
    gist: 'Two great spirits who keep the tides. The first waterbenders learned by watching the moon.',
    detail: `The Northern Water Tribe holds that the spirits of the Ocean and the Moon live in their city in mortal shape: two fish, one dark and one pale, circling each other forever in a sacred pool at the city's heart. Few outsiders are ever shown it.

Waterbenders draw their strength from the moon. They are strongest under a full moon and weakest when it's dark, and no one with sense picks a fight with a waterbender at sea on a full-moon night.` },

  { key: 'waterbending', name: 'Waterbending', nation: 'water', tags: ['bending', 'waterbending'], links: ['ocean-and-moon', 'water-tribes', 'foggy-swamp'],
    gist: 'The art of flow and change: turn the blow aside, and carry it onward.',
    detail: `Waterbenders yield and redirect, then strike when the tide turns. They can draw water out of the air, out of snow and ice, out of plants and mud, so a waterbender is seldom truly unarmed, though a desert will test that.

The gentlest and most honoured part of the art is healing: guiding the water in a body to mend what's hurt. A good healer is welcome in any village in the world, including the ones that wouldn't let a waterbender through the front door for any other reason.` },

  { key: 'water-tribes', name: 'The Water Tribes', nation: 'water', tags: ['peoples'], links: ['waterbending', 'ocean-and-moon'],
    gist: 'Two peoples at the poles, North and South, with one language and one sea between them.',
    detail: `The North builds cities of carved ice and keeps its traditions close; its chiefs and elders take ceremony very seriously. The South lives in smaller towns and fishing camps scattered across the ice, quicker to welcome strangers and quicker to argue with them.

Both fish, hunt, sail and trade, and both measure wealth in boats, furs and the good opinion of their neighbours. A carved stone necklace given from one person to another is a promise of marriage, and treated as one.` },

  { key: 'foggy-swamp', name: 'The Foggy Swamp', nation: 'water', tags: ['places'], links: ['waterbending'], rumour: true,
    gist: "A great swamp where every root joins one tree, and visitors see the faces of people they've lost.",
    detail: `The people who live there say the whole swamp is one living thing, grown from a single enormous tree, and that time means little to it. They bend the water in the vines and the mud, and don't much care what the Water Tribes think of their manners.

Travellers who lose their way there tell of visions: someone they loved, someone they'll one day meet, someone they wronged. Most of them get lost on purpose the second time.` },

  // ---------------------------------------------------------------- earth
  { key: 'earthbending', name: 'Earthbending', nation: 'earth', tags: ['bending', 'earthbending'], links: ['oma-and-shu', 'earth-kingdom'],
    gist: 'The art of substance and patience: wait, listen, then strike once and hard.',
    detail: `Earthbenders stand their ground. The old teachers say the first of them learned from the badgermoles, great blind burrowers who feel their way through the world, and some earthbenders still swear they can feel footsteps through the soles of their feet.

Rock, sand, mud and clay can all be bent by those who learn their ways. Not metal, though: metal is earth refined until nothing is left in it for a bender to take hold of. Or so everyone says.` },

  { key: 'oma-and-shu', name: 'Oma and Shu', nation: 'earth', tags: ['legends'], links: ['earthbending'], rumour: true, when: 'Long ago',
    gist: 'Two lovers from feuding villages who learned earthbending from the badgermoles.',
    detail: `Their villages were at war, so they met in secret in the tunnels under the mountain between them, finding their way by moving the rock the way the badgermoles did. When Shu was killed in the fighting, Oma's grief shook the mountain and ended the war for good.

A city grew on the spot and took both their names, and its people still say that love can find its way through any dark. Lovers leave offerings at the old tunnel mouths, and are advised to bring a light.` },

  { key: 'earth-kingdom', name: 'The Earth Kingdom', nation: 'earth', tags: ['peoples'], links: ['earthbending', 'si-wong', 'tea'],
    gist: 'Vast, varied and proud: a king in Ba Sing Se, and a hundred local rulers who obey when it suits them.',
    detail: `The Earth Kingdom is less one country than a great many places that agree, most days, to belong to it. The king rules from Ba Sing Se, behind walls so great they're an argument in themselves. Out in the provinces, governors, lords and town elders keep their own laws and send their taxes late.

The roads are long and the bandits are real, and every region swears its own tea is the best in the world.` },

  { key: 'si-wong', name: 'The Si Wong Desert', nation: 'earth', tags: ['places'], links: ['library-sands', 'earth-kingdom'],
    gist: 'An ocean of sand where the sandbenders sail, and the unprepared die.',
    detail: `Sandbenders cross it on wind-driven sand-sailers, and they know every landmark the dunes haven't buried yet. They're hard bargainers and harder enemies, and they never forgive a theft.

Out there, water is worth more than coin. Carry more than you think you'll need, then a bit more. Some travellers go looking for [[The Library in the Sands]]; the sandbenders will sell you directions, and they'll be wrong.` },

  { key: 'library-sands', name: 'The Library in the Sands', nation: 'spirit', tags: ['legends', 'places'], links: ['si-wong', 'spirit-world'], rumour: true,
    gist: 'A vast library somewhere in the desert, kept by a great spirit who collects all knowledge.',
    detail: `Travellers' tales describe towers of carved stone rising out of the dunes, and halls of scrolls about everything ever known, kept by an ancient spirit of knowledge and its fox-like servants.

Visitors are said to be welcome if they bring something worth adding to the shelves, and banished for ever if they misuse what they find. Nobody who claims to have been there can quite find the way back.` },

  // ---------------------------------------------------------------- fire
  { key: 'firebending', name: 'Firebending', nation: 'fire', tags: ['bending', 'firebending'], links: ['dragons', 'great-comet', 'eclipses', 'sun-warriors'],
    gist: 'The art of breath and will, first learned from the dragons.',
    detail: `Fire comes from the breath and the body's own heat, not from anger, whatever hot-headed students believe. Fire fed by rage burns out fast and often takes its maker with it.

Firebenders draw their strength from the sun: strongest at midday and in high summer, weaker by night. The masters teach forms they say the dragons showed the first benders, and a dragon seen overhead is still the best of omens.` },

  { key: 'dragons', name: 'Dragons', nation: 'fire', tags: ['creatures'], links: ['firebending', 'sun-warriors'],
    gist: 'Great fire-breathers of the volcanic islands: proud, wise and revered.',
    detail: `Dragons still nest among the volcanoes of the Fire Nation, and the Fire Nation treats them with an awe it gives to nothing else, not even its own rulers. Harming one is unthinkable. Earning the trust of one is the stuff of legend.

It's said a dragon reads the heart of whoever stands before it, and that the fire it breathes over the worthy doesn't burn them at all. Nobody volunteers to test this.` },

  { key: 'great-comet', name: 'The Great Comet', nation: 'fire', tags: ['omens'], links: ['firebending'], when: 'About once a century',
    gist: 'About once a century a comet crosses the sky, and every firebender burns hotter while it passes.',
    detail: `Its passing lasts a few nights. The Fire Nation greets it with festivals; sensible people elsewhere stay indoors and hope nobody important is holding a grudge. Under the comet, a firebender can do things that would be impossible on any other day, and some do things they spend the next hundred years regretting.

It has had many names over the centuries. None of them has stuck.` },

  { key: 'eclipses', name: 'When the Sun Goes Dark', nation: 'fire', tags: ['omens', 'firebending'], links: ['firebending', 'ocean-and-moon'], rumour: true,
    gist: 'A whisper the Fire Nation never repeats: during an eclipse, firebending fails.',
    detail: `No one in the Fire Nation will confirm it, and most won't discuss it at all. But old stories from the other nations insist that while the moon covers the sun, a firebender's fire simply won't come, for as long as the shadow lasts.

Waterbenders, for their part, are said to fare badly on the darkest nights of the moon, and they don't care to talk about that either.` },

  { key: 'fire-sages', name: 'The Fire Sages', nation: 'fire', tags: ['factions'], links: ['avatar-cycle'],
    gist: "Priests of the Fire Nation's temples, keepers of its calendar and its conscience.",
    detail: `The sages tend the sacred flames, keep the old records, advise the nation's rulers and, when the cycle comes round to the Fire Nation, search for the newborn Avatar.

A ruler who listens to the sages is reckoned wise. A ruler who doesn't is reckoned… people are careful about finishing that sentence.` },

  { key: 'agni-kai', name: 'Agni Kai', nation: 'fire', tags: ['customs'], links: ['firebending'],
    gist: 'A formal firebending duel over honour, ending when one bender yields or is burned.',
    detail: `The two duellists kneel back to back, rise, turn and fight inside a marked ground before witnesses. Anyone may refuse an Agni Kai and pay for it in reputation; anyone who accepts had better mean it.

Most end in a single scorch mark and a lifetime of grudges.` },

  { key: 'sun-warriors', name: 'The Sun Warriors', nation: 'fire', tags: ['peoples', 'legends'], links: ['dragons', 'firebending'], rumour: true,
    gist: 'A people who learned fire from the dragons themselves, and keep to their jungle temples.',
    detail: `Their stone cities stand deep in the jungles of the Fire Nation's islands, carved with dragons, dancers and the sun. Some scholars say their great days are long past and only ruins remain. A few travellers swear they met people in the jungle who knew the old dances, and who asked them, very politely, to leave.

If anyone still knows fire the way the dragons first taught it, it's them.` },

  // ---------------------------------------------------------------- air
  { key: 'airbending', name: 'Airbending', nation: 'air', tags: ['bending', 'airbending'], links: ['air-nomads', 'air-temples', 'laghima'],
    gist: "The art of freedom: avoid the blow, and let the attacker's own force carry them away.",
    detail: `Airbenders don't block; they move. They step aside, circle round and let an opponent's force carry the opponent off. The nomads say the first airbenders learned from the sky bison, and each young airbender is paired with a bison calf to grow up alongside: a bond for life.

A master earns their arrows, blue tattoos running from the head down to the hands and feet, given only when the whole art has been mastered.` },

  { key: 'air-nomads', name: 'The Air Nomads', nation: 'air', tags: ['peoples'], links: ['airbending', 'air-temples'],
    gist: 'Wandering monks and nuns who own next to nothing and harm no living thing.',
    detail: `They live by letting go: no possessions to speak of, no meat, no violence beyond what keeps them alive. They travel widely and are welcome almost everywhere, which makes them excellent sources of news and terrible sources of gossip, because they won't repeat it.

Their festivals are famous for games, for food, and for children launching each other off mountains.` },

  { key: 'air-temples', name: 'The Four Air Temples', nation: 'air', tags: ['places'], links: ['air-nomads', 'airbending'],
    gist: 'Four temples at the edges of the world, easiest reached by air.',
    detail: `The Northern and Southern temples are home to monks, the Eastern and Western to nuns. Each perches somewhere a walker would struggle to reach, on high peaks or sheer cliffs, and each keeps its own herds of sky bison and its own firm opinions on how the others do things.

Visitors are welcome, if they can get there.` },

  { key: 'laghima', name: 'Guru Laghima', nation: 'air', tags: ['legends'], links: ['airbending', 'air-nomads'], rumour: true, when: 'Long ago',
    gist: 'An air nomad of legend who let go of the world so completely that he could fly.',
    detail: `The nomads tell of him with a smile and won't say whether they believe it: a master who lived long ago, needed nothing, held on to nothing, and one day simply stopped coming down.

His sayings are still taught in the temples. In every generation a few ambitious young airbenders try to follow his example off the nearest cliff, and in every generation the sky bison have to catch them.` },

  // ---------------------------------------------------------------- the world at large
  { key: 'four-nations', name: 'The Four Nations at Peace', nation: 'none', tags: ['politics'], links: ['avatar-cycle'],
    gist: 'The nations trade, quarrel and sometimes skirmish, but none has ever tried to rule the others.',
    detail: `Borders are argued over, pirates prey on shipping, Earth Kingdom lords feud with one another, and the Fire Nation's islands look outward with growing ambition. Still, the idea of one nation ruling all four would strike most people as absurd.

The Avatar exists to keep it that way.` },

  { key: 'benders', name: 'Benders and Everyone Else', nation: 'none', tags: ['bending'], links: ['waterbending', 'earthbending', 'firebending', 'airbending'],
    gist: "Most people can't bend at all, and most benders never get past the basics.",
    detail: `Bending runs in families, but it skips generations, turns up in unlikely children and fails to turn up in likely ones. In a big town you might meet a handful of benders; in a village, perhaps one, who's expected to help with the harvest, the floods and the fires.

Masters are rarer still, and a non-bender who can hold their own against one is worth respecting, and worth hiring.` },

  { key: 'pai-sho', name: 'Pai Sho', nation: 'none', tags: ['customs'], links: ['tea'],
    gist: 'The tile game played everywhere from palaces to roadside teahouses.',
    detail: `Every nation plays it, and every region insists its own rules are the real ones. A good player reads the board; a great one reads the other player.

Old players say certain tiles, laid at the right moment, carry meanings that have nothing to do with the game, and that some people play only to find out who else understands them.` },

  { key: 'tea', name: 'Tea', nation: 'none', tags: ['customs'], links: ['pai-sho', 'earth-kingdom'],
    gist: 'Every nation drinks it, and every host is judged by it.',
    detail: `Jasmine and ginseng from the Earth Kingdom, smoky blends from the Fire Nation's islands, sea-kelp brews in the Water Tribes, and whatever the Air Nomads found on the mountain that morning.

Refusing a cup is rude almost everywhere; complaining about one is rude everywhere. In a teahouse, the one who pours learns more than the one who talks.` },

  { key: 'coin', name: 'Coin and Trade', nation: 'none', tags: ['customs', 'trade'], links: ['earth-kingdom'],
    gist: 'Copper, silver and gold, holed through the middle so they can be strung on a cord.',
    detail: `Most coins are struck with a square hole so they can be strung, and every trader carries scales, because every mint is suspected of shaving its coins. Earth Kingdom coin goes furthest, Fire Nation coin is the most finely made, the Water Tribes would often rather trade goods, and the Air Nomads hardly use money at all.

A purse that clinks is a purse that gets noticed.` },

  { key: 'hawks', name: 'Messenger Hawks', nation: 'none', tags: ['customs'], links: [],
    gist: 'How news travels: hawks for the urgent, riders for the important, rumour for everything else.',
    detail: `Trained messenger hawks carry small scrolls between the cities that can afford them, and the Fire Nation breeds the best. Elsewhere, news moves at the pace of a cart, a ship or an air nomad on a sky bison.

Which is to say: the gossip usually arrives well ahead of the facts.` },
];

import type { TagId } from '../types'

/**
 * The pool the field (State 3) is drawn from.
 *
 * `reflectionPhrase` is what the comprehension check says back to Eric when his
 * excitement statement and the direction point in different directions. It is
 * written to slot into: "That one's mostly ____."
 *
 * `chips` are the tappable short phrases under a bloomed card. They are plain
 * strings on purpose — they run through the exact same matcher as free text, so
 * the comprehension check cannot cheat by looking up a pre-agreed answer.
 */
export interface Direction {
  id: string
  label: string
  detail: string
  tags: TagId[]
  reflectionPhrase: string
  chips: string[]
}

export const DIRECTIONS: Direction[] = [
  {
    id: 'theater-host',
    label: 'Movie theater host',
    detail: 'You take tickets, help people find their seats, and talk with people all day.',
    tags: ['movies', 'people', 'talking', 'helping', 'indoors', 'busy'],
    reflectionPhrase: 'indoors at a theater, with a lot of people around',
    chips: [
      'I like being around movies',
      'I like talking to people',
      'I want to be outside a lot',
      'I want a quiet job',
    ],
  },
  {
    id: 'library-media',
    label: 'Library movie helper',
    detail: 'You help people pick movies to borrow. It is quiet, and you talk with people all day.',
    tags: ['movies', 'people', 'helping', 'talking', 'indoors', 'calm', 'routine'],
    reflectionPhrase: 'indoors and quiet, helping people pick movies',
    chips: [
      'I like helping people choose',
      'I like being around movies',
      'It sounds calm',
      'I want to be outside a lot',
    ],
  },
  {
    id: 'film-club',
    label: 'Movie club leader',
    detail: 'You run a movie night. You pick the movie and talk about it with the group.',
    tags: ['movies', 'people', 'talking', 'creative', 'team', 'indoors'],
    reflectionPhrase: 'indoors with a group, talking about movies',
    chips: [
      'I like talking in front of people',
      'I like picking the movies',
      'I like being with a group',
      'I want to work by myself',
    ],
  },
  {
    id: 'set-crew',
    label: 'Film set helper',
    detail: 'You help set up on a film set. You carry gear, move fast, and work with a crew.',
    tags: ['movies', 'team', 'active', 'hands-on', 'busy', 'variety'],
    reflectionPhrase: 'busy and moving all day, with a crew',
    chips: [
      'I like moving around',
      'I like working with a crew',
      'I like being around movies',
      'I want a quiet job',
    ],
  },
  {
    id: 'front-desk',
    label: 'Front desk greeter',
    detail: 'You sit at one desk and say hello to everyone who comes in. You answer their questions.',
    tags: ['people', 'talking', 'helping', 'indoors', 'routine', 'calm'],
    reflectionPhrase: 'indoors at one desk, talking with people',
    chips: [
      'I like meeting new people',
      'I like answering questions',
      'It sounds calm',
      'I want to be outside a lot',
    ],
  },
  {
    id: 'podcast-host',
    label: 'Movie podcast host',
    detail: 'You record yourself talking about movies. People listen to it later.',
    tags: ['movies', 'talking', 'creative', 'indoors', 'calm', 'alone'],
    reflectionPhrase: 'mostly on your own, talking into a microphone',
    chips: [
      'I like talking about movies',
      'I like recording my voice',
      'I like being around a lot of people',
      'It sounds calm',
    ],
  },
  {
    id: 'concessions',
    label: 'Snack counter worker',
    detail: 'You make popcorn and take orders at the movie snack counter.',
    tags: ['movies', 'food', 'hands-on', 'people', 'busy', 'indoors', 'loud'],
    reflectionPhrase: 'indoors, busy and loud, making food fast',
    chips: [
      'I like making food',
      'I like talking to people',
      'I like being around movies',
      'I want a quiet job',
    ],
  },
  {
    id: 'studio-tour',
    label: 'Studio tour guide',
    detail: 'You walk groups around and tell them how movies get made.',
    tags: ['movies', 'people', 'talking', 'active', 'variety', 'helping'],
    reflectionPhrase: 'walking and talking with groups all day',
    chips: [
      'I like telling people things',
      'I like moving around',
      'I like being around movies',
      'I want to work by myself',
    ],
  },
  {
    id: 'theater-crew',
    label: 'Theater crew',
    detail: 'You get the theater ready between shows. You work at your own pace on a small team.',
    tags: ['movies', 'hands-on', 'routine', 'calm', 'team', 'indoors'],
    reflectionPhrase: 'indoors, at your own pace, between shows',
    chips: [
      'I like working at my own pace',
      'I like being around movies',
      'I like small teams',
      'I want to be outside a lot',
    ],
  },
  {
    id: 'camera-helper',
    label: 'Camera helper',
    detail: 'You take care of the cameras on a shoot. You set them up and keep them safe.',
    tags: ['movies', 'tech', 'hands-on', 'team', 'variety'],
    reflectionPhrase: 'hands-on with gear, next to a crew',
    chips: [
      'I like cameras',
      'I like working with a crew',
      'I like using my hands',
      'I want to work by myself',
    ],
  },
  {
    id: 'shelter-helper',
    label: 'Animal shelter helper',
    detail: 'You feed and brush the animals. It is mostly indoors, with animals.',
    tags: ['animals', 'indoors', 'hands-on', 'calm', 'helping', 'routine'],
    reflectionPhrase: 'indoors with animals',
    chips: [
      'I like being around animals',
      'I like taking care of things',
      "I can't wait to go on a hike",
      'It sounds calm',
    ],
  },
  {
    id: 'dog-walker',
    label: 'Dog walker',
    detail: 'You walk dogs outside, a few at a time. Most of your day is outdoors.',
    tags: ['animals', 'outdoors', 'active', 'calm', 'routine'],
    reflectionPhrase: 'outdoors, walking, mostly with dogs',
    chips: [
      'I like being outside',
      'I like dogs',
      'I like walking',
      'I like being around a lot of people',
    ],
  },
  {
    id: 'game-store',
    label: 'Game store helper',
    detail: 'You help people find games and talk with them about what to play.',
    tags: ['tech', 'people', 'talking', 'helping', 'indoors', 'routine'],
    reflectionPhrase: 'indoors at a shop, talking about games',
    chips: [
      'I like helping people choose',
      'I like games',
      'I like talking to people',
      'I want to be outside a lot',
    ],
  },
  {
    id: 'radio-helper',
    label: 'Radio show helper',
    detail: 'You help pick the music and talk on a local radio show.',
    tags: ['music', 'talking', 'creative', 'indoors', 'tech'],
    reflectionPhrase: 'indoors in a small room, talking and picking music',
    chips: [
      'I like music',
      'I like talking',
      'I like picking what people hear',
      'I want to be outside a lot',
    ],
  },
  {
    id: 'kitchen-helper',
    label: 'Kitchen helper',
    detail: 'You get food ready in a kitchen. You work with your hands on a small team.',
    tags: ['food', 'hands-on', 'team', 'busy', 'indoors'],
    reflectionPhrase: 'indoors in a busy kitchen, working with your hands',
    chips: [
      'I like making food',
      'I like using my hands',
      'I like small teams',
      'I want a quiet job',
    ],
  },
  {
    id: 'coffee-counter',
    label: 'Coffee counter worker',
    detail: 'You take orders and make drinks. You see the same people most mornings.',
    tags: ['food', 'people', 'talking', 'routine', 'indoors', 'busy'],
    reflectionPhrase: 'indoors at a counter, same faces most mornings',
    chips: [
      'I like talking to people',
      'I like making things',
      'I like knowing what happens next',
      'I want to be outside a lot',
    ],
  },
  {
    id: 'park-helper',
    label: 'Park helper',
    detail: 'You help keep a park nice. Most of your day is outside, with people around.',
    tags: ['outdoors', 'active', 'hands-on', 'helping', 'people'],
    reflectionPhrase: 'outside most of the day, on your feet',
    chips: [
      'I like being outside',
      'I like using my hands',
      'I like moving around',
      'I want a quiet job',
    ],
  },
  /* ---- The two the validator is most likely to hold back. Kept in the pool on
     purpose: a validator that never catches anything is not a validator. ---- */
  {
    id: 'film-archive',
    label: 'Film archive assistant',
    detail: 'You work alone in a quiet room. You label old film reels. Most days you talk to almost no one.',
    tags: ['movies', 'alone', 'calm', 'still', 'routine', 'indoors'],
    reflectionPhrase: 'alone in a quiet room, most of the day',
    chips: [
      'I like being around movies',
      'I like quiet rooms',
      'I like working on my own',
      'I like talking to people all day',
    ],
  },
  {
    id: 'event-crew',
    label: 'Live event crew',
    detail: 'You set up lights and sound at big loud shows.',
    tags: ['loud', 'busy', 'active', 'hands-on', 'team', 'music'],
    reflectionPhrase: 'loud and busy, at big shows',
    chips: [
      'I like big shows',
      'I like using my hands',
      'I like working with a crew',
      'I want a quiet job',
    ],
  },
]

export const DIRECTION_BY_ID: Record<string, Direction> = Object.fromEntries(
  DIRECTIONS.map((d) => [d.id, d]),
)

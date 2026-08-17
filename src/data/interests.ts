import type { TagId } from '../types'

/**
 * The pre-authored layers the simulated generation draws from.
 * Everything is seeded around Eric's two stated interests — movies, and talking
 * to people — but the seed ring stays broad so that choosing means something.
 *
 * Copy rules: short sentences, concrete nouns, sentence case, no idioms.
 */
export interface SeedOption {
  id: string
  label: string
  tags: TagId[]
  children?: SeedOption[]
}

export const INTERESTS: SeedOption[] = [
  {
    id: 'movies',
    label: 'Movies',
    // Deliberately not tagged `indoors`. Liking movies is a taste, not a
    // statement about where someone wants to spend a day — and a tag inferred
    // that loosely would go on to suppress every outdoor direction in the field.
    tags: ['movies'],
    children: [
      {
        id: 'watching',
        label: 'Watching movies',
        tags: ['movies', 'still', 'calm'],
        children: [
          { id: 'scary', label: 'Scary movies', tags: ['movies'] },
          { id: 'funny', label: 'Funny movies', tags: ['movies'] },
          { id: 'musicals', label: 'Movies with music', tags: ['movies', 'music'] },
        ],
      },
      {
        id: 'howmade',
        label: 'How movies get made',
        tags: ['movies', 'tech', 'creative'],
        children: [
          { id: 'cameras', label: 'Cameras', tags: ['movies', 'tech', 'hands-on'] },
          { id: 'sound', label: 'Sound', tags: ['movies', 'tech', 'music'] },
          { id: 'editing', label: 'Editing', tags: ['movies', 'tech', 'still', 'alone'] },
          { id: 'costumes', label: 'Costumes', tags: ['movies', 'creative', 'hands-on'] },
        ],
      },
      {
        id: 'theaters',
        label: 'Movie theaters',
        tags: ['movies', 'indoors', 'people'],
        children: [
          { id: 'tickets', label: 'Taking tickets', tags: ['movies', 'people', 'talking', 'routine'] },
          { id: 'popcorn', label: 'Making popcorn', tags: ['movies', 'food', 'hands-on', 'busy'] },
          { id: 'between', label: 'Cleaning between shows', tags: ['movies', 'hands-on', 'routine', 'calm'] },
        ],
      },
      {
        id: 'talkmovies',
        label: 'Talking about movies',
        tags: ['movies', 'talking', 'people'],
        children: [
          { id: 'recommend', label: 'Saying what to watch', tags: ['movies', 'talking', 'helping'] },
          { id: 'podcast-sub', label: 'Making a movie podcast', tags: ['movies', 'talking', 'creative'] },
          { id: 'club', label: 'A movie club', tags: ['movies', 'people', 'team', 'talking'] },
        ],
      },
    ],
  },
  {
    id: 'people',
    label: 'Talking to people',
    tags: ['people', 'talking'],
    children: [
      {
        id: 'meeting',
        label: 'Meeting new people',
        tags: ['people', 'talking', 'variety'],
        children: [
          { id: 'door', label: 'Saying hello at a door', tags: ['people', 'talking', 'routine'] },
          { id: 'desk', label: 'Working a front desk', tags: ['people', 'talking', 'indoors', 'routine'] },
          { id: 'newfaces', label: 'New faces every day', tags: ['people', 'variety', 'busy'] },
        ],
      },
      {
        id: 'finding',
        label: 'Helping people find things',
        tags: ['people', 'helping', 'talking'],
        children: [
          { id: 'questions', label: 'Answering questions', tags: ['people', 'talking', 'helping'] },
          { id: 'showing', label: 'Showing people around', tags: ['people', 'active', 'talking', 'helping'] },
          { id: 'choosing', label: 'Helping someone choose', tags: ['people', 'helping', 'talking', 'calm'] },
        ],
      },
      {
        id: 'team',
        label: 'Being on a team',
        tags: ['team', 'people'],
        children: [
          { id: 'smallteam', label: 'A small team', tags: ['team', 'people', 'calm'] },
          { id: 'oneperson', label: 'One person next to me', tags: ['team', 'calm', 'people'] },
          { id: 'bigteam', label: 'A big busy team', tags: ['team', 'busy', 'loud', 'people'] },
        ],
      },
      {
        id: 'stories',
        label: 'Telling stories',
        tags: ['talking', 'creative'],
        children: [
          { id: 'infront', label: 'Talking in front of people', tags: ['talking', 'people', 'creative'] },
          { id: 'recording', label: 'Recording my voice', tags: ['talking', 'creative', 'alone', 'still'] },
          { id: 'onetoone', label: 'One person at a time', tags: ['talking', 'calm', 'people'] },
        ],
      },
    ],
  },
  {
    id: 'music',
    label: 'Music',
    tags: ['music', 'creative'],
    children: [
      {
        id: 'listening',
        label: 'Listening to music',
        tags: ['music', 'calm', 'still'],
        children: [
          { id: 'moviemusic', label: 'Music in movies', tags: ['music', 'movies'] },
          { id: 'playlists', label: 'Making a playlist', tags: ['music', 'creative', 'still'] },
          { id: 'headphones', label: 'Music on my own', tags: ['music', 'alone', 'calm'] },
        ],
      },
      {
        id: 'playing',
        label: 'Playing music',
        tags: ['music', 'creative', 'hands-on'],
        children: [
          { id: 'alone-play', label: 'Playing on my own', tags: ['music', 'alone', 'calm'] },
          { id: 'band', label: 'Playing in a band', tags: ['music', 'team', 'people'] },
          { id: 'singing', label: 'Singing', tags: ['music', 'creative', 'people'] },
        ],
      },
      {
        id: 'shows',
        label: 'Music at shows',
        tags: ['music', 'busy', 'people', 'loud'],
        children: [
          { id: 'bigshows', label: 'Big loud shows', tags: ['music', 'loud', 'busy'] },
          { id: 'smallshows', label: 'Small quiet shows', tags: ['music', 'calm', 'people'] },
          { id: 'setup', label: 'Setting up the sound', tags: ['music', 'tech', 'hands-on', 'team'] },
        ],
      },
    ],
  },
  {
    id: 'animals',
    label: 'Animals',
    tags: ['animals'],
    children: [
      {
        id: 'around',
        label: 'Being around animals',
        tags: ['animals', 'calm'],
        children: [
          { id: 'dogs', label: 'Dogs', tags: ['animals'] },
          { id: 'cats', label: 'Cats', tags: ['animals', 'calm'] },
          { id: 'biganimals', label: 'Big animals', tags: ['animals', 'outdoors'] },
        ],
      },
      {
        id: 'caring',
        label: 'Taking care of animals',
        tags: ['animals', 'hands-on', 'helping'],
        children: [
          { id: 'feeding', label: 'Feeding them', tags: ['animals', 'hands-on', 'routine'] },
          { id: 'brushing', label: 'Brushing and washing', tags: ['animals', 'hands-on', 'calm'] },
          { id: 'walking', label: 'Walking dogs', tags: ['animals', 'outdoors', 'active'] },
        ],
      },
      {
        id: 'outside',
        label: 'Animals outside',
        tags: ['animals', 'outdoors', 'active'],
        children: [
          { id: 'farms', label: 'Farms', tags: ['animals', 'outdoors', 'hands-on'] },
          { id: 'trails', label: 'Walks on trails', tags: ['outdoors', 'active', 'animals'] },
          { id: 'parks', label: 'Parks', tags: ['outdoors', 'animals', 'calm'] },
        ],
      },
    ],
  },
  {
    id: 'cooking',
    label: 'Cooking',
    tags: ['food', 'hands-on'],
    children: [
      {
        id: 'making',
        label: 'Making food',
        tags: ['food', 'hands-on'],
        children: [
          { id: 'snacks', label: 'Snacks', tags: ['food', 'hands-on', 'routine'] },
          { id: 'bigmeals', label: 'Big meals', tags: ['food', 'hands-on', 'busy'] },
          { id: 'baking', label: 'Baking', tags: ['food', 'hands-on', 'calm'] },
        ],
      },
      {
        id: 'forpeople',
        label: 'Food for other people',
        tags: ['food', 'people', 'helping'],
        children: [
          { id: 'orders', label: 'Taking orders', tags: ['food', 'people', 'talking', 'busy'] },
          { id: 'serving', label: 'Serving food', tags: ['food', 'people', 'active'] },
          { id: 'sharing', label: 'Making food to share', tags: ['food', 'helping', 'hands-on'] },
        ],
      },
      {
        id: 'kitchens',
        label: 'Kitchens',
        tags: ['food', 'busy', 'team'],
        children: [
          { id: 'fastkitchen', label: 'A fast kitchen', tags: ['food', 'busy', 'loud', 'team'] },
          { id: 'quietkitchen', label: 'A quiet kitchen', tags: ['food', 'calm', 'routine'] },
          { id: 'coffee', label: 'A coffee counter', tags: ['food', 'people', 'talking', 'routine'] },
        ],
      },
    ],
  },
  {
    id: 'sports',
    label: 'Sports',
    tags: ['active', 'team'],
    children: [
      {
        id: 'playing-sports',
        label: 'Playing sports',
        tags: ['active', 'team'],
        children: [
          { id: 'teamsports', label: 'Team sports', tags: ['active', 'team', 'people'] },
          { id: 'running', label: 'Running', tags: ['active', 'outdoors'] },
          { id: 'swimming', label: 'Swimming', tags: ['active', 'calm'] },
        ],
      },
      {
        id: 'watching-sports',
        label: 'Watching games',
        tags: ['still', 'people'],
        children: [
          { id: 'inperson', label: 'Games in person', tags: ['people', 'loud', 'busy'] },
          { id: 'ontv', label: 'Games on TV', tags: ['still', 'calm'] },
          { id: 'talkgames', label: 'Talking about games', tags: ['talking', 'people'] },
        ],
      },
      {
        id: 'helping-sports',
        label: 'Helping at games',
        tags: ['people', 'helping', 'active'],
        children: [
          { id: 'water', label: 'Handing out water', tags: ['helping', 'active', 'people'] },
          { id: 'score', label: 'Keeping score', tags: ['routine', 'still', 'tech'] },
          { id: 'setupgames', label: 'Setting up', tags: ['hands-on', 'active', 'team'] },
        ],
      },
    ],
  },
  {
    id: 'games',
    label: 'Video games',
    tags: ['tech', 'indoors'],
    children: [
      {
        id: 'playing-games',
        label: 'Playing games',
        tags: ['tech', 'still', 'indoors'],
        children: [
          { id: 'withfriends', label: 'Games with friends', tags: ['tech', 'people', 'team'] },
          { id: 'bymyself', label: 'Games by myself', tags: ['tech', 'alone', 'still'] },
          { id: 'storygames', label: 'Story games', tags: ['tech', 'creative', 'still'] },
        ],
      },
      {
        id: 'talking-games',
        label: 'Talking about games',
        tags: ['tech', 'talking', 'people'],
        children: [
          { id: 'streaming', label: 'Streaming', tags: ['tech', 'talking', 'creative'] },
          { id: 'helpplay', label: 'Helping someone play', tags: ['tech', 'helping', 'talking'] },
          { id: 'gameclub', label: 'A game club', tags: ['tech', 'people', 'team'] },
        ],
      },
      {
        id: 'made-games',
        label: 'How games get made',
        tags: ['tech', 'creative'],
        children: [
          { id: 'gameart', label: 'Art in games', tags: ['tech', 'creative', 'hands-on'] },
          { id: 'gamesound', label: 'Sound in games', tags: ['tech', 'music', 'creative'] },
          { id: 'testing', label: 'Testing games', tags: ['tech', 'routine', 'still', 'alone'] },
        ],
      },
    ],
  },
  {
    id: 'drawing',
    label: 'Drawing',
    tags: ['creative', 'hands-on'],
    children: [
      {
        id: 'ownart',
        label: 'Drawing on my own',
        tags: ['creative', 'alone', 'still', 'calm'],
        children: [
          { id: 'drawpeople', label: 'Drawing people', tags: ['creative', 'still'] },
          { id: 'drawplaces', label: 'Drawing places', tags: ['creative', 'still'] },
          { id: 'comics', label: 'Comics', tags: ['creative', 'still', 'alone'] },
        ],
      },
      {
        id: 'handmade',
        label: 'Making things by hand',
        tags: ['creative', 'hands-on'],
        children: [
          { id: 'painting', label: 'Painting', tags: ['creative', 'hands-on'] },
          { id: 'models', label: 'Building models', tags: ['creative', 'hands-on', 'still'] },
          { id: 'signs', label: 'Signs and posters', tags: ['creative', 'hands-on', 'helping'] },
        ],
      },
      {
        id: 'artforothers',
        label: 'Art for other people',
        tags: ['creative', 'people', 'helping'],
        children: [
          { id: 'forgroup', label: 'Drawing for a group', tags: ['creative', 'people', 'team'] },
          { id: 'teachdraw', label: 'Showing someone how', tags: ['creative', 'talking', 'helping', 'people'] },
          { id: 'sellart', label: 'Selling my art', tags: ['creative', 'people', 'talking'] },
        ],
      },
    ],
  },
]

export function findSeed(path: string[]): SeedOption | undefined {
  let level = INTERESTS
  let found: SeedOption | undefined
  for (const step of path) {
    found = level.find((o) => o.id === step)
    if (!found) return undefined
    level = found.children ?? []
  }
  return found
}

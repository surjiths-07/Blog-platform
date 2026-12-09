import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { getDb, withTransaction } from './index.js';
import { runMigrations } from './migrate.js';
import { computeReadingTime } from '../utils/sanitize.js';

const __filename = fileURLToPath(import.meta.url);

interface SeedPostInput {
  authorUsername: string;
  categorySlug: string;
  title: string;
  slug: string;
  excerpt: string;
  coverImage: string;
  location: string;
  coordinates: string;
  featured: boolean;
  publishedAt: string;
  tags: string[];
  body: string;
}

export async function seedDatabase(force = false): Promise<void> {
  await runMigrations();
  const db = getDb();

  if (!force) {
    const existing = await db.query<{ count: string }>('SELECT COUNT(*)::text AS count FROM posts');
    if (Number(existing.rows[0]?.count || 0) > 0) {
      return;
    }
  }

  await withTransaction(async (tx) => {
    const passwordHash = await bcrypt.hash('RoamPass123!', 10);

    const seedUsers = [
      {
        username: 'clara',
        email: 'clara@roamreport.blog',
        displayName: 'Clara Lindqvist',
        avatarUrl: '/images/avatar-clara.jpg',
        bio: 'Field essayist and film photographer documenting slow overland routes, coastal trails, and quiet morning towns.',
        location: 'Gothenburg & the road',
      },
      {
        username: 'mateo',
        email: 'mateo@roamreport.blog',
        displayName: 'Mateo Alvarez',
        avatarUrl: '/images/avatar-mateo.jpg',
        bio: 'Documentary walker and notebook keeper drawn to desert highways, highland villages, and local rail lines.',
        location: 'Oaxaca, Mexico',
      },
      {
        username: 'sora',
        email: 'sora@roamreport.blog',
        displayName: 'Sora Takahashi',
        avatarUrl: '/images/avatar-sora.jpg',
        bio: 'Architecture and landscape writer exploring mountain passes, ancient footpaths, and maritime port towns.',
        location: 'Kyoto, Japan',
      },
    ];

    const userIds: Record<string, number> = {};
    for (const u of seedUsers) {
      const res = await tx.query<{ id: number }>(
        `INSERT INTO users (username, email, password_hash, display_name, avatar_url, bio, location)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (email) DO UPDATE SET
           display_name = EXCLUDED.display_name,
           avatar_url = EXCLUDED.avatar_url,
           bio = EXCLUDED.bio,
           location = EXCLUDED.location
         RETURNING id`,
        [u.username, u.email, passwordHash, u.displayName, u.avatarUrl, u.bio, u.location]
      );
      userIds[u.username] = res.rows[0].id;
    }

    const seedCategories = [
      {
        name: 'Coastal & Wild',
        slug: 'coastal-wild',
        description: 'Wind-carved headlands, hidden coves, and salt-air camps far from the highway.',
      },
      {
        name: 'Mountains & Trails',
        slug: 'mountains-trails',
        description: 'Highland passes, pine ridges, and multi-day footpaths traveled at walking speed.',
      },
      {
        name: 'Cities & Culture',
        slug: 'cities-culture',
        description: 'Morning bakeries, quiet alleys, and neighborhood rhythms discovered on foot.',
      },
      {
        name: 'Slow Roadtrips',
        slug: 'slow-roadtrips',
        description: 'Two-lane ribbons across red stone plateaus, coastal bends, and forgotten diners.',
      },
      {
        name: 'Desert & Arid',
        slug: 'desert-arid',
        description: 'Sun-baked basins, salt flats, and vast horizons where silence carries for miles.',
      },
    ];

    const categoryIds: Record<string, number> = {};
    for (const c of seedCategories) {
      const res = await tx.query<{ id: number }>(
        `INSERT INTO categories (name, slug, description)
         VALUES ($1, $2, $3)
         ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description
         RETURNING id`,
        [c.name, c.slug, c.description]
      );
      categoryIds[c.slug] = res.rows[0].id;
    }

    const seedTags = [
      { name: 'Slow Travel', slug: 'slow-travel' },
      { name: 'Camping', slug: 'camping' },
      { name: 'Photography', slug: 'photography' },
      { name: 'Walking', slug: 'walking' },
      { name: 'Coastline', slug: 'coastline' },
      { name: 'Highlands', slug: 'highlands' },
      { name: 'Architecture', slug: 'architecture' },
      { name: 'Roadtrip', slug: 'roadtrip' },
    ];

    const tagIds: Record<string, number> = {};
    for (const t of seedTags) {
      const res = await tx.query<{ id: number }>(
        `INSERT INTO tags (name, slug)
         VALUES ($1, $2)
         ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [t.name, t.slug]
      );
      tagIds[t.slug] = res.rows[0].id;
    }

    const seedPosts: SeedPostInput[] = [
      {
        authorUsername: 'clara',
        categorySlug: 'coastal-wild',
        title: "Wild Camping Along Tasmania's East Coast",
        slug: 'wild-camping-along-tasmanias-east-coast',
        excerpt:
          'Four salt-soaked days parked above granite headlands, waking to Pacific swell and woodsmoke coffee.',
        coverImage: '/images/tasmania-coast.jpg',
        location: 'Tasmania, Australia',
        coordinates: '42.1489° S · 148.2731° E',
        featured: true,
        publishedAt: '2025-07-11T09:00:00Z',
        tags: ['camping', 'coastline', 'slow-travel', 'photography'],
        body: `Tasmania's eastern edge rewards the traveler who leaves the itinerary folded in the glovebox. Beyond the last timber bridge north of Swansea, the sealed road narrows to gravel, then to twin ruts winding through silver banksia and coastal heath.

We pulled the camper onto a wind-sheltered bluff late in the afternoon. Below us, turquoise swells broke cleanly against orange lichen-covered granite, and the air smelled sharply of kelp and eucalyptus. No reception, no neighboring headlights—only the steady cadence of tide against rock.

## Mornings Shaped by Weather

Each dawn arrived in slow gradients of slate and amber. Sea mist clung to the scrub until nine, lifting abruptly whenever a southerly gust swept across the bay. Boiling water on a single brass burner became the day's central ritual: two enamel mugs, toasted sourdough, and an hour spent watching Pacific gulls ride the updrafts.

> "Out on the headland, time stops measuring itself in miles driven and starts measuring itself in tides."

In the afternoons we walked the low-tide shelf toward neighboring coves, pockets filling with sea glass and smooth quartz pebbles. By dusk, southern constellations emerged sharper than any city sky allows.

## Practical Notes for the Route

- Carry extra drinking water and keep tank levels checked before leaving Bicheno.
- Stick strictly to established gravel clearings so coastal dune grasses stay intact.
- Pack a warm wool layer even in summer; sea winds drop temperatures quickly after sundown.`,
      },
      {
        authorUsername: 'mateo',
        categorySlug: 'mountains-trails',
        title: 'Finding Stillness in the Hills of San Cristóbal',
        slug: 'finding-stillness-in-the-hills-of-san-cristobal',
        excerpt:
          'Pine smoke, cool highland dawns, and unhurried afternoons among the clay roofs of Chiapas.',
        coverImage: '/images/san-cristobal.jpg',
        location: 'Chiapas, Mexico',
        coordinates: '16.7370° N · 92.6376° W',
        featured: false,
        publishedAt: '2025-10-10T09:00:00Z',
        tags: ['highlands', 'slow-travel', 'walking'],
        body: `At two thousand meters above sea level, San Cristóbal de las Casas wakes beneath a blanket of pine-scented cloud. Before the morning markets open, the cobbled lanes belong entirely to bakers stoking brick ovens and stray dogs trotting past indigo-painted walls.

Climbing the stone steps toward Guadalupe church before seven gives you the whole basin at once: terra-cotta rooftops glistening with dew, surrounded by emerald ridges that hold the mist like cupped hands.

## Coffee, Wool, and Afternoon Rain

By mid-afternoon, clouds roll over the ridge and a brief, silver rain taps across tiled eaves. Cafes along the pedestrian walkways fill with readers waiting out the squall over dark Chiapas roast and warm tamales wrapped in plantain leaves.

When the rain clears, the stone streets shine like riverbeds. Traveling slowly here isn't a strategy—it's simply the pace the altitude asks of you.`,
      },
      {
        authorUsername: 'sora',
        categorySlug: 'cities-culture',
        title: 'Wandering Through the Streets of Rome',
        slug: 'wandering-through-the-streets-of-rome',
        excerpt:
          'Skipping the main piazzas for ochre alleyways, quiet neighborhood fountains, and late-afternoon light.',
        coverImage: '/images/rome-streets.jpg',
        location: 'Rome, Italy',
        coordinates: '41.8902° N · 12.4922° E',
        featured: false,
        publishedAt: '2025-10-02T09:00:00Z',
        tags: ['walking', 'architecture', 'photography'],
        body: `The best version of Rome reveals itself two blocks behind every postcard landmark. Step off the crowded avenues around Trastevere or Monti just after sunrise and the city softens into warm ochre plaster, ivy-draped lintels, and echoing footsteps on sampietrini cobbles.

At that hour, shopkeepers roll up green timber shutters while delivery scooters hum past travertine fountains that have poured cold mountain water since the seventeenth century.

## Following Shadows Instead of Maps

I spent three days leaving my phone in my satchel and walking strictly toward whichever narrow lane held the nicest slant of morning sun. Every turn yielded small details: a hand-lettered bookbinder's sign, laundry suspended between third-floor balconies, or an espresso bar where commuters stood shoulder to shoulder for ninety seconds before vanishing into the day.

- Walk early between 6:30 and 8:30 AM before delivery traffic peaks.
- Carry a refillable bottle for the public nasoni drinking fountains on nearly every corner.`,
      },
      {
        authorUsername: 'mateo',
        categorySlug: 'slow-roadtrips',
        title: 'Driving Across Monument Valley',
        slug: 'driving-across-monument-valley',
        excerpt:
          'Red sandstone silhouettes, endless desert asphalt, and the quiet majesty of the Colorado Plateau.',
        coverImage: '/images/monument-valley.jpg',
        location: 'Utah & Arizona, USA',
        coordinates: '36.9980° N · 110.0985° W',
        featured: false,
        publishedAt: '2025-09-17T09:00:00Z',
        tags: ['roadtrip', 'photography', 'slow-travel'],
        body: `For fifty miles south of Mexican Hat, the horizon refuses to move. Then, cresting a low rise on Highway 163, red sandstone buttes rise straight out of the sagebrush plain like sculpted cathedrals left behind by an ancient sea.

Driving here teaches patience. Pull onto the dirt shoulders, turn off the engine, and listen to how quiet a desert valley can become when wind passes lightly across dry juniper and red dust.

## Light That Changes Every Ten Minutes

Between five and six in the evening, iron-rich cliffs shift from dusty rose to deep burnt sienna before settling into violet shadow. No lens captures the scale quite as cleanly as standing still beside the car and letting the evening cool settle over the hood.`,
      },
      {
        authorUsername: 'sora',
        categorySlug: 'mountains-trails',
        title: 'Walking the Terraces of Northern Vietnam',
        slug: 'walking-the-terraces-of-northern-vietnam',
        excerpt:
          'Steep earthen paths winding through emerald rice paddies and cloud-wrapped valleys near Mu Cang Chai.',
        coverImage: '/images/vietnam-terraces.jpg',
        location: 'Yen Bai, Vietnam',
        coordinates: '21.8495° N · 104.0867° E',
        featured: false,
        publishedAt: '2025-09-02T09:00:00Z',
        tags: ['highlands', 'walking', 'slow-travel'],
        body: `Generations of hand-carved terraces turn steep northern slopes into contour maps you can actually walk. Following narrow mud dikes between flooded paddies requires balance and unhurried footing; stop too suddenly and you find yourself gazing straight down a thousand meters of shimmering water steps.

Around midday, valley fog rises gently from the river below, briefly erasing the ridge tops before parting to reveal timber stilt houses tucked beneath bamboo groves.

## Shared Tea Along the Ridge

Every few kilometers along the footpath, families repairing irrigation channels waved us over onto shaded porches for bitter green tea and roasted corn. Even without a shared language, a hillside trail always creates an easy camaraderie.`,
      },
      {
        authorUsername: 'clara',
        categorySlug: 'coastal-wild',
        title: 'Admiring the Clifftops of the Lycian Coast',
        slug: 'admiring-the-clifftops-of-the-lycian-coast',
        excerpt:
          'Limestone trails scented with wild thyme and coastal pines high above turquoise Mediterranean bays.',
        coverImage: '/images/lycian-coast.jpg',
        location: 'Antalya, Turkey',
        coordinates: '36.2654° N · 29.4136° E',
        featured: false,
        publishedAt: '2025-08-20T09:00:00Z',
        tags: ['coastline', 'walking', 'camping'],
        body: `The Lycian Way threads between crumbling stone terraces, ancient cisterns, and sheer limestone drop-offs that plunge directly into glassy turquoise water. Above the heat of the midday coves, Aleppo pines cast dappled shade across white boulders worn smooth by centuries of shepherds and goats.

Each afternoon ended with a steep scramble down to a pebbly inlet where the water stayed cool and transparent enough to count sea urchins on the bottom.

## Traveling Light Under Coastal Pines

With two liters of water, dried figs, and a light sleeping sheet, the trail reduces daily needs to their happiest essentials: shade at noon, salt water by four, and a flat stone ledge facing west for sunset.`,
      },
      {
        authorUsername: 'clara',
        categorySlug: 'desert-arid',
        title: 'Waiting by the Shores of the Red Sea',
        slug: 'waiting-by-the-shores-of-the-red-sea',
        excerpt:
          'Where copper-colored desert mountains meet calm coral lagoons along the Sinai coastline.',
        coverImage: '/images/red-sea.jpg',
        location: 'Dahab, Egypt',
        coordinates: '28.5091° N · 34.5136° E',
        featured: false,
        publishedAt: '2025-08-01T09:00:00Z',
        tags: ['coastline', 'slow-travel', 'photography'],
        body: `Few coastlines feel as starkly elemental as the Sinai shore. Turn one shoulder and jagged granite peaks glow copper-orange in the desert sun; turn the other and a reef lagoon shifts from pale mint to deep cobalt within ten paces of the beach.

Days here revolve around wind and tide. Morning belongs to swimmers drifting silently above coral gardens before the afternoon breeze picks up across the gulf.

## Conversations Over Mint Tea

By late afternoon, weathered wooden piers empty out and woven cushions appear along the shoreline. Hours pass effortlessly watching fishing skiffs silhouette against distant Arabian mountains.`,
      },
      {
        authorUsername: 'sora',
        categorySlug: 'mountains-trails',
        title: 'Tracing Trails Through the Dolomite Highlands',
        slug: 'tracing-trails-through-the-dolomite-highlands',
        excerpt:
          'Pale limestone spires, alpine flower meadows, and timber rifugios tucked beneath high mountain passes.',
        coverImage: '/images/dolomites-trail.jpg',
        location: 'South Tyrol, Italy',
        coordinates: '46.5405° N · 11.8440° E',
        featured: false,
        publishedAt: '2025-07-30T09:00:00Z',
        tags: ['highlands', 'walking', 'architecture'],
        body: `High above the larch forests of South Tyrol, pale dolomitic towers catch the first pink light long before the valley floor wakes. The footpaths connecting alpine pastures wind gently across wildflower meadows before climbing steep scree switchbacks toward high saddles.

At dusk, timber mountain huts welcome muddy boots with bowls of barley soup, warm bread, and panoramic benches facing spires turning soft rose in the alpenglow.

## Packing for Alpine Swings

Even July afternoons can turn crisp in twenty minutes when cloud spills over the ridge. A compact wool sweater and patience for changing skies turn every ridge crossing into part of the pleasure.`,
      },
    ];

    const postIdsBySlug: Record<string, number> = {};
    for (const p of seedPosts) {
      const readingTime = computeReadingTime(p.body);
      const res = await tx.query<{ id: number }>(
        `INSERT INTO posts (
           author_id, category_id, title, slug, excerpt, cover_image,
           body, location, coordinates, reading_time, status, featured, published_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'published', $11, $12)
         ON CONFLICT (slug) DO UPDATE SET
           title = EXCLUDED.title,
           excerpt = EXCLUDED.excerpt,
           cover_image = EXCLUDED.cover_image,
           body = EXCLUDED.body,
           location = EXCLUDED.location,
           coordinates = EXCLUDED.coordinates,
           reading_time = EXCLUDED.reading_time,
           featured = EXCLUDED.featured,
           published_at = EXCLUDED.published_at
         RETURNING id`,
        [
          userIds[p.authorUsername],
          categoryIds[p.categorySlug],
          p.title,
          p.slug,
          p.excerpt,
          p.coverImage,
          p.body,
          p.location,
          p.coordinates,
          readingTime,
          p.featured,
          p.publishedAt,
        ]
      );
      const postId = res.rows[0].id;
      postIdsBySlug[p.slug] = postId;

      await tx.query('DELETE FROM post_tags WHERE post_id = $1', [postId]);
      for (const tagSlug of p.tags) {
        if (tagIds[tagSlug]) {
          await tx.query(
            'INSERT INTO post_tags (post_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [postId, tagIds[tagSlug]]
          );
        }
      }
    }

    const seedComments = [
      {
        postSlug: 'wild-camping-along-tasmanias-east-coast',
        username: 'mateo',
        body: 'That stretch north of Swansea is unforgettable. Did the coastal wind settle down by nightfall or keep rattling the camper roof?',
      },
      {
        postSlug: 'wild-camping-along-tasmanias-east-coast',
        username: 'sora',
        body: 'The detail about boiling coffee on a single brass burner while watching gulls ride the updrafts captured the whole mood of slow coastal mornings.',
      },
      {
        postSlug: 'finding-stillness-in-the-hills-of-san-cristobal',
        username: 'clara',
        body: 'Climbing up to Guadalupe before seven is still my favorite hour in Chiapas—the woodsmoke and morning bakery scent stay with you.',
      },
      {
        postSlug: 'wandering-through-the-streets-of-rome',
        username: 'mateo',
        body: 'Leaving the phone in your bag and following morning shadows is honestly the best way to experience Monti and Trastevere.',
      },
      {
        postSlug: 'driving-across-monument-valley',
        username: 'clara',
        body: 'Those five-to-six PM color shifts on the sandstone are pure magic on medium-format film.',
      },
    ];

    for (const c of seedComments) {
      const postId = postIdsBySlug[c.postSlug];
      const userId = userIds[c.username];
      if (postId && userId) {
        await tx.query(
          'INSERT INTO comments (post_id, user_id, body) VALUES ($1, $2, $3)',
          [postId, userId, c.body]
        );
      }
    }
  });

  console.log('[db] Seed completed with demo writers, categories, tags, 8 stories, and comments.');
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isDirectRun) {
  seedDatabase(true)
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[db] Seed failed:', err);
      process.exit(1);
    });
}

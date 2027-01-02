// Showcase records for the presentation: one record for each BUC variant that can be prepared in advance.
//
//   npm run seed:showcase                       only list what would be added
//   npm run seed:showcase -- --apply            add the missing records
//   npm run seed:showcase -- --remove           only list what would be removed
//   npm run seed:showcase -- --remove --apply   remove the showcase records and the news about them
//
// Uses only the festival database: no users, no audit log. Uses the existing tags and adds none. Existing records are never overwritten.
require('dotenv').config();
const mongoose = require('mongoose');
const Tag = require('./services/festival-service/src/models/Tag');
const Performer = require('./services/festival-service/src/models/Performer');
const Merchant = require('./services/festival-service/src/models/Merchant');
const Event = require('./services/festival-service/src/models/Event');
const News = require('./services/festival-service/src/models/News');
const { getFestivalConfig } = require('./services/festival-service/src/config/festival');

const LOCATION = 'Malý sál';

// day: 0 = first, 1 = middle, 2 = last festival day
const EVENTS = [
  // Cancelled with a reason
  { title: 'Společné focení v kostýmech', day: 0, startTime: '13:00', endTime: '14:00', performers: ['Tereza Šípková'], tags: ['Ostatní'],
    status: 'cancelled', cancellationReason: 'Kvůli silnému dešti nejde fotit venku.',
    description: 'Sejdeme se v kostýmech, vyfotíme společnou fotku a zbytek času patří menším skupinkám podle her, filmů a seriálů.' },
  // All fields, two performers and a long description; the programme shows no description, the whole text is only in the detail
  { title: 'Přednáška: První kostým bez zbytečných výdajů', day: 0, startTime: '15:00', endTime: '16:00', performers: ['Tereza Šípková', 'Aster Kova'], tags: ['Přednáška'],
    description: [
      'Chcete si vyrobit první kostým a nevíte, kde začít? Projdeme celou cestu od výběru postavy po den, kdy v kostýmu poprvé vyrazíte mezi lidi.',
      'Tereza Šípková ukáže, které materiály se hodí pro začátečníky, co se dá sehnat z druhé ruky a na čem se naopak šetřit nevyplatí. Aster Kova přidá zkušenosti z pódia: jak se v kostýmu pohybovat, co vydrží celý den a co se rozpadne po první hodině.',
      'Na závěr zbude čas na dotazy. Rozpracovaný kostým nebo jeho fotku klidně vezměte s sebou, poradíme, jak pokračovat.'
    ].join('\n\n') },
  // Cancelled without a reason
  { title: 'Beseda: Jak se hodnotí cosplay soutěž', day: 0, startTime: '18:00', endTime: '19:00', performers: ['Aster Kova'], tags: ['Ostatní'],
    status: 'cancelled',
    description: 'Co porota sleduje, jak probíhá hodnocení a proč nevyhrává vždycky ten největší kostým.' },
  // Found by the Workshop tag
  { title: 'Workshop: Rychlé opravy kostýmů', day: 1, startTime: '10:00', endTime: '11:00', performers: ['Tereza Šípková'], tags: ['Workshop'],
    description: 'Prasklý šev, ulomená rekvizita nebo odlepená podrážka. Vyzkoušíte si opravy, které zvládnete přímo na festivalu, a sestavíme si malou sadu pro nouzové situace.' },
  // Published without a performer
  { title: 'Přednáška: Jak naplánovat focení v kostýmu', day: 1, startTime: '13:00', endTime: '14:00', performers: [], tags: ['Přednáška'],
    description: 'Od prvního nápadu přes výběr místa a rekvizit až po domluvu s fotografem. Jméno přednášejícího brzy doplníme.' },
  // Has published news already
  { title: 'Workshop: Základy jevištního pohybu', day: 1, startTime: '16:30', endTime: '17:30', performers: ['Mistr Gorn'], tags: ['Workshop'],
    description: 'Jak na pódiu stát, chodit a gestikulovat, aby diváci poznali postavu dřív, než promluví. Zkušenosti ani kostým nepotřebujete.' },
  // To be moved to another time
  { title: 'Přednáška: Jak vyprávět příběh u herního stolu', day: 2, startTime: '10:00', endTime: '11:00', performers: ['Marek „Kostka“ Vlček'], tags: ['Přednáška'],
    description: 'Jak při hraní D&D pracovat s napětím, tichem a hudbou a jak dát každému hráči prostor. Pro začínající i zkušené vypravěče.' },
  // To be cancelled in the live demo
  { title: 'Beseda: Od fanfikce k vlastní knize', day: 2, startTime: '12:00', endTime: '13:00', performers: ['Adam Lorenc'], tags: ['Ostatní'],
    description: 'Co se dá naučit psaním o cizích postavách a kdy je čas vymyslet si vlastní. Povídání s Adamem Lorencem, druhá polovina patří vašim otázkám.' },
  // Draft
  { title: 'Workshop: Napište si vizuální novelu', day: 2, startTime: '15:00', endTime: '16:00', performers: ['Vojta „Pixel“ Marek'], tags: ['Workshop'],
    status: 'draft',
    description: 'Vymyslíme postavu, zápletku a dvě rozhodnutí, která příběh změní. Stačí tužka a papír.' }
];

const PERFORMERS = [
  // Published, without tags
  { name: 'Nela Vrbová', published: true,
    bio: 'Kostymérka, která šije pro divadlo i pro festivaly. Nejraději má historické střihy a ruční výšivku.' },
  // Not published
  { name: 'Ota Mlejnek', published: false,
    bio: 'Fotograf, který se věnuje portrétům v kostýmech. Radí začátečníkům, jak si focení připravit.' }
];

const MERCHANTS = [
  // All fields; the catalogue card shows only the beginning of the description
  { name: 'Ateliér Tuš', published: true, website: 'https://example.com', tags: ['Workshop', 'Ostatní'],
    description: 'Malá dílna s plakáty, samolepkami, zápisníky a plackami od nezávislých ilustrátorů. Přímo u stánku si můžete navrhnout vlastní placku a hned si ji odnést. Najdete u nás také záložky, pohlednice a sady papírových kostek ke složení.' }
];

// minutesAgo keeps a stable order in the list of news
const NEWS = [
  // Long text, shortened in the list
  { title: 'Praktické informace před festivalem', status: 'published', minutesAgo: 1,
    content: [
      'Festival se blíží, a tak jsme na jedno místo sepsali všechno, co se vám může hodit. Brány otevíráme půl hodiny před první akcí. Ráno bývá fronta nejkratší, a pokud chcete stihnout začátek programu, doporučujeme přijít s rezervou.',
      'Kostýmy jsou vítané celý den. Na převlečení a drobné opravy je připravené zázemí vedle šatny. Větší rekvizity prosíme nenoste do přednáškového sálu, aby všichni dobře viděli na pódium.',
      'Na workshopy choďte o pár minut dřív, počet míst je omezený. Materiál bude připravený na místě a lektoři rádi poradí i úplným začátečníkům.',
      'Pokud se v programu něco změní, dáme vám vědět tady v novinkách.'
    ].join('\n\n') },
  // Linked to an event
  { title: 'Vyzkoušejte si jevištní pohyb', status: 'published', minutesAgo: 2, event: 'Workshop: Základy jevištního pohybu',
    content: 'Chystáte se na cosplay soutěž, nebo vás láká pódium? V sobotu odpoledne vás Mistr Gorn naučí základy jevištního pohybu.' },
  // Without an event
  { title: 'Děkujeme dobrovolníkům', status: 'published', minutesAgo: 3,
    content: 'Bez dobrovolníků by festival nevznikl. Děkujeme všem, kteří pomáhají s přípravami, stavbou i programem.' },
  // Withdrawn
  { title: 'Páteční focení se přesouvá do haly', status: 'withdrawn', minutesAgo: 4,
    content: 'Kvůli předpovědi počasí přesouváme společné focení v kostýmech do haly. Čas zůstává stejný.' },
  // Draft
  { title: 'Tipy na sobotní program', status: 'draft',
    content: 'Nevíte, co si v sobotu vybrat? Připravujeme pro vás přehled workshopů a přednášek, které by vám neměly utéct.' }
];

const festivalDays = () => {
  const { startDate, endDate } = getFestivalConfig();
  const first = Date.parse(`${startDate}T00:00:00.000Z`);
  const last = Math.round((Date.parse(`${endDate}T00:00:00.000Z`) - first) / 86400000);
  return [0, Math.floor(last / 2), last].map((offset) => new Date(first + offset * 86400000));
};

async function add(apply) {
  const days = festivalDays();
  const addMissing = async (Model, key, label, item, build) => {
    if (await Model.exists({ [key]: item[key] })) return console.log(`  exists  ${label}: ${item[key]}`);
    if (apply) await Model.create(await build());
    console.log(`  ${apply ? 'added ' : 'to add'}  ${label}: ${item[key]}`);
  };
  const idsOf = async (Model, names) => {
    const docs = await Model.find({ name: { $in: names } });
    for (const name of names) {
      if (!docs.some((doc) => doc.name === name)) console.warn(`  missing ${Model.modelName}: ${name}`);
    }
    return names.map((name) => docs.find((doc) => doc.name === name)?._id).filter(Boolean);
  };

  for (const { tags = [], ...item } of PERFORMERS) {
    await addMissing(Performer, 'name', 'performer', item, async () => ({ ...item, tagIds: await idsOf(Tag, tags) }));
  }
  for (const { tags, ...item } of MERCHANTS) {
    await addMissing(Merchant, 'name', 'vendor', item, async () => ({ ...item, tagIds: await idsOf(Tag, tags) }));
  }
  for (const { day, performers, tags, ...item } of EVENTS) {
    await addMissing(Event, 'title', 'event', item, async () => ({
      status: 'published',
      ...item,
      day: days[day],
      location: LOCATION,
      performerIds: await idsOf(Performer, performers),
      tagIds: await idsOf(Tag, tags)
    }));
  }
  for (const { minutesAgo, event, ...item } of NEWS) {
    await addMissing(News, 'title', 'news', item, async () => ({
      ...item,
      publishedAt: minutesAgo ? new Date(Date.now() - minutesAgo * 60000) : null,
      withdrawnAt: item.status === 'withdrawn' ? new Date() : null,
      eventId: event ? (await Event.findOne({ title: event }))?._id : null
    }));
  }
}

async function remove(apply) {
  const events = await Event.find({ title: { $in: EVENTS.map((e) => e.title) }, location: LOCATION });
  // Includes the news written about the showcase events during the presentation.
  const news = await News.find({ $or: [{ title: { $in: NEWS.map((n) => n.title) } }, { eventId: { $in: events.map((e) => e._id) } }] });
  const performers = await Performer.find({ name: { $in: PERFORMERS.map((p) => p.name) } });
  const merchants = await Merchant.find({ name: { $in: MERCHANTS.map((m) => m.name) } });

  for (const doc of [...events, ...news, ...performers, ...merchants]) {
    console.log(`  ${apply ? 'removed ' : 'to remove'}  ${doc.constructor.modelName}: ${doc.title || doc.name}`);
  }
  if (!apply) return;

  const ids = (docs) => docs.map((doc) => doc._id);
  await News.deleteMany({ _id: { $in: ids(news) } });
  await Event.deleteMany({ _id: { $in: ids(events) } });
  await Event.updateMany({ performerIds: { $in: ids(performers) } }, { $pull: { performerIds: { $in: ids(performers) } } });
  await Performer.deleteMany({ _id: { $in: ids(performers) } });
  await Merchant.deleteMany({ _id: { $in: ids(merchants) } });
}

async function run() {
  const args = process.argv.slice(2);
  const unknown = args.filter((arg) => !['--apply', '--remove'].includes(arg));
  if (unknown.length) throw new Error(`Unknown option: ${unknown.join(', ')}`);
  if (!process.env.FESTIVAL_MONGODB_URI) throw new Error('Set FESTIVAL_MONGODB_URI');
  const apply = args.includes('--apply');

  await mongoose.connect(process.env.FESTIVAL_MONGODB_URI);
  console.log(`Database: ${mongoose.connection.host}/${mongoose.connection.name}`);
  await (args.includes('--remove') ? remove : add)(apply);
  if (!apply) console.log('Nothing was changed. Add --apply to write the changes.');
}

run().catch((err) => {
  console.error('Showcase seed error:', err.message);
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());

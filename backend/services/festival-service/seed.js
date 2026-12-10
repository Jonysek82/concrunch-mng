require('dotenv').config();
const Tag = require('./src/models/Tag');
const Performer = require('./src/models/Performer');
const Merchant = require('./src/models/Merchant');
const Event = require('./src/models/Event');
const News = require('./src/models/News');
const { getFestivalConfig } = require('./src/config/festival');

// Diakritika se odstraní, ať je slug čitelný (Přednáška -> prednaska).
const slugify = (value) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const { startDate, endDate } = getFestivalConfig();
const festivalDays = [];
const currentFestivalDate = new Date(`${startDate}T00:00:00.000Z`);
const lastFestivalDate = new Date(`${endDate}T00:00:00.000Z`);
while (currentFestivalDate <= lastFestivalDate) {
  festivalDays.push(currentFestivalDate.toISOString().slice(0, 10));
  currentFestivalDate.setUTCDate(currentFestivalDate.getUTCDate() + 1);
}
const [D1, D2, D3] = [
  festivalDays[0],
  festivalDays[Math.floor((festivalDays.length - 1) / 2)],
  festivalDays[festivalDays.length - 1]
];
const festivalYear = startDate.slice(0, 4);
// 2026-10-15 -> "15. 10." (lidsky čitelné datum pro texty, které uvidí návštěvníci)
const czDate = (value) => {
  const [, month, day] = value.split('-').map(Number);
  return `${day}. ${month}.`;
};

// Festival používá pouze tři tagy. Všechny jsou typu "general", takže je admin nabízí u akcí,
// účinkujících i míst/vendorů (dřív je formuláře filtrovaly podle typu a část tagů nebyla vidět).
const TAGS = [
  { name: 'Přednáška', color: '#3b82f6' },
  { name: 'Workshop', color: '#14b8a6' },
  { name: 'Ostatní', color: '#a855f7' }
];

async function ensureTag(name, color) {
  const slug = slugify(name);
  return Tag.findOneAndUpdate(
    { $or: [{ slug }, { name }] },
    { name, slug, color, type: 'general' },
    { upsert: true, new: true }
  );
}

/**
 * Sloučí staré tagy (Gaming, Cosplay, Fantasy, Sci-Fi, Deskové hry, Umělec, Prodejce, …) do nových tří:
 * Workshop zůstává Workshopem, vše ostatní se převede na "Ostatní". Staré tagy se smažou.
 */
async function consolidateTags(tagMap) {
  const keepIds = Object.values(tagMap).map(String);
  const oldTags = (await Tag.find({})).filter((t) => !keepIds.includes(String(t._id)));
  if (oldTags.length === 0) return;

  const target = (tag) => (tag.name.toLowerCase() === 'workshop' ? tagMap['Workshop'] : tagMap['Ostatní']);
  const remap = new Map(oldTags.map((t) => [String(t._id), target(t)]));
  const oldIds = oldTags.map((t) => t._id);

  for (const Model of [Event, Performer, Merchant]) {
    const docs = await Model.find({ tagIds: { $in: oldIds } });
    for (const doc of docs) {
      const next = [...new Set(doc.tagIds.map((id) => String(remap.get(String(id)) ?? id)))];
      doc.tagIds = next;
      await doc.save();
    }
  }
  await Tag.deleteMany({ _id: { $in: oldIds } });
  console.log(`Tags consolidated: ${oldTags.length} old tags merged into ${TAGS.length}`);
}

async function ensurePerformer(payload) {
  const match = { name: payload.name };
  return Performer.findOneAndUpdate(match, payload, { upsert: true, new: true, setDefaultsOnInsert: true });
}

async function ensureMerchant(payload) {
  const match = { name: payload.name };
  return Merchant.findOneAndUpdate(match, payload, { upsert: true, new: true, setDefaultsOnInsert: true });
}

async function ensureEvent(payload) {
  return Event.findOneAndUpdate(
    { title: payload.title, day: payload.day },
    payload,
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

async function ensureNews(payload) {
  return News.findOneAndUpdate(
    { title: payload.title },
    payload,
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

async function seedFestival({ adminUserId, organizerUserId }) {
  if (!adminUserId || !organizerUserId) {
    throw new Error('Both seeded identity user IDs are required');
  }

  // --- Tagy ---
  const tagMap = {};
  for (const def of TAGS) {
    const tag = await ensureTag(def.name, def.color);
    tagMap[def.name] = tag._id;
  }
  await consolidateTags(tagMap);
  const T = { lecture: tagMap['Přednáška'], workshop: tagMap['Workshop'], other: tagMap['Ostatní'] };

  // --- Účinkující ---
  const performerDefs = [
    { key: 'aster', name: 'Aster Kova', bio: 'Hrdinský průvodce fantasy světem s láskou k improvizaci a interaktivním show.', tags: [T.other] },
    { key: 'nova', name: 'Nova Circuit', bio: 'Elektronický performer, který spojuje hudbu, videoprojekce a futuristickou scénografii.', tags: [T.other] },
    { key: 'krystof', name: 'Kryštof Hruška', bio: 'Lektor deskových her s pravidelným výukovým programem pro nové i zkušené hráče.', tags: [T.workshop] },
    { key: 'lenka', name: 'Lenka Dvořáková', bio: 'Herní designérka, která s týmem vydala několik deskovek. Mluví o tom, jak z nápadu vznikne hra v krabici.', tags: [T.lecture] },
    { key: 'gorn', name: 'Mistr Gorn', bio: 'Stage fighter a instruktor LARPu. Učí bezpečný souboj se zbraněmi z pěny i dřeva.', tags: [T.workshop] },
    { key: 'vojta', name: 'Vojta „Pixel“ Marek', bio: 'Indie vývojář a pixel artista. Vydal tři malé hry a rád vypráví, co se při tom pokazilo.', tags: [T.lecture, T.workshop] },
    { key: 'eliska', name: 'Dr. Eliška Strnadová', bio: 'Astrofyzička, která pro sci-fi fanoušky rozebírá, co by ve vesmíru opravdu fungovalo.', tags: [T.lecture] },
    { key: 'tavirna', name: 'Kolektiv Tavírna', bio: 'Pětičlenná kapela hrající folk-fantasy hospodské písně, u kterých se zpívá celý sál.', tags: [T.other] },
    { key: 'tereza', name: 'Tereza Šípková', bio: 'Kostýmní výtvarnice a cosplayerka, specialistka na rekvizity z EVA pěny a termoplastu.', tags: [T.workshop] },
    { key: 'marek', name: 'Marek „Kostka“ Vlček', bio: 'Dungeon Master s dvacetiletou praxí. Vede one-shoty pro nováčky i hráčské matadory.', tags: [T.other, T.workshop] },
    { key: 'adam', name: 'Adam Lorenc', bio: 'Autor fantasy románů o rozpadajícím se císařství. Mluví o tvorbě světů a podepisuje knihy.', tags: [T.lecture, T.other] }
  ];
  const P = {};
  for (const def of performerDefs) {
    const doc = await ensurePerformer({ name: def.name, bio: def.bio, imageUrl: '', published: true, tagIds: def.tags });
    P[def.key] = doc._id;
  }

  // --- Místa a prodejci ---
  const merchantDefs = [
    { name: 'Arcane Goods', description: 'Měkké a technické suvenýry inspirované fantastickými světy a fandomem.', tags: [T.other] },
    { name: 'Pixel & Paper', description: 'Knihy, plakáty a deskové hry s moderním grafickým stylem.', tags: [T.other] },
    { name: 'Kostičky & spol.', description: 'Sady kostek, herní podložky, pouzdra na karty a vše pro stolní RPG.', tags: [T.other] },
    { name: 'Drakův sklad', description: 'Figurky, miniatury a barvy pro malíře. U stánku běží ukázkové malování.', tags: [T.workshop, T.other] },
    { name: 'Retro Herna', description: 'Zrenovované retro konzole a kazety. Hrát si můžete rovnou na místě.', tags: [T.other] },
    { name: 'Kovárna U Dvou mečů', description: 'Bezpečné LARPové zbraně, štíty a brnění z pěny a kůže.', tags: [T.other] },
    { name: 'Cosplay Dílna', description: 'Materiály na kostýmy, parukářské služby a drobné opravy kostýmů na místě.', tags: [T.workshop, T.other] },
    { name: 'Tavírna U Zlaté kostky', description: 'Festivalové občerstvení: polévka z kotlíku, medovina bez alkoholu a sladké svitky.', tags: [T.other] },
    { name: 'Kniha & Svitek', description: 'Knihkupectví se sci-fi a fantasy, včetně titulů hostů festivalu.', tags: [T.lecture, T.other] }
  ];
  for (const def of merchantDefs) {
    await ensureMerchant({
      name: def.name,
      description: def.description,
      website: 'https://example.com',
      imageUrl: '',
      published: true,
      tagIds: def.tags
    });
  }

  // --- Program ---
  const ev = (day, startTime, endTime, location, title, tag, performers, description, extra = {}) => ({
    title, day, startTime, endTime, location, status: 'published',
    tagIds: [tag], performerIds: performers, description, ...extra
  });

  const events = [
    // První den
    ev(D1, '09:30', '10:00', 'Hala A', `Slavnostní zahájení ConCrunch ${festivalYear}`, T.other, [P.aster], 'Zahájení festivalu, představení programu a krátká fantasy scénka pro všechny návštěvníky.'),
    ev(D1, '10:00', '11:00', 'Hala A', 'Rytířská bitva v podsvětí', T.other, [P.aster], 'Přivítejte fantasy show s interaktivním dobrodružstvím a kostýmovou výpravou.'),
    ev(D1, '11:30', '12:30', 'Přednáškový sál', 'Přednáška: Jak vzniká deskovka od nápadu po krabici', T.lecture, [P.lenka], 'Prototypy, testování, ilustrace i výroba. Vše, co se děje, než hra skončí na pultu obchodu.'),
    ev(D1, '12:00', '13:30', 'Workshop Studio', 'Workshop: Malování miniatur pro začátečníky', T.workshop, [P.krystof], 'Naučíte se základní techniky malování figurek. Barvy a štětce jsou k dispozici na místě.'),
    ev(D1, '13:00', '14:30', 'Hala B', 'Týdenní turnaj v aréně', T.other, [P.nova], 'Turnaj a závěrečná show ve stylu futuristické arény.'),
    ev(D1, '14:30', '15:30', 'Přednáškový sál', 'Přednáška: Sci-fi vs. realita', T.lecture, [P.eliska], 'Které filmové triky by fyzika dovolila a které ne. Od warpových pohonů po kolonie na Marsu.'),
    ev(D1, '16:00', '17:30', 'Deskoherna', 'Open play: deskovky pro všechny', T.other, [P.krystof], 'Volné hraní s lektory, kteří vám vysvětlí pravidla jakékoli hry z naší herní knihovny.'),
    ev(D1, '17:00', '18:00', 'Přednáškový sál', 'Přednáška: Pixel art a retro estetika v moderních hrách', T.lecture, [P.vojta], 'Proč se pixely vrací a jak s malým rozpočtem vytvořit hru, která vypadá výrazně.'),
    ev(D1, '19:00', '20:30', 'Hala A', 'Večerní koncert: Kolektiv Tavírna', T.other, [P.tavirna], 'Hospodské fantasy písně, u kterých se zpívá celý sál.'),

    // Prostřední den
    ev(D2, '10:00', '11:30', 'Hala A', 'Workshop: Stage combat a bezpečný LARP', T.workshop, [P.gorn], 'Základy bezpečného souboje se zbraněmi z pěny. Nutné je pohodlné oblečení.'),
    ev(D2, '11:00', '12:30', 'Workshop Studio', 'Workshop: Rychlý start do deskových her', T.workshop, [P.krystof], 'Praktický workshop pro hráče i začátečníky v příznivém prostředí.'),
    ev(D2, '12:00', '13:00', 'Přednáškový sál', 'Přednáška: Od herní jam ke Steamu', T.lecture, [P.vojta], 'Příběh první indie hry: co se povedlo, co se nepovedlo a co bych příště udělal jinak.'),
    ev(D2, '13:30', '15:00', 'Workshop Studio', 'Workshop: Rekvizity z EVA pěny', T.workshop, [P.tereza], 'Vyrobíte si vlastní rekvizitu od vystřižení šablony po lakování. Materiál zajištěn.'),
    ev(D2, '14:00', '17:00', 'Deskoherna', 'D&D one-shot pro nováčky: Hrobka zapomenutého krále', T.other, [P.marek], 'Hra pro začátečníky. Postavy jsou připravené, stačí přijít a hrát.'),
    ev(D2, '15:30', '16:30', 'Přednáškový sál', 'Přednáška: Světotvorba, jak vymyslet fantasy svět, který dává smysl', T.lecture, [P.adam], 'Mapy, magie, ekonomika i jazyk. Praktické tipy pro autory, herní mistry i hráče.'),
    ev(D2, '17:00', '18:00', 'Knižní koutek', 'Autogramiáda: Adam Lorenc', T.other, [P.adam], 'Podpis knih a krátký rozhovor s autorem.'),
    ev(D2, '18:00', '19:00', 'Náměstí před hlavní halou', 'Speciální cosplay walk', T.other, [P.aster], 'Vystoupení a pomalý průchod s kostýmy v rámci večerního programu.', { status: 'cancelled', cancellationReason: 'Silný déšť a technické omezení' }),
    ev(D2, '19:30', '21:00', 'Hala A', 'Cosplay soutěž', T.other, [P.tereza, P.aster], 'Soutěž o nejlepší kostým a nejlepší rekvizitu. Přihlášení u vstupu do haly.'),

    // Poslední den
    ev(D3, '10:00', '11:30', 'Workshop Studio', 'Workshop: První hra za hodinu', T.workshop, [P.vojta], 'Ve zjednodušeném enginu si složíte jednoduchou hru. Stačí vlastní notebook.'),
    ev(D3, '10:30', '12:00', 'Deskoherna', 'Rodinný deskoherní turnaj', T.other, [P.krystof], 'Turnaj pro děti i dospělé v jednoduchých hrách. Vítěz získá cenu od partnerů festivalu.'),
    ev(D3, '11:00', '12:00', 'Přednáškový sál', 'Přednáška: Hudba ve hrách a filmech', T.lecture, [P.nova], 'Jak funguje adaptivní hudba, proč nás fanfáry zvedají ze židle a jak vznikají zvuky ze sci-fi.'),
    ev(D3, '12:30', '14:00', 'Workshop Studio', 'Workshop: Improvizace a hraní postavy pro D&D', T.workshop, [P.marek], 'Cvičení pro hráče, které vám pomůže oživit postavu a sehrát ji před ostatními.'),
    ev(D3, '13:00', '14:00', 'Přednáškový sál', 'Přednáška: Budoucnost herního designu', T.lecture, [P.lenka], 'Co čeká hry v příštích letech: od hybridních deskovek po příběhy, které se mění podle hráčů.'),
    ev(D3, '14:30', '16:00', 'Hala A', 'Velká finálová bitva', T.other, [P.gorn, P.aster], 'Závěrečná LARPová bitva pro všechny odvážné. Zbraně jsou zapůjčeny na místě.'),
    ev(D3, '16:30', '17:30', 'Hala B', 'Losování tomboly a zakončení', T.other, [], 'Předání cen soutěží a slavnostní losování tomboly.'),
    ev(D3, '18:00', '19:30', 'Hala A', 'Závěrečná party: Nova Circuit DJ set', T.other, [P.nova, P.tavirna], 'Poslední večer festivalu s hudbou, projekcemi a společným tancem.'),
    ev(D3, '20:00', '21:00', 'Hala A', 'Speciální host (bude upřesněn)', T.other, [], 'Překvapení pro návštěvníky. Detaily doplníme.', { status: 'draft' })
  ];

  for (const event of events) {
    await ensureEvent({ ...event, createdBy: adminUserId, updatedBy: adminUserId });
  }

  await ensureNews({
    title: 'Festival otevírá nové herní zóny',
    content: 'Na festivalu se letos rozšiřuje gaming zóna o interaktivní stánky a večerní turnaje. Všichni návštěvníci se mohou těšit na nová setkání a workshopy.',
    status: 'published',
    publishedAt: new Date(),
    authorId: organizerUserId
  });

  await ensureNews({
    title: 'Připravujeme doplňkový program pro děti',
    content: 'Přidáváme nový program navržený pro děti a rodiny, včetně jednodušších workshopů, představení a relaxačních koutek.',
    status: 'draft',
    publishedAt: null,
    authorId: organizerUserId
  });

  await ensureNews({
    title: `ConCrunch ${festivalYear}`,
    content: `Termín festivalu ConCrunch ${festivalYear} je ${czDate(startDate)} až ${czDate(endDate)}`,
    status: 'published',
    publishedAt: new Date(),
    authorId: organizerUserId
  });

  console.log('Seeding finished');
}

module.exports = { seedFestival };

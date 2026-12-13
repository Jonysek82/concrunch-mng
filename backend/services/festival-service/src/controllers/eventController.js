const Event = require('../models/Event');
const Performer = require('../models/Performer');
const Tag = require('../models/Tag');
const { isValidObjectId, dateTimeToValue } = require('../utils/validators');
const { pickEventChanges, mergeEventSchedule, uniqueIds } = require('../utils/eventUpdate');
const { getFestivalConfig, isFestivalDate } = require('../config/festival');
const { buildMoveNews, buildCancelNews } = require('../utils/eventNews');
const { createAutoNews } = require('./newsController');

const normalizeEventQuery = (query) => {
  const filters = { status: { $in: ['published', 'cancelled'] } };
  if (query.tag) filters.tagIds = { $in: [query.tag] };
  if (query.day && /^\d{4}-\d{2}-\d{2}$/.test(query.day)) {
    filters.day = new Date(`${query.day}T00:00:00.000Z`);
  }
  return filters;
};

const listPublicEvents = async (req, res, next) => {
  try {
    const filter = normalizeEventQuery(req.query);
    const events = await Event.find(filter)
      .populate('performerIds')
      .populate('tagIds')
      .sort({ day: 1, startTime: 1 });
    res.json(events);
  } catch (err) {
    next(err);
  }
};

const getPublicEventById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ message: 'Neplatné ID události' });
    const event = await Event.findOne({ _id: id, status: { $in: ['published', 'cancelled'] } })
      .populate('performerIds')
      .populate('tagIds');
    if (!event) return res.status(404).json({ message: 'Událost nebyla nalezena' });
    res.json(event);
  } catch (err) {
    next(err);
  }
};

const listAdminEvents = async (req, res, next) => {
  try {
    const events = await Event.find({}).populate('performerIds').populate('tagIds').sort({ day: 1, startTime: 1 });
    res.json(events);
  } catch (err) {
    next(err);
  }
};

const createEvent = async (req, res, next) => {
  try {
    const { title, description, day, startTime, endTime, location, performerIds = [], tagIds = [], status = 'draft' } = req.body;
    const festival = getFestivalConfig();
    if (!isFestivalDate(day, festival)) {
      return res.status(400).json({ message: `Datum musí být v rozsahu ${festival.startDate} až ${festival.endDate}` });
    }
    if (!dateTimeToValue(day, startTime, endTime)) {
      return res.status(400).json({ message: 'Neplatný čas; začátek i konec musí být ve formátu HH:MM a konec musí být později' });
    }
    const uniquePerformerIds = uniqueIds(performerIds);
    const uniqueTagIds = uniqueIds(tagIds);
    const performerCount = await Performer.countDocuments({ _id: { $in: uniquePerformerIds } });
    if (performerCount !== uniquePerformerIds.length) {
      return res.status(400).json({ message: 'Některý z vybraných účinkujících neexistuje' });
    }
    const tagCount = await Tag.countDocuments({ _id: { $in: uniqueTagIds } });
    if (tagCount !== uniqueTagIds.length) {
      return res.status(400).json({ message: 'Některý z vybraných tagů neexistuje' });
    }
    const event = new Event({
      title,
      description,
      day,
      startTime,
      endTime,
      location,
      performerIds: uniquePerformerIds,
      tagIds: uniqueTagIds,
      status,
      createdBy: req.user._id,
      updatedBy: req.user._id
    });
    await event.save();
    res.status(201).json(event);
  } catch (err) {
    if (err.name === 'ValidationError') return res.status(400).json({ message: err.message });
    next(err);
  }
};

// US4 Úprava/přesun akce – PUT /api/events/:id (i /api/admin/events/:id).
// Organizátor nebo správce změní údaje akce, např. přesune ji na jiný den, čas nebo místo.
const updateEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ message: 'Neplatné ID události' });

    // Bereme jen pole z formuláře „Upravit akci“, ostatní se ignorují.
    const changes = pickEventChanges(req.body);
    if (Object.keys(changes).length === 0) {
      return res.status(400).json({ message: 'Nebyly zadány žádné údaje ke změně' });
    }

    const event = await Event.findById(id);
    if (!event) return res.status(404).json({ message: 'Událost nebyla nalezena' });
    const festival = getFestivalConfig();
    if (changes.day && !isFestivalDate(changes.day, festival)) {
      return res.status(400).json({ message: `Datum musí být v rozsahu ${festival.startDate} až ${festival.endDate}` });
    }

    // Zrušenou akci nejde upravit – ve formuláři je zamčená a zobrazuje jen důvod zrušení.
    if (event.status === 'cancelled') {
      return res.status(409).json({ message: 'Zrušenou akci nelze upravit' });
    }

    // Konec musí být později než začátek – kontrolujeme výsledný stav (uložené údaje + změny),
    // takže kontrola platí i při změně jen jednoho z časů.
    const schedule = mergeEventSchedule(event, changes);
    if (!dateTimeToValue(new Date(schedule.day), schedule.startTime, schedule.endTime)) {
      return res.status(400).json({ message: 'Konec musí být později než začátek' });
    }

    // Přiřazení účinkující a tagy musí existovat.
    if (changes.performerIds) {
      changes.performerIds = uniqueIds(changes.performerIds);
      const count = await Performer.countDocuments({ _id: { $in: changes.performerIds } });
      if (count !== changes.performerIds.length) {
        return res.status(400).json({ message: 'Některý z vybraných účinkujících neexistuje' });
      }
    }
    if (changes.tagIds) {
      changes.tagIds = uniqueIds(changes.tagIds);
      const count = await Tag.countDocuments({ _id: { $in: changes.tagIds } });
      if (count !== changes.tagIds.length) {
        return res.status(400).json({ message: 'Některý z vybraných tagů neexistuje' });
      }
    }

    // US6: u zveřejněné akce, které se mění termín nebo místo, vznikne automaticky aktualita.
    const moveNews = buildMoveNews(event.toObject(), changes);

    Object.assign(event, changes, { updatedBy: req.user._id });
    await event.save();
    await createAutoNews(moveNews, req.user._id);
    await event.populate(['performerIds', 'tagIds']);
    res.json(event);
  } catch (err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') return res.status(400).json({ message: err.message });
    next(err);
  }
};

// US5 Zrušení akce – PATCH /api/events/:id/cancel (i /api/admin/events/:id/cancel).
// Akce zůstane ve veřejném programu označená jako zrušená, s nepovinným důvodem.
// US6: zároveň se automaticky zveřejní aktualita o zrušení.
const cancelEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ message: 'Neplatné ID události' });
    const cancellationReason = typeof req.body.cancellationReason === 'string' ? req.body.cancellationReason.trim() : '';
    const event = await Event.findById(id);
    if (!event) return res.status(404).json({ message: 'Událost nebyla nalezena' });
    if (event.status === 'draft') {
      return res.status(409).json({ message: 'Koncept akce nelze zrušit' });
    }
    if (event.status === 'cancelled') {
      return res.status(409).json({ message: 'Akce už je zrušená' });
    }
    event.status = 'cancelled';
    event.cancellationReason = cancellationReason;
    event.updatedBy = req.user._id;
    await event.save();
    await createAutoNews(buildCancelNews(event.toObject(), cancellationReason), req.user._id);
    await event.populate(['performerIds', 'tagIds']);
    res.json(event);
  } catch (err) {
    next(err);
  }
};

const deleteEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const event = await Event.findByIdAndDelete(id);
    if (!event) return res.status(404).json({ message: 'Událost nebyla nalezena' });
    res.json({ message: 'Událost smazána' });
  } catch (err) {
    next(err);
  }
};

module.exports = { listPublicEvents, getPublicEventById, listAdminEvents, createEvent, updateEvent, cancelEvent, deleteEvent };

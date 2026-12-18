const News = require('../models/News');
const Event = require('../models/Event');
const { isValidObjectId } = require('../utils/validators');

// Pole, která smí organizátor/správce při zadání nebo úpravě aktuality poslat.
// source, trigger, authorId, publishedAt… nastavuje jen server.
const EDITABLE_NEWS_FIELDS = ['title', 'content', 'status', 'eventId'];

const pickNewsFields = (body = {}) => {
  const data = {};
  for (const field of EDITABLE_NEWS_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(body, field) && body[field] !== undefined) data[field] = body[field];
  }
  if (data.eventId === '') data.eventId = null;
  return data;
};

// Navázaná akce musí existovat (proklik z aktuality na detail akce).
const eventExists = async (eventId) => {
  if (eventId === null || eventId === undefined) return true;
  return (await Event.countDocuments({ _id: eventId })) > 0;
};

// Nastaví časové značky podle nového stavu.
const applyStatus = (item, status, now = new Date()) => {
  if (status === 'published') {
    if (item.status !== 'published' || !item.publishedAt) item.publishedAt = now;
    item.withdrawnAt = null;
  } else if (status === 'draft') {
    item.publishedAt = null;
    item.withdrawnAt = null;
  } else if (status === 'withdrawn') {
    item.withdrawnAt = now;
  }
  item.status = status;
};

const listPublicNews = async (req, res, next) => {
  try {
    const items = await News.find({ status: 'published' }).sort({ publishedAt: -1, createdAt: -1 });
    res.json(items);
  } catch (err) {
    next(err);
  }
};

const getPublicNewsById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ message: 'Neplatné ID článku' });
    const item = await News.findOne({ _id: id, status: 'published' });
    if (!item) return res.status(404).json({ message: 'Článek nebyl nalezen' });
    res.json(item);
  } catch (err) {
    next(err);
  }
};

const listNews = async (req, res, next) => {
  try {
    const items = await News.find({}).sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    next(err);
  }
};

// US6 Ruční zadání aktuality – POST /api/news (i /api/admin/news).
const createNews = async (req, res, next) => {
  try {
    const data = pickNewsFields(req.body);
    if (!(await eventExists(data.eventId))) {
      return res.status(400).json({ message: 'Vybraná akce neexistuje' });
    }
    const item = new News({
      title: data.title,
      content: data.content,
      eventId: data.eventId || null,
      source: 'manual',
      authorId: req.user._id
    });
    applyStatus(item, data.status || 'draft');
    await item.save();
    res.status(201).json(item);
  } catch (err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') return res.status(400).json({ message: err.message });
    next(err);
  }
};

// US6 Úprava aktuality – PUT /api/news/:id. Posílá se jen to, co se mění.
// Stav withdrawn → published aktualitu znovu zveřejní.
const updateNews = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ message: 'Neplatné ID článku' });
    const data = pickNewsFields(req.body);
    if (Object.keys(data).length === 0) {
      return res.status(400).json({ message: 'Nebyly zadány žádné údaje ke změně' });
    }
    const item = await News.findById(id);
    if (!item) return res.status(404).json({ message: 'Článek nebyl nalezen' });
    if (data.eventId !== undefined && !(await eventExists(data.eventId))) {
      return res.status(400).json({ message: 'Vybraná akce neexistuje' });
    }
    const { status, ...rest } = data;
    Object.assign(item, rest);
    if (status !== undefined && status !== item.status) applyStatus(item, status);
    await item.save();
    res.json(item);
  } catch (err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') return res.status(400).json({ message: err.message });
    next(err);
  }
};

// US6 Zrušení zveřejnění aktuality – PATCH /api/news/:id/withdraw.
// Zveřejněná aktualita zmizí z veřejného výpisu, v administraci zůstane.
const withdrawNews = async (req, res, next) => {
  try {
    const { id } = req.params;
    const item = await News.findById(id);
    if (!item) return res.status(404).json({ message: 'Článek nebyl nalezen' });
    if (item.status !== 'published') {
      return res.status(409).json({ message: 'Zrušit zveřejnění jde jen u zveřejněné aktuality' });
    }
    applyStatus(item, 'withdrawn');
    await item.save();
    res.json(item);
  } catch (err) {
    next(err);
  }
};

const deleteNews = async (req, res, next) => {
  try {
    const { id } = req.params;
    const item = await News.findByIdAndDelete(id);
    if (!item) return res.status(404).json({ message: 'Článek nebyl nalezen' });
    res.json({ message: 'Článek smazán' });
  } catch (err) {
    next(err);
  }
};

// US6 Automatické vygenerování aktuality (volá eventController při přesunu/zrušení akce).
// Chyba při ukládání aktuality nesmí shodit už provedenou změnu akce – jen se zaloguje.
const createAutoNews = async (payload, authorId) => {
  if (!payload) return null;
  try {
    const item = new News({ ...payload, authorId });
    applyStatus(item, payload.status || 'published');
    await item.save();
    return item;
  } catch (err) {
    console.error('Auto news creation failed', err);
    return null;
  }
};

module.exports = {
  listPublicNews,
  getPublicNewsById,
  listNews,
  createNews,
  updateNews,
  withdrawNews,
  deleteNews,
  createAutoNews,
  pickNewsFields,
  applyStatus
};

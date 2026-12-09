const Tag = require('../models/Tag');
const Performer = require('../models/Performer');
const Merchant = require('../models/Merchant');
const Event = require('../models/Event');
const { isValidObjectId } = require('../utils/validators');

// Diakritika se odstraní, ať je slug čitelný (Přednáška -> prednaska).
const slugify = (value) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const listTags = async (req, res, next) => {
  try {
    const tags = await Tag.find({}).sort({ name: 1 });
    res.json(tags);
  } catch (err) {
    next(err);
  }
};

const createTag = async (req, res, next) => {
  try {
    const { name, color = '#8b5cf6', type = 'general' } = req.body;
    const slug = slugify(name || '');
    if (!name || !slug) return res.status(400).json({ message: 'Název tagu je povinný' });
    const existing = await Tag.findOne({ $or: [{ name }, { slug }] });
    if (existing) return res.status(409).json({ message: 'Tag s tímto názvem nebo slugem již existuje' });
    const tag = new Tag({ name, slug, color, type });
    await tag.save();
    res.status(201).json(tag);
  } catch (err) {
    if (err.name === 'ValidationError') return res.status(400).json({ message: err.message });
    next(err);
  }
};

const updateTag = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ message: 'Neplatné ID tagu' });
    const tag = await Tag.findById(id);
    if (!tag) return res.status(404).json({ message: 'Tag nebyl nalezen' });
    const newName = Object.prototype.hasOwnProperty.call(req.body, 'name') ? req.body.name.trim() : tag.name;
    if (!newName) return res.status(400).json({ message: 'Název tagu je povinný' });
    const slug = slugify(newName);
    if (!slug) return res.status(400).json({ message: 'Název tagu musí obsahovat písmena nebo číslice' });
    const duplicate = await Tag.findOne({ _id: { $ne: id }, $or: [{ name: newName }, { slug }] });
    if (duplicate) return res.status(409).json({ message: 'Tag s tímto názvem nebo slugem již existuje' });
    tag.name = newName;
    tag.slug = slug;
    if (req.body.color) tag.color = req.body.color;
    if (req.body.type) tag.type = req.body.type;
    await tag.save();
    res.json(tag);
  } catch (err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      return res.status(400).json({ message: err.message });
    }
    next(err);
  }
};

const deleteTag = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ message: 'Neplatné ID tagu' });
    const tag = await Tag.findById(id);
    if (!tag) return res.status(404).json({ message: 'Tag nebyl nalezen' });
    await Promise.all([
      Performer.updateMany({}, { $pull: { tagIds: tag._id } }),
      Merchant.updateMany({}, { $pull: { tagIds: tag._id } }),
      Event.updateMany({}, { $pull: { tagIds: tag._id } })
    ]);
    await tag.deleteOne();
    res.json({ message: 'Tag smazán' });
  } catch (err) {
    next(err);
  }
};

module.exports = { listTags, createTag, updateTag, deleteTag };

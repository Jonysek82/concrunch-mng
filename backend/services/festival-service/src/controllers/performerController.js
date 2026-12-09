const Performer = require('../models/Performer');
const Tag = require('../models/Tag');
const { isValidObjectId } = require('../utils/validators');
const { uniqueIds } = require('../utils/eventUpdate');
const allowedTagTypes = new Set(['performer', 'general']);

const listPublicPerformers = async (req, res, next) => {
  try {
    const performers = await Performer.find({ published: true }).populate('tagIds').sort({ name: 1 });
    res.json(performers);
  } catch (err) {
    next(err);
  }
};

const getPublicPerformerById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ message: 'Neplatné ID interpreta' });
    const performer = await Performer.findOne({ _id: id, published: true }).populate('tagIds');
    if (!performer) return res.status(404).json({ message: 'Interpret nebyl nalezen' });
    res.json(performer);
  } catch (err) {
    next(err);
  }
};

const listPerformers = async (req, res, next) => {
  try {
    const performers = await Performer.find({}).populate('tagIds').sort({ name: 1 });
    res.json(performers);
  } catch (err) {
    next(err);
  }
};

const createPerformer = async (req, res, next) => {
  try {
    const tagIds = uniqueIds(req.body.tagIds || []);
    const tags = await Tag.find({ _id: { $in: tagIds } });
    if (tags.length !== tagIds.length) {
      return res.status(400).json({ message: 'Některý z vybraných tagů neexistuje' });
    }
    const wrongTag = tags.find((tag) => !allowedTagTypes.has(tag.type));
    if (wrongTag) {
      return res.status(400).json({ message: 'Tag nemá typ vhodný pro účinkujícího' });
    }
    const performer = new Performer({ ...req.body, tagIds, published: req.body.published !== undefined ? req.body.published : true });
    await performer.save();
    res.status(201).json(performer);
  } catch (err) {
    if (err.name === 'ValidationError') return res.status(400).json({ message: err.message });
    next(err);
  }
};

const updatePerformer = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) return res.status(400).json({ message: 'Neplatné ID interpreta' });
    const performer = await Performer.findById(id);
    if (!performer) return res.status(404).json({ message: 'Interpret nebyl nalezen' });
    if (req.body.tagIds) {
      const tagIds = uniqueIds(req.body.tagIds);
      const tags = await Tag.find({ _id: { $in: tagIds } });
      if (tags.length !== tagIds.length) {
        return res.status(400).json({ message: 'Některý z vybraných tagů neexistuje' });
      }
      const wrongTag = tags.find((tag) => !allowedTagTypes.has(tag.type));
      if (wrongTag) {
        return res.status(400).json({ message: 'Tag nemá typ vhodný pro účinkujícího' });
      }
      req.body.tagIds = tagIds;
    }
    Object.assign(performer, req.body);
    await performer.save();
    res.json(performer);
  } catch (err) {
    next(err);
  }
};

const deletePerformer = async (req, res, next) => {
  try {
    const { id } = req.params;
    const performer = await Performer.findByIdAndDelete(id);
    if (!performer) return res.status(404).json({ message: 'Interpret nebyl nalezen' });
    res.json({ message: 'Interpret smazán' });
  } catch (err) {
    next(err);
  }
};

module.exports = { listPublicPerformers, getPublicPerformerById, listPerformers, createPerformer, updatePerformer, deletePerformer };

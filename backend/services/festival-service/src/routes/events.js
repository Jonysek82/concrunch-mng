const express = require('express');
const { listPublicEvents, getPublicEventById, listAdminEvents, createEvent, updateEvent, cancelEvent, deleteEvent } = require('../controllers/eventController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const { STAFF, ADMIN_ONLY } = require('../utils/roles');
const { handleValidation, objectIdParam, eventRules, updateEventRules, cancelEventRules } = require('../utils/validators');
const audit = require('../../../../shared/auditMiddleware');
const { getFestivalConfig } = require('../config/festival');

const router = express.Router();

router.get('/', listPublicEvents);
router.get('/config', (req, res, next) => {
  try {
    res.json(getFestivalConfig());
  } catch (err) {
    next(err);
  }
});
router.get('/admin', authMiddleware, roleMiddleware(STAFF), listAdminEvents);
router.get('/:id', getPublicEventById);
router.post('/', authMiddleware, roleMiddleware(STAFF), eventRules, handleValidation, audit('event.create', 'event'), createEvent);
router.put('/:id', authMiddleware, roleMiddleware(STAFF), [objectIdParam('id', 'události'), ...updateEventRules], handleValidation, audit('event.update', 'event'), updateEvent);
router.patch('/:id/cancel', authMiddleware, roleMiddleware(STAFF), [objectIdParam('id', 'události'), ...cancelEventRules], handleValidation, audit('event.cancel', 'event'), cancelEvent);
router.delete('/:id', authMiddleware, roleMiddleware(ADMIN_ONLY), [objectIdParam('id', 'události')], handleValidation, audit('event.delete', 'event'), deleteEvent);

module.exports = router;

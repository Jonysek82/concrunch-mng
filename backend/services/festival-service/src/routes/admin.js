const express = require('express');
const { listAdminEvents, createEvent, updateEvent, cancelEvent, deleteEvent } = require('../controllers/eventController');
const { listNews, createNews, updateNews, withdrawNews, deleteNews } = require('../controllers/newsController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const { STAFF, ADMIN_ONLY } = require('../utils/roles');
const { handleValidation, objectIdParam, eventRules, updateEventRules, cancelEventRules, newsRules, updateNewsRules } = require('../utils/validators');
const audit = require('../../../../shared/auditMiddleware');
const router = express.Router();

router.get('/events', authMiddleware, roleMiddleware(STAFF), listAdminEvents);
router.post('/events', authMiddleware, roleMiddleware(STAFF), eventRules, handleValidation, audit('event.create', 'event'), createEvent);
router.put('/events/:id', authMiddleware, roleMiddleware(STAFF), [objectIdParam('id', 'události'), ...updateEventRules], handleValidation, audit('event.update', 'event'), updateEvent);
router.patch('/events/:id/cancel', authMiddleware, roleMiddleware(STAFF), [objectIdParam('id', 'události'), ...cancelEventRules], handleValidation, audit('event.cancel', 'event'), cancelEvent);
router.delete('/events/:id', authMiddleware, roleMiddleware(ADMIN_ONLY), [objectIdParam('id', 'události')], handleValidation, audit('event.delete', 'event'), deleteEvent);
router.get('/news', authMiddleware, roleMiddleware(STAFF), listNews);
router.post('/news', authMiddleware, roleMiddleware(STAFF), newsRules, handleValidation, audit('news.created', 'news'), createNews);
router.put('/news/:id', authMiddleware, roleMiddleware(STAFF), [objectIdParam('id', 'článku'), ...updateNewsRules], handleValidation, audit('news.updated', 'news'), updateNews);
router.patch('/news/:id/withdraw', authMiddleware, roleMiddleware(STAFF), [objectIdParam('id', 'článku')], handleValidation, audit('news.withdrawn', 'news'), withdrawNews);
router.delete('/news/:id', authMiddleware, roleMiddleware(ADMIN_ONLY), [objectIdParam('id', 'článku')], handleValidation, audit('news.deleted', 'news'), deleteNews);

module.exports = router;

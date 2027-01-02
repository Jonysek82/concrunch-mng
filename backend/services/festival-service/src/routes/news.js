const express = require('express');
const { listPublicNews, getPublicNewsById, listNews, createNews, updateNews, withdrawNews, deleteNews } = require('../controllers/newsController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const { STAFF, ADMIN_ONLY } = require('../utils/roles');
const { handleValidation, objectIdParam, newsRules, updateNewsRules } = require('../utils/validators');
const audit = require('../../../../shared/auditMiddleware');
const router = express.Router();

router.get('/', listPublicNews);
router.get('/admin', authMiddleware, roleMiddleware(STAFF), listNews);
router.get('/:id', getPublicNewsById);
router.post('/', authMiddleware, roleMiddleware(STAFF), newsRules, handleValidation, audit('news.created', 'news'), createNews);
router.put('/:id', authMiddleware, roleMiddleware(STAFF), [objectIdParam('id', 'novinky'), ...updateNewsRules], handleValidation, audit('news.updated', 'news'), updateNews);
router.patch('/:id/withdraw', authMiddleware, roleMiddleware(STAFF), [objectIdParam('id', 'novinky')], handleValidation, audit('news.withdrawn', 'news'), withdrawNews);
router.delete('/:id', authMiddleware, roleMiddleware(ADMIN_ONLY), [objectIdParam('id', 'novinky')], handleValidation, audit('news.deleted', 'news'), deleteNews);

module.exports = router;

const { body, param, query, validationResult } = require('express-validator');
const { ROLE_LIST } = require('./roles');
const { EDITABLE_EVENT_STATUSES } = require('./eventUpdate');
const { isValidDateOnly } = require('../config/festival');

const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: 'Validation failed', errors: errors.array().map((e) => ({ field: e.param, message: e.msg })) });
  }
  next();
};

const isValidObjectId = (value) => /^[a-fA-F0-9]{24}$/.test(value);

const objectIdParam = (fieldName = 'id', label = 'položky') =>
  param(fieldName)
    .custom((value) => isValidObjectId(value))
    .withMessage(`Neplatné ID ${label}`);

const dateTimeToValue = (day, startTime, endTime) => {
  if (!day || !startTime || !endTime) return true;
  const dateValue = day instanceof Date ? day : new Date(day);
  if (Number.isNaN(dateValue.getTime())) return false;
  const timeValid = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
  if (!timeValid(startTime) || !timeValid(endTime)) return false;
  return startTime < endTime;
};

const eventRules = [
  body('title').isString().withMessage('Název musí být řetězec').bail().trim().isLength({ min: 1, max: 200 }).withMessage('Název musí mít 1 až 200 znaků'),
  body('description').isString().withMessage('Popis musí být řetězec').bail().trim().isLength({ min: 1, max: 5000 }).withMessage('Popis je povinný a může mít nejvýše 5000 znaků'),
  body('day').custom(isValidDateOnly).withMessage('Datum musí být platné datum ve formátu YYYY-MM-DD'),
  body('startTime').matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('Začátek musí být ve formátu HH:MM'),
  body('endTime').matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('Konec musí být ve formátu HH:MM'),
  body('location').isString().withMessage('Místo musí být řetězec').bail().trim().isLength({ min: 1, max: 200 }).withMessage('Místo musí mít 1 až 200 znaků'),
  body('status').optional().isIn(['draft','published']).withMessage('Stav může být jen Koncept (draft) nebo Publikováno (published)'),
  body('performerIds').optional().isArray().withMessage('performerIds musí být pole'),
  body('performerIds.*').optional().custom((value) => isValidObjectId(value)).withMessage('Neplatné ID účinkujícího'),
  body('tagIds').optional().isArray().withMessage('tagIds musí být pole'),
  body('tagIds.*').optional().custom((value) => isValidObjectId(value)).withMessage('Neplatné ID tagu')
];

// US4 Úprava/přesun akce – všechna pole jsou nepovinná, posílá se jen to, co se mění.
const updateEventRules = [
  body('title').optional().isString().withMessage('Název musí být řetězec').bail().trim().isLength({ min: 1, max: 200 }).withMessage('Název musí mít 1 až 200 znaků'),
  body('description').optional().isString().withMessage('Popis musí být řetězec').bail().trim().isLength({ min: 1, max: 5000 }).withMessage('Popis je povinný a může mít nejvýše 5000 znaků'),
  body('day').optional().custom(isValidDateOnly).withMessage('Datum musí být platné datum ve formátu YYYY-MM-DD'),
  body('startTime').optional().matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('Začátek musí být ve formátu HH:MM'),
  body('endTime').optional().matches(/^([01]\d|2[0-3]):[0-5]\d$/).withMessage('Konec musí být ve formátu HH:MM'),
  body('location').optional().isString().withMessage('Místo musí být řetězec').bail().trim().isLength({ min: 1, max: 200 }).withMessage('Místo musí mít 1 až 200 znaků'),
  body('status').optional().isIn(EDITABLE_EVENT_STATUSES).withMessage('Stav může být jen Koncept (draft) nebo Publikováno (published)'),
  body('performerIds').optional().isArray().withMessage('performerIds musí být pole'),
  body('performerIds.*').custom((value) => isValidObjectId(value)).withMessage('Neplatné ID účinkujícího'),
  body('tagIds').optional().isArray().withMessage('tagIds musí být pole'),
  body('tagIds.*').custom((value) => isValidObjectId(value)).withMessage('Neplatné ID tagu')
];

// US6 Zadání/úprava aktuality. eventId = nepovinná vazba na akci (null/"" vazbu zruší).
const newsEventIdRule = () => body('eventId')
  .optional({ nullable: true, checkFalsy: true })
  .custom((value) => isValidObjectId(value)).withMessage('Neplatné ID akce');

const newsRules = [
  body('title').isString().withMessage('Titulek musí být řetězec').bail().trim().isLength({ min: 1, max: 150 }).withMessage('Titulek je povinný a může mít nejvýše 150 znaků'),
  body('content').isString().withMessage('Obsah musí být řetězec').bail().trim().isLength({ min: 1, max: 5000 }).withMessage('Obsah je povinný a může mít nejvýše 5000 znaků'),
  body('status').optional().isIn(['draft','published']).withMessage('Stav může být jen Koncept (draft) nebo Publikováno (published)'),
  newsEventIdRule()
];

const updateNewsRules = [
  body('title').optional().isString().withMessage('Titulek musí být řetězec').bail().trim().isLength({ min: 1, max: 150 }).withMessage('Titulek je povinný a může mít nejvýše 150 znaků'),
  body('content').optional().isString().withMessage('Obsah musí být řetězec').bail().trim().isLength({ min: 1, max: 5000 }).withMessage('Obsah je povinný a může mít nejvýše 5000 znaků'),
  body('status').optional().isIn(['draft','published','withdrawn']).withMessage('Neplatný stav aktuality'),
  newsEventIdRule()
];

// US5 Zrušení akce – důvod je nepovinný, ale musí to být text o rozumné délce.
const cancelEventRules = [
  body('cancellationReason').optional({ nullable: true }).isString().withMessage('Důvod zrušení musí být řetězec').bail().trim().isLength({ max: 500 }).withMessage('Důvod zrušení může mít nejvýše 500 znaků')
];

const performerRules = [
  body('name').isString().withMessage('Jméno musí být řetězec').bail().trim().isLength({ min: 2, max: 80 }).withMessage('Jméno musí mít 2 až 80 znaků'),
  body('bio').isString().withMessage('Bio musí být řetězec').bail().trim().isLength({ min: 1, max: 1000 }).withMessage('Bio je povinné a může mít nejvýše 1000 znaků'),
  body('imageUrl').optional({ nullable: true, checkFalsy: true }).isString().bail().custom((value) => /^https?:\/\//i.test(value)).withMessage('Zadejte platnou URL adresu'),
  body('tagIds').optional().isArray().withMessage('tagIds musí být pole'),
  body('tagIds.*').optional().custom((value) => isValidObjectId(value)).withMessage('Neplatné ID tagu')
];

const updatePerformerRules = [
  body('name').optional().isString().withMessage('Jméno musí být řetězec').bail().trim().isLength({ min: 2, max: 80 }).withMessage('Jméno musí mít 2 až 80 znaků'),
  body('bio').optional().isString().withMessage('Bio musí být řetězec').bail().trim().isLength({ min: 1, max: 1000 }).withMessage('Bio je povinné a může mít nejvýše 1000 znaků'),
  body('imageUrl').optional().isString().withMessage('Fotka musí být řetězec').bail().custom((value) => value === '' || /^https?:\/\//i.test(value)).withMessage('Zadejte platnou URL adresu'),
  body('tagIds').optional().isArray().withMessage('tagIds musí být pole'),
  body('tagIds.*').optional().custom((value) => isValidObjectId(value)).withMessage('Neplatné ID tagu')
];

const merchantRules = [
  body('name').isString().withMessage('Jméno musí být řetězec').bail().trim().isLength({ min: 2, max: 80 }).withMessage('Jméno musí mít 2 až 80 znaků'),
  body('description').isString().withMessage('Popis musí být řetězec').bail().trim().isLength({ min: 1, max: 1000 }).withMessage('Popis je povinný a může mít nejvýše 1000 znaků'),
  body('imageUrl').optional({ nullable: true, checkFalsy: true }).isString().bail().custom((value) => /^https?:\/\//i.test(value)).withMessage('Zadejte platnou URL adresu'),
  body('website').optional({ nullable: true, checkFalsy: true }).isString().bail().custom((value) => /^https?:\/\//i.test(value)).withMessage('Zadejte platnou URL adresu'),
  body('tagIds').optional().isArray().withMessage('tagIds musí být pole'),
  body('tagIds.*').optional().custom((value) => isValidObjectId(value)).withMessage('Neplatné ID tagu')
];

const updateMerchantRules = [
  body('name').optional().isString().withMessage('Jméno musí být řetězec').bail().trim().isLength({ min: 2, max: 80 }).withMessage('Jméno musí mít 2 až 80 znaků'),
  body('description').optional().isString().withMessage('Popis musí být řetězec').bail().trim().isLength({ min: 1, max: 1000 }).withMessage('Popis je povinný a může mít nejvýše 1000 znaků'),
  body('imageUrl').optional().isString().bail().custom((value) => value === '' || /^https?:\/\//i.test(value)).withMessage('Zadejte platnou URL adresu'),
  body('website').optional().isString().bail().custom((value) => value === '' || /^https?:\/\//i.test(value)).withMessage('Zadejte platnou URL adresu'),
  body('tagIds').optional().isArray().withMessage('tagIds musí být pole'),
  body('tagIds.*').optional().custom((value) => isValidObjectId(value)).withMessage('Neplatné ID tagu')
];

const tagRules = [
  body('name').isString().withMessage('Název tagu musí být řetězec').bail().trim().notEmpty().withMessage('Název tagu je povinný'),
  body('type').optional().isIn(['event','performer','merchant','general']).withMessage('Neplatný typ tagu'),
  body('color').optional().matches(/^#[0-9A-Fa-f]{6}$/).withMessage('Barva musí být ve formátu #RRGGBB')
];

const updateTagRules = [
  body('name').optional().isString().withMessage('Název tagu musí být řetězec').bail().trim().notEmpty().withMessage('Název tagu je povinný'),
  body('type').optional().isIn(['event','performer','merchant','general']).withMessage('Neplatný typ tagu'),
  body('color').optional().matches(/^#[0-9A-Fa-f]{6}$/).withMessage('Barva musí být ve formátu #RRGGBB')
];

const userRules = [
  body('username').trim().isLength({ min: 3 }).withMessage('Uživatelské jméno musí mít alespoň 3 znaky'),
  body('password').isLength({ min: 8 }).withMessage('Heslo musí mít alespoň 8 znaků'),
  body('role').optional().isIn(ROLE_LIST).withMessage('Neplatná role')
];

const updateUserRules = [
  body('username').optional().trim().isLength({ min: 3 }).withMessage('Uživatelské jméno musí mít alespoň 3 znaky'),
  body('password').optional().isLength({ min: 8 }).withMessage('Heslo musí mít alespoň 8 znaků'),
  body('role').optional().isIn(ROLE_LIST).withMessage('Neplatná role'),
  body('active').optional().isBoolean().withMessage('Aktivní musí být boolean')
];

const organizerRequestRules = [
  body('message').optional().isString().isLength({ max: 500 }).withMessage('Zpráva může mít nejvýše 500 znaků')
];

const organizerDecisionRules = [
  body('decision').isIn(['approved','rejected']).withMessage('Rozhodnutí musí být approved nebo rejected'),
  body('rejectionReason').optional().isString().isLength({ max: 500 }).withMessage('Důvod zamítnutí může mít nejvýše 500 znaků')
];

const organizerRequestListRules = [
  query('status').optional().isIn(['pending','approved','rejected']).withMessage('Neplatný stav žádosti')
];

const googleLoginRules = [
  body('credential').isString().notEmpty().withMessage('Google token je povinný')
];

module.exports = {
  handleValidation,
  isValidObjectId,
  objectIdParam,
  dateTimeToValue,
  eventRules,
  updateEventRules,
  newsRules,
  updateNewsRules,
  cancelEventRules,
  performerRules,
  updatePerformerRules,
  merchantRules,
  updateMerchantRules,
  tagRules,
  updateTagRules,
  userRules,
  updateUserRules,
  googleLoginRules,
  organizerRequestRules,
  organizerDecisionRules,
  organizerRequestListRules
};

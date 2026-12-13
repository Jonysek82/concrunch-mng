const mongoose = require('mongoose');
const { Schema } = mongoose;

// Aktualita (US6/US7). Stav: draft = koncept, published = zveřejněná,
// withdrawn = stažená (návštěvník ji už nevidí, v administraci zůstává).
const NEWS_STATUSES = ['draft', 'published', 'withdrawn'];

const newsSchema = new Schema({
  title: { type: String, required: true, trim: true },
  content: { type: String, required: true },
  status: { type: String, enum: NEWS_STATUSES, default: 'draft' },
  publishedAt: { type: Date, default: null },
  withdrawnAt: { type: Date, default: null },
  // Akce, které se aktualita týká (proklik na detail akce) – nepovinné.
  eventId: { type: Schema.Types.ObjectId, ref: 'Event', default: null },
  // manual = zadal organizátor/správce, auto = vygenerováno při přesunu/zrušení akce.
  source: { type: String, enum: ['manual', 'auto'], default: 'manual' },
  // U automatické aktuality: co ji vyvolalo (event.moved / event.cancelled).
  trigger: { type: String, default: null },
  authorId: { type: Schema.Types.ObjectId }
}, { timestamps: true });

module.exports = mongoose.model('News', newsSchema);
module.exports.NEWS_STATUSES = NEWS_STATUSES;

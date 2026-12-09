const { isValidRole } = require('../utils/roles');
const { recordAuditEvent } = require('../../../../shared/auditClient');
const crypto = require('crypto');

// Pustí dál jen přihlášeného uživatele, jehož role je v allowedRoles.
// Musí běžet až po authMiddleware, který nastaví req.user.
module.exports = (allowedRoles = []) => {
  // Chyba v názvu role se projeví hned při startu serveru, ne až u požadavku.
  const unknown = allowedRoles.filter((role) => !isValidRole(role));
  if (allowedRoles.length === 0 || unknown.length > 0) {
    throw new Error(`roleMiddleware: invalid roles ${JSON.stringify(unknown.length ? unknown : allowedRoles)}`);
  }

  return (req, res, next) => {
    const user = req.user;
    if (!user) return res.status(401).json({ message: 'Unauthorized' });
    if (!allowedRoles.includes(user.role)) {
      recordAuditEvent({
        actorId: user._id ? String(user._id) : 'visitor',
        actorRole: user.role || 'visitor',
        action: 'auth.access.denied',
        entityType: 'request',
        entityId: req.originalUrl || req.url,
        changedFields: [],
        changes: [],
        requestId: req.get('X-Request-Id') || crypto.randomUUID()
      }).catch(() => {});
      return res.status(403).json({ message: 'Forbidden' });
    }
    next();
  };
};

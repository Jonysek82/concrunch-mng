const { verifyIdentity, IdentityClientError } = require('../../../../shared/identityClient');
const { recordAuditEvent } = require('../../../../shared/auditClient');
const crypto = require('crypto');

module.exports = (req, res, next) => {
  verifyIdentity(req.get('Authorization')).then((user) => {
    req.user = { ...user, _id: user.id };
    next();
  }).catch((err) => {
    if (!(err instanceof IdentityClientError) || err.status >= 500) {
      console.error('Identity verification failed', err);
    }
    if (!res.headersSent) {
      const status = err instanceof IdentityClientError ? err.status : 503;
      const message = err instanceof IdentityClientError ? err.message : 'Identity service unavailable';
      if (status === 401) {
        recordAuditEvent({
          actorId: 'visitor',
          actorRole: 'visitor',
          action: 'auth.access.denied',
          entityType: 'request',
          entityId: req.originalUrl || req.url,
          changedFields: [],
          changes: [],
          requestId: req.get('X-Request-Id') || crypto.randomUUID()
        }).catch(() => {});
      }
      res.status(status).json({ message });
    }
  });
};

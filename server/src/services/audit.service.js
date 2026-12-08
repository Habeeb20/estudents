import AuditLog from '../models/AuditLog.js';

/** Records an admin action. Never throws: auditing must not break the action itself. */
export const audit = async (req, action, target = {}, meta = {}) => {
  try {
    await AuditLog.create({
      admin: req.user._id,
      action,
      targetType: target.type,
      targetId: target.id ? String(target.id) : undefined,
      targetLabel: target.label,
      meta,
      ip: req.ip,
    });
  } catch (err) {
    console.error('Audit log failed:', err.message);
  }
};

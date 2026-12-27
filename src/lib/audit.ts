import { prisma } from '@/lib/prisma';

interface AuditActor {
  id?: string | null;
  email?: string | null;
  role?: string | null;
}

/**
 * Records an admin action without ever blocking or failing the main operation.
 */
export async function logAudit(
  actor: AuditActor | null | undefined,
  entry: { action: string; entityType: string; entityId?: string | null; summary: string }
) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: actor?.id ?? null,
        actorEmail: actor?.email ?? 'system',
        actorRole: actor?.role ?? 'SYSTEM',
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId ?? null,
        summary: entry.summary.slice(0, 500),
      },
    });
  } catch (error) {
    console.error('Audit log write failed:', error);
  }
}

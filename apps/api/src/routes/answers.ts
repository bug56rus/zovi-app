import type { FastifyInstance } from 'fastify';
import { eq } from 'drizzle-orm';
import { db, invites } from '@code/db';

/**
 * Ответы гостя на вопросы анкеты. Отдельный аддитивный маршрут:
 * статус продолжает жить в своём роуте, ответы пишутся сюда.
 */
export default async function answersRoute(app: FastifyInstance) {
  app.post('/i/:token/answers', async (req, reply) => {
    const { token } = req.params as { token: string };
    const body = (req.body ?? {}) as { answers?: Record<string, unknown> };
    const answers =
      body.answers && typeof body.answers === 'object' && !Array.isArray(body.answers) ? body.answers : {};
    const rows = await db
      .update(invites)
      .set({ answers })
      .where(eq(invites.inviteToken, token))
      .returning({ id: invites.id });
    if (rows.length === 0) return reply.code(404).send({ error: 'invite not found' });
    return { ok: true, saved: Object.keys(answers).length };
  });
}

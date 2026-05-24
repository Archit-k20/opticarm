import { NotFoundError, createMessageId, parseMessageId, parseTowerId } from '@opticarm/core';
import {
  AUDIT_SUBJECTS,
  assertLineClearOfFog,
  cancelMessage,
  checksum64,
  createMessage,
  deliverMessage,
  dispatchMessage,
  findDispatchPath,
  relayMessage,
  statusLabel,
  type Message,
} from '@opticarm/domain';
import { requirePermission, type Principal } from '@opticarm/identity';
import { recordAudit, type AppContext } from '../context.js';

export type MessageDraft = {
  readonly originId: string;
  readonly destId: string;
  readonly glyphs: readonly number[];
};

export type MessageService = {
  create(principal: Principal, draft: MessageDraft): Promise<Message>;
  get(principal: Principal, messageId: string): Promise<Message>;
  dispatch(principal: Principal, messageId: string): Promise<Message>;
  relay(principal: Principal, messageId: string): Promise<Message>;
  deliver(principal: Principal, messageId: string): Promise<Message>;
  cancel(principal: Principal, messageId: string): Promise<Message>;
};

export function createMessageService(ctx: AppContext): MessageService {
  return {
    async create(principal, draft) {
      requirePermission(principal, 'message:write');
      return ctx.uow.withTransaction(async (repos) => {
        const origin = await repos.findTowerById(principal.tenantId, parseTowerId(draft.originId));
        const dest = await repos.findTowerById(principal.tenantId, parseTowerId(draft.destId));
        if (origin === undefined || dest === undefined) {
          throw new NotFoundError('Tower not found');
        }
        const message = createMessage({
          id: createMessageId(ctx.ids),
          tenantId: principal.tenantId,
          origin,
          dest,
          glyphs: draft.glyphs,
          now: ctx.clock.now(),
        });
        const checksum = checksum64(draft.glyphs);
        await repos.insertMessage(message);
        await recordAudit(ctx, repos, principal, {
          action: 'message.drafted',
          subjectType: AUDIT_SUBJECTS.message,
          subjectId: message.id,
          summary: `Drafted message checksum ${checksum}`,
        });
        return message;
      });
    },
    async get(principal, messageId) {
      requirePermission(principal, 'message:read');
      const message = await ctx.uow.repositories.findMessageById(
        principal.tenantId,
        parseMessageId(messageId),
      );
      if (message === undefined) {
        throw new NotFoundError('Message not found');
      }
      return message;
    },
    async dispatch(principal, messageId) {
      requirePermission(principal, 'message:write');
      return ctx.uow.withTransaction(async (repos) => {
        const message = await repos.findMessageById(principal.tenantId, parseMessageId(messageId));
        if (message === undefined) {
          throw new NotFoundError('Message not found');
        }
        const origin = await repos.findTowerById(principal.tenantId, message.originId);
        const dest = await repos.findTowerById(principal.tenantId, message.destId);
        if (origin === undefined || dest === undefined) {
          throw new NotFoundError('Tower not found');
        }
        const towers = await repos.listTowers(principal.tenantId);
        const hops = await repos.listHops(principal.tenantId);
        const holds = await repos.listFogHolds(principal.tenantId);
        const path = findDispatchPath(origin, dest, towers, hops);
        assertLineClearOfFog(origin, dest, path, towers, holds);
        const dispatched = dispatchMessage(message, ctx.clock.now());
        await repos.saveMessage(dispatched);
        await recordAudit(ctx, repos, principal, {
          action: 'message.dispatched',
          subjectType: AUDIT_SUBJECTS.message,
          subjectId: dispatched.id,
          summary: `Dispatched message now ${statusLabel(dispatched.status)}`,
        });
        return dispatched;
      });
    },
    async relay(principal, messageId) {
      requirePermission(principal, 'message:write');
      return ctx.uow.withTransaction(async (repos) => {
        const message = await repos.findMessageById(principal.tenantId, parseMessageId(messageId));
        if (message === undefined) {
          throw new NotFoundError('Message not found');
        }
        const relayed = relayMessage(message, ctx.clock.now());
        await repos.saveMessage(relayed);
        await recordAudit(ctx, repos, principal, {
          action: 'message.relayed',
          subjectType: AUDIT_SUBJECTS.message,
          subjectId: relayed.id,
          summary: `Relayed message now ${statusLabel(relayed.status)}`,
        });
        return relayed;
      });
    },
    async deliver(principal, messageId) {
      requirePermission(principal, 'message:write');
      return ctx.uow.withTransaction(async (repos) => {
        const message = await repos.findMessageById(principal.tenantId, parseMessageId(messageId));
        if (message === undefined) {
          throw new NotFoundError('Message not found');
        }
        const delivered = deliverMessage(message, ctx.clock.now());
        await repos.saveMessage(delivered);
        await recordAudit(ctx, repos, principal, {
          action: 'message.delivered',
          subjectType: AUDIT_SUBJECTS.message,
          subjectId: delivered.id,
          summary: `Delivered message now ${statusLabel(delivered.status)}`,
        });
        return delivered;
      });
    },
    async cancel(principal, messageId) {
      requirePermission(principal, 'message:write');
      return ctx.uow.withTransaction(async (repos) => {
        const message = await repos.findMessageById(principal.tenantId, parseMessageId(messageId));
        if (message === undefined) {
          throw new NotFoundError('Message not found');
        }
        const cancelled = cancelMessage(message, ctx.clock.now());
        await repos.saveMessage(cancelled);
        await recordAudit(ctx, repos, principal, {
          action: 'message.cancelled',
          subjectType: AUDIT_SUBJECTS.message,
          subjectId: cancelled.id,
          summary: `Cancelled message now ${statusLabel(cancelled.status)}`,
        });
        return cancelled;
      });
    },
  };
}

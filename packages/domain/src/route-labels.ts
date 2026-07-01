export const ROUTE_LABELS = Object.freeze({
  towers: '/towers',
  arms: '/arms',
  signals: '/signals',
  hops: '/hops',
  messages: '/messages',
  dispatch: '/dispatch',
  relay: '/relay',
  deliver: '/deliver',
  cancel: '/cancel',
  fogHolds: '/fog-holds',
  clear: '/clear',
  audit: '/audit',
});

export function towerArmsPath(towerId: string): string {
  return `${ROUTE_LABELS.towers}/${towerId}${ROUTE_LABELS.arms}`;
}

export function towerFogPath(towerId: string): string {
  return `${ROUTE_LABELS.towers}/${towerId}${ROUTE_LABELS.fogHolds}`;
}

export function messageActionPath(
  messageId: string,
  action: 'dispatch' | 'relay' | 'deliver' | 'cancel',
): string {
  return `${ROUTE_LABELS.messages}/${messageId}${ROUTE_LABELS[action]}`;
}

/** Body formats of outgoing webhooks. `auto` picks one from the target URL. */
export const WebhookFormats = ['auto', 'json', 'discord', 'slack', 'text'] as const;

export type WebhookFormat = (typeof WebhookFormats)[number];

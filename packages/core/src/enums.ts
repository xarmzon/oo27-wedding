/** Fixed choices shared by the database, the server and the forms. */
export const signupStatuses = ['interested', 'invited', 'confirmed', 'declined'] as const;
export const orderStatuses = ['reserved', 'paid', 'ready', 'collected', 'cancelled'] as const;
export const moderationStatuses = ['pending', 'approved', 'hidden'] as const;
export const moderationModes = ['pre', 'post'] as const;
export const games = ['quiz', 'puzzle', 'memory'] as const;
export const scoreDirections = ['high', 'low'] as const;
export const travelTabKeys = ['road', 'air', 'stay', 'around'] as const;

export type SignupStatus = (typeof signupStatuses)[number];
export type OrderStatus = (typeof orderStatuses)[number];
export type ModerationStatus = (typeof moderationStatuses)[number];
export type ModerationMode = (typeof moderationModes)[number];
export type Game = (typeof games)[number];
export type TravelTabKey = (typeof travelTabKeys)[number];

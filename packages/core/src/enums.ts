/** Fixed choices shared by the database, the server and the forms. */
export const signupStatuses = ['interested', 'invited', 'confirmed', 'declined'] as const;
export const orderStatuses = ['reserved', 'paid', 'ready', 'collected', 'cancelled'] as const;
export const moderationStatuses = ['pending', 'approved', 'hidden'] as const;
export const moderationModes = ['pre', 'post'] as const;
export const games = ['quiz', 'puzzle', 'memory'] as const;
export const scoreDirections = ['high', 'low'] as const;
export const travelTabKeys = ['road', 'air', 'stay', 'around'] as const;
export const expenseSides = ['groom', 'bride', 'wedding'] as const;
/** What a shared expense is for. The groom’s and the bride’s own expenses have none. */
export const expenseCategories = [
  'venue',
  'food',
  'drinks',
  'decoration',
  'rings',
  'photos',
  'music',
  'traditional',
  'church',
  'court',
  'invitations',
  'souvenirs',
  'transport',
  'stay',
  'honeymoon',
  'other',
] as const;
export const payers = [
  'groom',
  'bride',
  'both',
  'groom_family',
  'bride_family',
  'someone_else',
] as const;
export const taskStatuses = ['todo', 'in_progress', 'blocked', 'in_review', 'done'] as const;
export const taskPriorities = ['low', 'normal', 'high'] as const;
export const taskDoers = ['groom', 'bride', 'both', 'someone_else'] as const;

export type SignupStatus = (typeof signupStatuses)[number];
export type OrderStatus = (typeof orderStatuses)[number];
export type ModerationStatus = (typeof moderationStatuses)[number];
export type ModerationMode = (typeof moderationModes)[number];
export type Game = (typeof games)[number];
export type TravelTabKey = (typeof travelTabKeys)[number];
export type ExpenseSide = (typeof expenseSides)[number];
export type ExpenseCategory = (typeof expenseCategories)[number];
export type Payer = (typeof payers)[number];
export type TaskStatus = (typeof taskStatuses)[number];
export type TaskPriority = (typeof taskPriorities)[number];
export type TaskDoer = (typeof taskDoers)[number];

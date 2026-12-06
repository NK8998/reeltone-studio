export const clientNames = { stream: 'ReelTone Stream', studio: 'ReelTone Studio', reviews: 'ReelTone Reviews' };
export type Application = keyof typeof clientNames;
export type AccessPolicy = 'default' | 'allow' | 'deny';
export type AccountRole = 'user' | 'admin';
export type AccountStatus = 'active' | 'disabled';
export type Account = {
  id: string; username: string; email: string | null; verified: boolean;
  role: AccountRole; status: AccountStatus; version: number;
  clients: { application: Application; clientId: string; policy: AccessPolicy; allowed: boolean }[];
};
export type AccountsPage = { users: Account[]; nextOffset: number | null; applications: Application[] };

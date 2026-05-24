export type Role = 'admin' | 'staff';

export type AuthUser = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: Role;
};

export type AuthSession = {
  accessToken: string;
  user: AuthUser;
};

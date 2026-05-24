export const Roles = {
  ADMIN: "admin",
  STAFF: "staff",
} as const;

export type Role = (typeof Roles)[keyof typeof Roles];

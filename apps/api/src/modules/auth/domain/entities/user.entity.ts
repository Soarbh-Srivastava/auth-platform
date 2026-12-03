export type UserId = string;

export type User = {
  id: UserId;
  name: string;
  email: string;
  passwordHash: string;
  isEmailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type CreateUserData = {
  name: string;
  email: string;
  passwordHash: string;
};

export const createUser = (
  data: CreateUserData,
  id: UserId,
  now: Date = new Date(),
): User => ({
  id,
  name: data.name.trim(),
  email: data.email.trim().toLowerCase(),
  passwordHash: data.passwordHash,
  isEmailVerified: false,
  createdAt: now,
  updatedAt: now,
});

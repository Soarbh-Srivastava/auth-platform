import type { User, CreateUserData } from "../entities/user.entity";

export type UserRepository = {
  findByEmail: (email: string) => Promise<User | null>;
  findById: (id: string) => Promise<User | null>;
  create: (data: CreateUserData) => Promise<User>;
  existsByEmail: (email: string) => Promise<boolean>;
  markEmailVerified: (id: string) => Promise<boolean>;
};

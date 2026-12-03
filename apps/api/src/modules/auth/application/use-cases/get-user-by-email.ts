import type { UserRepository } from "../../domain/repositories/user.repository.js";

export const createGetUserByEmail = (userRepository: UserRepository) => {
  return (email: string) => {
    return userRepository.findByEmail(email.trim().toLowerCase());
  };
};

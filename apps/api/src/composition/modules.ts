import { createAuthRoutes } from "../modules/auth/presentation/auth.routes";

export function createModules() {
  return {
    auth: createAuthRoutes(),
  };
}

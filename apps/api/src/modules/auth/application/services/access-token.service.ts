import { randomUUID } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";

export type AccessTokenPayload = {
  userId: string;
  sessionId: string;
  issuedAt: number;
  expiresAt: number;
};

export type AccessTokenService = {
  sign: (userId: string, sessionId: string) => Promise<string>;
  verify: (token: string) => Promise<AccessTokenPayload | null>;
};

type CreateAccessTokenServiceInput = {
  secret: string;
  issuer: string;
  audience: string;
};

const ACCESS_TOKEN_EXPIRY = "15m";

export const createAccessTokenService = ({
  secret,
  issuer,
  audience,
}: CreateAccessTokenServiceInput): AccessTokenService => {
  if (secret.length < 32) {
    throw new Error("JWT access token secret must be at least 32 characters");
  }

  const secretKey = new TextEncoder().encode(secret);

  const sign = async (userId: string, sessionId: string): Promise<string> => {
    return new SignJWT({ sid: sessionId })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(userId)
      .setIssuer(issuer)
      .setAudience(audience)
      .setIssuedAt()
      .setExpirationTime(ACCESS_TOKEN_EXPIRY)
      .setJti(randomUUID())
      .sign(secretKey);
  };

  const verify = async (token: string): Promise<AccessTokenPayload | null> => {
    try {
      const { payload } = await jwtVerify(token, secretKey, {
        algorithms: ["HS256"],
        issuer,
        audience,
      });

      if (
        typeof payload.sub !== "string" ||
        typeof payload.sid !== "string" ||
        typeof payload.iat !== "number" ||
        typeof payload.exp !== "number"
      ) {
        return null;
      }

      return {
        userId: payload.sub,
        sessionId: payload.sid,
        issuedAt: payload.iat,
        expiresAt: payload.exp,
      };
    } catch {
      return null;
    }
  };

  return { sign, verify };
};

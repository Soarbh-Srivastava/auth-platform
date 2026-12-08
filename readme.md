# Authentication Platform

A modular authentication system built with **TypeScript, Express, MongoDB, and React**. It provides email-based registration, email verification, two-factor authentication using OTP, JWT access tokens, refresh-token rotation, and session management.

## Features

### Authentication

- User registration with email and password
- Secure password hashing using Argon2id
- Email verification through verification links
- Resend email verification
- Email and password login
- Email OTP-based two-factor authentication
- OTP expiration and attempt limits

### Session Management

- JWT-based access tokens
- Opaque refresh tokens
- HTTP-only authentication cookies
- Refresh-token rotation
- Refresh-token reuse detection
- Multiple sessions per user
- Logout from current session
- Logout from all sessions

### Security

- Argon2id password hashing
- SHA-256 hashing for stored verification and refresh tokens
- Short-lived access tokens
- Refresh-token expiration
- Atomic refresh-token rotation
- OTP expiration and attempt limits
- Centralized error handling
- Zod request validation

## Tech Stack

| Category         | Technology                |
| ---------------- | ------------------------- |
| Language         | TypeScript                |
| Backend          | Node.js, Express          |
| Frontend         | React, Vite               |
| Database         | MongoDB                   |
| ODM              | Mongoose                  |
| Validation       | Zod                       |
| Password hashing | Argon2id                  |
| JWT              | jose                      |
| Email provider   | Resend                    |
| Monorepo         | Turborepo, npm workspaces |
| Unit testing     | Vitest                    |
| E2E testing      | Playwright                |

## Architecture

The backend follows a modular monolith architecture with separated responsibilities.

```text
apps/
  api/
    src/
      config/
      modules/
        auth/
          domain/
            entities/
            repositories/
          application/
            services/
            use-cases/
          infrastructure/
            persistence/
            email/
          presentation/
            auth.controller.ts
            auth.routes.ts
      shared/
        errors/
        middleware/

  web/
    src/

packages/
  contracts/
  typescript-config/
  eslint-config/
```

### Architectural principles

- Functional programming approach
- Dependency injection
- Separation of business logic and infrastructure
- Repository pattern
- Modular feature organization
- Shared validation contracts
- No unnecessary framework-level abstractions

## Authentication Flow

### 1. Registration

1. User submits name, email, and password.
2. Password is hashed using Argon2id.
3. User account is created.
4. A verification token is generated and stored as a hash.
5. Verification email is sent through Resend.

### 2. Email Verification

1. User opens the verification link.
2. Token is validated.
3. Token is consumed.
4. User's email is marked as verified.

### 3. Login

1. User submits email and password.
2. Credentials are validated.
3. Email verification status is checked.
4. A six-digit OTP is generated and emailed.
5. User submits the OTP.
6. OTP is verified and consumed.
7. A new session is created.
8. Access and refresh tokens are issued through HTTP-only cookies.

### 4. Token Refresh

1. Client sends the refresh cookie.
2. Server validates the refresh token.
3. A new refresh token is generated.
4. The previous refresh token is rotated.
5. A new access token and refresh token are issued.

### 5. Logout

- Current-session logout revokes the active session.
- Logout-all revokes all sessions belonging to the user.

## API Endpoints

Base URL:

```text
http://localhost:4000/api/auth
```

| Method | Endpoint               | Description                           |
| ------ | ---------------------- | ------------------------------------- |
| POST   | `/register`            | Register a new user                   |
| GET    | `/verify-email`        | Verify email address                  |
| POST   | `/resend-verification` | Resend verification email             |
| POST   | `/login`               | Validate credentials and request OTP  |
| POST   | `/verify-login-otp`    | Verify OTP and create session         |
| GET    | `/me`                  | Get authenticated session information |
| POST   | `/refresh`             | Refresh access and refresh tokens     |
| POST   | `/logout`              | Revoke current session                |
| POST   | `/logout-all`          | Revoke all user sessions              |

Protected endpoints require a valid access-token cookie. The refresh endpoint uses the refresh-token cookie.

## Getting Started

### Prerequisites

- Node.js
- npm
- MongoDB
- Resend account and API key

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd <project-folder>
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create the required environment files based on your project's environment validation schema.

Example configuration:

```env
NODE_ENV=development
PORT=4000
API_URL=http://localhost:4000

MONGODB_URI=mongodb://127.0.0.1:27017/auth-platform

JWT_ACCESS_SECRET=your_secure_random_secret
JWT_ISSUER=auth-platform
JWT_AUDIENCE=auth-platform-client

OTP_HASH_SECRET=your_secure_random_secret

RESEND_API_KEY=your_resend_api_key
```

Use the exact variable names required by your existing environment schema. Generate strong random secrets and never commit actual credentials.

### 4. Start the development server

```bash
npm run dev
```

The API should be available at:

```text
http://localhost:4000
```

The frontend development server should use the port configured in your Vite setup.

## Testing

### Run unit tests

```bash
npm run test
```

### Run lint

```bash
npm run lint
```

### Run TypeScript checks

```bash
npm run typecheck
```

### Build the project

```bash
npm run build
```

### Run end-to-end tests

```bash
npm run test:e2e
```

Check the actual scripts defined in your root `package.json`; individual workspace commands may differ.

## API Testing with Postman

The authentication endpoints can be tested using Postman.

Recommended testing sequence:

1. Register a user.
2. Verify the user's email.
3. Request a login OTP.
4. Verify the OTP.
5. Check authentication cookies.
6. Access a protected endpoint.
7. Refresh the session.
8. Logout.
9. Test session revocation.
10. Test logout-all.

Ensure Postman retains cookies for the API host between requests.

## Future Improvements

- Frontend authentication integration
- Password reset functionality
- Account and session management UI
- Login rate limiting
- Brute-force protection
- Production deployment
- Additional security and integration tests

## License

This project is currently intended for learning and development purposes. Add an appropriate open-source license before distributing it publicly.

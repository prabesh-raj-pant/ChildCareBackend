# ChildCareApp — Backend (Mobile-first JWT Auth)

Short: Mobile-first JWT authentication with short-lived access tokens and rotating, per-device refresh tokens stored hashed server-side.

## Features
- Short-lived JWT access tokens (configurable via ACCESS_EXPIRES_IN)
- Long-lived refresh tokens (REFRESH_EXPIRES_DAYS) returned raw to client; only SHA-256 hash stored in DB
- Refresh-token rotation on use to mitigate replay
- Per-device refresh tokens (deviceId) for per-device revocation
- No cookie usage — tokens returned in JSON for mobile clients
- Bearer-only middleware: Authorization: Bearer <accessToken>
- Optional RS* (RS256) asymmetric signing support for key rotation
- Validation, rate-limiting, logging and production-oriented middleware

## Repository layout
- controllers/ — request handlers (auth / user)
- middlewares/ — auth, logging, error handling
- models/ — Mongoose models (User, RefreshToken)
- routes/ — express routers (auth, static)
- service/ — auth utilities (sign/verify, refresh lifecycle)
- logs/ — application logs
- index.js — app bootstrap
- .env — environment variables (not committed in prod)

## Requirements
- Node.js 18+ (tested with v21)
- MongoDB (local, Docker, or Atlas)
- Recommended packages installed via `npm install`

## Quick start (local)
1. Install deps
```bash
npm install
```
2. Create `.env` (example below)
3. Start MongoDB (local or Docker)
```bash
# quick local via Docker
docker run --name childcare-mongo -p 27017:27017 -d mongo:6.0
```
4. Start server
```bash
npm run dev
```

## Example .env (production-style)
Use a secrets manager for production. Do NOT commit this file.
```env
NODE_ENV=production
PORT=8000
MONGO_URI=mongodb://localhost:27017/childcareapp

# Choose one signing mode:
# HMAC (simple)
JWT_ALGORITHM=HS256
JWT_SECRET=REPLACE_WITH_STRONG_HEX_OR_BASE64_SECRET

# OR RS256 (preferred for key rotation)
# JWT_ALGORITHM=RS256
# JWT_PRIVATE_KEY_PATH=/run/secrets/jwt_private.pem
# JWT_PUBLIC_KEY_PATH=/run/secrets/jwt_public.pem

ACCESS_EXPIRES_IN=15m
REFRESH_EXPIRES_DAYS=30
BCRYPT_SALT_ROUNDS=12
CORS_ORIGIN=https://your.app.domain
RATE_LIMIT_MAX=100
BODY_LIMIT=100kb
LOG_LEVEL=info
ENABLE_SWAGGER=false
```

Generate a strong HMAC secret:
```bash
openssl rand -hex 32
```

Generate RSA keys (if using RS256):
```bash
openssl genpkey -algorithm RSA -out private.pem -pkeyopt rsa_keygen_bits:2048
openssl rsa -pubout -in private.pem -out public.pem
```
Provide paths or export PEMs in env (replace newlines with `\n`).

## API Endpoints
- POST /auth/signup
  - Body: { firstName, lastName, age, phoneNumber, email, password, role? }
  - Password rules: min 8 chars, at least one uppercase, one lowercase, one digit, one special char.
- POST /auth/login
  - Body: { email, password, deviceId? }
  - Response: { accessToken, refreshToken, accessExpiresIn, refreshExpiresAt, deviceId }
- POST /auth/refresh
  - Body: { refreshToken, deviceId? }
  - Rotates refresh token; returns new pair.
- POST /auth/logout
  - Body: { refreshToken } — revokes refresh token.
- GET /
  - Protected static route — requires Authorization: Bearer <accessToken>

## Manual testing (Postman)
1. Create environment variables: `baseUrl` (e.g. `http://localhost:8000`), `email`, `password`.
2. Signup:
   - POST {{baseUrl}}/auth/signup
   - JSON body with `email` and `password` (must meet password policy)
3. Login:
   - POST {{baseUrl}}/auth/login
   - Save `accessToken`, `refreshToken`, `deviceId` to environment
4. Call protected:
   - GET {{baseUrl}}/
   - Header: `Authorization: Bearer {{accessToken}}`
5. Refresh:
   - POST {{baseUrl}}/auth/refresh with `refreshToken` and `deviceId`
6. Logout:
   - POST {{baseUrl}}/auth/logout with `refreshToken`

## Security notes
- Store refresh tokens securely on client (iOS Keychain / Android Keystore). Do NOT use AsyncStorage/localStorage for refresh tokens in production.
- Access token should be short-lived and stored in memory; refresh token used to obtain new access tokens.
- Refresh tokens are hashed with SHA-256 in DB — raw tokens are not stored.
- Rotate & revoke refresh tokens on logout/suspicious activity.
- Use HTTPS in production and place secrets in a vault.

## Troubleshooting
- Error: `HS* algorithm selected but JWT_SECRET is not set.` — set JWT_SECRET in `.env`.
- Mongo connection errors (getaddrinfo) — check MONGO_URI and network access.
- 401 on protected routes — ensure Authorization header exists and token is valid (not expired); use /auth/refresh if expired.
- If using Express 5, do not use `express-async-errors` (incompatibility).

## Logging & monitoring
- Logs stored under `logs/` (winston). Configure LOG_LEVEL in `.env`.
- Add APM / Sentry in production for error tracking.

## Next steps / recommendations
- Use asymmetric keys (RS256) and JWKS for multi-key rotation if required.
- Harden CORS_ORIGIN and rate limits for production.
- Run integration tests and add CI/CD pipeline.
- Use a secrets manager for JWT keys and DB credentials.

 
---

## Purpose: Refresh token and deviceId
- Refresh token
  - Purpose: let the client obtain new short-lived access tokens without requiring the user to re-enter credentials.
  - Security model:
    - Access tokens are short-lived to reduce exposure if leaked.
    - Refresh tokens are longer-lived and stored securely on the client (Keychain/Keystore).
    - Server stores only a SHA‑256 hash of refresh tokens — raw tokens are never persisted.
    - On use, refresh tokens are rotated (old token invalidated, new token issued) to reduce replay risk.
    - Refresh tokens can be revoked server-side (logout, password reset, suspicious activity) to immediately cut access.
- deviceId
  - Purpose: tie a refresh token to a specific device or client instance.
  - Benefits:
    - Per-device revocation: you can revoke tokens for a single lost/stolen device without affecting others.
    - Auditability: attribute refresh usage to a specific device.
    - Optional: clients should pass a stable deviceId (UUID or platform identifier) when requesting/login/refresh.

## What POST /auth/refresh does
- Client sends:
  - `refreshToken` (required) — the raw token it stored securely
  - `deviceId` (optional) — to assert which device is requesting rotation
- Server workflow:
  1. Validate request body.
  2. Hash the provided refreshToken and find the DB record.
  3. Verify the record exists and is not expired; reject with 401 if invalid.
  4. Rotate the refresh token: delete/revoke the old DB record and create a new one for the same user/device.
  5. Issue a new short-lived access token (JWT) for the user.
  6. Return JSON: `{ accessToken, refreshToken, accessExpiresIn, refreshExpiresAt, deviceId }`
- Client responsibilities after success:
  - Replace stored refresh token with the new refreshToken returned by the server.
  - Use new accessToken for subsequent requests.
  - If refresh fails (401), force user re-authentication.
- Security best practices:
  - Always call /auth/refresh over HTTPS.
  - Rate-limit the refresh endpoint and monitor for abuse.
  - Revoke refresh tokens on logout and account security events.
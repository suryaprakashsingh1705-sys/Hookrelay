# Google OAuth 2.0 & OpenID Connect Setup

HookRelay implements Google Sign-In and Sign-Up using the **Authorization Code flow with PKCE** (`S256`), signed `state` + `nonce` cookies, and server-side ID token verification via `google-auth-library`.

## Scopes Requested
Only minimal OpenID Connect scopes are requested:
- `openid`
- `email`
- `profile`

## Google Cloud Console Configuration
1. Open [Google Cloud Console](https://console.cloud.google.com/) and select or create a project.
2. Navigate to **APIs & Services -> OAuth consent screen** and configure your app name, support email, and scopes (`openid`, `email`, `profile`).
3. Navigate to **APIs & Services -> Credentials -> Create Credentials -> OAuth client ID** (Web application).
4. Add **Authorized JavaScript origins**:
   - Local: `http://localhost:5173`
   - Production: your frontend HTTPS origin
5. Add **Authorized redirect URIs**:
   - Local: `http://localhost:5000/api/auth/google/callback`
   - Production: `https://api.yourdomain.com/api/auth/google/callback`
6. Copy the Client ID and Client Secret into `server/.env`:
   ```env
   GOOGLE_CLIENT_ID=your_client_id
   GOOGLE_CLIENT_SECRET=your_client_secret
   GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback
   ```

## Behavior When Unconfigured
If `GOOGLE_CLIENT_ID` or `GOOGLE_CLIENT_SECRET` is empty, `GET /api/auth/google/status` returns `{ configured: false }`, and the UI informs the user without simulating login.

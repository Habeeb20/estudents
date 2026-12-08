# eStudent: Auth, Profile and Student ID Card (Phase 1)

Express (ES6 modules) API + Vite React/Tailwind client.

**Flow:** register → complete profile → upload profile photo → liveness check (MediaPipe, matched against the photo) → pay ₦10,000 (Paystack) → student ID card issued and activated.

## Run it

```bash
# API  (Node 20 LTS recommended; @tensorflow/tfjs-node does not support Node 23+)
cd server
cp .env.example .env        # fill in Mongo, JWT secret, Paystack, Cloudinary
npm install
npm run dev                 # http://localhost:5000  ·  Swagger: http://localhost:5000/api/docs

# Client
cd client
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

Paystack webhook URL (dashboard → Settings → API): `https://<your-api>/api/v1/payments/webhook`
(use ngrok locally). The browser callback also verifies the payment, so the card is issued even
if the webhook is delayed. Both paths are idempotent.

## Structure

```
server/src
  config/        env, mongo, cloudinary
  models/        User, Liveness, Payment, StudentCard
  validators/    zod schemas
  middleware/    auth, validate, upload, rateLimit, error
  services/      face (face-api), paystack, card issuing, cloudinary, mail, onboarding
  controllers/   auth, profile, liveness, payment, card
  routes/        /auth /profile /liveness /payments /card
  docs/          OpenAPI spec served at /api/docs
client/src
  api/ context/ hooks/useFaceLiveness.js  components/ (ui, layout, StudentIdCard)  pages/
```

## How the face check works

1. **Profile photo upload**: the server (face-api on tfjs-node) requires exactly one clear face and stores its 128-d template.
2. **`POST /liveness/challenge`**: the server issues 3 random challenges (blink, smile, turn left/right).
3. **Browser**: `@mediapipe/tasks-vision` Face Landmarker (blendshapes + landmarks) detects the actions, then captures a neutral front-facing frame.
4. **`POST /liveness/verify`**: the server checks challenge order, session expiry and a minimum duration, finds exactly one face in the capture and compares it with the profile template (Euclidean distance ≤ `FACE_MATCH_THRESHOLD`, default 0.5).
5. On a match, the capture is stored in Cloudinary as a private (signed-URL) image and becomes the photo on the ID card.

**Security notes**
- Challenge detection runs in the browser, so on its own it can be spoofed (for example by a replayed video). The server-side face match against the profile photo, one-time sessions, timing checks and attempt limits reduce this. For high-assurance use, add a server-side anti-spoof model or a managed liveness provider later.
- Face templates are biometric data under the NDPA: the register form records consent, descriptors are never returned by the API, and liveness images use signed URLs. Add a privacy policy and a retention/deletion process before launch.
- After the card is issued, identity fields and the photo are locked (only the phone number can change).

## Rename the product

Set `APP_NAME` (server) and `VITE_APP_NAME` (client). Colors live in `client/src/index.css` (`--color-brand-*` is indigo, `--color-accent-*` is amber).
# estudents

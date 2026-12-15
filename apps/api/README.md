# apps/api

This folder is for the NestJS backend. The backend developer owns it.

## Set up the NestJS app here

1. Read this file to the end, because step 2 deletes it.
2. Delete this README.
3. In the `apps` folder, run `npx @nestjs/cli new api --skip-git --package-manager npm`.
4. Delete `apps/api/package-lock.json`. The repository keeps one lock file, in the root.
5. In the repository root, run `npm install`.
6. Make an `.env.example` file in `apps/api` with the variables below.
7. Write a new README here with the commands to run, test and deploy the backend.

Keep the scripts `build` and `start:prod` that NestJS makes. The Render settings in `docs/api-contract.md` (section "Hosting") use them.

## What the contract expects

- The global route prefix is `api/v1`.
- Swagger docs are at `/api/docs`, made with `@nestjs/swagger`.
- Socket.IO runs at `/realtime`.
- Declare the route `/owner/bookings/lookup` before `/owner/bookings/:id`.
- Booking timers run in the app with `@nestjs/schedule`.
- The device simulator lives in this app.

## Variables for .env.example

These names are a starting point. Change them in this list and in `.env.example` together.

```
PORT=3000
DATABASE_URL=postgresql://user:password@localhost:5432/jos_sg
JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=
CORS_ORIGINS=http://localhost:5173,http://localhost:3001
OTP_DEV_CODE=123456
SMS_API_KEY=
PAYMENT_SECRET_KEY=
PAYMENT_WEBHOOK_SECRET=
MQTT_URL=mqtts://broker.example:8883
MQTT_USERNAME=
MQTT_PASSWORD=
SIMULATOR_ENABLED=true
```

`OTP_DEV_CODE` must be empty in production. When it is set, that code passes phone checks for every account.

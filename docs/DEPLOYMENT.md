# Render deployment

`render.yaml` defines an API web service and a static React site. The service names
set the default URLs used for CORS and API requests:

- Frontend: `https://incidentflow-ui.onrender.com`
- API: `https://incidentflow-api.onrender.com`

If you rename either service or attach a custom domain, update `CLIENT_URL` and
`VITE_API_URL` in the Blueprint before deploying.

## Deploy

1. Create a dedicated MongoDB Atlas database for the demo. Do not point the app at
   a personal or production database. Create a database user with access only to
   this database and configure Atlas network access for the Render plan you use.
2. In Render, choose **New → Blueprint**, connect `TYNR2006/INCIDENT_FLOW`, and
   select the repository's `render.yaml`.
3. Enter the Atlas connection string when Render prompts for `MONGODB_URI`.
   Render generates `JWT_SECRET`; keep it private and do not add it to the repo.
4. Wait for both services to finish deploying. Check
   `https://incidentflow-api.onrender.com/api/health`, then open the frontend URL.
5. To load the sample incidents, create a local `server/.env` pointing only to the
   dedicated demo database, set a unique `SEED_DEMO_PASSWORD`, then run:

   ```bash
   cd server
   npm run seed
   ```

   The seed script clears existing users, incidents, comments, and activity logs
   before inserting sample data. Run it only against a new, disposable demo
   database. Do not run it against a database containing data you need to keep.
6. Verify login, incident creation, assignment, comments, resolution, and the
   activity timeline in the deployed app. The API allows credentialed requests
   only from the configured frontend origin.

Render's free web services can sleep when idle, so the first request after a quiet
period may take longer. The demo is not live until the Blueprint is deployed,
Atlas is configured, and the workflows above have been tested.

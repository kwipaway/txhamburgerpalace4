# Texas Hamburger Palace

## Ask Us chatbot

The chat widget is shared by `home.html`, `menu.html`, `aboutus.html`, and
`contactus.html`. It answers from [`chatbot-knowledge.json`](./chatbot-knowledge.json)
and uses a local, scripted fallback whenever the AI endpoint is not configured
or cannot be reached. The static GitHub Pages site never contains an AI API key.

### Deploy the AI backend

The backend is in `backend/server.py` and uses only Python's standard library.
For example, deploy it as a Render Web Service:

1. Create a new Web Service from this repository and use the repository root as
   the service root directory.
2. Set the build command to `pip install -r backend/requirements.txt`.
3. Set the start command to `python backend/server.py`.
4. Add these environment variables in the hosting dashboard:
   - `OPENAI_API_KEY`: a secret API key created in the AI provider dashboard.
     Never put this value in a committed file or in GitHub Pages.
   - `OPENAI_MODEL`: optional; defaults to `gpt-4o-mini`.
   - `ALLOWED_ORIGIN`: `https://kwipaway.github.io` (the site origin, without
     the repository path or trailing slash).
   - `PORT`: set automatically by Render; locally it defaults to `8080`.
5. After deployment, open `https://<your-backend-host>/health` and confirm
   `ok` is `true` and `ai_configured` is `true`.
6. Edit `chatbot-config.js` and set `window.THP_CHAT_API_URL` to
   `https://<your-backend-host>/api/chat`. Commit and push that public URL
   configuration so GitHub Pages can call the backend.

Without those hosting steps, the chat widget still responds from the published
website information; the status line tells users when it is using fallback
answers. If the AI endpoint is slow or unavailable, the widget times out and
falls back instead of leaving the customer waiting.

### Local test

Run the site and backend in separate terminals from the repository root:

```sh
python3 -m http.server 8000
```

```sh
ALLOWED_ORIGIN=http://localhost:8000 PORT=8080 python3 backend/server.py
```

Open `http://localhost:8000/home.html`. For local AI requests, set the API URL
in `chatbot-config.js` to `http://localhost:8080/api/chat`; restore it to the
deployed URL before publishing. Without an `OPENAI_API_KEY`, the backend health
check reports `ai_configured: false` and chat requests receive a clear
configuration error, while the website's scripted fallback remains available.

### Restaurant information notes

Answers use facts already present on the pages and in the chatbot knowledge
file. The pages differ on whether the address includes "Drive, Suite 1700", so
the chatbot discloses that discrepancy rather than silently choosing one.
Sunday is listed as closed on the home and contact pages. Allergy and
cross-contact details, delivery, reservations, payment methods, and ingredients
not explicitly listed on the menu are not inferred; customers are directed to
call (713) 981-5151 for confirmation.
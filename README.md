# Common Shelf Library Management System

Common Shelf lets visitors search the catalogue, members borrow books and track due dates, and administrators manage books and confirm returns.

## Run the project on Windows

Already set up? Open **two PowerShell terminals** in VS Code. For a fresh copy, complete [First-time setup](#first-time-setup) once before using these commands.

The examples use `E:\LIBRARY PROJECT MAIN`. If you move the project, replace that part of each path with the folder containing this README.

### 1. Start Django in Terminal 1

```powershell
Set-Location "E:\LIBRARY PROJECT MAIN\backend"
.\.venv\Scripts\python.exe manage.py runserver
```

Check [Django’s health endpoint](http://127.0.0.1:8000/api/health/). You should see `{"status":"ok"}`.

### 2. Start React in Terminal 2

```powershell
Set-Location "E:\LIBRARY PROJECT MAIN\frontend"
npm.cmd run dev
```

### 3. Open the website

Open [Common Shelf](http://localhost:5173/) or the **Local** URL printed by Vite. Keep both terminals open. Press **Ctrl+C** in each terminal to stop the servers.

## First-time setup

Install Python with pip and Node.js with npm. This project was tested with Python 3.10.11 and Node.js 20.19.4. Check your installation in PowerShell.

```powershell
python --version
node --version
npm.cmd --version
```

### Backend and database

Run these commands in Terminal 1 to create an isolated Python environment, install the backend packages, and apply the included database migrations.

```powershell
Set-Location "E:\LIBRARY PROJECT MAIN\backend"
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe manage.py migrate
```

Django creates `backend/db.sqlite3` on a fresh installation. Python includes SQLite. The commands call the virtual environment’s Python directly, so you can skip activation.

To create your first administrator, run the following command and follow the prompts. The password stays hidden while you type.

```powershell
.\.venv\Scripts\python.exe manage.py createsuperuser
```

### Frontend

Run these commands in Terminal 2. `npm.cmd ci` installs the versions recorded in `package-lock.json`.

```powershell
Set-Location "E:\LIBRARY PROJECT MAIN\frontend"
npm.cmd ci
```

Now follow [Run the project on Windows](#run-the-project-on-windows). Repeat the install commands when the corresponding dependencies change. Run `migrate` again when new migrations are added.

## Try the library

1. **Add a book.** A new database starts with an empty catalogue. Choose **Admin login**, sign in with your superuser account, and select **Books → Add book**. Enter the book details and at least one copy. For an optional cover, choose **Image URL** or **Upload a photo**. Uploads support JPEG, PNG, WebP and GIF up to 5 MB.
2. **Find and borrow it.** Log out or open a private browser window. Choose **Create an account** to register as a member. Search by title or author, open **View details**, and select **Borrow book**. Check **My loans** for the due date.
3. **Confirm the return.** In the administrator dashboard, open **Borrowings** and choose **Confirm return**. The member can see the return date and final fine under **History**.

The public catalogue shows all active titles, including checked-out books. Use **Available only** to filter them. The member dashboard lists available titles. Administrators can also view inactive books and registered members.

## Technology stack

| Area | Technology and purpose |
| --- | --- |
| Frontend | React 19 and React DOM render the pages. React Router 7 handles navigation. |
| Development and build | Node.js and npm run Vite 6 with the React and Tailwind Vite plugins. |
| Styling | Tailwind CSS 4 and custom CSS provide responsive layouts. Lucide React supplies icons. Fontsource serves DM Sans and Source Serif 4 locally. |
| API requests | Axios sends requests and reads JSON responses. Book uploads use multipart form data. |
| Backend | Python and Django 5.2 handle application logic. Django REST Framework 3.16 validates requests, checks permissions and serializes responses. |
| Authentication | Django hashes passwords and manages login sessions. The API uses session cookies, CSRF protection and role checks. |
| Storage | Django’s ORM reads and writes SQLite. Pillow 12 validates uploaded cover images. |

See [frontend/package.json](frontend/package.json), [frontend/package-lock.json](frontend/package-lock.json) and [backend/requirements.txt](backend/requirements.txt) for the package versions.

## Where to find the code

| Path | Purpose |
| --- | --- |
| [frontend/src/App.jsx](frontend/src/App.jsx) | Routes, session checks and dashboard redirects |
| [frontend/src/pages/](frontend/src/pages/) and [components/](frontend/src/components/) | Home, catalogue, account forms, dashboards and shared controls |
| [frontend/src/styles/](frontend/src/styles/) and [assets/](frontend/src/assets/) | Tailwind entry point, custom styles and illustrations |
| [frontend/src/services/](frontend/src/services/) | Axios configuration and data loading |
| [frontend/vite.config.js](frontend/vite.config.js) | Development server, preview server and API proxy |
| [backend/library_project/](backend/library_project/) | Django settings, database connection and API routes |
| [backend/accounts/](backend/accounts/) | Registration, login, logout and permissions |
| [backend/books/](backend/books/) | Catalogue, stock and book covers |
| [backend/borrowings/](backend/borrowings/) | Loans, returns, overdue status and fine calculations |

Back up `backend/db.sqlite3` together with `backend/media/` if you have uploaded covers. Django creates the media folder on the first upload. Both paths are excluded from Git.

## How a borrowing request works

1. React sends the selected book ID through Axios to `POST /api/borrowings/borrow/`.
2. Vite forwards `/api/` and `/media/` to Django on `127.0.0.1:8000`. The browser uses one origin during local development, so separate CORS configuration is unnecessary.
3. Django checks the session, member role, CSRF token, available copies and existing loans. Each borrowing links one Django user to one book.
4. Django creates the loan and reduces the available copies in one SQLite transaction. The API returns JSON, and React reloads the catalogue and loans.
5. When an administrator confirms a return, Django records the return date, restores the copy and saves the final fine.

The default loan lasts **14 days**. The fine is **₹5 per overdue day**, starting the day after the due date. Open loans use today’s date. Returned loans use the actual return date. Configure `LIBRARY_LOAN_DAYS` and `LIBRARY_FINE_PER_DAY` in [settings.py](backend/library_project/settings.py).

## API quick reference

| Endpoint | Methods and access |
| --- | --- |
| `/api/health/` | GET server health |
| `/api/catalog/` | GET public catalogue and covers |
| `/api/auth/csrf/` | GET CSRF cookie and token |
| `/api/auth/register/`, `/api/auth/login/`, `/api/auth/admin-login/`, `/api/auth/logout/` | POST account and session actions |
| `/api/auth/me/` | GET signed-in account |
| `/api/books/` | GET books with optional `?search=` when signed in. Administrators can POST a new book. |
| `/api/books/{id}/` | GET book details when signed in. Administrators can PUT, PATCH or DELETE. |
| `/api/borrowings/my/` | GET the member’s borrowing history |
| `/api/borrowings/borrow/` | POST `{"book": 1}` as a member, using an available book’s ID |
| `/api/borrowings/` | GET all loans as an administrator |
| `/api/borrowings/{id}/return/` | POST a return as an administrator, using the borrowing ID |
| `/api/users/` | GET registered members as an administrator |

### Test with Postman

Use `http://127.0.0.1:8000` as the base URL throughout and keep Postman’s cookie jar enabled.

1. Send `GET /api/catalog/` to see the public catalogue as JSON.
2. Send `GET /api/auth/csrf/`. Copy the returned `csrfToken` into the `X-CSRFToken` header of your login request.
3. Send `POST /api/auth/login/` for a member or `POST /api/auth/admin-login/` for an administrator. Choose **Body → raw → JSON** and provide your own `username` and `password` fields.
4. Send `GET /api/auth/me/` to verify the session. Login rotates the CSRF token, so fetch a fresh token before the next POST, PUT, PATCH or DELETE.

## Checks and common fixes

| Task or symptom | What to do |
| --- | --- |
| Run backend tests | In `backend`, run `.\.venv\Scripts\python.exe manage.py test`. Tests use a temporary database. |
| Check the frontend build | In `frontend`, run `npm.cmd run build`. Vite writes the result to `dist/`. |
| PowerShell reports `backend\backend` or `frontend\frontend` | Use the full `Set-Location` commands above. They work from either folder. |
| The website opens but books fail to load | Check the Django health endpoint, then open [the catalogue API](http://127.0.0.1:8000/api/catalog/). An empty array `[]` means there are no active titles yet. |
| Django reports a missing table or cover column | In `backend`, run `.\.venv\Scripts\python.exe manage.py migrate`, then restart Django. |
| Port 5173 or 8000 is already in use | Check for an existing server in another terminal. Reuse it or stop it with **Ctrl+C** before restarting. |

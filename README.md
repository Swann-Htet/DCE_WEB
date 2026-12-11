# Digital and Communication Engineering (MFU) Website

Program website for the B.Eng. in Digital and Communication Engineering, School of Applied Digital Technology, Mae Fah Luang University, with an admin panel that edits every banner, image and text on the public site.

- **Public site:** Home (banner slider, key facts, highlights, curriculum structure, careers, projects, achievements, labs, news, admission, FAQ), Study Plan, Lecturers (with profile pages), Student Achievements, Project Showcase, News, Contact
- **Admin panel:** `/admin`
- **Stack:** Node.js + Express API, MongoDB (content and uploaded images), plain HTML/CSS/JS front end, hosted on Vercel
- **Fonts:** Bebas Neue (large titles) and Syne (section headings), the same title fonts as adt.mfu.ac.th, plus DM Sans (body). Prompt is the fallback for Thai text.
- **No emoji:** all icons are inline SVG. The server strips emoji from any content saved in the admin panel.

## Project layout

```
api/index.js        Vercel serverless entry (routes all /api/* requests)
lib/app.js          Express API: content, auth, media upload
lib/db.js           MongoDB connection (cached between invocations)
data/seed.json      Starter content, used until a section is saved in the admin panel
public/             Static site (index.html, css, js, assets)
public/admin/       Admin panel
server.js           Local development server
vercel.json         Vercel routing
```

## Run locally

1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env` and fill it in. You can use a free MongoDB Atlas cluster or a local MongoDB (`mongodb://localhost:27017`).
3. Install and start:

```powershell
npm install
```

```powershell
npm start
```

Open http://localhost:3000 and http://localhost:3000/admin.

## Deploy: GitHub to Vercel

1. **MongoDB Atlas:** create a free cluster. Under *Database Access*, add a database user. Under *Network Access*, allow `0.0.0.0/0` (Vercel has no fixed IP). Copy the connection string from *Connect > Drivers*.
2. **GitHub:** create an empty repository and push this folder:
   ```powershell
   git remote add origin https://github.com/YOUR-ACCOUNT/YOUR-REPO.git
   ```
   ```powershell
   git push -u origin main
   ```
3. **Vercel:** *Add New > Project*, import the GitHub repository. Framework preset: **Other**. Leave the build command empty.
4. In *Settings > Environment Variables* add:

   | Name | Value |
   |---|---|
   | `MONGODB_URI` | your Atlas connection string |
   | `MONGODB_DB` | `dce_website` (optional) |
   | `SESSION_SECRET` | a long random string (32+ characters) |
   | `ADMIN_USERNAME` | first admin username, e.g. `admin` |
   | `ADMIN_PASSWORD` | first admin password |

5. Deploy. After each `git push` to `main`, Vercel redeploys automatically.
6. Open `https://your-site.vercel.app/admin`, sign in, and change the password under **Account & Backup**. After the first sign-in the account is stored in MongoDB, so `ADMIN_PASSWORD` is no longer used.

## Using the admin panel

- Every section has **Save** (Ctrl+S) and **Discard**. Saved changes are live immediately.
- **Images:** Upload, or pick from the Media Library. Photos are resized in the browser (max 2000 px, WebP) and stored in MongoDB. Vercel limits uploads to about 4 MB.
- **Study Plan:** each semester has **Paste from registrar**. Copy a semester's course table from reg.mfu.ac.th and paste it; course code, name, credit, equivalent courses and links are filled in.
- **Lecturers:** photo, academic title, name, position (optional), specialization tags, email, office, bio and publications (name, link, year). Each lecturer gets a profile page.
- **Backup:** *Account & Backup* exports and imports all text content as JSON. *Reset* restores the starter content.

## Content still to fill in

The starter content contains placeholders, marked "replace in admin":

- Study Plan: only Year 1, First Semester has courses. The other semesters are empty.
- One sample lecturer, achievement and project.
- Labs & Facilities descriptions are generic.

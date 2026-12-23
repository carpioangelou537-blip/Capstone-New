# Alumni Tracer System

A React/Vite alumni tracer backed by Supabase. Alumni can maintain a profile,
submit employment and skills surveys, browse job postings, and view alumni
events. Administrators can verify accounts, manage alumni information, review
survey responses, manage jobs and curriculum, run AI analytics, export
aggregate cohort reports, and send notifications.

## Features added and changes made

### Accounts, verification, and profiles

- Alumni can create an account with their name, program, graduation year,
  login email, and password. Supabase Auth handles account identity.
- New alumni accounts are reviewed by an administrator before access to
  restricted features is granted. Pending accounts are told that the Alumni
  Affairs Office will contact them by email after approval; rejected accounts
  see a separate status page. Approval emails ask alumni to sign in again.
- Alumni can request a password-recovery link by email and choose a new
  password after opening it.
- The initial Alumni Survey modal collects Date of Birth, Contact Number,
  login email, calculated age, and address along with the employment survey.
  These personal-detail fields are intentionally not part of the sign-up form.
- Registration optionally records a School ID. Pending alumni can upload
  private COR, COE, student-portal, Moodle, or other proof documents for
  administrator review; PDF, JPG, and PNG files up to 10 MB are supported.
- Alumni can update their profile, personal details, login email, and photo.
  Admin alumni details include program, Date of Birth, age, contact number,
  login email, School ID, address, employment information, skills, and links
  to their private verification documents.
- Skill entry offers selectable common skills and a free-text field for other
  skills. Long alumni and survey histories expand in manageable sections.
- Survey responses are retained as history. Skill lists are deduplicated
  case-insensitively when submitted and displayed, avoiding duplicate chips
  and React keys.

### Administrator tools

- Verify or reject new alumni registrations; manage alumni accounts and view
  their profiles and survey history.
- Search alumni/user records by name and search survey results by the alumnus's
  name, program, graduation year, and employment status; expand a response to
  review its submitted employment and skills details.
- Add and edit alumni records; remove records only when the database permits
  the operation under its foreign-key and RLS rules.
- Create, edit, activate, and deactivate job postings, including employment
  type, description, required skills, and an external posting link. Inactive
  postings are visible only to administrators.
- Publish and remove events, including an event description; alumni can read
  the event details and RSVP.
- Manage notifications and review timestamped administrative activity.
- Manage curriculum courses, syllabus topics, competencies, and manual
  alignment labels used to train CART.
- Review NLP/TF-IDF job-course comparisons, CART and logistic-regression
  cross-validation metrics and confusion matrices, K-means clusters and
  silhouette score, and employability estimates. Supervised results display
  an insufficient-data state until their documented sample requirements are
  met. Analytics snapshots and predictions are saved only after an admin
  explicitly requests a save.
- Filter aggregate employment and manually labeled alignment rates by program
  and graduation year, inspect skill gaps against active job postings, and
  download an aggregate CSV or print/save the report as PDF. Exports omit
  names, emails, contact details, and account IDs. Small cohorts can still be
  identifiable, so exported reports should be shared only with authorized
  reviewers.

### Career alignment estimate

- **Job Alignment** is an explainable estimate based on employment status,
  current job-title category, and recognized IT/CS skills. Unemployed or
  unknown alumni score 0%. Direct IT/CS-related roles score 100%; adjacent,
  transferable, and other role categories receive partial base credit, with
  up to 20 additional points for recognized digital skills. It is not a
  hiring probability.
- **Dashboard Skill alignment** is separate from Job Alignment. Unemployed or
  unknown profiles score 0%. For direct IT/CS-related roles, the score is the
  share of listed skills recognized as IT/CS skills. For other employed roles,
  each recognized IT/CS skill adds 25 points, capped at 100; for example,
  one recognized skill scores 25%, two score 50%, and three score 75%.

### Analytics data and interpretation

- Analytics use verified alumni and the latest available survey response.
  The UI distinguishes survey outcomes from administrative alignment labels;
  it does not invent labels for unreviewed records.
- CART metrics are based on saved admin labels. Logistic regression uses
  current/latest survey employment status. Both show stratified
  cross-validation metrics and require at least four labeled records and two
  examples per class.
- K-means requires at least three usable verified profiles. Silhouette score
  is displayed with a note that low or negative values can indicate weak
  separation.
- Individual job rankings are similarity/rule-based suggestions, not hiring
  probabilities. Employability estimates are model predictions, not hiring
  guarantees.
- Cohort employment rate uses verified alumni with a known latest survey or
  profile status, excluding unknown outcomes; alignment rate is the share
  labeled “Aligned” among manually labeled alumni in that cohort.
  Skill gaps are profile counts missing requirements extracted from current
  active postings, not a statement that all employers require each skill.

### Landing page media and sharing

- The landing page uses `public/Landingimages-videos/alumni-hero.png` as its
  hero background and social-sharing preview image.
- The alumni media section plays `alumni-video.mp4` and cycles through
  `alumni-image1.jpg` to `alumni-image5.jpg`.
- Facebook and other link-preview crawlers use the absolute
  `alumni-hero.png` URL in the Open Graph and Twitter metadata in `index.html`.

## Run the app

1. Install Node.js supported by `package.json` and install dependencies:
   `npm install`
2. Configure the Supabase URL and either its anon key or publishable key in the
   frontend environment.
   Add the app origin to Supabase Auth's allowed redirect URLs for password
   recovery emails to return to the app.
3. Start the frontend:
   `npm run dev`
4. Browser-based analysis is the default and does not require the Python API.
   The API is an optional analysis backend; if configured, the browser
   implementation remains the fallback.
   - Install Python 3.10 or newer.
   - Install API dependencies: `python -m pip install -r backend/requirements.txt`
   - Start the service: `python -m uvicorn backend.ml_service:app --reload`
   - Set `VITE_ML_API_URL` in the frontend environment to use it. Configure
     `ML_CORS_ORIGINS` on the API with the allowed frontend origins.

## Supabase SQL

Run SQL in the Supabase SQL Editor for the same project configured in the
frontend environment. These scripts have different scopes:

The schema includes both core application tables and the tables used by the
analytics and curriculum features. Run the required additive migrations before
using those features against an existing Supabase project.

### DFD/ERD database mapping

| DB | DFD/ERD name | Supabase table or column | Purpose / current app flow |
|---|---|---|---|
| DB1 | `auth.user` | `auth.users` | Supabase Auth login accounts; managed by Supabase |
| DB2 | `profiles` | `public.alumni` | Alumni and admin profiles |
| DB3 | `alumni_survey_response` | `public.survey_responses` | Submitted employment and skills survey history |
| DB4 | `job_recommendation` | `public.skill_recommendations` | Legacy storage; current skill/course recommendations are computed from active postings and curriculum |
| DB5 | `notification` | `public.notifications` (`title`, `body`, `type`, `created_by`) | Admin-created messages; legacy `text` remains synchronized with `body` for the current app |
| DB6 | `posts` | `public.events` (`title`, `date`, `type`, `description`) | Admin-created event postings |
| DB7 | `posts_response` | `public.posts_response` | Alumni RSVP status and optional feedback; admins can see who is going |
| DB8 | `job_alignment` | `public.job_alignment` | Legacy storage; individual rule-based job alignment is calculated from the current profile |
| DB9 | `user_skills` | `public.alumni.skills` | Skills stored as a JSONB column on the alumni profile |
| DB10 | `alumni_job_history` | `public.alumni_job_history` | Job history per alumnus; retained but not currently used by the app |
| DB11 | `jobs` | `public.jobs` | Admin-posted job suggestions |
| DB12 | `curriculum_courses` | `public.curriculum_courses` | Admin-managed curriculum courses and competencies used in NLP/TF-IDF alignment |
| DB13 | `alignment_labels` | `public.alumni_alignment_labels` | Admin-reviewed outcomes used as CART labels and cohort alignment rates |
| DB14 | `employability_predictions` | `public.employability_predictions` | Admin-saved logistic-regression estimates; alumni can read only their own estimate |
| DB15 | `AI analytics runs` | `public.ai_analytics_runs` | Admin-saved aggregate model summaries |
| DB16 | `verification documents` | `public.verification_documents` + private Storage bucket | Alumni verification proof metadata and secured file links |

New event RSVPs are stored in `posts_response`, with one response per alumni
account and event. Admins can view going/not-going names; alumni can only read
their own response. The app preserves historic name-only RSVP data in
`events.rsvps` and includes it in attendee counts without copying it to Auth
accounts. DB10 is kept in the schema even though the app does not currently
use it.

- `src/supabase/schema.sql` — full schema for a fresh setup or a complete
  schema refresh. It includes RLS policies and the current table definitions,
  including `posts_response`, `job_alignment`, and `alumni_job_history`.
  It also drops the retired `course_competencies` table.
- `src/supabase/dfd_erd_tables.sql` — targeted, rerunnable additions for an
  existing database: DB7 RSVP table/access/count/name support, DB8, DB10,
  and the DFD fields for DB5 and DB6. Run the RSVP SQL additions in Supabase
  when the existing database has not received those functions.
- `src/supabase/authenticated_data_access.sql` — restores authenticated
  grants and owner/admin RLS policies for alumni, skill history, and
  recommendations when those table reads are denied.
- `src/supabase/diagnose_data.sql` — read-only row counts for the main app
  tables and the number of Auth accounts with the trusted admin role.
- `src/supabase/password_reset_requests.sql` — removes the retired admin
  password recovery request queue from an existing database.
- `src/supabase/ml_schema.sql` — focused additions for an existing base
  schema, including email/job/event description fields and course-competency
  table cleanup.
- `src/supabase/registration_verification_analytics.sql` — adds School ID,
  private verification-document metadata and Storage policies, plus the
  `ai_analytics_runs` table. Run this migration before using verification
  uploads or saving analytics snapshots.
- `src/supabase/ml_methodology_data.sql` — adds curriculum courses, admin-only
  alignment labels, and owner/admin-protected employability predictions.
  Run it before using AI analytics or curriculum management.
- `src/supabase/career_tools_reporting.sql` — additively adds job employment
  type and active/inactive fields and ensures only administrators can mutate
  postings. Run it before using job edit/deactivation.
- `src/supabase/alumni_email.sql` — adds alumni email, Date of Birth, contact
  number, and address columns, plus the event description column and the
  event-read grant used by the app.
- `src/supabase/event_description.sql` — the specific, minimal migration when
  only the event description column is needed:

  ```sql
  alter table public.events
    add column if not exists description text not null default '';
  ```

Do not run a broad schema script just to add event descriptions; use the
focused migration above. SQL changes must be run against the hosted Supabase
project before the matching frontend feature can persist there.

## Project history

The sequence below summarizes the project from its initial application to the
current feature set; it is organized by development milestone rather than
calendar date.

1. **Initial application:** React/Vite app with alumni and admin views,
   authentication and registration screens, surveys, profiles, job listings,
   events, notifications, and Supabase data access.
2. **Profile and navigation improvements:** personal profile editing,
   profile-photo support, admin profile details, survey modal behavior,
   application/event controls, and dashboard/sidebar navigation refinements.
3. **Analytics and career recommendations:** implemented browser-first
   TF-IDF/job matching, job-course comparisons, admin-labeled CART, K-means,
   logistic-regression estimates, and skill/course recommendations for
   alumni with no suitable job matches.
4. **Reporting and administration:** added filtered cohort reports with
   aggregate CSV/PDF export, survey filters and response details, alumni
   editing, course CRUD, and job editing with activation status.
5. **Account and survey details:** synchronized the Supabase login email,
   added personal details to the profile and first Alumni Survey modal,
   displayed age and formatted DOB in admin alumni information, kept survey
   history usable, and prevented duplicate skill chips/keys.
6. **Reliability and admin tools:** kept the ML service optional with browser
   fallback, fixed empty DOB values for SQL `date` columns, guarded against
   duplicate alumni-row creation during auth callbacks, surfaced database
   failures, and added verification documents, searchable survey results, and
   event descriptions.

## Validation

The browser analytics and report tests can be run with:

```sh
node --test src/lib/browserMl.test.js src/lib/reporting.test.js
```

The project also provides:

```sh
npm run lint
npm run build
```

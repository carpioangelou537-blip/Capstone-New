# Alumni Tracer System

A React/Vite alumni tracking and career analytics application backed by
Supabase. Alumni can maintain a profile, submit employment and skills surveys,
find relevant job postings, and view alumni events. Administrators can verify
accounts, manage alumni information, and review employment and skills
analytics.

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
- Admins can view incoming password-recovery requests and mark them handled.
  The admin queue stores only the email and request/handled timestamps; it
  never stores passwords or recovery tokens.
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
  skills. Long alumni and analytics histories expand eight entries at a time.
- Survey responses are retained as history. Skill lists are deduplicated
  case-insensitively when submitted and displayed, avoiding duplicate chips
  and React keys.

### Administrator tools

- Verify or reject new alumni registrations; manage alumni accounts and view
  their profiles and survey history.
- Search alumni/user records by name and search survey results by the alumnus's
  name.
- Review survey completion and employment summaries.
- Publish and remove job postings, including a job description, required
  skills, and an external posting link.
- Publish and remove events, including an event description; alumni can read
  the event details and RSVP.
- Manage notifications and review analytics and activity.
- Course competency management was removed from the admin interface and the
  application no longer requests the retired `course_competencies` table.

### Career scores and recommendations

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
- Job recommendations combine TF-IDF/cosine profile similarity (70%) and
  exact required-skill coverage (30%). Postings with no profile/skill evidence
  are excluded. Match scores are rankings, not predictions of hiring success.
- Job descriptions are used as text input for skill extraction. Admin analytics
  use verified alumni and the newest survey response per alumnus where
  applicable.
- Alumni can mark applications as applied; application records are stored
  separately from simply viewing a posting.

### Machine-learning implementation

The app uses classical machine learning only. There is a Python API using
scikit-learn and an in-browser fallback so core insights continue to work when
the API is not running.

- NLP text preprocessing and skill extraction.
- TF-IDF and cosine similarity for job/profile and course-related matching.
- CART decision tree for career-outcome alignment classification.
- K-Means clustering for alumni career trends.
- Logistic regression for employability outcomes.
- Supervised evaluation reports accuracy, macro precision, macro recall,
  macro F1, and a confusion matrix when there is sufficient labeled data.
  K-Means reports a silhouette score when it can be calculated. Insufficient
  or unknown labels are not presented as valid trained-model results.
- The four thesis techniques use the specified data and targets:
  - **TF-IDF + cosine similarity** compares job descriptions and required job
    skills with curriculum course skills and syllabus topics; each job-course
    score is from 0 to 1. Job skills come from `jobs.skills` and extracted
    description text.
  - **CART** classifies alumni as Aligned, Partially Aligned, or Not Aligned
    using admin-entered labels in `alumni_alignment_labels`. It does not infer
    training labels from job-title keywords; it waits for enough labeled
    examples to cross-validate.
  - **K-Means** includes program, skills, job title, years of experience,
    employment status, and graduation year, and summarizes job-demand skill
    gaps by cluster.
  - **Logistic Regression** uses historical employment status, program,
    graduation year, and skills to estimate an alumnus's employed probability.
    The private latest estimate is available to that alumnus in Career Tools;
    it is not a hiring guarantee.
- Admins can add curriculum courses with skills and syllabus topics and label
  verified alumni in AI Analytics. Curriculum data is readable to signed-in
  alumni for course-aware recommendations; manual labels and saved
  employability predictions remain owner/admin restricted.
- The Python service is optional. The browser implementation is used by
  default, and a configured but unavailable API falls back to browser analysis.
  The frontend has no default localhost API dependency.
- Names and contact information are excluded from the analysis API payload.

These models and scores describe the available profile and posting data; they
do not guarantee a particular career or hiring outcome.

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
2. Configure the Supabase URL and anon key in the frontend environment.
   Add the app origin to Supabase Auth's allowed redirect URLs for password
   recovery emails to return to the app.
3. Start the frontend:
   `npm run dev`
4. Optionally run the Python API:
   - Install Python 3.10 or newer.
   - Install API dependencies: `python -m pip install -r backend/requirements.txt`
   - Start the service: `python -m uvicorn backend.ml_service:app --reload`
   - Set `VITE_ML_API_URL` in the frontend environment to use it. Configure
     `ML_CORS_ORIGINS` on the API with the allowed frontend origins.

## Supabase SQL

Run SQL in the Supabase SQL Editor for the same project configured in the
frontend environment. These scripts have different scopes:

### DFD/ERD database mapping

| DB | DFD/ERD name | Supabase table or column | Purpose / current app flow |
|---|---|---|---|
| DB1 | `auth.user` | `auth.users` | Supabase Auth login accounts; managed by Supabase |
| DB2 | `profiles` | `public.alumni` | Alumni and admin profiles |
| DB3 | `alumni_survey_response` | `public.survey_responses` | Submitted employment and skills survey history |
| DB4 | `job_recommendation` | `public.skill_recommendations` | AI skill recommendations |
| DB5 | `notification` | `public.notifications` (`title`, `body`, `type`, `created_by`) | Admin-created messages; legacy `text` remains synchronized with `body` for the current app |
| DB6 | `posts` | `public.events` (`title`, `date`, `type`, `description`) | Admin-created event postings |
| DB7 | `posts_response` | `public.posts_response` | Alumni RSVP status and optional feedback; admins can see who is going |
| DB8 | `job_alignment` | `public.job_alignment` | Per-user job/course alignment result storage; the current app calculates alignment on demand |
| DB9 | `user_skills` | `public.alumni.skills` | Skills stored as a JSONB column on the alumni profile |
| DB10 | `alumni_job_history` | `public.alumni_job_history` | Job history per alumnus; retained but not currently used by the app |
| DB11 | `jobs` | `public.jobs` | Admin-posted job suggestions |
| DB12 | `curriculum_courses` | `public.curriculum_courses` | Admin-maintained course skills and syllabus topics for TF-IDF/cosine alignment |
| DB13 | `alignment_labels` | `public.alumni_alignment_labels` | Admin-labeled CART targets: Aligned, Partially Aligned, or Not Aligned |
| DB14 | `employability_predictions` | `public.employability_predictions` | Latest Logistic Regression estimate; readable by the alumnus and admins |
| DB15 | `AI analytics runs` | `public.ai_analytics_runs` | Anonymized technique summaries, model metrics, and aggregate source counts |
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
  private verification-document metadata and Storage policies, plus an
  admin-only `ai_analytics_runs` table for anonymized aggregate model summaries.
  Run this migration before using verification uploads or saved AI analytics.
- `src/supabase/ml_methodology_data.sql` — adds the curriculum course catalog,
  admin-managed alumni alignment labels, and per-alumnus employability
  predictions. Run after the base schema and the registration/analytics
  migration.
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
   events, notifications, analytics, and Supabase data access.
2. **Profile and navigation improvements:** personal profile editing,
   profile-photo support, admin profile details, survey modal behavior,
   application/event controls, and dashboard/sidebar navigation refinements.
3. **Career analytics and ML:** added the Python/scikit-learn service and
   browser ML implementation, model tests, job and skill matching, analytics,
   fallback behavior, and improved alignment explanations.
4. **Data and UX refinements:** corrected role/course labels, separated job
   and skill metrics, improved partial skill scoring, removed duplicate or
   unwanted recommendation/analytics displays, retired course competency
   management, and improved spacing and navigation.
5. **Account and survey details:** synchronized the Supabase login email,
   added personal details to the profile and first Alumni Survey modal,
   displayed age and formatted DOB in admin alumni information, kept survey
   history usable, and prevented duplicate skill chips/keys.
6. **Reliability and admin tools:** avoided a required localhost ML service,
   added fallback behavior, fixed empty DOB values for SQL `date` columns,
   guarded against duplicate alumni-row creation during auth callbacks,
   made alumni-row errors visible, added a focused verification-status check,
   searchable survey results, and event descriptions.

## Validation

The browser ML tests can be run with:

```sh
node --test src/lib/browserMl.test.js
```

The project also provides:

```sh
npm run lint
npm run build
```

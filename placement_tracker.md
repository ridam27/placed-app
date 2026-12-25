# Personal Placement Process Tracker --- MVP

Build a functional, full-stack web application to track my personal
campus placement applications and their recruitment progress.

The application is strictly for personal use. It does not need user
registration, login, authentication, account creation, password
management, or multi-user support.

## 1. Core Requirements

-   Open directly to the dashboard.
-   No login or signup screens.
-   No account creation or account management.
-   Keep the application simple, clean, responsive, and easy to use.
-   Persist application data in MongoDB.
-   Build working functionality, not just static UI mockups.

## 2. Technology Stack

-   Framework: Full-stack Next.js (React + Next.js API routes in the
    same project folder) with JavaScript.
-   Styling: Tailwind CSS.
-   Database: MongoDB Atlas.
-   ODM: Mongoose.
-   AI document extraction: Gemini API.

Do not introduce unnecessary infrastructure or services.

## 3. Dashboard

Create a dashboard showing:

-   Total applications.
-   Ongoing applications.
-   Awaiting response.
-   Completed applications.
-   Rejected applications.
-   Upcoming placement events.
-   Recently updated applications.

Include a clear button to add a new application.

## 4. Application Management

Allow me to add, edit, delete, archive, view, search, and filter
applications.

Each application should contain: - Company name. - Job role. - Package
(optional). - Application date. - Job description (optional). - Job link
(optional). - Application status. - Selected resume name (optional). -
Additional information (optional).

Suggested application statuses: - Applied - In Progress - Awaiting
Response - Selected - Rejected - Withdrawn

## 5. Hiring Round Tracker

Each application should have its own dynamically configurable hiring
rounds.

Suggested round names: - Online Assessment - Technical Assessment -
Technical Interview - Managerial Interview - HR Interview - Final Result

These are suggestions only. I must be able to add, rename, edit, delete,
reorder, and add rounds later. Do not enforce a fixed number of rounds.

### Round Statuses

Support: - Not Started - Email Received - Scheduled - In Progress -
Completed - Awaiting Result - Cleared - Not Cleared - Cancelled

Keep round progress status separate from the result. For example, a
round can have status `Completed` and result `Cleared` or
`Awaiting Result`.

### Visual Round Tracker

Create a horizontal dot-and-bar timeline: - Each dot represents a hiring
round. - Bars connect the rounds. - Completed rounds should be green. -
Current or active rounds should be amber. - Upcoming rounds should be
grey. - Clicking a dot should open that round's details. - Support any
number of rounds and remain usable on smaller screens.

Show a compact version in application cards and a detailed version on
the application page.

## 6. Resume Library --- Names Only

I do NOT want to upload or store actual resume files.

Create a simple Resume Library where I can: - Add a resume name. - Edit
a resume name. - Archive a resume name. - Select a resume name from a
dropdown when adding or editing an application.

Example names: - Resume V1 -- General - Resume V2 -- AI/ML - Resume V3
-- Cybersecurity - Resume V4 -- Healthcare

Store resume names in a MongoDB `resumes` collection. Each application
should store the selected resume's MongoDB ObjectId as `resumeId`.

Show the selected resume name on the application details page and allow
filtering applications by resume. Resume selection must be optional.

Do not implement: - Resume PDF upload. - Resume file storage or
download. 

If a resume name is referenced by an existing application, prevent
accidental deletion or use archiving so existing application records do
not lose their reference.

## 7. Placement Emails and Document Attachments

I want to manually add placement-related email information.

Allow me to: - Add an email subject. - Add email content or notes. -
Upload an email screenshot or PDF. - Link the email/document to an
application. - Optionally associate it with a hiring round.

### AI Extraction

Use Gemini API only for extracting structured information from uploaded
placement email screenshots or PDFs.

Possible extracted fields: - Company name. - Job role. - Round name. -
Round date. - Round time. - Meeting link. - Instructions. - Result or
status information.

AI must only assist with extracting information from uploaded documents.
Show extracted information in an editable review screen. Never save
extracted information automatically; I must review and confirm before
saving. Do not implement any other AI features.

## 8. Reminders and Events

Allow me to create reminders linked to an application and optionally a
hiring round.

Each reminder should support: - Title. - Date. - Time. - Related
application. - Related round (optional). - Reminder notification
setting.

Support: - 15 minutes before. - 1 hour before. - 1 day before. - Custom.

Display upcoming events on the dashboard. For the MVP, implement
practical in-app reminders and browser notifications where supported. Do
not build a complex calendar integration.

## 9. Activity History

Maintain a chronological activity history for each application.

Examples: - Application created. - Round added. - Round status
updated. - Round result updated. - Resume version selected. -
Email/document attached. - Reminder created.

Show the activity history on the application details page.

## 10. Search and Filters

Implement filters for: - Company name. - Job role. - Application
status. - Current hiring round. - Selected resume name. - Upcoming
events.

## 11. MongoDB Database Structure

Use these collections:

### `applications`

-   companyName
-   jobRole
-   package
-   applicationDate
-   jobDescription
-   jobLink
-   status
-   resumeId (optional reference to `resumes`)
-   additionalInfo
-   timestamps

### `rounds`

-   applicationId
-   name
-   order
-   status
-   result
-   scheduledAt
-   mode
-   locationOrMeetingLink
-   instructions
-   timestamps

Keep rounds in a separate collection, linked to applications through
`applicationId`. Do not use a fixed round array in the application
schema.

### `resumes`

-   name
-   description (optional)
-   archivedAt (optional)
-   timestamps

These are resume labels only, not actual resume files.

### `attachments`

-   applicationId
-   roundId (optional)
-   fileName
-   fileType
-   storageKey or fileUrl
-   uploadedAt

This collection is only for placement-related email screenshots and
PDFs.

### `reminders`

-   applicationId
-   roundId (optional)
-   title
-   eventAt
-   remindAt
-   status
-   timestamps

### `activityLogs`

-   applicationId
-   roundId (optional)
-   eventType
-   details
-   createdAt

Since this is a single-user personal application, do not add `userId`
fields or multi-user ownership logic.

## 12. UI Design

Use a modern, minimal dashboard design: - Clean sidebar navigation. -
Dashboard overview. - Applications page. - Application details page. -
Resume Library page. - Reminders/events page. - Simple forms and
modals. - Consistent colors and typography. - Responsive layout. - Clear
empty states. - Loading and error states. - Confirmation before
destructive actions.

Avoid unnecessary animations and visual clutter.

## 13. Development Instructions

Build this in phases:

1.  Set up Next.js (frontend and API routes), Tailwind CSS, and the MongoDB connection.
2.  Implement application CRUD.
3.  Implement dynamic hiring rounds and the visual timeline.
4.  Implement the Resume Library with names only.
5.  Implement email/document attachments.
6.  Implement AI extraction with manual review and confirmation.
7.  Implement reminders and activity history.
8.  Implement search, filters, validation, and error handling.

After each phase: - Test the functionality. - Fix errors before moving
forward. - Ensure frontend and backend are properly connected. - Keep
the code modular and maintainable.

Do not create fake functionality or buttons that do nothing.

**Final objective:** Deliver a working, single-user placement
application tracker that lets me manage companies, applications, hiring
rounds, resume versions by name, placement emails, and upcoming events
without requiring an account or login.

## Security Note

Since authentication is removed, do not expose the backend or database
publicly without appropriate protection. Keep this as a private
application during development and deployment.

# CareTrack - Health Appointment Reminder Service

A minimal, beginner-friendly web application built with **HTML, CSS, and Vanilla JavaScript** to help patients organize appointments across multiple healthcare providers and avoid missed visits.

## Problem Statement
Patients may miss scheduled appointments because reminders are inconsistent or difficult to manage.

## Objective
Create a reminder-oriented appointment organizer for users managing multiple providers.

## Features Implemented
- **Appointment Entries:** Add, edit, and manage appointments with title, date, time, notes, and provider.
- **Multiple Providers:** Manage doctors/clinics with specialty, phone, and location, and filter appointments by provider.
- **Reminders:** Set lead-time reminders (15 mins, 30 mins, 1 hour, 2 hours, 1 day, or 2 days before) with an in-app alert banner and optional browser notifications.
- **Recurring Options:** Schedule one-time, weekly, biweekly, monthly, or quarterly appointments (automatically generates the next visit when marked completed).
- **Confirmation Status:** Track appointments as `Pending`, `Confirmed`, `Completed`, or `Cancelled`.
- **Cancellation Notes:** Prompt for and store a reason whenever an appointment is cancelled.
- **Calendar View:** Monthly calendar grid showing scheduled dates and daily appointment lists.
- **History:** Dedicated tab for completed, cancelled, and past appointments with filters.

## How to Run
Open `index.html` directly in any web browser. All data is stored locally in `localStorage`.

# Product Requirements Document: Library Management System

## 1. Overview

A full-stack MERN web application for managing a digital library. Librarians manage the catalogue, users and borrowals. Members browse the collection and manage their own borrowals. Book covers and author photos are uploaded to Cloudinary, and their URLs are stored in MongoDB.

## 2. Problem Statement

Libraries need one place to maintain their catalogue, check book availability and track who has borrowed what. Members need a simple way to see what is available without asking a librarian.

## 3. Goals

- Give librarians full control over books, authors, genres, users and borrowals.
- Let members browse the collection, check availability and view their borrowal history.
- Separate librarian and member access securely.
- Support real image uploads for book covers and author photos.

### Non-goals (v1)

- Online payments and fine collection
- Book reservations or hold queues
- Email or SMS notifications
- Barcode or RFID scanning
- Reading e-books inside the app

## 4. User Roles

| Role | Description |
|---|---|
| Librarian | Administrator who manages the library's data and operations |
| Member | Registered user who browses books and borrows them |

## 5. Functional Requirements

### 5.1 Authentication and access

| ID | Requirement |
|---|---|
| FR-1 | Users can log in and log out securely. |
| FR-2 | The interface shows features according to the user's role. |
| FR-3 | The server enforces role permissions on every protected route. |

### 5.2 Librarian

| ID | Requirement |
|---|---|
| FR-4 | Add, view, update and delete books. |
| FR-5 | Upload a cover image when adding or updating a book. |
| FR-6 | Add, view, update and delete authors. |
| FR-7 | Upload an author profile image. |
| FR-8 | Manage genres. |
| FR-9 | Manage library users. |
| FR-10 | Manage borrowals. |
| FR-11 | View the complete collection and check availability. |

### 5.3 Member

| ID | Requirement |
|---|---|
| FR-12 | Browse books and view book details. |
| FR-13 | View authors and genres. |
| FR-14 | Check whether a book is available. |
| FR-15 | Create a borrowal record for themselves only. |
| FR-16 | View their own borrowal history only. |

## 6. Key Flows

### Image upload

Librarian selects image → React sends `FormData` → Express API → Multer → Cloudinary → image URL saved in MongoDB.

### Borrowing a book

Member logs in → browses books → opens book details → checks availability → creates borrowal → record appears in their history.

## 7. Business Rules

- Each catalogue title tracks its total copies and active borrowed copies. New and migrated titles default to five copies.
- A borrowal can be created only when at least one copy is available.
- A member can have at most four active borrowals.
- Creating a borrowal reduces available copies by one; returning it restores one copy.
- Only a librarian can close a borrowal.
- A book, author or genre that other records depend on cannot be deleted.

## 8. Non-Functional Requirements (proposed)

- **Security:** passwords are hashed, secrets stay in environment variables, and inputs are validated on the server.
- **Uploads:** only image files are accepted, with a size limit (for example, 2 MB).
- **Usability:** the interface works on desktop and mobile screens.
- **Performance:** common pages load within about 2 seconds under normal use.
- **Reliability:** failed uploads or requests show a clear error and leave no partial records.

## 9. Architecture

| Layer | Technology |
|---|---|
| Frontend | React |
| Backend | Node.js, Express (REST API) |
| Authentication | Passport |
| Database | MongoDB |
| File handling | Multer, Cloudinary |

The React client calls the Express server over HTTP. The server reads and writes MongoDB and sends images to Cloudinary.

## 10. Data Entities

| Entity | Purpose |
|---|---|
| Book | Catalogue entry with cover image URL and availability |
| Author | Author details and photo URL |
| Genre | Book category |
| User | Login account with a role (librarian or member) |
| Borrowal | Links a member to a borrowed book, with dates and status |

## 11. Acceptance Criteria

- A librarian can create a book with a cover, and the cover displays in the catalogue.
- A member cannot reach librarian actions, either through the UI or by calling the API directly.
- A member sees only their own borrowal history.
- Borrowing an unavailable book is rejected.

## 12. Future Enhancements

- Search and filters
- Due dates, overdue tracking and fines
- Reservations
- Email reminders
- Librarian dashboard with reports
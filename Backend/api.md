# ChildCare Backend API Documentation

Base URL: `http://localhost:8000`

---

## Table of Contents 

- [ChildCare Backend API Documentation](#childcare-backend-api-documentation)
  - [Table of Contents](#table-of-contents)
  - [Authentication](#authentication)
  - [Parent Authentication](#parent-authentication)
    - [POST `/auth/parent/signup`](#post-authparentsignup)
    - [POST `/auth/parent/login`](#post-authparentlogin)
    - [POST `/auth/parent/logout`](#post-authparentlogout)
  - [Caregiver Authentication](#caregiver-authentication)
    - [POST `/auth/caregiver/signup`](#post-authcaregiversignup)
    - [POST `/auth/caregiver/login`](#post-authcaregiverlogin)
    - [POST `/auth/caregiver/logout`](#post-authcaregiverlogout)
  - [Admin Authentication](#admin-authentication)
    - [POST `/auth/admin/signup`](#post-authadminsignup)
    - [POST `/auth/admin/login`](#post-authadminlogin)
    - [POST `/auth/admin/refresh`](#post-authadminrefresh)
    - [POST `/auth/admin/logout`](#post-authadminlogout)
    - [GET `/auth/admin/devices`](#get-authadmindevices)
    - [DELETE `/auth/admin/devices/:deviceId`](#delete-authadmindevicesdeviceid)
  - [Biometric Authentication](#biometric-authentication)
    - [Flow](#flow)
    - [POST `/auth/parent/biometric/login` or `/auth/caregiver/biometric/login`](#post-authparentbiometriclogin-or-authcaregiverbiometriclogin)
    - [POST `/auth/parent/biometric/enable` or `/auth/caregiver/biometric/enable`](#post-authparentbiometricenable-or-authcaregiverbiometricenable)
    - [POST `/auth/parent/biometric/disable` or `/auth/caregiver/biometric/disable`](#post-authparentbiometricdisable-or-authcaregiverbiometricdisable)
    - [GET `/auth/parent/biometric/devices` or `/auth/caregiver/biometric/devices`](#get-authparentbiometricdevices-or-authcaregiverbiometricdevices)
    - [DELETE `/auth/parent/biometric/revoke-all` or `/auth/caregiver/biometric/revoke-all`](#delete-authparentbiometricrevoke-all-or-authcaregiverbiometricrevoke-all)
  - [Forgot Password (OTP)](#forgot-password-otp)
    - [POST `/auth/forgot-password`](#post-authforgot-password)
    - [POST `/auth/verify-otp`](#post-authverify-otp)
    - [POST `/auth/reset-password`](#post-authreset-password)
  - [Profile](#profile)
    - [GET `/profile/parent`](#get-profileparent)
    - [GET `/profile/caregiver/:caregiverId/parent-view`](#get-profilecaregivercaregiveridparent-view)
    - [GET `/profile/me`](#get-profileme)
    - [PUT `/profile/me`](#put-profileme)
    - [PUT `/profile/me/password`](#put-profilemepassword)
  - [Children](#children)
    - [GET `/children`](#get-children)
    - [GET `/children/:id`](#get-childrenid)
    - [POST `/children`](#post-children)
    - [PUT `/children/:id`](#put-childrenid)
    - [DELETE `/children/:id`](#delete-childrenid)
    - [POST `/children/:id/pickup-authorizations`](#post-childrenidpickup-authorizations)
    - [PUT `/children/:childId/pickup-authorizations/:authId`](#put-childrenchildidpickup-authorizationsauthid)
    - [DELETE `/children/:childId/pickup-authorizations/:authId`](#delete-childrenchildidpickup-authorizationsauthid)
  - [File Management](#file-management)
    - [POST `/files/upload/id-proof`](#post-filesuploadid-proof)
    - [PUT `/files/certifications/:certificationId`](#put-filescertificationscertificationid)
    - [DELETE `/files/certifications/:certificationId`](#delete-filescertificationscertificationid)
    - [POST `/files/upload/profile-photo`](#post-filesuploadprofile-photo)
    - [POST `/files/upload/child-photo`](#post-filesuploadchild-photo)
    - [DELETE `/files/:fileId`](#delete-filesfileid)
    - [GET `/files`](#get-files)
  - [Frontend Image Preview Integration](#frontend-image-preview-integration)
    - [How to Display Images](#how-to-display-images)
    - [Example: Fetching an Image in React/React Native](#example-fetching-an-image-in-reactreact-native)
    - [Example: Using with Axios](#example-using-with-axios)
    - [React Native with FastImage or Image](#react-native-with-fastimage-or-image)
    - [Response Headers for Images](#response-headers-for-images)
  - [Activity Logs](#activity-logs)
    - [GET `/activity-logs/types`](#get-activity-logstypes)
    - [GET `/activity-logs/assigned-children`](#get-activity-logsassigned-children)
    - [POST `/activity-logs`](#post-activity-logs)
    - [GET `/activity-logs`](#get-activity-logs)
    - [GET `/activity-logs/:id`](#get-activity-logsid)
    - [PUT `/activity-logs/:id`](#put-activity-logsid)
    - [DELETE `/activity-logs/:id`](#delete-activity-logsid)
    - [GET `/activity-logs/parent/child/:childId`](#get-activity-logsparentchildchildid)
  - [Activity Log Database Schema](#activity-log-database-schema)
    - [activity\_logs Table](#activity_logs-table)
    - [child\_caregiver\_assignments Table](#child_caregiver_assignments-table)
  - [Daily Attendance](#daily-attendance)
    - [GET `/attendance/statuses`](#get-attendancestatuses)
    - [GET `/attendance/date/:date`](#get-attendancedatedate)
    - [POST `/attendance`](#post-attendance)
    - [POST `/attendance/bulk`](#post-attendancebulk)
    - [PUT `/attendance/:id`](#put-attendanceid)
    - [DELETE `/attendance/:id`](#delete-attendanceid)
    - [GET `/attendance/child/:childId`](#get-attendancechildchildid)
    - [GET `/attendance/report`](#get-attendancereport)
  - [Attendance Database Schema](#attendance-database-schema)
    - [attendance Table](#attendance-table)
  - [Child-Caregiver Assignments (Admin)](#child-caregiver-assignments-admin)
    - [Get All Assignments](#get-all-assignments)
      - [GET `/assignments`](#get-assignments)
    - [Get Assignment by ID](#get-assignment-by-id)
      - [GET `/assignments/:id`](#get-assignmentsid)
    - [Create Assignment](#create-assignment)
      - [POST `/assignments`](#post-assignments)
    - [Update Assignment](#update-assignment)
      - [PUT `/assignments/:id`](#put-assignmentsid)
    - [Deactivate Assignment](#deactivate-assignment)
      - [DELETE `/assignments/:id`](#delete-assignmentsid)
    - [Get Assignments by Child](#get-assignments-by-child)
      - [GET `/assignments/child/:childId`](#get-assignmentschildchildid)
    - [Get Assignments by Caregiver](#get-assignments-by-caregiver)
      - [GET `/assignments/caregiver/:caregiverId`](#get-assignmentscaregivercaregiverid)
    - [Bulk Create Assignments](#bulk-create-assignments)
      - [POST `/assignments/bulk`](#post-assignmentsbulk)
  - [Admin Panel](#admin-panel)
    - [Admin Dashboard](#admin-dashboard)
      - [GET `/admin/dashboard`](#get-admindashboard)
    - [Admin User Management](#admin-user-management)
      - [Admin Get All Users](#admin-get-all-users)
        - [GET `/admin/users`](#get-adminusers)
      - [Admin Get User by ID](#admin-get-user-by-id)
        - [GET `/admin/users/:id`](#get-adminusersid)
      - [Admin Create User](#admin-create-user)
        - [POST `/admin/users`](#post-adminusers)
      - [Admin Update User](#admin-update-user)
        - [PUT `/admin/users/:id`](#put-adminusersid)
      - [Admin Reset User Password](#admin-reset-user-password)
        - [POST `/admin/users/:id/reset-password`](#post-adminusersidreset-password)
      - [Admin Delete User](#admin-delete-user)
        - [DELETE `/admin/users/:id`](#delete-adminusersid)
    - [Admin Parent Management](#admin-parent-management)
      - [Admin Get All Parents](#admin-get-all-parents)
        - [GET `/admin/parents`](#get-adminparents)
    - [Admin Caregiver Management](#admin-caregiver-management)
      - [Admin Get All Caregivers](#admin-get-all-caregivers)
        - [GET `/admin/caregivers`](#get-admincaregivers)
      - [Admin Update Caregiver Professional Details](#admin-update-caregiver-professional-details)
        - [PUT `/admin/caregivers/:id/professional-details`](#put-admincaregiversidprofessional-details)
    - [Admin Children Management](#admin-children-management)
      - [Admin Get All Children](#admin-get-all-children)
        - [GET `/admin/children`](#get-adminchildren)
      - [Admin Get Child by ID](#admin-get-child-by-id)
        - [GET `/admin/children/:id`](#get-adminchildrenid)
      - [Admin Update Child](#admin-update-child)
        - [PUT `/admin/children/:id`](#put-adminchildrenid)
      - [Admin Delete Child](#admin-delete-child)
        - [DELETE `/admin/children/:id`](#delete-adminchildrenid)
    - [Admin Activity Logs Management](#admin-activity-logs-management)
      - [Admin Get All Activity Logs](#admin-get-all-activity-logs)
        - [GET `/admin/activity-logs`](#get-adminactivity-logs)
      - [Admin Delete Activity Log](#admin-delete-activity-log)
        - [DELETE `/admin/activity-logs/:id`](#delete-adminactivity-logsid)
    - [Admin File Management](#admin-file-management)
      - [Admin Get All Files](#admin-get-all-files)
        - [GET `/admin/files`](#get-adminfiles)
      - [Admin Delete File](#admin-delete-file)
        - [DELETE `/admin/files/:id`](#delete-adminfilesid)
    - [Admin Certification Verification](#admin-certification-verification)
      - [Certification Verification Status Flow](#certification-verification-status-flow)
      - [Badge Types](#badge-types)
      - [Admin Get Certification Stats](#admin-get-certification-stats)
        - [GET `/admin/certifications/stats`](#get-admincertificationsstats)
      - [Admin Get All Certifications](#admin-get-all-certifications)
        - [GET `/admin/certifications`](#get-admincertifications)
      - [Admin Get Certification by ID](#admin-get-certification-by-id)
        - [GET `/admin/certifications/:id`](#get-admincertificationsid)
      - [Admin Verify Certification](#admin-verify-certification)
        - [PUT `/admin/certifications/:id/verify`](#put-admincertificationsidverify)
      - [Admin Reject Certification](#admin-reject-certification)
        - [PUT `/admin/certifications/:id/reject`](#put-admincertificationsidreject)
      - [Admin Revoke Certification Badge](#admin-revoke-certification-badge)
        - [PUT `/admin/certifications/:id/revoke`](#put-admincertificationsidrevoke)
    - [Admin Attendance Management](#admin-attendance-management)
      - [Admin Get Attendance Stats](#admin-get-attendance-stats)
        - [GET `/admin/attendance/stats`](#get-adminattendancestats)
      - [Admin Get Attendance by Date](#admin-get-attendance-by-date)
        - [GET `/admin/attendance/date/:date`](#get-adminattendancedatedate)
      - [Admin Get All Attendance](#admin-get-all-attendance)
        - [GET `/admin/attendance`](#get-adminattendance)
      - [Admin Delete Attendance](#admin-delete-attendance)
        - [DELETE `/admin/attendance/:id`](#delete-adminattendanceid)
    - [Admin Booking Management](#admin-booking-management)
      - [Admin Get Booking Stats](#admin-get-booking-stats)
        - [GET `/admin/bookings/stats`](#get-adminbookingsstats)
      - [Admin Get All Bookings](#admin-get-all-bookings)
        - [GET `/admin/bookings`](#get-adminbookings)
      - [Admin Get Booking by ID](#admin-get-booking-by-id)
        - [GET `/admin/bookings/:id`](#get-adminbookingsid)
      - [Admin Verify Payment](#admin-verify-payment)
        - [PUT `/admin/bookings/:id/verify-payment`](#put-adminbookingsidverify-payment)
      - [Admin Reject Payment](#admin-reject-payment)
        - [PUT `/admin/bookings/:id/reject-payment`](#put-adminbookingsidreject-payment)
      - [Admin Delete Booking](#admin-delete-booking)
        - [DELETE `/admin/bookings/:id`](#delete-adminbookingsid)
  - [Live Messaging](#live-messaging)
    - [REST API Endpoints](#rest-api-endpoints)
      - [GET `/messages/conversations`](#get-messagesconversations)
      - [POST `/messages/conversations`](#post-messagesconversations)
      - [GET `/messages/conversations/:conversationId`](#get-messagesconversationsconversationid)
      - [PUT `/messages/:messageId/read`](#put-messagesmessageidread)
      - [PUT `/messages/conversations/:conversationId/read`](#put-messagesconversationsconversationidread)
    - [Socket.IO Real-Time Events](#socketio-real-time-events)
      - [Connection](#connection)
      - [Client → Server Events](#client--server-events)
        - [`join_conversation`](#join_conversation)
        - [`send_message`](#send_message)
        - [`typing_start`](#typing_start)
        - [`typing_stop`](#typing_stop)
        - [`mark_read`](#mark_read)
      - [Server → Client Events](#server--client-events)
        - [`new_message`](#new_message)
        - [`message_read`](#message_read)
        - [`conversation_read`](#conversation_read)
        - [`error_message`](#error_message)
    - [Messaging Database Schema](#messaging-database-schema)
      - [conversations Table](#conversations-table)
      - [messages Table](#messages-table)
  - [Notifications](#notifications)
    - [Notification Types by Role](#notification-types-by-role)
    - [REST API Endpoints](#rest-api-endpoints-1)
      - [GET `/notifications`](#get-notifications)
      - [GET `/notifications/unread-count`](#get-notificationsunread-count)
      - [PUT `/notifications/read-all`](#put-notificationsread-all)
      - [PUT `/notifications/:id/read`](#put-notificationsidread)
      - [DELETE `/notifications/read`](#delete-notificationsread)
      - [DELETE `/notifications/:id`](#delete-notificationsid)
    - [Socket.IO Notification Event](#socketio-notification-event)
    - [Notifications Database Schema](#notifications-database-schema)
      - [notifications Table](#notifications-table)
  - [Bookings (Slot Booking \& Payment)](#bookings-slot-booking--payment)
    - [Pricing Table (NPR)](#pricing-table-npr)
    - [Booking Lifecycle](#booking-lifecycle)
    - [Parent Booking Endpoints](#parent-booking-endpoints)
      - [POST `/bookings`](#post-bookings)
      - [GET `/bookings`](#get-bookings)
      - [GET `/bookings/history`](#get-bookingshistory)
      - [GET `/bookings/:id`](#get-bookingsid)
      - [POST `/bookings/:id/payment`](#post-bookingsidpayment)
      - [PUT `/bookings/:id/cancel`](#put-bookingsidcancel)
    - [Admin Booking Management](#admin-booking-management-1)
      - [GET `/admin/bookings/stats`](#get-adminbookingsstats-1)
      - [GET `/admin/bookings/history`](#get-adminbookingshistory)
      - [GET `/admin/bookings/payment-history`](#get-adminbookingspayment-history)
      - [GET `/admin/bookings`](#get-adminbookings-1)
      - [GET `/admin/bookings/:id`](#get-adminbookingsid-1)
      - [PUT `/admin/bookings/:id/verify-payment`](#put-adminbookingsidverify-payment-1)
      - [PUT `/admin/bookings/:id/reject-payment`](#put-adminbookingsidreject-payment-1)
      - [DELETE `/admin/bookings/:id`](#delete-adminbookingsid-1)
    - [Bookings Database Schema](#bookings-database-schema)
      - [bookings Table](#bookings-table)
  - [Error Responses](#error-responses)
    - [Standard Error Format](#standard-error-format)
    - [Common HTTP Status Codes](#common-http-status-codes)
    - [Rate Limiting](#rate-limiting)
  - [File Access Levels](#file-access-levels)
  - [Security Features](#security-features)

---

## Authentication

All protected endpoints require a Bearer token in the Authorization header:

```
Authorization: Bearer <access_token>
```

---

## Parent Authentication

### POST `/auth/parent/signup`

Register a new parent account with children information.

**Request Body:**

```json
{
  "firstName": "John",
  "middleName": "Michael",
  "lastName": "Doe",
  "age": 35,
  "address": "123 Main Street, City",
  "phoneNumber": "+1234567890",
  "email": "john.doe@example.com",
  "password": "SecurePass@123",
  "children": [
    {
      "fullName": "Jane Doe",
      "dob": "2020-05-15",
      "gender": "Female",
      "gradeClass": "Kindergarten",
      "allergies": "Peanuts",
      "medicalConditions": "None",
      "specialCareInstructions": "Needs afternoon nap",
      "pickupAuthorizations": [
        {
          "authorizedPersonName": "Grandma Smith",
          "authorizedPersonPhone": "+0987654321",
          "relationship": "Grandmother",
          "idProofType": "Driver's License",
          "idProofPhotoUrl": "",
          "consentDaycarePolicies": true,
          "emergencyMedicalConsent": true
        }
      ]
    }
  ]
}
```

**Validation Rules:**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| firstName | string | Yes | 1-100 characters |
| middleName | string | No | - |
| lastName | string | Yes | 1-100 characters |
| age | integer | Yes | Minimum 18 |
| address | string | No | - |
| phoneNumber | string | Yes | 6-30 characters |
| email | string | Yes | Valid email format |
| password | string | Yes | 8-256 chars, must include uppercase, lowercase, number, special char |
| children | array | Yes | Minimum 1 child |

**Child Object:**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| fullName | string | Yes | 1-200 characters |
| dob | date | Yes | ISO date format (YYYY-MM-DD) |
| gender | string | Yes | "Male", "Female", or "Other" |
| gradeClass | string | No | - |
| allergies | string | No | - |
| medicalConditions | string | No | - |
| specialCareInstructions | string | No | - |
| pickupAuthorizations | array | No | - |

**Pickup Authorization Object:**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| authorizedPersonName | string | Yes | 1-200 characters |
| authorizedPersonPhone | string | Yes | 6-30 characters |
| relationship | string | Yes | 1-100 characters |
| idProofType | string | No | - |
| idProofPhotoUrl | string | No | Valid URI |
| consentDaycarePolicies | boolean | No | Default: false |
| emergencyMedicalConsent | boolean | No | Default: false |

**Success Response (201):**

```json
{
  "message": "Parent registered successfully",
  "user": {
    "id": "uuid",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john.doe@example.com",
    "role": "Parent"
  },
  "parentProfileId": "uuid",
  "children": [
    {
      "id": "uuid",
      "fullName": "Jane Doe",
      "pickupAuthorizations": ["uuid"]
    }
  ]
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | Validation error |
| 409 | Email or phone number already registered |
| 429 | Too many requests |
| 500 | Server error |

---

### POST `/auth/parent/login`

Login as a parent user.

**Request Body:**

```json
{
  "email": "john.doe@example.com",
  "password": "SecurePass@123",
  "deviceId": "optional-device-identifier"
}
```

**Success Response (200):**

```json
{
  "message": "Login successful",
  "user": {
    "id": "uuid",
    "firstName": "John",
    "middleName": "Michael",
    "lastName": "Doe",
    "email": "john.doe@example.com",
    "phoneNumber": "+1234567890",
    "age": 35,
    "address": "123 Main Street, City",
    "role": "Parent",
    "profilePhotoUrl": "uuid-or-null",
    "profilePhotoApiUrl": "/files/uuid-or-null"
  },
  "profile": {
    "id": "uuid",
    "userId": "uuid",
    "children": [
      {
        "id": "uuid",
        "fullName": "Jane Doe",
        "dob": "2020-05-15",
        "gender": "Female",
        "gradeClass": "Kindergarten",
        "allergies": "Peanuts",
        "medicalConditions": "None",
        "specialCareInstructions": "Needs afternoon nap",
        "photoUrl": "uuid-or-null",
        "photoApiUrl": "/files/uuid-or-null",
        "pickupAuthorizations": [
          {
            "id": "uuid",
            "authorizedPersonName": "Grandma Smith",
            "authorizedPersonPhone": "+0987654321",
            "relationship": "Grandmother",
            "idProofPhotoUrl": "uuid-or-null",
            "idProofPhotoApiUrl": "/files/uuid-or-null"
          }
        ]
      }
    ]
  },
  "accessToken": "jwt-access-token",
  "refreshToken": "refresh-token-string",
  "accessExpiresIn": "15m",
  "refreshExpiresAt": "2026-02-20T12:00:00.000Z",
  "deviceId": "device-identifier"
}
```

> **Note:** The `profilePhotoApiUrl`, `photoApiUrl`, and `idProofPhotoApiUrl` fields contain API paths that the frontend should use to fetch images. Append the base URL and include the `Authorization` header with a valid access token to preview images.
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Invalid credentials |
| 429 | Too many requests |
| 500 | Server error |

---

### POST `/auth/parent/refresh`

Refresh the access token using a valid refresh token.

**Request Body:**

```json
{
  "refreshToken": "refresh-token-string",
  "deviceId": "optional-device-identifier"
}
```

**Success Response (200):**

```json
{
  "accessToken": "new-jwt-access-token",
  "refreshToken": "new-refresh-token",
  "accessExpiresIn": "15m",
  "refreshExpiresAt": "2026-02-20T12:00:00.000Z",
  "deviceId": "device-identifier"
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Invalid or expired refresh token |
| 429 | Too many requests |
| 500 | Server error |

---

### POST `/auth/parent/logout`

Logout and revoke the refresh token.

**Request Body:**

```json
{
  "refreshToken": "refresh-token-string"
}
```

**Success Response (204):**

No content.

**Error Responses:**

| Status | Description |
|--------|-------------|
| 429 | Too many requests |
| 500 | Server error |

---

## Caregiver Authentication

### POST `/auth/caregiver/signup`

Register a new caregiver account with professional details.

**Request Body:**

```json
{
  "firstName": "Sarah",
  "middleName": "Jane",
  "lastName": "Johnson",
  "age": 28,
  "address": "456 Oak Avenue, City",
  "phoneNumber": "+1122334455",
  "email": "sarah.johnson@example.com",
  "password": "SecurePass@123",
  "professionalDetails": {
    "centerName": "Happy Kids Daycare",
    "role": "Lead Teacher",
    "experience": 5,
    "ageGroupHandled": "2-5",
    "bio": "Passionate early childhood educator with 5 years of experience."
  },
  "certifications": [
    {
      "certificateUrl": "https://example.com/certificates/cert1.pdf"
    }
  ]
}
```

**Validation Rules:**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| firstName | string | Yes | 1-100 characters |
| middleName | string | No | - |
| lastName | string | Yes | 1-100 characters |
| age | integer | Yes | Minimum 18 |
| address | string | No | - |
| phoneNumber | string | Yes | 6-30 characters |
| email | string | Yes | Valid email format |
| password | string | Yes | 8-256 chars, must include uppercase, lowercase, number, special char |
| professionalDetails | object | No | - |
| certifications | array | No | - |

**Professional Details Object:**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| centerName | string | No | - |
| role | string | No | - |
| experience | integer | No | Minimum 0 |
| ageGroupHandled | string | No | e.g., "0-2", "2-5", "5-10" |
| bio | string | No | - |

**Certification Object:**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| certificateUrl | string | Yes | Valid URI |

**Success Response (201):**

```json
{
  "message": "Caregiver registered successfully",
  "user": {
    "id": "uuid",
    "firstName": "Sarah",
    "lastName": "Johnson",
    "email": "sarah.johnson@example.com",
    "role": "Caregiver"
  },
  "caregiverProfileId": "uuid",
  "professionalDetails": {
    "id": "uuid",
    "centerName": "Happy Kids Daycare",
    "role": "Lead Teacher",
    "experience": 5
  },
  "certifications": [
    {
      "id": "uuid",
      "certificateUrl": "https://example.com/certificates/cert1.pdf"
    }
  ]
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | Validation error |
| 409 | Email or phone number already registered |
| 429 | Too many requests |
| 500 | Server error |

---

### POST `/auth/caregiver/login`

Login as a caregiver user.

**Request Body:**

```json
{
  "email": "sarah.johnson@example.com",
  "password": "SecurePass@123",
  "deviceId": "optional-device-identifier"
}
```

**Success Response (200):**

```json
{
  "message": "Login successful",
  "user": {
    "id": "uuid",
    "firstName": "Sarah",
    "middleName": "Jane",
    "lastName": "Johnson",
    "email": "sarah.johnson@example.com",
    "phoneNumber": "+1122334455",
    "age": 28,
    "address": "456 Oak Avenue, City",
    "role": "Caregiver",
    "profilePhotoUrl": "uuid-or-null",
    "profilePhotoApiUrl": "/files/uuid-or-null"
  },
  "profile": {
    "id": "uuid",
    "userId": "uuid",
    "professionalDetails": {
      "id": "uuid",
      "centerName": "Happy Kids Daycare",
      "role": "Lead Teacher",
      "experience": 5,
      "ageGroupHandled": "2-5",
      "bio": "Passionate early childhood educator with 5 years of experience."
    },
    "certifications": [
      {
        "id": "uuid",
        "certificateUrl": "uuid",
        "certificateApiUrl": "/files/uuid",
        "uploadedAt": "2026-01-21T10:00:00.000Z"
      }
    ]
  },
  "accessToken": "jwt-access-token",
  "refreshToken": "refresh-token-string",
  "accessExpiresIn": "15m",
  "refreshExpiresAt": "2026-02-20T12:00:00.000Z",
  "deviceId": "device-identifier"
}
```

> **Note:** The `certificateApiUrl` field contains the API path for fetching certification documents. Use the full URL with authentication header to access files.
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Invalid credentials |
| 429 | Too many requests |
| 500 | Server error |

---

### POST `/auth/caregiver/refresh`

Refresh the access token using a valid refresh token.

**Request Body:**

```json
{
  "refreshToken": "refresh-token-string",
  "deviceId": "optional-device-identifier"
}
```

**Success Response (200):**

```json
{
  "accessToken": "new-jwt-access-token",
  "refreshToken": "new-refresh-token",
  "accessExpiresIn": "15m",
  "refreshExpiresAt": "2026-02-20T12:00:00.000Z",
  "deviceId": "device-identifier"
}
```

---

### POST `/auth/caregiver/logout`

Logout and revoke the refresh token.

**Request Body:**

```json
{
  "refreshToken": "refresh-token-string"
}
```

**Success Response (204):**

No content.

---

## Admin Authentication

Admin users have full system access and can manage all aspects of the ChildCare platform.

> **Note:** Admin signup may require an `adminSecretKey` if configured in the environment.

---

### POST `/auth/admin/signup`

Register a new admin account.

**Request Body:**

```json
{
  "firstName": "Admin",
  "middleName": "",
  "lastName": "User",
  "age": 30,
  "address": "123 Admin Street",
  "phoneNumber": "+1234567890",
  "email": "admin@example.com",
  "password": "SecurePass@123",
  "adminSecretKey": "optional-secret-key"
}
```

**Validation Rules:**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| firstName | string | Yes | 1-100 characters |
| middleName | string | No | - |
| lastName | string | Yes | 1-100 characters |
| age | integer | Yes | Minimum 18 |
| address | string | No | - |
| phoneNumber | string | Yes | 6-30 characters |
| email | string | Yes | Valid email format |
| password | string | Yes | 8-256 chars, must include uppercase, lowercase, number, special char |
| adminSecretKey | string | No | Required if ADMIN_SECRET_KEY env var is set |

**Success Response (201):**

```json
{
  "message": "Admin registered successfully",
  "user": {
    "id": "uuid",
    "firstName": "Admin",
    "lastName": "User",
    "email": "admin@example.com",
    "role": "Admin"
  }
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | Validation error |
| 403 | Invalid admin secret key |
| 409 | Email or phone number already registered |

---

### POST `/auth/admin/login`

Login as admin and receive access + refresh tokens.

**Request Body:**

```json
{
  "email": "admin@example.com",
  "password": "SecurePass@123",
  "deviceId": "optional-device-id"
}
```

**Success Response (200):**

```json
{
  "message": "Admin logged in successfully",
  "user": {
    "id": "uuid",
    "firstName": "Admin",
    "middleName": "",
    "lastName": "User",
    "email": "admin@example.com",
    "phoneNumber": "+1234567890",
    "age": 30,
    "address": "123 Admin Street",
    "role": "Admin",
    "profilePhotoUrl": null
  },
  "profile": {
    "role": "Admin",
    "permissions": [
      "manage_users",
      "manage_parents",
      "manage_caregivers",
      "manage_children",
      "manage_assignments",
      "manage_activity_logs",
      "manage_files",
      "view_dashboard"
    ]
  },
  "accessToken": "eyJhbGciOiJIUzI1...",
  "refreshToken": "refresh-token-string",
  "accessExpiresIn": "15m",
  "refreshExpiresAt": "2026-02-22T10:00:00.000Z",
  "deviceId": "device-uuid"
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Invalid credentials or not an admin account |
| 403 | Account is deactivated |

---

### POST `/auth/admin/refresh`

Refresh the access token using a valid refresh token.

**Request Body:**

```json
{
  "refreshToken": "refresh-token-string",
  "deviceId": "optional-device-id"
}
```

**Success Response (200):**

```json
{
  "accessToken": "new-access-token",
  "refreshToken": "new-refresh-token",
  "accessExpiresIn": "15m",
  "refreshExpiresAt": "2026-02-22T10:00:00.000Z",
  "deviceId": "device-uuid"
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Invalid or expired refresh token |

---

### POST `/auth/admin/logout`

Logout and revoke the refresh token.

**Request Body:**

```json
{
  "refreshToken": "refresh-token-string"
}
```

**Success Response (204):**

No content.

---

### GET `/auth/admin/devices`

List all devices where the admin is logged in.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Success Response (200):**

```json
{
  "devices": [
    {
      "deviceId": "device-uuid",
      "deviceName": "iPhone 15",
      "userAgent": "Mozilla/5.0...",
      "ip": "192.168.1.1",
      "createdAt": "2026-01-23T10:00:00.000Z",
      "expiresAt": "2026-02-22T10:00:00.000Z"
    }
  ]
}
```

---

### DELETE `/auth/admin/devices/:deviceId`

Revoke a specific device's session.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| deviceId | string | Yes | The device ID to revoke |

**Success Response (204):**

No content.

**Error Responses:**

| Status | Description |
|--------|-------------|
| 404 | Device not found |

---

## Biometric Authentication

Biometric authentication allows users to login using fingerprint, Face ID, or other biometric methods after initial password-based registration.

### Flow

1. User logs in with email/password first
2. User enables biometric login (receives a biometric token)
3. Device stores the token securely (Keychain/Keystore)
4. On subsequent logins, device verifies biometric and sends the stored token
5. Server validates token and issues access/refresh tokens

---

### POST `/auth/parent/biometric/login` or `/auth/caregiver/biometric/login`

Login using biometric authentication.

**Request Body:**

```json
{
  "biometricToken": "stored-biometric-token-from-device",
  "deviceId": "unique-device-identifier"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| biometricToken | string | Yes | The biometric token stored on device |
| deviceId | string | Yes | Unique device identifier |

**Success Response (200):**

```json
{
  "message": "Biometric login successful",
  "user": {
    "id": "uuid",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com",
    "role": "Parent"
  },
  "profile": { ... },
  "accessToken": "jwt-access-token",
  "refreshToken": "refresh-token",
  "accessExpiresIn": "15m",
  "refreshExpiresAt": "2026-02-20T12:00:00.000Z",
  "deviceId": "device-identifier"
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | Missing biometricToken or deviceId |
| 401 | Invalid biometric credentials / Token expired |
| 429 | Too many requests |
| 500 | Server error |

---

### POST `/auth/parent/biometric/enable` or `/auth/caregiver/biometric/enable`

Enable biometric login for a device. Requires authentication.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Request Body:**

```json
{
  "deviceId": "unique-device-identifier",
  "deviceName": "iPhone 15 Pro",
  "deviceType": "ios",
  "biometricType": "face"
}
```

| Field | Type | Required | Options |
|-------|------|----------|---------|
| deviceId | string | Yes | Unique device identifier |
| deviceName | string | No | Human-readable device name |
| deviceType | string | No | "ios", "android", "other" |
| biometricType | string | No | "fingerprint", "face", "iris", "other" |

**Success Response (200):**

```json
{
  "message": "Biometric login enabled successfully",
  "biometricToken": "token-to-store-on-device-securely",
  "expiresAt": "2026-04-21T12:00:00.000Z",
  "deviceId": "unique-device-identifier"
}
```

> ⚠️ **Important:** Store the `biometricToken` securely on the device (iOS Keychain / Android Keystore). This token is only returned once and cannot be retrieved later.

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | Missing deviceId |
| 401 | Unauthorized |
| 500 | Server error |

---

### POST `/auth/parent/biometric/disable` or `/auth/caregiver/biometric/disable`

Disable biometric login for a specific device. Requires authentication.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Request Body:**

```json
{
  "deviceId": "unique-device-identifier"
}
```

**Success Response (200):**

```json
{
  "message": "Biometric login disabled successfully"
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | Missing deviceId |
| 401 | Unauthorized |
| 404 | Biometric registration not found |
| 500 | Server error |

---

### GET `/auth/parent/biometric/devices` or `/auth/caregiver/biometric/devices`

List all registered biometric devices for the user. Requires authentication.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Success Response (200):**

```json
{
  "devices": [
    {
      "id": "uuid",
      "deviceId": "unique-device-identifier",
      "deviceName": "iPhone 15 Pro",
      "deviceType": "ios",
      "biometricType": "face",
      "lastUsedAt": "2026-01-20T15:30:00.000Z",
      "expiresAt": "2026-04-21T12:00:00.000Z",
      "createdAt": "2026-01-21T12:00:00.000Z"
    }
  ]
}
```

---

### DELETE `/auth/parent/biometric/revoke-all` or `/auth/caregiver/biometric/revoke-all`

Revoke all biometric registrations for the user (security feature). Requires authentication.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Success Response (200):**

```json
{
  "message": "All biometric registrations revoked successfully"
}
```

---

## Forgot Password (OTP)

Allows Parents and Caregivers to reset their password using a 6-digit OTP. No authentication required.

### Flow

1. **Request OTP** — Provide email + role → receive 6-digit OTP (3-minute expiry)
2. **Verify OTP** — Confirm the OTP is valid before resetting
3. **Reset Password** — Provide email + OTP + new password to complete the reset

### Rules

| Rule | Value |
|------|-------|
| OTP Length | 6 digits (numeric) |
| OTP Expiry | 3 minutes |
| Max OTPs per email per hour | 5 |
| Eligible Roles | Parent, Caregiver |
| New Password Min Length | 8 characters |

> **Note:** OTP is sent to the user's email via EmailJS. Requires `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY`, and `EMAILJS_PRIVATE_KEY` environment variables to be configured.

---

### POST `/auth/forgot-password`

Request an OTP for password reset. Verifies that the email and role match an existing user.

**Auth:** None (public)

**Request Body:**

```json
{
  "email": "parent@example.com",
  "role": "Parent"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| email | string | Yes | Registered email address |
| role | string | Yes | `"Parent"` or `"Caregiver"` |

**Success Response (200):**

```json
{
  "message": "OTP has been sent to your email. It will expire in 3 minutes.",
  "expiresAt": "2025-02-14T10:03:00.000Z"
}
```

**Error Responses:**

| Status | Error |
|--------|-------|
| 400 | Validation error (invalid email, missing role, etc.) |
| 404 | `"No account found with this email and role combination."` |
| 429 | `"Too many OTP requests. Maximum 5 OTPs per hour. Please try again later."` |
| 500 | `"Failed to send OTP email. Please try again later."` / Server error |

---

### POST `/auth/verify-otp`

Verify that the OTP is valid and not expired. Call this before resetting the password.

**Auth:** None (public)

**Request Body:**

```json
{
  "email": "parent@example.com",
  "otp": "482917"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| email | string | Yes | Email used to request the OTP |
| otp | string | Yes | 6-digit numeric OTP |

**Success Response (200):**

```json
{
  "message": "OTP verified successfully. You can now reset your password.",
  "verified": true
}
```

**Error Responses:**

| Status | Error |
|--------|-------|
| 400 | `"Invalid or expired OTP. Please request a new one."` |
| 500 | Server error |

---

### POST `/auth/reset-password`

Reset the password using a valid OTP. The OTP is consumed after a successful reset.

**Auth:** None (public)

**Request Body:**

```json
{
  "email": "parent@example.com",
  "otp": "482917",
  "newPassword": "MyNewSecurePass1!"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| email | string | Yes | Email used to request the OTP |
| otp | string | Yes | 6-digit numeric OTP |
| newPassword | string | Yes | New password (min 8 characters) |

**Success Response (200):**

```json
{
  "message": "Password has been reset successfully. You can now login with your new password."
}
```

**Error Responses:**

| Status | Error |
|--------|-------|
| 400 | `"Invalid or expired OTP. Please request a new one."` |
| 404 | `"User not found."` |
| 500 | Server error |

---

## Profile

Profile endpoints allow authenticated users to retrieve and update their profile information.

---

### GET `/profile/parent`

Get the authenticated parent user's complete profile including children and pickup authorizations.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Access:** Parent role only

**Success Response (200):**

```json
{
  "message": "Parent profile retrieved successfully",
  "user": {
    "id": "uuid",
    "firstName": "John",
    "middleName": "Michael",
    "lastName": "Doe",
    "email": "john.doe@example.com",
    "phoneNumber": "+1234567890",
    "age": 35,
    "address": "123 Main Street, City",
    "role": "Parent",
    "isActive": true,
    "profilePhotoUrl": "uuid-or-null",
    "profilePhotoApiUrl": "/files/uuid-or-null",
    "createdAt": "2026-01-21T10:00:00.000Z",
    "updatedAt": "2026-01-21T10:00:00.000Z"
  },
  "profile": {
    "id": "uuid",
    "userId": "uuid",
    "createdAt": "2026-01-21T10:00:00.000Z",
    "updatedAt": "2026-01-21T10:00:00.000Z",
    "children": [
      {
        "id": "uuid",
        "parentId": "uuid",
        "fullName": "Jane Doe",
        "dob": "2020-05-15",
        "gender": "Female",
        "gradeClass": "Kindergarten",
        "allergies": "Peanuts",
        "medicalConditions": "None",
        "specialCareInstructions": "Needs afternoon nap",
        "photoUrl": "uuid-or-null",
        "photoApiUrl": "/files/uuid-or-null",
        "createdAt": "2026-01-21T10:00:00.000Z",
        "updatedAt": "2026-01-21T10:00:00.000Z",
        "pickupAuthorizations": [
          {
            "id": "uuid",
            "childId": "uuid",
            "authorizedPersonName": "Grandma Smith",
            "authorizedPersonPhone": "+0987654321",
            "relationship": "Grandmother",
            "idProofType": "Driver's License",
            "idProofPhotoUrl": "uuid-or-null",
            "idProofPhotoApiUrl": "/files/uuid-or-null",
            "consentDaycarePolicies": true,
            "emergencyMedicalConsent": true,
            "createdAt": "2026-01-21T10:00:00.000Z",
            "updatedAt": "2026-01-21T10:00:00.000Z"
          }
        ]
      }
    ]
  }
}
```

> **Frontend Image Preview:** Use the `*ApiUrl` fields (e.g., `profilePhotoApiUrl`, `photoApiUrl`, `idProofPhotoApiUrl`) to fetch images. These are relative API paths that require:
> 1. Prepending the base URL (e.g., `http://localhost:8000`)
> 2. Including the `Authorization: Bearer <access_token>` header
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Unauthorized - Invalid or missing token |
| 403 | Access denied - Parent role required |
| 404 | Profile not found |
| 500 | Server error |

---

### GET `/profile/caregiver`

Get the authenticated caregiver user's complete profile including professional details and certifications.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Access:** Caregiver role only

**Success Response (200):**

```json
{
  "message": "Caregiver profile retrieved successfully",
  "user": {
    "id": "uuid",
    "firstName": "Sarah",
    "middleName": "Jane",
    "lastName": "Johnson",
    "email": "sarah.johnson@example.com",
    "phoneNumber": "+1122334455",
    "age": 28,
    "address": "456 Oak Avenue, City",
    "role": "Caregiver",
    "isActive": true,
    "profilePhotoUrl": "uuid-or-null",
    "profilePhotoApiUrl": "/files/uuid-or-null",
    "createdAt": "2026-01-21T10:00:00.000Z",
    "updatedAt": "2026-01-21T10:00:00.000Z"
  },
  "profile": {
    "id": "uuid",
    "userId": "uuid",
    "createdAt": "2026-01-21T10:00:00.000Z",
    "updatedAt": "2026-01-21T10:00:00.000Z",
    "professionalDetails": {
      "id": "uuid",
      "caregiverId": "uuid",
      "centerName": "Happy Kids Daycare",
      "role": "Lead Teacher",
      "experience": 5,
      "ageGroupHandled": "2-5",
      "bio": "Passionate early childhood educator with 5 years of experience.",
      "createdAt": "2026-01-21T10:00:00.000Z",
      "updatedAt": "2026-01-21T10:00:00.000Z"
    },
    "certifications": [
      {
        "id": "uuid",
        "caregiverId": "uuid",
        "certificateUrl": "uuid",
        "certificateApiUrl": "/files/uuid",
        "uploadedAt": "2026-01-21T10:00:00.000Z",
        "createdAt": "2026-01-21T10:00:00.000Z",
        "updatedAt": "2026-01-21T10:00:00.000Z"
      }
    ]
  }
}
```
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Unauthorized - Invalid or missing token |
| 403 | Access denied - Caregiver role required |
| 404 | Profile not found |
| 500 | Server error |

---

### GET `/profile/admin`

Get the authenticated admin user's profile.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Access:** Admin role only

**Success Response (200):**

```json
{
  "message": "Admin profile retrieved successfully",
  "user": {
    "id": "uuid",
    "firstName": "Admin",
    "middleName": null,
    "lastName": "User",
    "email": "admin@example.com",
    "phoneNumber": "+1999888777",
    "age": 40,
    "address": "Admin Office",
    "role": "Admin",
    "isActive": true,
    "createdAt": "2026-01-21T10:00:00.000Z",
    "updatedAt": "2026-01-21T10:00:00.000Z"
  }
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Unauthorized - Invalid or missing token |
| 403 | Access denied - Admin role required |
| 404 | Profile not found |
| 500 | Server error |

---

### GET `/profile/caregiver/:caregiverId/parent-view`

Get a caregiver's public profile as a parent. Only accessible if the caregiver is currently assigned to one of the parent's children. Returns profile picture, name, experience, verified certificates, and contact information.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Access:** Parent only

**URL Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| caregiverId | uuid | Yes | The caregiver profile ID |

**Success Response (200):**

```json
{
  "message": "Caregiver profile retrieved successfully",
  "caregiver": {
    "caregiverId": "uuid",
    "name": {
      "firstName": "Jane",
      "middleName": null,
      "lastName": "Doe",
      "fullName": "Jane Doe"
    },
    "profilePhoto": {
      "profilePhotoUrl": "uuid or null",
      "profilePhotoApiUrl": "/files/uuid or null"
    },
    "contact": {
      "email": "jane.doe@example.com",
      "phoneNumber": "+1234567890"
    },
    "experience": {
      "centerName": "Sunshine Daycare",
      "role": "Lead Caregiver",
      "experienceYears": 5,
      "ageGroupHandled": "2-5",
      "bio": "Passionate about early childhood development..."
    },
    "verifiedCertificates": [
      {
        "id": "uuid",
        "certificateName": "First Aid Certification",
        "certificateUrl": "uuid",
        "certificateApiUrl": "/files/uuid",
        "verificationStatus": "verified",
        "verifiedAt": "2026-01-15T10:00:00.000Z",
        "badgeType": "gold"
      }
    ]
  }
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Unauthorized |
| 403 | Access denied - Parent role required, or caregiver not assigned to any of your children |
| 404 | Parent profile not found, or caregiver profile not found |
| 500 | Server error |

---

### GET `/profile/me`

Get the authenticated user's profile based on their role. Returns role-specific profile data.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Access:** All authenticated users (Parent, Caregiver, Admin)

**Success Response (200) - Parent:**

```json
{
  "message": "Profile retrieved successfully",
  "user": {
    "id": "uuid",
    "firstName": "John",
    "middleName": "Michael",
    "lastName": "Doe",
    "email": "john.doe@example.com",
    "phoneNumber": "+1234567890",
    "age": 35,
    "address": "123 Main Street, City",
    "role": "Parent",
    "isActive": true,
    "createdAt": "2026-01-21T10:00:00.000Z",
    "updatedAt": "2026-01-21T10:00:00.000Z"
  },
  "profile": {
    "id": "uuid",
    "userId": "uuid",
    "children": [...]
  }
}
```

**Success Response (200) - Caregiver:**

```json
{
  "message": "Profile retrieved successfully",
  "user": {
    "id": "uuid",
    "firstName": "Sarah",
    "lastName": "Johnson",
    "email": "sarah.johnson@example.com",
    "role": "Caregiver",
    ...
  },
  "profile": {
    "id": "uuid",
    "userId": "uuid",
    "professionalDetails": {...},
    "certifications": [...]
  }
}
```

**Success Response (200) - Admin:**

```json
{
  "message": "Profile retrieved successfully",
  "user": {
    "id": "uuid",
    "firstName": "Admin",
    "lastName": "User",
    "email": "admin@example.com",
    "role": "Admin",
    ...
  },
  "profile": null
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Unauthorized - Invalid or missing token |
| 404 | Profile not found |
| 500 | Server error |

---

### PUT `/profile/me`

Update the authenticated user's basic profile information.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Access:** All authenticated users (Parent, Caregiver, Admin)

**Request Body:**

```json
{
  "firstName": "John",
  "middleName": "Michael",
  "lastName": "Doe",
  "age": 36,
  "address": "456 New Street, City",
  "phoneNumber": "+1234567891"
}
```

**Validation Rules:**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| firstName | string | No | 1-100 characters |
| middleName | string | No | Can be empty or null |
| lastName | string | No | 1-100 characters |
| age | integer | No | Minimum 18 |
| address | string | No | Can be empty or null |
| phoneNumber | string | No | 6-30 characters, must be unique |

**Success Response (200):**

```json
{
  "message": "Profile updated successfully",
  "user": {
    "id": "uuid",
    "firstName": "John",
    "middleName": "Michael",
    "lastName": "Doe",
    "email": "john.doe@example.com",
    "phoneNumber": "+1234567891",
    "age": 36,
    "address": "456 New Street, City",
    "role": "Parent",
    "isActive": true,
    "createdAt": "2026-01-21T10:00:00.000Z",
    "updatedAt": "2026-01-21T12:00:00.000Z"
  }
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | Validation error |
| 401 | Unauthorized - Invalid or missing token |
| 404 | User not found |
| 409 | Phone number already registered |
| 500 | Server error |

---

### PUT `/profile/me/password`

Change the password for the authenticated user.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Access:** Parent and Caregiver only (Admin uses a different endpoint)

**Request Body:**

```json
{
  "currentPassword": "oldPassword123",
  "newPassword": "newSecurePassword456"
}
```

**Validation Rules:**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| currentPassword | string | Yes | Must match current password |
| newPassword | string | Yes | Minimum 8 characters, must differ from current |

**Success Response (200):**

```json
{
  "message": "Password changed successfully"
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | Validation error (missing fields, password too short, same as current) |
| 401 | Current password is incorrect |
| 403 | Access denied - Parent or Caregiver role required |
| 404 | User not found |
| 500 | Server error |

---

## Children

All children endpoints require authentication and Parent role.

### GET `/children`

Get all children for the authenticated parent.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Success Response (200):**

```json
{
  "message": "Children retrieved successfully",
  "count": 2,
  "children": [
    {
      "id": "uuid",
      "parentId": "uuid",
      "fullName": "Jane Doe",
      "dob": "2020-05-15",
      "gender": "Female",
      "gradeClass": "Kindergarten",
      "allergies": "Peanuts",
      "medicalConditions": "None",
      "specialCareInstructions": "Needs afternoon nap",
      "photoUrl": "uuid-or-null",
      "photoApiUrl": "/files/uuid-or-null",
      "createdAt": "2025-01-15T10:30:00.000Z",
      "updatedAt": "2025-01-15T10:30:00.000Z",
      "pickupAuthorizations": [
        {
          "id": "uuid",
          "childId": "uuid",
          "authorizedPersonName": "Grandma Smith",
          "authorizedPersonPhone": "+0987654321",
          "relationship": "Grandmother",
          "idProofType": "Driver's License",
          "idProofPhotoUrl": "uuid-or-null",
          "idProofPhotoApiUrl": "/files/uuid-or-null",
          "consentDaycarePolicies": true,
          "emergencyMedicalConsent": true,
          "createdAt": "2025-01-15T10:30:00.000Z",
          "updatedAt": "2025-01-15T10:30:00.000Z"
        }
      ]
    }
  ]
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Unauthorized - Invalid or missing token |
| 403 | Access denied - Parent role required |
| 404 | Parent profile not found |
| 500 | Server error |

---

### GET `/children/:id`

Get a specific child by ID.

**Headers:**

```
Authorization: Bearer <access_token>
```

**URL Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| id | uuid | Child ID |

**Success Response (200):**

```json
{
  "message": "Child retrieved successfully",
  "child": {
    "id": "uuid",
    "parentId": "uuid",
    "fullName": "Jane Doe",
    "dob": "2020-05-15",
    "gender": "Female",
    "gradeClass": "Kindergarten",
    "allergies": "Peanuts",
    "medicalConditions": "None",
    "specialCareInstructions": "Needs afternoon nap",
    "photoUrl": "uuid-or-null",
    "photoApiUrl": "/files/uuid-or-null",
    "createdAt": "2025-01-15T10:30:00.000Z",
    "updatedAt": "2025-01-15T10:30:00.000Z",
    "pickupAuthorizations": []
  }
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Unauthorized - Invalid or missing token |
| 403 | Access denied - Parent role required |
| 404 | Child not found |
| 500 | Server error |

---

### POST `/children`

Create a new child with optional pickup authorizations.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Request Body:**

```json
{
  "fullName": "Jane Doe",
  "dob": "2020-05-15",
  "gender": "Female",
  "gradeClass": "Kindergarten",
  "allergies": "Peanuts",
  "medicalConditions": "None",
  "specialCareInstructions": "Needs afternoon nap",
  "pickupAuthorizations": [
    {
      "authorizedPersonName": "Grandma Smith",
      "authorizedPersonPhone": "+0987654321",
      "relationship": "Grandmother",
      "idProofType": "Driver's License",
      "consentDaycarePolicies": true,
      "emergencyMedicalConsent": true
    }
  ]
}
```

**Validation Rules:**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| fullName | string | Yes | 1-200 characters |
| dob | date | Yes | ISO date format (YYYY-MM-DD) |
| gender | string | Yes | "Male", "Female", or "Other" |
| gradeClass | string | No | - |
| allergies | string | No | - |
| medicalConditions | string | No | - |
| specialCareInstructions | string | No | - |
| pickupAuthorizations | array | No | - |

**Success Response (201):**

```json
{
  "message": "Child created successfully",
  "child": {
    "id": "uuid",
    "parentId": "uuid",
    "fullName": "Jane Doe",
    "dob": "2020-05-15",
    "gender": "Female",
    "gradeClass": "Kindergarten",
    "allergies": "Peanuts",
    "medicalConditions": "None",
    "specialCareInstructions": "Needs afternoon nap",
    "photoUrl": null,
    "photoApiUrl": null,
    "createdAt": "2025-01-15T10:30:00.000Z",
    "updatedAt": "2025-01-15T10:30:00.000Z",
    "pickupAuthorizations": []
  }
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | Validation error |
| 401 | Unauthorized - Invalid or missing token |
| 403 | Access denied - Parent role required |
| 404 | Parent profile not found |
| 500 | Server error |

---

### PUT `/children/:id`

Update a child's information.

**Headers:**

```
Authorization: Bearer <access_token>
```

**URL Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| id | uuid | Child ID |

**Request Body:**

```json
{
  "fullName": "Jane Doe Updated",
  "gradeClass": "1st Grade",
  "allergies": "Peanuts, Shellfish"
}
```

**Validation Rules:**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| fullName | string | No | 1-200 characters |
| dob | date | No | ISO date format (YYYY-MM-DD) |
| gender | string | No | "Male", "Female", or "Other" |
| gradeClass | string | No | - |
| allergies | string | No | - |
| medicalConditions | string | No | - |
| specialCareInstructions | string | No | - |

**Success Response (200):**

```json
{
  "message": "Child updated successfully",
  "child": {
    "id": "uuid",
    "parentId": "uuid",
    "fullName": "Jane Doe Updated",
    "dob": "2020-05-15",
    "gender": "Female",
    "gradeClass": "1st Grade",
    "allergies": "Peanuts, Shellfish",
    "medicalConditions": "None",
    "specialCareInstructions": "Needs afternoon nap",
    "photoUrl": null,
    "photoApiUrl": null,
    "createdAt": "2025-01-15T10:30:00.000Z",
    "updatedAt": "2025-01-15T11:00:00.000Z",
    "pickupAuthorizations": []
  }
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | Validation error |
| 401 | Unauthorized - Invalid or missing token |
| 403 | Access denied - Parent role required |
| 404 | Child not found |
| 500 | Server error |

---

### DELETE `/children/:id`

Delete a child and all associated pickup authorizations.

**Headers:**

```
Authorization: Bearer <access_token>
```

**URL Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| id | uuid | Child ID |

**Success Response (200):**

```json
{
  "message": "Child deleted successfully",
  "deletedChildId": "uuid"
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Unauthorized - Invalid or missing token |
| 403 | Access denied - Parent role required |
| 404 | Child not found |
| 500 | Server error |

---

### POST `/children/:id/pickup-authorizations`

Add a pickup authorization for a child.

**Headers:**

```
Authorization: Bearer <access_token>
```

**URL Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| id | uuid | Child ID |

**Request Body:**

```json
{
  "authorizedPersonName": "Uncle Bob",
  "authorizedPersonPhone": "+1122334455",
  "relationship": "Uncle",
  "idProofType": "Passport",
  "consentDaycarePolicies": true,
  "emergencyMedicalConsent": true
}
```

**Validation Rules:**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| authorizedPersonName | string | Yes | 1-200 characters |
| authorizedPersonPhone | string | Yes | 6-30 characters |
| relationship | string | Yes | 1-100 characters |
| idProofType | string | No | - |
| idProofPhotoUrl | string | No | Valid URI |
| consentDaycarePolicies | boolean | No | Default: false |
| emergencyMedicalConsent | boolean | No | Default: false |

**Success Response (201):**

```json
{
  "message": "Pickup authorization added successfully",
  "pickupAuthorization": {
    "id": "uuid",
    "childId": "uuid",
    "authorizedPersonName": "Uncle Bob",
    "authorizedPersonPhone": "+1122334455",
    "relationship": "Uncle",
    "idProofType": "Passport",
    "idProofPhotoUrl": null,
    "idProofPhotoApiUrl": null,
    "consentDaycarePolicies": true,
    "emergencyMedicalConsent": true,
    "createdAt": "2025-01-15T10:30:00.000Z",
    "updatedAt": "2025-01-15T10:30:00.000Z"
  }
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | Validation error |
| 401 | Unauthorized - Invalid or missing token |
| 403 | Access denied - Parent role required |
| 404 | Child not found |
| 500 | Server error |

---

### PUT `/children/:childId/pickup-authorizations/:authId`

Update an existing pickup authorization.

**Headers:**

```
Authorization: Bearer <access_token>
```

**URL Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| childId | uuid | Child ID |
| authId | uuid | Pickup Authorization ID |

**Request Body:**

```json
{
  "authorizedPersonName": "Uncle Robert",
  "authorizedPersonPhone": "+1122334455",
  "relationship": "Uncle"
}
```

**Validation Rules:**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| authorizedPersonName | string | No | 1-200 characters |
| authorizedPersonPhone | string | No | 6-30 characters |
| relationship | string | No | 1-100 characters |
| idProofType | string | No | - |
| consentDaycarePolicies | boolean | No | - |
| emergencyMedicalConsent | boolean | No | - |

**Success Response (200):**

```json
{
  "message": "Pickup authorization updated successfully",
  "pickupAuthorization": {
    "id": "uuid",
    "childId": "uuid",
    "authorizedPersonName": "Uncle Robert",
    "authorizedPersonPhone": "+1122334455",
    "relationship": "Uncle",
    "idProofType": "Passport",
    "idProofPhotoUrl": null,
    "idProofPhotoApiUrl": null,
    "consentDaycarePolicies": true,
    "emergencyMedicalConsent": true,
    "createdAt": "2025-01-15T10:30:00.000Z",
    "updatedAt": "2025-01-15T11:00:00.000Z"
  }
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | Validation error |
| 401 | Unauthorized - Invalid or missing token |
| 403 | Access denied - Parent role required |
| 404 | Child or pickup authorization not found |
| 500 | Server error |

---

### DELETE `/children/:childId/pickup-authorizations/:authId`

Delete a pickup authorization.

**Headers:**

```
Authorization: Bearer <access_token>
```

**URL Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| childId | uuid | Child ID |
| authId | uuid | Pickup Authorization ID |

**Success Response (200):**

```json
{
  "message": "Pickup authorization deleted successfully",
  "deletedPickupAuthorizationId": "uuid"
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Unauthorized - Invalid or missing token |
| 403 | Access denied - Parent role required |
| 404 | Child or pickup authorization not found |
| 500 | Server error |

---

## File Management

All file endpoints require authentication.

### POST `/files/upload/id-proof`

Upload ID proof photo for pickup authorization.

**Headers:**

```
Authorization: Bearer <access_token>
Content-Type: multipart/form-data
```

**Form Data:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| idProofPhoto | file | Yes | Image file (JPEG, PNG, GIF, WebP). Max 5MB |
| pickupAuthorizationId | string | Yes | UUID of the pickup authorization |

**Success Response (201):**

```json
{
  "message": "ID proof uploaded successfully",
  "fileId": "uuid",
  "originalName": "id-photo.jpg",
  "imageUrl": "/files/uuid"
}
```

> **Frontend Usage:** Use the `imageUrl` with the base URL and Authorization header to preview the uploaded image.
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | No file uploaded / Missing pickupAuthorizationId / Invalid file type |
| 401 | Unauthorized |
| 403 | Not authorized to upload for this authorization |
| 404 | Pickup authorization not found |
| 500 | Server error |

---

### POST `/files/upload/certifications`

Upload caregiver certification documents. Supports multiple files with optional names.

**Headers:**

```
Authorization: Bearer <access_token>
Content-Type: multipart/form-data
```

**Form Data:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| certifications | file[] | Yes | PDF or image files. Max 10MB each. Up to 5 files |
| certificateNames | string (JSON array) | No | JSON array of certificate names corresponding to each file. E.g., `["First Aid", "CPR"]` |

**Success Response (201):**

```json
{
  "message": "Certifications uploaded successfully",
  "files": [
    {
      "fileId": "uuid",
      "certificationId": "uuid",
      "certificateName": "First Aid Certification",
      "originalName": "certificate1.pdf",
      "imageUrl": "/files/uuid"
    },
    {
      "fileId": "uuid",
      "certificationId": "uuid",
      "certificateName": "CPR Certification",
      "originalName": "certificate2.pdf",
      "imageUrl": "/files/uuid"
    }
  ]
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | No files uploaded / Invalid file type |
| 401 | Unauthorized |
| 403 | Only caregivers can upload certifications |
| 500 | Server error |

---

### PUT `/files/certifications/:certificationId`

Update a caregiver's certification name.

**Headers:**

```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**URL Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| certificationId | uuid | The certification ID |

**Request Body:**

```json
{
  "certificateName": "Updated Certificate Name"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| certificateName | string | Yes | The new name for the certificate (1-255 characters) |

**Success Response (200):**

```json
{
  "message": "Certification updated successfully",
  "certification": {
    "id": "uuid",
    "certificateName": "Updated Certificate Name",
    "certificateUrl": "uuid",
    "certificateApiUrl": "/files/uuid",
    "isVerified": false,
    "verificationStatus": "pending",
    "badgeType": null,
    "uploadedAt": "2026-02-12T10:00:00.000Z",
    "updatedAt": "2026-02-12T11:00:00.000Z"
  }
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | certificateName is required / Invalid format |
| 401 | Unauthorized |
| 403 | Access denied / Not authorized to update this certification |
| 404 | Certification not found |
| 500 | Server error |

---

### DELETE `/files/certifications/:certificationId`

Delete a caregiver's certification.

**Headers:**

```
Authorization: Bearer <access_token>
```

**URL Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| certificationId | uuid | The certification ID |

**Success Response (200):**

```json
{
  "message": "Certification deleted successfully"
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Unauthorized |
| 403 | Access denied / Not authorized to delete this certification |
| 404 | Certification not found |
| 500 | Server error |

---

### POST `/files/upload/profile-photo`

Upload user profile photo.

**Headers:**

```
Authorization: Bearer <access_token>
Content-Type: multipart/form-data
```

**Form Data:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| profilePhoto | file | Yes | Image file (JPEG, PNG, GIF, WebP). Max 5MB |

**Success Response (201):**

```json
{
  "message": "Profile photo uploaded successfully",
  "fileId": "uuid",
  "originalName": "profile.jpg",
  "imageUrl": "/files/uuid"
}
```

---

### POST `/files/upload/child-photo`

Upload child photo.

**Headers:**

```
Authorization: Bearer <access_token>
Content-Type: multipart/form-data
```

**Form Data:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| childPhoto | file | Yes | Image file (JPEG, PNG, GIF, WebP). Max 5MB |
| childId | string | Yes | UUID of the child |

**Success Response (201):**

```json
{
  "message": "Child photo uploaded successfully",
  "fileId": "uuid",
  "originalName": "child.jpg",
  "imageUrl": "/files/uuid"
}
```
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | No file uploaded / Missing childId |
| 401 | Unauthorized |
| 403 | Not authorized to upload for this child |
| 404 | Child not found |
| 500 | Server error |

---

### GET `/files/:fileId`

View/serve a secure file inline.

**Headers:**

```
Authorization: Bearer <access_token>
```

**URL Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| fileId | uuid | The file ID |

**Success Response (200):**

Returns the file with appropriate Content-Type header.

**Response Headers:**

```
Content-Type: image/jpeg (or appropriate MIME type)
Content-Disposition: inline; filename="original-name.jpg"
Content-Length: 12345
Cache-Control: private, max-age=3600
X-Content-Type-Options: nosniff
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Unauthorized |
| 403 | Not authorized to view this file |
| 404 | File not found |
| 500 | Server error / File integrity check failed |

---

### GET `/files/:fileId/download`

Download a secure file.

**Headers:**

```
Authorization: Bearer <access_token>
```

**URL Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| fileId | uuid | The file ID |

**Success Response (200):**

Returns the file as a download.

**Response Headers:**

```
Content-Type: application/pdf (or appropriate MIME type)
Content-Disposition: attachment; filename="original-name.pdf"
Content-Length: 12345
```

---

### GET `/files/:fileId/metadata`

Get file metadata.

**Headers:**

```
Authorization: Bearer <access_token>
```

**URL Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| fileId | uuid | The file ID |

**Success Response (200):**

```json
{
  "id": "uuid",
  "originalName": "document.pdf",
  "mimeType": "application/pdf",
  "fileSize": 102400,
  "fileCategory": "certifications",
  "createdAt": "2026-01-21T10:00:00.000Z"
}
```

---

### DELETE `/files/:fileId`

Delete a secure file (soft delete).

**Headers:**

```
Authorization: Bearer <access_token>
```

**URL Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| fileId | uuid | The file ID |

**Success Response (200):**

```json
{
  "message": "File deleted successfully"
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Unauthorized |
| 403 | Not authorized to delete this file (only owner can delete) |
| 404 | File not found |
| 500 | Server error |

---

### GET `/files`

List user's uploaded files.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| category | string | No | Filter by category: "idProofs", "certifications", "profilePhotos", "childPhotos", "general" |

**Success Response (200):**

```json
{
  "files": [
    {
      "id": "uuid",
      "originalName": "photo.jpg",
      "mimeType": "image/jpeg",
      "fileSize": 51200,
      "fileCategory": "profilePhotos",
      "createdAt": "2026-01-21T10:00:00.000Z"
    }
  ]
}
```

---

## Frontend Image Preview Integration

All uploaded images are stored securely and served through authenticated API endpoints. The frontend should use the `*ApiUrl` fields returned in API responses to preview images.

### How to Display Images

1. **Get the API URL**: Use fields like `profilePhotoApiUrl`, `photoApiUrl`, `idProofPhotoApiUrl`, or `certificateApiUrl` from API responses.

2. **Construct the full URL**: Prepend the base URL to the API path:
   ```
   http://localhost:8000/files/{fileId}
   ```

3. **Include Authentication**: All file endpoints require the `Authorization` header with a valid access token.

### Example: Fetching an Image in React/React Native

```javascript
// Using fetch with authentication
const fetchImage = async (imageApiUrl) => {
  const response = await fetch(`${BASE_URL}${imageApiUrl}`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`
    }
  });
  const blob = await response.blob();
  return URL.createObjectURL(blob);
};

// Or use the URL directly in an <img> tag with a custom fetch
// Note: Standard <img src> won't work as it doesn't send auth headers
```

### Example: Using with Axios

```javascript
const getImageUrl = async (imageApiUrl) => {
  const response = await axios.get(`${BASE_URL}${imageApiUrl}`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`
    },
    responseType: 'blob'
  });
  return URL.createObjectURL(response.data);
};
```

### React Native with FastImage or Image

```javascript
// Using a custom image component that handles auth
<AuthenticatedImage 
  source={{ 
    uri: `${BASE_URL}${user.profilePhotoApiUrl}`,
    headers: { 'Authorization': `Bearer ${accessToken}` }
  }}
/>
```

### Response Headers for Images

When fetching images, the API returns:
- `Content-Type`: The image MIME type (e.g., `image/jpeg`)
- `Content-Disposition`: `inline; filename="original-name.jpg"`
- `Cache-Control`: `private, max-age=3600`
- `X-Content-Type-Options`: `nosniff`

---

## Activity Logs

Caregivers can log daily activities for children assigned to them by an admin. Activities include attendance, meals, naps, play, learning, hygiene, and incidents.

---

### GET `/activity-logs/types`

Get the list of available activity types for dropdown menu.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Access:** All authenticated users

**Success Response (200):**

```json
{
  "message": "Activity types retrieved successfully",
  "activityTypes": [
    { "value": "attendance", "label": "Attendance" },
    { "value": "meal", "label": "Meal" },
    { "value": "nap", "label": "Nap" },
    { "value": "play", "label": "Play" },
    { "value": "learning", "label": "Learning" },
    { "value": "hygiene", "label": "Hygiene" },
    { "value": "incident", "label": "Incident" }
  ]
}
```

---

### GET `/activity-logs/assigned-children`

Get the list of children assigned to the logged-in caregiver for dropdown menu.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Access:** Caregiver role only

**Success Response (200):**

```json
{
  "message": "Assigned children retrieved successfully",
  "children": [
    {
      "id": "uuid",
      "fullName": "Jane Doe",
      "dob": "2020-05-15",
      "gender": "Female",
      "gradeClass": "Kindergarten",
      "photoUrl": "uuid-or-null",
      "photoApiUrl": "/files/uuid-or-null",
      "assignmentId": "uuid",
      "assignedAt": "2026-01-21T10:00:00.000Z"
    }
  ]
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Unauthorized |
| 403 | Access denied - Caregiver role required |
| 404 | Caregiver profile not found |
| 500 | Server error |

---

### POST `/activity-logs`

Create a new activity log for a child assigned to the caregiver.

**Headers:**

```
Authorization: Bearer <access_token>
Content-Type: multipart/form-data
```

**Access:** Caregiver role only

**Request Body (multipart/form-data):**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| childId | uuid | Yes | ID of the child (from assigned children dropdown) |
| activityType | string | Yes | One of: attendance, meal, nap, play, learning, hygiene, incident |
| notes | string | No | Observations or notes about the activity |
| activityTime | ISO datetime | No | Time of activity (defaults to current time) |
| photo | file | No | Optional photo (JPEG, PNG, GIF, WebP, max 5MB) |

**Example Request:**

```
POST /activity-logs
Content-Type: multipart/form-data

childId: "550e8400-e29b-41d4-a716-446655440000"
activityType: "meal"
notes: "Ate all vegetables today. Good appetite."
activityTime: "2026-01-21T12:30:00.000Z"
photo: [binary file data]
```

**Success Response (201):**

```json
{
  "message": "Activity log created successfully",
  "activityLog": {
    "id": "uuid",
    "childId": "uuid",
    "caregiverId": "uuid",
    "activityType": "meal",
    "notes": "Ate all vegetables today. Good appetite.",
    "photoUrl": "uuid-or-null",
    "photoApiUrl": "/files/uuid-or-null",
    "activityTime": "2026-01-21T12:30:00.000Z",
    "createdAt": "2026-01-21T12:35:00.000Z",
    "updatedAt": "2026-01-21T12:35:00.000Z",
    "child": {
      "id": "uuid",
      "fullName": "Jane Doe",
      "photoUrl": "uuid-or-null",
      "photoApiUrl": "/files/uuid-or-null"
    }
  }
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | Validation error - missing or invalid fields |
| 401 | Unauthorized |
| 403 | Access denied - Caregiver role required or child not assigned |
| 404 | Caregiver profile not found |
| 500 | Server error |

---

### GET `/activity-logs`

Get activity logs created by the caregiver with optional filters and pagination.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Access:** Caregiver role only

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| childId | uuid | No | Filter by child ID |
| activityType | string | No | Filter by activity type |
| startDate | ISO datetime | No | Filter logs from this date |
| endDate | ISO datetime | No | Filter logs until this date |
| page | integer | No | Page number (default: 1) |
| limit | integer | No | Items per page (default: 20) |

**Example Request:**

```
GET /activity-logs?childId=uuid&activityType=meal&page=1&limit=10
```

**Success Response (200):**

```json
{
  "message": "Activity logs retrieved successfully",
  "activityLogs": [
    {
      "id": "uuid",
      "childId": "uuid",
      "caregiverId": "uuid",
      "activityType": "meal",
      "notes": "Ate all vegetables today.",
      "photoUrl": "uuid-or-null",
      "photoApiUrl": "/files/uuid-or-null",
      "activityTime": "2026-01-21T12:30:00.000Z",
      "createdAt": "2026-01-21T12:35:00.000Z",
      "updatedAt": "2026-01-21T12:35:00.000Z",
      "child": {
        "id": "uuid",
        "fullName": "Jane Doe",
        "photoUrl": "uuid-or-null",
        "photoApiUrl": "/files/uuid-or-null"
      }
    }
  ],
  "pagination": {
    "total": 50,
    "page": 1,
    "limit": 10,
    "totalPages": 5
  }
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Unauthorized |
| 403 | Access denied - Caregiver role required |
| 404 | Caregiver profile not found |
| 500 | Server error |

---

### GET `/activity-logs/:id`

Get a single activity log by ID.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Access:** Caregiver role only (only logs created by the caregiver)

**URL Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| id | uuid | Activity log ID |

**Success Response (200):**

```json
{
  "message": "Activity log retrieved successfully",
  "activityLog": {
    "id": "uuid",
    "childId": "uuid",
    "caregiverId": "uuid",
    "activityType": "nap",
    "notes": "Slept for 2 hours. Woke up happy.",
    "photoUrl": "uuid-or-null",
    "photoApiUrl": "/files/uuid-or-null",
    "activityTime": "2026-01-21T14:00:00.000Z",
    "createdAt": "2026-01-21T14:05:00.000Z",
    "updatedAt": "2026-01-21T14:05:00.000Z",
    "child": {
      "id": "uuid",
      "fullName": "Jane Doe",
      "dob": "2020-05-15",
      "gender": "Female",
      "gradeClass": "Kindergarten",
      "photoUrl": "uuid-or-null",
      "photoApiUrl": "/files/uuid-or-null"
    }
  }
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Unauthorized |
| 403 | Access denied - Caregiver role required |
| 404 | Activity log not found |
| 500 | Server error |

---

### PUT `/activity-logs/:id`

Update an existing activity log.

**Headers:**

```
Authorization: Bearer <access_token>
Content-Type: multipart/form-data
```

**Access:** Caregiver role only (only logs created by the caregiver)

**URL Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| id | uuid | Activity log ID |

**Request Body (multipart/form-data):**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| activityType | string | No | One of: attendance, meal, nap, play, learning, hygiene, incident |
| notes | string | No | Updated observations or notes |
| activityTime | ISO datetime | No | Updated time of activity |
| photo | file | No | New photo (replaces existing) |

**Success Response (200):**

```json
{
  "message": "Activity log updated successfully",
  "activityLog": {
    "id": "uuid",
    "childId": "uuid",
    "caregiverId": "uuid",
    "activityType": "meal",
    "notes": "Updated notes here.",
    "photoUrl": "uuid-or-null",
    "photoApiUrl": "/files/uuid-or-null",
    "activityTime": "2026-01-21T12:30:00.000Z",
    "createdAt": "2026-01-21T12:35:00.000Z",
    "updatedAt": "2026-01-21T13:00:00.000Z",
    "child": {
      "id": "uuid",
      "fullName": "Jane Doe",
      "photoUrl": "uuid-or-null",
      "photoApiUrl": "/files/uuid-or-null"
    }
  }
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | Validation error |
| 401 | Unauthorized |
| 403 | Access denied - Caregiver role required |
| 404 | Activity log not found |
| 500 | Server error |

---

### DELETE `/activity-logs/:id`

Delete an activity log.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Access:** Caregiver role only (only logs created by the caregiver)

**URL Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| id | uuid | Activity log ID |

**Success Response (204):**

No content.

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Unauthorized |
| 403 | Access denied - Caregiver role required |
| 404 | Activity log not found |
| 500 | Server error |

---

### GET `/activity-logs/parent/child/:childId`

Get activity logs for a specific child belonging to the authenticated parent. Returns all activity logs with caregiver info for each log entry.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Access:** Parent only

**URL Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| childId | uuid | Yes | ID of the child |

**Query Parameters:**

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| activityType | string | - | Filter by type: `attendance`, `meal`, `nap`, `play`, `learning`, `hygiene`, `incident` |
| startDate | ISO date | - | Filter logs from this date |
| endDate | ISO date | - | Filter logs until this date |
| page | integer | 1 | Page number |
| limit | integer | 20 | Items per page |

**Success Response (200):**

```json
{
  "message": "Child activity logs retrieved successfully",
  "child": {
    "id": "uuid",
    "fullName": "Child Name"
  },
  "activityLogs": [
    {
      "id": "uuid",
      "childId": "uuid",
      "caregiverId": "uuid",
      "activityType": "meal",
      "notes": "Had lunch - ate well",
      "photoUrl": "uuid or null",
      "photoApiUrl": "/files/uuid or null",
      "activityTime": "2026-02-11T12:30:00.000Z",
      "child": {
        "id": "uuid",
        "fullName": "Child Name",
        "photoUrl": "uuid or null",
        "photoApiUrl": "/files/uuid or null"
      },
      "caregiver": {
        "id": "uuid",
        "userId": "uuid",
        "user": {
          "firstName": "Jane",
          "lastName": "Doe",
          "profilePhotoUrl": "uuid or null",
          "profilePhotoApiUrl": "/files/uuid or null"
        }
      },
      "createdAt": "2026-02-11T12:30:00.000Z",
      "updatedAt": "2026-02-11T12:30:00.000Z"
    }
  ],
  "pagination": {
    "total": 25,
    "page": 1,
    "limit": 20,
    "totalPages": 2
  }
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Unauthorized |
| 403 | Access denied - Parent role required |
| 404 | Child not found or does not belong to parent |
| 500 | Server error |

---

## Activity Log Database Schema

### activity_logs Table

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| childId | UUID | Foreign key to children table |
| caregiverId | UUID | Foreign key to caregiver_profiles table |
| activityType | ENUM | attendance, meal, nap, play, learning, hygiene, incident |
| notes | TEXT | Optional observations |
| photoUrl | UUID | Optional reference to secure_files table |
| activityTime | TIMESTAMP | When the activity occurred |
| createdAt | TIMESTAMP | Record creation time |
| updatedAt | TIMESTAMP | Record update time |

### child_caregiver_assignments Table

This table is used by admins to assign children to caregivers:

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| childId | UUID | Foreign key to children table |
| caregiverId | UUID | Foreign key to caregiver_profiles table |
| assignedBy | UUID | Admin user who made the assignment |
| startDate | DATE | Assignment start date |
| endDate | DATE | Assignment end date (null = ongoing) |
| isActive | BOOLEAN | Whether assignment is active |
| notes | TEXT | Optional notes |
| createdAt | TIMESTAMP | Record creation time |
| updatedAt | TIMESTAMP | Record update time |

---

## Daily Attendance

Caregivers can mark daily attendance for children assigned to them. Parents can view their children's attendance history.

---

### GET `/attendance/statuses`

Get available attendance status options for dropdown.

**Authentication:** Required (Any authenticated user)

**Response:**

```json
{
  "message": "Attendance statuses retrieved successfully",
  "statuses": [
    { "value": "present", "label": "Present", "description": "Child is present for the day" },
    { "value": "absent", "label": "Absent", "description": "Child is absent for the day" },
    { "value": "late", "label": "Late", "description": "Child arrived late" },
    { "value": "excused", "label": "Excused", "description": "Child has an excused absence" },
    { "value": "half-day", "label": "Half Day", "description": "Child attended for half day" }
  ]
}
```

---

### GET `/attendance/date/:date`

Get attendance records for all assigned children on a specific date. Shows which children have attendance marked and which are pending.

**Authentication:** Required (Caregiver only)

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| date | string | Date in YYYY-MM-DD format |

**Response:**

```json
{
  "message": "Attendance retrieved successfully",
  "date": "2026-02-12",
  "summary": {
    "total": 5,
    "marked": 4,
    "unmarked": 1,
    "present": 3,
    "absent": 0,
    "late": 1,
    "excused": 0,
    "halfDay": 0
  },
  "children": [
    {
      "childId": "uuid",
      "fullName": "Emma Johnson",
      "dob": "2020-05-15",
      "gender": "Female",
      "gradeClass": "Pre-K",
      "photoUrl": "uuid",
      "photoApiUrl": "/files/uuid",
      "attendance": {
        "id": "uuid",
        "status": "present",
        "checkInTime": "08:30:00",
        "checkOutTime": null,
        "notes": "Arrived on time",
        "markedAt": "2026-02-12T08:30:00.000Z"
      },
      "isMarked": true
    },
    {
      "childId": "uuid",
      "fullName": "Liam Smith",
      "dob": "2021-03-20",
      "gender": "Male",
      "gradeClass": "Toddler",
      "photoUrl": null,
      "photoApiUrl": null,
      "attendance": null,
      "isMarked": false
    }
  ]
}
```

---

### POST `/attendance`

Mark attendance for a single child on a specific date.

**Authentication:** Required (Caregiver only)

**Request Body:**

```json
{
  "childId": "uuid",
  "date": "2026-02-12",
  "status": "present",
  "checkInTime": "08:30",
  "checkOutTime": null,
  "notes": "Arrived on time"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| childId | UUID | Yes | ID of the child |
| date | string | Yes | Date in YYYY-MM-DD format |
| status | string | No | present, absent, late, excused, half-day (default: present) |
| checkInTime | string | No | Time in HH:MM or HH:MM:SS format |
| checkOutTime | string | No | Time in HH:MM or HH:MM:SS format |
| notes | string | No | Additional notes (max 1000 chars) |

**Response (201 Created):**

```json
{
  "message": "Attendance marked successfully",
  "attendance": {
    "id": "uuid",
    "childId": "uuid",
    "caregiverId": "uuid",
    "date": "2026-02-12",
    "status": "present",
    "checkInTime": "08:30:00",
    "checkOutTime": null,
    "notes": "Arrived on time",
    "createdAt": "2026-02-12T08:30:00.000Z",
    "updatedAt": "2026-02-12T08:30:00.000Z",
    "child": {
      "id": "uuid",
      "fullName": "Emma Johnson",
      "dob": "2020-05-15",
      "gender": "Female",
      "gradeClass": "Pre-K",
      "photoUrl": "uuid"
    },
    "caregiver": {
      "id": "uuid",
      "user": {
        "id": "uuid",
        "firstName": "Sarah",
        "lastName": "Williams"
      }
    }
  }
}
```

**Error Responses:**

- `403 Forbidden` - Child not assigned to caregiver
- `409 Conflict` - Attendance already marked for this child on this date

---

### POST `/attendance/bulk`

Mark attendance for multiple children at once on the same date.

**Authentication:** Required (Caregiver only)

**Request Body:**

```json
{
  "date": "2026-02-12",
  "attendanceRecords": [
    {
      "childId": "uuid1",
      "status": "present",
      "checkInTime": "08:30",
      "notes": "On time"
    },
    {
      "childId": "uuid2",
      "status": "late",
      "checkInTime": "09:15",
      "notes": "Traffic delay"
    },
    {
      "childId": "uuid3",
      "status": "absent",
      "notes": "Parent called - sick"
    }
  ]
}
```

**Response (201 Created):**

```json
{
  "message": "Bulk attendance marked successfully",
  "created": 3,
  "skipped": 0,
  "skippedChildIds": []
}
```

**Note:** If attendance already exists for some children on that date, those records are skipped (not updated). Use PUT to update existing records.

---

### PUT `/attendance/:id`

Update an existing attendance record.

**Authentication:** Required (Caregiver only)

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| id | UUID | Attendance record ID |

**Request Body:**

```json
{
  "status": "present",
  "checkInTime": "08:30",
  "checkOutTime": "17:00",
  "notes": "Updated notes"
}
```

All fields are optional. Only provided fields will be updated.

**Response:**

```json
{
  "message": "Attendance updated successfully",
  "attendance": {
    "id": "uuid",
    "childId": "uuid",
    "caregiverId": "uuid",
    "date": "2026-02-12",
    "status": "present",
    "checkInTime": "08:30:00",
    "checkOutTime": "17:00:00",
    "notes": "Updated notes",
    "createdAt": "2026-02-12T08:30:00.000Z",
    "updatedAt": "2026-02-12T17:00:00.000Z",
    "child": { ... },
    "caregiver": { ... }
  }
}
```

---

### DELETE `/attendance/:id`

Delete an attendance record.

**Authentication:** Required (Caregiver only)

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| id | UUID | Attendance record ID |

**Response:**

```json
{
  "message": "Attendance record deleted successfully"
}
```

---

### GET `/attendance/child/:childId`

Get attendance history for a specific child.

**Authentication:** Required (Caregiver who has the child assigned, or Parent who owns the child)

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| childId | UUID | Child ID |

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| startDate | string | Filter from date (YYYY-MM-DD) |
| endDate | string | Filter to date (YYYY-MM-DD) |
| page | number | Page number (default: 1) |
| limit | number | Records per page (default: 30) |

**Response:**

```json
{
  "message": "Attendance history retrieved successfully",
  "childId": "uuid",
  "count": 25,
  "page": 1,
  "totalPages": 1,
  "summary": {
    "total": 25,
    "present": 20,
    "absent": 2,
    "late": 2,
    "excused": 1,
    "halfDay": 0
  },
  "attendance": [
    {
      "id": "uuid",
      "childId": "uuid",
      "caregiverId": "uuid",
      "date": "2026-02-12",
      "status": "present",
      "checkInTime": "08:30:00",
      "checkOutTime": "17:00:00",
      "notes": null,
      "createdAt": "2026-02-12T08:30:00.000Z",
      "updatedAt": "2026-02-12T17:00:00.000Z",
      "child": {
        "id": "uuid",
        "fullName": "Emma Johnson",
        "photoUrl": "uuid"
      },
      "caregiver": {
        "id": "uuid",
        "user": {
          "id": "uuid",
          "firstName": "Sarah",
          "lastName": "Williams"
        }
      }
    }
  ]
}
```

---

### GET `/attendance/report`

Get attendance report across all children and caregivers. (Admin only)

**Authentication:** Required (Admin only)

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| startDate | string | Filter from date (YYYY-MM-DD) |
| endDate | string | Filter to date (YYYY-MM-DD) |
| caregiverId | UUID | Filter by caregiver |
| childId | UUID | Filter by child |
| page | number | Page number (default: 1) |
| limit | number | Records per page (default: 50) |

**Response:**

```json
{
  "message": "Attendance report retrieved successfully",
  "count": 150,
  "page": 1,
  "totalPages": 3,
  "summary": {
    "total": 150,
    "present": 130,
    "absent": 10,
    "late": 5,
    "excused": 3,
    "halfDay": 2
  },
  "attendance": [
    {
      "id": "uuid",
      "childId": "uuid",
      "caregiverId": "uuid",
      "date": "2026-02-12",
      "status": "present",
      "checkInTime": "08:30:00",
      "checkOutTime": "17:00:00",
      "notes": null,
      "child": {
        "id": "uuid",
        "fullName": "Emma Johnson",
        "dob": "2020-05-15",
        "gender": "Female",
        "gradeClass": "Pre-K",
        "parent": {
          "user": {
            "id": "uuid",
            "firstName": "John",
            "lastName": "Johnson",
            "email": "john@example.com",
            "phoneNumber": "+1234567890"
          }
        }
      },
      "caregiver": {
        "id": "uuid",
        "user": {
          "id": "uuid",
          "firstName": "Sarah",
          "lastName": "Williams",
          "email": "sarah@example.com"
        }
      }
    }
  ]
}
```

---

## Attendance Database Schema

### attendance Table

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| childId | UUID | Foreign key to children table |
| caregiverId | UUID | Foreign key to caregiver_profiles table |
| date | DATE | Date of attendance |
| status | ENUM | present, absent, late, excused, half-day |
| checkInTime | TIME | Time when child checked in |
| checkOutTime | TIME | Time when child checked out |
| notes | TEXT | Additional notes |
| createdAt | TIMESTAMP | Record creation time |
| updatedAt | TIMESTAMP | Record update time |

**Indexes:**
- `idx_attendance_child_id` - Fast lookup by child
- `idx_attendance_caregiver_id` - Fast lookup by caregiver
- `idx_attendance_date` - Fast lookup by date
- `idx_attendance_child_date` - Composite index for child + date queries
- `unique_child_date_attendance` - Ensures one attendance record per child per date

---

## Child-Caregiver Assignments (Admin)

Admin-only endpoints for managing child-caregiver assignments. These endpoints allow administrators to assign children to caregivers for care.

> **Note:** All endpoints in this section require Admin role.

---

### Get All Assignments

#### GET `/assignments`

Retrieve all child-caregiver assignments with optional filtering and pagination.

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| isActive | boolean | No | Filter by active status |
| childId | UUID | No | Filter by child ID |
| caregiverId | UUID | No | Filter by caregiver ID |
| page | integer | No | Page number (default: 1) |
| limit | integer | No | Items per page (default: 20) |

**Success Response (200):**

```json
{
  "message": "Assignments retrieved successfully",
  "count": 50,
  "page": 1,
  "totalPages": 3,
  "assignments": [
    {
      "id": "uuid",
      "childId": "uuid",
      "caregiverId": "uuid",
      "assignedBy": "uuid",
      "startDate": "2026-01-01",
      "endDate": null,
      "isActive": true,
      "notes": "Primary caregiver",
      "createdAt": "2026-01-01T10:00:00.000Z",
      "updatedAt": "2026-01-01T10:00:00.000Z",
      "child": {
        "id": "uuid",
        "fullName": "Jane Doe",
        "dob": "2020-05-15",
        "gender": "Female",
        "parent": {
          "user": {
            "id": "uuid",
            "firstName": "John",
            "lastName": "Doe",
            "email": "john@example.com",
            "phoneNumber": "+1234567890"
          }
        }
      },
      "caregiver": {
        "id": "uuid",
        "user": {
          "id": "uuid",
          "firstName": "Sarah",
          "lastName": "Smith",
          "email": "sarah@example.com",
          "phoneNumber": "+0987654321"
        }
      },
      "assignedByUser": {
        "id": "uuid",
        "firstName": "Admin",
        "lastName": "User",
        "email": "admin@example.com"
      }
    }
  ]
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Unauthorized - Invalid or missing token |
| 403 | Forbidden - Admin role required |

---

### Get Assignment by ID

#### GET `/assignments/:id`

Retrieve a specific assignment by its ID.

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | UUID | Yes | Assignment ID |

**Success Response (200):**

```json
{
  "message": "Assignment retrieved successfully",
  "assignment": {
    "id": "uuid",
    "childId": "uuid",
    "caregiverId": "uuid",
    "assignedBy": "uuid",
    "startDate": "2026-01-01",
    "endDate": null,
    "isActive": true,
    "notes": "Primary caregiver",
    "child": {
      "id": "uuid",
      "fullName": "Jane Doe",
      "dob": "2020-05-15",
      "gender": "Female",
      "gradeClass": "Kindergarten",
      "allergies": "Peanuts",
      "medicalConditions": "None",
      "specialCareInstructions": "Needs afternoon nap"
    },
    "caregiver": {
      "id": "uuid",
      "user": {
        "id": "uuid",
        "firstName": "Sarah",
        "lastName": "Smith",
        "email": "sarah@example.com",
        "phoneNumber": "+0987654321"
      }
    },
    "assignedByUser": {
      "id": "uuid",
      "firstName": "Admin",
      "lastName": "User",
      "email": "admin@example.com"
    }
  }
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Unauthorized |
| 403 | Forbidden - Admin role required |
| 404 | Assignment not found |

---

### Create Assignment

#### POST `/assignments`

Create a new child-caregiver assignment.

**Request Body:**

```json
{
  "childId": "uuid",
  "caregiverId": "uuid",
  "startDate": "2026-01-15",
  "endDate": null,
  "notes": "Primary caregiver for mornings"
}
```

**Validation Rules:**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| childId | UUID | Yes | Valid child ID |
| caregiverId | UUID | Yes | Valid caregiver ID |
| startDate | date | No | ISO date format (default: today) |
| endDate | date | No | ISO date format (null = ongoing) |
| notes | string | No | Max 1000 characters |

**Success Response (201):**

```json
{
  "message": "Assignment created successfully",
  "assignment": {
    "id": "uuid",
    "childId": "uuid",
    "caregiverId": "uuid",
    "assignedBy": "uuid",
    "startDate": "2026-01-15",
    "endDate": null,
    "isActive": true,
    "notes": "Primary caregiver for mornings",
    "child": { ... },
    "caregiver": { ... },
    "assignedByUser": { ... }
  }
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | Validation error |
| 401 | Unauthorized |
| 403 | Forbidden - Admin role required |
| 404 | Child or caregiver not found |
| 409 | Active assignment already exists for this child-caregiver pair |

---

### Update Assignment

#### PUT `/assignments/:id`

Update an existing assignment.

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | UUID | Yes | Assignment ID |

**Request Body:**

```json
{
  "startDate": "2026-01-20",
  "endDate": "2026-06-30",
  "notes": "Updated notes",
  "isActive": true
}
```

**Validation Rules:**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| startDate | date | No | ISO date format |
| endDate | date | No | ISO date format |
| notes | string | No | Max 1000 characters |
| isActive | boolean | No | Activate/deactivate assignment |

**Success Response (200):**

```json
{
  "message": "Assignment updated successfully",
  "assignment": {
    "id": "uuid",
    "childId": "uuid",
    "caregiverId": "uuid",
    "startDate": "2026-01-20",
    "endDate": "2026-06-30",
    "isActive": true,
    "notes": "Updated notes",
    "child": { ... },
    "caregiver": { ... },
    "assignedByUser": { ... }
  }
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | Validation error |
| 401 | Unauthorized |
| 403 | Forbidden - Admin role required |
| 404 | Assignment not found |
| 409 | Cannot reactivate - conflict with existing active assignment |

---

### Deactivate Assignment

#### DELETE `/assignments/:id`

Deactivate an assignment (soft delete). Sets `isActive` to false and `endDate` to the current date.

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | UUID | Yes | Assignment ID |

**Success Response (200):**

```json
{
  "message": "Assignment deactivated successfully",
  "assignment": {
    "id": "uuid",
    "childId": "uuid",
    "caregiverId": "uuid",
    "isActive": false,
    "endDate": "2026-01-23"
  }
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | Assignment is already inactive |
| 401 | Unauthorized |
| 403 | Forbidden - Admin role required |
| 404 | Assignment not found |

---

### Get Assignments by Child

#### GET `/assignments/child/:childId`

Retrieve all assignments for a specific child.

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| childId | UUID | Yes | Child ID |

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| isActive | boolean | No | Filter by active status |

**Success Response (200):**

```json
{
  "message": "Child assignments retrieved successfully",
  "childId": "uuid",
  "count": 2,
  "assignments": [
    {
      "id": "uuid",
      "caregiverId": "uuid",
      "startDate": "2026-01-01",
      "endDate": null,
      "isActive": true,
      "notes": "Primary caregiver",
      "caregiver": {
        "id": "uuid",
        "user": {
          "id": "uuid",
          "firstName": "Sarah",
          "lastName": "Smith",
          "email": "sarah@example.com",
          "phoneNumber": "+0987654321"
        }
      },
      "assignedByUser": { ... }
    }
  ]
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Unauthorized |
| 403 | Forbidden - Admin role required |
| 404 | Child not found |

---

### Get Assignments by Caregiver

#### GET `/assignments/caregiver/:caregiverId`

Retrieve all assignments for a specific caregiver.

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| caregiverId | UUID | Yes | Caregiver profile ID |

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| isActive | boolean | No | Filter by active status |

**Success Response (200):**

```json
{
  "message": "Caregiver assignments retrieved successfully",
  "caregiverId": "uuid",
  "count": 5,
  "assignments": [
    {
      "id": "uuid",
      "childId": "uuid",
      "startDate": "2026-01-01",
      "endDate": null,
      "isActive": true,
      "notes": "Morning shift",
      "child": {
        "id": "uuid",
        "fullName": "Jane Doe",
        "dob": "2020-05-15",
        "gender": "Female",
        "gradeClass": "Kindergarten",
        "parent": {
          "user": {
            "id": "uuid",
            "firstName": "John",
            "lastName": "Doe",
            "email": "john@example.com",
            "phoneNumber": "+1234567890"
          }
        }
      },
      "assignedByUser": { ... }
    }
  ]
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Unauthorized |
| 403 | Forbidden - Admin role required |
| 404 | Caregiver not found |

---

### Bulk Create Assignments

#### POST `/assignments/bulk`

Assign multiple children to a single caregiver at once.

**Request Body:**

```json
{
  "caregiverId": "uuid",
  "childIds": ["uuid1", "uuid2", "uuid3"],
  "startDate": "2026-01-15",
  "notes": "New group assignment"
}
```

**Validation Rules:**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| caregiverId | UUID | Yes | Valid caregiver ID |
| childIds | array | Yes | Array of valid child UUIDs (min 1) |
| startDate | date | No | ISO date format (default: today) |
| notes | string | No | Max 1000 characters |

**Success Response (201):**

```json
{
  "message": "Bulk assignments created successfully",
  "count": 3,
  "assignments": [
    {
      "id": "uuid",
      "childId": "uuid1",
      "caregiverId": "uuid",
      "startDate": "2026-01-15",
      "isActive": true
    },
    {
      "id": "uuid",
      "childId": "uuid2",
      "caregiverId": "uuid",
      "startDate": "2026-01-15",
      "isActive": true
    },
    {
      "id": "uuid",
      "childId": "uuid3",
      "caregiverId": "uuid",
      "startDate": "2026-01-15",
      "isActive": true
    }
  ]
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | Validation error |
| 401 | Unauthorized |
| 403 | Forbidden - Admin role required |
| 404 | Caregiver or some children not found |
| 409 | Some children already have active assignments with this caregiver |

**409 Conflict Response Example:**

```json
{
  "error": "Some children already have active assignments with this caregiver",
  "existingChildIds": ["uuid2"]
}
```

---

## Admin Panel

The Admin Panel provides comprehensive management capabilities for the entire system. All endpoints in this section require Admin role authentication.

> **Note:** All endpoints in this section require Admin role.

---

### Admin Dashboard

#### GET `/admin/dashboard`

Get comprehensive statistics and overview of the system.

**Success Response (200):**

```json
{
  "message": "Dashboard statistics retrieved successfully",
  "stats": {
    "users": {
      "total": 150,
      "active": 142,
      "parents": 100,
      "caregivers": 45,
      "admins": 5,
      "recentRegistrations": 12
    },
    "children": {
      "total": 180
    },
    "assignments": {
      "active": 175
    },
    "activityLogs": {
      "total": 5000,
      "today": 85,
      "breakdown": [
        { "activityType": "attendance", "count": 1500 },
        { "activityType": "meal", "count": 1200 },
        { "activityType": "nap", "count": 800 },
        { "activityType": "play", "count": 700 },
        { "activityType": "learning", "count": 400 },
        { "activityType": "hygiene", "count": 300 },
        { "activityType": "incident", "count": 100 }
      ]
    },
    "files": {
      "total": 500
    }
  }
}
```

---

### Admin User Management

#### Admin Get All Users

##### GET `/admin/users`

Get all users with optional filtering and pagination.

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| role | string | No | Filter by role (Parent, Caregiver, Admin) |
| isActive | boolean | No | Filter by active status |
| search | string | No | Search by name, email, or phone |
| page | integer | No | Page number (default: 1) |
| limit | integer | No | Items per page (default: 20) |

**Success Response (200):**

```json
{
  "message": "Users retrieved successfully",
  "count": 150,
  "page": 1,
  "totalPages": 8,
  "users": [
    {
      "id": "uuid",
      "firstName": "John",
      "middleName": "Michael",
      "lastName": "Doe",
      "age": 35,
      "address": "123 Main St",
      "phoneNumber": "+1234567890",
      "email": "john@example.com",
      "role": "Parent",
      "isActive": true,
      "profilePhotoUrl": "uuid",
      "createdAt": "2026-01-01T10:00:00.000Z",
      "updatedAt": "2026-01-01T10:00:00.000Z"
    }
  ]
}
```

---

#### Admin Get User by ID

##### GET `/admin/users/:id`

Get a single user with full profile details.

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | UUID | Yes | User ID |

**Success Response (200):**

```json
{
  "message": "User retrieved successfully",
  "user": {
    "id": "uuid",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com",
    "role": "Parent",
    "isActive": true,
    "parentProfile": {
      "id": "uuid",
      "children": [
        {
          "id": "uuid",
          "fullName": "Jane Doe",
          "pickupAuthorizations": [...]
        }
      ]
    },
    "caregiverProfile": null
  }
}
```

---

#### Admin Create User

##### POST `/admin/users`

Create a new user with any role.

**Request Body:**

```json
{
  "firstName": "John",
  "middleName": "Michael",
  "lastName": "Doe",
  "age": 35,
  "address": "123 Main Street",
  "phoneNumber": "+1234567890",
  "email": "john@example.com",
  "password": "SecurePass@123",
  "role": "Parent"
}
```

**Validation Rules:**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| firstName | string | Yes | 1-100 characters |
| middleName | string | No | Max 100 characters |
| lastName | string | Yes | 1-100 characters |
| age | integer | Yes | Minimum 18 |
| address | string | No | - |
| phoneNumber | string | Yes | 6-30 characters |
| email | string | Yes | Valid email |
| password | string | Yes | 8-256 characters |
| role | string | No | Parent, Caregiver, or Admin (default: Parent) |

**Success Response (201):**

```json
{
  "message": "User created successfully",
  "user": {
    "id": "uuid",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com",
    "role": "Parent",
    "isActive": true
  }
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | Validation error |
| 409 | User with email or phone already exists |

---

#### Admin Update User

##### PUT `/admin/users/:id`

Update a user's information including role.

**Request Body:**

```json
{
  "firstName": "John",
  "lastName": "Smith",
  "role": "Caregiver",
  "isActive": true
}
```

**Validation Rules:**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| firstName | string | No | 1-100 characters |
| middleName | string | No | Max 100 characters |
| lastName | string | No | 1-100 characters |
| age | integer | No | Minimum 18 |
| address | string | No | - |
| phoneNumber | string | No | 6-30 characters |
| email | string | No | Valid email |
| role | string | No | Parent, Caregiver, or Admin |
| isActive | boolean | No | Activate/deactivate user |

**Success Response (200):**

```json
{
  "message": "User updated successfully",
  "user": { ... }
}
```

---

#### Admin Reset User Password

##### POST `/admin/users/:id/reset-password`

Reset a user's password.

**Request Body:**

```json
{
  "newPassword": "NewSecurePass@456"
}
```

**Success Response (200):**

```json
{
  "message": "Password reset successfully"
}
```

---

#### Admin Delete User

##### DELETE `/admin/users/:id`

Delete or deactivate a user.

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| permanent | boolean | No | If true, permanently delete. Otherwise soft delete. |

**Success Response (200):**

```json
{
  "message": "User deactivated successfully"
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | Cannot delete your own account |
| 404 | User not found |

---

### Admin Parent Management

#### Admin Get All Parents

##### GET `/admin/parents`

Get all parents with their profiles and children.

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| search | string | No | Search by name or email |
| page | integer | No | Page number (default: 1) |
| limit | integer | No | Items per page (default: 20) |

**Success Response (200):**

```json
{
  "message": "Parents retrieved successfully",
  "count": 100,
  "page": 1,
  "totalPages": 5,
  "parents": [
    {
      "id": "uuid",
      "userId": "uuid",
      "user": {
        "id": "uuid",
        "firstName": "John",
        "lastName": "Doe",
        "email": "john@example.com",
        "phoneNumber": "+1234567890"
      },
      "children": [
        {
          "id": "uuid",
          "fullName": "Jane Doe",
          "dob": "2020-05-15",
          "gender": "Female",
          "pickupAuthorizations": [...]
        }
      ]
    }
  ]
}
```

---

### Admin Caregiver Management

#### Admin Get All Caregivers

##### GET `/admin/caregivers`

Get all caregivers with their profiles, certifications, and assignments.

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| search | string | No | Search by name or email |
| page | integer | No | Page number (default: 1) |
| limit | integer | No | Items per page (default: 20) |

**Success Response (200):**

```json
{
  "message": "Caregivers retrieved successfully",
  "count": 45,
  "page": 1,
  "totalPages": 3,
  "caregivers": [
    {
      "id": "uuid",
      "userId": "uuid",
      "user": {
        "id": "uuid",
        "firstName": "Sarah",
        "lastName": "Smith",
        "email": "sarah@example.com"
      },
      "professionalDetails": {
        "centerName": "Happy Kids Daycare",
        "role": "Lead Caregiver",
        "experience": 5,
        "ageGroupHandled": "2-5",
        "bio": "Experienced childcare professional..."
      },
      "certifications": [...],
      "childAssignments": [
        {
          "id": "uuid",
          "child": { "id": "uuid", "fullName": "Jane Doe" }
        }
      ]
    }
  ]
}
```

---

#### Admin Update Caregiver Professional Details

##### PUT `/admin/caregivers/:id/professional-details`

Update caregiver's professional details.

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | UUID | Yes | Caregiver profile ID |

**Request Body:**

```json
{
  "centerName": "Happy Kids Daycare",
  "role": "Senior Caregiver",
  "experience": 8,
  "ageGroupHandled": "0-5",
  "bio": "Updated professional bio..."
}
```

**Success Response (200):**

```json
{
  "message": "Professional details updated successfully",
  "professionalDetails": { ... }
}
```

---

### Admin Children Management

#### Admin Get All Children

##### GET `/admin/children`

Get all children across all parents.

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| search | string | No | Search by name |
| gender | string | No | Filter by gender (Male, Female, Other) |
| page | integer | No | Page number (default: 1) |
| limit | integer | No | Items per page (default: 20) |

**Success Response (200):**

```json
{
  "message": "Children retrieved successfully",
  "count": 180,
  "page": 1,
  "totalPages": 9,
  "children": [
    {
      "id": "uuid",
      "fullName": "Jane Doe",
      "dob": "2020-05-15",
      "gender": "Female",
      "gradeClass": "Kindergarten",
      "allergies": "Peanuts",
      "medicalConditions": "None",
      "specialCareInstructions": "Needs afternoon nap",
      "parent": {
        "user": {
          "id": "uuid",
          "firstName": "John",
          "lastName": "Doe",
          "email": "john@example.com",
          "phoneNumber": "+1234567890"
        }
      },
      "pickupAuthorizations": [...],
      "caregiverAssignments": [
        {
          "caregiver": {
            "user": { "firstName": "Sarah", "lastName": "Smith" }
          }
        }
      ]
    }
  ]
}
```

---

#### Admin Get Child by ID

##### GET `/admin/children/:id`

Get a single child with full details including recent activity logs.

**Success Response (200):**

```json
{
  "message": "Child retrieved successfully",
  "child": {
    "id": "uuid",
    "fullName": "Jane Doe",
    "dob": "2020-05-15",
    "gender": "Female",
    "parent": { ... },
    "pickupAuthorizations": [...],
    "caregiverAssignments": [...],
    "activityLogs": [
      {
        "id": "uuid",
        "activityType": "attendance",
        "notes": "Arrived at 8:00 AM",
        "activityTime": "2026-01-23T08:00:00.000Z"
      }
    ]
  }
}
```

---

#### Admin Update Child

##### PUT `/admin/children/:id`

Update a child's information.

**Request Body:**

```json
{
  "fullName": "Jane Marie Doe",
  "gradeClass": "1st Grade",
  "allergies": "Peanuts, Dairy",
  "specialCareInstructions": "Updated care instructions"
}
```

**Success Response (200):**

```json
{
  "message": "Child updated successfully",
  "child": { ... }
}
```

---

#### Admin Delete Child

##### DELETE `/admin/children/:id`

Permanently delete a child record.

**Success Response (200):**

```json
{
  "message": "Child deleted successfully"
}
```

---

### Admin Activity Logs Management

#### Admin Get All Activity Logs

##### GET `/admin/activity-logs`

Get all activity logs with filtering options.

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| childId | UUID | No | Filter by child |
| caregiverId | UUID | No | Filter by caregiver |
| activityType | string | No | Filter by type (attendance, meal, nap, play, learning, hygiene, incident) |
| startDate | date | No | Filter by start date |
| endDate | date | No | Filter by end date |
| page | integer | No | Page number (default: 1) |
| limit | integer | No | Items per page (default: 50) |

**Success Response (200):**

```json
{
  "message": "Activity logs retrieved successfully",
  "count": 5000,
  "page": 1,
  "totalPages": 100,
  "activityLogs": [
    {
      "id": "uuid",
      "activityType": "attendance",
      "notes": "Arrived on time",
      "activityTime": "2026-01-23T08:00:00.000Z",
      "child": {
        "id": "uuid",
        "fullName": "Jane Doe",
        "parent": {
          "user": { "firstName": "John", "lastName": "Doe" }
        }
      },
      "caregiver": {
        "user": { "firstName": "Sarah", "lastName": "Smith" }
      }
    }
  ]
}
```

---

#### Admin Delete Activity Log

##### DELETE `/admin/activity-logs/:id`

Delete an activity log.

**Success Response (200):**

```json
{
  "message": "Activity log deleted successfully"
}
```

---

### Admin File Management

#### Admin Get All Files

##### GET `/admin/files`

Get all uploaded files with filtering.

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| fileCategory | string | No | Filter by category (idProofs, certifications, profilePhotos, childPhotos, general) |
| uploadedBy | UUID | No | Filter by uploader |
| isActive | boolean | No | Filter by active status |
| page | integer | No | Page number (default: 1) |
| limit | integer | No | Items per page (default: 50) |

**Success Response (200):**

```json
{
  "message": "Files retrieved successfully",
  "count": 500,
  "page": 1,
  "totalPages": 10,
  "files": [
    {
      "id": "uuid",
      "originalName": "photo.jpg",
      "storedName": "abc123_photo.jpg",
      "fileCategory": "profilePhotos",
      "mimeType": "image/jpeg",
      "fileSize": 1024000,
      "accessLevel": "owner",
      "isActive": true,
      "uploader": {
        "id": "uuid",
        "firstName": "John",
        "lastName": "Doe",
        "email": "john@example.com"
      },
      "createdAt": "2026-01-01T10:00:00.000Z"
    }
  ]
}
```

---

#### Admin Delete File

##### DELETE `/admin/files/:id`

Delete a file (soft or permanent).

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| permanent | boolean | No | If true, permanently delete. Otherwise soft delete. |

**Success Response (200):**

```json
{
  "message": "File deleted successfully"
}
```

---

### Admin Certification Verification

Admins can verify, reject, or revoke verification badges for caregiver certifications. When a caregiver uploads a certificate, it starts with a `pending` status. Admins can then review and verify it, assigning a badge type (gold, silver, or standard).

#### Certification Verification Status Flow

```
pending → verified (with badge)
        → rejected
verified → pending (badge revoked)
```

#### Badge Types

| Badge Type | Description |
|------------|-------------|
| gold | Highest level certification - premium verified |
| silver | Mid-level certification - advanced verified |
| standard | Basic verified certification |

---

#### Admin Get Certification Stats

##### GET `/admin/certifications/stats`

Get statistics about certification verifications.

**Success Response (200):**

```json
{
  "message": "Certification statistics retrieved successfully",
  "stats": {
    "total": 150,
    "pending": 25,
    "verified": 100,
    "rejected": 25,
    "recentVerifications": 10,
    "badgeBreakdown": [
      { "badgeType": "gold", "count": 20 },
      { "badgeType": "silver", "count": 35 },
      { "badgeType": "standard", "count": 45 }
    ]
  }
}
```

---

#### Admin Get All Certifications

##### GET `/admin/certifications`

Get all certifications with optional filtering.

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| status | string | No | Filter by status: `all`, `pending`, `verified`, `rejected` (default: `all`) |
| caregiverId | UUID | No | Filter by caregiver profile ID |
| page | integer | No | Page number (default: 1) |
| limit | integer | No | Items per page (default: 20) |

**Success Response (200):**

```json
{
  "message": "Certifications retrieved successfully",
  "count": 50,
  "page": 1,
  "totalPages": 3,
  "certifications": [
    {
      "id": "uuid",
      "caregiverId": "uuid",
      "certificateName": "First Aid Certification",
      "certificateUrl": "/secure/certifications/abc123.pdf",
      "uploadedAt": "2026-01-15T10:00:00.000Z",
      "isVerified": false,
      "verificationStatus": "pending",
      "verifiedAt": null,
      "verifiedBy": null,
      "verificationNotes": null,
      "badgeType": null,
      "caregiver": {
        "id": "uuid",
        "user": {
          "id": "uuid",
          "firstName": "Jane",
          "lastName": "Doe",
          "email": "jane@example.com",
          "phoneNumber": "+1234567890"
        }
      }
    }
  ]
}
```

---

#### Admin Get Certification by ID

##### GET `/admin/certifications/:id`

Get a single certification with full details.

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | UUID | Yes | Certification ID |

**Success Response (200):**

```json
{
  "message": "Certification retrieved successfully",
  "certification": {
    "id": "uuid",
    "caregiverId": "uuid",
    "certificateName": "CPR Certification",
    "certificateUrl": "/secure/certifications/abc123.pdf",
    "uploadedAt": "2026-01-15T10:00:00.000Z",
    "isVerified": true,
    "verificationStatus": "verified",
    "verifiedAt": "2026-01-20T14:30:00.000Z",
    "verifiedBy": "admin-uuid",
    "verificationNotes": "Valid certification from accredited provider",
    "badgeType": "gold",
    "caregiver": {
      "id": "uuid",
      "user": {
        "id": "uuid",
        "firstName": "Jane",
        "lastName": "Doe",
        "email": "jane@example.com"
      },
      "professionalDetails": {
        "centerName": "Happy Kids Daycare",
        "role": "Senior Caregiver",
        "experience": 5
      }
    }
  },
  "verifier": {
    "id": "admin-uuid",
    "firstName": "Admin",
    "lastName": "User",
    "email": "admin@example.com"
  }
}
```

**Error Response (404):**

```json
{
  "error": "Certification not found"
}
```

---

#### Admin Verify Certification

##### PUT `/admin/certifications/:id/verify`

Verify a certification and assign a verification badge.

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | UUID | Yes | Certification ID |

**Request Body:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| badgeType | string | No | Badge type: `gold`, `silver`, `standard` (default: `standard`) |
| notes | string | No | Optional verification notes |

**Example Request:**

```json
{
  "badgeType": "gold",
  "notes": "Verified with issuing authority - valid until 2028"
}
```

**Success Response (200):**

```json
{
  "message": "Certification verified successfully",
  "certification": {
    "id": "uuid",
    "caregiverId": "uuid",
    "certificateName": "First Aid Certification",
    "certificateUrl": "/secure/certifications/abc123.pdf",
    "isVerified": true,
    "verificationStatus": "verified",
    "verifiedAt": "2026-02-06T10:30:00.000Z",
    "verifiedBy": "admin-uuid",
    "verificationNotes": "Verified with issuing authority - valid until 2028",
    "badgeType": "gold"
  }
}
```

**Error Response (404):**

```json
{
  "error": "Certification not found"
}
```

---

#### Admin Reject Certification

##### PUT `/admin/certifications/:id/reject`

Reject a certification. Notes are required to explain the rejection reason.

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | UUID | Yes | Certification ID |

**Request Body:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| notes | string | Yes | Reason for rejection (required) |

**Example Request:**

```json
{
  "notes": "Certificate appears to be expired. Please upload a current certification."
}
```

**Success Response (200):**

```json
{
  "message": "Certification rejected",
  "certification": {
    "id": "uuid",
    "caregiverId": "uuid",
    "isVerified": false,
    "verificationStatus": "rejected",
    "verifiedAt": "2026-02-06T10:30:00.000Z",
    "verifiedBy": "admin-uuid",
    "verificationNotes": "Certificate appears to be expired. Please upload a current certification.",
    "badgeType": null
  }
}
```

**Error Response (400):**

```json
{
  "error": "Rejection notes are required"
}
```

**Error Response (404):**

```json
{
  "error": "Certification not found"
}
```

---

#### Admin Revoke Certification Badge

##### PUT `/admin/certifications/:id/revoke`

Revoke a previously verified certification badge. The certification status will be reset to `pending`.

**Path Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | UUID | Yes | Certification ID |

**Request Body:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| notes | string | No | Optional reason for revoking the badge |

**Example Request:**

```json
{
  "notes": "Certification has expired and needs to be renewed"
}
```

**Success Response (200):**

```json
{
  "message": "Certification badge revoked successfully",
  "certification": {
    "id": "uuid",
    "caregiverId": "uuid",
    "isVerified": false,
    "verificationStatus": "pending",
    "verifiedAt": null,
    "verifiedBy": null,
    "verificationNotes": "Certification has expired and needs to be renewed",
    "badgeType": null
  }
}
```

**Error Response (400):**

```json
{
  "error": "Certification is not currently verified"
}
```

**Error Response (404):**

```json
{
  "error": "Certification not found"
}
```

---

### Admin Attendance Management

Admin endpoints to view and manage attendance records for all children across the system.

---

#### Admin Get Attendance Stats

##### GET `/admin/attendance/stats`

Get attendance statistics including today's attendance overview and overall stats.

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| startDate | string | No | Filter stats from date (YYYY-MM-DD) |
| endDate | string | No | Filter stats to date (YYYY-MM-DD) |

**Success Response (200):**

```json
{
  "message": "Attendance statistics retrieved successfully",
  "stats": {
    "overall": {
      "totalRecords": 1500,
      "present": 1200,
      "absent": 150,
      "late": 100,
      "excused": 30,
      "halfDay": 20,
      "uniqueChildren": 50,
      "attendanceRate": "88.00%"
    },
    "today": {
      "date": "2026-02-12",
      "totalChildren": 50,
      "marked": 45,
      "unmarked": 5,
      "present": 40,
      "absent": 3,
      "late": 2
    }
  }
}
```

---

#### Admin Get Attendance by Date

##### GET `/admin/attendance/date/:date`

Get attendance records for a specific date for all children in the system.

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| date | string | Date in YYYY-MM-DD format |

**Success Response (200):**

```json
{
  "message": "Attendance for date retrieved successfully",
  "date": "2026-02-12",
  "summary": {
    "total": 50,
    "marked": 45,
    "unmarked": 5,
    "present": 40,
    "absent": 3,
    "late": 2,
    "excused": 0,
    "halfDay": 0
  },
  "children": [
    {
      "childId": "uuid",
      "fullName": "Emma Johnson",
      "dob": "2020-05-15",
      "gender": "Female",
      "gradeClass": "Pre-K",
      "photoUrl": "uuid",
      "parent": {
        "user": {
          "id": "uuid",
          "firstName": "John",
          "lastName": "Johnson",
          "email": "john@example.com",
          "phoneNumber": "+1234567890"
        }
      },
      "attendance": {
        "id": "uuid",
        "status": "present",
        "checkInTime": "08:30:00",
        "checkOutTime": "17:00:00",
        "notes": null,
        "markedBy": {
          "id": "uuid",
          "user": {
            "id": "uuid",
            "firstName": "Sarah",
            "lastName": "Williams"
          }
        },
        "markedAt": "2026-02-12T08:30:00.000Z"
      },
      "isMarked": true
    },
    {
      "childId": "uuid",
      "fullName": "Liam Smith",
      "dob": "2021-03-20",
      "gender": "Male",
      "gradeClass": "Toddler",
      "photoUrl": null,
      "parent": {
        "user": {
          "id": "uuid",
          "firstName": "Jane",
          "lastName": "Smith",
          "email": "jane@example.com",
          "phoneNumber": "+1234567891"
        }
      },
      "attendance": null,
      "isMarked": false
    }
  ]
}
```

---

#### Admin Get All Attendance

##### GET `/admin/attendance`

Get all attendance records with filtering and pagination.

**Query Parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| startDate | string | No | Filter from date (YYYY-MM-DD) |
| endDate | string | No | Filter to date (YYYY-MM-DD) |
| caregiverId | UUID | No | Filter by caregiver |
| childId | UUID | No | Filter by child |
| status | string | No | Filter by status (present, absent, late, excused, half-day) |
| page | integer | No | Page number (default: 1) |
| limit | integer | No | Items per page (default: 50) |

**Success Response (200):**

```json
{
  "message": "All attendance records retrieved successfully",
  "count": 1500,
  "page": 1,
  "totalPages": 30,
  "summary": {
    "total": 1500,
    "present": 1200,
    "absent": 150,
    "late": 100,
    "excused": 30,
    "halfDay": 20
  },
  "attendance": [
    {
      "id": "uuid",
      "childId": "uuid",
      "caregiverId": "uuid",
      "date": "2026-02-12",
      "status": "present",
      "checkInTime": "08:30:00",
      "checkOutTime": "17:00:00",
      "notes": null,
      "createdAt": "2026-02-12T08:30:00.000Z",
      "updatedAt": "2026-02-12T17:00:00.000Z",
      "child": {
        "id": "uuid",
        "fullName": "Emma Johnson",
        "dob": "2020-05-15",
        "gender": "Female",
        "gradeClass": "Pre-K",
        "photoUrl": "uuid",
        "parent": {
          "user": {
            "id": "uuid",
            "firstName": "John",
            "lastName": "Johnson",
            "email": "john@example.com",
            "phoneNumber": "+1234567890"
          }
        }
      },
      "caregiver": {
        "id": "uuid",
        "user": {
          "id": "uuid",
          "firstName": "Sarah",
          "lastName": "Williams",
          "email": "sarah@example.com"
        }
      }
    }
  ]
}
```

---

#### Admin Delete Attendance

##### DELETE `/admin/attendance/:id`

Delete an attendance record.

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| id | UUID | Attendance record ID |

**Success Response (200):**

```json
{
  "message": "Attendance record deleted successfully"
}
```

**Error Response (404):**

```json
{
  "error": "Attendance record not found"
}
```

---

### Admin Booking Management

> **Auth:** All admin booking endpoints require `Authorization: Bearer <token>` with an **Admin** role.

---

#### Admin Get Booking Stats

##### GET `/admin/bookings/stats`

Get aggregate booking and payment statistics.

**Success Response (200):**

```json
{
  "message": "Booking statistics retrieved successfully",
  "stats": {
    "totalBookings": 52,
    "activeBookings": 38,
    "cancelledBookings": 4,
    "payments": {
      "pending": 5,
      "uploaded": 8,
      "verified": 30,
      "rejected": 9
    }
  }
}
```

---

#### Admin Get All Bookings

##### GET `/admin/bookings`

Get all bookings with search, filter, and pagination.

**Query Parameters:**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| status | string | – | `active` \| `cancelled` \| `completed` |
| paymentStatus | string | – | `pending` \| `uploaded` \| `verified` \| `rejected` |
| bookingPeriod | string | – | `one_day` \| `weekly` \| `monthly` \| `six_months` |
| childId | UUID | – | Filter by child |
| parentId | UUID | – | Filter by parent profile |
| search | string | – | Search by parent name, email, or phone |
| page | integer | 1 | Page number |
| limit | integer | 20 | Items per page |

**Success Response (200):**

```json
{
  "message": "Bookings retrieved successfully",
  "count": 52,
  "page": 1,
  "totalPages": 3,
  "bookings": [ "... same structure as parent listing ..." ]
}
```

---

#### Admin Get Booking by ID

##### GET `/admin/bookings/:id`

Get a single booking with full details.

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| id | UUID | Booking ID |

**Success Response (200):**

```json
{
  "message": "Booking retrieved successfully",
  "booking": { "... full booking with parent, child and verifier details ..." }
}
```

**Error Response (404):**

```json
{
  "error": "Booking not found"
}
```

---

#### Admin Verify Payment

##### PUT `/admin/bookings/:id/verify-payment`

Verify the payment proof for a booking. Sends a `booking_payment_verified` notification to the parent.

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| id | UUID | Booking ID |

**Request Body (optional):**

```json
{
  "notes": "Verified via bank transfer reference TXN-12345"
}
```

**Success Response (200):**

```json
{
  "message": "Payment verified successfully",
  "booking": {
    "paymentStatus": "verified",
    "paymentVerifiedBy": "admin-uuid",
    "paymentVerifiedAt": "2026-03-11T09:00:00.000Z",
    "paymentNotes": "Verified via bank transfer reference TXN-12345"
  }
}
```

**Error Responses:**

| Status | Response |
|--------|----------|
| 400 | `{ "error": "No payment proof has been uploaded for this booking." }` |
| 400 | `{ "error": "Payment is already verified." }` |
| 404 | `{ "error": "Booking not found" }` |

---

#### Admin Reject Payment

##### PUT `/admin/bookings/:id/reject-payment`

Reject the payment proof. Notes are **required**. Sends a `booking_payment_rejected` notification to the parent.

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| id | UUID | Booking ID |

**Request Body:**

```json
{
  "notes": "The uploaded receipt does not match the expected amount."
}
```

**Success Response (200):**

```json
{
  "message": "Payment rejected",
  "booking": {
    "paymentStatus": "rejected",
    "paymentVerifiedBy": "admin-uuid",
    "paymentVerifiedAt": "2026-03-11T09:30:00.000Z",
    "paymentNotes": "The uploaded receipt does not match the expected amount."
  }
}
```

**Error Responses:**

| Status | Response |
|--------|----------|
| 400 | `{ "error": "No payment proof has been uploaded for this booking." }` |
| 400 | `{ "error": "Rejection notes are required." }` |
| 404 | `{ "error": "Booking not found" }` |

---

#### Admin Delete Booking

##### DELETE `/admin/bookings/:id`

Permanently delete a booking.

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| id | UUID | Booking ID |

**Success Response (200):**

```json
{
  "message": "Booking deleted successfully",
  "deletedId": "uuid"
}
```

**Error Response (404):**

```json
{
  "error": "Booking not found"
}
```

---

## Live Messaging

Real-time messaging between caregivers and parents of the children they are assigned to. A conversation is scoped to a single child-caregiver assignment — one conversation per assignment.

All REST endpoints require authentication via Bearer token. Socket.IO connections authenticate via a token passed in the `auth` handshake.

### REST API Endpoints

#### GET `/messages/conversations`

List all conversations for the logged-in user (parent or caregiver).

**Headers:**

```
Authorization: Bearer <access_token>
```

**Success Response (200):**

```json
{
  "conversations": [
    {
      "id": "uuid",
      "assignmentId": "uuid",
      "parentUserId": "uuid",
      "caregiverUserId": "uuid",
      "isActive": true,
      "lastMessageAt": "2026-02-10T12:00:00.000Z",
      "assignment": {
        "id": "uuid",
        "child": {
          "id": "uuid",
          "fullName": "Jane Doe",
          "photoUrl": "uuid-or-null"
        }
      },
      "parentUser": {
        "id": "uuid",
        "firstName": "John",
        "lastName": "Doe",
        "profilePhotoUrl": "uuid-or-null"
      },
      "caregiverUser": {
        "id": "uuid",
        "firstName": "Alice",
        "lastName": "Smith",
        "profilePhotoUrl": "uuid-or-null"
      }
    }
  ]
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Unauthorized |
| 500 | Server error |

---

#### POST `/messages/conversations`

Create (or return existing) conversation for a given child-caregiver assignment. Either the parent or the assigned caregiver can create the conversation.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Request Body:**

```json
{
  "assignmentId": "uuid"
}
```

**Success Response (201 Created / 200 Existing):**

```json
{
  "conversation": {
    "id": "uuid",
    "assignmentId": "uuid",
    "parentUserId": "uuid",
    "caregiverUserId": "uuid",
    "isActive": true,
    "lastMessageAt": null,
    "assignment": {
      "id": "uuid",
      "child": {
        "id": "uuid",
        "fullName": "Jane Doe",
        "photoUrl": "uuid-or-null"
      }
    },
    "parentUser": {
      "id": "uuid",
      "firstName": "John",
      "lastName": "Doe",
      "profilePhotoUrl": "uuid-or-null"
    },
    "caregiverUser": {
      "id": "uuid",
      "firstName": "Alice",
      "lastName": "Smith",
      "profilePhotoUrl": "uuid-or-null"
    }
  }
}
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | `assignmentId` is required |
| 403 | You are not a participant of this assignment |
| 404 | Active assignment not found |
| 401 | Unauthorized |
| 500 | Server error |

---

#### GET `/messages/conversations/:conversationId`

Fetch paginated messages for a conversation. Messages are returned in reverse chronological order (newest first).

**Headers:**

```
Authorization: Bearer <access_token>
```

**Query Parameters:**

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| page | integer | 1 | Page number |
| limit | integer | 50 | Messages per page (max 100) |

**Success Response (200):**

```json
{
  "messages": [
    {
      "id": "uuid",
      "conversationId": "uuid",
      "senderUserId": "uuid",
      "content": "Check out this photo!",
      "messageType": "image",
      "mediaUrl": "secure-file-uuid",
      "mediaApiUrl": "/files/secure-file-uuid",
      "isRead": false,
      "readAt": null,
      "createdAt": "2026-02-10T12:30:00.000Z",
      "updatedAt": "2026-02-10T12:30:00.000Z",
      "sender": {
        "id": "uuid",
        "firstName": "John",
        "lastName": "Doe",
        "profilePhotoUrl": "uuid-or-null"
      }
    },
    {
      "id": "uuid",
      "conversationId": "uuid",
      "senderUserId": "uuid",
      "content": "Hello! How is Jane doing today?",
      "messageType": "text",
      "mediaUrl": null,
      "mediaApiUrl": null,
      "isRead": false,
      "readAt": null,
      "createdAt": "2026-02-10T12:29:00.000Z",
      "updatedAt": "2026-02-10T12:29:00.000Z",
      "sender": {
        "id": "uuid",
        "firstName": "John",
        "lastName": "Doe",
        "profilePhotoUrl": "uuid-or-null"
      }
    }
  ],
  "pagination": {
    "total": 42,
    "page": 1,
    "limit": 50,
    "totalPages": 1
  }
}
```

> **Note:** `mediaUrl` and `mediaApiUrl` are `null` for text-only messages. Use the `mediaApiUrl` with an authenticated `GET` request to fetch the image (see [Frontend Image Preview Integration](#frontend-image-preview-integration)).
```

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Unauthorized |
| 404 | Conversation not found |
| 500 | Server error |

---

#### POST `/messages/conversations/:conversationId`

Send a message in a conversation (REST fallback — prefer Socket.IO `send_message` event for real-time text delivery). Supports optional photo attachments via `multipart/form-data`.

**Headers:**

```
Authorization: Bearer <access_token>
Content-Type: multipart/form-data   (when sending a photo)
Content-Type: application/json       (text-only messages)
```

**Request Body (multipart/form-data):**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| content | string | No* | Message text |
| messageType | string | No | `"text"` (default), `"image"`, or `"file"` — auto-set to `"image"` when a photo is attached |
| photo | file | No* | Image file (JPEG, PNG, GIF, WEBP — max 5 MB) |

> \* At least one of `content` or `photo` must be provided. You can send both (photo with a caption).

**Text-only example (JSON):**

```json
{
  "content": "Hello! How is Jane doing today?",
  "messageType": "text"
}
```

**Photo example (multipart/form-data):**

```
curl -X POST /messages/conversations/<id> \
  -H "Authorization: Bearer <token>" \
  -F "photo=@/path/to/photo.jpg" \
  -F "content=Check out this photo!"
```

**Success Response (201):**

```json
{
  "message": {
    "id": "uuid",
    "conversationId": "uuid",
    "senderUserId": "uuid",
    "content": "Check out this photo!",
    "messageType": "image",
    "mediaUrl": "secure-file-uuid",
    "mediaApiUrl": "/files/secure-file-uuid",
    "isRead": false,
    "readAt": null,
    "createdAt": "2026-02-10T12:30:00.000Z",
    "sender": {
      "id": "uuid",
      "firstName": "John",
      "lastName": "Doe",
      "profilePhotoUrl": "uuid-or-null"
    }
  }
}
```

| Response Field | Description |
|----------------|-------------|
| mediaUrl | The `SecureFile.id` of the uploaded photo (`null` for text-only messages) |
| mediaApiUrl | Convenience URL to fetch the photo via `GET /files/<id>` (`null` for text-only) |

> **Note:** This endpoint also emits a `new_message` Socket.IO event to all participants in the conversation room.

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | Message content or photo is required / Invalid file type / File too large |
| 401 | Unauthorized |
| 404 | Conversation not found |
| 500 | Server error |

---

#### PUT `/messages/:messageId/read`

Mark a single message as read. Only the receiver (non-sender) can mark a message as read.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Success Response (200):**

```json
{
  "message": {
    "id": "uuid",
    "conversationId": "uuid",
    "senderUserId": "uuid",
    "content": "Hello!",
    "messageType": "text",
    "isRead": true,
    "readAt": "2026-02-10T12:35:00.000Z"
  }
}
```

> **Note:** This endpoint also emits a `message_read` Socket.IO event to the conversation room.

**Error Responses:**

| Status | Description |
|--------|-------------|
| 400 | Cannot mark your own message as read |
| 401 | Unauthorized |
| 403 | Forbidden — not a participant |
| 404 | Message not found |
| 500 | Server error |

---

#### PUT `/messages/conversations/:conversationId/read`

Mark all unread messages in a conversation as read (for the logged-in user). Only messages sent by the *other* participant are marked.

**Headers:**

```
Authorization: Bearer <access_token>
```

**Success Response (200):**

```json
{
  "updatedCount": 5
}
```

> **Note:** This endpoint also emits a `conversation_read` Socket.IO event to the conversation room.

**Error Responses:**

| Status | Description |
|--------|-------------|
| 401 | Unauthorized |
| 404 | Conversation not found |
| 500 | Server error |

---

### Socket.IO Real-Time Events

#### Connection

Connect to the Socket.IO server with a JWT access token:

```javascript
import { io } from "socket.io-client";

const socket = io("http://localhost:8000", {
  auth: {
    token: "<access_token>"
  }
});

socket.on("connect", () => {
  console.log("Connected to messaging");
});

socket.on("connect_error", (err) => {
  console.error("Connection failed:", err.message);
  // err.message will be "Authentication required" or "Invalid or expired token"
});
```

On successful connection the server automatically joins the user into:
- A personal room `user:<userId>` (for cross-conversation notifications)
- All active conversation rooms `conversation:<conversationId>`

---

#### Client → Server Events

##### `join_conversation`

Manually join a specific conversation room (e.g. when opening a chat screen).

```javascript
socket.emit("join_conversation", "<conversationId>");
```

**Server acknowledges with:**

```javascript
socket.on("joined_conversation", ({ conversationId }) => {
  console.log("Joined conversation:", conversationId);
});
```

---

##### `send_message`

Send a message in real time. For photo messages, upload the image first via the REST endpoint `POST /messages/conversations/:conversationId` (multipart), then use the returned `mediaUrl` here — or simply use the REST endpoint for photo messages directly.

**Text message:**

```javascript
socket.emit("send_message", {
  conversationId: "<conversationId>",
  content: "Hello! How is Jane doing today?",
  messageType: "text" // optional, defaults to "text"
});
```

**Photo message (using a pre-uploaded SecureFile ID):**

```javascript
socket.emit("send_message", {
  conversationId: "<conversationId>",
  content: "Look at this!",       // optional caption
  mediaUrl: "<secureFile-uuid>"   // from a prior REST upload
});
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| conversationId | string (UUID) | Yes | Target conversation |
| content | string | No* | Message text / caption |
| messageType | string | No | `"text"` (default), `"image"`, or `"file"` — auto-set to `"image"` when `mediaUrl` is provided |
| mediaUrl | string (UUID) | No* | `SecureFile.id` of a previously uploaded photo |

> \* At least one of `content` or `mediaUrl` must be provided.

---

##### `typing_start`

Notify the other participant that you are typing.

```javascript
socket.emit("typing_start", { conversationId: "<conversationId>" });
```

---

##### `typing_stop`

Notify the other participant that you stopped typing.

```javascript
socket.emit("typing_stop", { conversationId: "<conversationId>" });
```

---

##### `mark_read`

Mark all unread messages in a conversation as read.

```javascript
socket.emit("mark_read", { conversationId: "<conversationId>" });
```

---

#### Server → Client Events

##### `new_message`

Emitted to all participants in the conversation room when a new message is sent.

```javascript
socket.on("new_message", (message) => {
  // message includes full sender info
  if (message.mediaApiUrl) {
    console.log(`${message.sender.firstName} sent a photo`);
  } else {
    console.log(`${message.sender.firstName}: ${message.content}`);
  }
});
```

**Payload:**

```json
{
  "id": "uuid",
  "conversationId": "uuid",
  "senderUserId": "uuid",
  "content": "Look at this!",
  "messageType": "image",
  "mediaUrl": "secure-file-uuid",
  "mediaApiUrl": "/files/secure-file-uuid",
  "isRead": false,
  "readAt": null,
  "createdAt": "2026-02-10T12:30:00.000Z",
  "sender": {
    "id": "uuid",
    "firstName": "John",
    "lastName": "Doe",
    "profilePhotoUrl": "uuid-or-null"
  }
}
```

> `mediaUrl` and `mediaApiUrl` are `null` for text-only messages.
```

---

##### `notification`

Lightweight push sent to the recipient's personal room (`user:<userId>`) for badge counts / push notifications.

```javascript
socket.on("notification", (data) => {
  console.log(`New message from ${data.senderName}: ${data.preview}`);
});
```

**Payload:**

```json
{
  "type": "new_message",
  "conversationId": "uuid",
  "preview": "Hello! How is Jane doi...",
  "senderName": "John Doe",
  "createdAt": "2026-02-10T12:30:00.000Z"
}
```

> For photo-only messages (no text), `preview` will be `"📷 Photo"`.
```

---

##### `typing_start` / `typing_stop`

Forwarded to the other participant in the conversation.

```javascript
socket.on("typing_start", ({ conversationId, userId }) => {
  // show typing indicator
});

socket.on("typing_stop", ({ conversationId, userId }) => {
  // hide typing indicator
});
```

---

##### `message_read`

Emitted when a single message is marked as read.

```javascript
socket.on("message_read", ({ messageId, readAt }) => {
  // update read receipt in UI
});
```

---

##### `conversation_read`

Emitted when all unread messages in a conversation are marked as read.

```javascript
socket.on("conversation_read", ({ conversationId, readBy, count }) => {
  // update all message read states in UI
});
```

---

##### `error_message`

Emitted when a socket operation fails.

```javascript
socket.on("error_message", ({ error }) => {
  console.error("Socket error:", error);
});
```

---

### Messaging Database Schema

#### conversations Table

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| assignmentId | UUID | References `child_caregiver_assignments.id` (unique) |
| parentUserId | UUID | References `users.id` — the parent |
| caregiverUserId | UUID | References `users.id` — the caregiver |
| isActive | BOOLEAN | Whether the conversation is active |
| lastMessageAt | TIMESTAMP | Timestamp of the last message |
| createdAt | TIMESTAMP | Auto-managed |
| updatedAt | TIMESTAMP | Auto-managed |

#### messages Table

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| conversationId | UUID | References `conversations.id` |
| senderUserId | UUID | References `users.id` — who sent the message |
| content | TEXT (nullable) | Message body / caption. `null` for photo-only messages |
| messageType | ENUM | `"text"`, `"image"`, or `"file"` |
| mediaUrl | UUID (nullable) | References `secure_files.id` — the attached photo/file. `null` for text-only messages |
| isRead | BOOLEAN | Whether the message has been read |
| readAt | TIMESTAMP | When the message was read |
| createdAt | TIMESTAMP | Auto-managed |
| updatedAt | TIMESTAMP | Auto-managed |

---

## Notifications

Notifications are persisted in the database **and** pushed in real-time via Socket.IO to the user's personal room (`user:<userId>`). Every authenticated user can query, read, and delete their own notifications through the REST API below.

### Notification Types by Role

| Role | Type | Trigger |
|------|------|---------|
| **Admin** | `new_parent` | A new parent signs up |
| **Admin** | `new_caregiver` | A new caregiver signs up |
| **Admin** | `new_child` | A child is added (during signup or later) |
| **Admin** | `new_certification` | A caregiver uploads certifications |
| **Parent** | `new_message` | A caregiver sends a message |
| **Parent** | `activity_added` | A caregiver logs an activity for the parent's child |
| **Parent** | `child_checked_in` | Child is checked in (attendance) |
| **Parent** | `child_checked_out` | Child is checked out (attendance) |
| **Caregiver** | `child_assigned` | A new child is assigned by admin |
| **Caregiver** | `new_message` | A parent sends a message |
| **Caregiver** | `certification_verified` | Admin verifies a certification |
| **Admin** | `new_booking` | A parent creates a booking or uploads payment proof |
| **Parent** | `booking_payment_verified` | Admin verifies payment for a booking |
| **Parent** | `booking_payment_rejected` | Admin rejects payment for a booking |

### REST API Endpoints

> **Auth:** All endpoints require `Authorization: Bearer <token>`.

#### GET `/notifications`

Get paginated notifications for the authenticated user.

**Query Parameters:**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| isRead | boolean | – | Filter by read status |
| type | string | – | Filter by notification type |
| page | integer | 1 | Page number |
| limit | integer | 20 | Items per page |

**Response: 200 OK**

```json
{
  "message": "Notifications retrieved successfully",
  "notifications": [
    {
      "id": "uuid",
      "userId": "uuid",
      "type": "child_checked_in",
      "title": "Child Checked In",
      "body": "Alice has been checked in at 08:30 by Jane Doe.",
      "data": {
        "attendanceId": "uuid",
        "childId": "uuid",
        "childName": "Alice",
        "checkInTime": "08:30"
      },
      "isRead": false,
      "readAt": null,
      "createdAt": "2026-02-13T08:30:00.000Z",
      "updatedAt": "2026-02-13T08:30:00.000Z"
    }
  ],
  "unreadCount": 5,
  "pagination": {
    "total": 42,
    "page": 1,
    "limit": 20,
    "totalPages": 3
  }
}
```

---

#### GET `/notifications/unread-count`

Get the number of unread notifications (useful for badge counters).

**Response: 200 OK**

```json
{
  "unreadCount": 5
}
```

---

#### PUT `/notifications/read-all`

Mark **all** unread notifications as read for the authenticated user.

**Response: 200 OK**

```json
{
  "message": "All notifications marked as read",
  "updatedCount": 5
}
```

---

#### PUT `/notifications/:id/read`

Mark a single notification as read.

**Response: 200 OK**

```json
{
  "message": "Notification marked as read",
  "notification": { "..." : "notification object" }
}
```

**Response: 404 Not Found**

```json
{
  "error": "Notification not found"
}
```

---

#### DELETE `/notifications/read`

Delete all **read** notifications for the authenticated user.

**Response: 200 OK**

```json
{
  "message": "Read notifications deleted successfully",
  "deletedCount": 10
}
```

---

#### DELETE `/notifications/:id`

Delete a single notification.

**Response: 200 OK**

```json
{
  "message": "Notification deleted successfully",
  "deletedId": "uuid"
}
```

**Response: 404 Not Found**

```json
{
  "error": "Notification not found"
}
```

---

### Socket.IO Notification Event

When a notification is created, the server emits a `notification` event to the user's personal Socket.IO room (`user:<userId>`).

**Event name:** `notification`

```json
{
  "id": "uuid",
  "type": "new_message",
  "title": "New Message",
  "body": "John Doe: Hey, how is Alice doing today?",
  "data": {
    "conversationId": "uuid",
    "messageId": "uuid",
    "senderName": "John Doe"
  },
  "isRead": false,
  "createdAt": "2026-02-13T10:15:00.000Z"
}
```

### Notifications Database Schema

#### notifications Table

| Column | Type | Description |
|--------|------|-------------|
| id | UUID (PK) | Auto-generated |
| userId | UUID (FK → users) | Recipient user |
| type | ENUM | Notification type (see table above) |
| title | VARCHAR(255) | Short notification title |
| body | TEXT | Detailed notification message |
| data | JSONB | Extra payload (entity IDs, names, etc.) |
| isRead | BOOLEAN | Default `false` |
| readAt | TIMESTAMP | When the notification was read |
| createdAt | TIMESTAMP | Auto-managed |
| updatedAt | TIMESTAMP | Auto-managed |

**Indexes:** `userId`, `type`, `isRead`, `(userId, isRead)`, `createdAt`

---

## Bookings (Slot Booking & Payment)

Parents can book care slots for their children. Each booking captures the schedule, optional enrichment activity flag, and a payment proof that an admin must verify or reject.

**Key points:**

- Parent information (name, email, phone) is **auto-filled** from the logged-in user at booking time.
- **Pricing is auto-calculated** by the server based on the booking period, hours, and enrichment activity selection.
- After creating a booking the parent must upload a payment proof (PDF or image).
- Admins verify or reject the payment proof.
- Real-time notifications are sent via Socket.IO whenever a booking is created, a payment proof is uploaded, verified, or rejected.

### Pricing Table (NPR)

| Booking Period | Minimum Price (≤ 3 hrs) | Additional Rate / hr (> 3 hrs) | Full Day (12 hrs) |
|----------------|-------------------------|--------------------------------|-------------------|
| `one_day`      | NPR 300                 | NPR 22.22                      | NPR 500           |
| `weekly`       | NPR 1,800               | NPR 77.78                      | NPR 2,500         |
| `monthly`      | NPR 7,200               | NPR 33.33                      | NPR 7,500         |
| `six_months`   | NPR 30,000              | NPR 444.44                     | NPR 34,000        |

**Enrichment Activity:** NPR 1,500 (flat fee, added to total if selected)

**Calculation Logic:**

```
if hours ≤ 3:
  basePrice = Minimum Price
else:
  basePrice = Minimum Price + ((hours − 3) × Additional Rate)

totalPrice = basePrice + (enrichmentActivity ? 1500 : 0)
```

### Booking Lifecycle

```
Parent creates booking  →  status: active, paymentStatus: pending
Parent uploads proof    →  paymentStatus: uploaded
Admin verifies          →  paymentStatus: verified   (parent notified)
  OR
Admin rejects           →  paymentStatus: rejected   (parent notified, can re-upload)
Parent cancels          →  status: cancelled
```

### Parent Booking Endpoints

> **Auth:** All endpoints require `Authorization: Bearer <token>` with a **Parent** role.

---

#### POST `/bookings`

Create a new booking slot for a child.

**Request Body:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| childId | UUID | ✅ | ID of the child to book for (must belong to the parent) |
| bookingDate | string (ISO date) | ✅ | Start date of the booking (`YYYY-MM-DD`) |
| bookingPeriod | string | ✅ | `one_day` \| `weekly` \| `monthly` \| `six_months` |
| startTime | string | ✅ | Start time (`HH:MM`) |
| endTime | string | ✅ | End time (`HH:MM`) |
| enrichmentActivity | boolean | ❌ | Default `false` – request enrichment activities |
| notes | string | ❌ | Optional notes from the parent |

> `parentName`, `parentEmail`, and `parentPhone` are **auto-filled** by the system from the logged-in parent's user record.

**Response: 201 Created**

```json
{
  "message": "Booking created successfully. Please upload payment proof.",
  "booking": {
    "id": "uuid",
    "parentId": "uuid",
    "childId": "uuid",
    "parentName": "John Doe",
    "parentEmail": "john@example.com",
    "parentPhone": "+1234567890",
    "bookingDate": "2026-03-15",
    "bookingPeriod": "weekly",
    "startTime": "08:00",
    "endTime": "17:00",
    "enrichmentActivity": true,
    "totalHours": 9,
    "basePrice": 2500,
    "enrichmentPrice": 1500,
    "totalPrice": 4000,
    "paymentStatus": "pending",
    "paymentProofFileId": null,
    "paymentProofApiUrl": null,
    "status": "active",
    "notes": null,
    "child": {
      "id": "uuid",
      "fullName": "Alice Doe",
      "dob": "2020-05-10",
      "gender": "female",
      "gradeClass": "Pre-K",
      "photoUrl": "uuid",
      "photoApiUrl": "/files/uuid"
    },
    "createdAt": "2026-03-10T10:00:00.000Z",
    "updatedAt": "2026-03-10T10:00:00.000Z"
  }
}
```

**Error Responses:**

| Status | Condition |
|--------|-----------|
| 403 | Not a parent |
| 404 | Parent profile not found |
| 404 | Child not found or does not belong to parent |

**Notifications triggered:** Admins receive a `new_booking` notification.

---

#### GET `/bookings`

Get paginated bookings for the logged-in parent.

**Query Parameters:**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| status | string | – | `active` \| `cancelled` \| `completed` |
| paymentStatus | string | – | `pending` \| `uploaded` \| `verified` \| `rejected` |
| childId | UUID | – | Filter by child |
| page | integer | 1 | Page number |
| limit | integer | 20 | Items per page |

**Response: 200 OK**

```json
{
  "message": "Bookings retrieved successfully",
  "bookings": [ "..." ],
  "pagination": {
    "total": 12,
    "page": 1,
    "limit": 20,
    "totalPages": 1
  }
}
```

---

#### GET `/bookings/history`

Get booking and payment history for the logged-in parent with summary stats.

**Query Parameters:**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| status | string | – | `active` \| `cancelled` \| `completed` |
| paymentStatus | string | – | `pending` \| `uploaded` \| `verified` \| `rejected` |
| childId | UUID | – | Filter by child |
| fromDate | string (ISO date) | – | Filter bookings from this date |
| toDate | string (ISO date) | – | Filter bookings until this date |
| page | integer | 1 | Page number |
| limit | integer | 20 | Items per page |

**Response: 200 OK**

```json
{
  "message": "Booking history retrieved successfully",
  "bookings": [ "... same structure as GET /bookings ..." ],
  "summary": {
    "totalPaidAmount": 15000,
    "totalPendingAmount": 3500,
    "rejectedCount": 2
  },
  "pagination": {
    "total": 25,
    "page": 1,
    "limit": 20,
    "totalPages": 2
  }
}
```

**Error Responses:**

| Status | Condition |
|--------|-----------|
| 403 | Not a parent |
| 404 | Parent profile not found |

---

#### GET `/bookings/:id`

Get a single booking by ID. Must belong to the parent.

**Response: 200 OK**

```json
{
  "message": "Booking retrieved successfully",
  "booking": {
    "id": "uuid",
    "parentId": "uuid",
    "childId": "uuid",
    "parentName": "John Doe",
    "parentEmail": "john@example.com",
    "parentPhone": "+1234567890",
    "bookingDate": "2026-03-15",
    "bookingPeriod": "weekly",
    "startTime": "08:00",
    "endTime": "17:00",
    "enrichmentActivity": true,
    "totalHours": 9,
    "basePrice": 2500,
    "enrichmentPrice": 1500,
    "totalPrice": 4000,
    "paymentStatus": "uploaded",
    "paymentProofFileId": "uuid",
    "paymentProofApiUrl": "/files/uuid",
    "paymentVerifiedBy": null,
    "paymentVerifiedAt": null,
    "paymentNotes": null,
    "status": "active",
    "notes": null,
    "child": {
      "id": "uuid",
      "fullName": "Alice Doe",
      "dob": "2020-05-10",
      "gender": "female",
      "gradeClass": "Pre-K",
      "photoUrl": "uuid",
      "photoApiUrl": "/files/uuid"
    },
    "verifiedByUser": null,
    "createdAt": "2026-03-10T10:00:00.000Z",
    "updatedAt": "2026-03-10T12:00:00.000Z"
  }
}
```

**Error Responses:**

| Status | Condition |
|--------|-----------|
| 403 | Not a parent |
| 404 | Booking not found |

---

#### POST `/bookings/:id/payment`

Upload a payment proof file (PDF or image) for a booking.

**Request:**

- Content-Type: `multipart/form-data`
- Field name: `paymentProof`
- Allowed types: images (JPEG, PNG, WebP, GIF, BMP, TIFF, SVG) and PDF
- Max file size: **10 MB**
- Images are automatically compressed via `sharp`
- Files are stored in: `secure_uploads/payment_proofs/` (not publicly accessible)
- A `SecureFile` record is created with `fileCategory: "paymentProofs"`

**Response: 200 OK**

```json
{
  "message": "Payment proof uploaded successfully. Awaiting admin verification.",
  "booking": {
    "id": "uuid",
    "paymentStatus": "uploaded",
    "paymentProofFileId": "uuid",
    "paymentProofApiUrl": "/files/uuid",
    "child": { "..." }
  }
}
```

**Error Responses:**

| Status | Condition |
|--------|-----------|
| 400 | No file uploaded |
| 400 | Payment already verified |
| 403 | Not a parent |
| 404 | Booking not found or does not belong to parent |

**Notifications triggered:** Admins receive a `new_booking` notification about the uploaded proof.

---

#### PUT `/bookings/:id/cancel`

Cancel a booking. Cannot cancel an already cancelled booking.

**Response: 200 OK**

```json
{
  "message": "Booking cancelled successfully",
  "booking": {
    "id": "uuid",
    "status": "cancelled"
  }
}
```

**Error Responses:**

| Status | Condition |
|--------|-----------|
| 400 | Already cancelled |
| 403 | Not a parent |
| 404 | Booking not found |

---

### Admin Booking Management

> **Auth:** All endpoints require `Authorization: Bearer <token>` with an **Admin** role.
> **Base path:** `/admin`

---

#### GET `/admin/bookings/stats`

Get aggregate booking and payment statistics.

**Response: 200 OK**

```json
{
  "message": "Booking statistics retrieved successfully",
  "stats": {
    "totalBookings": 52,
    "activeBookings": 38,
    "cancelledBookings": 4,
    "payments": {
      "pending": 5,
      "uploaded": 8,
      "verified": 30,
      "rejected": 9
    }
  }
}
```

---

#### GET `/admin/bookings/history`

Get full booking history with comprehensive filters and summary stats.

**Query Parameters:**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| status | string | – | `active` \| `cancelled` \| `completed` |
| paymentStatus | string | – | `pending` \| `uploaded` \| `verified` \| `rejected` |
| bookingPeriod | string | – | `one_day` \| `weekly` \| `monthly` \| `six_months` |
| childId | UUID | – | Filter by child |
| parentId | UUID | – | Filter by parent profile |
| fromDate | string (ISO date) | – | Filter bookings from this date |
| toDate | string (ISO date) | – | Filter bookings until this date |
| search | string | – | Search by parent name, email, or phone |
| page | integer | 1 | Page number |
| limit | integer | 20 | Items per page |

**Response: 200 OK**

```json
{
  "message": "Booking history retrieved successfully",
  "bookings": [ "... full booking objects with parent, child, verifier ..." ],
  "summary": {
    "totalRevenue": 245000,
    "totalBookings": 52,
    "activeCount": 38,
    "completedCount": 10,
    "cancelledCount": 4
  },
  "pagination": {
    "total": 52,
    "page": 1,
    "limit": 20,
    "totalPages": 3
  }
}
```

---

#### GET `/admin/bookings/payment-history`

Get payment verification/rejection history. Shows only bookings with payment activity.

**Query Parameters:**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| paymentStatus | string | – | `uploaded` \| `verified` \| `rejected` (defaults to all three) |
| verifiedBy | UUID | – | Filter by admin who verified/rejected |
| fromDate | string (ISO date) | – | Filter by verification date from |
| toDate | string (ISO date) | – | Filter by verification date until |
| search | string | – | Search by parent name, email, or phone |
| page | integer | 1 | Page number |
| limit | integer | 20 | Items per page |

**Response: 200 OK**

```json
{
  "message": "Payment history retrieved successfully",
  "bookings": [
    {
      "id": "uuid",
      "parentName": "John Doe",
      "parentEmail": "john@example.com",
      "parentPhone": "+1234567890",
      "bookingPeriod": "weekly",
      "totalPrice": 4000,
      "paymentStatus": "verified",
      "paymentProofFileId": "uuid",
      "paymentProofApiUrl": "/files/uuid",
      "paymentVerifiedBy": "admin-uuid",
      "paymentVerifiedAt": "2026-03-11T09:00:00.000Z",
      "paymentNotes": "Verified via bank transfer",
      "child": {
        "id": "uuid",
        "fullName": "Alice Doe",
        "photoUrl": "uuid",
        "photoApiUrl": "/files/uuid"
      },
      "parent": {
        "id": "uuid",
        "user": {
          "id": "uuid",
          "firstName": "John",
          "lastName": "Doe",
          "email": "john@example.com"
        }
      },
      "verifiedByUser": {
        "id": "admin-uuid",
        "firstName": "Admin",
        "lastName": "User",
        "email": "admin@example.com"
      }
    }
  ],
  "summary": {
    "totalVerifiedAmount": 215000,
    "totalPendingAmount": 30000,
    "verifiedCount": 30,
    "uploadedCount": 8,
    "rejectedCount": 9
  },
  "pagination": {
    "total": 47,
    "page": 1,
    "limit": 20,
    "totalPages": 3
  }
}
```

---

#### GET `/admin/bookings`

Get all bookings with search, filter, and pagination.

**Query Parameters:**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| status | string | – | `active` \| `cancelled` \| `completed` |
| paymentStatus | string | – | `pending` \| `uploaded` \| `verified` \| `rejected` |
| bookingPeriod | string | – | `one_day` \| `weekly` \| `monthly` \| `six_months` |
| childId | UUID | – | Filter by child |
| parentId | UUID | – | Filter by parent profile |
| search | string | – | Search by parent name, email, or phone |
| page | integer | 1 | Page number |
| limit | integer | 20 | Items per page |

**Response: 200 OK**

```json
{
  "message": "Bookings retrieved successfully",
  "count": 52,
  "page": 1,
  "totalPages": 3,
  "bookings": [
    {
      "id": "uuid",
      "parentId": "uuid",
      "childId": "uuid",
      "parentName": "John Doe",
      "parentEmail": "john@example.com",
      "parentPhone": "+1234567890",
      "bookingDate": "2026-03-15",
      "bookingPeriod": "weekly",
      "startTime": "08:00",
      "endTime": "17:00",
      "enrichmentActivity": true,
      "paymentStatus": "uploaded",
      "paymentProofFileId": "uuid",
      "paymentProofApiUrl": "/files/uuid",
      "status": "active",
      "notes": null,
      "child": {
        "id": "uuid",
        "fullName": "Alice Doe",
        "dob": "2020-05-10",
        "gender": "female",
        "gradeClass": "Pre-K",
        "photoUrl": "uuid",
        "photoApiUrl": "/files/uuid"
      },
      "parent": {
        "id": "uuid",
        "user": {
          "id": "uuid",
          "firstName": "John",
          "lastName": "Doe",
          "email": "john@example.com",
          "phoneNumber": "+1234567890"
        }
      },
      "verifiedByUser": null,
      "createdAt": "2026-03-10T10:00:00.000Z",
      "updatedAt": "2026-03-10T12:00:00.000Z"
    }
  ]
}
```

---

#### GET `/admin/bookings/:id`

Get a single booking with full details (parent profile, child, verifier).

**Response: 200 OK** – Same structure as list item above plus `verifiedByUser` details when payment has been reviewed.

**Error Responses:**

| Status | Condition |
|--------|-----------|
| 404 | Booking not found |

---

#### PUT `/admin/bookings/:id/verify-payment`

Verify the payment proof for a booking. Notifies the parent.

**Request Body (optional):**

```json
{
  "notes": "Verified via bank transfer reference TXN-12345"
}
```

**Response: 200 OK**

```json
{
  "message": "Payment verified successfully",
  "booking": {
    "id": "uuid",
    "paymentStatus": "verified",
    "paymentVerifiedBy": "admin-uuid",
    "paymentVerifiedAt": "2026-03-11T09:00:00.000Z",
    "paymentNotes": "Verified via bank transfer reference TXN-12345",
    "verifiedByUser": {
      "id": "admin-uuid",
      "firstName": "Admin",
      "lastName": "User"
    }
  }
}
```

**Error Responses:**

| Status | Condition |
|--------|-----------|
| 400 | No payment proof uploaded |
| 400 | Already verified |
| 404 | Booking not found |

**Notifications triggered:** Parent receives a `booking_payment_verified` notification.

---

#### PUT `/admin/bookings/:id/reject-payment`

Reject the payment proof for a booking. Notes are **required**. Notifies the parent so they can re-upload.

**Request Body:**

```json
{
  "notes": "The uploaded receipt does not match the expected amount."
}
```

**Response: 200 OK**

```json
{
  "message": "Payment rejected",
  "booking": {
    "id": "uuid",
    "paymentStatus": "rejected",
    "paymentVerifiedBy": "admin-uuid",
    "paymentVerifiedAt": "2026-03-11T09:30:00.000Z",
    "paymentNotes": "The uploaded receipt does not match the expected amount.",
    "verifiedByUser": {
      "id": "admin-uuid",
      "firstName": "Admin",
      "lastName": "User"
    }
  }
}
```

**Error Responses:**

| Status | Condition |
|--------|-----------|
| 400 | No payment proof uploaded |
| 400 | Rejection notes required |
| 404 | Booking not found |

**Notifications triggered:** Parent receives a `booking_payment_rejected` notification with rejection reason.

---

#### DELETE `/admin/bookings/:id`

Permanently delete a booking.

**Response: 200 OK**

```json
{
  "message": "Booking deleted successfully",
  "deletedId": "uuid"
}
```

**Error Responses:**

| Status | Condition |
|--------|-----------|
| 404 | Booking not found |

---

### Bookings Database Schema

#### bookings Table

| Column | Type | Description |
|--------|------|-------------|
| id | UUID (PK) | Auto-generated |
| parentId | UUID (FK → parent_profiles) | Parent profile that made the booking |
| childId | UUID (FK → children) | Child the booking is for |
| parentName | VARCHAR | Auto-filled from logged-in user at booking time |
| parentEmail | VARCHAR | Auto-filled from logged-in user at booking time |
| parentPhone | VARCHAR | Auto-filled from logged-in user at booking time |
| bookingDate | DATE | Start date of the booking |
| bookingPeriod | ENUM | `one_day` \| `weekly` \| `monthly` \| `six_months` |
| startTime | TIME | Booking start time |
| endTime | TIME | Booking end time |
| enrichmentActivity | BOOLEAN | Default `false` |
| totalHours | DECIMAL(5,2) | Calculated hours between startTime and endTime |
| basePrice | DECIMAL(10,2) | Price based on bookingPeriod and hours (NPR) |
| enrichmentPrice | DECIMAL(10,2) | NPR 1,500 if enrichment selected, else 0 |
| totalPrice | DECIMAL(10,2) | basePrice + enrichmentPrice (NPR) |
| paymentStatus | ENUM | `pending` \| `uploaded` \| `verified` \| `rejected` |
| paymentProofFileId | UUID | References secure_files.id |
| paymentVerifiedBy | UUID (FK → users) | Admin who reviewed the payment |
| paymentVerifiedAt | TIMESTAMP | When payment was reviewed |
| paymentNotes | TEXT | Admin notes on verification / rejection |
| status | ENUM | `active` \| `cancelled` \| `completed` |
| notes | TEXT | Optional notes from parent |
| createdAt | TIMESTAMP | Auto-managed |
| updatedAt | TIMESTAMP | Auto-managed |

**Indexes:** `parentId`, `childId`, `bookingDate`, `bookingPeriod`, `paymentStatus`, `status`, `(parentId, status)`, `(childId, bookingDate)`

---

## Error Responses

### Standard Error Format

```json
{
  "error": "Error message",
  "details": "Additional details (only in development mode)"
}
```

### Common HTTP Status Codes

| Status | Description |
|--------|-------------|
| 200 | Success |
| 201 | Created |
| 204 | No Content |
| 400 | Bad Request - Invalid input |
| 401 | Unauthorized - Invalid or missing token |
| 403 | Forbidden - Not authorized for this action |
| 404 | Not Found |
| 409 | Conflict - Duplicate resource |
| 429 | Too Many Requests - Rate limit exceeded |
| 500 | Internal Server Error |

### Rate Limiting

- Global rate limit: 200 requests per 15 minutes per IP
- Auth endpoints: 20 requests per 15 minutes per IP

When rate limited, you'll receive:

```json
{
  "error": "Too many requests, please try again later"
}
```

---

## File Access Levels

Files have different access levels that determine who can view them:

| Level | Description |
|-------|-------------|
| owner | Only the uploader can access |
| parent | Parent and their associated data |
| caregiver | Caregiver and parents (for verification) |
| admin | Admin only |
| public | Any authenticated user |

---

## Security Features

1. **JWT Authentication** - Access tokens expire in 15 minutes
2. **Refresh Token Rotation** - Refresh tokens are rotated on each use
3. **Password Requirements** - Minimum 8 characters with uppercase, lowercase, number, and special character
4. **File Security** - Files stored with random names, integrity verification via SHA-256 hash
5. **Rate Limiting** - Prevents brute force attacks
6. **CORS Protection** - Configurable origin restrictions
7. **Helmet** - Security headers enabled

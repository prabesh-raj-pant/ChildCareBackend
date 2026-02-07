--
-- PostgreSQL database dump
--

\restrict FA5F7rCDHi8oGDmsIihRoT3brh1Br7121O2r8ayzR1HXOpOMZVoPkdmtMTcjGTQ

-- Dumped from database version 14.20 (Ubuntu 14.20-0ubuntu0.22.04.1)
-- Dumped by pg_dump version 18.1 (Ubuntu 18.1-1.pgdg22.04+2)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: postgres
--

-- *not* creating schema, since initdb creates it


ALTER SCHEMA public OWNER TO postgres;

--
-- Name: enum_activity_logs_activityType; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."enum_activity_logs_activityType" AS ENUM (
    'attendance',
    'meal',
    'nap',
    'play',
    'learning',
    'hygiene',
    'incident'
);


ALTER TYPE public."enum_activity_logs_activityType" OWNER TO postgres;

--
-- Name: enum_biometric_tokens_biometricType; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."enum_biometric_tokens_biometricType" AS ENUM (
    'fingerprint',
    'face',
    'iris',
    'other'
);


ALTER TYPE public."enum_biometric_tokens_biometricType" OWNER TO postgres;

--
-- Name: enum_biometric_tokens_deviceType; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."enum_biometric_tokens_deviceType" AS ENUM (
    'ios',
    'android',
    'other'
);


ALTER TYPE public."enum_biometric_tokens_deviceType" OWNER TO postgres;

--
-- Name: enum_caregiver_certifications_verificationStatus; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."enum_caregiver_certifications_verificationStatus" AS ENUM (
    'pending',
    'verified',
    'rejected'
);


ALTER TYPE public."enum_caregiver_certifications_verificationStatus" OWNER TO postgres;

--
-- Name: enum_children_gender; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.enum_children_gender AS ENUM (
    'Male',
    'Female',
    'Other'
);


ALTER TYPE public.enum_children_gender OWNER TO postgres;

--
-- Name: enum_secure_files_accessLevel; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."enum_secure_files_accessLevel" AS ENUM (
    'owner',
    'parent',
    'caregiver',
    'admin',
    'public'
);


ALTER TYPE public."enum_secure_files_accessLevel" OWNER TO postgres;

--
-- Name: enum_secure_files_fileCategory; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."enum_secure_files_fileCategory" AS ENUM (
    'idProofs',
    'certifications',
    'profilePhotos',
    'childPhotos',
    'general'
);


ALTER TYPE public."enum_secure_files_fileCategory" OWNER TO postgres;

--
-- Name: enum_users_role; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.enum_users_role AS ENUM (
    'Parent',
    'Caregiver',
    'Admin'
);


ALTER TYPE public.enum_users_role OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: activity_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.activity_logs (
    id uuid NOT NULL,
    "childId" uuid NOT NULL,
    "caregiverId" uuid NOT NULL,
    "activityType" public."enum_activity_logs_activityType" NOT NULL,
    notes text,
    "photoUrl" uuid,
    "activityTime" timestamp with time zone NOT NULL,
    "createdAt" timestamp with time zone NOT NULL,
    "updatedAt" timestamp with time zone NOT NULL
);


ALTER TABLE public.activity_logs OWNER TO postgres;

--
-- Name: COLUMN activity_logs.notes; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.activity_logs.notes IS 'Observations or notes about the activity';


--
-- Name: COLUMN activity_logs."photoUrl"; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.activity_logs."photoUrl" IS 'References SecureFile.id for activity photo';


--
-- Name: COLUMN activity_logs."activityTime"; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.activity_logs."activityTime" IS 'Time when the activity was logged';


--
-- Name: biometric_tokens; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.biometric_tokens (
    id uuid NOT NULL,
    "userId" uuid NOT NULL,
    "deviceId" character varying(255) NOT NULL,
    "tokenHash" character varying(255) NOT NULL,
    "publicKey" text,
    "deviceName" character varying(255),
    "deviceType" public."enum_biometric_tokens_deviceType" DEFAULT 'other'::public."enum_biometric_tokens_deviceType",
    "biometricType" public."enum_biometric_tokens_biometricType" DEFAULT 'fingerprint'::public."enum_biometric_tokens_biometricType",
    "isActive" boolean DEFAULT true,
    "lastUsedAt" timestamp with time zone,
    "expiresAt" timestamp with time zone,
    "createdAt" timestamp with time zone NOT NULL,
    "updatedAt" timestamp with time zone NOT NULL
);


ALTER TABLE public.biometric_tokens OWNER TO postgres;

--
-- Name: caregiver_certifications; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.caregiver_certifications (
    id uuid NOT NULL,
    "caregiverId" uuid NOT NULL,
    "certificateUrl" character varying(255) NOT NULL,
    "uploadedAt" timestamp with time zone,
    "createdAt" timestamp with time zone NOT NULL,
    "updatedAt" timestamp with time zone NOT NULL,
    "certificateName" character varying(255),
    "isVerified" boolean DEFAULT false,
    "verificationStatus" public."enum_caregiver_certifications_verificationStatus" DEFAULT 'pending'::public."enum_caregiver_certifications_verificationStatus",
    "verifiedAt" timestamp with time zone,
    "verifiedBy" uuid,
    "verificationNotes" text,
    "badgeType" character varying(255)
);


ALTER TABLE public.caregiver_certifications OWNER TO postgres;

--
-- Name: caregiver_professional_details; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.caregiver_professional_details (
    id uuid NOT NULL,
    "caregiverId" uuid NOT NULL,
    "centerName" character varying(255),
    role character varying(255),
    experience integer,
    "ageGroupHandled" character varying(255),
    bio text,
    "createdAt" timestamp with time zone NOT NULL,
    "updatedAt" timestamp with time zone NOT NULL
);


ALTER TABLE public.caregiver_professional_details OWNER TO postgres;

--
-- Name: COLUMN caregiver_professional_details.experience; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.caregiver_professional_details.experience IS 'Experience in years';


--
-- Name: COLUMN caregiver_professional_details."ageGroupHandled"; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.caregiver_professional_details."ageGroupHandled" IS 'e.g., 0-2, 2-5, 5-10';


--
-- Name: caregiver_profiles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.caregiver_profiles (
    id uuid NOT NULL,
    "userId" uuid NOT NULL,
    "createdAt" timestamp with time zone NOT NULL,
    "updatedAt" timestamp with time zone NOT NULL
);


ALTER TABLE public.caregiver_profiles OWNER TO postgres;

--
-- Name: child_caregiver_assignments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.child_caregiver_assignments (
    id uuid NOT NULL,
    "childId" uuid NOT NULL,
    "caregiverId" uuid NOT NULL,
    "assignedBy" uuid NOT NULL,
    "startDate" date NOT NULL,
    "endDate" date,
    "isActive" boolean DEFAULT true,
    notes text,
    "createdAt" timestamp with time zone NOT NULL,
    "updatedAt" timestamp with time zone NOT NULL
);


ALTER TABLE public.child_caregiver_assignments OWNER TO postgres;

--
-- Name: COLUMN child_caregiver_assignments."assignedBy"; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.child_caregiver_assignments."assignedBy" IS 'Admin user who made the assignment';


--
-- Name: COLUMN child_caregiver_assignments."endDate"; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.child_caregiver_assignments."endDate" IS 'Null means ongoing assignment';


--
-- Name: children; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.children (
    id uuid NOT NULL,
    "parentId" uuid NOT NULL,
    "fullName" character varying(255) NOT NULL,
    dob date NOT NULL,
    gender public.enum_children_gender NOT NULL,
    "gradeClass" character varying(255),
    allergies text,
    "medicalConditions" text,
    "specialCareInstructions" text,
    "createdAt" timestamp with time zone NOT NULL,
    "updatedAt" timestamp with time zone NOT NULL,
    "photoUrl" uuid
);


ALTER TABLE public.children OWNER TO postgres;

--
-- Name: COLUMN children."photoUrl"; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.children."photoUrl" IS 'References SecureFile.id for the child''s photo';


--
-- Name: face_embeddings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.face_embeddings (
    id integer NOT NULL,
    person_id uuid NOT NULL,
    person_type character varying(20) NOT NULL,
    faiss_index integer NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    image_hash character varying(64),
    CONSTRAINT face_embeddings_person_type_check CHECK (((person_type)::text = ANY ((ARRAY['user'::character varying, 'child'::character varying, 'unknown'::character varying])::text[])))
);


ALTER TABLE public.face_embeddings OWNER TO postgres;

--
-- Name: face_embeddings_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.face_embeddings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.face_embeddings_id_seq OWNER TO postgres;

--
-- Name: face_embeddings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.face_embeddings_id_seq OWNED BY public.face_embeddings.id;


--
-- Name: face_persons; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.face_persons (
    person_id character varying(100) NOT NULL,
    name character varying(255) NOT NULL,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    metadata jsonb DEFAULT '{}'::jsonb
);


ALTER TABLE public.face_persons OWNER TO postgres;

--
-- Name: parent_profiles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.parent_profiles (
    id uuid NOT NULL,
    "userId" uuid NOT NULL,
    "createdAt" timestamp with time zone NOT NULL,
    "updatedAt" timestamp with time zone NOT NULL
);


ALTER TABLE public.parent_profiles OWNER TO postgres;

--
-- Name: pickup_authorizations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.pickup_authorizations (
    id uuid NOT NULL,
    "childId" uuid NOT NULL,
    "authorizedPersonName" character varying(255) NOT NULL,
    "authorizedPersonPhone" character varying(255) NOT NULL,
    relationship character varying(255) NOT NULL,
    "idProofType" character varying(255),
    "idProofPhotoUrl" character varying(255),
    "consentDaycarePolicies" boolean DEFAULT false,
    "emergencyMedicalConsent" boolean DEFAULT false,
    "createdAt" timestamp with time zone NOT NULL,
    "updatedAt" timestamp with time zone NOT NULL
);


ALTER TABLE public.pickup_authorizations OWNER TO postgres;

--
-- Name: recognition_history; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.recognition_history (
    id integer NOT NULL,
    person_id uuid,
    person_type character varying(20),
    confidence real,
    "timestamp" timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    source character varying(50)
);


ALTER TABLE public.recognition_history OWNER TO postgres;

--
-- Name: recognition_history_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.recognition_history_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.recognition_history_id_seq OWNER TO postgres;

--
-- Name: recognition_history_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.recognition_history_id_seq OWNED BY public.recognition_history.id;


--
-- Name: refresh_tokens; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.refresh_tokens (
    id uuid NOT NULL,
    "userId" uuid NOT NULL,
    "tokenHash" character varying(255) NOT NULL,
    "deviceId" character varying(255) NOT NULL,
    "deviceName" character varying(255),
    "userAgent" character varying(255),
    ip character varying(255),
    "expiresAt" timestamp with time zone NOT NULL,
    "createdAt" timestamp with time zone NOT NULL,
    "updatedAt" timestamp with time zone NOT NULL
);


ALTER TABLE public.refresh_tokens OWNER TO postgres;

--
-- Name: secure_files; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.secure_files (
    id uuid NOT NULL,
    "originalName" character varying(255) NOT NULL,
    "storedName" character varying(255) NOT NULL,
    "fileCategory" public."enum_secure_files_fileCategory" NOT NULL,
    "mimeType" character varying(255) NOT NULL,
    "fileSize" integer NOT NULL,
    "uploadedBy" uuid NOT NULL,
    "entityType" character varying(255),
    "entityId" uuid,
    "fileHash" character varying(255),
    "accessLevel" public."enum_secure_files_accessLevel" DEFAULT 'owner'::public."enum_secure_files_accessLevel",
    "isActive" boolean DEFAULT true,
    "deletedAt" timestamp with time zone,
    "createdAt" timestamp with time zone NOT NULL,
    "updatedAt" timestamp with time zone NOT NULL
);


ALTER TABLE public.secure_files OWNER TO postgres;

--
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    id uuid NOT NULL,
    "firstName" character varying(255) NOT NULL,
    "middleName" character varying(255),
    "lastName" character varying(255) NOT NULL,
    age integer NOT NULL,
    address character varying(255),
    "phoneNumber" character varying(255) NOT NULL,
    email character varying(255) NOT NULL,
    password character varying(255) NOT NULL,
    role public.enum_users_role DEFAULT 'Parent'::public.enum_users_role,
    "createdAt" timestamp with time zone NOT NULL,
    "updatedAt" timestamp with time zone NOT NULL,
    "isActive" boolean DEFAULT true,
    "profilePhotoUrl" uuid
);


ALTER TABLE public.users OWNER TO postgres;

--
-- Name: COLUMN users."profilePhotoUrl"; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.users."profilePhotoUrl" IS 'References SecureFile.id for the user''s profile photo';


--
-- Name: face_embeddings id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.face_embeddings ALTER COLUMN id SET DEFAULT nextval('public.face_embeddings_id_seq'::regclass);


--
-- Name: recognition_history id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.recognition_history ALTER COLUMN id SET DEFAULT nextval('public.recognition_history_id_seq'::regclass);


--
-- Data for Name: activity_logs; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.activity_logs (id, "childId", "caregiverId", "activityType", notes, "photoUrl", "activityTime", "createdAt", "updatedAt") FROM stdin;
e2b772dc-7088-4a46-9e4e-be8284c78e49	049ba0b0-a07f-4050-83a3-8d2549246a52	e60b3a21-b49b-43b0-9eaf-bd6ae702e88c	attendance	Ddrf	\N	2026-01-23 19:17:52.086+05:45	2026-01-23 19:17:51.884+05:45	2026-01-23 19:17:51.884+05:45
ebf79667-002e-4b68-946f-9d426f4d4432	049ba0b0-a07f-4050-83a3-8d2549246a52	e60b3a21-b49b-43b0-9eaf-bd6ae702e88c	nap	Nao	\N	2026-01-23 19:45:09.326+05:45	2026-01-23 19:45:09.434+05:45	2026-01-23 19:45:09.434+05:45
84e8b12a-0e0b-4a54-bc66-97b194c49196	049ba0b0-a07f-4050-83a3-8d2549246a52	e60b3a21-b49b-43b0-9eaf-bd6ae702e88c	attendance	Feegvdcs	\N	2026-01-24 12:27:23.269+05:45	2026-01-24 12:27:25.007+05:45	2026-01-24 12:27:25.007+05:45
\.


--
-- Data for Name: biometric_tokens; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.biometric_tokens (id, "userId", "deviceId", "tokenHash", "publicKey", "deviceName", "deviceType", "biometricType", "isActive", "lastUsedAt", "expiresAt", "createdAt", "updatedAt") FROM stdin;
\.


--
-- Data for Name: caregiver_certifications; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.caregiver_certifications (id, "caregiverId", "certificateUrl", "uploadedAt", "createdAt", "updatedAt", "certificateName", "isVerified", "verificationStatus", "verifiedAt", "verifiedBy", "verificationNotes", "badgeType") FROM stdin;
f85eca65-6534-48e6-af0e-32f489c6c60e	e60b3a21-b49b-43b0-9eaf-bd6ae702e88c	file:///data/user/0/host.exp.exponent/cache/ImagePicker/c30f3d67-eb65-4b2f-bf64-a79889a2289a.jpeg	2026-01-21 04:02:58.489+05:45	2026-01-21 04:02:58.489+05:45	2026-01-21 04:02:58.489+05:45	\N	f	pending	\N	\N	\N	\N
3c3b6d60-4c5b-4a22-9ec4-f9368d8c5e9d	86550905-c895-43ee-a24c-c9669c868684	file:///data/user/0/host.exp.exponent/cache/ImagePicker/78a6bf3e-e1d0-437f-a45a-f981646db046.jpeg	2026-01-21 15:32:02.021+05:45	2026-01-21 15:32:02.022+05:45	2026-01-21 15:32:02.022+05:45	\N	f	pending	\N	\N	\N	\N
4f986df3-705e-48eb-a35f-5d851155fcc9	86257b62-dc8a-4ee0-a3c2-24734bb39b17	ed3ebc08-8ae3-4a43-9321-b8cda4e1b13c	2026-01-21 15:45:42.049+05:45	2026-01-21 15:45:42.049+05:45	2026-01-21 15:45:42.049+05:45	\N	f	pending	\N	\N	\N	\N
3db2b19c-26a9-414e-acae-320f62fb1e96	e60b3a21-b49b-43b0-9eaf-bd6ae702e88c	179e2ce8-5a87-4167-9469-15ae71d2271b	2026-01-21 16:51:23.482+05:45	2026-01-21 16:51:23.483+05:45	2026-01-21 16:51:23.483+05:45	\N	f	pending	\N	\N	\N	\N
f305eca0-0a99-4661-bdaf-db3fd3b8a13c	e60b3a21-b49b-43b0-9eaf-bd6ae702e88c	a614c30b-71bf-4f0f-97e7-03ac8c0eba6e	2026-01-21 16:55:16.592+05:45	2026-01-21 16:55:16.592+05:45	2026-01-21 16:55:16.592+05:45	\N	f	pending	\N	\N	\N	\N
157a35d4-4278-4ec4-bc6f-09bf84cf1b00	04e1a692-0d24-415e-945f-acd59ed79453	03ac2a3c-236d-4a13-a127-438d890319ef	2026-01-24 10:37:29.854+05:45	2026-01-24 10:37:29.854+05:45	2026-01-24 10:37:29.854+05:45	\N	f	pending	\N	\N	\N	\N
c0ee32b6-965b-42ff-aa86-4d998a0fdfff	e60b3a21-b49b-43b0-9eaf-bd6ae702e88c	1d2ea790-0489-406f-a47b-17b955cf3590	2026-01-21 21:14:05.395+05:45	2026-01-21 21:14:05.395+05:45	2026-02-06 20:31:52.847+05:45	\N	t	verified	2026-02-06 20:31:52.847+05:45	8e2fd794-3703-4cee-bcf6-bdcb378158db	\N	gold
\.


--
-- Data for Name: caregiver_professional_details; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.caregiver_professional_details (id, "caregiverId", "centerName", role, experience, "ageGroupHandled", bio, "createdAt", "updatedAt") FROM stdin;
1b3b4b73-1d6a-463a-a621-b15354eeeba2	e60b3a21-b49b-43b0-9eaf-bd6ae702e88c	Heko	Caregiver	2	Preschool (3-5 years)	Experience 	2026-01-21 04:02:58.486+05:45	2026-01-21 04:02:58.486+05:45
08ee665d-e145-4f2a-82f0-37caadcf779d	86550905-c895-43ee-a24c-c9669c868684	Hehd	Teacher	6	Toddlers (1-3 years)	Yvvuvuhuih	2026-01-21 15:32:02.017+05:45	2026-01-21 15:32:02.017+05:45
61fddeac-a499-4c65-9312-f3b3943fdcf6	45e09d32-1331-47fb-a5cd-972b1ef52448	Yvy	Helper	5	Toddlers (1-3 years)	Vyyve	2026-01-21 15:40:51.791+05:45	2026-01-21 15:40:51.791+05:45
eb5be836-2699-49b6-aebc-6448e217d811	5efeccf7-bd49-4f9a-8061-73e0358ef7eb	Gy	Teacher	6	Infants (0-1 year)	Vyyv	2026-01-21 15:42:06.96+05:45	2026-01-21 15:42:06.96+05:45
5decc075-1960-42ae-9e8f-83a4911200a8	86257b62-dc8a-4ee0-a3c2-24734bb39b17	5ff5	Teacher	5	Toddlers (1-3 years)	Ctfcctyv	2026-01-21 15:45:41.316+05:45	2026-01-21 15:45:41.316+05:45
c2db4292-86f7-4c3d-a6d6-c7b5605cb7a1	9c2a40e6-82ff-46e3-b067-b0bfa62ad201	Admin	Administrator	0	\N	System Administrator	2026-01-23 16:52:08.832+05:45	2026-01-23 16:52:08.832+05:45
8a757d26-a82d-47fb-8105-8e6227a68a36	bc704474-32b2-4bc1-a69f-b49efb53164a	Admin	Administrator	0	\N	System Administrator	2026-01-23 17:36:24.081+05:45	2026-01-23 17:36:24.081+05:45
55e16a7e-57fe-42bf-b1b2-f85d54b19da7	04e1a692-0d24-415e-945f-acd59ed79453	Lil Kids Centre	Caregiver	4	Preschool (3-5 years)	I have worked at Daycare Centers before.	2026-01-24 10:37:27.217+05:45	2026-01-24 10:37:27.217+05:45
\.


--
-- Data for Name: caregiver_profiles; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.caregiver_profiles (id, "userId", "createdAt", "updatedAt") FROM stdin;
e60b3a21-b49b-43b0-9eaf-bd6ae702e88c	8e2fd794-3703-4cee-bcf6-bdcb378158db	2026-01-21 04:02:58.481+05:45	2026-01-21 04:02:58.481+05:45
86550905-c895-43ee-a24c-c9669c868684	671c00ff-773b-4cc9-a9c4-e6676274323f	2026-01-21 15:32:02.009+05:45	2026-01-21 15:32:02.009+05:45
45e09d32-1331-47fb-a5cd-972b1ef52448	ff2b01c7-d4a7-4184-907d-a484057e2e1d	2026-01-21 15:40:51.785+05:45	2026-01-21 15:40:51.785+05:45
5efeccf7-bd49-4f9a-8061-73e0358ef7eb	8ee15649-1797-47ed-a86f-cdfd6ce8977b	2026-01-21 15:42:06.958+05:45	2026-01-21 15:42:06.958+05:45
86257b62-dc8a-4ee0-a3c2-24734bb39b17	6fe5c789-d288-48fd-a1fe-b4396392f214	2026-01-21 15:45:41.312+05:45	2026-01-21 15:45:41.312+05:45
9c2a40e6-82ff-46e3-b067-b0bfa62ad201	4d137f7f-a988-46f4-87e4-16f8742be7b3	2026-01-23 16:52:08.823+05:45	2026-01-23 16:52:08.823+05:45
bc704474-32b2-4bc1-a69f-b49efb53164a	1e0d2a92-3fb1-41a8-a3e7-5630060bbe13	2026-01-23 17:36:24.072+05:45	2026-01-23 17:36:24.072+05:45
04e1a692-0d24-415e-945f-acd59ed79453	23b18a7f-3e1b-4f69-9c2f-869986bd0a9f	2026-01-24 10:37:27.214+05:45	2026-01-24 10:37:27.214+05:45
\.


--
-- Data for Name: child_caregiver_assignments; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.child_caregiver_assignments (id, "childId", "caregiverId", "assignedBy", "startDate", "endDate", "isActive", notes, "createdAt", "updatedAt") FROM stdin;
8c884f4e-452e-41bc-9ac8-4be51a6e9c2e	049ba0b0-a07f-4050-83a3-8d2549246a52	e60b3a21-b49b-43b0-9eaf-bd6ae702e88c	671c00ff-773b-4cc9-a9c4-e6676274323f	2026-01-23	\N	t	Assigned by admin@gmail.com	2026-01-23 19:15:28.0268+05:45	2026-01-23 19:15:28.0268+05:45
\.


--
-- Data for Name: children; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.children (id, "parentId", "fullName", dob, gender, "gradeClass", allergies, "medicalConditions", "specialCareInstructions", "createdAt", "updatedAt", "photoUrl") FROM stdin;
11b8a1a6-e94f-4f83-a0fa-0d39665c5f36	ef8a26d3-0cc0-4935-9b47-585ade5e93c2	prabesh pant	2021-01-21	Male	Ubbu	Ybybyh	\N	Hbvy	2026-01-21 15:48:43.153+05:45	2026-01-21 15:48:43.153+05:45	\N
049ba0b0-a07f-4050-83a3-8d2549246a52	515bb1b8-4efb-49cd-9cae-df4e8815f932	Prakriti 	2021-01-21	Female	Pre	Jsj	\N	Ns	2026-01-21 04:30:08.272+05:45	2026-01-21 04:30:08.272+05:45	\N
5f6941d0-429b-4877-b487-8722ae61de4c	57c19e8e-946b-4195-b6e8-b44d9958dd0c	Child 1	2014-01-03	Female	Grade 1	Peanut Allergy	\N	\N	2026-01-24 10:32:23.664+05:45	2026-01-24 10:32:23.664+05:45	\N
\.


--
-- Data for Name: face_embeddings; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.face_embeddings (id, person_id, person_type, faiss_index, created_at, image_hash) FROM stdin;
1	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	0	2026-01-15 11:29:02	d6c50c0a863287251bc0d52197333e39
2	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	1	2026-01-15 11:29:03	92ca6778c9bbf5419d7648d3a735a4da
3	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	2	2026-01-15 11:29:04	7a9ae66a480db33582554476f1d5e409
4	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	3	2026-01-15 11:29:05	27ef21c7712686f3c6ac8334a6842c50
5	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	4	2026-01-15 11:29:07	61bab1ce9d2aa37d6760aeeffa38ef66
6	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	5	2026-01-15 11:29:08	bdff7cb376f6ae8bc2f6b7168f8f3212
7	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	6	2026-01-15 11:29:10	0830f0b915ebf97073d3d564860e8494
8	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	7	2026-01-15 11:29:11	39d24421f3ed4fdf7a99b3aa3153da05
9	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	8	2026-01-15 11:29:12	b83f58540baf934d3fa77ce5f99155b6
10	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	9	2026-01-15 11:29:13	90c76c447a60df352a7082adbdaac3f3
11	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	10	2026-01-15 11:29:14	6db54436cbe80b02161514c51f29c0e8
12	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	11	2026-01-15 11:29:16	c13fe2b92334bd9e53064f3398ada504
13	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	12	2026-01-15 11:29:17	185293c5824bcfaca8c65a5f2a8acdeb
14	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	13	2026-01-15 11:29:18	bdf2179c049347f60381fdc070e4a011
15	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	14	2026-01-15 11:29:19	52c44c345dc893ae28ed033c74a1cc2a
16	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	15	2026-01-15 11:29:21	60f65fc53ecef6d96b6cd6c680bb7f4a
17	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	16	2026-01-15 11:29:22	d344ce13b5cb41e2f9528ebbc0d9a345
18	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	17	2026-01-15 11:29:23	2e7242c7f13abc139860e78df23ba5d8
19	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	18	2026-01-15 11:29:24	885c8b43400f4d84469f1355d39e0e68
20	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	19	2026-01-15 11:29:25	436bd929cc34b706976736db87a19589
21	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	20	2026-01-15 11:35:48	aa6fdbdd6b365189aed4f2c30307ccf6
22	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	21	2026-01-15 11:35:50	c5dbc8bcf82538a11b47cd3edcda9842
23	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	22	2026-01-15 11:35:51	21f105bccd56675075fde9a45b5a0601
24	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	23	2026-01-15 11:35:52	62a48f849a0b291dde1346a198672f4e
25	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	24	2026-01-15 11:35:53	6c390f4480533655dff9e2658ce09b7f
26	b1257038-ce0a-3105-2c74-f7e7803d46d9	unknown	25	2026-01-15 11:44:30	145c14628984005f7889368e48a47230
27	b1257038-ce0a-3105-2c74-f7e7803d46d9	unknown	26	2026-01-15 11:44:31	d9b75f2b4bf00bf37ebe97b762270d02
28	b1257038-ce0a-3105-2c74-f7e7803d46d9	unknown	27	2026-01-15 11:44:32	a92dd543217ac28ec02518c96e1c6c68
29	b1257038-ce0a-3105-2c74-f7e7803d46d9	unknown	28	2026-01-15 11:44:33	b998c11899700923529521e85d15db35
30	b1257038-ce0a-3105-2c74-f7e7803d46d9	unknown	29	2026-01-15 11:44:33	dc20ed276d78eec6b0e6308da623326a
31	b1257038-ce0a-3105-2c74-f7e7803d46d9	unknown	30	2026-01-15 11:44:34	51d9173ec69f41c4a18ecf8eb3839b9c
32	b1257038-ce0a-3105-2c74-f7e7803d46d9	unknown	31	2026-01-15 11:44:35	1c989819d05bcef7a199d0e4f9d41bfa
33	b1257038-ce0a-3105-2c74-f7e7803d46d9	unknown	32	2026-01-15 11:44:36	4b83a29aeac16412eba9c8f7ba2fc1ef
34	b1257038-ce0a-3105-2c74-f7e7803d46d9	unknown	33	2026-01-15 11:44:37	35dd19e5b289f84af60d3139a2d120e8
35	b1257038-ce0a-3105-2c74-f7e7803d46d9	unknown	34	2026-01-15 11:44:38	54d8d4b1114fbddc36e763de251b44c2
36	b1257038-ce0a-3105-2c74-f7e7803d46d9	unknown	35	2026-01-15 11:44:39	bf1bab2c2746e648a69591cba9f8b85a
37	b1257038-ce0a-3105-2c74-f7e7803d46d9	unknown	36	2026-01-15 11:44:40	f6130492898a2706a67303ac22cea897
38	b1257038-ce0a-3105-2c74-f7e7803d46d9	unknown	37	2026-01-15 11:44:42	255c72adea91a9ec8e7603cbf0e73a12
39	b1257038-ce0a-3105-2c74-f7e7803d46d9	unknown	38	2026-01-15 11:44:42	9304b34063656ace884ad361c8a670e8
40	b1257038-ce0a-3105-2c74-f7e7803d46d9	unknown	39	2026-01-15 11:44:43	a240082c35d84d509915d152dbb8bacd
41	b1257038-ce0a-3105-2c74-f7e7803d46d9	unknown	40	2026-01-15 11:44:44	411379d766ec049c2ac40cd9ee7ae493
42	b1257038-ce0a-3105-2c74-f7e7803d46d9	unknown	41	2026-01-15 11:44:45	249b50df5e2370fe9e5557d816be28f5
43	b1257038-ce0a-3105-2c74-f7e7803d46d9	unknown	42	2026-01-15 11:44:46	6324c5d8dff449dae279a0bc45e82f80
44	b1257038-ce0a-3105-2c74-f7e7803d46d9	unknown	43	2026-01-15 11:44:47	b073ba7ce708de86f74aab13b73de064
45	b1257038-ce0a-3105-2c74-f7e7803d46d9	unknown	44	2026-01-15 11:44:48	f6c574702b4e1f7e33593bb19a686b91
46	b1257038-ce0a-3105-2c74-f7e7803d46d9	unknown	45	2026-01-15 11:49:15	6400673c1b139dfbab9d1f8b51cbab75
47	b1257038-ce0a-3105-2c74-f7e7803d46d9	unknown	46	2026-01-15 11:49:17	ed6e149a695c174ab2b21139d5ada6d4
48	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	47	2026-01-16 06:05:52	0eac62bb994e48db084eff083e4b0a18
49	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	48	2026-01-16 06:05:53	4aef6fab50575d73bf80d4a98498031e
50	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	49	2026-01-16 06:05:54	ac193dd18eac50561dc4d4129bfeb836
51	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	50	2026-01-16 06:05:55	50f64caa454e2741e0fb2cf858e920ce
52	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	51	2026-01-16 06:05:56	bf1572aae1e8c430f5eaca754d45ddc6
53	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	52	2026-01-16 06:05:57	364b9b0df9e515433aea9379e446d148
54	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	53	2026-01-16 06:05:58	5fe66c703e0425b5bd5d789152c706f8
55	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	54	2026-01-16 06:05:58	0a7d0130241d62351eb87e8d34ca2634
56	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	55	2026-01-24 04:27:04	77ae8dc157298eca21bd6431aff8ac07
57	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	56	2026-01-24 04:27:05	0f21aefe5b8b6453551318643059e1ff
58	79571a47-72dc-a0aa-542f-71ce505aa254	unknown	57	2026-01-24 06:49:21	1948b57f9a49e6307e8d1082d8d8449c
\.


--
-- Data for Name: face_persons; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.face_persons (person_id, name, created_at, updated_at, metadata) FROM stdin;
b1257038-ce0a-3105-2c74-f7e7803d46d9	Kripa Khanal	2026-01-15 17:29:30.126233	2026-01-15 17:34:16.995905	{"old_person_id": "211247", "legacy_person_id": "211247"}
79571a47-72dc-a0aa-542f-71ce505aa254	Prabesh raj Pant	2026-01-15 17:14:02.132561	2026-01-24 12:34:21.500255	{"old_person_id": "211223", "legacy_person_id": "211223"}
211247	211247	2026-02-05 10:57:48.781228	2026-02-05 10:57:48.781229	{}
211223	211223	2026-02-05 10:57:48.812069	2026-02-05 10:57:48.81207	{}
\.


--
-- Data for Name: parent_profiles; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.parent_profiles (id, "userId", "createdAt", "updatedAt") FROM stdin;
515bb1b8-4efb-49cd-9cae-df4e8815f932	2a9aa2cd-30c6-4789-ad48-47bc8ead7594	2026-01-21 04:30:08.246+05:45	2026-01-21 04:30:08.246+05:45
ef8a26d3-0cc0-4935-9b47-585ade5e93c2	0d336659-ecad-4f5b-a8bb-e975c95a976e	2026-01-21 15:48:43.129+05:45	2026-01-21 15:48:43.129+05:45
57c19e8e-946b-4195-b6e8-b44d9958dd0c	f4a0010b-b224-4e79-9b1e-8144f68a46a9	2026-01-24 10:32:23.657+05:45	2026-01-24 10:32:23.657+05:45
\.


--
-- Data for Name: pickup_authorizations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.pickup_authorizations (id, "childId", "authorizedPersonName", "authorizedPersonPhone", relationship, "idProofType", "idProofPhotoUrl", "consentDaycarePolicies", "emergencyMedicalConsent", "createdAt", "updatedAt") FROM stdin;
8820af77-9e6b-4643-9f8f-f141242c86b4	049ba0b0-a07f-4050-83a3-8d2549246a52	prabesh raj pant	+9779864772330	Father	Driver's License	\N	t	t	2026-01-21 04:30:08.279+05:45	2026-01-21 04:30:08.279+05:45
c559117a-60e1-4cb8-8ded-66d0d73284c1	11b8a1a6-e94f-4f83-a0fa-0d39665c5f36	prabesh pant	9864772330	Mother	National ID Card	8e2c8a56-0fc7-408d-b3c0-73e20c68bc4b	t	t	2026-01-21 15:48:43.157+05:45	2026-01-21 15:48:43.867+05:45
9a54f4a2-3c84-421b-a5ce-acf95d214db4	5f6941d0-429b-4877-b487-8722ae61de4c	Authorized Guy 1	9863331599	Sister	Driver's License	0cedc3fc-9040-4612-8275-f475dd3b7366	t	t	2026-01-24 10:32:23.668+05:45	2026-01-24 10:32:24.682+05:45
\.


--
-- Data for Name: recognition_history; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.recognition_history (id, person_id, person_type, confidence, "timestamp", source) FROM stdin;
\.


--
-- Data for Name: refresh_tokens; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.refresh_tokens (id, "userId", "tokenHash", "deviceId", "deviceName", "userAgent", ip, "expiresAt", "createdAt", "updatedAt") FROM stdin;
193b406c-b759-4b6e-a82e-c20c0129c096	8e2fd794-3703-4cee-bcf6-bdcb378158db	7aaaebcfeb0c28d6602198cdda496ca8aaa65e0d8e27186fc6ab1aad03f707fd	0b1bd5da-5f79-4a9d-8564-a525b583e226	\N	\N	\N	2026-02-20 04:03:41.938+05:45	2026-01-21 04:03:41.939+05:45	2026-01-21 04:03:41.939+05:45
fa45d298-2a85-40e3-8dc2-6aaf2b4d16fe	8e2fd794-3703-4cee-bcf6-bdcb378158db	93d64c61c24abac2bcf5e7f0a4b0ab3b0e1b5c40908f31627fe56df56d4f7f7f	5b40573a-8469-4af4-b18a-251ecad62eb5	\N	\N	\N	2026-02-20 04:13:13.858+05:45	2026-01-21 04:13:13.86+05:45	2026-01-21 04:13:13.86+05:45
014a3a52-62ee-475c-82ed-a6b8e3eea303	ff2b01c7-d4a7-4184-907d-a484057e2e1d	fb964260f217880cf4df387a60b755b449afc2d9ecf407b3c80dcb5aabfaa120	ae6f5805-2e45-4580-a655-697cf1e92946	\N	\N	\N	2026-02-20 15:40:52.187+05:45	2026-01-21 15:40:52.187+05:45	2026-01-21 15:40:52.187+05:45
779d59dc-dc07-471c-98ba-221c089b6760	8ee15649-1797-47ed-a86f-cdfd6ce8977b	7e63969bdbadb1711dacad146668f7f7bc5da1f135443da66bf1ecd1882b1e44	0d7f5157-7f02-45cc-8653-c39086031ced	\N	\N	\N	2026-02-20 15:42:07.391+05:45	2026-01-21 15:42:07.391+05:45	2026-01-21 15:42:07.391+05:45
a73dafa3-1b1b-4de7-a3ec-922bda537ac3	6fe5c789-d288-48fd-a1fe-b4396392f214	8c44ac2eebe81ce726eed80f91b7f3eea8a7b59e76e4c8d86c51cd815feb8846	1d1fe93c-0819-4f32-bb03-f929cc8d8ea6	\N	\N	\N	2026-02-20 15:45:41.761+05:45	2026-01-21 15:45:41.761+05:45	2026-01-21 15:45:41.761+05:45
2a3532f3-bf83-495e-89cb-47afd929c5f7	0d336659-ecad-4f5b-a8bb-e975c95a976e	1ec7a09d1566d4f9ae965f7420470a0b58549d8353a7eb5d18b70c933cec531d	35c289fd-6c57-472e-aaa4-51511cdef7c0	\N	\N	\N	2026-02-20 15:48:43.559+05:45	2026-01-21 15:48:43.56+05:45	2026-01-21 15:48:43.56+05:45
88cfb967-3018-4f6d-b074-6994886ea4ad	8e2fd794-3703-4cee-bcf6-bdcb378158db	7f0a62f8b571135088d37487e9f27d30a416006dfd5c51642a9f1b299afe2c4c	118566bc-e557-4d3c-96d3-df20508b72e0	\N	\N	\N	2026-02-20 16:05:46.442+05:45	2026-01-21 16:05:46.445+05:45	2026-01-21 16:05:46.445+05:45
3a9fb89a-8798-4c51-908e-7bffae1ffc81	8e2fd794-3703-4cee-bcf6-bdcb378158db	681ca0ed9419bf7932de24296bd7b6308dd2f26ce579bcca48d51cd59baea4db	70d90ad2-c76a-466e-a7fb-a072f18f066c	\N	\N	\N	2026-02-20 16:14:46.612+05:45	2026-01-21 16:14:46.615+05:45	2026-01-21 16:14:46.615+05:45
3b542b76-0e80-4cf3-8595-ee2586bf8d4f	8e2fd794-3703-4cee-bcf6-bdcb378158db	f801ccd10bfaea8a280b42d6665f058a13dc4a9a6d65f0b22888ae9c93810248	afddfbfa-441e-4e70-9055-37df90920772	\N	\N	\N	2026-02-20 16:20:20.887+05:45	2026-01-21 16:20:20.889+05:45	2026-01-21 16:20:20.889+05:45
561595ea-16ae-4394-b333-4aaa950c8d50	8e2fd794-3703-4cee-bcf6-bdcb378158db	7fa8a0d1428963c01b25616f1caa14995fd498fd5aa95e4db37e9d308acfa256	a12593c5-8ecc-4129-935e-d6bd068ea42c	\N	\N	\N	2026-02-20 16:44:33.055+05:45	2026-01-21 16:44:33.057+05:45	2026-01-21 16:44:33.057+05:45
cb6f79c2-6d2d-40d1-95fb-e74abe63927b	8e2fd794-3703-4cee-bcf6-bdcb378158db	fa23855abd5f987410856b5c98866417e90bc749a0efece4edbaf621767b601d	f8749c44-aa37-47aa-9ccd-daa95eff7bec	\N	\N	\N	2026-02-20 16:53:21.713+05:45	2026-01-21 16:53:21.715+05:45	2026-01-21 16:53:21.715+05:45
38ad6754-ddeb-4384-ba17-668b292d1c95	2a9aa2cd-30c6-4789-ad48-47bc8ead7594	cbed3300b8e35a86e5f7fc25363f39c72c1897d2f7f216e55529cd28e842a583	766a13e1-0e4b-43f4-a0c7-3ac7afabeb5f	\N	\N	\N	2026-02-20 16:57:38.884+05:45	2026-01-21 16:57:38.884+05:45	2026-01-21 16:57:38.884+05:45
aca4be19-7eb8-4a2f-9055-ef2a6347e9de	2a9aa2cd-30c6-4789-ad48-47bc8ead7594	3374ec3b7aa34616592327131a7e9700da0dd6f8647ae1de502aba1ce344e9bc	e87c073a-b4cc-4a85-b0d4-e13a9ca48777	\N	\N	\N	2026-02-20 17:01:29.696+05:45	2026-01-21 17:01:29.698+05:45	2026-01-21 17:01:29.698+05:45
38dd6d63-637f-45dc-aac0-aca07fc29664	8e2fd794-3703-4cee-bcf6-bdcb378158db	eba549818a86cdc5e9d5f0b039d9bffb92de6cb148927d1627025fdf57c6f51e	a31c8d8b-f1d8-4b52-a0ee-6ebaee45e38c	\N	\N	\N	2026-02-20 17:33:19.097+05:45	2026-01-21 17:33:19.099+05:45	2026-01-21 17:33:19.099+05:45
5cc8508e-6257-4169-b3f2-837ae2f1767e	2a9aa2cd-30c6-4789-ad48-47bc8ead7594	7088003db456b164d717b96257a0facac651e08eef4ceeb44f49fd197c76e642	6fef48fe-62fd-4acd-b99c-975019d0e4d3	\N	\N	\N	2026-02-20 21:15:11.488+05:45	2026-01-21 21:15:11.488+05:45	2026-01-21 21:15:11.488+05:45
a29c8331-6571-42b2-bbce-d336b1c71380	8e2fd794-3703-4cee-bcf6-bdcb378158db	86aac16fb7830eac50253b999f109df1a00508faffd7220ac752f7d24ff83e7e	44f51317-8269-4bdc-8614-dd78149bde4b	\N	\N	\N	2026-02-20 21:29:26.705+05:45	2026-01-21 21:29:26.705+05:45	2026-01-21 21:29:26.705+05:45
33e5f080-8c32-45be-8e78-9e1127f7e382	2a9aa2cd-30c6-4789-ad48-47bc8ead7594	c8043d46a77a55e812d1088888dcd6d24e3ec29d871eb2c37dd71881a2c1917b	14f82de2-b02a-4650-849f-feed16d6c7a8	\N	\N	\N	2026-02-20 22:16:21.936+05:45	2026-01-21 22:16:21.936+05:45	2026-01-21 22:16:21.936+05:45
4cbc8d21-1285-43d5-9484-9216b0a12be6	8e2fd794-3703-4cee-bcf6-bdcb378158db	426c3af353e22778e5f5795961caff7af800e6244cc8e4eae19d07a6fcbd1271	device_1769012806538	\N	\N	\N	2026-02-20 22:24:09.813+05:45	2026-01-21 22:24:09.815+05:45	2026-01-21 22:24:09.815+05:45
2700a59d-27d3-4a6a-938b-f4058e1f6ce6	8e2fd794-3703-4cee-bcf6-bdcb378158db	94764d073fd6c5e8070bbc4be485cfe87d6b732b7a490b1eaf551f5421f900e4	device_1769012806538	\N	\N	\N	2026-02-21 13:03:02.18+05:45	2026-01-22 13:03:02.181+05:45	2026-01-22 13:03:02.181+05:45
0fc258fb-f556-45e3-87a2-1288d9a26514	8e2fd794-3703-4cee-bcf6-bdcb378158db	5cc2332a31185df679cef204cc0431e55316ff76874c6b34278e254edcaad48f	device_1769012806538	\N	\N	\N	2026-02-21 14:24:44.773+05:45	2026-01-22 14:24:44.773+05:45	2026-01-22 14:24:44.773+05:45
7d731c9b-c0dd-4f8a-89dd-5b92c3a77c6d	8e2fd794-3703-4cee-bcf6-bdcb378158db	a72190fa0e9392078eb13e57bbb274ae8a1e9233487b1762be2150bfa567740d	device_1769012806538	\N	\N	\N	2026-02-22 16:26:45.435+05:45	2026-01-23 16:26:45.436+05:45	2026-01-23 16:26:45.436+05:45
c2a201c0-69ed-4dda-b446-31efe5941bab	4d137f7f-a988-46f4-87e4-16f8742be7b3	3f4341edaf3d3200dbd7ac6d576c186ac2d8e3f2d9d080850e25573c5d365532	51db7e9e-dc83-40e4-bc56-dfec14468128	\N	\N	\N	2026-02-22 16:52:18.7+05:45	2026-01-23 16:52:18.701+05:45	2026-01-23 16:52:18.701+05:45
04a9a326-43ef-47e5-b532-dc10992ea3dd	1e0d2a92-3fb1-41a8-a3e7-5630060bbe13	a9ad6188580ad6eb6517dd305281ad1d4059cfda1e700b4d58bdbd8e1f324492	4dbeb31a-4416-4f4e-b7a1-83ebd91ec7ad	\N	\N	\N	2026-02-22 17:36:29.12+05:45	2026-01-23 17:36:29.12+05:45	2026-01-23 17:36:29.12+05:45
5a103e3c-f4c1-4b0f-bc02-2e132a9fa9ce	4d137f7f-a988-46f4-87e4-16f8742be7b3	8e62b5f0de8378f1754ed88125262f48468927cfdec3930ed289baeafd0016f9	47418712-d8eb-4096-8298-501ec58c316f	\N	\N	\N	2026-02-22 18:11:26.126+05:45	2026-01-23 18:11:26.137+05:45	2026-01-23 18:11:26.137+05:45
3ad0a2e1-6310-4aa4-9148-5ef461bb5ecd	4d137f7f-a988-46f4-87e4-16f8742be7b3	347ffb3e3676541954137749ec8a751874088ec185c70ca4e91f427ec98552ae	cbc32fe1-ef56-4bc3-b180-28118fecf27d	\N	\N	\N	2026-02-22 18:21:26.252+05:45	2026-01-23 18:21:26.254+05:45	2026-01-23 18:21:26.254+05:45
31671182-4536-423c-bfdc-2865adad4b83	4d137f7f-a988-46f4-87e4-16f8742be7b3	341bd74983a6c7412e79541f2713390627eb88ae17b1f8e1bb6234941634ddff	497700f3-ead9-4708-a036-3f9580d3a16f	\N	\N	\N	2026-02-22 18:50:56.271+05:45	2026-01-23 18:50:56.273+05:45	2026-01-23 18:50:56.273+05:45
2b52682d-3cf5-4706-b61b-cd5dab1efd4c	4d137f7f-a988-46f4-87e4-16f8742be7b3	67cb0c8d65da726a2921f4539649fba4fbd485777a790158a4ca6db72be31d74	20ccf253-4415-468e-88f7-95030139fd26	\N	\N	\N	2026-02-22 18:51:04.452+05:45	2026-01-23 18:51:04.452+05:45	2026-01-23 18:51:04.452+05:45
29fddae8-1e8e-47ab-98f7-9e654ce852bc	4d137f7f-a988-46f4-87e4-16f8742be7b3	3b950e7a08b19e6cc550f0bba9603afcf18edaec8d20e587cedd9d08311aa77f	ca9eaf66-c99e-48db-a4f0-530f4b2a9d80	\N	\N	\N	2026-02-22 18:57:52.189+05:45	2026-01-23 18:57:52.189+05:45	2026-01-23 18:57:52.189+05:45
4ed3b7d1-83d9-45fe-bf17-5ab2ae8fc597	2a9aa2cd-30c6-4789-ad48-47bc8ead7594	a10914dc8ac7305bc60d2f8258ad6c205ef485614b97f30d5c81265f572792f1	18e829ac-bf6c-4e81-a973-3030b3561583	\N	\N	\N	2026-02-22 19:18:22.065+05:45	2026-01-23 19:18:22.065+05:45	2026-01-23 19:18:22.065+05:45
868a1653-32dd-44e5-b737-b7f45b15ecf2	2a9aa2cd-30c6-4789-ad48-47bc8ead7594	2ccff535db9944f710dceb919fad820d68b25c3162471c03eacc61c1a6652336	43d817e5-f2a9-4340-a191-743c467de102	\N	\N	\N	2026-02-22 19:53:20.185+05:45	2026-01-23 19:53:20.187+05:45	2026-01-23 19:53:20.187+05:45
b5b46e3b-d394-4b85-9c13-aa556f2fc557	8e2fd794-3703-4cee-bcf6-bdcb378158db	5e25ad2c780253059819e422dfbf0d9af2677b8abaf09ea50aea56d50a9f707c	device_1769012806538	\N	\N	\N	2026-02-22 22:05:10.427+05:45	2026-01-23 22:05:10.428+05:45	2026-01-23 22:05:10.428+05:45
55bc7377-e300-4c31-9a27-a5b7f70a0b8f	f4a0010b-b224-4e79-9b1e-8144f68a46a9	91bd5902bc8372a90b134494d3b66527baff750b64e29fdd86e126e5151899ec	a68ce1d2-817c-4227-a2d2-2d50653d5e7e	\N	\N	\N	2026-02-23 10:32:24.239+05:45	2026-01-24 10:32:24.239+05:45	2026-01-24 10:32:24.239+05:45
134fa4ed-1046-4d73-8276-41374e512b37	23b18a7f-3e1b-4f69-9c2f-869986bd0a9f	2e2afa6ecbaec3060d45b88e07f9cdb1c7bb6ae80b7845d72db7b800445d2ebe	5408cf3a-423f-43cc-90de-10f551446302	\N	\N	\N	2026-02-23 10:37:28.628+05:45	2026-01-24 10:37:28.628+05:45	2026-01-24 10:37:28.628+05:45
0569a5fb-4b13-45c9-9319-22449168d1c9	23b18a7f-3e1b-4f69-9c2f-869986bd0a9f	9a665d60c5fcbc8c382e364b719f3b128a507918628f5e9f4ea04a995cf81dae	02e3f75e-94d4-46ab-b779-72c5d809f94e	\N	\N	\N	2026-02-23 10:37:50.349+05:45	2026-01-24 10:37:50.35+05:45	2026-01-24 10:37:50.35+05:45
2597012b-deb0-4ce9-b599-a73a59b556bb	2a9aa2cd-30c6-4789-ad48-47bc8ead7594	8171f00f660abfd9c091be5849a4d142f2c48292108a55e8037db8ae60c545d4	0a119ec7-9716-4f1f-8f6f-3f0d911a69a0	\N	\N	\N	2026-02-23 12:30:29.315+05:45	2026-01-24 12:30:29.315+05:45	2026-01-24 12:30:29.315+05:45
8c2c8bb2-06a5-4226-907c-84e4cdb50ebd	8e2fd794-3703-4cee-bcf6-bdcb378158db	402426b72a1ea0886af9230b78406fffa7d82a15f371894ef4eaf437189a9c39	07fe5873-5422-46b3-a58a-26158dde8916	\N	\N	\N	2026-03-08 19:40:01.918+05:45	2026-02-06 19:40:01.919+05:45	2026-02-06 19:40:01.919+05:45
184a6dd9-f7f4-4c40-95db-2c99d50409fb	8e2fd794-3703-4cee-bcf6-bdcb378158db	2c2f0b2406e8f905b6f5c8e999fde0347af7ac0e9e7960039703fcde4e54fdc9	07fe5873-5422-46b3-a58a-26158dde8916	\N	\N	\N	2026-03-08 19:40:01.933+05:45	2026-02-06 19:40:01.933+05:45	2026-02-06 19:40:01.933+05:45
69c2aa7e-185e-4681-805d-5ab9fee9f2d6	8e2fd794-3703-4cee-bcf6-bdcb378158db	7d099e4156c6080b7f489c96ecafc7fdefbf745bf1fb0ff5b94dcf2e267a1b89	dede7b9f-237f-45f6-a808-84cf80718796	\N	\N	\N	2026-03-08 20:17:28.834+05:45	2026-02-06 20:17:28.837+05:45	2026-02-06 20:17:28.837+05:45
824fe5ef-197d-4294-a5be-0627c8623c2a	8e2fd794-3703-4cee-bcf6-bdcb378158db	db8fd22bc37e9302ede9305027d9f904039445a30a53a150d845c80da732bf99	dede7b9f-237f-45f6-a808-84cf80718796	\N	\N	\N	2026-03-08 20:17:28.853+05:45	2026-02-06 20:17:28.853+05:45	2026-02-06 20:17:28.853+05:45
591a90b5-0007-4024-81e9-89f6d2768fab	8e2fd794-3703-4cee-bcf6-bdcb378158db	1b56bee1f004f6c4fd3a65fe3a6e89b513ca056b3240ecc7b2c45ab1085ba73a	dede7b9f-237f-45f6-a808-84cf80718796	\N	\N	\N	2026-03-08 20:17:28.856+05:45	2026-02-06 20:17:28.856+05:45	2026-02-06 20:17:28.856+05:45
ed818676-7cee-40b8-9da9-27707d2b3b34	8e2fd794-3703-4cee-bcf6-bdcb378158db	199db7b3054b5eb58c5aa63ef3bc52be3c8a793f9881d60d0c67538ae7c6f386	5399ff19-1747-43d1-ae64-be233802d8db	\N	\N	\N	2026-03-08 20:38:57.074+05:45	2026-02-06 20:38:57.08+05:45	2026-02-06 20:38:57.08+05:45
212c3e6f-c3a5-43d6-b51d-b07432bbd059	4c400482-4c4f-4cba-afe0-894597b7bef3	edd47f4ec9b1b60a367512a848d86931242bdcb9029e620db131cb2256500a75	be312f4a-a751-40b2-931f-39ab9989e417	\N	\N	\N	2026-03-09 10:57:33.779+05:45	2026-02-07 10:57:33.78+05:45	2026-02-07 10:57:33.78+05:45
0f50d7f6-0c33-49b8-813b-940dfa04ec4f	4c400482-4c4f-4cba-afe0-894597b7bef3	63588b8159307b6e809f1dfcba65b888b2ae0ae91b890003e5d9ac0015261057	be312f4a-a751-40b2-931f-39ab9989e417	\N	\N	\N	2026-03-09 10:57:33.784+05:45	2026-02-07 10:57:33.784+05:45	2026-02-07 10:57:33.784+05:45
\.


--
-- Data for Name: secure_files; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.secure_files (id, "originalName", "storedName", "fileCategory", "mimeType", "fileSize", "uploadedBy", "entityType", "entityId", "fileHash", "accessLevel", "isActive", "deletedAt", "createdAt", "updatedAt") FROM stdin;
ed3ebc08-8ae3-4a43-9321-b8cda4e1b13c	61f04e12-a567-4509-8274-1d65aeb39cd9.jpeg	1768989642024_ff7219655c6ac56d2f3f33e8834feeb50471c645012e244fd987f71d663359fc.jpeg	certifications	image/jpeg	52480	6fe5c789-d288-48fd-a1fe-b4396392f214	CaregiverCertification	4f986df3-705e-48eb-a35f-5d851155fcc9	570fcb1a80988200b163a3bb45c5b33315c45d64e8287cbdb360f4dfde6c103c	caregiver	t	\N	2026-01-21 15:45:42.041+05:45	2026-01-21 15:45:42.055+05:45
8e2c8a56-0fc7-408d-b3c0-73e20c68bc4b	1196926e-99ab-4397-a27d-7fa352743a44.jpeg	1768989823647_d42237a217ff3583669bb17df0af6090dd237c01af92c3fb4e46cf3231a357c4.jpeg	idProofs	image/jpeg	388617	0d336659-ecad-4f5b-a8bb-e975c95a976e	PickupAuthorization	c559117a-60e1-4cb8-8ded-66d0d73284c1	15a88d843eab04cf88836502400aa180031d2dfbf8462aea80f1fceab029e10b	parent	t	\N	2026-01-21 15:48:43.86+05:45	2026-01-21 15:48:43.86+05:45
017e686f-2488-4635-b2ed-eb466b97a69a	e3096e8f-81b4-4432-bd5c-338e1b1810ce.jpeg	1768989160045_b7d8b4902697b9bf4f270e01a7d2fbd73c2a7a87a19c99f766d1d107a3cb1648.jpeg	profilePhotos	image/jpeg	24092	8e2fd794-3703-4cee-bcf6-bdcb378158db	User	8e2fd794-3703-4cee-bcf6-bdcb378158db	cb933d9ff68aa64bb279ef46670589f29595484a895dcfefb5ea066458d7f0a2	public	f	2026-01-21 16:15:03.405+05:45	2026-01-21 15:37:40.079+05:45	2026-01-21 16:15:03.408+05:45
ded3da7f-5c13-4655-b402-88159c0835bb	6400ff21-2136-461b-bde2-c71d5c5477f8.jpeg	1768991403358_2b9de738a115b242cf719838586eafe18a3f7f0217ff2c5f322d7ce53e983814.jpeg	profilePhotos	image/jpeg	34175	8e2fd794-3703-4cee-bcf6-bdcb378158db	User	8e2fd794-3703-4cee-bcf6-bdcb378158db	86605012515998671027306457eef96b485a6a615992e7ba33c0455515c97896	public	f	2026-01-21 16:44:56.019+05:45	2026-01-21 16:15:03.432+05:45	2026-01-21 16:44:56.019+05:45
713f07c0-1d57-46b6-bbcc-75d2b9879ed2	fdc15c41-7233-4c28-8beb-034c3d5ae877.jpeg	1768993195990_a87ba594e44d5ee26dd5addd815e63ee0229c695930ac740d27b0470b65c0663.jpeg	profilePhotos	image/jpeg	24092	8e2fd794-3703-4cee-bcf6-bdcb378158db	User	8e2fd794-3703-4cee-bcf6-bdcb378158db	cb933d9ff68aa64bb279ef46670589f29595484a895dcfefb5ea066458d7f0a2	public	f	2026-01-21 16:46:00.814+05:45	2026-01-21 16:44:56.026+05:45	2026-01-21 16:46:00.814+05:45
fb753075-3789-4bca-a8fa-734c5ce2d1d2	ed2e16c5-2e6f-43c4-b37d-9642ef82dffc.jpeg	1768993260514_954fbeb728edb34662d5dd5023a9c8f2e5308dcf200b113ad8d1f00f23bd6035.jpeg	profilePhotos	image/jpeg	726123	8e2fd794-3703-4cee-bcf6-bdcb378158db	User	8e2fd794-3703-4cee-bcf6-bdcb378158db	8141cd9761ee79b796c70a0ccbf34a8e3b917f808ff2525987c86055607fefb9	public	f	2026-01-21 16:46:33.796+05:45	2026-01-21 16:46:00.818+05:45	2026-01-21 16:46:33.796+05:45
179e2ce8-5a87-4167-9469-15ae71d2271b	f9d4b79b-8b8d-4b62-8353-aa9bb767e5c5.jpeg	1768993583403_de6dc4171a0a404a40c16bd3566ec40c6336f9f4756f12af4c13e7d767bcb373.jpeg	certifications	image/jpeg	52480	8e2fd794-3703-4cee-bcf6-bdcb378158db	CaregiverCertification	3db2b19c-26a9-414e-acae-320f62fb1e96	570fcb1a80988200b163a3bb45c5b33315c45d64e8287cbdb360f4dfde6c103c	caregiver	t	\N	2026-01-21 16:51:23.457+05:45	2026-01-21 16:51:23.487+05:45
a614c30b-71bf-4f0f-97e7-03ac8c0eba6e	8ac224c3-eb7b-4bf6-88fd-e021d6cb712c.jpeg	1768993816270_67864bbf42fc25f9f7f6fc697aeb4f21c877214f9febabed6416fc0d5a5a5e7e.jpeg	certifications	image/jpeg	811270	8e2fd794-3703-4cee-bcf6-bdcb378158db	CaregiverCertification	f305eca0-0a99-4661-bdaf-db3fd3b8a13c	a440a6621505d5f726691abd41e7e8a334b7f0e756a21046db0b41ef7448653b	caregiver	t	\N	2026-01-21 16:55:16.582+05:45	2026-01-21 16:55:16.596+05:45
1d2ea790-0489-406f-a47b-17b955cf3590	c7ecf09c-ff0f-4e07-982d-b21aa6101386.jpeg	1769009344176_c0fbc60de3696a40fb1911c25570f4dd71f02a7397505d377f674f367d281c7e.jpeg	certifications	image/jpeg	159688	8e2fd794-3703-4cee-bcf6-bdcb378158db	CaregiverCertification	c0ee32b6-965b-42ff-aa86-4d998a0fdfff	b6fe6c295aebaa967f729ef6593c1db11ea22899aeb80bcf1ee9a2da5a51968d	caregiver	t	\N	2026-01-21 21:14:05.38+05:45	2026-01-21 21:14:05.4+05:45
8a694710-755f-4d3e-bfc1-d18c7af4ca6d	0f8ccbd1-b0f7-4fe4-a753-9b8eaf4021a8.jpeg	1768994653474_e453389e028c08ee4eab33622ef274eee4fc6a9758328e56c5b88fd2b3dc0cc3.jpeg	profilePhotos	image/jpeg	514812	2a9aa2cd-30c6-4789-ad48-47bc8ead7594	User	2a9aa2cd-30c6-4789-ad48-47bc8ead7594	31e185006c6d03df6556482d3f75d8ea7f01edc47248d9cc76f1b0a282a70f63	public	f	2026-01-21 21:15:51.61+05:45	2026-01-21 17:09:13.786+05:45	2026-01-21 21:15:51.61+05:45
af2be7c7-52ca-47c4-bf70-89250fbd5bfb	1396b509-b361-42c2-a5b4-712f640231ff.jpeg	1769009450147_d41eee4fb9a49afedb31cce37c62645fb6c91ad90e9e66ca478ee77112c644fa.jpeg	profilePhotos	image/jpeg	1996704	2a9aa2cd-30c6-4789-ad48-47bc8ead7594	User	2a9aa2cd-30c6-4789-ad48-47bc8ead7594	1429b80abbc58a447f21310ecbf3ec9fea4a0730701f5516195f1415bbb52b67	public	t	\N	2026-01-21 21:15:51.617+05:45	2026-01-21 21:15:51.617+05:45
d9a6be3b-10fb-4db4-bb84-d50ed85b3bbe	18d83fa7-b1e8-4384-88e9-e0758e66f794.jpeg	1768993293500_946181b9b0874d57c4e5c06f33d01fcbe5ba8feca7e9d0517fae92624c391c9d.jpeg	profilePhotos	image/jpeg	503583	8e2fd794-3703-4cee-bcf6-bdcb378158db	User	8e2fd794-3703-4cee-bcf6-bdcb378158db	debdfbda7a29e1cfb01e1eb851d7c981369359bb378174f41326a00c3fabe9dd	public	f	2026-01-23 19:46:56.619+05:45	2026-01-21 16:46:33.8+05:45	2026-01-23 19:46:56.62+05:45
aeee2dac-30d3-4878-8695-03540e5eb825	e1f94718-c06b-4b96-aad2-42f2f0db1c52.jpeg	1769176916561_92997a15fbb2af8287f0cc0919cbcacfd6b67075e92d0514f7c414ebac0cf6dc.jpeg	profilePhotos	image/jpeg	111324	8e2fd794-3703-4cee-bcf6-bdcb378158db	User	8e2fd794-3703-4cee-bcf6-bdcb378158db	671a5ca2185fccd9973b6c09bdf15f9d676af9ec760c64001a7b567d4371e8ad	public	t	\N	2026-01-23 19:46:56.627+05:45	2026-01-23 19:46:56.627+05:45
0cedc3fc-9040-4612-8275-f475dd3b7366	a146a5f5-713e-4acd-b457-85aefabb6667.jpeg	1769230044508_45f25495e36cda479a99bb19c8d0825baee483e64fd48c6925b725cde83526c2.jpeg	idProofs	image/jpeg	35140	f4a0010b-b224-4e79-9b1e-8144f68a46a9	PickupAuthorization	9a54f4a2-3c84-421b-a5ce-acf95d214db4	f4be45176b99c159acf458c8d4037f47077ad1f96ec58e792ccf832aaf85968e	parent	t	\N	2026-01-24 10:32:24.662+05:45	2026-01-24 10:32:24.662+05:45
17269d1a-999d-4df4-b2a7-21ccc1efc93b	13c96ec3-8460-4eba-b947-c9cc6c7f0ac6.jpeg	1769230164996_b1fd8c35975e1d85c5008a923a697a7706977ac77c6e0c828601531fb11afcf4.jpeg	profilePhotos	image/jpeg	38720	f4a0010b-b224-4e79-9b1e-8144f68a46a9	User	f4a0010b-b224-4e79-9b1e-8144f68a46a9	faaae2ff2d6e3b1d0356d3da86d27f256ccff9a88c9e2a29d5779e86c4f4b96d	public	t	\N	2026-01-24 10:34:25.037+05:45	2026-01-24 10:34:25.037+05:45
03ac2a3c-236d-4a13-a127-438d890319ef	83ec4d93-ea69-4ecf-a7a0-dcbde0d4d864.jpeg	1769230349130_1dd7e40aa1d661df72d9e9dee3229cd38260238e76c57ccd75ee5e5448c1d986.jpeg	certifications	image/jpeg	86071	23b18a7f-3e1b-4f69-9c2f-869986bd0a9f	CaregiverCertification	157a35d4-4278-4ec4-bc6f-09bf84cf1b00	6043314af9943b1931992960bb213155d8cd90235c01be640631c1314a06e374	caregiver	t	\N	2026-01-24 10:37:29.846+05:45	2026-01-24 10:37:29.858+05:45
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.users (id, "firstName", "middleName", "lastName", age, address, "phoneNumber", email, password, role, "createdAt", "updatedAt", "isActive", "profilePhotoUrl") FROM stdin;
ff2b01c7-d4a7-4184-907d-a484057e2e1d	Cv	\N	Ff	654	Gs	565694	qw@gmail.com	$2b$12$o0EyI7/DXqcpLoSfcXRQveJvhyO3nkgvL0DsaXE1tl7hPpBNltczm	Caregiver	2026-01-21 15:40:51.766+05:45	2026-01-21 15:40:51.766+05:45	t	\N
8ee15649-1797-47ed-a86f-cdfd6ce8977b	Uh7	\N	Yvvy	82	Cttctf	69869338	ppashinpant@gmail.com	$2b$12$F2NTzpGYN7NCj9MVQZqUoefgF2F8bDbcVevwfVDyOxPnfT7TqVDqm	Caregiver	2026-01-21 15:42:06.952+05:45	2026-01-21 15:42:06.952+05:45	t	\N
6fe5c789-d288-48fd-a1fe-b4396392f214	Cy	\N	Xt	28	Ochcoophoh	8638682	h@gmail.com	$2b$12$60PxxN3.p4U59IiGH2WqW.WnZdnhQl1DTxB1Xk3VO0vPIJgHIc.dy	Caregiver	2026-01-21 15:45:41.301+05:45	2026-01-21 15:45:41.301+05:45	t	\N
0d336659-ecad-4f5b-a8bb-e975c95a976e	Yvyv	\N	Gy	96	Ct	856895345	hhj@gmail.com	$2b$12$6SLbhpnZFR8eAvg9G6dhUO.spi2.ZbyLfyu/3kXC7jOOna4vfWrXm	Parent	2026-01-21 15:48:43.126+05:45	2026-01-21 15:48:43.126+05:45	t	\N
2a9aa2cd-30c6-4789-ad48-47bc8ead7594	Kripa	\N	Khanal	26	MNR	9864772330	kripakhanal54@gmail.com	$2b$12$8H7YfroBcYJUJAtNFJ6loeGs.7DFN9psn8gbEIUd.EbNd5piS52XW	Parent	2026-01-21 04:30:08.216+05:45	2026-01-21 21:15:51.626+05:45	t	af2be7c7-52ca-47c4-bf70-89250fbd5bfb
671c00ff-773b-4cc9-a9c4-e6676274323f	John	\N	Doe	21	Hdhdjjs	9864772334	accbackup570@gmail.com	$2b$12$kYnwO7.fduQZU2px34GZLu0lq6frLivGWYEVYkoH4IQGPrvl8nfCC	Admin	2026-01-21 15:32:01.988+05:45	2026-01-21 15:32:01.988+05:45	t	\N
4d137f7f-a988-46f4-87e4-16f8742be7b3	psps	\N	d	30	\N	9848811222	admin@gmail.com	$2b$12$09i7w6hx1UFAjTvAS.TrHuTumklQGYBwLItQGSMnIq72nknRv6eIW	Admin	2026-01-23 16:52:08.781+05:45	2026-01-23 16:52:08.781+05:45	t	\N
1e0d2a92-3fb1-41a8-a3e7-5630060bbe13	is	\N	de	30	\N	792347872384	ad@gmail.com	$2b$12$yf6zsp6XN.h.dnEePNtEv.n4m0ACJnuZLMkB7hUe.Cwis4TpK80qu	Admin	2026-01-23 17:36:23.999+05:45	2026-01-23 17:36:23.999+05:45	t	\N
f4a0010b-b224-4e79-9b1e-8144f68a46a9	Parent 1	\N	Test	42	Kathmandu	9863331499	parent1@gmail.com	$2b$12$HIvP1XG3Sm/72jZZ0aIpA.wvOnyzi70/h5iaN08lPaU213/ZuPboC	Parent	2026-01-24 10:32:23.626+05:45	2026-01-24 10:34:25.055+05:45	t	17269d1a-999d-4df4-b2a7-21ccc1efc93b
23b18a7f-3e1b-4f69-9c2f-869986bd0a9f	Caregiver 1	\N	Test	35	Lalitpur	9851243649	caregiver1@gmail.com	$2b$12$6xmaeHrXScU8AFFn0eGBj.F5tYEYcPclBryuSPmxZKhLneouNiS4u	Caregiver	2026-01-24 10:37:27.206+05:45	2026-01-24 10:37:27.206+05:45	t	\N
8e2fd794-3703-4cee-bcf6-bdcb378158db	Prabesh	\N	Pant	21	I am caregiver	+9779864772330	prabeshrajpant@gmail.com	$2b$12$VYhxqM/NJ4HmSG0RhZnThOcT10AGQ2oldMA1w1PHLZB4GMFeAJ/im	Caregiver	2026-01-21 04:02:58.46+05:45	2026-01-24 10:29:16.229+05:45	t	aeee2dac-30d3-4878-8695-03540e5eb825
4c400482-4c4f-4cba-afe0-894597b7bef3	Admin			30	\N	9848772467	prabesh@gmail.com	$2b$12$ZWcrKU.es1eY5z/fUl6jCOvcIRoibI8qUiVjV6wRQrbykKsb8OPJm	Admin	2026-02-06 20:45:27.574+05:45	2026-02-06 20:45:27.574+05:45	t	\N
\.


--
-- Name: face_embeddings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.face_embeddings_id_seq', 58, true);


--
-- Name: recognition_history_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.recognition_history_id_seq', 1, false);


--
-- Name: activity_logs activity_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.activity_logs
    ADD CONSTRAINT activity_logs_pkey PRIMARY KEY (id);


--
-- Name: biometric_tokens biometric_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.biometric_tokens
    ADD CONSTRAINT biometric_tokens_pkey PRIMARY KEY (id);


--
-- Name: caregiver_certifications caregiver_certifications_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.caregiver_certifications
    ADD CONSTRAINT caregiver_certifications_pkey PRIMARY KEY (id);


--
-- Name: caregiver_professional_details caregiver_professional_details_caregiverId_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.caregiver_professional_details
    ADD CONSTRAINT "caregiver_professional_details_caregiverId_key" UNIQUE ("caregiverId");


--
-- Name: caregiver_professional_details caregiver_professional_details_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.caregiver_professional_details
    ADD CONSTRAINT caregiver_professional_details_pkey PRIMARY KEY (id);


--
-- Name: caregiver_profiles caregiver_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.caregiver_profiles
    ADD CONSTRAINT caregiver_profiles_pkey PRIMARY KEY (id);


--
-- Name: caregiver_profiles caregiver_profiles_userId_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.caregiver_profiles
    ADD CONSTRAINT "caregiver_profiles_userId_key" UNIQUE ("userId");


--
-- Name: child_caregiver_assignments child_caregiver_assignments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.child_caregiver_assignments
    ADD CONSTRAINT child_caregiver_assignments_pkey PRIMARY KEY (id);


--
-- Name: children children_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.children
    ADD CONSTRAINT children_pkey PRIMARY KEY (id);


--
-- Name: face_embeddings face_embeddings_faiss_index_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.face_embeddings
    ADD CONSTRAINT face_embeddings_faiss_index_key UNIQUE (faiss_index);


--
-- Name: face_embeddings face_embeddings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.face_embeddings
    ADD CONSTRAINT face_embeddings_pkey PRIMARY KEY (id);


--
-- Name: face_persons face_persons_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.face_persons
    ADD CONSTRAINT face_persons_pkey PRIMARY KEY (person_id);


--
-- Name: parent_profiles parent_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.parent_profiles
    ADD CONSTRAINT parent_profiles_pkey PRIMARY KEY (id);


--
-- Name: parent_profiles parent_profiles_userId_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.parent_profiles
    ADD CONSTRAINT "parent_profiles_userId_key" UNIQUE ("userId");


--
-- Name: pickup_authorizations pickup_authorizations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.pickup_authorizations
    ADD CONSTRAINT pickup_authorizations_pkey PRIMARY KEY (id);


--
-- Name: recognition_history recognition_history_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.recognition_history
    ADD CONSTRAINT recognition_history_pkey PRIMARY KEY (id);


--
-- Name: refresh_tokens refresh_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT refresh_tokens_pkey PRIMARY KEY (id);


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key1; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key1" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key10; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key10" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key11; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key11" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key12; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key12" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key13; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key13" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key14; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key14" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key15; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key15" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key16; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key16" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key17; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key17" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key18; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key18" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key19; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key19" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key2; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key2" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key20; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key20" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key21; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key21" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key22; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key22" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key23; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key23" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key24; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key24" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key25; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key25" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key26; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key26" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key27; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key27" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key28; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key28" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key29; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key29" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key3; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key3" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key30; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key30" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key31; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key31" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key32; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key32" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key33; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key33" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key34; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key34" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key35; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key35" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key36; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key36" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key37; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key37" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key38; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key38" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key39; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key39" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key4; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key4" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key40; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key40" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key41; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key41" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key42; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key42" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key43; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key43" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key44; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key44" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key45; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key45" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key46; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key46" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key47; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key47" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key48; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key48" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key49; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key49" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key5; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key5" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key50; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key50" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key51; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key51" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key52; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key52" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key53; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key53" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key54; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key54" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key55; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key55" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key56; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key56" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key57; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key57" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key58; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key58" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key59; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key59" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key6; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key6" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key60; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key60" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key61; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key61" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key62; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key62" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key63; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key63" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key7; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key7" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key8; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key8" UNIQUE ("tokenHash");


--
-- Name: refresh_tokens refresh_tokens_tokenHash_key9; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_tokenHash_key9" UNIQUE ("tokenHash");


--
-- Name: secure_files secure_files_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT secure_files_pkey PRIMARY KEY (id);


--
-- Name: secure_files secure_files_storedName_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key1; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key1" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key10; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key10" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key11; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key11" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key12; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key12" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key13; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key13" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key14; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key14" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key15; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key15" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key16; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key16" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key17; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key17" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key18; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key18" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key19; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key19" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key2; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key2" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key20; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key20" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key21; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key21" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key22; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key22" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key23; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key23" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key24; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key24" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key25; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key25" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key26; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key26" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key27; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key27" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key28; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key28" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key29; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key29" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key3; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key3" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key30; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key30" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key31; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key31" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key32; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key32" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key33; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key33" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key34; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key34" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key35; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key35" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key36; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key36" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key37; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key37" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key38; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key38" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key39; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key39" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key4; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key4" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key40; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key40" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key41; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key41" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key42; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key42" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key43; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key43" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key44; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key44" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key45; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key45" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key46; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key46" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key47; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key47" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key48; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key48" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key49; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key49" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key5; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key5" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key50; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key50" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key51; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key51" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key52; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key52" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key53; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key53" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key54; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key54" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key55; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key55" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key56; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key56" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key57; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key57" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key58; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key58" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key59; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key59" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key6; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key6" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key60; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key60" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key61; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key61" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key62; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key62" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key63; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key63" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key7; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key7" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key8; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key8" UNIQUE ("storedName");


--
-- Name: secure_files secure_files_storedName_key9; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_storedName_key9" UNIQUE ("storedName");


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_email_key1; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key1 UNIQUE (email);


--
-- Name: users users_email_key10; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key10 UNIQUE (email);


--
-- Name: users users_email_key11; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key11 UNIQUE (email);


--
-- Name: users users_email_key12; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key12 UNIQUE (email);


--
-- Name: users users_email_key13; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key13 UNIQUE (email);


--
-- Name: users users_email_key14; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key14 UNIQUE (email);


--
-- Name: users users_email_key15; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key15 UNIQUE (email);


--
-- Name: users users_email_key16; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key16 UNIQUE (email);


--
-- Name: users users_email_key17; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key17 UNIQUE (email);


--
-- Name: users users_email_key18; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key18 UNIQUE (email);


--
-- Name: users users_email_key19; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key19 UNIQUE (email);


--
-- Name: users users_email_key2; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key2 UNIQUE (email);


--
-- Name: users users_email_key20; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key20 UNIQUE (email);


--
-- Name: users users_email_key21; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key21 UNIQUE (email);


--
-- Name: users users_email_key22; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key22 UNIQUE (email);


--
-- Name: users users_email_key23; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key23 UNIQUE (email);


--
-- Name: users users_email_key24; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key24 UNIQUE (email);


--
-- Name: users users_email_key25; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key25 UNIQUE (email);


--
-- Name: users users_email_key26; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key26 UNIQUE (email);


--
-- Name: users users_email_key27; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key27 UNIQUE (email);


--
-- Name: users users_email_key28; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key28 UNIQUE (email);


--
-- Name: users users_email_key29; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key29 UNIQUE (email);


--
-- Name: users users_email_key3; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key3 UNIQUE (email);


--
-- Name: users users_email_key30; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key30 UNIQUE (email);


--
-- Name: users users_email_key31; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key31 UNIQUE (email);


--
-- Name: users users_email_key32; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key32 UNIQUE (email);


--
-- Name: users users_email_key33; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key33 UNIQUE (email);


--
-- Name: users users_email_key34; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key34 UNIQUE (email);


--
-- Name: users users_email_key35; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key35 UNIQUE (email);


--
-- Name: users users_email_key36; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key36 UNIQUE (email);


--
-- Name: users users_email_key37; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key37 UNIQUE (email);


--
-- Name: users users_email_key38; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key38 UNIQUE (email);


--
-- Name: users users_email_key39; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key39 UNIQUE (email);


--
-- Name: users users_email_key4; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key4 UNIQUE (email);


--
-- Name: users users_email_key40; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key40 UNIQUE (email);


--
-- Name: users users_email_key41; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key41 UNIQUE (email);


--
-- Name: users users_email_key42; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key42 UNIQUE (email);


--
-- Name: users users_email_key43; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key43 UNIQUE (email);


--
-- Name: users users_email_key44; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key44 UNIQUE (email);


--
-- Name: users users_email_key45; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key45 UNIQUE (email);


--
-- Name: users users_email_key46; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key46 UNIQUE (email);


--
-- Name: users users_email_key47; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key47 UNIQUE (email);


--
-- Name: users users_email_key48; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key48 UNIQUE (email);


--
-- Name: users users_email_key49; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key49 UNIQUE (email);


--
-- Name: users users_email_key5; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key5 UNIQUE (email);


--
-- Name: users users_email_key50; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key50 UNIQUE (email);


--
-- Name: users users_email_key51; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key51 UNIQUE (email);


--
-- Name: users users_email_key52; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key52 UNIQUE (email);


--
-- Name: users users_email_key53; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key53 UNIQUE (email);


--
-- Name: users users_email_key54; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key54 UNIQUE (email);


--
-- Name: users users_email_key55; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key55 UNIQUE (email);


--
-- Name: users users_email_key56; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key56 UNIQUE (email);


--
-- Name: users users_email_key57; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key57 UNIQUE (email);


--
-- Name: users users_email_key58; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key58 UNIQUE (email);


--
-- Name: users users_email_key59; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key59 UNIQUE (email);


--
-- Name: users users_email_key6; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key6 UNIQUE (email);


--
-- Name: users users_email_key60; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key60 UNIQUE (email);


--
-- Name: users users_email_key61; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key61 UNIQUE (email);


--
-- Name: users users_email_key62; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key62 UNIQUE (email);


--
-- Name: users users_email_key63; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key63 UNIQUE (email);


--
-- Name: users users_email_key7; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key7 UNIQUE (email);


--
-- Name: users users_email_key8; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key8 UNIQUE (email);


--
-- Name: users users_email_key9; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key9 UNIQUE (email);


--
-- Name: users users_phoneNumber_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key1; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key1" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key10; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key10" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key11; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key11" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key12; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key12" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key13; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key13" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key14; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key14" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key15; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key15" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key16; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key16" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key17; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key17" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key18; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key18" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key19; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key19" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key2; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key2" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key20; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key20" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key21; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key21" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key22; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key22" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key23; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key23" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key24; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key24" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key25; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key25" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key26; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key26" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key27; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key27" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key28; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key28" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key29; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key29" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key3; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key3" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key30; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key30" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key31; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key31" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key32; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key32" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key33; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key33" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key34; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key34" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key35; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key35" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key36; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key36" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key37; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key37" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key38; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key38" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key39; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key39" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key4; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key4" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key40; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key40" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key41; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key41" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key42; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key42" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key43; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key43" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key44; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key44" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key45; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key45" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key46; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key46" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key47; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key47" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key48; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key48" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key49; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key49" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key5; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key5" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key50; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key50" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key51; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key51" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key52; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key52" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key53; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key53" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key54; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key54" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key55; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key55" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key56; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key56" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key57; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key57" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key58; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key58" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key59; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key59" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key6; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key6" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key60; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key60" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key61; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key61" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key62; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key62" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key63; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key63" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key7; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key7" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key8; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key8" UNIQUE ("phoneNumber");


--
-- Name: users users_phoneNumber_key9; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT "users_phoneNumber_key9" UNIQUE ("phoneNumber");


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: activity_logs_activity_time; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX activity_logs_activity_time ON public.activity_logs USING btree ("activityTime");


--
-- Name: activity_logs_activity_type; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX activity_logs_activity_type ON public.activity_logs USING btree ("activityType");


--
-- Name: activity_logs_caregiver_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX activity_logs_caregiver_id ON public.activity_logs USING btree ("caregiverId");


--
-- Name: activity_logs_caregiver_id_activity_time; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX activity_logs_caregiver_id_activity_time ON public.activity_logs USING btree ("caregiverId", "activityTime");


--
-- Name: activity_logs_child_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX activity_logs_child_id ON public.activity_logs USING btree ("childId");


--
-- Name: activity_logs_child_id_activity_type; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX activity_logs_child_id_activity_type ON public.activity_logs USING btree ("childId", "activityType");


--
-- Name: biometric_tokens_device_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX biometric_tokens_device_id ON public.biometric_tokens USING btree ("deviceId");


--
-- Name: biometric_tokens_token_hash; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX biometric_tokens_token_hash ON public.biometric_tokens USING btree ("tokenHash");


--
-- Name: biometric_tokens_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX biometric_tokens_user_id ON public.biometric_tokens USING btree ("userId");


--
-- Name: biometric_tokens_user_id_device_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX biometric_tokens_user_id_device_id ON public.biometric_tokens USING btree ("userId", "deviceId");


--
-- Name: child_caregiver_assignments_caregiver_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX child_caregiver_assignments_caregiver_id ON public.child_caregiver_assignments USING btree ("caregiverId");


--
-- Name: child_caregiver_assignments_child_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX child_caregiver_assignments_child_id ON public.child_caregiver_assignments USING btree ("childId");


--
-- Name: child_caregiver_assignments_child_id_caregiver_id_is_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX child_caregiver_assignments_child_id_caregiver_id_is_active ON public.child_caregiver_assignments USING btree ("childId", "caregiverId", "isActive") WHERE ("isActive" = true);


--
-- Name: child_caregiver_assignments_is_active; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX child_caregiver_assignments_is_active ON public.child_caregiver_assignments USING btree ("isActive");


--
-- Name: idx_face_embeddings_faiss_index; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_face_embeddings_faiss_index ON public.face_embeddings USING btree (faiss_index);


--
-- Name: idx_face_embeddings_person_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_face_embeddings_person_id ON public.face_embeddings USING btree (person_id);


--
-- Name: idx_face_embeddings_person_type; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_face_embeddings_person_type ON public.face_embeddings USING btree (person_type);


--
-- Name: refresh_tokens_device_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX refresh_tokens_device_id ON public.refresh_tokens USING btree ("deviceId");


--
-- Name: refresh_tokens_token_hash; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX refresh_tokens_token_hash ON public.refresh_tokens USING btree ("tokenHash");


--
-- Name: refresh_tokens_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX refresh_tokens_user_id ON public.refresh_tokens USING btree ("userId");


--
-- Name: secure_files_entity_type_entity_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX secure_files_entity_type_entity_id ON public.secure_files USING btree ("entityType", "entityId");


--
-- Name: secure_files_file_category; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX secure_files_file_category ON public.secure_files USING btree ("fileCategory");


--
-- Name: secure_files_stored_name; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX secure_files_stored_name ON public.secure_files USING btree ("storedName");


--
-- Name: secure_files_uploaded_by; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX secure_files_uploaded_by ON public.secure_files USING btree ("uploadedBy");


--
-- Name: activity_logs activity_logs_caregiverId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.activity_logs
    ADD CONSTRAINT "activity_logs_caregiverId_fkey" FOREIGN KEY ("caregiverId") REFERENCES public.caregiver_profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: activity_logs activity_logs_childId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.activity_logs
    ADD CONSTRAINT "activity_logs_childId_fkey" FOREIGN KEY ("childId") REFERENCES public.children(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: biometric_tokens biometric_tokens_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.biometric_tokens
    ADD CONSTRAINT "biometric_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: caregiver_certifications caregiver_certifications_caregiverId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.caregiver_certifications
    ADD CONSTRAINT "caregiver_certifications_caregiverId_fkey" FOREIGN KEY ("caregiverId") REFERENCES public.caregiver_profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: caregiver_professional_details caregiver_professional_details_caregiverId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.caregiver_professional_details
    ADD CONSTRAINT "caregiver_professional_details_caregiverId_fkey" FOREIGN KEY ("caregiverId") REFERENCES public.caregiver_profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: caregiver_profiles caregiver_profiles_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.caregiver_profiles
    ADD CONSTRAINT "caregiver_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: child_caregiver_assignments child_caregiver_assignments_assignedBy_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.child_caregiver_assignments
    ADD CONSTRAINT "child_caregiver_assignments_assignedBy_fkey" FOREIGN KEY ("assignedBy") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: child_caregiver_assignments child_caregiver_assignments_caregiverId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.child_caregiver_assignments
    ADD CONSTRAINT "child_caregiver_assignments_caregiverId_fkey" FOREIGN KEY ("caregiverId") REFERENCES public.caregiver_profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: child_caregiver_assignments child_caregiver_assignments_childId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.child_caregiver_assignments
    ADD CONSTRAINT "child_caregiver_assignments_childId_fkey" FOREIGN KEY ("childId") REFERENCES public.children(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: children children_parentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.children
    ADD CONSTRAINT "children_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES public.parent_profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: parent_profiles parent_profiles_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.parent_profiles
    ADD CONSTRAINT "parent_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: pickup_authorizations pickup_authorizations_childId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.pickup_authorizations
    ADD CONSTRAINT "pickup_authorizations_childId_fkey" FOREIGN KEY ("childId") REFERENCES public.children(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: refresh_tokens refresh_tokens_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT "refresh_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: secure_files secure_files_uploadedBy_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.secure_files
    ADD CONSTRAINT "secure_files_uploadedBy_fkey" FOREIGN KEY ("uploadedBy") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: postgres
--

REVOKE USAGE ON SCHEMA public FROM PUBLIC;
GRANT ALL ON SCHEMA public TO PUBLIC;


--
-- PostgreSQL database dump complete
--

\unrestrict FA5F7rCDHi8oGDmsIihRoT3brh1Br7121O2r8ayzR1HXOpOMZVoPkdmtMTcjGTQ


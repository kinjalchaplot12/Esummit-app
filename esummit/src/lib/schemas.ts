/**
 * Zod schemas for Mobile API v1 (mobile-api-v1.md 1.11.0, openapi-v1.yaml).
 *
 * These describe the `data` payload of each success response (the client
 * unwraps the `{ success, data, meta }` envelope). Nullable fields use
 * `.nullish()` so a missing key and `null` are treated the same.
 *
 * Only what the app uses today is modelled: auth, profile, onboarding,
 * events, participation, registration, teams, passes (for Home) and the
 * Influencer Summit voting overview (for Home).
 */

import { z } from 'zod';

// ─── Envelope ─────────────────────────────────────────────────────────────────

export const ErrorObjectSchema = z.object({
  code: z.string(),
  message: z.string(),
  details: z.record(z.unknown()).optional(),
});

// ─── Shared enums ─────────────────────────────────────────────────────────────

export const RoleSchema = z.enum(['STUDENT', 'EDITOR', 'ADMIN']);
export type Role = z.infer<typeof RoleSchema>;

export const ProfessionSchema = z.enum([
  'COLLEGE_STUDENT',
  'SCHOOL_STUDENT',
  'PROFESSIONAL',
  'ENTREPRENEUR',
  'OTHER',
]);
export type Profession = z.infer<typeof ProfessionSchema>;

export const ContentTrackSchema = z.enum(['MAIN', 'SCHOOLS', 'BOTH']);
export type ContentTrack = z.infer<typeof ContentTrackSchema>;

export const RegistrationModeSchema = z.enum(['INDIVIDUAL_ONLY', 'TEAM_ONLY', 'INDIVIDUAL_OR_TEAM']);
export type RegistrationMode = z.infer<typeof RegistrationModeSchema>;

/** Unknown future values fall back to NONE instead of failing the whole event. */
export const EventFeatureSchema = z
  .enum(['NONE', 'FOUNDERS10_STARTUP_DETAILS', 'GENISYS_TEAM_PASS', 'INFLUENCER_SUMMIT'])
  .catch('NONE');
export type EventFeature = z.infer<typeof EventFeatureSchema>;

const PaginationSchema = z.object({
  page: z.number(),
  limit: z.number(),
  totalItems: z.number(),
  totalPages: z.number(),
  hasNextPage: z.boolean(),
});

export const MessageResponseSchema = z.object({ message: z.string() });
export type MessageResponse = z.infer<typeof MessageResponseSchema>;

// ─── Auth (§2) ────────────────────────────────────────────────────────────────

export const AuthTokensSchema = z.object({
  accessToken: z.string(),
  expiresIn: z.number(),
  tokenType: z.string().default('Bearer'),
  refreshToken: z.string(),
});
export type AuthTokens = z.infer<typeof AuthTokensSchema>;

/** §2.2 — the `user` object returned by every sign-in. */
export const AuthUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  profilePhotoUrl: z.string().nullish(),
  role: RoleSchema.catch('STUDENT'),
  onboardingCompleted: z.boolean(),
});
export type AuthUser = z.infer<typeof AuthUserSchema>;

export const AuthSuccessDataSchema = z.object({
  user: AuthUserSchema,
  tokens: AuthTokensSchema,
});
export type AuthSuccessData = z.infer<typeof AuthSuccessDataSchema>;

/** §2.7 — sign-up returns no tokens; the user must verify their email first. */
export const RegisterResponseSchema = z.object({
  email: z.string(),
  message: z.string(),
});
export type RegisterResponse = z.infer<typeof RegisterResponseSchema>;

// ─── Profile & onboarding (§4) ────────────────────────────────────────────────

/** §4.1 — GET /users/me. */
export const UserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  emailVerified: z.string().nullish(),
  role: RoleSchema.catch('STUDENT'),
  firstName: z.string().nullish(),
  lastName: z.string().nullish(),
  phoneNumber: z.string().nullish(),
  country: z.string().nullish(),
  pincode: z.string().nullish(),
  profession: ProfessionSchema.nullish(),
  instituteName: z.string().nullish(),
  referralCode: z.string().nullish(),
  profilePhotoUrl: z.string().nullish(),
  onboardingCompleted: z.boolean(),
  hasPassword: z.boolean().optional(),
  hasGoogle: z.boolean().optional(),
  hasApple: z.boolean().optional(),
});
export type User = z.infer<typeof UserSchema>;

const OnboardingProfileSchema = z.object({
  firstName: z.string().nullish(),
  lastName: z.string().nullish(),
  phoneNumber: z.string().nullish(),
  country: z.string().nullish(),
  pincode: z.string().nullish(),
  profession: ProfessionSchema.nullish(),
  instituteName: z.string().nullish(),
  referralCode: z.string().nullish(),
  onboardingCompleted: z.boolean(),
});
export type OnboardingProfile = z.infer<typeof OnboardingProfileSchema>;

/** §4.2 — GET /users/me/onboarding: saved answers + the form's options. */
export const OnboardingFormDataSchema = z.object({
  profile: OnboardingProfileSchema,
  form: z.object({
    professions: z.array(
      z.object({ value: ProfessionSchema, label: z.string(), instituteLabel: z.string() }),
    ),
    guardianConsentText: z.string(),
  }),
});
export type OnboardingFormData = z.infer<typeof OnboardingFormDataSchema>;

/** §4.3 — POST /users/me/onboarding body. */
export interface OnboardingInput {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  country: string;
  pincode: string;
  profession: Profession;
  instituteName: string;
  referralCode?: string;
  guardianConsent?: boolean;
}

export const OnboardingSaveResponseSchema = z.object({ profile: OnboardingProfileSchema });

// ─── Events (§3) ──────────────────────────────────────────────────────────────

export const EventSchema = z.object({
  id: z.string(),
  title: z.string(),
  slug: z.string(),
  description: z.string().default(''),
  date: z.string(),
  dateTba: z.boolean().default(false),
  endsAt: z.string().nullish(),
  location: z.string().nullish(),
  bannerImageUrl: z.string().nullish(),
  cardImageUrl: z.string().nullish(),
  registrationEnabled: z.boolean().optional(),
  registrationStatus: z.string().optional(),
  registrationOpensAt: z.string().nullish(),
  registrationClosesAt: z.string().nullish(),
  capacity: z.number().nullish(),
  registeredCount: z.number().default(0),
  isRegistered: z.boolean().default(false),
  registrationOpen: z.boolean().default(false),
  registrationMode: RegistrationModeSchema.catch('INDIVIDUAL_ONLY'),
  minTeamSize: z.number().default(1),
  maxTeamSize: z.number().default(1),
  requiresSubmission: z.boolean().default(false),
  submissionDeadline: z.string().nullish(),
  eligibleProfessions: z.array(ProfessionSchema.catch('OTHER')).default([]),
  track: ContentTrackSchema.catch('MAIN'),
  category: z.string().nullish(),
  speakerSessionType: z.string().nullish(),
  feature: EventFeatureSchema.default('NONE'),
  /** Since 1.20.0: registration happens on another page (Register ↗ opens participation's registrationUrl). */
  registersElsewhere: z.boolean().default(false),
});
export type ApiEvent = z.infer<typeof EventSchema>;

export const EventDocumentSchema = z.object({
  id: z.string(),
  title: z.string(),
  fileName: z.string().nullish(),
  sizeBytes: z.number().nullish(),
  url: z.string(),
});
export type EventDocument = z.infer<typeof EventDocumentSchema>;

/** §3.3 — GET /events/{slug}: the event plus its documents. */
export const EventDetailSchema = EventSchema.extend({
  documents: z.array(EventDocumentSchema).default([]),
});
export type ApiEventDetail = z.infer<typeof EventDetailSchema>;

export const EventListResponseSchema = z.object({
  events: z.array(EventSchema),
  pagination: PaginationSchema,
});
export type EventListResponse = z.infer<typeof EventListResponseSchema>;

// ─── Participation (§5.1) ─────────────────────────────────────────────────────

export const RoundStateSchema = z
  .enum([
    'LOCKED',
    'UPCOMING',
    'OPEN',
    'SUBMITTED',
    'AWAITING_RESULT',
    'MISSED',
    'SHORTLISTED',
    'NOT_SHORTLISTED',
    'QUALIFIED',
  ])
  .catch('UPCOMING');
export type RoundState = z.infer<typeof RoundStateSchema>;

const SubmissionKindSchema = z.enum(['NONE', 'FILE', 'LINK']).catch('NONE');

const SubmissionSchema = z.object({
  version: z.number(),
  fileName: z.string().nullish(),
  fileSizeBytes: z.number().nullish(),
  linkUrl: z.string().nullish(),
  submittedAt: z.string(),
});

export const TeamMemberSchema = z.object({
  userId: z.string(),
  name: z.string(),
  email: z.string().nullish(),
  school: z.string().nullish(),
  role: z.enum(['LEADER', 'MEMBER']).catch('MEMBER'),
  joinedAt: z.string().nullish(),
});
export type TeamMember = z.infer<typeof TeamMemberSchema>;

export const TeamSchema = z.object({
  id: z.string(),
  name: z.string(),
  joinCode: z.string().nullish(),
  status: z.enum(['FORMING', 'READY', 'DISQUALIFIED']).catch('FORMING'),
  isLeader: z.boolean().default(false),
  members: z.array(TeamMemberSchema).default([]),
  latestSubmission: SubmissionSchema.omit({ linkUrl: true }).nullish(),
});
export type Team = z.infer<typeof TeamSchema>;

export const EventQuestionsSchema = z.object({
  items: z.array(z.object({
    id: z.string(),
    prompt: z.string(),
    kind: z.enum(['TEXT', 'SINGLE_CHOICE', 'MULTI_CHOICE']),
    options: z.array(z.string()),
    required: z.boolean(),
    answer: z.object({ text: z.string().nullish(), options: z.array(z.string()).default([]) }).nullish(),
  })),
  complete: z.boolean(),
  canAnswer: z.boolean(),
});
export type EventQuestions = z.infer<typeof EventQuestionsSchema>;
export const SaveAnswersResponseSchema = z.object({ questions: EventQuestionsSchema });
export type AnswerInput = { questionId: string; text: string } | { questionId: string; options: string[] };

export const ParticipationSchema = z.object({
  signedIn: z.boolean().default(false),
  onboardingCompleted: z.boolean().nullish(),
  eligible: z.boolean().nullish(),
  registered: z.boolean().default(false),
  event: z.object({
    slug: z.string(),
    title: z.string(),
    registrationOpen: z.boolean().default(false),
    registrationMode: RegistrationModeSchema.catch('INDIVIDUAL_ONLY'),
    minTeamSize: z.number().default(1),
    maxTeamSize: z.number().default(1),
    requiresSubmission: z.boolean().default(false),
    submissionDeadline: z.string().nullish(),
    submissionOpen: z.boolean().default(false),
    maxUploadBytes: z.number().nullish(),
    asksStartupDetails: z.boolean().default(false),
    /** Since 1.20.0. */
    registersElsewhere: z.boolean().default(false),
    /** Since 1.20.0: set only for signed-in, onboarded, eligible users while registration is open. */
    registrationUrl: z.string().nullish(),
    rounds: z
      .array(
        z.object({
          number: z.number(),
          name: z.string(),
          submissionKind: SubmissionKindSchema,
          isOnCampus: z.boolean().default(false),
        }),
      )
      .default([]),
  }),
  team: TeamSchema.nullish(),
  teamsLocked: z.boolean().default(false),
  submission: SubmissionSchema.nullish(),
  startup: z
    .object({ companyName: z.string(), startupName: z.string(), cin: z.string() })
    .nullish(),
  questions: EventQuestionsSchema.nullish(),
  track: z
    .object({
      phase: z.object({ number: z.number(), name: z.string() }).nullish(),
      phaseConfirmed: z.boolean().default(false),
      rounds: z
        .array(
          z.object({
            number: z.number(),
            name: z.string(),
            submissionKind: SubmissionKindSchema,
            isOnCampus: z.boolean().default(false),
            state: RoundStateSchema,
            canSubmit: z.boolean().default(false),
            instructions: z.string().nullish(),
            opensAt: z.string().nullish(),
            closesAt: z.string().nullish(),
            submission: SubmissionSchema.nullish(),
          }),
        )
        .default([]),
    })
    .nullish(),
  /** Only on the Influencer Summit event (§16.6): creator status + the vote box. */
  influencerSummit: z.lazy(() => InfluencerSummitBoxSchema).nullish(),
});
export type Participation = z.infer<typeof ParticipationSchema>;

// ─── Registration & teams (§3.4, §5.2, §12.2) ─────────────────────────────────

/** Founders' 10 only (`asksStartupDetails`). */
export interface StartupDetailsInput {
  companyName: string;
  startupName: string;
  cin: string;
  privateLimited: true;
}

export const RegisterEventResponseSchema = z.object({
  registration: z.object({ id: z.string(), registeredAt: z.string() }).passthrough(),
  event: z.object({ title: z.string(), slug: z.string() }),
});

export const CancelRegistrationResponseSchema = z.object({ cancelled: z.boolean() });

export const CreateTeamResponseSchema = z.object({
  team: z.object({ name: z.string(), joinCode: z.string() }),
});
export const JoinTeamResponseSchema = z.object({ team: z.object({ name: z.string() }) });
export const LeaveTeamResponseSchema = z.object({ disbanded: z.boolean().default(false) });
export const RemoveMemberResponseSchema = z.object({ removed: z.boolean() });

// ─── Passes (§12.5 catalog, §12.6 my passes) ──────────────────────────────────

export const PassCatalogItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullish(),
  kind: z.enum(['MAIN', 'ADDON']).catch('MAIN'),
  pricing: z.enum(['PER_PERSON', 'PER_TEAM']).catch('PER_PERSON'),
  priceInPaise: z.number(),
  validDays: z.array(z.string()).default([]),
  eligibleProfessions: z.array(z.string()).default([]),
  features: z.array(z.string()).default([]),
  status: z.enum(['ON_SALE', 'SOLD_OUT', 'TEMPORARILY_UNAVAILABLE']).catch('TEMPORARILY_UNAVAILABLE'),
  event: z.object({ slug: z.string(), title: z.string() }).nullish(),
  available: z.boolean(),
  owned: z.boolean().default(false),
});
export type PassCatalogItem = z.infer<typeof PassCatalogItemSchema>;

export const PassCatalogSchema = z.object({
  passes: z.array(PassCatalogItemSchema).default([]),
  checkoutEnabled: z.boolean(),
  buyUrl: z.string(),
});
export type PassCatalog = z.infer<typeof PassCatalogSchema>;

export const MyPassSchema = z.object({
  id: z.string(),
  passCode: z.string(),
  status: z.enum(['ACTIVE', 'UPGRADED', 'CANCELLED', 'REVOKED']).catch('CANCELLED'),
  /** null unless status is ACTIVE. Since 1.19.0 never shown as the QR to scan: the gate scans the entry QR. */
  qrCodeData: z.string().nullable(),
  type: z.object({
    name: z.string(),
    kind: z.enum(['MAIN', 'ADDON']).catch('MAIN'),
    features: z.array(z.string()).default([]),
  }),
  validDays: z.array(z.string()).default([]),
});
export type MyPass = z.infer<typeof MyPassSchema>;

export const MyPassesSchema = z.object({
  passes: z.array(MyPassSchema).default([]),
  hasActivePass: z.boolean(),
  buyUrl: z.string(),
});
export type MyPassesSummary = z.infer<typeof MyPassesSchema>;

// ─── Influencer Summit voting (§16.2) — only what Home needs ──────────────────

export const InfluencerOverviewSchema = z.object({
  program: z.object({
    voting: z.enum(['OPEN', 'SOON', 'CLOSED']).catch('CLOSED'),
    voteUrl: z.string(),
    tagline: z.string().nullish(),
  }),
  categories: z.array(z.object({ slug: z.string() }).passthrough()).default([]),
});
export type InfluencerOverview = z.infer<typeof InfluencerOverviewSchema>;

// ─── App config (no v1 endpoint yet; kept for src/store/configStore.ts) ───────

export const AppConfigSchema = z.object({
  minSupportedVersionIos: z.string(),
  minSupportedVersionAndroid: z.string(),
  latestVersionIos: z.string(),
  latestVersionAndroid: z.string(),
  maintenanceMode: z.boolean(),
  maintenanceMessage: z.string().nullable(),
  iosStoreUrl: z.string().url(),
  androidStoreUrl: z.string().url(),
  offlinePackTtlHours: z.number().int().default(24),
  features: z.object({
    kitSystemEnabled: z.boolean().default(true),
    caApplicationsOpen: z.boolean().default(true),
    idSubmissionOpen: z.boolean().default(true),
  }),
});
export type AppConfig = z.infer<typeof AppConfigSchema>;

// ─── Client-side form rules (mirror the server's, §2.7 and §4.3) ──────────────

/** §2.7: 8–100 characters with a lowercase letter, an uppercase letter and a number. */
export const PASSWORD_RULES: { label: string; test: (v: string) => boolean }[] = [
  { label: 'At least 8 characters', test: (v) => v.length >= 8 && v.length <= 100 },
  { label: 'A lowercase letter', test: (v) => /[a-z]/.test(v) },
  { label: 'An uppercase letter', test: (v) => /[A-Z]/.test(v) },
  { label: 'A number', test: (v) => /[0-9]/.test(v) },
];

export const isStrongPassword = (v: string) => PASSWORD_RULES.every((r) => r.test(v));

/** §4.3 phone rule: 7–20 characters of digits, spaces and + - ( ). */
export const PHONE_RE = /^[+0-9\s\-()]{7,20}$/;

/** §3.4 CIN rule: 21 characters, private limited (PTC at characters 13–15). */
export const CIN_RE = /^[LU][0-9]{5}[A-Z]{2}[0-9]{4}PTC[0-9]{6}$/;

// ─── §6.5 Campus locations (Map tab) ──────────────────────────────────────────

export const LOCATION_CATEGORIES = [
  'HOSTEL', 'VENUE', 'FOOD', 'PARKING', 'HELP_DESK', 'MEDICAL', 'WASHROOM', 'ATM', 'GATE', 'OTHER',
] as const;

/** A category this app version doesn't know yet is shown as "Other". */
export const LocationCategorySchema = z.enum(LOCATION_CATEGORIES).catch('OTHER');
export type LocationCategory = z.infer<typeof LocationCategorySchema>;

export const CampusLocationSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: LocationCategorySchema,
  description: z.string().nullable().default(null),
  latitude: z.number(),
  longitude: z.number(),
  imageUrl: z.string().nullable().default(null),
  displayOrder: z.number().default(0),
});
export type CampusLocation = z.infer<typeof CampusLocationSchema>;

export const LocationListResponseSchema = z.object({ locations: z.array(CampusLocationSchema) });

// ─── §6.1 Speakers, §6.6 Investors, §6.2 Sponsors (1.17.0) ────────────────────
// Public, organiser-managed, in display order. `isPast: true` = an earlier E-Summit.

export const PersonSchema = z.object({
  id: z.string(),
  name: z.string(),
  designation: z.string().nullish().transform((v) => v ?? null),
  organization: z.string().nullish().transform((v) => v ?? null),
  /** Speakers only. */
  talkTitle: z.string().nullish().transform((v) => v ?? null),
  bio: z.string().nullish().transform((v) => v ?? null),
  photoUrl: z.string().nullish().transform((v) => v ?? null),
  linkedinUrl: z.string().nullish().transform((v) => v ?? null),
  isPast: z.boolean().default(false),
  /**
   * Which E-Summit a past person was at. The API doesn't send it yet; the Home
   * year chip appears by itself once it does (ui-redesign-v2-spec.md §5).
   */
  year: z.number().int().nullish().transform((v) => v ?? null),
});
export type Person = z.infer<typeof PersonSchema>;

export const SpeakerListSchema = z.object({ speakers: z.array(PersonSchema).default([]) });
export const InvestorListSchema = z.object({ investors: z.array(PersonSchema).default([]) });

export const SponsorSchema = z.object({
  id: z.string(),
  name: z.string(),
  tier: z.string().nullish().transform((v) => v ?? null),
  logoUrl: z.string().nullish().transform((v) => v ?? null),
  websiteUrl: z.string().nullish().transform((v) => v ?? null),
  isPast: z.boolean().default(false),
});
export type Sponsor = z.infer<typeof SponsorSchema>;

export const SponsorListSchema = z.object({ sponsors: z.array(SponsorSchema).default([]) });

// ─── Entry QR and scanner (§18, since 1.19.0) ─────────────────────────────────

/** §18.1 The account's entry QR, made by the website. The app shows it as it is and never makes one. */
export const EntryQrSchema = z.object({
  /** What the QR holds. Never changed by the app. */
  text: z.string(),
  /** data:image/png;base64,… (720 px). */
  png: z.string(),
  svg: z.string().optional(),
});
export type EntryQr = z.infer<typeof EntryQrSchema>;

export const ScanModeSchema = z.enum(['GATE', 'EVENT']);
export type ScanMode = z.infer<typeof ScanModeSchema>;

/** §18.2 */
export const ScannerModeOptionSchema = z.object({
  mode: ScanModeSchema,
  eventId: z.string().nullable(),
  label: z.string(),
  slug: z.string().optional(),
  track: ContentTrackSchema.optional().catch(undefined),
});
export type ScannerModeOption = z.infer<typeof ScannerModeOptionSchema>;

export const ScannerAccessSchema = z.object({
  canScan: z.boolean().default(false),
  /** §18.8 (since 1.21.0): may give passes at the desk. */
  canIssuePasses: z.boolean().default(false),
  modes: z.array(ScannerModeOptionSchema).default([]),
});
export type ScannerAccess = z.infer<typeof ScannerAccessSchema>;

/** §18.3 The scanned person. `email` is masked by the server on purpose. */
export const ScanPersonSchema = z.object({
  id: z.string(),
  name: z.string(),
  college: z.string().nullish(),
  photoUrl: z.string().nullish(),
  email: z.string().default(''),
});
export type ScanPerson = z.infer<typeof ScanPersonSchema>;

export const ScanEntrySchema = z.object({
  id: z.string(),
  kind: ScanModeSchema,
  at: z.string(),
  method: z.enum(['SCAN', 'MANUAL']).catch('SCAN'),
  reason: z.string().nullish(),
  markedBy: z.string().nullish(),
});
export type ScanEntry = z.infer<typeof ScanEntrySchema>;

export const ScanResultSchema = z.object({
  result: z.enum(['ALLOWED', 'DENIED']),
  /** null when ALLOWED. Unknown future reasons still parse; `message` is always ready to show. */
  reason: z.string().nullish(),
  message: z.string(),
  person: ScanPersonSchema.nullish(),
  entry: ScanEntrySchema.nullish(),
  pass: z.object({ name: z.string(), days: z.array(z.string()).default([]) }).nullish(),
  team: z.object({ name: z.string(), membersIn: z.number(), membersTotal: z.number() }).nullish(),
});
export type ScanResult = z.infer<typeof ScanResultSchema>;

/** §18.4 */
export const ScannerPeopleSchema = z.object({
  people: z
    .array(z.object({ person: ScanPersonSchema, status: z.string(), entry: ScanEntrySchema.nullish() }))
    .default([]),
});
export type ScannerPersonMatch = z.infer<typeof ScannerPeopleSchema>['people'][number];

export const ScannerMarkSchema = z.object({ person: ScanPersonSchema, entry: ScanEntrySchema });
export type ScannerMark = z.infer<typeof ScannerMarkSchema>;

/** §18.5 */
export const ScannerUndoSchema = z.object({ undone: z.boolean() });

/** §18.6 Gate: day + counts.byDay (+ pass name per entry). Event: event + counts.in / registered. */
export const ScannerEntriesSchema = z.object({
  day: z.string().optional(),
  event: z.object({ id: z.string(), title: z.string() }).optional(),
  total: z.number().default(0),
  counts: z
    .object({
      byDay: z.array(z.object({ day: z.string(), entered: z.number() })).optional(),
      in: z.number().optional(),
      registered: z.number().optional(),
    })
    .default({}),
  entries: z
    .array(ScanEntrySchema.extend({ person: ScanPersonSchema, pass: z.string().nullish() }))
    .default([]),
});
export type ScannerEntries = z.infer<typeof ScannerEntriesSchema>;
export type ScannerEntryRow = ScannerEntries['entries'][number];

// ─── Notifications (§13) ──────────────────────────────────────────────────────

/** The same notifications the website shows on My summit. No push in v1. */
export const NotificationSchema = z.object({
  id: z.string(),
  /** For the icon; new types can appear (generic icon). */
  type: z.string().default(''),
  title: z.string(),
  body: z.string().nullish(),
  /** Website path, e.g. "/events/genisys". */
  link: z.string().nullish(),
  /** Full address. */
  url: z.string().nullish(),
  readAt: z.string().nullish(),
  createdAt: z.string(),
});
export type AppNotification = z.infer<typeof NotificationSchema>;

export const NotificationListSchema = z.object({
  notifications: z.array(NotificationSchema).default([]),
  unreadCount: z.number().default(0),
});
export type NotificationList = z.infer<typeof NotificationListSchema>;

export const NotificationsReadSchema = z.object({ marked: z.number().default(0) });

// ─── Emergency contacts (requested app-only table, docs/emergency-contacts-backend-request.md) ──

export const EmergencyContactSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** Shown under the name, e.g. "Overall coordinator". */
  position: z.string().nullish(),
  phone: z.string(),
});
export type EmergencyContact = z.infer<typeof EmergencyContactSchema>;

export const EmergencyContactListSchema = z.object({
  contacts: z.array(EmergencyContactSchema).default([]),
});

// ─── Submissions (§5.3 upload, §5.4 link) ─────────────────────────────────────

/** Step 1: a one-time Google Drive upload URL. Never log `uploadUrl`. */
export const SubmissionInitSchema = z.object({
  uploadUrl: z.string(),
  uploadToken: z.string(),
  mimeType: z.string(),
});
export type SubmissionInit = z.infer<typeof SubmissionInitSchema>;

/** Step 3 (and link submissions): the new version number. */
export const SubmissionVersionSchema = z.object({ version: z.number() });

// ─── Delete account (§4.4) ───────────────────────────────────────────────────

/** A team the person is in, and what deleting does to it. */
export const DeleteTeamSchema = z.object({
  event: z.string(),
  team: z.string(),
  /** LEAVE: removed from the team. HAND_OVER: they lead it, `newLeader` takes over. DELETE_TEAM: nobody else in it. */
  outcome: z.enum(['LEAVE', 'HAND_OVER', 'DELETE_TEAM']).or(z.string()),
  newLeader: z.string().nullish(),
});
export type DeleteTeam = z.infer<typeof DeleteTeamSchema>;

/** GET /users/me/delete: what deleting would do. Changes nothing. */
export const DeletePreviewSchema = z.object({
  canDelete: z.boolean(),
  blockers: z.array(z.object({ code: z.string(), message: z.string() })).default([]),
  keepsLogin: z.boolean().default(false),
  registrations: z.number().default(0),
  teams: z.array(DeleteTeamSchema).default([]),
  filesDeleted: z.number().default(0),
  isAmbassador: z.boolean().default(false),
  isInfluencer: z.boolean().default(false),
  influencerVotes: z.number().default(0),
  needsPassword: z.boolean().default(false),
  hasApple: z.boolean().default(false),
});
export type DeletePreview = z.infer<typeof DeletePreviewSchema>;

/** POST /users/me/delete. */
export const DeleteAccountResultSchema = z.object({
  deleted: z.boolean(),
  loginDeleted: z.boolean().optional(),
  message: z.string(),
});
export type DeleteAccountResult = z.infer<typeof DeleteAccountResultSchema>;

// ─── Password while signed in (§2.11) ────────────────────────────────────────

/** POST /users/me/password. `changed: false` = a first password was set. */
export const PasswordChangeResultSchema = z.object({
  changed: z.boolean(),
  hasPassword: z.boolean(),
  message: z.string(),
});
export type PasswordChangeResult = z.infer<typeof PasswordChangeResultSchema>;

// ─── Contact us (§17) ────────────────────────────────────────────────────────

export const ContactPersonSchema = z.object({
  id: z.string(),
  name: z.string(),
  roleTitle: z.string().nullish(),
  photoUrl: z.string().nullish(),
  email: z.string().nullish(),
  phone: z.string().nullish(),
  linkedinUrl: z.string().nullish(),
  /** Heading the person sits under (since 1.17.0); null → "Our team". */
  category: z.string().nullish(),
  /** HEAD (full card) or MANAGER (smaller card) since 1.22.0. */
  level: z.string().nullish(),
});
export type ContactPerson = z.infer<typeof ContactPersonSchema>;

/** GET /contact: topics for the picker and the people visitors can reach. */
export const ContactInfoSchema = z.object({
  topics: z.array(z.object({ key: z.string(), label: z.string() })).default([]),
  people: z.array(ContactPersonSchema).default([]),
});
export type ContactInfo = z.infer<typeof ContactInfoSchema>;

/** POST /contact → 201. */
export const ContactSentSchema = z.object({ sent: z.boolean(), replyTo: z.string().nullish() });
export type ContactSent = z.infer<typeof ContactSentSchema>;

// ─── Site content: gallery, testimonials (§6.3–6.4), startups, team (§12.3–12.4) ─

export const GalleryItemSchema = z.object({
  id: z.string(),
  title: z.string().nullish(),
  mediaUrl: z.string(),
  /** IMAGE or VIDEO; anything else is opened in the browser. */
  mediaType: z.string(),
  createdAt: z.string().nullish(),
  event: z.object({ slug: z.string(), title: z.string() }).nullish(),
});
export type GalleryItem = z.infer<typeof GalleryItemSchema>;

export const GalleryPageSchema = z.object({
  items: z.array(GalleryItemSchema),
  pagination: z
    .object({ page: z.number(), hasNextPage: z.boolean() })
    .passthrough()
    .default({ page: 1, hasNextPage: false }),
});
export type GalleryPage = z.infer<typeof GalleryPageSchema>;

export const TestimonialSchema = z.object({
  id: z.string(),
  quote: z.string(),
  name: z.string(),
  role: z.string().nullish(),
});
export type Testimonial = z.infer<typeof TestimonialSchema>;
export const TestimonialListSchema = z.object({ testimonials: z.array(TestimonialSchema) });

export const StartupSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string().nullish(),
  description: z.string().nullish(),
  founderNames: z.array(z.string()).default([]),
  logoUrl: z.string().nullish(),
  websiteUrl: z.string().nullish(),
});
export type Startup = z.infer<typeof StartupSchema>;
export const StartupListSchema = z.object({ startups: z.array(StartupSchema) });

export const OrgTeamMemberSchema = z.object({
  id: z.string(),
  name: z.string(),
  roleTitle: z.string().nullish(),
  photoUrl: z.string().nullish(),
  linkedinUrl: z.string().nullish(),
  bio: z.string().nullish(),
  batchYear: z.number().nullish(),
});
export type OrgTeamMember = z.infer<typeof OrgTeamMemberSchema>;
export const TeamSectionsSchema = z.object({
  sections: z.array(z.object({ id: z.string(), name: z.string(), members: z.array(OrgTeamMemberSchema) })),
});
export type TeamSections = z.infer<typeof TeamSectionsSchema>;

// ─── Hostel bed (§12.7) ──────────────────────────────────────────────────────

export const AccommodationSchema = z.object({
  booking: z
    .object({
      bookingReference: z.string(),
      status: z.string(),
      block: z.object({
        name: z.string(),
        location: z.string().nullish(),
        checkInDate: z.string().nullish(),
        checkOutDate: z.string().nullish(),
      }),
      /** null until the organisers assign it ("Room to be assigned"). */
      roomNumber: z.string().nullish(),
      /** PENDING, CHECKED_IN, CHECKED_OUT. */
      checkInStatus: z.string().nullish(),
    })
    .nullable(),
});
export type Accommodation = z.infer<typeof AccommodationSchema>;

// ─── Campus Ambassadors (§14) ────────────────────────────────────────────────

const TitleTextSchema = z.object({ title: z.string(), text: z.string().nullish() });
export type TitleText = z.infer<typeof TitleTextSchema>;

export const AmbassadorOverviewSchema = z.object({
  /** NONE, PENDING, APPROVED, REJECTED, REMOVED. */
  status: z.string(),
  applicationsOpen: z.boolean().default(false),
  missing: z.array(z.string()).default([]),
  application: z
    .object({
      college: z.string(),
      yearOfStudy: z.string().nullish(),
      city: z.string(),
      phone: z.string().nullish(),
      instagram: z.string().nullish(),
      linkedin: z.string().nullish(),
      motivation: z.string().nullish(),
      appliedAt: z.string().nullish(),
      reviewedAt: z.string().nullish(),
    })
    .nullish(),
  program: z
    .object({
      tagline: z.string().nullish(),
      topCount: z.number().default(5),
      topRewards: z.array(TitleTextSchema).default([]),
      responsibilities: z.array(TitleTextSchema).default([]),
      steps: z.array(TitleTextSchema).default([]),
      storySteps: z.array(z.string()).default([]),
      faq: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
    })
    .default({ topCount: 5, topRewards: [], responsibilities: [], steps: [], storySteps: [], faq: [] }),
  links: z.object({ leaderboardUrl: z.string().nullish(), dashboardUrl: z.string().nullish() }).passthrough().nullish(),
  ambassador: z
    .object({
      code: z.string(),
      link: z.string(),
      shareMessage: z.string(),
      whatsappMessage: z.string(),
      stats: z.object({ signups: z.number(), passPeople: z.number(), registrations: z.number() }),
      rank: z.number().nullable(),
      totalAmbassadors: z.number(),
      inTopCount: z.boolean(),
      placesToTopCount: z.number(),
      tiers: z
        .array(
          z.object({
            id: z.string(),
            name: z.string(),
            reward: z.string().nullish(),
            minPasses: z.number().nullish(),
            minRegistrations: z.number().nullish(),
          }),
        )
        .default([]),
      currentTier: z.object({ id: z.string(), name: z.string() }).nullish(),
      nextTier: z
        .object({
          id: z.string(),
          name: z.string(),
          reward: z.string().nullish(),
          passesNeeded: z.number().nullish(),
          registrationsNeeded: z.number().nullish(),
        })
        .nullish(),
      people: z
        .array(
          z.object({
            name: z.string(),
            joinedAt: z.string().nullish(),
            events: z.number().default(0),
            hasPass: z.boolean().default(false),
            pending: z.boolean().default(false),
            removed: z.boolean().default(false),
          }),
        )
        .default([]),
    })
    .nullish(),
});
export type AmbassadorOverview = z.infer<typeof AmbassadorOverviewSchema>;

export interface AmbassadorApplication {
  college: string;
  yearOfStudy?: string;
  city: string;
  phone: string;
  instagram: string;
  linkedin?: string;
  motivation: string;
}

export const LeaderboardSchema = z.object({
  topCount: z.number().default(5),
  rows: z.array(
    z.object({
      rank: z.number(),
      name: z.string(),
      college: z.string().nullish(),
      tier: z.string().nullish(),
      isMe: z.boolean().default(false),
      inTopCount: z.boolean().default(false),
    }),
  ),
});
export type Leaderboard = z.infer<typeof LeaderboardSchema>;

// ─── Influencer Summit (§16) ─────────────────────────────────────────────────

export const InfluencerPlatformSchema = z.object({
  platform: z.string(),
  name: z.string().nullish(),
  handle: z.string().nullish(),
  url: z.string().nullish(),
  followers: z.string().nullish(),
  label: z.string().nullish(),
  audience: z.string().nullish(),
});
export type InfluencerPlatform = z.infer<typeof InfluencerPlatformSchema>;

export const CreatorSchema = z.object({
  id: z.string(),
  slug: z.string(),
  displayName: z.string(),
  bio: z.string().nullish(),
  photoUrl: z.string().nullish(),
  platforms: z.array(InfluencerPlatformSchema).default([]),
  shareUrl: z.string().nullish(),
  votes: z.number().nullish(),
  rank: z.number().nullish(),
});
export type Creator = z.infer<typeof CreatorSchema>;

export const InfluencerProgramSchema = z.object({
  applicationsOpen: z.boolean().default(false),
  /** OPEN, SOON, CLOSED. */
  voting: z.string(),
  votingOpensAt: z.string().nullish(),
  votingClosesAt: z.string().nullish(),
  resultsPublished: z.boolean().default(false),
  event: z.object({ slug: z.string(), title: z.string() }).passthrough().nullish(),
  tagline: z.string().nullish(),
  rules: z.array(z.string()).default([]),
});
export type InfluencerProgram = z.infer<typeof InfluencerProgramSchema>;

export const InfluencerMeSchema = z.object({
  signedIn: z.boolean().default(false),
  canVote: z.boolean().default(false),
  /** null, VOTING_CLOSED, SIGN_IN, EMAIL_NOT_VERIFIED, ONBOARDING, INFLUENCER. */
  block: z.string().nullish(),
  blockMessage: z.string().nullish(),
  votedCount: z.number().default(0),
  categoryCount: z.number().default(0),
});
export type InfluencerMe = z.infer<typeof InfluencerMeSchema>;

const ResultRowSchema = z.object({
  rank: z.number(),
  votes: z.number(),
  influencer: z.object({ id: z.string(), slug: z.string().nullish(), displayName: z.string(), photoUrl: z.string().nullish() }),
});

export const VoteCategoriesSchema = z.object({
  program: InfluencerProgramSchema,
  me: InfluencerMeSchema,
  categories: z.array(
    z.object({
      id: z.string(),
      slug: z.string(),
      name: z.string(),
      description: z.string().nullish(),
      influencerCount: z.number().default(0),
      preview: z.array(z.object({ displayName: z.string(), photoUrl: z.string().nullish() })).default([]),
      myVote: z.object({ influencerId: z.string(), displayName: z.string() }).nullish(),
      results: z.array(ResultRowSchema).nullish(),
    }),
  ),
});
export type VoteCategories = z.infer<typeof VoteCategoriesSchema>;

export const VoteCategorySchema = z.object({
  program: InfluencerProgramSchema,
  me: InfluencerMeSchema,
  category: z.object({ id: z.string(), slug: z.string(), name: z.string(), description: z.string().nullish() }),
  myVote: z.string().nullish(),
  influencers: z.array(CreatorSchema),
  categories: z.array(z.object({ slug: z.string(), name: z.string(), voted: z.boolean().default(false) })).default([]),
});
export type VoteCategory = z.infer<typeof VoteCategorySchema>;

export const VoteResultSchema = z.object({
  category: z.object({ slug: z.string(), name: z.string() }),
  myVote: z.object({ influencerId: z.string(), displayName: z.string() }).nullish(),
});

const CategoryOptionSchema = z.object({
  id: z.string(),
  slug: z.string().nullish(),
  name: z.string(),
  description: z.string().nullish(),
});
export type CategoryOption = z.infer<typeof CategoryOptionSchema>;

const ApprovedInfluencerSchema = z.object({
  slug: z.string().nullish(),
  category: z.object({ slug: z.string().nullish(), name: z.string() }).nullish(),
  shareUrl: z.string(),
  shareMessage: z.string().nullish(),
  storyText: z.string().nullish(),
});

/** participation.influencerSummit (§16.6). */
export const InfluencerSummitBoxSchema = z.object({
  /** NONE, PENDING, APPROVED, REJECTED, REMOVED. */
  status: z.string(),
  influencer: ApprovedInfluencerSchema.nullish(),
  categories: z.array(CategoryOptionSchema).default([]),
  vote: z
    .object({
      state: z.string(),
      opensAt: z.string().nullish(),
      closesAt: z.string().nullish(),
      resultsPublished: z.boolean().default(false),
      votedCount: z.number().default(0),
      categoryCount: z.number().default(0),
    })
    .nullish(),
});
export type InfluencerSummitBox = z.infer<typeof InfluencerSummitBoxSchema>;

/** GET /users/me/influencer (§16.5). */
export const MyInfluencerSchema = z.object({
  status: z.string(),
  applicationsOpen: z.boolean().default(false),
  event: z.object({ slug: z.string(), title: z.string() }).passthrough().nullish(),
});
export type MyInfluencer = z.infer<typeof MyInfluencerSchema>;

/** POST /events/{slug}/register body for the Influencer Summit (§16.6). */
export interface InfluencerApplicationInput {
  displayName: string;
  bio: string;
  preferredCategoryId?: string;
  platforms: { platform: string; value: string; followers?: string; name?: string }[];
}

// ─── Give a pass at the scanner (§18.8) ──────────────────────────────────────

export const IssuablePassSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** Rupees. */
  price: z.number(),
  perTeam: z.boolean().default(false),
  event: z.object({ id: z.string(), title: z.string() }).nullish(),
  days: z.array(z.string()).default([]),
  status: z.string(),
  hidden: z.boolean().default(false),
  /** Stock left: null = no limit, 0 = sold out. */
  left: z.number().nullable().default(null),
});
export type IssuablePass = z.infer<typeof IssuablePassSchema>;

export const IssuablePassesSchema = z.object({
  canIssue: z.boolean().default(false),
  canTakeBackAny: z.boolean().default(false),
  passTypes: z.array(IssuablePassSchema).default([]),
});

export const PersonPassesSchema = z.object({
  passes: z
    .array(
      z.object({
        name: z.string(),
        days: z.array(z.string()).default([]),
        orderNumber: z.string(),
        byHand: z.boolean().default(false),
        canTakeBack: z.boolean().default(false),
      }),
    )
    .default([]),
});
export type PersonPass = z.infer<typeof PersonPassesSchema>['passes'][number];

export const PassQuoteSchema = z.object({
  pass: z.object({ id: z.string(), name: z.string(), price: z.number(), perTeam: z.boolean().default(false) }).passthrough(),
  team: z.object({ name: z.string(), members: z.number() }).nullish(),
  holders: z.array(z.string()).default([]),
  code: z.object({ code: z.string(), label: z.string().nullish(), ambassador: z.boolean().default(false) }).nullish(),
  discount: z.number().default(0),
  amount: z.number(),
});
export type PassQuote = z.infer<typeof PassQuoteSchema>;

export const PassGivenSchema = z.object({
  orderNumber: z.string(),
  pass: z.object({ name: z.string(), event: z.string().nullish() }).passthrough(),
  team: z.object({ name: z.string() }).nullish(),
  holders: z.array(z.object({ id: z.string(), name: z.string() })).default([]),
  amount: z.number().nullish(),
  discount: z.number().nullish(),
});
export type PassGiven = z.infer<typeof PassGivenSchema>;

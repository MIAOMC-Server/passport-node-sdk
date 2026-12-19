// ─── Config ──────────────────────────────────────────────────────

export type MIAOMCPassportConfig = {
    appId: string
    appSecret: string
    baseUrl?: string

    advancedConfig?: {
        authorizationHeader?: {
            appIdHeader?: string
            appNonceHeader?: string
            appSignatureHeader?: string
            appSignatureExpiresHeader?: string
            appIntrospectTokenHeader?: string
        }
    }
}

// ─── API Response Wrapper ────────────────────────────────────────

export type PassportApiResponse<T = unknown> = {
    status: boolean
    code: number
    message: string
    data?: T
}

// ─── Common OAuth Enums & Scopes ─────────────────────────────────

export type OAuthSubjectType = 'user' | 'profile'

export type UserStatus = 'active' | 'inactive' | 'suspended' | 'banned'

export type ProfileStatus = 'active' | 'inactive' | 'suspended' | 'banned'

export type UserGlobalRole = 'member' | 'moderator' | 'staff' | 'owner'

export type PlayerRole = 'member' | 'moderator' | 'staff' | 'owner'

export type AppScope =
    | 'passport:identity:none'
    | 'passport:identity:basic'
    | 'passport:identity:full'
    | 'passport:identity:email'
    | 'passport:identity:real_id'

export type OAuthRequireClaimType = 'email' | 'real_id'

// ─── Ticket Generate (POST /oauth/ticket/generate) ───────────────

export type OAuthTicketGenerateResponse = {
    ticket: string
    redirect_to: string
}

// ─── Ticket Redeem (POST /oauth/ticket/redeem) ───────────────────

export type OAuthTicketRedeemResponse = {
    introspect_token: string
}

// ─── Introspect Redeem (GET /oauth/introspect/redeem) ────────────

export type IntrospectMetaData = {
    pairwised: boolean
    is_rotate: boolean
    rotated_at: number | null
    created_at: number
    expired_at: number
}

export type RequiredUserBasicData = {
    display_name: string
    email?: string
}

export type RequiredUserProfilePlayer = {
    uuid: string
    name: string
    role: PlayerRole
}

export type RequiredUserProfileItem = {
    status: ProfileStatus
    is_primary: boolean
    player: RequiredUserProfilePlayer
}

export type RequiredUserFullData = {
    status: UserStatus
    display_name: string
    role: UserGlobalRole
    username: string
    email: string
    profiles: RequiredUserProfileItem[]
}

export type RequiredProfileBasicData = {
    player: {
        uuid: string
        name: string
    }
}

export type RequiredProfileFullData = {
    status: ProfileStatus
    is_primary: boolean
    player: RequiredUserProfilePlayer
}

export type IntrospectUserRequiredData = RequiredUserBasicData | RequiredUserFullData | null

export type IntrospectProfileRequiredData = RequiredProfileBasicData | RequiredProfileFullData | null

export type IntrospectRequiredData = IntrospectUserRequiredData | IntrospectProfileRequiredData

export type IntrospectData<TRequired extends IntrospectRequiredData = IntrospectRequiredData> = {
    app_id: string
    app_scope: AppScope[]
    subject_type: OAuthSubjectType
    subject_id: string
    subject_name: string
    need_rotate: boolean
    meta_data: IntrospectMetaData
    required_data?: TRequired
}

export type OAuthIntrospectRedeemResponse<
    TRequired extends IntrospectRequiredData = IntrospectRequiredData
> = {
    introspect_data: IntrospectData<TRequired>
    required_data: TRequired
}

// ─── Introspect Require (POST /oauth/introspect/require) ─────────

export type OAuthIntrospectRequireIdentifier =
    | { introspectToken: string; subjectId?: string }
    | { subjectId: string; introspectToken?: string }

export type OAuthIntrospectRequireOptions<TClaim extends OAuthRequireClaimType = OAuthRequireClaimType> = {
    required: TClaim
} & OAuthIntrospectRequireIdentifier

export type OAuthIntrospectRequireEmailResponse = {
    email: string
}

export type OAuthIntrospectRequireRealIdResponse = {
    real_id: string
}

export type OAuthIntrospectRequireResponseMap = {
    email: OAuthIntrospectRequireEmailResponse
    real_id: OAuthIntrospectRequireRealIdResponse
}

export type OAuthIntrospectRequireResponse =
    | OAuthIntrospectRequireEmailResponse
    | OAuthIntrospectRequireRealIdResponse

// ─── Introspect Rotate (GET /oauth/introspect/rotate) ────────────

export type OAuthIntrospectRotateResponse = {
    introspect_token: string
}

import type {
    AppScope,
    IntrospectData,
    IntrospectMetaData,
    IntrospectProfileRequiredData,
    IntrospectRequiredData,
    IntrospectUserRequiredData,
    MIAOMCPassportConfig,
    OAuthIntrospectRedeemResponse,
    OAuthIntrospectRequireEmailResponse,
    OAuthIntrospectRequireIdentifier,
    OAuthIntrospectRequireOptions,
    OAuthIntrospectRequireRealIdResponse,
    OAuthIntrospectRequireResponse,
    OAuthIntrospectRequireResponseMap,
    OAuthIntrospectRotateResponse,
    OAuthRequireClaimType,
    OAuthSubjectType,
    OAuthTicketGenerateResponse,
    OAuthTicketRedeemResponse,
    PassportApiResponse,
    PlayerRole,
    ProfileStatus,
    RequiredProfileBasicData,
    RequiredProfileFullData,
    RequiredUserBasicData,
    RequiredUserFullData,
    RequiredUserProfileItem,
    RequiredUserProfilePlayer,
    UserGlobalRole,
    UserStatus
} from './types/passport'
import { PassportService } from './service/passport.service'

export class MIAOMCPassport {
    private PassportConfig: MIAOMCPassportConfig
    private passportService: PassportService

    constructor(config: MIAOMCPassportConfig) {
        this.PassportConfig = this.standardizeConfig(config)
        this.passportService = new PassportService(this.PassportConfig)
    }

    private standardizeConfig(config: MIAOMCPassportConfig): MIAOMCPassportConfig {
        const rawBaseUrl = config.baseUrl || 'https://passport.miaomc.com/api/v1'
        const standardizedConfig: MIAOMCPassportConfig = {
            appId: config.appId,
            appSecret: config.appSecret,
            baseUrl: rawBaseUrl.replace(/\/+$/, ''),
            advancedConfig: {
                authorizationHeader: {
                    appIdHeader: config.advancedConfig?.authorizationHeader?.appIdHeader || 'x-miaomc-app-id',
                    appNonceHeader: config.advancedConfig?.authorizationHeader?.appNonceHeader || 'x-miaomc-app-nonce',
                    appSignatureHeader:
                        config.advancedConfig?.authorizationHeader?.appSignatureHeader || 'x-miaomc-signature',
                    appSignatureExpiresHeader:
                        config.advancedConfig?.authorizationHeader?.appSignatureExpiresHeader ||
                        'x-miaomc-signature-expired-at',
                    appIntrospectTokenHeader:
                        config.advancedConfig?.authorizationHeader?.appIntrospectTokenHeader || 'x-miaomc-introspect'
                }
            }
        }

        return standardizedConfig
    }

    // ─── Ticket ──────────────────────────────────────────────────

    /**
     * 生成临时 OAuth Ticket
     * @param redirectUrl - 授权成功后的回调地址（必须匹配应用注册的 callbackUrls 之一）
     * @returns ticket 和 redirect_to（Passport 授权页地址）
     */
    async generateTicket(redirectUrl: string) {
        return this.passportService.generateTicket(redirectUrl)
    }

    /**
     * 兑换 OAuth Ticket 为 Introspect Token
     * @param ticket - 从授权回调中获取的 ticket
     * @returns introspect_token
     */
    async redeemTicket(ticket: string) {
        return this.passportService.redeemTicket(ticket)
    }

    // ─── Introspect ──────────────────────────────────────────────

    /**
     * 验证 Introspect Token 有效性，获取主体信息及按 Scope 裁剪后的 required_data
     * @param introspectToken - Introspect Token
     * @returns introspect_data 和 required_data
     */
    async redeemIntrospect<TRequired extends IntrospectRequiredData = IntrospectRequiredData>(introspectToken: string) {
        return this.passportService.redeemIntrospect<TRequired>(introspectToken)
    }

    /**
     * 按需提取敏感扩展声明（email 或 real_id）
     * 支持通过 introspectToken（Header，优先）或 subjectId（Body）指定主体
     * @param options - 请求选项（required 以及 introspectToken / subjectId）
     * @returns 对应的敏感声明数据（{ email } 或 { real_id }）
     */
    async requireIntrospect<TClaim extends OAuthRequireClaimType>(options: OAuthIntrospectRequireOptions<TClaim>) {
        return this.passportService.requireIntrospect(options)
    }

    /**
     * 轮换 Introspect Token
     * @param introspectToken - 当前的 Introspect Token
     * @returns 新的 introspect_token
     */
    async rotateIntrospect(introspectToken: string) {
        return this.passportService.rotateIntrospect(introspectToken)
    }

    // ─── Sensitive Claims Shortcuts ──────────────────────────────

    /**
     * 快捷方法：提取用户真实邮箱（需要 passport:identity:email Scope）
     * @param identifier - 主体 subjectId 字符串，或包含 introspectToken / subjectId 的对象
     * @returns 解析后的真实邮箱地址
     */
    async resolveEmail(identifier: string | OAuthIntrospectRequireIdentifier) {
        return this.passportService.resolveEmail(identifier)
    }

    /**
     * 快捷方法：解析主体真实原始 ID（需要 passport:identity:real_id Scope）
     * @param identifier - 主体 subjectId 字符串，或包含 introspectToken / subjectId 的对象
     * @returns 解析后的主体真实原始 ID
     */
    async resolveRealId(identifier: string | OAuthIntrospectRequireIdentifier) {
        return this.passportService.resolveRealId(identifier)
    }
}

// Re-export types for consumers
export type {
    MIAOMCPassportConfig,
    PassportApiResponse,
    OAuthSubjectType,
    UserStatus,
    ProfileStatus,
    UserGlobalRole,
    PlayerRole,
    AppScope,
    OAuthRequireClaimType,
    OAuthTicketGenerateResponse,
    OAuthTicketRedeemResponse,
    IntrospectMetaData,
    RequiredUserBasicData,
    RequiredUserProfilePlayer,
    RequiredUserProfileItem,
    RequiredUserFullData,
    RequiredProfileBasicData,
    RequiredProfileFullData,
    IntrospectUserRequiredData,
    IntrospectProfileRequiredData,
    IntrospectRequiredData,
    IntrospectData,
    OAuthIntrospectRedeemResponse,
    OAuthIntrospectRequireIdentifier,
    OAuthIntrospectRequireOptions,
    OAuthIntrospectRequireEmailResponse,
    OAuthIntrospectRequireRealIdResponse,
    OAuthIntrospectRequireResponseMap,
    OAuthIntrospectRequireResponse,
    OAuthIntrospectRotateResponse
}

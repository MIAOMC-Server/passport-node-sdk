import type {
    IntrospectRequiredData,
    MIAOMCPassportConfig,
    OAuthIntrospectRedeemResponse,
    OAuthIntrospectRequireEmailResponse,
    OAuthIntrospectRequireIdentifier,
    OAuthIntrospectRequireOptions,
    OAuthIntrospectRequireRealIdResponse,
    OAuthIntrospectRequireResponseMap,
    OAuthIntrospectRotateResponse,
    OAuthRequireClaimType,
    OAuthTicketGenerateResponse,
    OAuthTicketRedeemResponse,
    PassportApiResponse
} from '../types/passport'
import { RequestService } from './request.service'

const DEFAULT_EXPIRES_SECONDS = 30

export class PassportService {
    private requestService: RequestService

    constructor(config: MIAOMCPassportConfig) {
        this.requestService = new RequestService(config)
    }

    /**
     * 生成临时 OAuth Ticket
     * POST /oauth/ticket/generate
     * @param redirectUrl - 授权成功后的回调地址（必须匹配应用注册的 callbackUrls 之一）
     */
    async generateTicket(redirectUrl: string): Promise<PassportApiResponse<OAuthTicketGenerateResponse>> {
        return this.requestService.sendRequest<OAuthTicketGenerateResponse>(
            'POST',
            DEFAULT_EXPIRES_SECONDS,
            '/oauth/ticket/generate',
            { body: { redirect_url: redirectUrl } }
        )
    }

    /**
     * 兑换 OAuth Ticket 为 Introspect Token
     * POST /oauth/ticket/redeem
     * @param ticket - 从授权回调中获取的 ticket
     */
    async redeemTicket(ticket: string): Promise<PassportApiResponse<OAuthTicketRedeemResponse>> {
        return this.requestService.sendRequest<OAuthTicketRedeemResponse>(
            'POST',
            DEFAULT_EXPIRES_SECONDS,
            '/oauth/ticket/redeem',
            { body: { ticket } }
        )
    }

    /**
     * 验证 Introspect Token 有效性，获取主体信息及按 Scope 裁剪后的 required_data
     * GET /oauth/introspect/redeem
     * @param introspectToken - Introspect Token
     */
    async redeemIntrospect<TRequired extends IntrospectRequiredData = IntrospectRequiredData>(
        introspectToken: string
    ): Promise<PassportApiResponse<OAuthIntrospectRedeemResponse<TRequired>>> {
        return this.requestService.sendRequest<OAuthIntrospectRedeemResponse<TRequired>>(
            'GET',
            DEFAULT_EXPIRES_SECONDS,
            '/oauth/introspect/redeem',
            { introspectToken }
        )
    }

    /**
     * 按需提取敏感扩展声明（email / real_id）
     * POST /oauth/introspect/require
     * @param options - 请求参数，支持通过 introspectToken（Header）或 subjectId（Body）指定主体
     */
    async requireIntrospect<TClaim extends OAuthRequireClaimType>(
        options: OAuthIntrospectRequireOptions<TClaim>
    ): Promise<PassportApiResponse<OAuthIntrospectRequireResponseMap[TClaim]>> {
        const introspectToken = options.introspectToken?.trim() || undefined
        const subjectId = options.subjectId?.trim() || undefined

        if (!introspectToken && !subjectId) {
            throw new Error('requireIntrospect requires a non-empty introspectToken or subjectId')
        }

        const body: { required: TClaim; subjectId?: string } = {
            required: options.required
        }

        // 服务端在携带 x-miaomc-introspect Header 时会优先使用 Token 并忽略 Body subjectId
        if (!introspectToken && subjectId) {
            body.subjectId = subjectId
        }

        return this.requestService.sendRequest<OAuthIntrospectRequireResponseMap[TClaim]>(
            'POST',
            DEFAULT_EXPIRES_SECONDS,
            '/oauth/introspect/require',
            {
                body,
                introspectToken
            }
        )
    }

    /**
     * 轮换 Introspect Token
     * GET /oauth/introspect/rotate
     * @param introspectToken - 当前的 Introspect Token
     */
    async rotateIntrospect(introspectToken: string): Promise<PassportApiResponse<OAuthIntrospectRotateResponse>> {
        return this.requestService.sendRequest<OAuthIntrospectRotateResponse>(
            'GET',
            DEFAULT_EXPIRES_SECONDS,
            '/oauth/introspect/rotate',
            { introspectToken }
        )
    }

    /**
     * 快捷方法：提取用户真实邮箱（需要 passport:identity:email Scope）
     * POST /oauth/introspect/require (required = 'email')
     * @param identifier - 主体 subjectId 字符串，或包含 introspectToken / subjectId 的对象
     */
    async resolveEmail(
        identifier: string | OAuthIntrospectRequireIdentifier
    ): Promise<PassportApiResponse<OAuthIntrospectRequireEmailResponse>> {
        const normalized = typeof identifier === 'string' ? { subjectId: identifier } : identifier
        return this.requireIntrospect({
            required: 'email',
            ...normalized
        })
    }

    /**
     * 快捷方法：解析主体真实原始 ID（需要 passport:identity:real_id Scope）
     * POST /oauth/introspect/require (required = 'real_id')
     * @param identifier - 主体 subjectId 字符串，或包含 introspectToken / subjectId 的对象
     */
    async resolveRealId(
        identifier: string | OAuthIntrospectRequireIdentifier
    ): Promise<PassportApiResponse<OAuthIntrospectRequireRealIdResponse>> {
        const normalized = typeof identifier === 'string' ? { subjectId: identifier } : identifier
        return this.requireIntrospect({
            required: 'real_id',
            ...normalized
        })
    }
}

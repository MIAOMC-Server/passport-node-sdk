# MIAOMC Passport Node SDK

[![npm version](https://img.shields.io/npm/v/@miaomc/passport-node-sdk)](https://www.npmjs.com/package/@miaomc/passport-node-sdk)
[![license](https://img.shields.io/npm/l/@miaomc/passport-node-sdk)](https://www.npmjs.com/package/@miaomc/passport-node-sdk)

用于 Node.js 的 MIAOMC Passport SDK，提供了与 MIAOMC Passport OAuth API 交互的功能，包括请求签名（HMAC-SHA256）、鉴权以及支持 **User 级**与 **Profile 级**主体的完整 OAuth 调用。

## 安装

```bash
npm install @miaomc/passport-node-sdk
```

## 快速开始

```typescript
import { MIAOMCPassport } from '@miaomc/passport-node-sdk'

const passport = new MIAOMCPassport({
    appId: 'your-app-id',
    appSecret: 'your-app-secret'
})

// 1. 生成 Ticket，获取授权跳转地址（redirectUrl 需在应用 callback_urls 白名单中）
const { data: ticketInfo } = await passport.generateTicket('https://your-app.com/callback')
// 请将用户重定向到 ticketInfo.redirect_to 进行授权
// 授权完成后，Passport 会以 GET 形式带上 passport-ticket 参数重定向到回调地址

// 2. 用户授权回调后，用回调中的 ticket 兑换 Introspect Token
const redeemResult = await passport.redeemTicket(ticket)
const introspectToken = redeemResult.data!.introspect_token

// 3. 验证 Introspect Token，获取主体信息及按 Scope 裁剪后的 required_data
const introspectResult = await passport.redeemIntrospect(introspectToken)
const { introspect_data, required_data } = introspectResult.data!
console.log(introspect_data.subject_type, introspect_data.subject_id, introspect_data.subject_name)

// 4. 按需提取敏感扩展声明（如 email / real_id）
// 模式 A：携带 Introspect Token（推荐，0 次 DB 读开销）
const emailByToken = await passport.requireIntrospect({
    required: 'email',
    introspectToken
})
// 模式 B：通过 subjectId 直传（无 Token 时）
const emailBySubject = await passport.resolveEmail(introspect_data.subject_id)
const realIdResult = await passport.resolveRealId({ introspectToken })
```

## API 参考

### 初始化

```typescript
import { MIAOMCPassport } from '@miaomc/passport-node-sdk'

const passport = new MIAOMCPassport(config)
```

#### 配置参数

| 参数             | 类型     | 必填 | 说明                                                    |
| ---------------- | -------- | ---- | ------------------------------------------------------- |
| `appId`          | `string` | ✅   | 应用 ID                                                 |
| `appSecret`      | `string` | ✅   | 应用密钥                                                |
| `baseUrl`        | `string` | ❌   | API 基础地址，默认 `https://passport.miaomc.com/api/v1` |
| `advancedConfig` | `object` | ❌   | 高级配置，可自定义请求头名称                            |

<details>
<summary>高级配置示例</summary>

```typescript
const passport = new MIAOMCPassport({
    appId: 'your-app-id',
    appSecret: 'your-app-secret',
    advancedConfig: {
        authorizationHeader: {
            appIdHeader: 'x-miaomc-app-id',
            appNonceHeader: 'x-miaomc-app-nonce',
            appSignatureHeader: 'x-miaomc-signature',
            appSignatureExpiresHeader: 'x-miaomc-signature-expired-at',
            appIntrospectTokenHeader: 'x-miaomc-introspect'
        }
    }
})
```

</details>

---

### Ticket

#### `generateTicket(redirectUrl)`

生成临时 OAuth Ticket（`POST /oauth/ticket/generate`），返回 ticket 和 Passport 授权页地址。

```typescript
const result = await passport.generateTicket('https://your-app.com/callback')
```

**参数：**

| 参数          | 类型     | 说明                                              |
| ------------- | -------- | ------------------------------------------------- |
| `redirectUrl` | `string` | 授权成功后的回调地址，必须匹配已注册的回调白名单 |

**返回：**

```typescript
{
    status: boolean,
    code: number,
    message: string,
    data: {
        ticket: string,        // 生成的临时 ticket
        redirect_to: string    // Passport 授权页地址，需将用户重定向到此地址
    }
}
```

#### `redeemTicket(ticket)`

用回调中获取的 ticket 兑换 Introspect Token（`POST /oauth/ticket/redeem`）。

```typescript
const result = await passport.redeemTicket('ticket-from-callback')
const introspectToken = result.data?.introspect_token
```

**参数：**

| 参数     | 类型     | 说明                      |
| -------- | -------- | ------------------------- |
| `ticket` | `string` | 从授权回调中获取的 ticket |

**返回：**

```typescript
{
    status: boolean,
    code: number,
    message: string,
    data: {
        introspect_token: string // Introspect Token，用于验证主体身份
    }
}
```

---

### Introspect

#### `redeemIntrospect<TRequired>(introspectToken)`

验证 Introspect Token 的有效性（`GET /oauth/introspect/redeem`），返回主体信息与根据应用 Scope 投影裁剪后的 `required_data`。

```typescript
const result = await passport.redeemIntrospect(introspectToken)

// 若已知应用类型与 Scope，可传入泛型参数获取更精确的 required_data 类型：
// const result = await passport.redeemIntrospect<RequiredUserFullData>(introspectToken)
```

**参数：**

| 参数              | 类型     | 说明             |
| ----------------- | -------- | ---------------- |
| `introspectToken` | `string` | Introspect Token |

**返回：**

```typescript
{
    status: boolean,
    code: number,
    message: string,
    data: {
        introspect_data: {
            app_id: string,
            subject_type: 'user' | 'profile', // 主体类型（用户级 / 档案级）
            subject_id: string,               // 主体 ID（开启 pairwise 时为匿名 ID）
            subject_name: string,             // 主体名称（显示名或玩家名）
            need_rotate: boolean,             // 是否需要轮换 token
            meta_data: {
                pairwised: boolean,
                is_rotate: boolean,
                rotated_at: number | null,
                created_at: number,
                expired_at: number
            },
            required_data?: IntrospectRequiredData
        },
        required_data: IntrospectRequiredData // 按 App Scope 裁剪：basic / full / null
    }
}
```

`required_data` 根据 `subject_type` 与应用 Scope 裁剪为以下结构之一（`passport:identity:none` 时为 `null`）：

- **User (`passport:identity:basic`)**: `{ display_name: string, email?: string }`
- **User (`passport:identity:full`)**: `{ status, display_name, role, username, email, profiles: Array<{ status, is_primary, player: { uuid, name, role } }> }`
- **Profile (`passport:identity:basic`)**: `{ player: { uuid: string, name: string } }`
- **Profile (`passport:identity:full`)**: `{ status, is_primary, player: { uuid, name, role } }`

#### `requireIntrospect(options)`

按需提取敏感扩展声明（`POST /oauth/introspect/require`），支持 `email`（需 `passport:identity:email`）与 `real_id`（需 `passport:identity:real_id`）。

支持两种主体标识模式：
- **模式 A（推荐）**：传入 `introspectToken`（通过 `x-miaomc-introspect` Header 传递，优先使用）
- **模式 B**：未携带 Token 时通过 `subjectId` 传入（通过 Body `subjectId` 传递，开启 Pairwise 时服务端自动反查并校验 App 归属）

```typescript
// 通过 Introspect Token 获取邮箱
const emailRes = await passport.requireIntrospect({
    required: 'email',
    introspectToken
})

// 通过 subjectId 获取真实原始 ID
const realIdRes = await passport.requireIntrospect({
    required: 'real_id',
    subjectId: introspect_data.subject_id
})
```

**返回：**
- `required: 'email'` 时：`data: { email: string }`
- `required: 'real_id'` 时：`data: { real_id: string }`

#### `rotateIntrospect(introspectToken)`

轮换 Introspect Token（`GET /oauth/introspect/rotate`），旧 token 将在新 token 生成后短时间内失效。

```typescript
const result = await passport.rotateIntrospect(introspectToken)
const newToken = result.data?.introspect_token
```

**参数：**

| 参数              | 类型     | 说明                    |
| ----------------- | -------- | ----------------------- |
| `introspectToken` | `string` | 当前的 Introspect Token |

**返回：**

```typescript
{
    status: boolean,
    code: number,
    message: string,
    data: {
        introspect_token: string // 新的 Introspect Token
    }
}
```

---

### 敏感声明快捷方法

#### `resolveEmail(identifier)`

快捷调用 `requireIntrospect({ required: 'email', ... })` 获取用户真实邮箱（需要 `passport:identity:email` Scope）。

```typescript
// 传入 subjectId 字符串
const res1 = await passport.resolveEmail(subjectId)

// 或传入对象（支持 introspectToken / subjectId）
const res2 = await passport.resolveEmail({ introspectToken })
console.log(res2.data?.email)
```

#### `resolveRealId(identifier)`

快捷调用 `requireIntrospect({ required: 'real_id', ... })` 解析主体真实原始 ID（需要 `passport:identity:real_id` Scope）。

```typescript
// 传入 subjectId 字符串
const res1 = await passport.resolveRealId(subjectId)

// 或传入对象（支持 introspectToken / subjectId）
const res2 = await passport.resolveRealId({ introspectToken })
console.log(res2.data?.real_id)
```

## 授权流程

```mermaid
sequenceDiagram
    App->>SDK: generateTicket(redirectUrl)
    SDK->>Passport: POST /oauth/ticket/generate
    Passport-->>SDK: { ticket, redirect_to }
    SDK-->>App: 返回授权页地址

    App->>Passport: 重定向用户到 redirect_to
    Passport->>App: 回调 redirectUrl?passport-ticket=xxx

    App->>SDK: redeemTicket(ticket)
    SDK->>Passport: POST /oauth/ticket/redeem
    Passport-->>SDK: { introspect_token }
    SDK-->>App: 返回 introspect_token

    App->>SDK: redeemIntrospect(introspectToken)
    SDK->>Passport: GET /oauth/introspect/redeem
    Passport-->>SDK: { introspect_data, required_data }
    SDK-->>App: 返回主体信息与裁剪后的身份数据

    App->>SDK: requireIntrospect({ required, introspectToken | subjectId })
    SDK->>Passport: POST /oauth/introspect/require
    Passport-->>SDK: { email } | { real_id }
    SDK-->>App: 返回按需敏感声明

    App->>SDK: rotateIntrospect(introspectToken)
    SDK->>Passport: GET /oauth/introspect/rotate
    Passport-->>SDK: { introspect_token }
    SDK-->>App: 返回新的 introspect_token
```

您需要主动管理 Passport 签发的 Introspect Token，请勿每次都发起 Ticket 生成请求，否则可能被限流拒绝。

当 Introspect Token 需要轮换时会在 `redeemIntrospect` 的返回中提示 `introspect_data.need_rotate: true`，请调用 `rotateIntrospect` 获取新的 Token 后替换旧的 Token。

## 类型导出

SDK 导出了所有 TypeScript 类型，方便在项目中使用：

```typescript
import type {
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
} from '@miaomc/passport-node-sdk'
```

## 错误处理

所有 API 方法返回统一的响应格式，建议通过 `status` 字段判断请求是否成功：

```typescript
try {
    const result = await passport.redeemIntrospect(token)
    if (!result.status) {
        console.error(`请求失败: ${result.message} (code: ${result.code})`)
        return
    }
    // 正常处理 result.data
} catch (error) {
    console.error('网络错误或签名异常:', error)
}
```

## 申请方式

当前，MIAOMC Passport 仅对受信任的合作伙伴开放。若您希望使用 MIAOMC Passport，请联系 support@miaomc.cn

若您有权限可直接访问 [MIAOMC Passport 开放平台](https://passport.miaomc.cn/dashboard/open-platform) 注册应用。

MIAOMC Passport 可提供测试环境的访问权限，在上线前请务必在测试环境中进行充分的测试。

## License

MIT

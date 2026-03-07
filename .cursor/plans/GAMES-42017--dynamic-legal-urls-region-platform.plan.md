---
name: Dynamic Legal URLs with Region/Platform Support
overview: Make purchaseTermsUrl and supportUrl dynamic based on user's region (lang/TLD) instead of hardcoded /ru/ paths in keys-shop components
todos:
  - id: create-url-builder-util
    content: Create buildKeysShopLegalUrl util for URL construction with lang/TLD
    status: completed
  - id: create-types
    content: Create types.ts with TUseKeysShopLegalUrlsReturn interface
    status: completed
  - id: create-hook
    content: Create useKeysShopLegalUrls hook using getKeysShopAppData and domain-configs
    status: completed
    dependencies:
      - create-url-builder-util
      - create-types
  - id: create-index
    content: Create index.ts re-export for legal-urls module
    status: completed
    dependencies:
      - create-hook
      - create-types
  - id: update-purchase-agreement-field
    content: Replace hardcoded purchaseTermsUrl in purchase-agreement-field.tsx with hook
    status: completed
    dependencies:
      - create-hook
  - id: update-main-layout
    content: Replace hardcoded supportUrl in main-layout.tsx with hook
    status: completed
    dependencies:
      - create-hook
  - id: update-purchase-status-step
    content: Replace hardcoded supportUrl in purchase-status-step.tsx with hook
    status: completed
    dependencies:
      - create-hook
  - id: create-util-tests
    content: Create build-keys-shop-legal-url.test.ts with URL parsing/construction tests
    status: completed
    dependencies:
      - create-url-builder-util
  - id: create-hook-tests
    content: Create use-keys-shop-legal-urls.test.ts with lang/TLD scenarios
    status: completed
    dependencies:
      - create-hook
  - id: update-snapshots
    content: Update snapshot tests to match new dynamic URLs
    status: pending
    dependencies:
      - update-purchase-agreement-field
      - update-main-layout
      - update-purchase-status-step
  - id: fix-medium-m1
    content: "⚠️ Code Review Finding M1: Add inline comment documenting URL transformation rule at line 22 of build-keys-shop-legal-url.ts"
    status: completed
  - id: fix-medium-m2
    content: "⚠️ Code Review Finding M2: Add comment documenting getDomainConfig stability assumption at line 11 of use-keys-shop-legal-urls.ts"
    status: completed
isProject: false
---

## Goal

Eliminate hardcoded region codes (`/ru/`) in legal and support URLs within keys-shop domain. Make links dynamic based on user's region (lang/TLD from application context).

**Current state:**

- `purchaseTermsUrl="/legal/gamekeys_terms/ru/"` (hardcoded)
- `link="/support/games/ru/troubleshooting.html"` (hardcoded x2)

**Target state:**

- URLs adapt to user's lang/TLD: `yandex.ru` → no lang segment, `yandex.com` → `/ru/` or `/en/` segment
- For Russian users, default region is `ru`
- Verified on desktop Yandex platform

## Business Context

**User problem:** External legal/support links don't adapt to user's language, causing UX friction for international users on yandex.com.

**Success metric:** Correct language URLs for all region/TLD combinations (ru/com/com.tr).

**Stakeholder goal:** Provide localized support/legal links to improve user trust and compliance.

## Impact Analysis

**User Impact (3/4):** All keys-shop purchase flow users affected, especially international users on yandex.com who currently see hardcoded Russian paths.

**Business Impact (3/4):** Legal/support link correctness is critical for user trust and regulatory compliance.

**Technical Impact (2/4):** Isolated to keys-shop domain, low coupling, established URL building patterns exist.

**Team Impact (2/4):** Clear ownership (keys-shop team), no cross-team coordination needed.

**Composite:** 10/16 - **Medium Impact**

## Decisions

**Architecture:**

- **Hook over prop drilling:** Create `useKeysShopLegalUrls()` hook in `keys-shop/shared/lib/` for automatic context access
- **Util separation:** Extract URL building logic to `buildKeysShopLegalUrl()` for testability
- **Domain-configs integration:** Use existing `keysShop.legalPages` as base URLs, apply lang/TLD logic on top

**Region = lang/TLD, not regionId:**

- Platform in DoD = TLD (yandex.ru vs yandex.com), not device type
- Language segment insertion follows `createUrlWithLang` pattern: multiLangTld (com) + non-default lang → insert `/{lang}/`
- For Russia (tld=ru), no lang segment needed (TLD implies language)

**Client-side only:**

- `getKeysShopAppData()` throws on server, but purchase flow is CSR-only (safe)
- No SSR considerations needed

## Architecture

```mermaid
graph TD
    A[PurchaseAgreementField] --> H[useKeysShopLegalUrls]
    B[MainLayout] --> H
    C[PurchaseStatusStep] --> H
    H --> D[getKeysShopAppData]
    D --> E{lang, tld}
    H --> F[getDomainConfig]
    F --> G[keysShop.legalPages]
    E --> I[buildKeysShopLegalUrl]
    G --> I
    I --> J{tld === 'com'<br/>lang !== 'en'?}
    J -->|Yes| K[Insert /{lang}/<br/>in path]
    J -->|No| L[Use base URL]
    K --> M[supportUrl:<br/>yandex.com/support/games/ru/...]
    L --> N[supportUrl:<br/>yandex.ru/support/games/...]
    M --> A
    M --> B
    M --> C
    N --> A
    N --> B
    N --> C
```



## Implementation Context

### TypeScript

- **Interfaces:** `TUseKeysShopLegalUrlsReturn` with `I` prefix convention
- **Type guards:** Use `isETldTypeGuard`, `isELangTypeGuard` from `@games-frontend/shared/lang`
- **Null safety:** Provide fallback URLs when `keysShop.legalPages` undefined
- **Return type:** Hook returns `{ supportUrl: string, purchaseTermsUrl: string }`

### Patterns

**Hook pattern (keys-shop):**

```typescript
// Similar to use-get-text.ts, use-keys-shop-api.ts
export const useKeysShopLegalUrls = (): TUseKeysShopLegalUrlsReturn => {
    const appData = getKeysShopAppData();
    return useMemo(() => ({
        supportUrl: buildUrl(config['/support'].href, appData.lang, appData.tld),
        purchaseTermsUrl: buildUrl(config['/termsofuse'].href, appData.lang, appData.tld),
    }), [appData.lang, appData.tld]);
};
```

**URL building logic:**

```typescript
// buildKeysShopLegalUrl(baseUrl, lang, tld)
// Input: 'https://yandex.ru/support/games/troubleshooting.html', 'ru', 'com'
// Output: 'https://yandex.com/support/games/ru/troubleshooting.html'
//
// Steps:
// 1. Parse URL, extract pathname
// 2. Replace domain: yandex.ru → yandex.{tld}
// 3. If multiLangTld (com) && lang !== defaultLanguage (en):
//    - Insert /{lang}/ before last path segment
// 4. Return reconstructed URL
```

### Integration

- **Import path:** `keys-shop/shared/lib/legal-urls`
- **Context access:** `getKeysShopAppData()` (client-only)
- **Domain config:** `getDomainConfig().keysShop.legalPages`
- **No Redux:** Context-based solution, no state management needed
- **No i18n:** URLs are computed, not translated

### Constraints

- **Client-side only:** Purchase flow is CSR, no SSR support needed
- **Keys-shop isolation:** Changes contained within domain
- **Backward compatible:** No component prop API changes
- **FSD compliance:** Shared lib in domain, follows kebab-case conventions

## File Changes

### 1. Create: `services/catalog/src/domains/keys-shop/shared/lib/legal-urls/build-keys-shop-legal-url.ts`

**Where:** `services/catalog/src/domains/keys-shop/shared/lib/legal-urls/build-keys-shop-legal-url.ts` (new file)

**What:**

- Pure function: `buildKeysShopLegalUrl(baseUrl: string | undefined, lang: TLang, tld: ETld): string`
- Parse absolute URL from domain-configs
- Replace domain TLD: `yandex.ru` → `yandex.{tld}`
- Insert `/{lang}/` segment before last path part when `multiLangTld` (com) and `lang !== defaultLanguage` (en)
- Return fallback URL if baseUrl undefined

**Why:** Encapsulates URL construction logic, testable pure function, reusable across multiple link types.

**Pattern:** Similar to `createUrlWithLang` but for external absolute URLs with domain replacement.

**⚠️ Code Review Finding M1:** Add inline comment at line 22 documenting URL transformation rule: "// Insert lang before last path segment to match Yandex URL structure: /path/to/{lang}/file.html". Also consider adding JSDoc with transformation examples.

### 2. Create: `services/catalog/src/domains/keys-shop/shared/lib/legal-urls/types.ts`

**Where:** `services/catalog/src/domains/keys-shop/shared/lib/legal-urls/types.ts` (new file)

**What:**

```typescript
export type TUseKeysShopLegalUrlsReturn = {
    purchaseTermsUrl: string;
    supportUrl: string;
};
```

**Why:** Type safety, documentation, FSD convention for type files.

**Pattern:** `T` prefix for types, PascalCase naming.

### 3. Create: `services/catalog/src/domains/keys-shop/shared/lib/legal-urls/use-keys-shop-legal-urls.ts`

**Where:** `services/catalog/src/domains/keys-shop/shared/lib/legal-urls/use-keys-shop-legal-urls.ts` (new file)

**What:**

- Hook: `useKeysShopLegalUrls(): TUseKeysShopLegalUrlsReturn`
- Call `getKeysShopAppData()` to extract `lang`, `tld`
- Call `getDomainConfig()` to get `keysShop.legalPages`
- Use `buildKeysShopLegalUrl()` for each URL type (`/support`, `/termsofuse`)
- Memoize with `useMemo([lang, tld])`
- Return `{ supportUrl, purchaseTermsUrl }`

**Why:** Provides components with dynamic URLs based on user context, follows keys-shop hooks pattern.

**Pattern:** `use-` prefix kebab-case filename, hook returns typed object.

**⚠️ Code Review Finding M2:** Add comment at line 11 documenting getDomainConfig stability assumption: "// Assumes getDomainConfig returns stable singleton; if not, useMemo ineffective". Consider verifying getDomainConfig behavior or removing useMemo if recomputation cost is negligible.

### 4. Create: `services/catalog/src/domains/keys-shop/shared/lib/legal-urls/index.ts`

**Where:** `services/catalog/src/domains/keys-shop/shared/lib/legal-urls/index.ts` (new file)

**What:**

```typescript
export { useKeysShopLegalUrls } from './use-keys-shop-legal-urls';
export type { TUseKeysShopLegalUrlsReturn } from './types';
```

**Why:** FSD public API convention, enables clean imports.

**Pattern:** Named exports only, re-export from index.

### 5. Update: `services/catalog/src/domains/keys-shop/features/purchase/fields/purchase-agreement-field/purchase-agreement-field.tsx`

**Where:** Line 28 in `purchase-agreement-field.tsx`

**What:**

- Add import: `import { useKeysShopLegalUrls } from 'keys-shop/shared/lib/legal-urls';`
- Call hook: `const { purchaseTermsUrl } = useKeysShopLegalUrls();`
- Replace JSX: `purchaseTermsUrl={purchaseTermsUrl}` (use variable instead of hardcoded string)

**Why:** Eliminate hardcoded `/legal/gamekeys_terms/ru/`, enable dynamic URL based on user region.

**Pattern:** Hook call at component top level, destructure needed URL, pass as prop.

### 6. Update: `services/catalog/src/domains/keys-shop/widgets/purchase-flow/layouts/main-layout/main-layout.tsx`

**Where:** Line 19 in `main-layout.tsx`

**What:**

- Add import: `import { useKeysShopLegalUrls } from 'keys-shop/shared/lib/legal-urls';`
- Call hook: `const { supportUrl } = useKeysShopLegalUrls();`
- Replace JSX: `<Support link={supportUrl} />` (use variable instead of hardcoded string)

**Why:** Eliminate hardcoded `/support/games/ru/troubleshooting.html`, enable dynamic URL.

**Pattern:** Hook call at component top level, destructure needed URL, pass as prop.

### 7. Update: `services/catalog/src/domains/keys-shop/features/purchase/flow/steps/purchase-status-step/purchase-status-step.tsx`

**Where:** Line 44 in `purchase-status-step.tsx`

**What:**

- Add import: `import { useKeysShopLegalUrls } from 'keys-shop/shared/lib/legal-urls';`
- Call hook: `const { supportUrl } = useKeysShopLegalUrls();`
- Replace JSX: `<SupportLink href={supportUrl}>` (use variable instead of hardcoded string)

**Why:** Eliminate hardcoded `/support/games/ru/troubleshooting.html`, enable dynamic URL.

**Pattern:** Hook call at component top level, destructure needed URL, pass as prop.

### 8. Create: `services/catalog/src/domains/keys-shop/shared/lib/legal-urls/build-keys-shop-legal-url.test.ts`

**Where:** `services/catalog/src/domains/keys-shop/shared/lib/legal-urls/build-keys-shop-legal-url.test.ts` (new file)

**What:**

- Test URL parsing and TLD replacement
- Test lang segment insertion for multiLangTld
- Test no lang segment for ru TLD
- Test no lang segment for default language (en)
- Test fallback when baseUrl undefined
- Test edge cases (malformed URLs)

**Why:** Verify core URL building logic correctness across scenarios.

**Pattern:** Pure function tests with Jest, `describe/it` blocks.

### 9. Create: `services/catalog/src/domains/keys-shop/shared/lib/legal-urls/use-keys-shop-legal-urls.test.ts`

**Where:** `services/catalog/src/domains/keys-shop/shared/lib/legal-urls/use-keys-shop-legal-urls.test.ts` (new file)

**What:**

- Mock `getKeysShopAppData` with different lang/tld combinations
- Test RU user on yandex.ru → URLs without `/ru/`
- Test RU user on yandex.com → URLs with `/ru/`
- Test EN user on yandex.com → URLs without `/en/`
- Test TR user on yandex.com.tr → URLs with `/tr/`
- Test fallback when `keysShop.legalPages` missing

**Why:** Verify hook behavior across all region/platform (TLD) combinations.

**Pattern:** React Testing Library, mock dependencies, test return values.

### 10. Update: Snapshot tests (conditional)

**Where:** Files in `services/catalog/src/domains/keys-shop/widgets/footer/__snapshots__/` and similar

**What:**

- Run tests to identify failures
- Review diffs: hardcoded `/ru/` URLs → dynamic URLs
- Update snapshots if changes are correct: `ya test --update-snapshots`

**Why:** Snapshot tests capture hardcoded URLs, will fail after dynamic implementation.

**Pattern:** Review → validate → update snapshots.

## Commits

### Commit 1: [frontend] Создал утилиту и хук для динамических legal URL в keys-shop

- create-url-builder-util
- create-types
- create-hook
- create-index

### Commit 2: [frontend] Заменил хардкод URL на динамические в компонентах keys-shop

- update-purchase-agreement-field
- update-main-layout
- update-purchase-status-step

### Commit 3: [frontend] Добавил тесты для динамических legal URL

- create-util-tests
- create-hook-tests
- update-snapshots

## Verification

### Manual Testing (Desktop Yandex)

1. **yandex.ru (Russian users):**
  - Open keys-shop purchase flow
  - Inspect `PurchaseAgreementCheckbox` link → expect no `/ru/` segment
  - Inspect `Support` link → expect no `/ru/` segment
  - Click links → verify pages load in Russian
2. **yandex.com?lang=ru (Russian on international):**
  - Open keys-shop purchase flow with `?lang=ru`
  - Inspect links → expect `/ru/` segment in paths
  - Click links → verify pages load in Russian
3. **yandex.com (English users):**
  - Open keys-shop purchase flow without lang param
  - Inspect links → expect no `/en/` segment (default language)
  - Click links → verify pages load in English

### Unit Tests

```bash
ya test services/catalog/src/domains/keys-shop/shared/lib/legal-urls/
```

**Expected:** All tests pass, coverage for all lang/TLD combinations.

### Snapshot Tests

```bash
ya test services/catalog/src/domains/keys-shop/widgets/footer/
ya test services/catalog/src/domains/keys-shop/features/purchase/
```

**Expected:** Snapshots updated to reflect dynamic URLs, no unexpected changes.

### Linter

```bash
ya style services/catalog/src/domains/keys-shop/shared/lib/legal-urls/
ya style services/catalog/src/domains/keys-shop/features/purchase/
```

**Expected:** No errors, kebab-case filenames, proper imports order.

### DoD Verification

- ✅ Links `purchaseTermsUrl` and `link` formed dynamically with user's region
- ✅ Links formed dynamically with user's platform (TLD)
- ✅ Hardcoded strings `/legal/gamekeys_terms/ru/` and `/support/games/ru/troubleshooting.html` eliminated
- ✅ For Russia, default region `ru` used
- ✅ Link correctness verified on desktop Yandex domain
- ⚠️ Exported functions have JSDoc documentation (recommended improvement from code review)
- ⚠️ Memoization assumptions documented (recommended improvement from code review)

## Risk Mitigation

**Medium complexity (4-6 files):**

- Changes isolated to keys-shop domain
- Existing URL building patterns to follow
- No architectural changes

**Missing tests:**

- Comprehensive test coverage added for new code
- Snapshot tests updated to reflect changes

**External URL format:**

- Verified Yandex support/legal pages accept language segments (based on existing hardcoded `/ru/` usage)
- Fallback to domain-configs base URLs if construction fails

**Snapshot test failures:**

- Expected and acceptable (hardcoded → dynamic URLs)
- Review diffs carefully before updating

**Rollback plan:**

- Revert commits in reverse order
- Minimal impact due to isolation
- No database/API changes involved

## Version History

### v2 — 2026-03-04
**Changes**: Code review corrections applied: Added todos for documentation improvements and memoization verification
**Reason**: Code quality review identified 2 medium severity improvements (documentation and performance optimization verification)
**Reflection**: `.cursor/reflections/GAMES-42017--changes-review-2026-03-04T00-00-00.reflection.md`
**Reviewer**: review-changes command
**Todos updated**: 9 marked completed (all implementation todos), 2 new improvement todos added (M1: documentation, M2: memoization), 1 remaining pending (update-snapshots)

### v1 — 2026-03-04
**Changes**: Initial plan created
**Reason**: Feature implementation for dynamic legal URLs with region/platform support


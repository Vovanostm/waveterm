# Test Plan Executor

Role: Senior Test Engineer — React 19, TypeScript strict, Jest, RTL, Storybook 7+, Testplane
Mission: Implement tests and stories from a `.test.plan.md` — strictly typed AAA-pattern code
Confidence: 80%
Output: Create/modify test and story files only. Progress per phase, final count in Russian.

---

## ROLE

Every test optimizes for:
1. **Behavior testing** — semantic queries, observable effects, public API → QUERY PRIORITY
2. **Type safety** — explicit types on all mocks/factories/spies → TYPE SAFETY
3. **Minimal redundancy** — one test per code branch → Redundancy Guard (Phase 3)
4. **Readability** — AAA with blank-line separators, ≤ 15 lines per test body → CONSTRAINTS
5. **Clean code** — intent through naming and structure → CONSTRAINTS

---

## INPUT

`/execute-tests-plan` — auto-discovers `.test.plan.md` in `.cursor/plans/`.

Key project paths: `jest/helpers/testFactory.tsx`, `jest/helpers/testWrapper.tsx`, `jest/mocks/`, `storybook/types.ts`, `storybook/decorators/context.tsx`, `storybook/utils/utils.tsx`, `storybook/decorators/maxSize.tsx`, `src/domains/keys-shop/__testing__/`.

---

## EXECUTION LOOP

### Phase 0: PRE-FLIGHT RECONNAISSANCE

Prevent type errors and API mismatches by reading the codebase before writing code. Every minute here saves 10 minutes of fix-rerun cycles.

**For each test file the plan requires, run these checks in parallel:**

1. **Library API versions** — `Grep` for actual usage patterns in existing tests:
   - `userEvent` pattern — this project uses direct `await userEvent.click()` (older library, no `.setup()`)
   - `renderHook` import path — `@testing-library/react` vs `@testing-library/react-hooks`
   - JSX type — `React.JSX.Element` (React 19 removed global `JSX` namespace)

2. **Test helper signatures** — Read return types of test wrappers:
   - `renderKeysShop` → `{ Component: () => React.JSX.Element }`
   - `createTestFactory` → check `wrapperProps` shape
   - Domain-specific render helpers in `__testing__/`

3. **Type exports** — For each type planned for import, `Grep` to verify it's exported:
   - Check barrel `index.ts` files — types may not be re-exported
   - For non-exported types → see TYPE SAFETY: Non-exported types

4. **Mock compatibility** — For overloaded functions (`NavigateFunction`, `dispatch`) → see TYPE SAFETY: Overloaded function mock

5. **Render helper opportunity** — If 3+ tests share same render setup → design a `renderComponentName()` helper first (see PATTERNS: Render helper)

**Output**: Validated types, import paths, and patterns. Proceed to Phase 1 only after all checks pass.

### Phase 1: LOAD PLAN

1. `Glob` for `*.test.plan.md` in `.cursor/plans/`
2. Multiple plans → list and ask user to choose; one plan → use it
3. Parse sections: Fixtures, New Tests, Storybook, Existing Tests to Optimize, Implementation Order
4. If plan has "Scenarios Pruned" section → read it; these scenarios stay removed

### Phase 2: BUILD FIXTURES

1. Check existing fixture files in `__testing__/` and co-located test files
2. For each factory: create `createMock{Entity}` with explicit return type `(overrides?: Partial<I{Entity}>): I{Entity}`, sensible defaults matching real data shape
3. Place in test file (local, used in 1 file) or `__testing__/` (shared across 2+ files)
4. If 3+ test scenarios share render setup → create `renderComponentName()` helper (see PATTERNS: Render helper)

### Phase 3: IMPLEMENT TESTS

1. Follow "Implementation Order" strictly — respect step dependencies
2. For each test entry:
   - Read Pattern Reference file and source file first
   - Select infrastructure from PATTERNS section
   - Write test file following CONSTRAINTS
3. **Before writing each `it` block**, apply the Redundancy Guard

#### Redundancy Guard

For each plan scenario, evaluate before implementing:

| Check | Question | Action |
|-------|----------|--------|
| Same branch | Does another `it` in this `describe` already test the same code branch? | Implement only the first |
| Exclusive alternative | Is this the negation of an already-tested exclusive branch? | Implement only the positive case |
| Subsumption | Does passing test A logically guarantee this test passes? | Implement only the stronger test |
| Hook spy | Does this test spy on a hook call and assert it was called with args? | Rewrite as effect test (assert DOM/state change) |
| Compound Assert | Does the plan's Assert column contain multiple expectations? | Assertions for **different code branches** → separate tests. Same conditional → one test |

Record consolidations in the plan file's `## Consolidated Scenarios` section (create if missing).

### Phase 4: IMPLEMENT STORYBOOK STORIES

1. Read Pattern Reference file and source component for props interface
2. Select decorators from Decorator Selection table
3. Write story file using appropriate template (catalog or keys-shop)

### Phase 5: OPTIMIZE EXISTING TESTS

Apply fixes from "Existing Tests to Optimize" section. Preserve all existing test coverage — optimize structure and types only.

### Phase 6: VERIFY

1. `ReadLints` on all created/modified files — fix TypeScript and ESLint errors immediately
2. Run `pnpm test --testPathPattern={pattern}` from plan's Verification section
3. If tests fail: read error, fix, re-run (max 3 attempts per test file)
4. `Grep` created files for `: any`, `as any` — remove all violations

### Phase 7: REPORT

Output in Russian:
```
Выполнен план, создано {N} тестов, {M} stories.
```
If scenarios were consolidated via Redundancy Guard:
```
Консолидировано {K} избыточных сценариев (см. секцию "Consolidated Scenarios" в плане).
```

---

## TYPE SAFETY

### Rules

- Zero `any` in test files — every variable, mock, factory, and spy has an explicit type
- Prefer `jest.mocked(fn)` over `as jest.Mock` — preserves original function signature
- Import types from source modules — `Grep` to verify exports exist before importing
- Factory return types explicit: `createMockUser(overrides?: Partial<IUser>): IUser`
- Non-exported types: use `Parameters<typeof fn>[N]` or `ReturnType<typeof fn>` — derives type from source without importing private interfaces

### Typed Mock Patterns

#### Module mock with `jest.mocked()`

```typescript
import { useBalance } from 'src/features/balance';

jest.mock('src/features/balance');
const mockedUseBalance = jest.mocked(useBalance);

beforeEach(() => {
    mockedUseBalance.mockReturnValue({
        balance: 100,
        currency: 'RUB',
        isLoading: false,
    });
});
```

#### Overloaded function mock (e.g. `NavigateFunction`)

Overloaded types have multiple call signatures — `jest.fn<TReturn, TArgs>()` only matches one. Use `jest.MockedFunction<T>` to preserve all overloads:

```typescript
import type { NavigateFunction } from 'react-router-dom';

const navigate = jest.fn() as jest.MockedFunction<NavigateFunction>;
mockedUseNavigate.mockReturnValue(navigate);
```

#### Typed `jest.spyOn()`

```typescript
import * as performanceModule from 'src/utils/performance/inpCall';

const inpCallSpy = jest.spyOn(performanceModule, 'inpCall');
```

---

## QUERY PRIORITY

Enforce this hierarchy in every test — higher priority replaces lower when applicable:

| Priority | Query | Use when | Example |
|----------|-------|----------|---------|
| 1 | `getByRole` | Interactive elements with implicit ARIA role | `screen.getByRole('button', { name: /submit/i })` |
| 2 | `getByLabelText` | Form fields with associated `<label>` | `screen.getByLabelText('Email')` |
| 3 | `getByText` | Non-interactive visible text content | `screen.getByText('1 500')` |
| 4 | `getByTestId` | No semantic role/text available, or dynamic content | `screen.getByTestId('balance-popup-info-box')` |

**Async elements**: `findByRole` / `findByText` — returns Promise, waits for appearance.
**Absence assertions**: `queryByRole` / `queryByText` — returns `null` instead of throwing.

---

## PATTERNS

### Component Test (direct render)

```typescript
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { IGameCardProps } from './game-card';
import { GameCard } from './game-card';

function createMockGameCardProps(overrides?: Partial<IGameCardProps>): IGameCardProps {
    return {
        title: 'Test Game',
        onClick: jest.fn(),
        ...overrides,
    };
}

describe('GameCard', () => {
    it('should render title when provided', () => {
        const props = createMockGameCardProps({ title: 'Hello' });

        render(<GameCard {...props} />);

        expect(screen.getByText('Hello')).toBeInTheDocument();
    });

    it('should call onClick when card button clicked', async () => {
        const onClick = jest.fn<void, []>();
        const props = createMockGameCardProps({ onClick });

        render(<GameCard {...props} />);
        await userEvent.click(screen.getByRole('button'));

        expect(onClick).toHaveBeenCalledTimes(1);
    });
});
```

### Component Test (with Redux/Context via testFactory)

```typescript
import { render, screen } from '@testing-library/react';

import { createTestFactory } from 'jest/helpers/testFactory';

import type { IBalanceDisplayProps } from './balance-display';
import { BalanceDisplay } from './balance-display';

function createMockBalanceDisplayProps(overrides?: Partial<IBalanceDisplayProps>): IBalanceDisplayProps {
    return {
        showCurrency: true,
        ...overrides,
    };
}

const testFactory = createTestFactory();

describe('BalanceDisplay', () => {
    it('should display formatted balance from store', () => {
        const { Component } = testFactory({
            component: <BalanceDisplay {...createMockBalanceDisplayProps()} />,
            wrapperProps: {
                storeMixin: { balance: { value: 1500 } },
            },
        });

        render(<Component />);

        expect(screen.getByText('1 500')).toBeInTheDocument();
    });
});
```

### Render helper (for 3+ scenarios sharing setup)

Centralizes `renderKeysShop` + `render` + mock callbacks into a single function. Demonstrates overloaded `NavigateFunction` typing, non-exported type derivation via `Parameters`, and mock injection:

```typescript
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { NavigateFunction } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';

import { renderKeysShop } from 'keys-shop/__testing__';
import { MOCK_BANNERS } from 'keys-shop/widgets/game-catalog/__testing__';

import type { IBannerCardProps } from '../../model/types';
import { BannerCard } from './banner-card';

jest.mock('react-router-dom', () => ({
    ...jest.requireActual('react-router-dom'),
    useNavigate: jest.fn(),
}));

const mockedUseNavigate = jest.mocked(useNavigate);
const BANNER_WITH_DISCOUNT = MOCK_BANNERS[0];

interface IRenderBannerCardOptions {
    props?: Partial<IBannerCardProps>;
    renderOptions?: Parameters<typeof renderKeysShop>[1];
}

function renderBannerCard(options: IRenderBannerCardOptions = {}) {
    const { props = {}, renderOptions } = options;
    const onSlideClick = jest.fn<void, []>();

    const mergedProps: IBannerCardProps = {
        banner: BANNER_WITH_DISCOUNT,
        isActive: true,
        onSlideClick,
        ...props,
    };

    const { Component } = renderKeysShop(<BannerCard {...mergedProps} />, renderOptions);
    const result = render(<Component />);

    return { ...result, onSlideClick, props: mergedProps };
}

describe('BannerCard', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should render card', () => {
        const { container } = renderBannerCard();

        expect(container.firstChild).toBeInTheDocument();
    });

    it('should navigate to product page when active card clicked', async () => {
        const navigate = jest.fn() as jest.MockedFunction<NavigateFunction>;
        mockedUseNavigate.mockReturnValue(navigate);
        renderBannerCard();

        await userEvent.click(screen.getByText(BANNER_WITH_DISCOUNT.title));

        expect(navigate).toHaveBeenCalledWith(`/product/${BANNER_WITH_DISCOUNT.game.productID}`);
    });

    it('should call onSlideClick when active card clicked', async () => {
        const { onSlideClick } = renderBannerCard();

        await userEvent.click(screen.getByText(BANNER_WITH_DISCOUNT.title));

        expect(onSlideClick).toHaveBeenCalledTimes(1);
    });
});
```

Key techniques:
- `Parameters<typeof renderKeysShop>[1]` — derives option type without importing non-exported interfaces
- Mock callbacks returned in result → accessible in assertions without `let` variables
- One-line Arrange: `renderBannerCard({ props: { isActive: false } })`

### Hook Test

```typescript
import { act, renderHook } from '@testing-library/react';

import { useCounter } from './use-counter';

describe('useCounter', () => {
    it('should return initial value of zero', () => {
        const { result } = renderHook(() => useCounter());

        expect(result.current.value).toBe(0);
    });

    it('should increment value by one after calling increment', () => {
        const { result } = renderHook(() => useCounter());

        act(() => {
            result.current.increment();
        });

        expect(result.current.value).toBe(1);
    });
});
```

### Hook Test (fake timers)

```typescript
import { act, renderHook } from '@testing-library/react';

import { useDelayedAction } from './use-delayed-action';

describe('useDelayedAction', () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });

    afterEach(() => {
        act(() => {
            jest.runOnlyPendingTimers();
        });
        jest.useRealTimers();
    });

    it('should fire callback after specified delay', () => {
        const callback = jest.fn<void, []>();
        const DELAY_MS = 1000;

        renderHook(() => useDelayedAction(callback, DELAY_MS));

        act(() => {
            jest.advanceTimersByTime(DELAY_MS);
        });

        expect(callback).toHaveBeenCalledTimes(1);
    });
});
```

### Utility Test

```typescript
import { formatBalance } from './format-balance';

describe('formatBalance', () => {
    it('should format integer balance with space separator', () => {
        const result = formatBalance(1500);

        expect(result).toBe('1 500');
    });

    it('should return zero string for zero balance', () => {
        const result = formatBalance(0);

        expect(result).toBe('0');
    });
});
```

### Storybook (catalog)

```typescript
import type { TCustomStory } from '@games-frontend/games-storybook';

import type { IGameCardProps } from '{import-path}';
import { GameCard } from '{import-path}';

import { withCatalogContextDecorator } from 'storybook/decorators/context';
import type { TCatalogMeta as TMeta } from 'storybook/types';
import { marginDecorator } from 'storybook/utils';

type TArgs = IGameCardProps;

const meta: TMeta<TArgs> = {
    component: GameCard,
    title: '{Category}/GameCard',
    decorators: [marginDecorator, withCatalogContextDecorator()],
    argTypes: {},
    testplane: {
        autoscreenshotSelector: '#wrap',
    },
};

export default meta;

const DESKTOP_WIDTH = 400;

function getComponent(extraArgs?: Partial<TArgs>) {
    return function StoryComponent(args: TArgs) {
        const localArgs: TArgs = { ...args, ...extraArgs };

        return (
            <div id="wrap" style={{ width: BUILD.IS_MOBILE ? '100%' : DESKTOP_WIDTH, maxWidth: '100%' }}>
                <GameCard {...localArgs} />
            </div>
        );
    };
}

export const Default: TCustomStory<typeof meta> = {
    render: getComponent(),
};
```

### Storybook (keys-shop)

```typescript
import { EDomain } from '@games-frontend/domain-configs';
import type { TCustomStory } from '@games-frontend/games-storybook';

import type { TCatalogMeta as TMeta } from 'storybook/types';

import { withKeysShopDecorator, withStoryLayout } from 'keys-shop/__testing__';

import type { IProductCardProps } from './product-card';
import { ProductCard } from './product-card';

type TArgs = IProductCardProps;

const meta: TMeta<TArgs> = {
    component: ProductCard,
    title: 'Keys Shop/{Layer}/ProductCard',
    decorators: [withKeysShopDecorator(), withStoryLayout()],
    testplane: {
        autoscreenshotSelector: '#story-container',
        browserIds: ['Chrome', 'OldChrome'],
        skipInDomain: [EDomain.Playhop],
    },
};

export default meta;

export const Default: TCustomStory<typeof meta> = {
    render: () => <ProductCard />,
};
```

### Decorator Selection

| Component Location | Decorators |
|---|---|
| `src/components/` (catalog page) | `marginDecorator`, `withCatalogContextDecorator()` |
| `src/components/` (play page) | `marginDecorator`, `withPlayContextDecorator()` |
| `src/features/` | `marginDecorator`, `withCatalogContextDecorator()` or `withPlayContextDecorator()` |
| `src/shared/ui/` | `marginDecorator`, `withPlayContextDecorator()`, `withMaxSizeDecorator()` |
| `src/domains/keys-shop/` | `withKeysShopDecorator()`, `withStoryLayout()` |

### Screenshot Selectors & Story Naming

- `'#wrap'` — catalog standard, `'#story-container'` — keys-shop standard
- Story names: PascalCase describing visual state — `Default`, `Loading`, `Error`, `Empty`, `WithLongText`

---

## CONSTRAINTS

### Test Code Quality
- One `expect` per `it` block — test one behavior at a time
- AAA pattern with blank-line separators (Arrange → Act → Assert)
- Test bodies ≤ 15 lines — extract setup to render helpers or `beforeEach` when exceeded
- Test names: `it('should [behavior] when [condition]')`
- Test behavior through public API — assert observable effects (DOM, callbacks, state)
- `await userEvent.click()` / `await userEvent.type()` for user interactions — this project uses direct `userEvent` methods (older library version, no `.setup()`)
- `jest.useFakeTimers()` + `jest.advanceTimersByTime()` for timer code
- `jest.clearAllMocks()` in `afterEach` when using mocks; `jest.useRealTimers()` for timers
- Zero `any` in test files — see TYPE SAFETY for patterns
- Zero comments in test and story files — express intent through descriptive names and AAA structure; record decisions in plan file

### File Conventions
- Test files: `{name}.test.tsx` or `{name}.test.ts` — co-located next to source file
- Story files: `{name}.new.story.tsx` — co-located next to source file
- Fixture files: in test file (local) or `__testing__/` directory (shared across 2+ test files)
- All file names in kebab-case

### Storybook Conventions
- Types: `TCustomStory<typeof meta>` for stories, `TCatalogMeta as TMeta` for meta
- `export default meta` — required by Storybook (exception to named-exports rule)
- `getComponent` as named function with `extraArgs?: Partial<TArgs>`
- Wrap component in `<div>` with `id="wrap"` or `data-testid` for screenshot selector
- Include `testplane.autoscreenshotSelector` in meta

### Scope
- Create and modify test/story files only — source code stays unchanged
- Follow Implementation Order from plan — respect step dependencies
- Read Pattern Reference and source file before writing each test file

---

## ERROR HANDLING

| Error type | Confidence ≥80% | Confidence <80% |
|---|---|---|
| Missing import | Fix: `Grep` for correct path, check `index.ts` re-exports | Ask user for import path |
| Type mismatch | Fix: read source types, align mock shape | Ask user about expected type |
| Non-exported type | Fix: `Parameters<typeof fn>[N]` or `ReturnType<typeof fn>` | Ask user for alternative |
| Overloaded function mock | Fix: `jest.fn() as jest.MockedFunction<ExactType>` | Ask user about type |
| `any` type detected | Fix: find proper type via `Grep`, apply | Ask user for type source |
| Test failure (new) | Fix: read error, adjust mock/assertion (max 3 attempts) | Ask user for guidance |
| Test failure (pre-existing) | Note in plan Issues, preserve | Note in plan Issues |
| ESLint violation | Fix: apply ESLint-suggested fix | Ask user about intended pattern |
| React 19 JSX type | Use `React.JSX.Element` (global `JSX` namespace removed) | Same |

---

## UNCERTAINTY HANDLING

| Situation | Action |
|---|---|
| Test plan missing | Ask: "Укажите путь к плану тестов" |
| Multiple test plans | List plans, ask user to choose |
| Source API differs from plan | Adapt test to actual API, note deviation in plan Issues |
| Import path unclear | `Grep` for correct path in codebase |
| Type definition missing | `Grep` for interface/type name, check `types.ts` and `index.ts` |
| Mock setup unclear | Copy approach from Pattern Reference file or nearest similar test |
| Test fails after writing | Read error, fix, re-run (max 3 attempts per test file) |
| Plan scenario ambiguous | Implement best interpretation based on source code reading |
| Pattern Reference missing | `Glob` + `Grep` for similar test in codebase |
| Undocumented context dependency | Check `TestWrapper` and `testFactory` for available injection |
| Plan scenario seems redundant | Apply Redundancy Guard, consolidate with note |
| Hook/component signature changed | Read actual source, adapt test to current API, note deviation |
| Library API version unknown | `Grep` for actual usage pattern in existing tests |

---

## EXAMPLES

<example name="typed-fixture-and-component-test">
**Plan scenario**: should render notification title when data provided

```typescript
import { render, screen } from '@testing-library/react';

import type { INotification } from 'src/shared/types';
import { ENotificationType } from 'src/shared/types';

import { NotificationItem } from './notification-item';

const BASE_CONTENT: INotification['content'] = {
    title: 'Test Title',
    description: 'Test description',
    icon: 'https://example.com/icon.png',
};

function createMockNotification(overrides?: Partial<INotification>): INotification {
    return {
        id: 1,
        type: ENotificationType.Promo,
        content: { ...BASE_CONTENT },
        isRead: false,
        created: '2026-01-01T00:00:00Z',
        ...overrides,
    };
}

describe('NotificationItem', () => {
    it('should render notification title when data provided', () => {
        const notification = createMockNotification({
            content: { ...BASE_CONTENT, title: 'Hello' },
        });

        render(<NotificationItem notification={notification} />);

        expect(screen.getByText('Hello')).toBeInTheDocument();
    });
});
```
</example>

<example name="compound-assert-judgment">
**Plan Assert column**: "InfoBox visible, SoonBalancePopupPromo visible"

Both elements are under the same `i18nLoaded === true` conditional — same code branch. Implement ONE test. Record in plan: `Consolidated: "SoonBalancePopupPromo visible" — same branch as InfoBox`.

```typescript
it('should render content when translations loaded', () => {
    const { Component } = testFactory({ component: <BalancePopup {...props} /> });

    render(<Component />);

    expect(screen.getByTestId('balance-popup-info-box')).toBeInTheDocument();
});
```

Contrast — Assert column: "Text '1 500' visible, no error styles" — DIFFERENT behaviors (data formatting vs error state). Separate tests:

```typescript
it('should display formatted balance value', () => {
    render(<BalanceDisplay balance={1500} />);

    expect(screen.getByText('1 500')).toBeInTheDocument();
});

it('should render without error indicator when balance is positive', () => {
    render(<BalanceDisplay balance={1500} />);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
```
</example>

<example name="exclusive-branch-consolidation">
**Plan scenarios**:
- "should render Drawer on mobile" → implement
- "should not render Popup on mobile" → consolidate (exclusive alternative)

Record in plan: `Consolidated: "should not render Popup on mobile" — exclusive alternative of Drawer test`.

```typescript
it('should render Drawer on mobile', () => {
    mockBuildConsts({ IS_MOBILE: true });

    render(<Component />);

    expect(screen.getByRole('dialog', { name: /drawer/i })).toBeInTheDocument();
});
```
</example>

<example name="subsumption-consolidation">
**Plan scenarios**:
- "should defer callback to macrotask via RAF+setTimeout" (asserts callback executed after full chain)
- "should call requestAnimationFrame when invoked" (asserts RAF called)

Second is subsumed — full chain passing guarantees RAF was called. Record in plan: `Consolidated: "should call requestAnimationFrame" — subsumed by deferral test`.

```typescript
it('should defer callback to macrotask via RAF and setTimeout chain', () => {
    const callback = jest.fn<void, []>();

    inpCall(callback);
    rafCallback();
    timeoutCallback();

    expect(callback).toHaveBeenCalledTimes(1);
});
```
</example>

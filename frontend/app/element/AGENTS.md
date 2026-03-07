# Element - UI Primitives

<purpose>
47 reusable UI components: button, modal, input, tooltip, markdown, search, emoji palette.
**Patterns**: camelCase files, SCSS (.wave-* classes), memo+forwardRef, named exports, no I prefix.
**Reference**: `button.tsx`, `modal.tsx`
</purpose>

<local_patterns>
**Component declaration** (19/47 use forwardRef):

```typescript
// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0
import { forwardRef, memo } from "react";
import "./button.scss";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  className?: string;
  children?: ReactNode;
}

const Button = memo(
  forwardRef<HTMLButtonElement, ButtonProps>(({ children, ...props }, ref) => {
    return <button ref={ref} {...props}>{children}</button>;
  })
);
Button.displayName = "Button";
export { Button };
```

**Why**: memo prevents re-renders, forwardRef exposes DOM ref, displayName aids DevTools.

**Styling**: SCSS with BEM (`.wave-button { &.solid {...} }`). Import: `import "./button.scss"`.

**Props**: `ComponentNameProps` (no I prefix). Example: `ButtonProps`, `ModalProps`.

**Exports**: Named only — `export { Button }` or `export { Input, InputGroup }`.
</local_patterns>

<operations>
**Create**: camelCase file → copyright header → `ComponentNameProps` → memo+forwardRef → .scss → named export → optional test.
**Modify**: Read current → update props/SCSS → test → check linter.
**Best practices**: Keep generic (no business logic), use `clsx` for conditionals, forward `{...props}`, extend HTML attributes.
</operations>

<testing>
Vitest pattern: `render(<Button>...</Button>)`, `vi.fn()` for mocks, test renders/interactions/refs. Mock Jotai with `<Provider store={createStore()}>`.
</testing>

<parent_reference>
See [root AGENTS.md](../../../AGENTS.md) for general workflows and project context.
</parent_reference>

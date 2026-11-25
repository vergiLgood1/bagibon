# CLEAN_CODE.md

Clean code rules for coding agents. Language-agnostic (TS/JS, Dart, Python, etc.).

- If `AGENTS.md` conflicts with this file, **AGENTS.md wins**.
- If surrounding code has a consistent pattern, follow it before introducing a new one.
- Principles are heuristics, not laws. Apply them with judgment, not mechanically.

## Priority when principles conflict

1. Correctness and security
2. Readability (KISS)
3. Consistency with existing code
4. YAGNI
5. DRY
6. SOLID / design patterns (only when the variation is real, not hypothetical)
7. Performance (only when measured)

---

## Part 1: Simplicity

### KISS: Keep It Simple

Pick the simplest solution that meets the current requirement. Ask: "What is the simplest thing that could possibly work?"

- Prefer standard language/library features over custom abstractions.
- Avoid clever tricks (nested ternaries, dense one-liners, metaprogramming) when a plain version is easier to read.
- If a long comment is needed to explain _how_ code works, simplify the code.

```ts
// Bad
const r = a ? (b ? 1 : c ? 2 : 3) : 4;
// Good
function getTier(a: boolean, b: boolean, c: boolean) {
  if (!a) return 4;
  if (b) return 1;
  return c ? 2 : 3;
}
```

### YAGNI: You Aren't Gonna Need It

Implement things when you actually need them, never when you merely foresee needing them.

- No speculative parameters, flags, config options, interfaces, or layers.
- No abstract class / factory / plugin system for a single implementation.
- Delete dead and commented-out code (Git keeps history).
- Do **only** what was asked. Mention out-of-scope improvements as suggestions instead of doing them.

### DRY: Don't Repeat Yourself

Every piece of knowledge has a single, authoritative representation.

- Extract after the third occurrence (rule of three), and only if the copies mean the same thing.
- Code that is merely _coincidentally similar_ but changes for different reasons: leave it duplicated. A wrong abstraction costs more than duplication.
- Constants, types, validation rules, and business rules need one source of truth.

### Avoid Premature Optimization

Write clear code first. Optimize only after measuring a real bottleneck.

### Code for the Maintainer

Write for the next reader. Assume they lack your current context.

---

## Part 2: SOLID

### S: Single Responsibility Principle (SRP)

A module has one, and only one, reason to change.

- Functions do one thing at one level of abstraction (aim for under ~30 lines).
- Separate I/O (DB, HTTP, UI) from business logic so logic is testable.
- UI components: separate presentation from data fetching and business rules.

### O: Open/Closed Principle (OCP)

Open for extension, closed for modification.

- Add behavior through new code (strategy, composition, config) rather than editing stable code with more `if/else` branches.
- Apply only when variations already exist (e.g., 3+ real cases), not for imagined ones (YAGNI).

```ts
// Bad: edit this function for every new payment method
function pay(type: string) {
  if (type === "card") {
    /*...*/
  } else if (type === "bank") {
    /*...*/
  }
}
// Good: add a new handler without touching existing ones
const handlers: Record<string, PaymentHandler> = {
  card: cardHandler,
  bank: bankHandler,
};
```

### L: Liskov Substitution Principle (LSP)

Subtypes must be usable wherever their base type is expected, without breaking behavior.

- Do not override a method to throw "not supported" or to weaken guarantees.
- If a subclass needs to remove or contradict base behavior, do not inherit; use composition.
- Test: "Can I swap this subtype in without the caller noticing?"

### I: Interface Segregation Principle (ISP)

Prefer several small, focused interfaces over one large one.

- Clients should not depend on methods they do not use.
- Props, function parameters, and API types should expose only what the consumer needs.

### D: Dependency Inversion Principle (DIP)

High-level logic depends on abstractions, not on concrete details.

- Inject dependencies (DB client, HTTP client, clock, logger) instead of constructing them inside business logic.
- Keep framework and vendor specifics at the edges.

---

## Part 3: Structure and coupling

### Separation of Concerns

Split functionality into parts that overlap as little as possible: UI, business logic, data access, configuration.

### High Cohesion, Low Coupling

- **Cohesion:** things that change together live together.
- **Coupling:** minimize what modules need to know about each other. If a change in A forces a change in B, they are coupled; reduce that.

### Law of Demeter ("Don't talk to strangers")

Talk only to direct collaborators. Avoid long chains like `a.b.c.d.doThing()`.

### Tell, Don't Ask

Tell an object to do something rather than pulling its data out to make decisions for it.

### Composition over Inheritance

Compose when the relationship is "has-a" or "uses-a"; inherit only for a true "is-a" that passes LSP. Keep hierarchies shallow (max ~2 levels).

### Encapsulate What Changes / Hide Implementation Details

- Isolate the parts likely to change behind a stable interface.
- Expose the minimum public surface; keep fields and helpers private by default.

### Orthogonality

Unrelated concepts should not be tied together. Changing one thing should not unexpectedly affect another.

### Inversion of Control

Let a framework or caller control the flow and pass in behavior, instead of hard-wiring calls inside the module.

### Command-Query Separation (CQS)

A function either **does** something (command, changes state) or **returns** something (query), not both. Queries should have no side effects.

---

## Part 4: Code-level rules

### Naming

- Names express intent, not type: `userEmail`, not `str1` or `data`.
- Functions are verbs (`fetchUser`, `calculateTotal`); booleans read as questions (`isActive`, `hasAccess`, `canEdit`).
- Avoid vague names (`temp`, `info`, `handle`, `manager`, `util`) and uncommon abbreviations.
- One concept = one word across the codebase (do not mix `get/fetch/retrieve`).
- Follow language conventions (`camelCase`, `PascalCase`, `snake_case`).

### Functions

- Max ~3 parameters; beyond that, use an object/DTO.
- Avoid boolean flag parameters (`render(true)`); split into two functions or use named options.
- Use **guard clauses / early returns**; keep nesting at 3 levels or fewer.
- No hidden side effects; a function that computes should not also mutate global state.
- No magic numbers or strings; use named constants.

```ts
// Bad
function pay(u) {
  if (u) {
    if (u.active) {
      if (u.balance > 0) {
        /* ... */
      }
    }
  }
}
// Good
function pay(u) {
  if (!u?.active) return;
  if (u.balance <= 0) return;
  /* ... */
}
```

### Comments

- Code explains **what**; comments explain **why** (non-obvious decisions, workarounds, constraints).
- Do not comment the obvious. No `TODO` without context.
- A wrong comment is worse than none; update or delete it when the code changes.

### Error handling

- **Fail fast:** validate input at system boundaries (API, forms, env) and reject early.
- Never swallow errors (`catch {}`). Handle, log with context, or rethrow.
- Use clear error types and messages that help debugging.
- Do not signal failure with `null`/`undefined` when something more explicit exists (Result type, defined exceptions).

### Robustness Principle

Be strict about what you produce and tolerant about what you accept, but still validate at boundaries.

### Principle of Least Astonishment

Code and APIs should behave the way a reasonable reader expects. Avoid surprises.

### State and data

- Prefer immutability; avoid mutating parameters and global mutable state.
- Avoid `any` / untyped data without reason; use the type system.
- Keep a single source of truth for state; do not store data that can be derived.

---

## Part 5: Quality and safety

### Testing

- Test behavior, not internal implementation.
- Tests are Fast, Independent, Repeatable, Self-validating, Timely (FIRST).
- Bug fix = write a failing test first, then fix.
- Never delete or skip tests to make the build pass.

### Security

- Never hardcode secrets. Validate and sanitize all external input.
- Use parameterized queries; never concatenate SQL.
- Least privilege for data access and permissions.

### Boy Scout Rule

Leave code a little cleaner than you found it, **only in the area you are already touching**. Do not mix large unrelated refactors into the same change.

### Deletability

Prefer code that is easy to delete: small modules, low coupling, clear boundaries.

---

## Pre-completion checklist

- [ ] Is this the simplest solution that meets the requirement? (KISS)
- [ ] Any code, parameter, or abstraction not needed yet? Remove it. (YAGNI)
- [ ] Any duplicated logic that means the same thing? (DRY)
- [ ] Does each function/class have a single reason to change? (SRP)
- [ ] Are dependencies injected and abstractions small and focused? (DIP, ISP)
- [ ] Names are clear, functions small, nesting shallow?
- [ ] Errors handled, input validated, no secrets in code?
- [ ] Lint, typecheck, and tests pass?
- [ ] Changes limited to what was requested?

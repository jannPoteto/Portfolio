# John Cabarles — Aimate Portfolio

A cinematic personal portfolio for John Cabarles, with a character-art butterfly, local fonts, and the profile, skills, projects, and contact details from [`ling-cosmos/portfolio_v1`](https://github.com/ling-cosmos/portfolio_v1).

## Run locally

```bash
python3 -m http.server 4176
```

Open `http://127.0.0.1:4176/`.

## Features

- Responsive dark-blue grid and radial glow with an original glyph-pattern butterfly in `assets/butterfly.svg`
- Slow wing movement, gentle floating, optional desktop pointer response, and a simplified mobile composition
- Projects immediately follow the hero. Each project has a static detail page in `projects/`, a screenshot, and a separate demo link
- Contribution copy can be edited directly in each project’s HTML. CABUS, Student Enrollment, and ScamSignal have placeholders for the individual role
- Three locally served fonts with licenses in `assets/fonts/`
- Tools matrix covering HTML, CSS, Java, Bootstrap, Git, JavaScript, PHP, Python, MySQL, and GitHub
- All three project cards open interactive browser demos without requiring an account
- CABUS supports tasks, goal milestones, workouts, budgets, and expenses, with a separate link to its full hosted app
- Student Enrollment supports sample registration, course capacity, enrollments, withdrawal, and reports
- ScamSignal runs the project's deterministic message checks locally, with English and Filipino samples
- Databases certification section with an accessible preview and original certificate PDF
- Reduced-motion, Save-Data, visibility, and manual motion controls
- Browser-native contact options with a visible email address, copy support, Gmail compose link, and optional email-app link
- Floating automated portfolio guide for verified FAQs, project-demo links, and a short client-inquiry flow
- Editable inquiry drafts with explicit Gmail/email-app handoff and a copy fallback; the chat does not send mail, store conversations, or promise prices or response times
- No runtime dependencies or third-party requests

## Demo checks

Run `node previews/demo-models.test.mjs` for enrollment validation, dose/stock invariants, linked case workflows, and message-rule regressions. Demo changes live only in memory for the current visit. See `previews/README.md` for provenance and browser walkthroughs.

Run `node chat-model.test.mjs` for FAQ boundaries, inquiry context, human handoff, draft encoding, and input validation. Portfolio answers and destinations are maintained in `chat-model.mjs`; update them alongside the visible portfolio when projects or credentials change. The guide is a local FAQ/inquiry assistant, not an LLM or live agent. Visitors review and send the email draft themselves. No chat analytics, backend, API keys, or automatic email delivery are configured.

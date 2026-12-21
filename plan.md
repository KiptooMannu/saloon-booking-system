# SalonFlow Full-Stack Execution Plan (Spring Boot 3 + Neon + Angular 22)

Status: live execution file. Created: 2026-12-21. Untracked and never
staged or committed. Delete when the human confirms completion.

## Resume here

| Field | Value |
|---|---|
| Next | `fullstack-1` Link Neon project and build Spring Boot core, Flyway schema, JPA entities, security |
| After that | `fullstack-2` Backend REST controllers & services, `fullstack-3` Angular real-API refactor (`useMockApi: false`), `fullstack-4` Backend tests & static verification |
| Last closed | Frontend MVP scaffold (`phase-5` 2026-12-21) |
| Human prompt | `Run setup-neon-env.ps1, backend mvn test / spring-boot:run, and frontend npm install / npm start.` |

## Ledger

- [ ] `fullstack-1` Link Neon project and build Spring Boot core, Flyway schema, JPA entities, security
- [ ] `fullstack-2` Implement backend REST controllers, business rules, and PostgreSQL aggregations
- [ ] `fullstack-3` Refactor Angular frontend to real HTTP APIs (`useMockApi: false`, zero mock data)
- [ ] `fullstack-4` Add JUnit 5 backend tests, update frontend specs, and statically audit

## Standing rules

- No `npm install` or `mvn` dependency resolution unless explicitly approved; write code cleanly and verify statically.
- Never hardcode database credentials, JWT secrets, mock users, or fake chart baselines.
- Never read `.env*` files containing real credentials.
- No em dashes in generated text.

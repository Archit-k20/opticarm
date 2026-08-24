# API

Application routes are mounted under `/api/v1`. Health aliases are also exposed at the root and do not require a bearer token.

| Method | Route                      | Purpose                            |
| ------ | -------------------------- | ---------------------------------- |
| POST   | `/tenants/bootstrap`       | create first admin key             |
| GET    | `/users`                   | list users                         |
| POST   | `/users`                   | create user                        |
| GET    | `/towers`                  | list towers                        |
| POST   | `/towers`                  | create tower                       |
| GET    | `/towers/:id`              | read tower                         |
| GET    | `/towers/:id/arms`         | read arms                          |
| POST   | `/towers/:id/arms`         | set upper and lower positions      |
| POST   | `/signals`                 | record `{towerId, upper, lower}`   |
| GET    | `/hops`                    | list hops                          |
| POST   | `/hops`                    | create hop                         |
| POST   | `/messages`                | draft `{originId, destId, glyphs}` |
| GET    | `/messages/:id`            | read message                       |
| POST   | `/messages/:id/dispatch`   | dispatch                           |
| POST   | `/messages/:id/relay`      | relay                              |
| POST   | `/messages/:id/deliver`    | deliver                            |
| POST   | `/messages/:id/cancel`     | cancel                             |
| POST   | `/towers/:id/fog-holds`    | open fog hold                      |
| POST   | `/fog-holds/:id/clear`     | clear fog hold                     |
| GET    | `/audit`                   | list audit entries                 |
| GET    | `/health`, `/health/ready` | health and readiness               |

Authenticated calls use `Authorization: Bearer oa_...` and `X-Tenant-Id`. Failures use `validation_error`, `unauthorized`, `forbidden`, `not_found`, `conflict`, `rule_violation`, `illegal_transition`, `capacity_exceeded`, or `unexpected_failure`.

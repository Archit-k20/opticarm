# CLI

The `opticarm` binary talks to the same application facade as HTTP. Pass `--database <file>` so successive commands share a SQLite file. Pass `--json` so failures print one JSON object on stderr.

Commands:

- `db init`
- `health`
- `tenant create --code --name --locality --email`
- `tower create --tenant --api-key --code --name --locality --chainage`
- `tower list --tenant --api-key`
- `arm set --tenant --api-key --tower-id --upper --lower`
- `signal record --tenant --api-key --tower-id --upper --lower`
- `hop create --tenant --api-key --from --to --distance`
- `message create --tenant --api-key --origin --dest --glyphs`
- `message dispatch|relay|deliver|cancel --tenant --api-key --message-id`
- `fog open --tenant --api-key --tower-id --reason`
- `fog clear --tenant --api-key --hold-id`
- `audit --tenant --api-key`

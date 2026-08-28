# Fog

When a tower cannot see the next semaphore, an inspector or director opens a fog hold. One open hold is allowed per tower; a second open hold fails with `capacity_exceeded`.

Dispatching a drafted message fails with `rule_violation` when any of these towers has an open hold:

- the origin
- a tower on the chosen hop path
- a tower whose chainage sits strictly between origin and destination (the hold cannot be skipped)

Clear the hold with `POST /fog-holds/:id/clear` before retrying dispatch. Relayed and delivered messages are not re-checked.

# MongoDB transactions

CareQueue uses MongoDB transactions for booking, cancellation, rescheduling, queue advancement, and approved leave processing. MongoDB must run as a replica set or sharded cluster; a standalone MongoDB server is not supported.

For the existing Windows MongoDB installation, edit the MongoDB config file (typically `C:\Program Files\MongoDB\Server\8.0\bin\mongod.cfg`) and enable a single-node replica set. Keep the existing `storage.dbPath` so the existing data stays in place. Add:

```yaml
replication:
  replSetName: rs0
```

Restart the MongoDB Windows service after saving the config. From `backend`, initialize the replica set once:

```powershell
npm run db:init-replica
```

The command uses the project’s existing `MONGO_URI`; it does not drop or recreate the database. If the command reports that replication is not enabled, the MongoDB service was not restarted with the updated config.

Use a connection string with the matching replica-set name:

```text
mongodb://127.0.0.1:27017/carequeue?replicaSet=rs0
```

The backend checks the MongoDB topology at startup and reports a clear error if transactions are unavailable.

#!/usr/bin/env node
import { resetStore } from "../src/lib/store.mjs";

const store = resetStore();
console.log(
  JSON.stringify(
    {
      reset: true,
      users: store.users.length,
      profiles: store.profiles.length,
      roles: store.roles.length,
      applications: store.applications.length,
    },
    null,
    2,
  ),
);

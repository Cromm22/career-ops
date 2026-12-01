#!/usr/bin/env node
import { resetStore } from "../src/lib/store.mjs";

const store = await resetStore();
console.log(
  JSON.stringify(
    {
      reset: true,
      users: store.users.length,
      profiles: store.profiles.length,
      roles: store.roles.length,
    },
    null,
    2,
  ),
);

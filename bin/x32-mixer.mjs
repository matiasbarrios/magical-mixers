#!/usr/bin/env node

import { x32Run, x32Stop } from 'magical-mixers';

const main = async () => {
  await x32Run();
  process.on('SIGINT', async () => {
    await x32Stop();
    process.exit();
  });
};

main();

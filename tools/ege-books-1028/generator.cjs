'use strict';
// Preserve the book's original 2,000-seed gate for each of the three levels.
// The trainer now loads the shared profile bank instead of embedding JS.
import('../../scripts/verify-profile-bank.mjs').catch(error=>{
  console.error(error);
  process.exitCode=1;
});

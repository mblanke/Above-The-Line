// The long comparison in tactics.test.mjs, on any system: node test/pilots.mjs [fights each way, 50]
process.env.FIGHTS ||= process.argv[2] || '50'; await import('./tactics.test.mjs');

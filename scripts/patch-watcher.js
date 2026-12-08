const fs = require('fs');
const path = require('path');

const target = path.join(__dirname, '..', 'node_modules', '@parcel', 'watcher', 'index.js');

if (fs.existsSync(target)) {
  let content = fs.readFileSync(target, 'utf8');
  if (!content.includes('ERR_DLOPEN_FAILED')) {
    content = content.replace(
      "if (err?.code !== 'MODULE_NOT_FOUND')",
      "if (err?.code !== 'MODULE_NOT_FOUND' && err?.code !== 'ERR_DLOPEN_FAILED')"
    );
    content = content.replace(
      "throw new Error(\n        `No prebuild or local build of @parcel/watcher found",
      "binding = { writeSnapshot: async () => {}, getEventsSince: async () => [], subscribe: async () => {}, unsubscribe: async () => {} };\n      return;\n      throw new Error(`No prebuild or local build"
    );
    if (!content.includes('if (!binding)')) {
      content = content.replace(
        "const wrapper = createWrapper(binding);",
        "if (!binding) { binding = { writeSnapshot: async () => {}, getEventsSince: async () => [], subscribe: async () => {}, unsubscribe: async () => {} }; }\nconst wrapper = createWrapper(binding);"
      );
    }
    fs.writeFileSync(target, content, 'utf8');
    console.log('[patch-watcher] Successfully patched @parcel/watcher for Windows Application Control.');
  }
}

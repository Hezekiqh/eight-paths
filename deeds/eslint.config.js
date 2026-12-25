const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([expoConfig, { ignores: ['dist/*', 'game/*', 'scripts/*', 'src/game.generated.ts', 'supabase/functions/*'] }]);

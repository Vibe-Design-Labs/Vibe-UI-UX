#!/bin/sh
set -eu

# Bundle the shared composer for WKWebView's offline file URL. Classic scripts
# keep local subresources available without a server or file-origin overrides.
web="$SRCROOT/../public"
preview="$TARGET_BUILD_DIR/$UNLOCALIZED_RESOURCES_FOLDER_PATH/Preview"
mkdir -p "$preview"
cp "$web/styles.css" "$web/composer.css" "$web/space.css" "$web/mountain.jpg" "$web/favicon.svg" "$preview"
cp "$SRCROOT/IntentKit/sample.json" "$preview/sample.json"

sed 's/type="module" src="\.\/composer.js"/defer src=".\/composer.js"/' "$web/composer.html" > "$preview/composer.html"
{
    echo '(() => {'
    echo '"use strict";'
    echo 'const locale = "zh-CN";'
    sed 's/^export //' "$web/composer-plan.js"
    sed '/^import /d' "$web/composer.js"
    echo '})();'
} > "$preview/composer.js"

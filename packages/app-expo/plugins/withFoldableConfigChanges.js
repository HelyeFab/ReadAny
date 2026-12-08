const { withAndroidManifest } = require("@expo/config-plugins");

// Folding/unfolding changes smallestScreenSize (and on some devices density).
// Without these in configChanges Android destroys and recreates the activity on
// every fold: the app restarts from the splash screen and drops the open book.
// The reader re-lays itself out on window resize instead (reader.template.html).
const EXTRA = ["screenSize", "smallestScreenSize", "screenLayout", "density"];

module.exports = function withFoldableConfigChanges(config) {
  return withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application?.[0];
    const main = app?.activity?.find((a) => a.$["android:name"] === ".MainActivity");
    if (!main) throw new Error("withFoldableConfigChanges: .MainActivity not found");
    const current = (main.$["android:configChanges"] || "").split("|").filter(Boolean);
    for (const flag of EXTRA) if (!current.includes(flag)) current.push(flag);
    main.$["android:configChanges"] = current.join("|");
    return cfg;
  });
};

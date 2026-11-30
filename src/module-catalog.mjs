import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveDefaultAsarPath } from "./patch.mjs";

const require = createRequire(import.meta.url);
const asar = require("@electron/asar");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..");

const VENDOR_EXPORT_RE =
    /^(Pixi|PIXI|WebGL|WebGPU|Container|Graphics|Sprite|Texture|Shader|Buffer|Uniform|Geometry|Filter|Federated|EventSystem|Renderer|Application|BitmapFont|CanvasText|Chart|Doughnut|BarController|LineController|Sentry|Hub|Scope|BrowserClient|createRoot|hydrateRoot|useState|useEffect|useMemo|useRef|useCallback|useContext|Fragment|createElement|jsx|jsxs|Sound|sound|IMedia|WebAudio|HTMLAudio)/;

const VENDOR_BODY_RE =
    /(@pixi\/|pixi\.js|sentry\.io|react\.transitional|chart\.js|__SENTRY__|ReactCurrentDispatcher|WebGLRenderer|WebGPURenderer)/;

/**
 * Parses Parcel `r("<id>",function(...){...})` module definitions from a bundle.
 * @param {string} src
 * @returns {Map<string, { id: string, body: string, exports: string[], imports: string[], size: number }>}
 */
export const parseParcelModules = (src) => {
    const re = /r\("([^"]+)",function\(/g;
    /** @type {Array<{ id: string, start: number }>} */
    const starts = [];
    let m;
    while ((m = re.exec(src)) !== null) {
        starts.push({ id: m[1], start: m.index });
    }
    /** @type {Map<string, { id: string, body: string, exports: string[], imports: string[], size: number }>} */
    const map = new Map();
    for (let idx = 0; idx < starts.length; idx++) {
        const { id, start } = starts[idx];
        const end = idx + 1 < starts.length ? starts[idx + 1].start : src.length;
        const body = src.slice(start, end);
        const exportsList = [...body.matchAll(/e\([^,]+,"([^"]+)"/g)]
            .map((x) => x[1])
            .filter((name) => name !== "default" && name !== "__esModule");
        const importsList = [...new Set([...body.matchAll(/\bi\("([^"]+)"\)/g)].map((x) => x[1]))];
        map.set(id, { id, body, exports: exportsList, imports: importsList, size: body.length });
    }
    return map;
};

/**
 * Heuristic check for vendor / asset-stub modules so the catalog focuses on Trafficity game code.
 * @param {{ id: string, body: string, exports: string[], size: number }} mod
 * @returns {boolean}
 */
export const isVendorOrAssetModule = (mod) => {
    if (mod.size < 180 && mod.exports.length === 0) return true;
    if (mod.exports.length === 0 && /module\.exports=.*(\.png|\.mp4|\.mp3|\.wav|\.ogg|\.ttf|\.css)/.test(mod.body)) {
        return true;
    }
    if (mod.exports.length > 0 && mod.exports.every((name) => VENDOR_EXPORT_RE.test(name))) return true;
    if (VENDOR_BODY_RE.test(mod.body) && !/(saveState|laneSection|building|pollution|roundabout|resident|trafficLight|intersection)/i.test(mod.body)) {
        return true;
    }
    return false;
};

/**
 * Assigns a human-readable domain category based on exported symbol names.
 * @param {{ exports: string[], body: string }} mod
 * @returns {string}
 */
export const classifyModuleDomain = (mod) => {
    const joined = mod.exports.join(" ");
    if (/(Building|Extrusion|Footprint|Garage|Parking|Quota)/i.test(joined)) return "Buildings, Extrusions & Garages";
    if (/(Lane|Road|Junction|Intersection|Roundabout|Snap|KeepClear|Glue|Chop|Ramp|TrafficLight|Crossable|Curvy|Midpoint)/i.test(joined)) {
        return "Roads, Lanes, Junctions & Snapping";
    }
    if (/(Car|Resident|Vehicle|Truck|Van|Pathing|Pathfinding|Route|Journey|Traffic|Congestion|Lock|Worker|SimSpeed)/i.test(joined)) {
        return "Traffic, Vehicles & Pathfinding";
    }
    if (/(Pollution|Noise|Happiness|Satisfaction|Money|Budget|Refund|Cost|Resource|Goods|Visitor|AirQuality|Quietness)/i.test(joined)) {
        return "Economy, Pollution, Noise & Happiness";
    }
    if (/(Terrain|Voronoi|Water|Mountain|Grass|Shadow|Tile|Map|Elevation|Alpine)/i.test(joined)) {
        return "Terrain, Map, Tiles & Shadows";
    }
    if (/(Save|Autosave|DevelopmentPack|Scenario|Difficulty|Unlock|Tutorial|Settings|Achievement|BetaBuild)/i.test(joined)) {
        return "Progression, Saves & Settings";
    }
    if (/(Panel|Dialog|Menu|Toolbar|Tooltip|Overlay|Page|Button|DarkMode|Theme|Localisation|KeyBinding|Cursor|SVG|Preview)/i.test(joined)) {
        return "UI, Menus, Theme & Input";
    }
    if (/(Sound|Sfx|Audio|Music|Ambient|Volume)/i.test(joined)) return "Audio, Music & SFX";
    if (/(Undo|Camera|Zoom|Error|Crash|Debug|Log|DraftId)/i.test(joined)) return "Core, Camera, Undo & Diagnostics";
    return "Other Game Modules";
};

/**
 * Lightweight readable JS formatter for minified single-line Parcel modules (for human-readable diffs).
 * @param {string} code
 * @returns {string}
 */
export const prettyPrintMinifiedJs = (code) => {
    let out = "";
    let indent = 0;
    let inStr = "";
    let escaped = false;
    for (let i = 0; i < code.length; i++) {
        const ch = code[i];
        if (inStr) {
            out += ch;
            if (escaped) escaped = false;
            else if (ch === "\\") escaped = true;
            else if (ch === inStr) inStr = "";
            continue;
        }
        if (ch === '"' || ch === "'" || ch === "`") {
            inStr = ch;
            out += ch;
        } else if (ch === "{") {
            indent++;
            out += "{\n" + "  ".repeat(indent);
        } else if (ch === "}") {
            indent = Math.max(0, indent - 1);
            out += "\n" + "  ".repeat(indent) + "}";
        } else if (ch === ";") {
            out += ";\n" + "  ".repeat(indent);
        } else {
            out += ch;
        }
    }
    return out.replace(/\n[ \t]+\n/g, "\n");
};

/**
 * Generates `docs/internals/module-catalog.md` from `asarPath`.
 * @param {string} asarPath
 * @param {string} outPath
 */
export const generateModuleCatalog = (asarPath, outPath) => {
    const files = /** @type {string[]} */ (asar.listPackage(asarPath, { isPack: false }));
    const routerFile = files.find((f) => /^\/dist\/Router\.[^.]+\.js$/.test(f))?.slice(1);
    const bootFile = files.find((f) => /^\/dist\/transit-city-game\.[^.]+\.js$/.test(f))?.slice(1);
    if (!routerFile || !bootFile) throw new Error("Could not find Router or transit-city-game bundle in app.asar");

    const errJson = JSON.parse(asar.extractFile(asarPath, "dist/error-reporting.json").toString("utf8"));
    const release = errJson.release || "unknown";

    const routerMods = parseParcelModules(asar.extractFile(asarPath, routerFile).toString("utf8"));
    const bootMods = parseParcelModules(asar.extractFile(asarPath, bootFile).toString("utf8"));

    /** @type {Map<string, Array<{ id: string, bundle: string, exports: string[], size: number }>>} */
    const grouped = new Map();
    let totalGameMods = 0;

    const addEntries = (/** @type {Map<string, { id: string, body: string, exports: string[], imports: string[], size: number }>} */ map, /** @type {string} */ bundle) => {
        for (const mod of map.values()) {
            if (isVendorOrAssetModule(mod)) continue;
            if (mod.exports.length === 0) continue;
            totalGameMods++;
            const domain = classifyModuleDomain(mod);
            const list = grouped.get(domain) || [];
            list.push({ id: mod.id, bundle, exports: mod.exports, size: mod.size });
            grouped.set(domain, list);
        }
    };

    addEntries(routerMods, "Router");
    addEntries(bootMods, "Boot");

    const domainOrder = [
        "Buildings, Extrusions & Garages",
        "Roads, Lanes, Junctions & Snapping",
        "Traffic, Vehicles & Pathfinding",
        "Economy, Pollution, Noise & Happiness",
        "Terrain, Map, Tiles & Shadows",
        "Progression, Saves & Settings",
        "UI, Menus, Theme & Input",
        "Audio, Music & SFX",
        "Core, Camera, Undo & Diagnostics",
        "Other Game Modules",
    ];

    const lines = [
        "# Trafficity Game Module Catalog",
        "",
        `> Auto-generated from \`${release}\` (\`${routerFile}\` + \`${bootFile}\`) via \`npm run catalog-modules\`.`,
        `> Lists **${totalGameMods}** non-vendor Trafficity game modules with their Parcel IDs and exported symbols so both humans and agents can locate any subsystem without reverse-engineering \`app.asar\` from scratch.`,
        "",
    ];

    for (const domain of domainOrder) {
        const list = grouped.get(domain);
        if (!list || list.length === 0) continue;
        list.sort((a, b) => a.exports[0].localeCompare(b.exports[0]));
        lines.push(`## ${domain} (${list.length})`, "");
        lines.push("| Parcel ID | Bundle | Size | Exported Symbols |");
        lines.push("| :--- | :--- | ---: | :--- |");
        for (const item of list) {
            const shown = item.exports.slice(0, 8).map((s) => `\`${s}\``).join(", ");
            const extra = item.exports.length > 8 ? ` *(+${item.exports.length - 8} more)*` : "";
            lines.push(`| \`${item.id}\` | ${item.bundle} | ${(item.size / 1024).toFixed(1)} KB | ${shown}${extra} |`);
        }
        lines.push("");
    }

    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, lines.join("\n"), "utf8");
    return { release, routerFile, totalGameMods, outPath };
};

/**
 * Pretty-prints and diffs changed Parcel modules between `oldAsar` (`app.asar.bak`) and `newAsar` (`app.asar`).
 * @param {string} oldAsar
 * @param {string} newAsar
 */
export const diffAsarModules = (oldAsar, newAsar) => {
    const oldFiles = /** @type {string[]} */ (asar.listPackage(oldAsar, { isPack: false }));
    const newFiles = /** @type {string[]} */ (asar.listPackage(newAsar, { isPack: false }));
    const oldRouter = oldFiles.find((f) => /^\/dist\/Router\.[^.]+\.js$/.test(f))?.slice(1);
    const newRouter = newFiles.find((f) => /^\/dist\/Router\.[^.]+\.js$/.test(f))?.slice(1);
    if (!oldRouter || !newRouter) throw new Error("Missing Router bundle in old or new app.asar");

    const oldMods = parseParcelModules(asar.extractFile(oldAsar, oldRouter).toString("utf8"));
    const newMods = parseParcelModules(asar.extractFile(newAsar, newRouter).toString("utf8"));

    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "tmod-diff-"));
    try {
        for (const [id, mod] of newMods) {
            const prev = oldMods.get(id);
            if (!prev) {
                console.log(`\n=== NEW MODULE ${id} (${classifyModuleDomain(mod)}) ===`);
                console.log("Exports:", mod.exports.join(", "));
                continue;
            }
            if (prev.body === mod.body) continue;
            console.log(`\n=== CHANGED MODULE ${id} (${classifyModuleDomain(mod)}) [${prev.size} -> ${mod.size} bytes] ===`);
            console.log("Exports:", mod.exports.slice(0, 8).join(", "));
            const aFile = path.join(tmp, `${id}.old.js`);
            const bFile = path.join(tmp, `${id}.new.js`);
            fs.writeFileSync(aFile, prettyPrintMinifiedJs(prev.body), "utf8");
            fs.writeFileSync(bFile, prettyPrintMinifiedJs(mod.body), "utf8");
            try {
                execFileSync("git", ["diff", "--no-index", "-U2", "--", aFile, bFile], { stdio: "inherit" });
            } catch {
                // git diff --no-index exits with 1 when differences exist
            }
        }
    } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
    }
};

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
    const asarPath = resolveDefaultAsarPath();
    if (!asarPath) {
        console.error("Could not locate Trafficity app.asar");
        process.exit(1);
    }
    if (process.argv.includes("--diff")) {
        const bakPath = `${asarPath}.bak`;
        if (!fs.existsSync(bakPath)) {
            console.error(`No backup found at ${bakPath}`);
            process.exit(1);
        }
        diffAsarModules(bakPath, asarPath);
    } else {
        const outPath = path.join(REPO_ROOT, "docs", "internals", "module-catalog.md");
        const res = generateModuleCatalog(asarPath, outPath);
        console.log(`Generated ${res.outPath} (${res.totalGameMods} modules from ${res.release})`);
    }
}

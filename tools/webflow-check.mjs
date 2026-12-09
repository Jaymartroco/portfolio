// Checks that this site still follows the Webflow kit. Run: node tools/webflow-check.mjs
import fs from "node:fs";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("..", import.meta.url));
const read = (f) => fs.readFileSync(root + f, "utf8");
const css = read("assets/css/style.css"), html = read("index.html");
const js = read("assets/js/main.js") + read("assets/js/work-index.js");
const problems = [];
const bad = (what, items) => { const u = [...new Set(items)]; if (u.length) problems.push(`${what}: ${u.slice(0, 12).join(" | ")}`); };

const bare = css.replace(/\/\*(?! (=== EMBED|-+ PART))[\s\S]*?\*\//g, "");
const native = bare.slice(bare.indexOf("/* ---------- PART 3"), bare.indexOf(".bullet-list li::marker"));
const rules = [...native.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}@]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim(), m[2]]);

bad("Selector the Style panel can't hold", rules.flatMap(([s]) => s.split(/\s*,\s*/)).filter((s) => !/^(\.[a-z0-9_-]+)+(:hover|:focus-visible)?$/.test(s)));
bad("Breakpoint Webflow doesn't have", [...native.matchAll(/@media ([^{]+)\{/g)].map((m) => m[1].trim()).filter((m) => !/max-width: (991|767|479)px/.test(m)));
bad("Typed-in colour", rules.flatMap(([s, d]) => d.split(";").filter((x) => /#[0-9a-f]{3,8}\b|rgba?\(/i.test(x) && !/box-shadow/.test(x)).map((x) => s + " " + x.trim())));
bad("Typed-in spacing, radius or font size", rules.flatMap(([s, d]) => d.split(";").filter((x) => /^\s*(gap|padding|margin|border-radius|font-size)[\w-]*:.*\d(rem|px)/.test(x) && !/margin: -1px/.test(x)).map((x) => s + " " + x.trim())));
bad("Variable mixed into calc() or a gradient", rules.filter(([, d]) => /(calc|clamp|gradient)\([^;]*var\(/.test(d)).map(([s]) => s));

const defined = new Set([...css.matchAll(/^\s*(--[\w-]+):/gm)].map((m) => m[1]));
bad("Variable that doesn't exist", [...css.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]).filter((v) => !defined.has(v) && !["--i", "--fit", "--anim-delay"].includes(v)));
for (const part of css.split("/* === EMBED: ").slice(1)) if (part.length > 9800) problems.push(`Embed ${part.split(" ")[0]} is ${part.length} characters (limit 10,000)`);
bad("More than 4 classes on one element", [...(html + js).matchAll(/class="([^"]+)"/g)].map((m) => m[1]).filter((c) => c.split(/\s+/).length > 4));
bad("Inline style", [...html.matchAll(/\sstyle="[^"]*"/g)].map((m) => m[0].trim()).filter((s) => !s.includes("{{")));

// Every section: section_ > padding-global > container- > (padding-section-) > _component
for (const m of html.matchAll(/<(section|header)[^>]*class="(section_[\w-]+)[^"]*"[\s\S]*?<\/\1>/g)) {
  const missing = ["padding-global", "container-", "padding-section-", "_component"].filter((l) => !new RegExp(`class="[^"]*${l}`).test(m[0]));
  if (missing.length) problems.push(`${m[2]} is missing ${missing.join(", ")}`);
}
console.log(problems.length ? problems.join("\n") : "Follows the kit: no problems found.");
process.exitCode = problems.length ? 1 : 0;

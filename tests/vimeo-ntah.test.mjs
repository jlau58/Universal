import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

function loadDetectPlatform() {
	const source = readFileSync(new URL("../src/function/detectPlatform.mjs", import.meta.url), "utf8")
		.replace('import { Console } from "@nsnanocat/util";\n\n', "")
		.replace("export default function detectPlatform", "function detectPlatform");
	return new Function("Console", `${source}\nreturn detectPlatform;`)({ log() {} });
}

const detectPlatform = loadDetectPlatform();

const templates = ["surge", "surge.dev", "loon", "loon.dev", "shadowrocket", "shadowrocket.dev", "quantumultx", "quantumultx.dev", "stash", "stash.dev"];

const masterURL = "https://vod-adaptive-ak.vimeocdn.com/exp=1~acl=%2Fuuid%2F%2A~hmac=abc/uuid/psid=1/v2/playlist/drm/cbcs,derived,1248002726,hash/av/primary/sub/348549716-c-en/prot/YjY0/playlist.m3u8?ext-subs=1&locale=en";
const subtitlePlaylistURL = "https://vod-adaptive-ak.vimeocdn.com/exp=1~acl=%2Fuuid%2F%2A~hmac=abc/uuid/psid=1/v2/playlist/sub/348549716/media.m3u8?d=61.8&pathsig=sig&r=us";
const vttURL = "https://vod-adaptive-ak.vimeocdn.com/exp=1~acl=%2Fuuid%2F%2A~hmac=abc/uuid/psid=1/v2/texttrack/sub/348549716.vtt?pathsig=sig&r=us";
const drmSegmentURL = "https://vod-adaptive-ak.vimeocdn.com/exp=1~acl=%2Fuuid%2F%2A~hmac=abc/uuid/psid=1/v2/range/prot/segment.m4s?pathsig=sig&sid=1&st=video";
const skyfireURL = "https://player.vimeo.com/skyfire/redirect/1248002726.m3u8?text_tracks=1&drm=1&drm_system=vimeo";

function extractPattern(content, snippet) {
	const escaped = snippet.replaceAll("/", "\\/");
	const line = content.split("\n").find(item => item.includes("vimeocdn") && (item.includes(snippet) || item.includes(escaped)));
	assert.ok(line, snippet);
	const match = line.match(/\^https\?:\\\/\\\/.+\.vimeocdn[^,\s"]*/);
	assert.ok(match, line);
	return new RegExp(match[0]);
}

for (const platform of templates) {
	test(`${platform} includes Vimeo MITM hostnames`, () => {
		const content = readFileSync(new URL(`../template/${platform}.handlebars`, import.meta.url), "utf8");
		assert.equal(content.includes("player.vimeo.com"), true);
		assert.equal(content.includes("*.vimeocdn.com") || content.includes('"*.vimeocdn.com"'), true);
	});

	test(`${platform} intercepts Vimeo master, subtitle playlist and WebVTT only`, () => {
		const content = readFileSync(new URL(`../template/${platform}.handlebars`, import.meta.url), "utf8");
		const master = extractPattern(content, "/v2/playlist/drm/");
		const subtitles = extractPattern(content, "/v2/playlist/sub/");
		const composite = extractPattern(content, "subtype=(Official|External)");
		const translate = extractPattern(content, "subtype=Translate");

		assert.equal(master.test(masterURL), true, masterURL);
		assert.equal(master.test(subtitlePlaylistURL), false);
		assert.equal(master.test(drmSegmentURL), false);
		assert.equal(master.test(skyfireURL), false);

		assert.equal(subtitles.test(`${subtitlePlaylistURL}&subtype=Official`), true);
		assert.equal(subtitles.test(subtitlePlaylistURL), false);
		assert.equal(subtitles.test(drmSegmentURL), false);

		assert.equal(composite.test(`${vttURL}&subtype=Official`), true);
		assert.equal(composite.test(`${vttURL}&subtype=External`), true);
		assert.equal(composite.test(`${vttURL}&subtype=Translate`), false);
		assert.equal(composite.test(vttURL), false);

		assert.equal(translate.test(`${vttURL}&subtype=Translate`), true);
		assert.equal(translate.test(`${vttURL}&subtype=Official`), false);
		assert.equal(translate.test(drmSegmentURL), false);
	});
}

test("formal templates load scripts from this fork", () => {
	for (const platform of ["surge", "loon", "shadowrocket", "quantumultx", "stash"]) {
		const content = readFileSync(new URL(`../template/${platform}.handlebars`, import.meta.url), "utf8");
		assert.equal(content.includes("https://github.com/DualSubs/Universal/releases/download/"), false, platform);
		assert.equal(content.includes("https://raw.githubusercontent.com/jlau58/Universal/main/release/"), true, platform);
	}
});

test("Universal MitM module includes Vimeo hostnames", () => {
	const content = readFileSync(new URL("../modules/DualSubs.Universal.MitM.sgmodule", import.meta.url), "utf8");
	assert.equal(content.includes("player.vimeo.com"), true);
	assert.equal(content.includes("*.vimeocdn.com"), true);
});

test("detectPlatform maps Vimeo player and CDN hosts", () => {
	assert.equal(detectPlatform(skyfireURL), "Vimeo");
	assert.equal(detectPlatform(masterURL), "Vimeo");
	assert.equal(detectPlatform(`${vttURL}&subtype=Official`), "Vimeo");
});

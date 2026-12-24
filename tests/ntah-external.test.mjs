import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import matchNtahSubtitle from "../src/function/matchNtahSubtitle.mjs";

const titles = [
	["war-horse.zh.vtt", "war-horse"],
	["the-authenticator.zh.vtt", "the-authenticator"],
	["vanya.zh.vtt", "vanya"],
	["all-of-us.zh.vtt", "all-of-us"],
	["a-streetcar-named-desire.zh.vtt", "a-streetcar-named-desire"],
	["life-of-pi.zh.vtt", "life-of-pi"],
	["the-fifth-step.zh.vtt", "the-fifth-step"],
	["the-audience.zh.vtt", "the-audience"],
	["hex.zh.vtt", "hex"],
	["changxue-huanghou.zh.vtt", "changxue-huanghou"],
];

test("each hosted Chinese pack matches only its own title", () => {
	for (const [file, id] of titles) {
		const body = readFileSync(new URL(`../subtitles/ntah/${file}`, import.meta.url), "utf8");
		const matched = matchNtahSubtitle(body);
		assert.equal(matched?.id, id, file);
		assert.equal(matched?.url, `https://raw.githubusercontent.com/jlau58/Universal/main/subtitles/ntah/${file}`);
		assert.match(body, /[\u4e00-\u9fff]/);
		assert.doesNotMatch(body.split("\n").slice(0, 8).join("\n"), /Theatre/);
	}
});

test("an unmatched Vimeo subtitle is not assigned a Chinese pack", () => {
	assert.equal(matchNtahSubtitle("WEBVTT\n\n00:00:01.000 --> 00:00:02.000\nHello\n"), null);
});

test("formal Shadowrocket and Stash modules expose the External API panel", () => {
	for (const platform of ["shadowrocket", "stash"]) {
		const content = readFileSync(new URL(`../template/${platform}.handlebars`, import.meta.url), "utf8");
		assert.equal(content.includes("API_External"), true, platform);
		assert.equal(content.includes("config.API_External.bundle.js"), true, platform);
	}
});

test("Vimeo External replaces a matched title with Chinese-only subtitles", { timeout: 10000 }, async () => {
	const source = readFileSync(new URL("../dist/Composite.Subtitles.response.bundle.js", import.meta.url), "utf8");
	const playing = readFileSync(new URL("../subtitles/ntah/war-horse.zh.vtt", import.meta.url), "utf8").replaceAll("戏剧", "Theatre");
	const chinese = readFileSync(new URL("../subtitles/ntah/war-horse.zh.vtt", import.meta.url), "utf8");
	const requests = [];
	const result = await new Promise(resolve =>
		vm.runInNewContext(source, {
			$environment: { "surge-version": "test" },
			$script: { startTime: Date.now() / 1000 },
			$argument: { Storage: "PersistentStore", LogLevel: "OFF" },
			$persistentStore: {
				read: key =>
					key === "DualSubs"
						? JSON.stringify({
								Universal: { Settings: { Languages: ["EN", "ZH"], Types: ["Official", "Translate", "External"] } },
								External: { Settings: { SubVendor: "URL" } },
								API: { Settings: { URL: "https://example.test/should-not-use.vtt" } },
							})
						: null,
			},
			$request: {
				url: "https://vod-adaptive-ak.vimeocdn.com/uuid/v2/texttrack/sub/348549716.vtt?subtype=External",
				headers: {},
			},
			$response: { status: 200, headers: { "Content-Type": "text/vtt" }, body: playing },
			$httpClient: {
				get: (request, callback) => {
					requests.push(request.url);
					callback(null, { status: 200, headers: { "Content-Type": "text/vtt" } }, chinese);
				},
			},
			$done: resolve,
			console,
		}),
	);
	assert.deepEqual(requests, ["https://raw.githubusercontent.com/jlau58/Universal/main/subtitles/ntah/war-horse.zh.vtt"]);
	assert.equal(result.body, chinese);
	assert.match(result.body, /戏剧/);
	assert.doesNotMatch(result.body, /Theatre/);
});

test("unmatched External playback still composites the configured subtitle URL", { timeout: 10000 }, async () => {
	const source = readFileSync(new URL("../dist/Composite.Subtitles.response.bundle.js", import.meta.url), "utf8");
	const requests = [];
	const result = await new Promise(resolve =>
		vm.runInNewContext(source, {
			$environment: { "surge-version": "test" },
			$script: { startTime: Date.now() / 1000 },
			$argument: { Storage: "PersistentStore", LogLevel: "OFF" },
			$persistentStore: {
				read: key =>
					key === "DualSubs"
						? JSON.stringify({
								Universal: { Settings: { Languages: ["EN", "ZH"] } },
								External: { Settings: { SubVendor: "URL" } },
								Composite: { Settings: { Position: "Forward", Tolerance: 1600 } },
								API: { Settings: { URL: "https://example.test/external.vtt" } },
							})
						: null,
			},
			$request: { url: "https://example.test/original.vtt?subtype=External", headers: {} },
			$response: { status: 200, headers: { "Content-Type": "text/vtt" }, body: "WEBVTT\n\n00:00:01.000 --> 00:00:02.000\nOriginal\n\n" },
			$httpClient: {
				get: (request, callback) => {
					requests.push(request.url);
					callback(null, { status: 200, headers: { "Content-Type": "text/vtt" } }, "WEBVTT\n\n00:00:02.500 --> 00:00:03.500\nExternal\n\n");
				},
			},
			$done: resolve,
			console,
		}),
	);
	assert.deepEqual(requests, ["https://example.test/external.vtt"]);
	assert.match(result.body, /Original\nExternal/);
});

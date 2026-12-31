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
	["good.zh.vtt", "good"],
	["les-liaisons-dangereuses.zh.vtt", "les-liaisons-dangereuses"],
	["waitress-the-musical.zh.vtt", "waitress-the-musical"],
	["red.zh.vtt", "red"],
	["inter-alia.zh.vtt", "inter-alia"],
	["the-importance-of-being-earnest.zh.vtt", "the-importance-of-being-earnest"],
	["amadeus.zh.vtt", "amadeus"],
	["king-lear.zh.vtt", "king-lear"],
	["people-places-and-things.zh.vtt", "people-places-and-things"],
	["angels-in-america-millennium-approaches.zh.vtt", "angels-in-america-millennium-approaches"],
	["jack-absolute-flies-again.zh.vtt", "jack-absolute-flies-again"],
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

test("each hosted Chinese pack uniquely matches among all catalog titles", () => {
	const bodies = titles.map(([file]) => [file, readFileSync(new URL(`../subtitles/ntah/${file}`, import.meta.url), "utf8")]);
	for (const [file, id] of titles) {
		const body = bodies.find(([name]) => name === file)[1];
		const matched = matchNtahSubtitle(body);
		assert.equal(matched?.id, id, file);
		for (const [otherFile, otherBody] of bodies) {
			if (otherFile === file) continue;
			assert.notEqual(matchNtahSubtitle(otherBody)?.id, id, `${otherFile} should not match ${id}`);
		}
	}
});

/**
 * 去掉字幕开头或结尾的若干条 cue。
 * Drop cues from the start or end of a subtitle file.
 * @param {String} body - WebVTT 正文 / WebVTT body
 * @param {Number} dropFirst - 去掉的开头 cue 数 / Number of leading cues to drop
 * @param {Number} dropLast - 去掉的结尾 cue 数 / Number of trailing cues to drop
 * @returns {String} 裁剪后的字幕 / Trimmed subtitle
 */
function dropEdgeCues(body, dropFirst = 0, dropLast = 0) {
	const parts = body.split(/\r?\n\r?\n/);
	const header = parts[0];
	const cues = parts.slice(1).filter(Boolean);
	return `${header}\n\n${cues.slice(dropFirst, cues.length - dropLast).join("\n\n")}\n`;
}

test("Kinky Boots still matches when the isolated final cue is missing", () => {
	const body = readFileSync(new URL("../subtitles/ntah/changxue-huanghou.zh.vtt", import.meta.url), "utf8");
	assert.equal(matchNtahSubtitle(dropEdgeCues(body, 0, 1))?.id, "changxue-huanghou");
	assert.equal(matchNtahSubtitle(body)?.id, "changxue-huanghou");
});

test("each catalog title still matches after dropping a normal final cue", () => {
	for (const [file, id] of titles) {
		const body = readFileSync(new URL(`../subtitles/ntah/${file}`, import.meta.url), "utf8");
		assert.equal(matchNtahSubtitle(body)?.id, id, file);
		assert.equal(matchNtahSubtitle(dropEdgeCues(body, 0, 1))?.id, id, `${file} drop last 1`);
		assert.equal(matchNtahSubtitle(dropEdgeCues(body, 0, 2))?.id, id, `${file} drop last 2`);
		assert.equal(matchNtahSubtitle(dropEdgeCues(body, 0, 3))?.id, id, `${file} drop last 3`);
		assert.equal(matchNtahSubtitle(dropEdgeCues(body, 1, 0))?.id, id, `${file} drop first`);
		assert.equal(matchNtahSubtitle(dropEdgeCues(body, 1, 1))?.id, id, `${file} drop first and last`);
	}
});

test("timeline anchors still identify each catalog title after larger edge differences", () => {
	for (const [file, id] of titles) {
		const body = readFileSync(new URL(`../subtitles/ntah/${file}`, import.meta.url), "utf8");
		assert.equal(matchNtahSubtitle(dropEdgeCues(body, 20, 0))?.id, id, `${file} drop first 20`);
		assert.equal(matchNtahSubtitle(dropEdgeCues(body, 0, 10))?.id, id, `${file} drop last 10`);
		assert.equal(matchNtahSubtitle(`${body.trim()}\n\n9999\n03:00:00.000 --> 03:00:04.000\nExtra\n`)?.id, id, `${file} extra trailing cue`);
	}
});

test("extra inserted cues or missing bracketed descriptions still identify the same title", () => {
	const kinky = readFileSync(new URL("../subtitles/ntah/changxue-huanghou.zh.vtt", import.meta.url), "utf8");
	const kinkyParts = kinky.replace(/\r\n/g, "\n").split(/\n\n/);
	const withExtraCues = [kinkyParts[0]];
	kinkyParts.slice(1).filter(Boolean).forEach((cue, index, cues) => {
		withExtraCues.push(cue);
		if ((index + 1) % 8 === 0 && index + 1 < cues.length) {
			const nextTiming = cues[index + 1].split("\n").find(line => line.includes("-->"));
			withExtraCues.push(`9000\n${nextTiming}\n(Audience laughs)`);
		}
	});
	assert.equal(matchNtahSubtitle(`${withExtraCues.join("\n\n")}\n`)?.id, "changxue-huanghou");

	const fifth = readFileSync(new URL("../subtitles/ntah/the-fifth-step.zh.vtt", import.meta.url), "utf8");
	const fifthWithoutBracketCues = fifth
		.replace(/\r\n/g, "\n")
		.split(/\n\n/)
		.filter((block, index) => index === 0 || !/[（）()\[\]]/.test(block))
		.join("\n\n");
	assert.equal(matchNtahSubtitle(fifthWithoutBracketCues)?.id, "the-fifth-step");
});

test("the shared National Theatre opening alone does not identify a title", () => {
	const kinky = readFileSync(new URL("../subtitles/ntah/changxue-huanghou.zh.vtt", import.meta.url), "utf8");
	const streetcar = readFileSync(new URL("../subtitles/ntah/a-streetcar-named-desire.zh.vtt", import.meta.url), "utf8");
	const kinkyOpening = dropEdgeCues(kinky, 0, 1762);
	assert.equal(matchNtahSubtitle(kinkyOpening), null);
	const streetcarParts = streetcar.replace(/\r\n/g, "\n").split(/\n\n/).filter(Boolean);
	const kinkyParts = kinky.replace(/\r\n/g, "\n").split(/\n\n/).filter(Boolean);
	const streetcarWithKinkyOpening = [streetcarParts[0], ...kinkyParts.slice(1, 22), ...streetcarParts.slice(22)].join("\n\n");
	assert.equal(matchNtahSubtitle(streetcarWithKinkyOpening)?.id, "a-streetcar-named-desire");
});

/**
 * 平移 WebVTT 时间戳。
 * Shift WebVTT timestamps.
 * @param {String} body - WebVTT 正文 / WebVTT body
 * @param {Number} offsetMs - 平移毫秒 / Offset in milliseconds
 * @param {Boolean} shiftStart - 是否平移开始时间 / Whether to shift start times
 * @param {Boolean} shiftEnd - 是否平移结束时间 / Whether to shift end times
 * @returns {String} 平移后的字幕 / Shifted subtitle
 */
function shiftCueTimes(body, offsetMs, shiftStart = true, shiftEnd = true) {
	return body.replace(/((?:\d{2}:)?\d{2}:\d{2}\.\d{2,3})\s+-->\s+((?:\d{2}:)?\d{2}:\d{2}\.\d{2,3})/g, (_, start, end) => {
		const format = stamp => {
			const matched = stamp.match(/(?:(\d{2}):)?(\d{2}):(\d{2})\.(\d{2,3})/);
			const total = (((Number(matched[1] ?? 0) * 60 + Number(matched[2])) * 60 + Number(matched[3])) * 1000 + Number(matched[4].padEnd(3, "0"))) + offsetMs;
			const hours = String(Math.floor(total / 3600000)).padStart(2, "0");
			const minutes = String(Math.floor((total % 3600000) / 60000)).padStart(2, "0");
			const seconds = String(Math.floor((total % 60000) / 1000)).padStart(2, "0");
			const millis = String(total % 1000).padStart(3, "0");
			return `${hours}:${minutes}:${seconds}.${millis}`;
		};
		return `${shiftStart ? format(start) : start} --> ${shiftEnd ? format(end) : end}`;
	});
}

test("a constant time offset or changed cue end times still identify each catalog title", () => {
	for (const [file, id] of titles) {
		const body = readFileSync(new URL(`../subtitles/ntah/${file}`, import.meta.url), "utf8");
		assert.equal(matchNtahSubtitle(shiftCueTimes(body, 2500))?.id, id, `${file} offset`);
		assert.equal(matchNtahSubtitle(shiftCueTimes(body, 3000, false, true))?.id, id, `${file} changed ends`);
	}
});

test("an unknown or ambiguous subtitle is not replaced", () => {
	assert.equal(matchNtahSubtitle("WEBVTT\n\n00:00:38.840 --> 00:00:43.920\nHello\n"), null);
	assert.equal(matchNtahSubtitle("WEBVTT\n\n00:10:00.000 --> 00:10:02.000\nHello\n\n00:20:00.000 --> 00:20:02.000\nWorld\n"), null);
});

test("formal Shadowrocket and Stash modules expose the External API panel", () => {
	for (const platform of ["shadowrocket", "stash"]) {
		const content = readFileSync(new URL(`../template/${platform}.handlebars`, import.meta.url), "utf8");
		assert.equal(content.includes("API_External"), true, platform);
		assert.equal(content.includes("config.API_External.bundle.js"), true, platform);
	}
});

test("Shadowrocket and Stash reload fork scripts through a changed cache-busting URL", () => {
	for (const platform of ["shadowrocket", "stash"]) {
		const content = readFileSync(new URL(`../template/${platform}.handlebars`, import.meta.url), "utf8");
		const urls = [...content.matchAll(/https:\/\/raw\.githubusercontent\.com\/jlau58\/Universal\/main\/release\/[A-Za-z0-9._-]+\.js(?:\?v=[A-Za-z0-9._-]+)?/g)].map(match => match[0]);
		assert.ok(urls.length > 0, platform);
		assert.equal(
			urls.every(url => url.endsWith(".js?v=ntah-20270101a")),
			true,
			platform,
		);
	}
});

test("Vimeo master playlist adds External even when saved Types omit it", { timeout: 10000 }, async () => {
	const source = readFileSync(new URL("../dist/Manifest.response.bundle.js", import.meta.url), "utf8");
	const master = `#EXTM3U
#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="subs",NAME="English",LANGUAGE="en",AUTOSELECT=YES,DEFAULT=YES,URI="playlist/sub/348549716/media.m3u8"
#EXT-X-STREAM-INF:BANDWIDTH=800000,SUBTITLES="subs"
video.m3u8
`;
	const result = await new Promise(resolve =>
		vm.runInNewContext(source, {
			$environment: { "surge-version": "test" },
			$script: { startTime: Date.now() / 1000 },
			$argument: { Storage: "PersistentStore", LogLevel: "OFF" },
			$persistentStore: {
				read: key =>
					key === "DualSubs"
						? JSON.stringify({
								Universal: { Settings: { Types: ["Official", "Translate"], Languages: ["AUTO", "ZH"] } },
							})
						: null,
				write: () => true,
			},
			$request: {
				url: "https://vod-adaptive-ak.vimeocdn.com/uuid/v2/playlist/drm/cbcs/playlist.m3u8",
				headers: { "User-Agent": "AppleTV" },
			},
			$response: { status: 200, headers: { "Content-Type": "application/vnd.apple.mpegurl" }, body: master },
			$done: resolve,
			console,
		}),
	);
	assert.match(result.body, /外挂字幕/);
	assert.match(result.body, /subtype=External/);
	assert.match(result.body, /翻译字幕/);
});

test("non-Vimeo master playlist still follows saved Types without forcing External", { timeout: 10000 }, async () => {
	const source = readFileSync(new URL("../dist/Manifest.response.bundle.js", import.meta.url), "utf8");
	const master = `#EXTM3U
#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="subs",NAME="English",LANGUAGE="en",AUTOSELECT=YES,DEFAULT=YES,URI="eng.m3u8"
#EXT-X-STREAM-INF:BANDWIDTH=800000,SUBTITLES="subs"
video.m3u8
`;
	const result = await new Promise(resolve =>
		vm.runInNewContext(source, {
			$environment: { "surge-version": "test" },
			$script: { startTime: Date.now() / 1000 },
			$argument: { Storage: "PersistentStore", LogLevel: "OFF" },
			$persistentStore: {
				read: key =>
					key === "DualSubs"
						? JSON.stringify({
								Universal: { Settings: { Types: ["Official", "Translate"], Languages: ["EN", "ZH"] } },
							})
						: null,
				write: () => true,
			},
			$request: {
				url: "https://play.itunes.apple.com/WebObjects/MZPlay.woa/hls/playlist.m3u8",
				headers: { "User-Agent": "AppleTV" },
			},
			$response: { status: 200, headers: { "Content-Type": "application/vnd.apple.mpegurl" }, body: master },
			$done: resolve,
			console,
		}),
	);
	assert.match(result.body, /翻译字幕/);
	assert.doesNotMatch(result.body, /外挂字幕/);
	assert.doesNotMatch(result.body, /subtype=External/);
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

test("Vimeo External replaces Kinky Boots even when the isolated final cue is missing", { timeout: 10000 }, async () => {
	const source = readFileSync(new URL("../dist/Composite.Subtitles.response.bundle.js", import.meta.url), "utf8");
	const chinese = readFileSync(new URL("../subtitles/ntah/changxue-huanghou.zh.vtt", import.meta.url), "utf8");
	const playing = chinese.replace(/\r?\n1783\r?\n02:04:18\.117 --> 02:04:26\.959\r?\n[\s\S]*$/, "\n").replaceAll("戏剧", "Theatre");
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
								Universal: { Settings: { Languages: ["AUTO", "ZH"], Types: ["Official", "Translate"] } },
								External: { Settings: { SubVendor: "URL" } },
							})
						: null,
			},
			$request: {
				url: "https://vod-adaptive-ak.vimeocdn.com/uuid/v2/texttrack/sub/123456789.vtt?subtype=External",
				headers: {},
			},
			$response: { status: 200, headers: {}, body: playing },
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
	assert.deepEqual(requests, ["https://raw.githubusercontent.com/jlau58/Universal/main/subtitles/ntah/changxue-huanghou.zh.vtt"]);
	assert.equal(result.body, chinese);
	assert.match(result.body, /真美/);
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

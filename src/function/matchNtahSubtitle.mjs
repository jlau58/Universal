import { Console } from "@nsnanocat/util";

/**
 * National Theatre at Home 预译中文字幕目录。
 * Catalog of pretranslated Chinese subtitles for National Theatre at Home.
 *
 * 播放请求与字幕包都不包含 Vimeo track id，因此用 cue 数量与首尾时间戳匹配。
 * Playback requests and subtitle packs do not include Vimeo track ids, so matching uses cue count plus first/last timestamps.
 *
 * prevEndMs 是倒数第二条的结束时间。长靴皇后最后一条与前一条相隔约 146 秒，播放端若丢掉这条孤立尾 cue，仍可用 prevEndMs 识别。
 * prevEndMs is the end of the second-to-last cue. Kinky Boots leaves about 146 seconds before its isolated final cue, so a player that drops that cue can still be identified.
 */
const BASE_URL = "https://raw.githubusercontent.com/jlau58/Universal/main/subtitles/ntah/";
const TITLES = [
	{ id: "war-horse", title: "War Horse / 战马", file: "war-horse.zh.vtt", cueCount: 1905, firstStartMs: 46333, lastEndMs: 8055960, prevEndMs: 8050120 },
	{ id: "the-authenticator", title: "The Authenticator", file: "the-authenticator.zh.vtt", cueCount: 1348, firstStartMs: 40200, lastEndMs: 5087600, prevEndMs: 5078480 },
	{ id: "vanya", title: "Vanya", file: "vanya.zh.vtt", cueCount: 1674, firstStartMs: 41960, lastEndMs: 6653160, prevEndMs: 6647120 },
	{ id: "all-of-us", title: "All of Us", file: "all-of-us.zh.vtt", cueCount: 2836, firstStartMs: 92080, lastEndMs: 9396080, prevEndMs: 9374720 },
	{ id: "a-streetcar-named-desire", title: "A Streetcar Named Desire / 欲望号街车", file: "a-streetcar-named-desire.zh.vtt", cueCount: 2356, firstStartMs: 38840, lastEndMs: 10173160, prevEndMs: 10150120 },
	{ id: "life-of-pi", title: "Life of Pi / 少年派的奇幻漂流", file: "life-of-pi.zh.vtt", cueCount: 1887, firstStartMs: 128000, lastEndMs: 6597640, prevEndMs: 6579720 },
	{ id: "the-fifth-step", title: "The Fifth Step / 戒酒五步曲", file: "the-fifth-step.zh.vtt", cueCount: 1658, firstStartMs: 47000, lastEndMs: 4862833, prevEndMs: 4858958 },
	{ id: "the-audience", title: "The Audience / 觐见", file: "the-audience.zh.vtt", cueCount: 2432, firstStartMs: 38720, lastEndMs: 7262160, prevEndMs: 7241840 },
	{ id: "hex", title: "Hex", file: "hex.zh.vtt", cueCount: 2007, firstStartMs: 110440, lastEndMs: 8171120, prevEndMs: 8168200 },
	{ id: "changxue-huanghou", title: "长靴皇后", file: "changxue-huanghou.zh.vtt", cueCount: 1783, firstStartMs: 38872, lastEndMs: 7466959, prevEndMs: 7312096 },
];
const TIME_TOLERANCE_MS = 1000;
const ISOLATED_LAST_CUE_GAP_MS = 60000;

/**
 * 将 WebVTT 时间戳转换为毫秒。
 * Convert a WebVTT timestamp to milliseconds.
 * @param {String} stamp - 时间戳 / Timestamp
 * @returns {Number} 毫秒 / Milliseconds
 */
function stampToMs(stamp = "") {
	const matched = stamp.match(/(?:(\d{2}):)?(\d{2}):(\d{2})\.(\d{2,3})/);
	if (!matched) return Number.NaN;
	const hours = Number(matched[1] ?? 0);
	const minutes = Number(matched[2]);
	const seconds = Number(matched[3]);
	const millis = Number(matched[4].padEnd(3, "0"));
	return ((hours * 60 + minutes) * 60 + seconds) * 1000 + millis;
}

/**
 * 判断播放字幕是否对上目录中的一部剧。
 * Decide whether the playing subtitle matches one catalog title.
 * @param {Object} title - 目录条目 / Catalog entry
 * @param {Number} cueCount - cue 数量 / Cue count
 * @param {Number} firstStartMs - 第一条开始时间 / First cue start
 * @param {Number} lastEndMs - 最后一条结束时间 / Last cue end
 * @returns {Boolean} 是否匹配 / Whether it matches
 */
function isTitleMatch(title, cueCount, firstStartMs, lastEndMs) {
	if (Math.abs(title.firstStartMs - firstStartMs) > TIME_TOLERANCE_MS) return false;
	if (title.cueCount === cueCount && Math.abs(title.lastEndMs - lastEndMs) <= TIME_TOLERANCE_MS) return true;
	const isolatedLastCue = title.lastEndMs - title.prevEndMs >= ISOLATED_LAST_CUE_GAP_MS;
	return isolatedLastCue && title.cueCount === cueCount + 1 && Math.abs(title.prevEndMs - lastEndMs) <= TIME_TOLERANCE_MS;
}

/**
 * 从正在播放的 WebVTT 匹配 National Theatre at Home 中文字幕。
 * Match a playing WebVTT against National Theatre at Home Chinese subtitles.
 * @param {String} body - 当前字幕正文 / Current subtitle body
 * @returns {{id: String, title: String, file: String, url: String}|null} 匹配结果 / Match result
 */
export default function matchNtahSubtitle(body = "") {
	Console.log("☑️ Match National Theatre at Home Subtitle");
	const cues = [...String(body).matchAll(/((?:\d{2}:)?\d{2}:\d{2}\.\d{2,3})\s+-->\s+((?:\d{2}:)?\d{2}:\d{2}\.\d{2,3})/g)];
	if (!cues.length) {
		Console.log("✅ Match National Theatre at Home Subtitle", "matched: none");
		return null;
	}
	const cueCount = cues.length;
	const firstStartMs = stampToMs(cues[0][1]);
	const lastEndMs = stampToMs(cues[cues.length - 1][2]);
	const candidates = TITLES.filter(title => isTitleMatch(title, cueCount, firstStartMs, lastEndMs));
	const matched = candidates.length === 1 ? candidates[0] : null;
	const result = matched ? { ...matched, url: `${BASE_URL}${matched.file}` } : null;
	Console.log("✅ Match National Theatre at Home Subtitle", `matched: ${result?.id ?? "none"}`, `cueCount: ${cueCount}`, `candidates: ${candidates.length}`);
	return result;
}

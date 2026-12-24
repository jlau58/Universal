import { Console } from "@nsnanocat/util";

/**
 * National Theatre at Home 预译中文字幕目录。
 * Catalog of pretranslated Chinese subtitles for National Theatre at Home.
 *
 * 播放请求与字幕包都不包含 Vimeo track id，因此用 cue 数量与首尾时间戳匹配。
 * Playback requests and subtitle packs do not include Vimeo track ids, so matching uses cue count plus first/last timestamps.
 */
const BASE_URL = "https://raw.githubusercontent.com/jlau58/Universal/main/subtitles/ntah/";
const TITLES = [
	{ id: "war-horse", title: "War Horse / 战马", file: "war-horse.zh.vtt", cueCount: 1905, firstStartMs: 46333, lastEndMs: 8055960 },
	{ id: "the-authenticator", title: "The Authenticator", file: "the-authenticator.zh.vtt", cueCount: 1348, firstStartMs: 40200, lastEndMs: 5087600 },
	{ id: "vanya", title: "Vanya", file: "vanya.zh.vtt", cueCount: 1674, firstStartMs: 41960, lastEndMs: 6653160 },
	{ id: "all-of-us", title: "All of Us", file: "all-of-us.zh.vtt", cueCount: 2836, firstStartMs: 92080, lastEndMs: 9396080 },
	{ id: "a-streetcar-named-desire", title: "A Streetcar Named Desire / 欲望号街车", file: "a-streetcar-named-desire.zh.vtt", cueCount: 2356, firstStartMs: 38840, lastEndMs: 10173160 },
	{ id: "life-of-pi", title: "Life of Pi / 少年派的奇幻漂流", file: "life-of-pi.zh.vtt", cueCount: 1887, firstStartMs: 128000, lastEndMs: 6597640 },
	{ id: "the-fifth-step", title: "The Fifth Step / 戒酒五步曲", file: "the-fifth-step.zh.vtt", cueCount: 1658, firstStartMs: 47000, lastEndMs: 4862833 },
	{ id: "the-audience", title: "The Audience / 觐见", file: "the-audience.zh.vtt", cueCount: 2432, firstStartMs: 38720, lastEndMs: 7262160 },
	{ id: "hex", title: "Hex", file: "hex.zh.vtt", cueCount: 2007, firstStartMs: 110440, lastEndMs: 8171120 },
	{ id: "changxue-huanghou", title: "长靴皇后", file: "changxue-huanghou.zh.vtt", cueCount: 1783, firstStartMs: 38872, lastEndMs: 7466959 },
];

/**
 * 将 WebVTT 时间戳转换为毫秒。
 * Convert a WebVTT timestamp to milliseconds.
 * @param {String} stamp - 时间戳 / Timestamp
 * @returns {Number} 毫秒 / Milliseconds
 */
function stampToMs(stamp = "") {
	const matched = stamp.match(/(?:(\d{2}):)?(\d{2}):(\d{2})\.(\d{3})/);
	if (!matched) return Number.NaN;
	const hours = Number(matched[1] ?? 0);
	const minutes = Number(matched[2]);
	const seconds = Number(matched[3]);
	const millis = Number(matched[4]);
	return ((hours * 60 + minutes) * 60 + seconds) * 1000 + millis;
}

/**
 * 从正在播放的 WebVTT 匹配 National Theatre at Home 中文字幕。
 * Match a playing WebVTT against National Theatre at Home Chinese subtitles.
 * @param {String} body - 当前字幕正文 / Current subtitle body
 * @returns {{id: String, title: String, file: String, url: String}|null} 匹配结果 / Match result
 */
export default function matchNtahSubtitle(body = "") {
	Console.log("☑️ Match National Theatre at Home Subtitle");
	const cues = [...String(body).matchAll(/((?:\d{2}:)?\d{2}:\d{2}\.\d{3})\s+-->\s+((?:\d{2}:)?\d{2}:\d{2}\.\d{3})/g)];
	if (!cues.length) {
		Console.log("✅ Match National Theatre at Home Subtitle", "matched: none");
		return null;
	}
	const cueCount = cues.length;
	const firstStartMs = stampToMs(cues[0][1]);
	const lastEndMs = stampToMs(cues[cues.length - 1][2]);
	const matched = TITLES.find(title => title.cueCount === cueCount && Math.abs(title.firstStartMs - firstStartMs) <= 1000 && Math.abs(title.lastEndMs - lastEndMs) <= 1000);
	const result = matched ? { ...matched, url: `${BASE_URL}${matched.file}` } : null;
	Console.log("✅ Match National Theatre at Home Subtitle", `matched: ${result?.id ?? "none"}`, `cueCount: ${cueCount}`);
	return result;
}

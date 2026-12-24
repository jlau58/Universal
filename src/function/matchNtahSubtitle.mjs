import { Console } from "@nsnanocat/util";

/**
 * National Theatre at Home 预译中文字幕目录。
 * Catalog of pretranslated Chinese subtitles for National Theatre at Home.
 *
 * 播放请求与字幕包都不包含 Vimeo track id，因此用 cue 数量与首尾时间戳匹配。
 * Playback requests and subtitle packs do not include Vimeo track ids, so matching uses cue count plus first/last timestamps.
 *
 * startsMs[0]/startsMs[1] 是第一条、第二条的开始时间；endsMs[0..3] 是倒数第一到第四条的结束时间。
 * startsMs[0]/startsMs[1] are the first and second cue starts; endsMs[0..3] are the last four cue ends.
 */
const BASE_URL = "https://raw.githubusercontent.com/jlau58/Universal/main/subtitles/ntah/";
const TITLES = [
	{ id: "war-horse", title: "War Horse / 战马", file: "war-horse.zh.vtt", cueCount: 1905, startsMs: [46333, 53041], endsMs: [8055960, 8050120, 8041280, 8033040] },
	{ id: "the-authenticator", title: "The Authenticator", file: "the-authenticator.zh.vtt", cueCount: 1348, startsMs: [40200, 46920], endsMs: [5087600, 5078480, 5074760, 5071000] },
	{ id: "vanya", title: "Vanya", file: "vanya.zh.vtt", cueCount: 1674, startsMs: [41960, 48920], endsMs: [6653160, 6647120, 6634440, 6605920] },
	{ id: "all-of-us", title: "All of Us", file: "all-of-us.zh.vtt", cueCount: 2836, startsMs: [92080, 110920], endsMs: [9396080, 9374720, 9365000, 9350120] },
	{ id: "a-streetcar-named-desire", title: "A Streetcar Named Desire / 欲望号街车", file: "a-streetcar-named-desire.zh.vtt", cueCount: 2356, startsMs: [38840, 45560], endsMs: [10173160, 10150120, 10114040, 10109120] },
	{ id: "life-of-pi", title: "Life of Pi / 少年派的奇幻漂流", file: "life-of-pi.zh.vtt", cueCount: 1887, startsMs: [128000, 149880], endsMs: [6597640, 6579720, 6566280, 6563880] },
	{ id: "the-fifth-step", title: "The Fifth Step / 戒酒五步曲", file: "the-fifth-step.zh.vtt", cueCount: 1658, startsMs: [47000, 53791], endsMs: [4862833, 4858958, 4853208, 4826708] },
	{ id: "the-audience", title: "The Audience / 觐见", file: "the-audience.zh.vtt", cueCount: 2432, startsMs: [38720, 45440], endsMs: [7262160, 7241840, 7218520, 7192320] },
	{ id: "hex", title: "Hex", file: "hex.zh.vtt", cueCount: 2007, startsMs: [110440, 118720], endsMs: [8171120, 8168200, 8136800, 8134400] },
	{ id: "changxue-huanghou", title: "长靴皇后", file: "changxue-huanghou.zh.vtt", cueCount: 1783, startsMs: [38872, 45587], endsMs: [7466959, 7312096, 7306882, 7303045] },
];
const TIME_TOLERANCE_MS = 1000;
const MAX_DROPPED_FIRST_CUES = 1;
const MAX_DROPPED_LAST_CUES = 3;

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
 * 判断播放字幕是否对上目录中的一部剧，允许丢掉第一条或最后一到三条。
 * Decide whether the playing subtitle matches one catalog title, allowing the first cue or the last one to three cues to be missing.
 * @param {Object} title - 目录条目 / Catalog entry
 * @param {Number} cueCount - cue 数量 / Cue count
 * @param {Number} firstStartMs - 第一条开始时间 / First cue start
 * @param {Number} lastEndMs - 最后一条结束时间 / Last cue end
 * @returns {Boolean} 是否匹配 / Whether it matches
 */
function isTitleMatch(title, cueCount, firstStartMs, lastEndMs) {
	for (let dropFirst = 0; dropFirst <= MAX_DROPPED_FIRST_CUES; dropFirst++) {
		for (let dropLast = 0; dropLast <= MAX_DROPPED_LAST_CUES; dropLast++) {
			if (title.cueCount !== cueCount + dropFirst + dropLast) continue;
			if (Math.abs(title.startsMs[dropFirst] - firstStartMs) > TIME_TOLERANCE_MS) continue;
			if (Math.abs(title.endsMs[dropLast] - lastEndMs) > TIME_TOLERANCE_MS) continue;
			return true;
		}
	}
	return false;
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
	const result = matched ? { id: matched.id, title: matched.title, file: matched.file, url: `${BASE_URL}${matched.file}` } : null;
	Console.log("✅ Match National Theatre at Home Subtitle", `matched: ${result?.id ?? "none"}`, `cueCount: ${cueCount}`, `candidates: ${candidates.length}`);
	return result;
}

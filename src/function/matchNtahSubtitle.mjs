import { Console } from "@nsnanocat/util";

/**
 * National Theatre at Home 预译中文字幕目录。
 * Catalog of pretranslated Chinese subtitles for National Theatre at Home.
 *
 * 播放请求与字幕包都不包含 Vimeo track id，因此先用 cue 数量与首尾时间戳匹配。
 * Playback requests and subtitle packs do not include Vimeo track ids, so matching first uses cue count plus first/last timestamps.
 *
 * startsMs[0]/startsMs[1] 是第一条、第二条的开始时间；endsMs[0..3] 是倒数第一到第四条的结束时间。
 * startsMs[0]/startsMs[1] are the first and second cue starts; endsMs[0..3] are the last four cue ends.
 *
 * marksMs 是按 cue 序号均匀抽取的 9 个内部时间锚点，用于首尾指纹对不上时的唯一时间轴匹配。
 * marksMs are 9 interior timing anchors sampled evenly by cue index, used for unique timeline matching when the edge fingerprint does not fit.
 */
const BASE_URL = "https://raw.githubusercontent.com/jlau58/Universal/main/subtitles/ntah/";
const TITLES = [
	{ id: "war-horse", title: "War Horse / 战马", file: "war-horse.zh.vtt", cueCount: 1905, startsMs: [46333, 53041], endsMs: [8055960, 8050120, 8041280, 8033040], marksMs: [[903040, 904960], [1673520, 1675800], [2373800, 2380040], [3073160, 3075160], [3949240, 3952640], [4750240, 4753160], [5575320, 5577400], [6312600, 6315760], [7181160, 7182760]] },
	{ id: "the-authenticator", title: "The Authenticator", file: "the-authenticator.zh.vtt", cueCount: 1348, startsMs: [40200, 46920], endsMs: [5087600, 5078480, 5074760, 5071000], marksMs: [[491160, 497040], [942160, 944800], [1417200, 1419640], [1948520, 1950960], [2445840, 2448000], [2933640, 2936920], [3566640, 3570200], [4056040, 4058560], [4542160, 4545840]] },
	{ id: "vanya", title: "Vanya", file: "vanya.zh.vtt", cueCount: 1674, startsMs: [41960, 48920], endsMs: [6653160, 6647120, 6634440, 6605920], marksMs: [[677240, 678960], [1257440, 1260840], [1887600, 1889320], [2532920, 2536440], [3176320, 3178040], [3818720, 3822600], [4456680, 4457880], [5029680, 5030640], [5661960, 5663560]] },
	{ id: "all-of-us", title: "All of Us", file: "all-of-us.zh.vtt", cueCount: 2836, startsMs: [92080, 110920], endsMs: [9396080, 9374720, 9365000, 9350120], marksMs: [[1058560, 1062880], [1951840, 1954880], [2869760, 2871480], [3774120, 3776920], [4624720, 4627880], [5558000, 5561480], [6413760, 6416760], [7410360, 7412400], [8428520, 8431200]] },
	{ id: "a-streetcar-named-desire", title: "A Streetcar Named Desire / 欲望号街车", file: "a-streetcar-named-desire.zh.vtt", cueCount: 2356, startsMs: [38840, 45560], endsMs: [10173160, 10150120, 10114040, 10109120], marksMs: [[984440, 988680], [1800200, 1804400], [2723760, 2725480], [3755200, 3759520], [4706880, 4711720], [5705640, 5709960], [6705280, 6709600], [7742120, 7743480], [8797560, 8800160]] },
	{ id: "life-of-pi", title: "Life of Pi / 少年派的奇幻漂流", file: "life-of-pi.zh.vtt", cueCount: 1887, startsMs: [128000, 149880], endsMs: [6597640, 6579720, 6566280, 6563880], marksMs: [[740200, 741640], [1298840, 1301320], [1834040, 1835920], [2373560, 2375600], [3032880, 3034040], [3759200, 3760920], [4531560, 4533000], [5267120, 5268360], [5853200, 5857080]] },
	{ id: "the-fifth-step", title: "The Fifth Step / 戒酒五步曲", file: "the-fifth-step.zh.vtt", cueCount: 1658, startsMs: [47000, 53791], endsMs: [4862833, 4858958, 4853208, 4826708], marksMs: [[534583, 537583], [1016333, 1018083], [1434708, 1437083], [1845333, 1846958], [2290708, 2292833], [2752333, 2754958], [3219083, 3220833], [3767958, 3770708], [4241208, 4242583]] },
	{ id: "the-audience", title: "The Audience / 觐见", file: "the-audience.zh.vtt", cueCount: 2432, startsMs: [38720, 45440], endsMs: [7262160, 7241840, 7218520, 7192320], marksMs: [[735360, 738160], [1421120, 1422920], [2129240, 2131320], [2819080, 2821040], [3527160, 3529800], [4281600, 4283200], [5009480, 5010600], [5760680, 5763240], [6442760, 6444240]] },
	{ id: "hex", title: "Hex", file: "hex.zh.vtt", cueCount: 2007, startsMs: [110440, 118720], endsMs: [8171120, 8168200, 8136800, 8134400], marksMs: [[831000, 835520], [1641480, 1644400], [2465000, 2467360], [3186680, 3190200], [4024960, 4027200], [4769920, 4772200], [5442520, 5444040], [6278000, 6279480], [7212320, 7213920]] },
	{ id: "changxue-huanghou", title: "长靴皇后", file: "changxue-huanghou.zh.vtt", cueCount: 1783, startsMs: [38872, 45587], endsMs: [7466959, 7312096, 7306882, 7303045], marksMs: [[719385, 723097], [1389721, 1392140], [2087668, 2090129], [2841129, 2842631], [3572652, 3579576], [4456660, 4458745], [5121950, 5123868], [5657818, 5659945], [6469838, 6473133]] },
];
const TIME_TOLERANCE_MS = 1000;
const MAX_DROPPED_FIRST_CUES = 1;
const MAX_DROPPED_LAST_CUES = 3;
const MIN_TIMELINE_MARK_HITS = 7;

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
 * 按时间顺序统计播放字幕命中了多少个内部锚点。
 * Count how many interior anchors the playing subtitle hits in chronological order.
 * @param {Array} cues - 播放字幕 cue 列表 / Playing subtitle cues
 * @param {Array} marksMs - 目录锚点 / Catalog anchors
 * @returns {Number} 命中数 / Hit count
 */
function countOrderedMarkHits(cues, marksMs) {
	let index = 0;
	let hits = 0;
	for (const [startMs, endMs] of marksMs) {
		while (index < cues.length) {
			const cueStartMs = stampToMs(cues[index][1]);
			const cueEndMs = stampToMs(cues[index][2]);
			if (Math.abs(cueStartMs - startMs) <= TIME_TOLERANCE_MS && Math.abs(cueEndMs - endMs) <= TIME_TOLERANCE_MS) {
				hits++;
				index++;
				break;
			}
			if (cueStartMs > startMs + TIME_TOLERANCE_MS) break;
			index++;
		}
	}
	return hits;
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
	const edgeCandidates = TITLES.filter(title => isTitleMatch(title, cueCount, firstStartMs, lastEndMs));
	let candidates = edgeCandidates;
	if (edgeCandidates.length === 0) {
		candidates = TITLES.filter(title => countOrderedMarkHits(cues, title.marksMs) >= MIN_TIMELINE_MARK_HITS);
	}
	const matched = candidates.length === 1 ? candidates[0] : null;
	const result = matched ? { id: matched.id, title: matched.title, file: matched.file, url: `${BASE_URL}${matched.file}` } : null;
	Console.log("✅ Match National Theatre at Home Subtitle", `matched: ${result?.id ?? "none"}`, `cueCount: ${cueCount}`, `candidates: ${candidates.length}`);
	return result;
}

import { Console } from "@nsnanocat/util";

/**
 * National Theatre at Home 预译中文字幕目录。
 * Catalog of pretranslated Chinese subtitles for National Theatre at Home.
 *
 * 播放请求与字幕包都不包含 Vimeo track id。开场国家剧院广告在多部剧中相同，因此不用第一条 cue 识别剧目。
 * Playback requests and subtitle packs do not include Vimeo track ids. The opening National Theatre ident is shared across titles, so the first cue is not used to identify a title.
 *
 * marksMs 是按 cue 序号从 10% 到 90% 抽取的 9 个内部时间锚点，避开共用开场广告。
 * marksMs are 9 interior timing anchors sampled from 10% to 90% of cues, skipping the shared opening ident.
 */
const BASE_URL = "https://raw.githubusercontent.com/jlau58/Universal/main/subtitles/ntah/";
const TITLES = [
	{ id: "war-horse", title: "War Horse / 战马", file: "war-horse.zh.vtt", marksMs: [[903040, 904960], [1673520, 1675800], [2373800, 2380040], [3073160, 3075160], [3949240, 3952640], [4750240, 4753160], [5575320, 5577400], [6312600, 6315760], [7181160, 7182760]] },
	{ id: "the-authenticator", title: "The Authenticator", file: "the-authenticator.zh.vtt", marksMs: [[491160, 497040], [942160, 944800], [1417200, 1419640], [1948520, 1950960], [2445840, 2448000], [2933640, 2936920], [3566640, 3570200], [4056040, 4058560], [4542160, 4545840]] },
	{ id: "vanya", title: "Vanya", file: "vanya.zh.vtt", marksMs: [[677240, 678960], [1257440, 1260840], [1887600, 1889320], [2532920, 2536440], [3176320, 3178040], [3818720, 3822600], [4456680, 4457880], [5029680, 5030640], [5661960, 5663560]] },
	{ id: "all-of-us", title: "All of Us", file: "all-of-us.zh.vtt", marksMs: [[1058560, 1062880], [1951840, 1954880], [2869760, 2871480], [3774120, 3776920], [4624720, 4627880], [5558000, 5561480], [6413760, 6416760], [7410360, 7412400], [8428520, 8431200]] },
	{ id: "a-streetcar-named-desire", title: "A Streetcar Named Desire / 欲望号街车", file: "a-streetcar-named-desire.zh.vtt", marksMs: [[984440, 988680], [1800200, 1804400], [2723760, 2725480], [3755200, 3759520], [4706880, 4711720], [5705640, 5709960], [6705280, 6709600], [7742120, 7743480], [8797560, 8800160]] },
	{ id: "life-of-pi", title: "Life of Pi / 少年派的奇幻漂流", file: "life-of-pi.zh.vtt", marksMs: [[740200, 741640], [1298840, 1301320], [1834040, 1835920], [2373560, 2375600], [3032880, 3034040], [3759200, 3760920], [4531560, 4533000], [5267120, 5268360], [5853200, 5857080]] },
	{ id: "the-fifth-step", title: "The Fifth Step / 戒酒五步曲", file: "the-fifth-step.zh.vtt", marksMs: [[534583, 537583], [1016333, 1018083], [1434708, 1437083], [1845333, 1846958], [2290708, 2292833], [2752333, 2754958], [3219083, 3220833], [3767958, 3770708], [4241208, 4242583]] },
	{ id: "the-audience", title: "The Audience / 觐见", file: "the-audience.zh.vtt", marksMs: [[735360, 738160], [1421120, 1422920], [2129240, 2131320], [2819080, 2821040], [3527160, 3529800], [4281600, 4283200], [5009480, 5010600], [5760680, 5763240], [6442760, 6444240]] },
	{ id: "hex", title: "Hex", file: "hex.zh.vtt", marksMs: [[831000, 835520], [1641480, 1644400], [2465000, 2467360], [3186680, 3190200], [4024960, 4027200], [4769920, 4772200], [5442520, 5444040], [6278000, 6279480], [7212320, 7213920]] },
	{ id: "changxue-huanghou", title: "长靴皇后", file: "changxue-huanghou.zh.vtt", marksMs: [[719385, 723097], [1389721, 1392140], [2087668, 2090129], [2841129, 2842631], [3572652, 3579576], [4456660, 4458745], [5121950, 5123868], [5657818, 5659945], [6469838, 6473133]] },
];
const TIME_TOLERANCE_MS = 1000;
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
	const candidates = TITLES.filter(title => countOrderedMarkHits(cues, title.marksMs) >= MIN_TIMELINE_MARK_HITS);
	const matched = candidates.length === 1 ? candidates[0] : null;
	const result = matched ? { id: matched.id, title: matched.title, file: matched.file, url: `${BASE_URL}${matched.file}` } : null;
	Console.log("✅ Match National Theatre at Home Subtitle", `matched: ${result?.id ?? "none"}`, `cueCount: ${cues.length}`, `candidates: ${candidates.length}`);
	return result;
}

// 静的HTML版（GitHub Pages等で単体公開するための書き出し）。
// 元のSpace版との違いは動画一覧の取得先だけ: サーバーのアクションではなく、
// index.html と同じ場所に置かれた ./videos.json を読み込む。取得に失敗しても
// おみくじ自体は引け、おすすめ回はチャンネルリンク表示になる。
// 引いた記録は各閲覧者のブラウザの localStorage のみに保存され、
// どこへも送信されない。
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CATEGORIES,
  CATEGORY_FORTUNES,
  RANK_ADVICE,
  RANK_COLORS,
  RANK_KEYWORDS,
  WISHES,
  WISH_TO_CATEGORY,
  drawFortune,
  toKanjiNumber,
  type DrawResult,
  type Rank,
  type WishKey,
} from "./fortunes";

// ヒーロー画像は index.html から見た相対パスで参照する
// （GitHub Pagesのサブパス公開でもそのまま動くように）。
const nightShrine = "./assets/night-shrine.webp";

type Video = { videoId: string; title: string; position: number };
type Stage = "gate" | "shake" | "stick" | "result";
type Disposition = "結んだ" | "持ち帰った";

type HistoryEntry = {
  id: number;
  date: string;
  rank: Rank;
  number: number;
  wishLabel: string;
  disposition: Disposition | null;
  videoTitle: string | null;
};

const HISTORY_KEY = "yofukashi-omikuji-history";
const CHANNEL_URL = "https://youtube.com/@yofukashi-jinja";
const SHAKES_NEEDED = 5;

function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

// videos.json の形:
// { channel: { name, handle, url }, updatedAt, videos: [{ position, title, videoId }] }
// videoId は video_id / id というキー名でも受け付ける。
export function normalizeCatalog(data: unknown): {
  videos: Video[];
  updatedAt: string | null;
} {
  if (typeof data !== "object" || data === null) {
    return { videos: [], updatedAt: null };
  }
  const record = data as Record<string, unknown>;
  const rawVideos = Array.isArray(record["videos"]) ? record["videos"] : [];
  const videos: Video[] = [];
  rawVideos.forEach((raw, index) => {
    if (typeof raw !== "object" || raw === null) return;
    const entry = raw as Record<string, unknown>;
    const idValue = entry["videoId"] ?? entry["video_id"] ?? entry["id"];
    const titleValue = entry["title"];
    if (typeof idValue !== "string" || !/^[\w-]+$/.test(idValue)) return;
    if (typeof titleValue !== "string" || titleValue.length === 0) return;
    const positionValue = entry["position"];
    videos.push({
      videoId: idValue,
      title: titleValue,
      position: typeof positionValue === "number" ? positionValue : index,
    });
  });
  videos.sort((a, b) => a.position - b.position);
  const updatedAt =
    typeof record["updatedAt"] === "string" ? record["updatedAt"] : null;
  return { videos, updatedAt };
}

function formatUpdatedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("ja-JP", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function pickRecommendedVideo(
  videos: Video[],
  wish: WishKey,
  rank: Rank,
): { video: Video; matched: string | null } | null {
  const pool = videos.filter((v) => !v.title.includes("AI Summarization"));
  if (pool.length === 0) return null;
  const wishDef = WISHES.find((w) => w.key === wish);
  const scored = pool.map((video) => {
    let score = 0;
    let matched: string | null = null;
    for (const keyword of wishDef?.keywords ?? []) {
      if (video.title.includes(keyword)) {
        score += 2;
        matched ??= keyword;
      }
    }
    for (const keyword of RANK_KEYWORDS[rank]) {
      if (video.title.includes(keyword)) {
        score += 1;
        matched ??= keyword;
      }
    }
    return { video, score, matched };
  });
  const best = Math.max(...scored.map((s) => s.score));
  const candidates =
    best > 0 ? scored.filter((s) => s.score === best) : scored.slice(0, 20);
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  return chosen ? { video: chosen.video, matched: chosen.matched } : null;
}

export function App() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [catalogUpdatedAt, setCatalogUpdatedAt] = useState<string | null>(null);
  const [catalogState, setCatalogState] = useState<"loading" | "ready" | "error">(
    "loading",
  );

  // 動画一覧は同じ場所の videos.json から読む（自動更新側が差し替える）。
  useEffect(() => {
    let cancelled = false;
    fetch("./videos.json", { cache: "no-cache" })
      .then((response) => {
        if (!response.ok) throw new Error(`videos.json: ${response.status}`);
        return response.json() as Promise<unknown>;
      })
      .then((data) => {
        if (cancelled) return;
        const catalog = normalizeCatalog(data);
        setVideos(catalog.videos);
        setCatalogUpdatedAt(catalog.updatedAt);
        setCatalogState("ready");
      })
      .catch(() => {
        if (!cancelled) setCatalogState("error");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const [wish, setWish] = useState<WishKey>("sogo");
  const [stage, setStage] = useState<Stage>("gate");
  const [shakes, setShakes] = useState(0);
  const [shaking, setShaking] = useState(false);
  const [result, setResult] = useState<DrawResult | null>(null);
  const [recommended, setRecommended] = useState<{
    video: Video;
    matched: string | null;
  } | null>(null);
  const [disposition, setDisposition] = useState<Disposition | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory);
  const [confirmClear, setConfirmClear] = useState(false);
  const currentEntryId = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch {
      // History is a keepsake; failing to persist it must not break the draw.
    }
  }, [history]);

  const wishLabel = WISHES.find((w) => w.key === wish)?.label ?? "総合運";

  function startShake() {
    setResult(null);
    setRecommended(null);
    setDisposition(null);
    setShakes(0);
    currentEntryId.current = null;
    setStage("shake");
  }

  function shakeOnce() {
    if (shaking || stage !== "shake") return;
    setShaking(true);
    window.setTimeout(() => setShaking(false), 460);
    const next = shakes + 1;
    setShakes(next);
    if (next >= SHAKES_NEEDED) {
      const drawn = drawFortune();
      setResult(drawn);
      setRecommended(pickRecommendedVideo(videos, wish, drawn.rank));
      window.setTimeout(() => setStage("stick"), 500);
    }
  }

  function openPaper() {
    if (!result) return;
    const entry: HistoryEntry = {
      id: Date.now(),
      date: new Date().toISOString(),
      rank: result.rank,
      number: result.number,
      wishLabel,
      disposition: null,
      videoTitle: recommended?.video.title ?? null,
    };
    currentEntryId.current = entry.id;
    setHistory((prev) => [entry, ...prev].slice(0, 100));
    setStage("result");
  }

  function chooseDisposition(choice: Disposition) {
    setDisposition(choice);
    const id = currentEntryId.current;
    if (id !== null) {
      setHistory((prev) =>
        prev.map((entry) =>
          entry.id === id ? { ...entry, disposition: choice } : entry,
        ),
      );
    }
  }

  const rankCounts = useMemo(() => {
    const counts = new Map<Rank, number>();
    for (const entry of history) {
      counts.set(entry.rank, (counts.get(entry.rank) ?? 0) + 1);
    }
    return counts;
  }, [history]);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* ノッチ部分を背景色で覆う（静的版のセーフエリア相当） */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-50"
        style={{
          height: "env(safe-area-inset-top)",
          backgroundColor: "var(--bg)",
        }}
      />
      <main className="mx-auto w-full max-w-xl px-4 pb-10">
        {/* 夜の境内 */}
        <header className="relative -mx-4 overflow-hidden">
          <img
            src={nightShrine}
            alt="提灯の灯る夜の社務所と鳥居、星空と三日月"
            className="h-72 w-full object-cover object-[50%_38%] sm:h-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg)] via-transparent to-transparent" />
          <div className="absolute inset-x-0 bottom-0 px-5 pb-3 text-center">
            <h1 className="font-mincho text-2xl font-bold tracking-[0.18em] text-[#f5eedd] drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
              夜更かし神社の社務所
            </h1>
            <p className="mt-1 text-sm text-[#e8dfc8] drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
              神様たちが寝静まる夜も、社務所は開いている。
            </p>
          </div>
        </header>

        {stage === "gate" && (
          <section className="animate-fade-up pt-4" aria-label="願い事を選ぶ">
            <p className="text-center text-sm leading-relaxed text-[var(--dim)]">
              ようこそ、夜の社務所へ。
              <br />
              まず、今夜の願い事をお選びください。
            </p>
            <div
              className="mt-4 flex flex-wrap justify-center gap-2"
              role="radiogroup"
              aria-label="願い事"
            >
              {WISHES.map((w) => (
                <button
                  key={w.key}
                  type="button"
                  role="radio"
                  aria-checked={wish === w.key}
                  onClick={() => setWish(w.key)}
                  className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                    wish === w.key
                      ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
            <div className="mt-6 flex flex-col items-center">
              <OmikujiBox shaking={false} stickNumber={null} />
              <button
                type="button"
                onClick={startShake}
                className="font-mincho mt-6 w-full max-w-xs rounded-full bg-[var(--accent)] px-6 py-3.5 text-lg font-bold tracking-[0.2em] text-[var(--on-accent)] shadow-[0_6px_24px_rgba(199,62,46,0.35)]"
              >
                おみくじを引く
              </button>
              <p className="mt-3 text-xs text-[var(--dim)]">
                二礼二拍手一礼。心を静めて、どうぞ。
              </p>
            </div>
          </section>
        )}

        {stage === "shake" && (
          <section className="animate-fade-up pt-6 text-center" aria-label="筒を振る">
            <p className="font-mincho text-lg tracking-[0.15em]">
              {wishLabel}を願って、筒を振ってください
            </p>
            <p className="mt-1 h-5 text-sm text-[var(--dim)]" role="status">
              {shakes === 0
                ? "カラカラと、棒の音が聞こえます"
                : shakes < SHAKES_NEEDED
                  ? "カラカラ… カラカラ…"
                  : "棒が一本、顔を出しました"}
            </p>
            <button
              type="button"
              onClick={shakeOnce}
              aria-label="おみくじ筒を振る"
              className="mt-4 inline-block cursor-pointer rounded-3xl p-2"
            >
              <OmikujiBox shaking={shaking} stickNumber={null} />
            </button>
            <div
              className="mt-2 flex justify-center gap-1.5"
              aria-label={`振った回数 ${shakes} / ${SHAKES_NEEDED}`}
            >
              {Array.from({ length: SHAKES_NEEDED }, (_, i) => (
                <span
                  key={i}
                  className={`h-2 w-2 rounded-full ${
                    i < shakes ? "bg-[var(--lantern)]" : "bg-[var(--border)]"
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={shakeOnce}
              className="font-mincho mt-5 w-full max-w-xs rounded-full bg-[var(--accent)] px-6 py-3.5 text-lg font-bold tracking-[0.2em] text-[var(--on-accent)]"
            >
              筒を振る
            </button>
          </section>
        )}

        {stage === "stick" && result && (
          <section className="animate-fade-up pt-6 text-center" aria-label="棒の番号">
            <p className="font-mincho text-lg tracking-[0.15em]">
              第{toKanjiNumber(result.number)}番の棒が出ました
            </p>
            <div className="mt-4 flex justify-center">
              <OmikujiBox shaking={false} stickNumber={result.number} />
            </div>
            <button
              type="button"
              onClick={openPaper}
              className="font-mincho mt-6 w-full max-w-xs rounded-full bg-[var(--accent)] px-6 py-3.5 text-lg font-bold tracking-[0.2em] text-[var(--on-accent)]"
            >
              御神籤を開く
            </button>
          </section>
        )}

        {stage === "result" && result && (
          <section className="pt-4" aria-label="おみくじの結果">
            <FortunePaper result={result} wish={wish} />

            <div className="animate-fade-up mt-6 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
              <h2 className="font-mincho text-base font-bold tracking-[0.12em]">
                社務所のおすすめ回
              </h2>
              {recommended ? (
                <>
                  <p className="mt-1 text-sm text-[var(--dim)]">
                    {wishLabel}を願うあなたへ、今夜の籤に合わせて社務所の棚から一回選んでみました。
                    {recommended.matched
                      ? `「${recommended.matched}」にまつわる回です。井戸端会議のつもりで、ゆるりとどうぞ。`
                      : "井戸端会議のつもりで、ゆるりとどうぞ。"}
                  </p>
                  <div className="relative mt-3 aspect-video w-full overflow-hidden rounded-lg bg-black">
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${recommended.video.videoId}`}
                      title={recommended.video.title}
                      loading="lazy"
                      sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allow="accelerometer; autoplay; encrypted-media; picture-in-picture"
                      allowFullScreen
                      className="absolute inset-0 h-full w-full border-0"
                    />
                  </div>
                  <p className="mt-3 font-medium leading-snug">
                    {recommended.video.title}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a
                      href={`https://www.youtube.com/watch?v=${recommended.video.videoId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-9 items-center rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-bold text-[var(--on-accent)]"
                    >
                      YouTubeで観る
                    </a>
                    <a
                      href={CHANNEL_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-9 items-center rounded-full border border-[var(--border)] px-4 py-2 text-sm font-medium"
                    >
                      チャンネルへ
                    </a>
                  </div>
                </>
              ) : (
                <>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
                    動画棚の準備がまだ整っていません。チャンネルで今夜の一回を探してみてください。
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a
                      href={CHANNEL_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-9 items-center rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-bold text-[var(--on-accent)]"
                    >
                      チャンネルへ
                    </a>
                  </div>
                </>
              )}
            </div>

            <div className="animate-fade-up mt-6 text-center">
              <p className="text-sm text-[var(--dim)]">{RANK_ADVICE[result.rank]}</p>
              {disposition ? (
                <p className="font-mincho mt-3 text-base" role="status">
                  {disposition === "結んだ"
                    ? "境内の松に結びました。厄も願いも、社務所でお預かりします。"
                    : "大切に持ち帰ってください。推し神様も見守っていますよ。良い夜を。"}
                </p>
              ) : (
                <div className="mt-3 flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => chooseDisposition("結んだ")}
                    className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 font-medium"
                  >
                    松に結ぶ
                  </button>
                  <button
                    type="button"
                    onClick={() => chooseDisposition("持ち帰った")}
                    className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 font-medium"
                  >
                    持ち帰る
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => setStage("gate")}
                className="font-mincho mt-5 w-full max-w-xs rounded-full bg-[var(--accent)] px-6 py-3.5 text-lg font-bold tracking-[0.2em] text-[var(--on-accent)]"
              >
                もう一度引く
              </button>
              <p className="mt-2 text-xs text-[var(--dim)]">
                本来おみくじは一日に一度まで。引き直しは、あくまで自己責任でどうぞ。
              </p>
            </div>
          </section>
        )}

        {history.length > 0 && (
          <section className="mt-10" aria-label="引いたおみくじの記録">
            <h2 className="font-mincho text-base font-bold tracking-[0.12em]">
              あなたの御神籤帖
            </h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(Object.keys(RANK_COLORS) as Rank[]).map((rank) => (
                <span
                  key={rank}
                  className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs"
                >
                  <span
                    className="font-mincho font-bold"
                    style={{ color: RANK_COLORS[rank] }}
                  >
                    {rank}
                  </span>{" "}
                  × {rankCounts.get(rank) ?? 0}
                </span>
              ))}
            </div>
            <ul className="mt-3 divide-y divide-[var(--border)] rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)]">
              {history.slice(0, 10).map((entry) => (
                <li key={entry.id} className="px-4 py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-mincho font-bold">
                      <span style={{ color: RANK_COLORS[entry.rank] }}>
                        {entry.rank}
                      </span>
                      <span className="ml-2 text-sm font-normal text-[var(--dim)]">
                        第{toKanjiNumber(entry.number)}番・{entry.wishLabel}
                        {entry.disposition ? `・${entry.disposition}` : ""}
                      </span>
                    </span>
                    <time className="shrink-0 text-xs text-[var(--dim)]">
                      {new Date(entry.date).toLocaleDateString("ja-JP", {
                        month: "numeric",
                        day: "numeric",
                      })}
                    </time>
                  </div>
                  {entry.videoTitle && (
                    <p className="mt-0.5 truncate text-xs text-[var(--dim)]">
                      おすすめ: {entry.videoTitle}
                    </p>
                  )}
                </li>
              ))}
            </ul>
            {confirmClear ? (
              <div className="mt-3 flex items-center gap-2 text-sm">
                <span>記録をすべて消しますか？</span>
                <button
                  type="button"
                  onClick={() => {
                    setHistory([]);
                    setConfirmClear(false);
                  }}
                  className="rounded-full bg-[var(--accent)] px-4 py-1.5 font-bold text-[var(--on-accent)]"
                >
                  消す
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-full border border-[var(--border)] px-4 py-1.5"
                >
                  やめる
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="mt-3 text-xs text-[var(--dim)] underline underline-offset-2"
              >
                記録を消す
              </button>
            )}
          </section>
        )}

        <footer className="mt-10 border-t border-[var(--border)] pt-4 text-center">
          <a
            href={CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mincho text-sm font-bold tracking-[0.1em] text-[var(--lantern)]"
          >
            YouTube「夜更かし神社の社務所」
          </a>
          <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
            神様たちが寝静まる夜になっても、社務所がいつまでも賑わっている一風変わった神社。
            <br />
            スピリチュアル・神社・神話・タロット・占い・体験談。
          </p>
          {(catalogState !== "ready" || catalogUpdatedAt) && (
            <p className="mt-3 text-xs text-[var(--dim)]" role="status">
              {catalogState === "loading"
                ? "動画一覧を読み込んでいます…"
                : catalogState === "error"
                  ? "動画一覧を読み込めませんでした。おみくじはそのまま引けます。"
                  : catalogUpdatedAt
                    ? `動画一覧の最終更新: ${formatUpdatedAt(catalogUpdatedAt)}`
                    : ""}
            </p>
          )}
        </footer>
      </main>
    </div>
  );
}

function OmikujiBox({
  shaking,
  stickNumber,
}: {
  shaking: boolean;
  stickNumber: number | null;
}) {
  return (
    <div className="relative mx-auto h-56 w-40" aria-hidden="true">
      {/* 提灯の灯り */}
      <div className="animate-glow absolute left-1/2 top-6 h-36 w-36 -translate-x-1/2 rounded-full bg-[var(--lantern)] opacity-60 blur-3xl" />
      {/* 棒 */}
      {stickNumber !== null && (
        <div className="animate-stick absolute left-1/2 top-0 z-0 flex h-28 w-7 -translate-x-1/2 items-start justify-center rounded-t-sm bg-gradient-to-b from-[#e8d5a8] to-[#c9a86a] pt-2 shadow-md">
          <span className="vertical-rl font-mincho text-sm font-bold tracking-[0.3em] text-[#5a3d1e]">
            第{toKanjiNumber(stickNumber)}番
          </span>
        </div>
      )}
      {/* 筒 */}
      <div
        className={`absolute bottom-0 left-1/2 z-10 h-44 w-32 -translate-x-1/2 ${
          shaking ? "animate-shake" : ""
        }`}
        style={{ transformOrigin: "50% 85%" }}
      >
        <div className="absolute inset-x-0 top-0 h-6 rounded-[50%] bg-[#3a2415] shadow-inner" />
        <div className="absolute inset-x-0 bottom-0 top-3 overflow-hidden rounded-b-2xl bg-gradient-to-r from-[#6b4423] via-[#96683a] to-[#5d3a1e] shadow-[0_14px_30px_rgba(0,0,0,0.45)]">
          <div className="absolute inset-y-0 left-1/4 w-px bg-black/25" />
          <div className="absolute inset-y-0 left-2/4 w-px bg-black/25" />
          <div className="absolute inset-y-0 left-3/4 w-px bg-black/25" />
          <div className="absolute inset-x-0 top-5 h-2 bg-[#2e1c0e]/70" />
          <div className="absolute inset-x-0 bottom-4 h-2 bg-[#2e1c0e]/70" />
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-sm bg-[#f7efdb] px-2 py-3 shadow">
            <span className="vertical-rl font-mincho text-xl font-bold tracking-[0.35em] text-[#8c2b1d]">
              御神籤
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function FortunePaper({ result, wish }: { result: DrawResult; wish: WishKey }) {
  const highlight = WISH_TO_CATEGORY[wish];
  return (
    <article
      className="animate-paper relative overflow-hidden rounded-md bg-[var(--paper)] px-5 py-6 text-[var(--paper-text)] shadow-[0_18px_44px_rgba(0,0,0,0.4)]"
      aria-label={`第${result.number}番 ${result.rank}`}
    >
      <div className="pointer-events-none absolute inset-2 rounded-sm border border-[#b3543f]/50" />
      <div className="pointer-events-none absolute inset-3 rounded-sm border border-[#b3543f]/30" />
      <div className="relative">
        <p className="font-mincho text-center text-sm tracking-[0.4em] text-[#8c2b1d]">
          夜更かし神社
        </p>
        <p className="mt-1 text-center text-xs tracking-[0.3em] text-[#7a6a52]">
          第{toKanjiNumber(result.number)}番
        </p>
        <h2
          className="font-mincho mt-2 text-center text-6xl font-bold tracking-[0.12em]"
          style={{ color: RANK_COLORS[result.rank] }}
        >
          {result.rank}
        </h2>

        <div className="mx-auto mt-5 max-w-sm">
          {result.oracle.poem.split("\n").map((line) => (
            <p
              key={line}
              className="font-mincho text-center text-base leading-loose tracking-[0.08em]"
            >
              {line}
            </p>
          ))}
          <p className="mt-3 text-sm leading-relaxed">{result.oracle.message}</p>
        </div>

        <dl className="mx-auto mt-6 grid max-w-md grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
          {CATEGORIES.map((category) => (
            <div
              key={category.key}
              className={`rounded px-2.5 py-1.5 ${
                category.key === highlight
                  ? "bg-[#c73e2e]/10 outline outline-1 outline-[#c73e2e]/40"
                  : ""
              }`}
            >
              <dt className="font-mincho text-sm font-bold tracking-[0.2em] text-[#8c2b1d]">
                {category.label}
                {category.key === highlight && (
                  <span className="ml-2 text-xs font-normal tracking-normal">
                    ← 今夜の願い
                  </span>
                )}
              </dt>
              <dd className="mt-0.5 text-sm leading-snug">
                {CATEGORY_FORTUNES[category.key][result.rank]}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mx-auto mt-6 grid max-w-md grid-cols-3 gap-2 border-t border-[#b3543f]/30 pt-4 text-center">
          <div>
            <p className="text-xs tracking-[0.2em] text-[#7a6a52]">推し神様</p>
            <p className="font-mincho mt-1 text-sm font-bold">{result.luckyKami}</p>
          </div>
          <div>
            <p className="text-xs tracking-[0.2em] text-[#7a6a52]">ラッキーアイテム</p>
            <p className="font-mincho mt-1 text-sm font-bold">{result.luckyItem}</p>
          </div>
          <div>
            <p className="text-xs tracking-[0.2em] text-[#7a6a52]">今夜の行動</p>
            <p className="font-mincho mt-1 text-sm font-bold leading-snug">
              {result.luckyAction}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}

import React, { useEffect, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  StyleSheet,
  Share,
  Linking,
  Image,
  Alert,
  StatusBar,
  useColorScheme,
  BackHandler,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as SQLite from "expo-sqlite";
import * as Speech from "expo-speech";
import seed from "../shared/content.json";
import catalog from "../shared/catalog.json";
import questions from "../shared/quiz.json";
import type { RecordItem } from "../shared/model";
const API = (process.env.EXPO_PUBLIC_API_URL || "").replace(/\/$/, "");
const initial = (seed as RecordItem[]).filter(
  (r) => r.verification !== "needs-review",
);
const quarters = ["Iremo", "Moore", "Ilode", "Ilare", "Okerewe", "Iraye"];
const pretty = (s: string) => s.replaceAll("-", " ");
const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const db = SQLite.openDatabaseAsync("ife-heritage-v1.db");
async function storage() {
  const d = await db;
  await d.execAsync(
    "CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL)",
  );
  return d;
}
async function load(key: string) {
  const d = await storage();
  const row = await d.getFirstAsync<{ value: string }>(
    "SELECT value FROM kv WHERE key=?",
    key,
  );
  return row ? JSON.parse(row.value) : null;
}
async function save(key: string, value: unknown) {
  const d = await storage();
  await d.runAsync(
    "INSERT OR REPLACE INTO kv(key,value) VALUES(?,?)",
    key,
    JSON.stringify(value),
  );
}
const icon = (name: string, size = 24, color = "#9d793d") => (
  <Ionicons name={name as any} size={size} color={color} />
);
export default function App() {
  const dark = useColorScheme() === "dark",
    bg = dark ? "#161c17" : "#f8f5ed",
    surface = dark ? "#253128" : "#fffdf6",
    ink = dark ? "#f2e9d5" : "#243b2c",
    muted = dark ? "#c6c5a8" : "#686e5a";
  const [lang, setLang] = useState<"en" | "yo">("en"),
    [page, setPage] = useState("home"),
    [detail, setDetail] = useState<RecordItem | null>(null),
    [items, setItems] = useState(initial),
    [marks, setMarks] = useState<string[]>([]),
    [query, setQuery] = useState(""),
    [quarter, setQuarter] = useState(""),
    [life, setLife] = useState(""),
    [profession, setProfession] = useState(""),
    [status, setStatus] = useState("Bundled archive"),
    [guide, setGuide] = useState(""),
    [answer, setAnswer] = useState(""),
    [guideSources, setGuideSources] = useState<
      { label: string; url: string }[]
    >([]),
    [busy, setBusy] = useState(false),
    [quiz, setQuiz] = useState(0),
    [selected, setSelected] = useState<number | null>(null),
    [done, setDone] = useState(0),
    [contrib, setContrib] = useState({
      title: "",
      body: "",
      source: "",
      kind: "biography",
      consent: false,
    });
  const t = (en: string, yo: string) => (lang === "yo" ? yo : en);
  const title = (r: RecordItem) =>
    lang === "yo" && r.titleYo ? r.titleYo : r.title;
  const body = (r: RecordItem) =>
    lang === "yo" && r.bodyYo ? r.bodyYo : r.body;
  const update = async () => {
    if (!API) {
      setStatus("Bundled archive · no server configured");
      return;
    }
    try {
      setStatus("Synchronising…");
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      const response = await fetch(API + "/api/content", {
        signal: controller.signal,
      }).finally(() => clearTimeout(timer));
      if (!response.ok) throw Error();
      const data = await response.json();
      if (
        !Array.isArray(data) ||
        data.some((r) => !r.id || !r.title || r.state !== "published")
      )
        throw Error();
      await save("content", data);
      setItems(data);
      setStatus("Archive saved offline");
    } catch {
      setStatus("Offline · reading saved archive");
    }
  };
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [cached, b, l] = await Promise.all([
          load("content"),
          load("marks"),
          load("language"),
        ]);
        if (!alive) return;
        if (Array.isArray(cached)) setItems(cached);
        if (Array.isArray(b)) setMarks(b);
        if (l === "yo" || l === "en") setLang(l);
      } catch {
        setStatus("Bundled archive");
      }
      if (alive) void update();
    })();
    return () => {
      alive = false;
    };
  }, []);
  const go = (p: string) => {
    void Speech.stop();
    setPage(p);
    setDetail(null);
    setQuery("");
    setQuarter("");
    setLife("");
    setProfession("");
  };
  useEffect(() => {
    const h = BackHandler.addEventListener("hardwareBackPress", () => {
      if (detail) {
        setDetail(null);
        void Speech.stop();
        return true;
      }
      if (page !== "home") {
        go("home");
        return true;
      }
      return false;
    });
    return () => h.remove();
  }, [detail, page]);
  const toggleMark = async (id: string) => {
    const next = marks.includes(id)
      ? marks.filter((x) => x !== id)
      : [...marks, id];
    setMarks(next);
    await save("marks", next);
  };
  const button = (label: string, action: () => void, active = false) => (
    <Pressable
      accessibilityRole="button"
      onPress={action}
      style={[
        s.pill,
        {
          backgroundColor: active ? "#234c36" : surface,
          borderColor: active ? "#234c36" : "#b9aa8b",
        },
      ]}
    >
      <Text style={{ color: active ? "#fff" : ink, fontWeight: "600" }}>
        {label}
      </Text>
    </Pressable>
  );
  const heading = (value: string) => (
    <Text style={[s.heading, { color: ink }]}>{value}</Text>
  );
  const text = (value: string) => (
    <Text style={[s.body, { color: ink }]}>{value}</Text>
  );
  const field = (
    value: string,
    onChangeText: (x: string) => void,
    placeholder: string,
    multiline = false,
  ) => (
    <TextInput
      accessibilityLabel={placeholder}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={muted}
      multiline={multiline}
      style={[
        s.field,
        {
          backgroundColor: surface,
          color: ink,
          borderColor: "#b9aa8b",
          minHeight: multiline ? 100 : 46,
        },
      ]}
    />
  );
  const row = (r: RecordItem) => (
    <Pressable
      key={r.id}
      onPress={() => setDetail(r)}
      style={[s.record, { backgroundColor: surface }]}
    >
      <View style={s.recordIcon}>
        {icon(catalog.find((c) => c.id === r.kind)?.icon || "book-outline")}
      </View>
      <View style={{ flex: 1, gap: 5 }}>
        <Text style={[s.recordTitle, { color: ink }]}>{title(r)}</Text>
        <Text style={{ color: muted, fontSize: 12 }}>
          {[r.period, r.profession, r.quarter, pretty(r.verification)]
            .filter(Boolean)
            .join(" · ")}
        </Text>
        <Text style={{ color: ink, lineHeight: 20 }} numberOfLines={2}>
          {body(r)}
        </Text>
      </View>
      {icon("chevron-forward", 18)}
    </Pressable>
  );
  const moduleCards = catalog.map((c) => (
    <Pressable
      key={c.id}
      onPress={() => go(c.id)}
      style={[s.tile, { backgroundColor: surface }]}
    >
      {icon(c.icon, 25)}
      <Text style={{ color: ink, fontWeight: "700", fontSize: 15 }}>
        {lang === "yo" ? c.yo : c.en}
      </Text>
    </Pressable>
  ));
  const matches = items.filter((r) => {
    const category =
      page === "search" ||
      page === "saved" ||
      (page === "royal"
        ? r.royal
        : page === "memorial"
          ? r.kind === "person" && r.life === "deceased"
          : page === "diaspora"
            ? r.diaspora
            : page === "today"
              ? r.eventDate?.slice(5) === new Date().toISOString().slice(5, 10)
              : r.kind === page);
    return (
      category &&
      (page !== "saved" || marks.includes(r.id)) &&
      (!quarter || r.quarter === quarter) &&
      (!life || r.life === life) &&
      (!profession || r.profession === profession) &&
      normalize(
        [r.title, r.titleYo, r.body, r.bodyYo, r.quarter, r.profession].join(
          " ",
        ),
      ).includes(normalize(query))
    );
  });
  async function ask() {
    if (!API || !guide.trim()) return;
    setBusy(true);
    try {
      const r = await fetch(API + "/api/guide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: guide, language: lang }),
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.error);
      setAnswer(d.answer);
      setGuideSources(d.sources || []);
    } catch (e) {
      setAnswer(e instanceof Error ? e.message : "Unavailable");
      setGuideSources([]);
    } finally {
      setBusy(false);
    }
  }
  async function submit() {
    if (!API) return Alert.alert("Server not configured");
    setBusy(true);
    try {
      const r = await fetch(API + "/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(contrib),
      });
      if (!r.ok) throw Error("Check the fields and consent");
      Alert.alert("Submitted for review");
      setContrib({
        title: "",
        body: "",
        source: "",
        kind: "biography",
        consent: false,
      });
    } catch (e) {
      Alert.alert(e instanceof Error ? e.message : "Unavailable");
    } finally {
      setBusy(false);
    }
  }
  return (
    <SafeAreaView
      style={{
        flex: 1,
        backgroundColor: bg,
        paddingTop: StatusBar.currentHeight || 0,
      }}
    >
      <StatusBar barStyle={dark ? "light-content" : "dark-content"} />
      <View style={[s.header, { backgroundColor: bg }]}>
        <Pressable onPress={() => go("home")}>
          <Text
            style={{
              fontSize: 22,
              fontWeight: "800",
              color: ink,
              letterSpacing: 1,
            }}
          >
            ILÉ-IFẸ̀
          </Text>
          <Text
            style={{
              color: "#9d793d",
              letterSpacing: 3,
              fontSize: 10,
              fontWeight: "700",
            }}
          >
            HERITAGE
          </Text>
        </Pressable>
        <View style={s.inline}>
          {button(lang === "en" ? "Yorùbá" : "English", () => {
            const n = lang === "en" ? "yo" : "en";
            setLang(n);
            void save("language", n);
          })}
          <Pressable accessibilityLabel="Search" onPress={() => go("search")}>
            {icon("search", 26, ink)}
          </Pressable>
        </View>
      </View>
      <ScrollView
        contentContainerStyle={s.scroll}
        keyboardShouldPersistTaps="handled"
      >
        {detail ? (
          <>
            {button(t("← Back", "← Padà"), () => {
              setDetail(null);
              void Speech.stop();
            })}
            {heading(title(detail))}
            <Text style={{ color: "#9d793d", fontWeight: "700" }}>
              {pretty(detail.verification)}{" "}
              {detail.period ? " · " + detail.period : ""}
            </Text>
            {detail.stateNote && text(detail.stateNote)}
            {lang === "yo" && !detail.bodyYo && (
              <Text style={{ color: muted }}>
                English text · Yorùbá translation pending
              </Text>
            )}
            {text(body(detail))}
            <View style={s.inline}>
              {button(
                marks.includes(detail.id) ? "Saved" : "Bookmark",
                () => void toggleMark(detail.id),
                marks.includes(detail.id),
              )}
              {button(t("Listen", "Gbọ́"), () =>
                Speech.speak(body(detail), {
                  language: lang === "yo" && detail.bodyYo ? "yo-NG" : "en-NG",
                }),
              )}
              {button(
                "Share",
                () =>
                  void Share.share({
                    message:
                      title(detail) +
                      "\n" +
                      body(detail) +
                      "\n" +
                      detail.sources.map((x) => x.url).join("\n"),
                  }),
              )}
            </View>
            {detail.media.map((m) =>
              m.mime.startsWith("image/") && API ? (
                <Image
                  key={m.id}
                  source={{ uri: API + "/api/media/" + m.id }}
                  accessibilityLabel={m.caption}
                  style={{ width: "100%", height: 230, borderRadius: 12 }}
                  resizeMode="contain"
                />
              ) : (
                <Pressable
                  key={m.id}
                  onPress={() =>
                    API && Linking.openURL(API + "/api/media/" + m.id)
                  }
                >
                  {text(m.caption || m.mime)}
                  <Text style={{ color: muted }}>{m.rights}</Text>
                </Pressable>
              ),
            )}
            {detail.latitude !== undefined &&
              detail.longitude !== undefined &&
              button(
                "Open map",
                () =>
                  void Linking.openURL(
                    "geo:" +
                      detail.latitude +
                      "," +
                      detail.longitude +
                      "?q=" +
                      detail.latitude +
                      "," +
                      detail.longitude,
                  ),
              )}
            {heading(t("Sources", "Àwọn orísun"))}
            {detail.sources.map((x) => (
              <Pressable
                key={x.url}
                onPress={() => void Linking.openURL(x.url)}
              >
                <Text style={s.link}>{x.label} ↗</Text>
              </Pressable>
            ))}
            {detail.kind === "quarter" && (
              <>
                {heading("Related archive")}
                {items
                  .filter(
                    (r) => r.quarter === detail.quarter && r.id !== detail.id,
                  )
                  .map(row)}
                {!items.some(
                  (r) => r.quarter === detail.quarter && r.id !== detail.id,
                ) && text("No individually verified affiliations yet.")}
              </>
            )}
          </>
        ) : page === "home" ? (
          <>
            <View style={s.hero}>
              <Text style={s.eyebrow}>ILÉ-IFẸ̀ • OSUN STATE</Text>
              <Text style={s.heroTitle}>
                {t("The cradle of Yoruba heritage", "Orísun àṣà Yorùbá")}
              </Text>
              <Text style={s.heroText}>
                {t(
                  "Our history. Our people. Our identity.",
                  "Ìtàn wa. Àwọn ènìyàn wa. Ìdánimọ̀ wa.",
                )}
              </Text>
              {button(t("Explore history", "Ṣàwárí ìtàn"), () => go("history"))}
            </View>
            <View style={s.summary}>
              <View>
                <Text style={[s.count, { color: ink }]}>6</Text>
                <Text style={{ color: muted }}>Quarters</Text>
              </View>
              <View>
                <Text style={[s.count, { color: ink }]}>13</Text>
                <Text style={{ color: muted }}>Settlements</Text>
              </View>
              <View>
                <Text style={[s.count, { color: ink }]}>{items.length}</Text>
                <Text style={{ color: muted }}>Records</Text>
              </View>
            </View>
            {heading(t("Explore our heritage", "Ṣàwárí àṣà wa"))}
            <View style={s.tiles}>{moduleCards}</View>
            {heading(t("Featured stories", "Àwọn ìtàn"))}
            {items
              .filter((r) => ["glass", "origins", "aderemi"].includes(r.id))
              .map(row)}
            {button("Saved articles", () => go("saved"))}
            {button("Refresh archive", () => void update())}
            <Text style={{ color: muted }}>{status}</Text>
          </>
        ) : page === "more" ? (
          <>
            {heading("Explore")}
            <View style={s.tiles}>{moduleCards}</View>
            {button("Saved articles", () => go("saved"))}
            {button("Refresh archive", () => void update())}
            <Text style={{ color: muted }}>{status}</Text>
          </>
        ) : page === "assistant" ? (
          <>
            {heading(t("Heritage guide", "Olùtọ́nisọ́nà"))}
            {text(
              "Ask about published archive records. Answers are not a substitute for historical review.",
            )}
            {field(guide, setGuide, "Ask a question", true)}
            {button(
              busy ? "Searching…" : "Ask",
              () => !busy && void ask(),
              true,
            )}
            {!API && text("Connect the API to enable the guide.")}
            {answer && text(answer)}
            {guideSources.map((x) => (
              <Pressable
                key={x.url}
                onPress={() => void Linking.openURL(x.url)}
              >
                <Text style={s.link}>{x.label}</Text>
              </Pressable>
            ))}
          </>
        ) : page === "quiz" ? (
          <>
            {heading("Knowledge quiz")}
            {text(
              "Question " +
                (quiz + 1) +
                " of " +
                questions.length +
                " · Correct " +
                done,
            )}
            {heading(questions[quiz].question)}
            {questions[quiz].options.map((opt, i) => (
              <React.Fragment key={opt}>
                {button(
                  opt,
                  () => {
                    if (selected === null) {
                      setSelected(i);
                      if (i === questions[quiz].answer) setDone(done + 1);
                    }
                  },
                  selected === i,
                )}
              </React.Fragment>
            ))}
            {selected !== null && (
              <>
                {text(
                  selected === questions[quiz].answer
                    ? "Correct!"
                    : "Correct answer: " +
                        questions[quiz].options[questions[quiz].answer],
                )}
                {button(
                  quiz === questions.length - 1 ? "Restart" : "Next",
                  () => {
                    if (quiz === questions.length - 1) {
                      setQuiz(0);
                      setDone(0);
                    } else setQuiz(quiz + 1);
                    setSelected(null);
                  },
                  true,
                )}
              </>
            )}
          </>
        ) : page === "contribute" ? (
          <>
            {heading("Contribute to the archive")}
            {text(
              "Nominations, family histories, corrections and historical evidence are reviewed before publication.",
            )}
            {field(
              contrib.title,
              (x) => setContrib({ ...contrib, title: x }),
              "Title",
            )}
            {field(
              contrib.body,
              (x) => setContrib({ ...contrib, body: x }),
              "Details",
              true,
            )}
            {field(
              contrib.source,
              (x) => setContrib({ ...contrib, source: x }),
              "Source or reference",
            )}
            <View style={s.inline}>
              {["biography", "family", "history", "correction", "media"].map(
                (k) => (
                  <React.Fragment key={k}>
                    {button(
                      k,
                      () => setContrib({ ...contrib, kind: k }),
                      contrib.kind === k,
                    )}
                  </React.Fragment>
                ),
              )}
            </View>
            {button(
              contrib.consent
                ? "✓ Permission confirmed"
                : "I have permission to submit this material",
              () => setContrib({ ...contrib, consent: !contrib.consent }),
              contrib.consent,
            )}
            {button(
              busy ? "Submitting…" : "Submit for review",
              () => !busy && void submit(),
              true,
            )}
          </>
        ) : (
          <>
            {heading(
              page === "saved"
                ? t("Saved articles", "Àwọn ìtàn tí a fipamọ́")
                : page === "search"
                  ? t("Search archive", "Ṣàwárí")
                  : lang === "yo"
                    ? catalog.find((c) => c.id === page)?.yo || page
                    : catalog.find((c) => c.id === page)?.en || page,
            )}
            {field(query, setQuery, t("Search archive…", "Ṣàwárí…"))}
            {["person", "search", "memorial", "compound", "diaspora"].includes(
              page,
            ) && (
              <>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={s.inline}
                >
                  {["", ...quarters].map((q) => (
                    <React.Fragment key={q}>
                      {button(
                        q || "All quarters",
                        () => setQuarter(q),
                        quarter === q,
                      )}
                    </React.Fragment>
                  ))}
                </ScrollView>
                <View style={s.inline}>
                  {["", "living", "deceased", "unknown"].map((l) => (
                    <React.Fragment key={l}>
                      {button(
                        l || "All statuses",
                        () => setLife(l),
                        life === l,
                      )}
                    </React.Fragment>
                  ))}
                </View>
                <ScrollView horizontal contentContainerStyle={s.inline}>
                  {[
                    "",
                    ...new Set(items.map((r) => r.profession).filter(Boolean)),
                  ].map((p) => (
                    <React.Fragment key={p}>
                      {button(
                        p || "All professions",
                        () => setProfession(p),
                        profession === p,
                      )}
                    </React.Fragment>
                  ))}
                </ScrollView>
              </>
            )}
            {matches.map(row)}
            {matches.length === 0 && text("No matching published records yet.")}
          </>
        )}
      </ScrollView>
      <View style={[s.nav, { backgroundColor: surface }]}>
        {[
          ["home", "home-outline", "Home", "Ilé"],
          ["history", "book-outline", "History", "Ìtàn"],
          ["quarter", "map-outline", "Quarters", "Ìpín"],
          ["person", "people-outline", "People", "Ènìyàn"],
          ["more", "menu-outline", "More", "Síi"],
        ].map(([p, i, en, yo]) => (
          <Pressable
            key={p}
            accessibilityRole="tab"
            accessibilityState={{ selected: page === p }}
            onPress={() => go(p)}
            style={{ alignItems: "center", flex: 1, gap: 3 }}
          >
            {icon(i, 23, page === p ? "#b18c44" : muted)}
            <Text
              style={{
                color: page === p ? ink : muted,
                fontSize: 11,
                fontWeight: page === p ? "700" : "400",
              }}
            >
              {t(en, yo)}
            </Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  scroll: { padding: 18, gap: 15 },
  hero: {
    padding: 24,
    backgroundColor: "#214535",
    borderRadius: 18,
    gap: 13,
    borderWidth: 1,
    borderColor: "#b18c44",
  },
  eyebrow: {
    fontSize: 11,
    letterSpacing: 2,
    color: "#d6b776",
    fontWeight: "700",
  },
  heroTitle: {
    color: "#fff8e9",
    fontSize: 34,
    lineHeight: 39,
    fontWeight: "800",
  },
  heroText: { color: "#e4dec9", fontSize: 16, lineHeight: 25 },
  summary: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 14,
  },
  count: { fontSize: 28, fontWeight: "800" },
  heading: { fontSize: 23, fontWeight: "800", lineHeight: 30 },
  body: { fontSize: 17, lineHeight: 28 },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: {
    width: "48%",
    padding: 16,
    borderRadius: 13,
    minHeight: 100,
    justifyContent: "space-between",
    gap: 12,
    borderWidth: 1,
    borderColor: "#b7a98b55",
  },
  record: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    borderRadius: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: "#b7a98b55",
  },
  recordIcon: {
    width: 38,
    height: 38,
    borderRadius: 9,
    backgroundColor: "#b18c4425",
    alignItems: "center",
    justifyContent: "center",
  },
  recordTitle: { fontWeight: "700", fontSize: 16 },
  inline: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  pill: {
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignSelf: "flex-start",
  },
  field: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 16 },
  link: {
    fontSize: 15,
    color: "#ac8240",
    textDecorationLine: "underline",
    paddingVertical: 7,
  },
  nav: {
    flexDirection: "row",
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#b9aa8b55",
  },
});
